// Browser security regression check for a built site served with its production headers:
//   npm run vercel:prepare && node scripts/ui-review/serve-static.mjs dist/client 4402
//   node scripts/ui-review/security-check.mjs http://127.0.0.1:4402 [fixturesDir]
// fixturesDir (optional) holds api-{members,news,popup}-{hcm,quy-nhon}.json captured from the API;
// with it, API responses are mocked so the API code paths and the API image host are exercised.
// Without it the API is left alone (it rejects local origins, so the bundled data shows).
//
// Reports CSP violations, console errors and uncaught exceptions on every view and flow, checks the
// security headers, then replays hostile API data and URL parameters and fails if any script runs,
// any javascript: link renders, or the page crashes. Exit code 1 on any problem.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const [baseUrl = "http://127.0.0.1:4402", fixturesDir, siteOrigin] = process.argv.slice(2);
// siteOrigin (optional, e.g. https://faeriehouse.vercel.app): the build writes absolute icon URLs for
// NEXT_PUBLIC_SITE_URL. Served locally they are cross-origin and CSP blocks them; once deployed they
// are same-origin. Violations for that origin are therefore ignored in local runs.
const ignoredOrigin = siteOrigin && new URL(siteOrigin).origin;
// API content that is wrong at the source and correctly blocked: a Google Drive *folder* link stored
// as a story image (it is a sign-in page, never an image). Reported as "known", not as a failure.
const KNOWN_CONTENT = [/ https:\/\/drive\.google\.com\//];
const known = [];
const API = /^https:\/\/faerienews-backend\.onrender\.com\/api\/v1\/(members|news|popup)\?(.*)$/;
const problems = [];
const log = (msg) => console.log(msg);

async function fixtures(kind, campus) {
  if (!fixturesDir) return null;
  return readFile(join(fixturesDir, `api-${kind}-${campus}.json`), "utf8").catch(() => null);
}

const HOSTILE = {
  members: { members: [
    { name: "<img src=x onerror=window.__pwned=1>", title: "Mentor", group: "Mentor", photo: "javascript:window.__pwned=2", facebookUrl: "javascript:window.__pwned=3",
      introduction: "<script>window.__pwned=4</script>", certificates: [{ title: "cert", url: "javascript:window.__pwned=5" }, { title: "data", url: "data:text/html,<script>parent.__pwned=6</script>" }] },
    { name: "Bad Types", title: "Member", group: "Member", photo: { src: "x" }, message: ["not", "text"], cohort: { y: 1 } },
  ] },
  news: { news: [
    { date: "01.01", year: "2026", title: "<svg onload=window.__pwned=7>", description: "<iframe src=javascript:parent.__pwned=8>", images: ["javascript:window.__pwned=9", "//evil.example/x.png", { src: 1 }],
      tag: { evil: true }, location: ["x"], bodyBlocks: [{ runs: [{ text: "<img src=x onerror=window.__pwned=10>", size: "99" }] }] },
  ] },
  popup: { popup: { enabled: true, title: "<b onmouseover=window.__pwned=11>Popup</b>", description: "x", image: "javascript:window.__pwned=12", facebookUrl: "javascript:window.__pwned=13" } },
};

async function newPage(browser, apiMode) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (event) => window.__csp.push(`${event.violatedDirective} ${event.blockedURI} ${event.sourceFile ?? ""}:${event.lineNumber ?? ""}`));
  });
  if (apiMode) {
    await context.route(API, async (route) => {
      const [, kind, query] = route.request().url().match(API);
      const campus = new URLSearchParams(query).get("campus") ?? "hcm";
      const body = apiMode === "hostile" ? JSON.stringify(HOSTILE[kind]) : await fixtures(kind, campus);
      if (!body) return route.continue();
      await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body });
    });
  }
  // Keep the campus auto-redirect (ipwho.is) out of the run, deterministically.
  await context.route(/^https:\/\/ipwho\.is\//, (route) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"success":true,"country_code":"VN","city":"Ho Chi Minh City"}' }));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message.slice(0, 160)}`));
  page.on("console", (message) => { if (message.type() === "error" && !/Failed to load resource|CORS|net::ERR/.test(message.text())) errors.push(`console: ${message.text().slice(0, 160)}`); });
  page.on("dialog", (dialog) => { errors.push(`dialog opened: ${dialog.message()}`); dialog.dismiss(); });
  return { context, page, errors };
}

