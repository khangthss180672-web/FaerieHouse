// Internal link and asset check against a served static build.
// node scripts/ui-review/link-check.mjs <baseUrl>
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://127.0.0.1:4402";
const pages = ["/", "/?campus=hcm", "/quy-nhon/", "/?campus=hcm&story=2026-25-08-kick-off", "/does-not-exist"];
const browser = await chromium.launch();
const page = await browser.newPage();
const internal = new Map(); const external = new Set();
for (const path of pages) {
  await page.goto(base + path, { waitUntil: "load" });
  const urls = await page.evaluate(() => [
    ...[...document.querySelectorAll("a[href]")].map((a) => a.href),
    ...[...document.querySelectorAll("img[src]")].map((img) => img.src),
    ...[...document.querySelectorAll("link[href]")].map((l) => l.href),
  ]);
  for (const url of urls) {
    const u = new URL(url);
    if (u.origin === new URL(base).origin) internal.set(u.pathname + u.search, path); else if (u.protocol.startsWith("http")) external.add(u.hostname);
  }
}
const failures = [];
for (const [target, from] of internal) {
  const response = await page.request.get(base + target);
  if (response.status() >= 400) failures.push(`${response.status()} ${target} (from ${from})`);
}
await browser.close();
console.log(JSON.stringify({ base, checkedInternal: internal.size, failures, externalHosts: [...external].sort() }, null, 2));
