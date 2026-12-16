// End-to-end check against a REAL Faerie API (no request mocking, real CORS).
// Usage: node scripts/ui-review/api-integration.mjs <siteUrl> <apiUrl> [siteOrigin]
// siteOrigin: the production origin baked into the build (its absolute favicon URL is cross-origin
// only when testing locally, so CSP reports about that origin are ignored).
// The site must have been built with NEXT_PUBLIC_FAERIE_API_URL=<apiUrl>.
// Checks: members list + profile, news + story gallery, event popup, loading state, API-failure
// fallback, Quy Nhơn, and that no API response carries internal or private fields.
import { chromium } from "playwright";

const [siteUrl = "http://127.0.0.1:4411", apiUrl = "http://127.0.0.1:10001", siteOrigin = ""] = process.argv.slice(2);
const site = siteUrl.replace(/\/$/, "");
const api = apiUrl.replace(/\/$/, "");
const FORBIDDEN_KEYS = ["history", "createdBy", "savedBy", "savedAt", "updatedAt", "birthDate", "birthdayPublic", "passwordHash", "status"];
const results = [];
const check = (label, ok, detail = "") => { results.push({ label, ok }); console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`); };
const keysDeep = (value) => (Array.isArray(value) ? value.flatMap(keysDeep)
  : value && typeof value === "object" ? Object.entries(value).flatMap(([key, item]) => [key, ...keysDeep(item)]) : []);

const expected = {};
for (const campus of ["hcm", "quy-nhon"]) {
  expected[campus] = {
    members: await (await fetch(`${api}/api/v1/members?year=2026&campus=${campus}`)).json(),
    news: await (await fetch(`${api}/api/v1/news?campus=${campus}`)).json(),
    popup: await (await fetch(`${api}/api/v1/popup?campus=${campus}`)).json(),
  };
}

const browser = await chromium.launch();

async function open(path, { apiBlocked = false, apiDelayMs = 0 } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const apiResponses = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !(siteOrigin && message.text().includes(`'${siteOrigin}/`))) errors.push(message.text());
  });
  if (apiBlocked) await page.route(`${api}/**`, (route) => route.abort());
  if (apiDelayMs) await page.route(`${api}/**`, async (route) => { await new Promise((done) => setTimeout(done, apiDelayMs)); await route.continue(); });
  page.on("response", async (response) => {
    if (!response.url().startsWith(api)) return;
    let body = null;
    try { body = await response.json(); } catch { /* images */ }
    apiResponses.push({ url: response.url(), status: response.status(), acao: response.headers()["access-control-allow-origin"], body });
  });
  await page.goto(`${site}${path}`, { waitUntil: "domcontentloaded" });
  return { context, page, apiResponses, errors };
}

const newsStatus = (page) => page.locator(".news-sync-status").textContent();
async function showTab(page, name) {
  const toggle = page.locator(".menu-toggle");
  if (await toggle.isVisible()) await toggle.click();
  await page.locator("#site-main-nav button", { hasText: name }).click();
}