async function collect(page, errors, label) {
  const allCsp = (await page.evaluate(() => window.__csp ?? []).catch(() => [])).filter((row) => !ignoredOrigin || !row.includes(` ${ignoredOrigin}/`));
  const csp = allCsp.filter((row) => !KNOWN_CONTENT.some((pattern) => pattern.test(row)));
  if (allCsp.length !== csp.length) known.push(`${label}: ${allCsp.length - csp.length} blocked Drive link(s)`);
  errors.splice(0, errors.length, ...errors.filter((row) => !(ignoredOrigin && row.includes(`'${ignoredOrigin}/`)) && !/drive\.google\.com/.test(row)));
  await page.evaluate(() => { window.__csp = []; }).catch(() => {});
  const pwned = await page.evaluate(() => window.__pwned ?? null).catch(() => null);
  const jsLinks = await page.evaluate(() => [...document.querySelectorAll("a[href], img[src], iframe")].map((el) => el.getAttribute("href") ?? el.getAttribute("src") ?? "").filter((value) => /^\s*(javascript|data:text|vbscript):/i.test(value))).catch(() => []);
  const row = { label, csp, errors: [...errors], pwned, jsLinks };
  if (csp.length || errors.length || pwned !== null || jsLinks.length) problems.push(row);
  log(`${csp.length || errors.length || pwned !== null || jsLinks.length ? "FAIL" : "ok  "} ${label}${csp.length ? ` csp=${JSON.stringify(csp)}` : ""}${errors.length ? ` errors=${JSON.stringify(errors)}` : ""}${pwned !== null ? ` PWNED=${pwned}` : ""}${jsLinks.length ? ` jsLinks=${JSON.stringify(jsLinks)}` : ""}`);
  errors.length = 0;
}

