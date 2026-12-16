// UI Review capture: node scripts/ui-review/capture.mjs <baseUrl> <outDir> [browser]
// Captures every view of the single-page app at desktop/tablet/mobile plus key flows,
// and writes checks.json (console errors, horizontal overflow, broken images).
import { chromium, firefox, webkit } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [baseUrl = "http://localhost:5173", outDir = "outputs/ui-review/after", browserName = "chromium"] = process.argv.slice(2);
const engines = { chromium, firefox, webkit };
const viewports = { desktop: { width: 1440, height: 900 }, tablet: { width: 768, height: 1024 }, mobile: { width: 390, height: 844 } };
const extraWidths = [360, 430, 1024, 1280, 1920];

// Views are reached by clicking the real navigation, because tabs are client state.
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

async function open(page, view, width) {
  await page.goto(baseUrl + view.path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  await page.addStyleTag({ content: ".event-promo-dialog{display:none!important}" });
  if (view.nav) {
    if (width < 1100) { const t = page.locator(".menu-toggle"); if (await t.isVisible()) await t.click(); }
    await page.locator("#site-main-nav button", { hasText: view.nav }).first().click({ force: true, timeout: 8000 });
  }
  if (view.then) await page.locator(view.then).first().click({ force: true, timeout: 8000 });
  await page.waitForTimeout(900);
  // Reveal every scroll-triggered element so full-page shots are complete.
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((n) => n.classList.add("is-visible")));
  // Load every image (lazy ones included) and scroll instantly, so smooth scrolling
  // cannot leave the page mid-animation when the screenshot is taken.
  await page.evaluate(async () => {
    document.querySelectorAll("img[loading=lazy]").forEach((img) => { img.loading = "eager"; });
    // Chromium may evict decoded images while painting a tall full-page shot; sync decoding
    // makes it paint them instead of leaving the frame blank.
    document.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; });
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 30)); }
    await Promise.race([
      Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); }))),
      new Promise((r) => setTimeout(r, 20000)),
    ]);
    // A loaded image can still be undecoded (decoding="async"); full-page shots would then
    // show an empty frame. Decode everything before the screenshot.
    await Promise.race([
      Promise.all([...document.images].map((img) => (img.decode ? img.decode().catch(() => {}) : 0))),
      new Promise((r) => setTimeout(r, 8000)),
    ]);
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(400);
}

async function audit(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - doc.clientWidth;
    const broken = [...document.images].filter((img) => img.complete && img.naturalWidth === 0 && img.src).map((img) => img.src);
    const smallTargets = [...document.querySelectorAll("button, a[href]")].filter((el) => {
      const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      return r.width > 0 && s.visibility !== "hidden" && (r.height < 32 || r.width < 32) && !el.closest(".event-gallery-dots,.skip-link,.member-profile-certificates,.student-faq p,.news-story-prose");
    }).length;
    return { overflow, broken, smallTargets };
  });
}

// ONLY=view-a,view-b recaptures just those views (no flows or width sweep) and merges into checks.json.
const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
const browser = await engines[browserName].launch();
const report = [];
await mkdir(join(outDir, "flows"), { recursive: true });

for (const [vpName, vp] of Object.entries(viewports)) {
  const context = await browser.newContext({ viewport: vp, reducedMotion: "no-preference", bypassCSP: true /* the tool injects a style to hide the promo; CSP blocks that by design */ });
  const page = await context.newPage();
  for (const view of views) {
    if (only && !only.has(view.id)) continue;
    const errors = [];
    page.removeAllListeners("console");
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
    // A view whose control is absent with the data being served (e.g. no top-20 link for an API
    // roster) is reported as skipped instead of aborting the whole capture.
    try { await open(page, view, vp.width); } catch (error) {
      report.push({ view: view.id, viewport: vpName, width: vp.width, skipped: error.message.split("\n")[0] });
      continue;
    }
    await page.screenshot({ path: join(outDir, `${view.id}--${vpName}.png`), fullPage: false });
    await page.screenshot({ path: join(outDir, `${view.id}--${vpName}--full.png`), fullPage: true });
    report.push({ view: view.id, viewport: vpName, width: vp.width, ...(await audit(page)), consoleErrors: errors });
  }

  if (only) { await context.close(); continue; }
  // Flows (each step is best-effort so one failure does not hide the rest)
  const step = async (fn) => { try { await fn(); } catch (e) { report.push({ view: "flow-error", viewport: vpName, error: String(e).slice(0, 160) }); } };
  await step(async () => {
  await open(page, views[0], vp.width);
  if (vp.width < 1100) {
    const toggle = page.locator(".menu-toggle");
    if (await toggle.isVisible()) { await toggle.click(); await page.waitForTimeout(450); await page.screenshot({ path: join(outDir, "flows", `menu-open--${vpName}.png`) }); await toggle.click(); }
  }
  await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Tab");
  await page.screenshot({ path: join(outDir, "flows", `keyboard-focus--${vpName}.png`) });
  });
  await step(async () => {
  await open(page, views[1], vp.width);
  const filter = page.locator(".role-filter button").nth(3);
  if (await filter.count()) { await filter.click({ force: true, timeout: 5000 }); await page.waitForTimeout(500); await page.screenshot({ path: join(outDir, "flows", `member-filter--${vpName}.png`) }); await page.locator(".role-filter button").first().click({ force: true, timeout: 5000 }); }
  });
  await step(async () => {
  const card = page.locator(".member-card-button").first();
  if (await card.count()) {
    if (vpName === "desktop") { await card.hover(); await page.waitForTimeout(350); await card.screenshot({ path: join(outDir, "flows", `member-card-hover--${vpName}.png`) }); }
    await card.click({ force: true, timeout: 5000 }); await page.waitForTimeout(700);
    await page.screenshot({ path: join(outDir, "flows", `member-profile--${vpName}.png`) });
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  }
  });
  await step(async () => {
  await open(page, views[0], vp.width);
  const gallery = page.locator(".event-photo-gallery").first();
  if (await gallery.count()) { await gallery.scrollIntoViewIfNeeded(); const next = gallery.locator(".event-gallery-arrow.next"); if (await next.isVisible()) await next.click({ force: true, timeout: 5000 }); await page.waitForTimeout(800); await page.screenshot({ path: join(outDir, "flows", `gallery-next--${vpName}.png`) }); }
  });
  await context.close();
}

// Responsive overflow sweep at the extra widths required by the brief.
for (const width of only ? [] : extraWidths) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, bypassCSP: true });
  const page = await context.newPage();
  for (const view of [views[0], views[1], views[2], views[4]]) {
    await open(page, view, width);
    report.push({ view: view.id, viewport: `w${width}`, width, ...(await audit(page)), consoleErrors: [] });
    if (width === 360 || width === 1920) await page.screenshot({ path: join(outDir, `${view.id}--w${width}.png`) });
  }
  await context.close();
}

let merged = report;
if (only) {
  const previous = JSON.parse(await readFile(join(outDir, "checks.json"), "utf8")).report;
  merged = [...previous.filter((row) => !(only.has(row.view) && Object.keys(viewports).includes(row.viewport))), ...report];
}
await writeFile(join(outDir, "checks.json"), JSON.stringify({ baseUrl, browser: browserName, at: new Date().toISOString(), report: merged }, null, 2));
await browser.close();
const bad = report.filter((r) => r.overflow > 0 || r.broken.length);
console.log(`captured ${report.length} checks; overflow/broken on ${bad.length}:`, bad.map((r) => `${r.view}@${r.viewport}(${r.overflow}px,${r.broken.length} img)`).join(" "));