// 1. HCM: popup, members, profile, news, story gallery, no private fields over the wire.
{
  const { context, page, apiResponses, errors } = await open("/?campus=hcm");
  await page.waitForLoadState("networkidle");
  const json = apiResponses.filter((row) => row.body);
  check("HCM: members/news/popup requests succeed with CORS", ["members", "news", "popup"].every((kind) => json.some((row) => row.url.includes(`/api/v1/${kind}`) && row.status === 200 && row.acao === new URL(site).origin)),
    json.map((row) => `${new URL(row.url).pathname} ${row.status} acao=${row.acao}`).join(", "));
  const leaked = [...new Set(json.flatMap((row) => keysDeep(row.body)).filter((key) => FORBIDDEN_KEYS.includes(key)))];
  check("HCM: API responses carry no internal/private fields", leaked.length === 0, leaked.join(", "));

  const popupEnabled = expected.hcm.popup.popup.enabled;
  const promo = page.locator(".event-promo-dialog");
  if (popupEnabled) {
    await promo.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
    const visible = await promo.isVisible();
    check("HCM: event popup opens with API title", visible && (await promo.textContent()).includes(expected.hcm.popup.popup.title));
    const imageOk = await promo.locator("img").first().evaluate((img) => img.complete && img.naturalWidth > 0).catch(() => false);
    check("HCM: event popup image loads", imageOk);
    await page.locator(".event-promo-close").click();
  } else {
    check("HCM: no popup when the API disables it", !(await promo.isVisible()));
  }

  await showTab(page, "Members");
  const cards = page.locator(".member-card-button");
  await cards.first().waitFor();
  const shown = await cards.count();
  check("HCM: members list shows every API member", shown === expected.hcm.members.total, `${shown} cards, API total ${expected.hcm.members.total}`);
  await page.locator(".member-card-button img").evaluateAll((imgs) => imgs.forEach((img) => { img.loading = "eager"; }));
  await page.waitForTimeout(3000);
  const brokenPhotos = await page.locator(".member-card-button img").evaluateAll((imgs) => imgs.filter((img) => img.complete && img.naturalWidth === 0 && img.checkVisibility()).length);
  check("HCM: member photos load (or fall back to initials)", brokenPhotos === 0, `${brokenPhotos} broken`);
  const first = expected.hcm.members.members[0];
  await cards.first().click();
  const dialog = page.locator(".member-profile-panel");
  await dialog.waitFor();
  const dialogText = await dialog.textContent();
  check("Member profile opens with the API member", dialogText.includes(first.fullName || first.name), first.name);
  check("Member profile shows no birth year", /Sinh nhật/.test(dialogText) && !/\b(19|20)\d{2}-\d{2}-\d{2}\b|\d{2}\/\d{2}\/(19|20)\d{2}/.test(dialogText));
  await page.keyboard.press("Escape");

  await showTab(page, "News");
  await page.waitForFunction(() => !/Đang đồng bộ/.test(document.querySelector(".news-sync-status")?.textContent ?? ""), null, { timeout: 15_000 }).catch(() => {});
  check("HCM: news status reports success", (await newsStatus(page)) === "Tin tức đã được cập nhật.", await newsStatus(page));
  const titles = await page.locator(".news-card").allTextContents();
  const missing = expected.hcm.news.news.filter((item) => !titles.some((text) => text.includes(item.title)));
  check("HCM: every API news item is listed", missing.length === 0, `${titles.length} cards, ${missing.length} missing`);
  await page.locator(".news-card-link").first().click();
  const gallery = page.locator(".news-story-gallery-grid");
  await gallery.waitFor({ timeout: 10_000 });
  await page.waitForTimeout(1500);
  const loaded = await gallery.locator("img").evaluateAll((imgs) => imgs.filter((img) => img.complete && img.naturalWidth > 0).length);
  check("Story gallery shows loaded photos", loaded > 0, `${loaded} loaded`);
  check("HCM: no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

// 2. Quy Nhơn: its own members and news from the API.
{
  const { context, page, apiResponses, errors } = await open("/quy-nhon/");
  await page.waitForLoadState("networkidle");
  const json = apiResponses.filter((row) => row.body);
  check("QN: API requests succeed", json.length >= 2 && json.every((row) => row.status === 200), json.map((row) => `${new URL(row.url).pathname} ${row.status}`).join(", "));
  check("QN: no internal fields (news history, createdBy …) over the wire", !json.flatMap((row) => keysDeep(row.body)).some((key) => FORBIDDEN_KEYS.includes(key)));
  await showTab(page, "Members");
  await page.locator(".member-card-button").first().waitFor();
  check("QN: members list matches the API", (await page.locator(".member-card-button").count()) === expected["quy-nhon"].members.total);
  await showTab(page, "News");
  await page.waitForTimeout(800);
  const titles = await page.locator(".news-card").allTextContents();
  check("QN: API news listed", expected["quy-nhon"].news.news.every((item) => titles.some((text) => text.includes(item.title))), `${titles.length} cards`);
  check("QN: no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

// 3. Loading state while the API is slow.
{
  const { context, page } = await open("/?campus=hcm", { apiDelayMs: 4000 });
  await showTab(page, "News");
  check("Loading state is announced while the API is pending", /Đang đồng bộ/.test(await newsStatus(page)), await newsStatus(page));
  check("Content is usable while loading (bundled stories visible)", (await page.locator(".news-card").count()) > 0);
  await page.waitForFunction(() => /đã được cập nhật/.test(document.querySelector(".news-sync-status")?.textContent ?? ""), null, { timeout: 20_000 }).catch(() => {});
  check("Loading state resolves to success", /đã được cập nhật/.test(await newsStatus(page)));
  await context.close();
}

// 4. API failure: honest message, bundled content stays, nothing crashes.
{
  const { context, page, errors } = await open("/?campus=hcm", { apiBlocked: true });
  await showTab(page, "News");
  await page.waitForTimeout(1500);
  check("API failure: news explains the fallback", /chưa kết nối/.test(await newsStatus(page)), await newsStatus(page));
  check("API failure: bundled stories still shown", (await page.locator(".news-card").count()) > 0);
  await showTab(page, "Members");
  check("API failure: bundled members still shown", (await page.locator(".member-card-button").count()) > 0);
  const unexpected = errors.filter((text) => !/Failed to load resource|ERR_FAILED|net::/.test(text));
  check("API failure: no uncaught page errors", unexpected.length === 0, unexpected.slice(0, 2).join(" | "));
  await context.close();
}

await browser.close();
const failed = results.filter((row) => !row.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
