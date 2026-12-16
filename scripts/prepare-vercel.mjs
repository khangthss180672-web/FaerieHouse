// Prepares the static export in dist/client for `vercel deploy` and refuses to continue if the
// output contains anything that must not be published.
//
//   RENDER_STATIC_EXPORT=true NEXT_PUBLIC_SITE_URL=https://faeriehouse.vercel.app/ npm run build
//   npm run vercel:prepare            # writes dist/client/vercel.json and dist/client/.vercelignore
//   npm run vercel:prepare -- --check # verify only, change nothing
//
// The Content-Security-Policy allows inline scripts by SHA-256 hash only. vinext inlines a few small
// bootstrap scripts (RSC payload) in each exported page; they are fixed at build time, so their hashes
// are computed here from the real HTML. Rebuild => rerun this script, or the new pages will not hydrate.
import { createHash } from "node:crypto";
import { readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const root = process.argv.find((arg, index) => index > 1 && !arg.startsWith("--")) ?? "dist/client";
const checkOnly = process.argv.includes("--check");
const apiUrl = process.env.NEXT_PUBLIC_FAERIE_API_URL ?? "https://faerienews-backend.onrender.com";
const apiOrigin = new URL(apiUrl).origin;
// Image hosts that API records point at besides the API itself (checked against live data 2026-12-17):
// the old frontend host, and the production backend, which serves uploaded member/news/popup photos
// at absolute URLs stored in the database, whatever API URL this build uses.
const EXTRA_IMAGE_ORIGINS = ["https://faeriehouse.onrender.com", "https://faerienews-backend.onrender.com"];

// Files that may exist next to the output but must never be uploaded or served.
// Build by-products the Vite/Cloudflare plugins write into the client folder. Vercel would serve them:
// _headers (Cloudflare header rules), .assetsignore (Cloudflare upload list), .vite/manifest.json (maps
// source file paths to bundles).
// vinext-client-entry-manifest.json: vinext 1.x build manifest, referenced by no page or script.
const REMOVE = ["_headers", ".assetsignore", ".vite", ".gitignore", "vinext-client-entry-manifest.json"]; // .gitignore: written by `vercel link`
const FORBIDDEN = [
  { test: (path) => /(^|\/)\.env(\.|$)/.test(path), why: "environment file" },
  { test: (path) => /(^|\/)\.git(\/|$)/.test(path), why: "git metadata" },
  { test: (path) => /\.map$/.test(path), why: "source map" },
  { test: (path) => /\.(tsx?|mts|cts|py|log|sql|sqlite|db|bak|zip|tar|gz|7z|pem|key)$/.test(path), why: "source, log, archive or key file" },
  { test: (path) => /^(server|ssr)\//.test(path) || /vinext-server\.json$|wrangler\.json$/.test(path), why: "server build output" },
  { test: (path) => /(^|\/)(outputs|ui-review|docs|scripts|tests)\//.test(path), why: "internal review or documentation file" },
  { test: (path) => /^(\.vite\/|\.assetsignore$|_headers$|\.gitignore$|vinext-client-entry-manifest\.json$)/.test(path), why: "build by-product (manifest or host config)" },
];
// Build-time secrets (vinext 0.x prerenderSecret; vinext 1.x __VINEXT_*_SECRET / preview-mode keys, which
// live in dist/server only), the Vercel OIDC token and private keys must never reach the deploy folder.
const FORBIDDEN_CONTENT = [/prerenderSecret/, /__VINEXT_[A-Z_]*(SECRET|SIGNING_KEY|ENCRYPTION_KEY)/, /VERCEL_OIDC_TOKEN/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
// Local-only folders the Vercel CLI never uploads (.vercel holds the project link).
const SKIP_DIRS = new Set([".vercel"]);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(relative(root, full).split(sep).join("/"));
  }
  return out;
}

try { await stat(join(root, "index.html")); } catch {
  console.error(`No ${root}/index.html. Build the static export first (RENDER_STATIC_EXPORT=true npm run build).`);
  process.exit(1);
}

if (!checkOnly) for (const file of REMOVE) await rm(join(root, file), { force: true, recursive: true });
let files = await walk(root);
if (!checkOnly) {
  for (const file of files.filter((path) => /(^|\/)\.env/.test(path))) await rm(join(root, file), { force: true });
  files = await walk(root);
}

const problems = [];
for (const file of files) {
  const rule = FORBIDDEN.find((item) => item.test(file));
  if (rule) problems.push(`${file}: ${rule.why}`);
  if (/\.(html|js|css|json|rsc|txt|svg)$/.test(file)) {
    const text = await readFile(join(root, file), "utf8");
    const hit = FORBIDDEN_CONTENT.find((pattern) => pattern.test(text));
    if (hit) problems.push(`${file}: contains ${hit}`);
    if (/\.js$/.test(file) && /\/\/# sourceMappingURL=/.test(text)) problems.push(`${file}: references a source map`);
  }
}
if (problems.length) {
  console.error(`Refusing to deploy ${root}:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

// Hashes of every inline <script> in every exported page.
const hashes = new Set();
for (const file of files.filter((path) => path.endsWith(".html"))) {
  const html = await readFile(join(root, file), "utf8");
  for (const match of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    hashes.add(`'sha256-${createHash("sha256").update(match[1], "utf8").digest("base64")}'`);
  }
}

const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(" ")}`,
  // External stylesheet only; injected <style> elements are blocked. Inline style attributes stay
  // allowed: React server-renders CSS custom properties (--step, --x…) that drive the animations.
  "style-src 'self' 'unsafe-inline'",
  "style-src-elem 'self'",
  "style-src-attr 'unsafe-inline'",
  // data: = the small SVG textures inlined in globals.css. Photos in API records are hosted on the API
  // origin and on the Render copy of this site (faeriehouse.onrender.com).
  `img-src 'self' data: ${[...new Set([apiOrigin, ...EXTRA_IMAGE_ORIGINS])].join(" ")}`,
  "font-src 'self'",
  // The news/members API (app/faerie-home.tsx). Nothing else: no third-party lookups.
  `connect-src 'self' ${apiOrigin}`,
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), midi=(), display-capture=(), browsing-topics=()" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  // Strict-Transport-Security is already sent by Vercel for *.vercel.app (max-age=63072000; includeSubDomains; preload).
];

const vercel = {
  $schema: "https://openapi.vercel.sh/vercel.json",
  headers: [
    { source: "/(.*)", headers: security },
    // CSP only acts on documents; sending ~1.6 kB of hashes with every image, font and script is waste.
    { source: "/((?!assets/|_next/static/|fonts/|images/).*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
    // Social previews and the icon may be embedded by other sites (link unfurls, bookmarks).
    { source: "/(og\\.png|images/faerie-icon\\.png|images/faerie-icon-48\\.png|images/faerie-icon-180\\.png)", headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }] },
    // Content-hashed bundles: /assets (vinext 0.x), /_next/static (vinext 1.x: hashed chunks, build-id folders).
    { source: "/assets/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/_next/static/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/fonts/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    { source: "/images/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
  ],
};

// Vercel compiles header sources with path-to-regexp, which rejects nested groups.
for (const { source } of vercel.headers) {
  // A lookahead like (?!...) inside a group is accepted; a nested capture group is not.
  const stack = [];
  const text = source.replace(/\\./g, "");
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") {
      const lookaround = text[i + 1] === "?";
      if (!lookaround && stack.length) { console.error(`Invalid Vercel header source (nested group): ${source}`); process.exit(1); }
      stack.push(lookaround);
    } else if (text[i] === ")") stack.pop();
  }
  const depth = stack.length;
  if (depth !== 0 || !source.startsWith("/")) { console.error(`Invalid Vercel header source: ${source}`); process.exit(1); }
}

if (checkOnly) {
  const current = JSON.parse(await readFile(join(root, "vercel.json"), "utf8").catch(() => "{}"));
  if (JSON.stringify(current) !== JSON.stringify(vercel)) { console.error("dist/client/vercel.json is missing or stale: run npm run vercel:prepare"); process.exit(1); }
  console.log(`OK: ${files.length} files, ${hashes.size} inline script hashes, vercel.json current.`);
} else {
  await writeFile(join(root, "vercel.json"), `${JSON.stringify(vercel, null, 2)}\n`);
  // Defense in depth for the upload itself.
  await writeFile(join(root, ".vercelignore"), [".env", ".env.*", "*.map", "_headers", ".assetsignore", ".vite", ".git", "vinext-client-entry-manifest.json", ""].join("\n"));
  console.log(`Prepared ${root}: ${files.length} files checked, ${hashes.size} inline script hashes in the CSP.`);
}
