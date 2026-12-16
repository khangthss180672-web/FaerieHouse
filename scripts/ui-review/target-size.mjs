// Touch-target sizes at 390px: counts buttons/links under 44px (WCAG 2.5.5 AAA) and under 24px (WCAG 2.5.8 AA).
// node scripts/ui-review/target-size.mjs <baseUrl>
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:5173";
const views = [["home", "/?campus=hcm"], ["members", "/?campus=hcm", "Members"], ["news", "/?campus=hcm", "News"], ["story", "/?campus=hcm&story=2026-25-08-kick-off"], ["qn-home", "/quy-nhon/"]];
const browser = await chromium.launch();
const out = {};
for (const [id, path, nav] of views) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, bypassCSP: true });
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  await page.addStyleTag({ content: ".event-promo-dialog{display:none!important}" });
  if (nav) { await page.locator(".menu-toggle").click(); await page.waitForTimeout(500); await page.locator("#site-main-nav button", { hasText: nav }).first().click(); await page.waitForTimeout(900); }
  out[id] = await page.evaluate(() => {
    const items = [...document.querySelectorAll("button, a[href], input, select, [role=button]")].filter((el) => {
      const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest(".skip-link, #site-main-nav:not(.is-open)");
    });
    const describe = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`;
    const under44 = items.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; });
    const under24 = items.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 24 || r.height < 24; });
    return { total: items.length, under44: under44.length, under24: under24.length, samples44: [...new Set(under44.map(describe))].slice(0, 6), samples24: [...new Set(under24.map(describe))].slice(0, 4) };
  });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
