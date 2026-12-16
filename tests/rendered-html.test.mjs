import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renders the Faerie website and its current navigation", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="vi">/);
  assert.match(html, /<title>Faerie House [-—] One House\. Many Stories\.<\/title>/);
  assert.match(html, /id="site-main-nav"/);
  assert.match(html, /href="\.\/\?campus=hcm" aria-current="page"[^>]*>Campus HCM<\/a>/);
  assert.match(html, /href="\.\/quy-nhon\/"[^>]*>Campus Quy Nhơn<\/a>/);
  assert.match(html, /class="campus-selector campus-selector-mobile"/);
  for (const label of ["Home", "About", "Members", "Stories", "News"]) {
    assert.match(html, new RegExp(`>${label}<\\/button>`));
  }
  assert.doesNotMatch(html, /Introduce <span>02<\/span>|Members <span>34<\/span>|News <span>07<\/span>/);
  assert.match(html, /<h2 class="v-story-title">FAERIE<br\/><em>STORY (?:<!-- -->)?2026<\/em><\/h2>/);
  assert.match(html, /JOURNEY \/ ARCHIVE/);
  assert.doesNotMatch(html, /v-event-october-overlay/);
  assert.match(html, /id="new-students"/);
  assert.doesNotMatch(html, /class="event-promo-dialog"/);
  assert.match(html, /HỎI NHANH \/ FAQ/);
  assert.match(html, /Brosis có thể đồng hành với mình thế nào/);
  assert.doesNotMatch(html, /Chọn năm sự kiện|MISSION NOT STARTED/);
  assert.match(html, /images\/events\/2026\/team-building\/TeamBuilding_1\.webp/);
  assert.match(html, /Khởi động đội ngũ Faerie/);
  assert.match(html, /Kick Off Faerie 2026/);
  assert.match(html, /Faerie là một mảnh ghép/);
  assert.match(html, /property="og:image"/);
  // Like Next.js, icon URLs are emitted as written (not joined with metadataBase): same-origin.
  assert.match(html, /rel="icon" href="\/images\/faerie-icon-48\.png"/);
  assert.doesNotMatch(html, /site-watermark-overlay|faerie-credit-watermark/);
});

test("renders the full Quy Nhơn shell with its own members, stories and news", async () => {
  let response = await render("/quy-nhon");
  // The production static export has trailingSlash=true; verify its canonical redirect too.
  if (response.status === 308) {
    assert.equal(response.headers.get("location"), "/quy-nhon/");
    response = await render("/quy-nhon/");
  }
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /class="app-shell tab-introduce campus-quy-nhon"/);
  assert.match(html, /id="site-main-nav"/);
  for (const label of ["Home", "About", "Members", "Stories", "News"]) {
    assert.match(html, new RegExp(`>${label}<\/button>`));
  }
  assert.match(html, /href="\.\.\/\?campus=hcm"[^>]*>Campus HCM<\/a>/);
  assert.match(html, /href="\.\/" aria-current="page"[^>]*>Campus Quy Nhơn<\/a>/);
  assert.match(html, /THÀNH VIÊN<\/small><strong>15<\/strong>/);
  assert.match(html, /HeroQuyNhon\.webp/);
  // The bundled Quy Nhơn story (API stories load in the browser, after this server render).
  assert.match(html, /BUỔI RA MẮT VÀ GẶP GỠ TÂN SINH VIÊN NHÀ FAERIE/);
  assert.doesNotMatch(html, /TP\.HCM Campus/);
});

test("keeps the TP.HCM member banner off the Quy Nhơn member hero", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.app-shell:not\(\.campus-quy-nhon\) \.valorant-members \.members-hero::before\s*\{[^}]*faerie-banner\.jpg/s);
  assert.match(css, /\.campus-quy-nhon \.valorant-members \.members-hero\s*\{[^}]*radial-gradient/s);
});

test("keeps optimized event photos available to the published site", async () => {
  await Promise.all([
    access(new URL("../public/images/events/2026/team-building/TeamBuilding_1.webp", import.meta.url)),
    access(new URL("../public/images/events/2026/offline/HopOffline_3.webp", import.meta.url)),
  ]);
});
