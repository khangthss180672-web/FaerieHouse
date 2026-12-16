// Motion clips for the review board (Playwright Chromium screen recordings, WebM).
// node scripts/ui-review/record-motion.mjs <baseUrl> <outDir> [clip,clip]
// Each clip is a scripted walk through one interaction on the served static build.
// Convert to MP4 afterwards with ffmpeg (see TEST_REPORT.md) so every browser can play them.
import { chromium } from "playwright";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

const [base = "http://127.0.0.1:4405", outDir = "outputs/ui-review/motion", pick] = process.argv.slice(2);
const only = pick ? new Set(pick.split(",")) : null;
const desktop = { width: 1280, height: 720 };
const mobile = { width: 390, height: 844 };
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

const wait = (page, ms) => page.waitForTimeout(ms);
async function glide(page, from, to, steps = 28) {
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    await wait(page, 24);
  }
}
async function wheel(page, total, step = 90, pause = 45) {
  for (let y = 0; y < total; y += step) { await page.mouse.wheel(0, step); await wait(page, pause); }
}
async function nav(page, label, isMobile = false) {
  if (isMobile) { await page.locator(".menu-toggle").click(); await wait(page, 650); }
  await page.locator("#site-main-nav button", { hasText: label }).first().click();
}
async function hoverAcross(page, locator) {
  const box = await locator.boundingBox();
  if (!box) return;
  await glide(page, { x: box.x + box.width * .15, y: box.y + box.height * .2 }, { x: box.x + box.width * .85, y: box.y + box.height * .75 }, 34);
  await glide(page, { x: box.x + box.width * .85, y: box.y + box.height * .75 }, { x: box.x + box.width * .2, y: box.y + box.height * .8 }, 24);
}

const clips = {
  // Hero entrance: staggered title, seal, emblem aura, particles and forest layers.
  "hero-intro": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "commit" });
    await wait(page, 6500);
    await glide(page, { x: 300, y: 360 }, { x: 1000, y: 300 }, 40);
    await wait(page, 1200);
  } },
  // Tab changes play the veil transition (dark wash + gold beam) under the header.
  "tab-transitions": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await wait(page, 2200);
    for (const label of ["Members", "News", "Home"]) { await nav(page, label); await wait(page, 2400); }
  } },
  // Scroll reveals: chapter numerals, kicker bars drawing in, cards rising.
  "scroll-reveals": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await wait(page, 1500);
    await page.mouse.move(640, 400);
    await wheel(page, 5200, 80, 55);
    await wait(page, 1200);
  } },
  // Champion cards: pointer spotlight, gentle tilt and rim light, then a role filter.
  "champion-cards": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await nav(page, "Members");
    await wait(page, 1600);
    const cards = page.locator(".member-card-button");
    await cards.nth(0).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy({ top: -90, behavior: "instant" }));
    await wait(page, 900);
    for (const index of [0, 1, 2]) await hoverAcross(page, cards.nth(index));
    await page.mouse.move(20, 700);
    await wait(page, 600);
    const filter = page.locator(".role-filter button").nth(3);
    if (await filter.count()) {
      await filter.scrollIntoViewIfNeeded(); await filter.click(); await wait(page, 1600);
      await page.locator(".role-filter button").first().click(); await wait(page, 1200);
    }
  } },
  // Member profile dialog open and close.
  "profile-dialog": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await nav(page, "Members");
    await wait(page, 1400);
    const card = page.locator(".member-card-button").nth(1);
    await card.scrollIntoViewIfNeeded(); await wait(page, 600);
    await card.hover(); await wait(page, 700);
    await card.click(); await wait(page, 3200);
    await page.keyboard.press("Escape"); await wait(page, 1400);
  } },
  // Top 20: sealed slots, the mystery card aura and its hover.
  "top20": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await nav(page, "Members");
    await wait(page, 900);
    await page.locator(".members-top-link").first().click();
    await wait(page, 2600);
    const mystery = page.locator(".champion-card-mystery").first();
    if (await mystery.count()) { await mystery.scrollIntoViewIfNeeded(); await wait(page, 500); await hoverAcross(page, mystery); }
    await page.mouse.move(20, 700);
    await wheel(page, 900, 70, 60);
    await wait(page, 1800);
  } },
  // Story page photo gallery.
  "story-gallery": { viewport: desktop, run: async (page) => {
    await page.goto(base + "/?campus=hcm&story=2026-25-08-kick-off", { waitUntil: "networkidle" });
    await wait(page, 1800);
    const gallery = page.locator(".event-photo-gallery").first();
    if (await gallery.count()) {
      await gallery.scrollIntoViewIfNeeded(); await wait(page, 800);
      const next = gallery.locator(".event-gallery-arrow.next");
      for (let i = 0; i < 3; i += 1) { if (await next.isVisible()) { await next.click(); await wait(page, 1300); } }
    }
  } },
  // Mobile: menu open, navigate to Members, scroll the champion grid.
  "mobile-menu": { viewport: mobile, mobile: true, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await wait(page, 2200);
    await nav(page, "Members", true);
    await wait(page, 1800);
    await page.evaluate(async () => { for (let i = 0; i < 26; i += 1) { window.scrollBy(0, 60); await new Promise((r) => setTimeout(r, 50)); } });
    await wait(page, 1200);
  } },
  // Mobile home scroll.
  "mobile-scroll": { viewport: mobile, mobile: true, run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await wait(page, 2000);
    await page.evaluate(async () => { for (let i = 0; i < 90; i += 1) { window.scrollBy(0, 70); await new Promise((r) => setTimeout(r, 55)); } });
    await wait(page, 1000);
  } },
  // Reduced motion: the same tab changes with no veil, no particles and no reveal animation.
  "reduced-motion": { viewport: desktop, reducedMotion: "reduce", run: async (page) => {
    await page.goto(base + "/?campus=hcm", { waitUntil: "networkidle" });
    await wait(page, 1800);
    for (const label of ["Members", "News"]) { await nav(page, label); await wait(page, 1800); }
  } },
};

for (const [name, clip] of Object.entries(clips)) {
  if (only && !only.has(name)) continue;
  const tmp = join(outDir, `_rec-${name}`);
  await rm(tmp, { recursive: true, force: true });
  const context = await browser.newContext({
    viewport: clip.viewport, deviceScaleFactor: 1, isMobile: !!clip.mobile, hasTouch: !!clip.mobile,
    reducedMotion: clip.reducedMotion ?? "no-preference", recordVideo: { dir: tmp, size: clip.viewport }, bypassCSP: true,
  });
  // Same safety net as the screenshots: the backend-driven promo dialog never opens on these builds.
  await context.addInitScript(() => {
    const add = () => { const s = document.createElement("style"); s.textContent = ".event-promo-dialog{display:none!important}"; (document.head || document.documentElement).appendChild(s); };
    if (document.documentElement) add(); else document.addEventListener("readystatechange", add, { once: true });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try { await clip.run(page); } catch (error) { errors.push(String(error).slice(0, 200)); }
  await context.close();
  const [file] = (await readdir(tmp)).filter((f) => f.endsWith(".webm"));
  await rename(join(tmp, file), join(outDir, `${name}.webm`));
  await rm(tmp, { recursive: true, force: true });
  console.log(`${name}: ${errors.length ? "errors " + JSON.stringify(errors) : "ok"}`);
}
await browser.close();
