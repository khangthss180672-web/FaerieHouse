// Quick single-shot helper used while iterating on the design.
// node scripts/ui-review/shoot.mjs <out.png> <width> <path> [nav] [scrollSelector] [full]
import { chromium } from "playwright";

const [out, width = "1440", path = "/?campus=hcm", nav = "", selector = "", full = ""] = process.argv.slice(2);
const base = process.env.BASE_URL ?? "http://localhost:5173";
const w = Number(width);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : w < 900 ? 1024 : 900 }, bypassCSP: true });
await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
await page.addStyleTag({ content: ".event-promo-dialog{display:none!important}" });
if (nav) {
  if (w < 1024) await page.locator(".menu-toggle").click();
  await page.locator("#site-main-nav button", { hasText: nav }).first().click({ force: true });
  await page.waitForTimeout(700);
}
await page.evaluate(async () => {
  document.querySelectorAll("img[loading=lazy]").forEach((img) => { img.loading = "eager"; });
  document.querySelectorAll("[data-reveal]").forEach((n) => n.classList.add("is-visible"));
  await Promise.race([
    Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); }))),
    new Promise((r) => setTimeout(r, 8000)),
  ]);
});
if (selector) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "instant" });
  }, selector);
}
await page.waitForTimeout(900);
await page.screenshot({ path: out, fullPage: full === "full" });
await browser.close();
