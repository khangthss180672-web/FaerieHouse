// Typography options on the same build: node scripts/ui-review/type-options.mjs <baseUrl> <outDir> [A,B,C]
// A = Chakra Petch + Be Vietnam Pro (as shipped). B and C swap only the display/interface family
// through the type tokens (Barlow Condensed, Exo 2 loaded from Google Fonts for this test), with
// size compensation so each face is judged at its best rather than at A's metrics.
// Body text stays Be Vietnam Pro in every option.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const [base = "http://localhost:5173", out = "outputs/ui-review/typography", pick = "A,B,C"] = process.argv.slice(2);
const options = {
  A: null,
  B: { href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&display=swap", css: `:root {
    --font-display: "Barlow Condensed", "Chakra Petch Fallback", sans-serif;
    --fs-hero: clamp(72px, 8.4vw + 46px, 184px); --fs-page-title: clamp(48px, 6vw + 20px, 124px); --fs-page-title-long: clamp(38px, 4.2vw + 18px, 90px);
    --fs-statement: clamp(40px, 6vw + 16px, 118px); --fs-h2: clamp(36px, 3.8vw + 16px, 76px); --fs-h3: clamp(26px, 1.6vw + 16px, 40px); --fs-h4: clamp(21px, .6vw + 17px, 27px);
    --fs-story-title: clamp(36px, 3.2vw + 20px, 76px); --fs-title-xl: clamp(34px, 2vw + 24px, 54px); --fs-stat: clamp(38px, 2.8vw + 20px, 60px); --fs-date: clamp(46px, 4vw + 18px, 84px);
    --fs-ui: 16px; --fs-label: 15px; --fs-meta: 14px; --fs-micro: 13px; --fs-lg: 21px; --fs-xl: 23px; }` },
  C: { href: "https://fonts.googleapis.com/css2?family=Exo+2:wght@500;600;700&display=swap", css: `:root {
    --font-display: "Exo 2", "Chakra Petch Fallback", sans-serif;
    --fs-hero: clamp(56px, 6.6vw + 36px, 148px); --fs-h2: clamp(28px, 3vw + 13px, 60px); --fs-page-title: clamp(38px, 4.8vw + 16px, 98px); }` },
};
const devices = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

async function settle(page, option) {
  await page.addStyleTag({ content: ".event-promo-dialog{display:none!important}" });
  if (option) { await page.addStyleTag({ url: option.href }); await page.addStyleTag({ content: option.css }); }
  await page.evaluate(async () => {
    document.querySelectorAll("[data-reveal]").forEach((n) => n.classList.add("is-visible"));
    document.querySelectorAll("img[loading=lazy]").forEach((img) => { img.loading = "eager"; });
    document.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; });
    await document.fonts.ready;
    await Promise.race([Promise.all([...document.images].map((img) => (img.decode ? img.decode().catch(() => {}) : 0))), new Promise((r) => setTimeout(r, 6000))]);
  });
  await page.waitForTimeout(500);
}
async function go(page, path, option) { await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {}); await settle(page, option); }
async function nav(page, label, mobile) {
  if (mobile) { await page.locator(".menu-toggle").click(); await page.waitForTimeout(500); }
  await page.locator("#site-main-nav button", { hasText: label }).first().click({ force: true });
  await page.waitForTimeout(900);
}
async function scrollTo(page, selector, offset = 0) {
  await page.evaluate(([s, o]) => { const el = document.querySelector(s); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: "instant" }); }, [selector, offset]);
  await page.waitForTimeout(700);
}

const browser = await chromium.launch();
for (const key of pick.split(",")) {
  const option = options[key];
  const dir = join(out, key);
  await mkdir(dir, { recursive: true });
  for (const [device, viewport] of Object.entries(devices)) {
    const mobile = device === "mobile";
    const page = await browser.newPage({ viewport, bypassCSP: true });
    const shot = (name) => page.screenshot({ path: join(dir, `${name}--${device}.png`) });
    await go(page, "/?campus=hcm", option);
    await shot("hero");
    if (mobile) { await page.locator(".menu-toggle").click(); await page.waitForTimeout(600); await shot("nav"); await page.locator(".menu-toggle").click(); await page.waitForTimeout(400); }
    else await page.screenshot({ path: join(dir, `nav--${device}.png`), clip: { x: 0, y: 0, width: 1440, height: 120 } });
    await scrollTo(page, ".realm-chronicles", mobile ? 70 : 90);
    await shot("stories");
    await nav(page, "Members", mobile);
    await settle(page, null);
    await scrollTo(page, ".directory", mobile ? 70 : 76);
    await shot("members");
    const card = page.locator(".member-card-button").nth(2);
    await card.click({ force: true }); await page.waitForTimeout(900);
    await shot("profile");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await go(page, "/?campus=hcm&story=2026-25-08-kick-off", option);
    await scrollTo(page, ".news-story-heading", mobile ? 160 : 240);
    await shot("event");
    await page.close();
  }
  console.log(`option ${key} captured`);
}
await browser.close();