async function goto(page, path) {
  const response = await page.goto(baseUrl + path, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(600);
  return response;
}

async function clickNav(page, label) {
  await page.locator("#site-main-nav button", { hasText: label }).first().click({ force: true });
  await page.waitForTimeout(700);
}

const browser = await chromium.launch();

// 1. Headers on the HTML document and on a hashed asset.
{
  const { context, page } = await newPage(browser, null);
  const response = await goto(page, "/");
  const headers = response.headers();
  for (const name of ["content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options", "cross-origin-opener-policy"]) {
    if (!headers[name]) problems.push({ label: "headers", missing: name });
    log(`${headers[name] ? "ok  " : "FAIL"} header ${name}${headers[name] ? "" : " missing"}`);
  }
  if (headers["content-security-policy"] && /'unsafe-eval'|script-src[^;]*'unsafe-inline'/.test(headers["content-security-policy"])) problems.push({ label: "csp allows unsafe script" });
  await context.close();
}

// 2. Every view and flow, with real (fixture) API data when available.
for (const mode of [fixturesDir ? "fixtures" : null]) {
  const { context, page, errors } = await newPage(browser, mode);
  const tag = mode ?? "no-api";
  await goto(page, "/?campus=hcm"); await page.mouse.wheel(0, 4000); await page.waitForTimeout(500); await collect(page, errors, `${tag} home`);
  const promo = page.locator(".event-promo-dialog[open]");
  if (await promo.count()) { await page.waitForTimeout(3300); await promo.locator(".event-promo-close").click({ force: true }).catch(() => {}); await collect(page, errors, `${tag} promo dialog`); }
  const next = page.locator(".event-gallery-arrow.next").first();
  if (await next.count()) { await next.scrollIntoViewIfNeeded(); await next.click({ force: true }); await page.waitForTimeout(700); await collect(page, errors, `${tag} gallery next`); }
  await clickNav(page, "Members"); await collect(page, errors, `${tag} members`);
  await page.locator(".role-filter button").nth(3).click({ force: true }); await page.fill(".search-box input", "a"); await page.waitForTimeout(300); await collect(page, errors, `${tag} members filter+search`);
  await page.locator(".role-filter button").first().click({ force: true }); await page.fill(".search-box input", "");
  await page.locator(".member-card-button").first().click({ force: true }); await page.waitForTimeout(600); await collect(page, errors, `${tag} member profile`);
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  await page.locator(".members-top-link").click({ force: true }); await page.waitForTimeout(500); await collect(page, errors, `${tag} top20`);
  await clickNav(page, "News"); await collect(page, errors, `${tag} news`);
  await page.locator(".news-card-link").first().click({ force: true }); await page.waitForTimeout(600); await collect(page, errors, `${tag} story`);
  await page.goBack(); await page.waitForTimeout(500); await collect(page, errors, `${tag} back from story`);
  await goto(page, "/quy-nhon/"); await collect(page, errors, `${tag} quy-nhon home`);
  await clickNav(page, "Members"); await page.locator(".member-card-button").first().click({ force: true }); await page.waitForTimeout(600); await collect(page, errors, `${tag} quy-nhon member profile`);
  await page.keyboard.press("Escape");
  await goto(page, "/quy-nhon/?story=2026-08-09-qn-ra-mat-tsv"); await collect(page, errors, `${tag} quy-nhon story`);
  const notFound = await goto(page, "/khong-ton-tai"); await collect(page, errors, `${tag} 404 (status ${notFound.status()})`);
  if (notFound.status() !== 404) problems.push({ label: "404 status", status: notFound.status() });
  await context.close();
}

// 3. Hostile API data: nothing may execute, no javascript:/data: links, no crash.
{
  const { context, page, errors } = await newPage(browser, "hostile");
  await goto(page, "/?campus=hcm"); await page.waitForTimeout(3300); await collect(page, errors, "hostile home + popup");
  await page.locator(".event-promo-close").click({ force: true }).catch(() => {});
  await clickNav(page, "Members");
  for (let i = 0; i < 2; i += 1) {
    await page.locator(".member-card-button").nth(i).click({ force: true }); await page.waitForTimeout(500);
    await collect(page, errors, `hostile member profile ${i}`); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  }
  // The hostile story is dated 01.01, so it is the oldest and therefore the last card.
  await clickNav(page, "News"); await page.locator(".news-card-link").last().click({ force: true }); await page.waitForTimeout(600); await collect(page, errors, "hostile story");
  const text = await page.locator("main").innerText();
  if (!text.includes("<img src=x onerror=")) problems.push({ label: "hostile story text not rendered as text" });
  await context.close();
}

// 4. Hostile URL parameters.
{
  const { context, page, errors } = await newPage(browser, null);
  for (const path of [
    "/?story=%3Cscript%3Ewindow.__pwned%3D20%3C%2Fscript%3E",
    "/?story=javascript:window.__pwned=21",
    "/?campus=%22%3E%3Csvg%20onload%3Dwindow.__pwned%3D22%3E",
    "/quy-nhon/?story=%27%3E%3Cimg%20src%3Dx%20onerror%3Dwindow.__pwned%3D23%3E",
    "/%2e%2e/%2e%2e/package.json",
  ]) { await goto(page, path); await collect(page, errors, `url ${decodeURIComponent(path).slice(0, 60)}`); }
  await context.close();
}

await browser.close();
if (known.length) console.log(`\nKnown content issues (blocked as intended):\n  ${known.join("\n  ")}`);
console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.map((row) => JSON.stringify(row).slice(0, 300)).join("\n  ")}` : "\nNo problems found.");
process.exit(problems.length ? 1 : 0);
