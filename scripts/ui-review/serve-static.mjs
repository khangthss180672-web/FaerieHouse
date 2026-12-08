// Minimal static server with gzip, used to measure static-export builds the way a CDN serves them.
// node scripts/ui-review/serve-static.mjs <dir> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const [root = "dist/client", port = "4400"] = process.argv.slice(2);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".rsc": "text/x-component",
  ".woff2": "font/woff2", ".ico": "image/x-icon",
};
const compressible = new Set([".html", ".js", ".css", ".json", ".svg", ".rsc"]);

async function resolveFile(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, "");
  for (const candidate of [clean, join(clean, "index.html"), `${clean}.html`]) {
    try { if ((await stat(join(root, candidate))).isFile()) return join(root, candidate); } catch { /* try next */ }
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
  if (compressible.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
    body = gzipSync(body, { level: 9 });
    headers["content-encoding"] = "gzip";
  }
  res.writeHead(file ? 200 : 404, headers);
  res.end(body);
}).listen(Number(port), "127.0.0.1", () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
