// Content-preservation check: compares the visible, non-decorative text of every view
// between two builds and lists strings that exist on the baseline but not on the candidate.
// node scripts/ui-review/copy-diff.mjs <baselineUrl> <candidateUrl> [out.json]
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const [baseUrl, candUrl, outFile] = process.argv.slice(2);
const views = [
  { id: "home", path: "/?campus=hcm" },
  { id: "members", path: "/?campus=hcm", nav: "Members" },
  { id: "news", path: "/?campus=hcm", nav: "News" },
  { id: "top20", path: "/?campus=hcm", nav: "Members", then: ".members-top-link" },
  { id: "story", path: "/?campus=hcm&story=2026-25-08-kick-off" },
  { id: "qn-home", path: "/quy-nhon/" },
  { id: "qn-members", path: "/quy-nhon/", nav: "Members" },
  { id: "qn-top20", path: "/quy-nhon/", nav: "Members", then: ".members-top-link" },
  { id: "qn-news", path: "/quy-nhon/", nav: "News" },
  { id: "qn-story", path: "/quy-nhon/?story=2026-08-09-qn-ra-mat-tsv" },
  { id: "not-found", path: "/khong-ton-tai" },
];

async function texts(page, url, view) {
  await page.goto(url + view.path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  if (view.nav) await page.locator("#site-main-nav button", { hasText: view.nav }).first().click({ force: true, timeout: 8000 });
  if (view.then) await page.locator(view.then).first().click({ force: true, timeout: 8000 });
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const out = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || el.closest("[aria-hidden=true], script, style, noscript, template")) continue;
      const text = node.textContent.replace(/\s+/g, " ").trim();
      if (text.length > 1) out.add(text);
    }
    // Accessible names that are not text nodes (alt, aria-label, placeholder).
    document.querySelectorAll("img[alt], [aria-label], input[placeholder]").forEach((el) => {
      if (el.closest("[aria-hidden=true]")) return;
      const value = (el.getAttribute("alt") || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim();
      if (value.length > 1) out.add(`[attr] ${value}`);
    });
    return [...out];
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
  const s = document.createElement("style"); s.textContent = ".event-promo-dialog{display:none!important}"; document.head.appendChild(s);
}));
const report = [];
const norm = (s) => s.toLocaleLowerCase("vi").replace(/[✦↗→↓←·•◇|/]/g, " ").replace(/\s+/g, " ").trim();
for (const view of views) {
  const before = await texts(page, baseUrl, view);
  const after = await texts(page, candUrl, view);
  const afterNorm = new Set(after.map(norm));
  const afterJoined = after.map(norm).join(" ¶ ");
  // A baseline string counts as kept if it appears whole, or inside a longer candidate string.
  const missing = before.filter((t) => !afterNorm.has(norm(t)) && !afterJoined.includes(norm(t)));
  const beforeNorm = new Set(before.map(norm));
  const added = after.filter((t) => !beforeNorm.has(norm(t)));
  report.push({ view: view.id, beforeCount: before.length, afterCount: after.length, missing, addedCount: added.length, added });
  console.log(`\n## ${view.id}: ${before.length} → ${after.length} strings, ${missing.length} missing`);
  for (const t of missing) console.log("  - " + t.slice(0, 140));
}
if (outFile) await writeFile(outFile, JSON.stringify(report, null, 2));
await browser.close();
