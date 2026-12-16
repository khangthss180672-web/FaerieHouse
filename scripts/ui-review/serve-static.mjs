// Minimal static server with gzip, used to measure static-export builds the way a CDN serves them.
// node scripts/ui-review/serve-static.mjs <dir> <port>
// If <dir>/vercel.json exists (npm run vercel:prepare), its headers are applied the way Vercel
// applies them, so CSP and other security headers can be tested locally before a deploy.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const [rootArg = "dist/client", port = "4400"] = process.argv.slice(2);
// HOST defaults to loopback. Set it (e.g. 0.0.0.0) only inside an isolated container network,
// such as the one used for the OWASP ZAP baseline scan.
const host = process.env.HOST ?? "127.0.0.1";
const root = resolve(rootArg);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".rsc": "text/x-component",
  ".woff2": "font/woff2", ".ico": "image/x-icon",
};
const compressible = new Set([".html", ".js", ".css", ".json", ".svg", ".rsc"]);

// Vercel "source" patterns used by prepare-vercel.mjs are plain regex groups, e.g. "/assets/(.*)".
const rules = await readFile(join(root, "vercel.json"), "utf8")
  .then((text) => JSON.parse(text).headers.map((rule) => ({ pattern: new RegExp(`^${rule.source}$`), headers: rule.headers })))
  .catch(() => []);

async function resolveFile(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  for (const candidate of [decoded, join(decoded, "index.html"), `${decoded}.html`]) {
    const full = resolve(root, `.${sep}${candidate}`);
    if (full !== root && !full.startsWith(root + sep)) return null; // no escaping the served folder
    try { if ((await stat(full)).isFile()) return full; } catch { /* try next */ }
  }
  return null;
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const file = await resolveFile(url.pathname === "/" ? "index.html" : url.pathname);
  const target = file ?? join(root, "404.html");
  const ext = extname(target);
  let body = await readFile(target);
  const headers = { "content-type": types[ext] ?? "application/octet-stream", "cache-control": "no-cache" };
  for (const rule of rules) if (rule.pattern.test(url.pathname)) for (const { key, value } of rule.headers) headers[key.toLowerCase()] = value;
  if (compressible.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
    body = gzipSync(body, { level: 9 });
    headers["content-encoding"] = "gzip";
  }
  res.writeHead(file ? 200 : 404, headers);
  res.end(body);
}).listen(Number(port), host, () => console.log(`serving ${root} on http://${host}:${port}${rules.length ? " (with vercel.json headers)" : ""}`));
