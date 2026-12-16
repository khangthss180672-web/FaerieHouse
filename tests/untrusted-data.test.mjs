// Security regression tests for data that crosses the API trust boundary.
import assert from "node:assert/strict";
import test from "node:test";
import { parseMembers, parseNews, parsePopup } from "../app/api-data.js";
import { assetUrl, facebookUrl, httpsUrl } from "../app/safe-url.js";

test("facebookUrl accepts only https Facebook hosts", () => {
  assert.equal(facebookUrl("https://www.facebook.com/profile.php?id=1"), "https://www.facebook.com/profile.php?id=1");
  assert.equal(facebookUrl("https://fb.me/abc"), "https://fb.me/abc");
  for (const bad of [
    "javascript:alert(1)", "http://facebook.com/x", "https://facebook.com.evil.example/x", "https://evilfacebook.com/x",
    "https://user:pass@facebook.com/x", "data:text/html,<script>alert(1)</script>", "//facebook.com/x", "", null, 42, {},
  ]) assert.equal(facebookUrl(bad), null, String(bad));
});

test("httpsUrl rejects script, data, plain-http and credential URLs", () => {
  assert.equal(httpsUrl("https://example.org/cert.pdf"), "https://example.org/cert.pdf");
  for (const bad of ["javascript:alert(1)", " JAVASCRIPT:alert(1)", "data:text/html,x", "http://example.org", "https://a:b@example.org", "vbscript:x", undefined])
    assert.equal(httpsUrl(bad), null, String(bad));
});

test("assetUrl keeps site paths and https images, and drops everything else", () => {
  assert.equal(assetUrl("images/a.webp"), "images/a.webp");
  assert.equal(assetUrl("images/a.webp", true), "../images/a.webp");
  assert.equal(assetUrl("../images/a.webp", true), "../images/a.webp");
  assert.equal(assetUrl("/images/a.webp", true), "/images/a.webp");
  assert.equal(assetUrl("https://faerienews-backend.onrender.com/api/v1/news-images/x.webp"), "https://faerienews-backend.onrender.com/api/v1/news-images/x.webp");
  for (const bad of ["javascript:alert(1)", "data:image/svg+xml,<svg onload=alert(1)>", "http://example.org/a.png", "//evil.example/a.png", "\\\\evil\\a.png", "", null, 7, ["a"]])
    assert.equal(assetUrl(bad), "", String(bad));
});

test("parseMembers keeps valid rosters, coerces optional fields and rejects malformed ones", () => {
  const members = parseMembers({ members: [
    { name: "A", title: "Member", group: "Member", photo: { evil: true }, facebookUrl: 5, cohort: 2026, certificates: [{ title: "C", url: "https://x.org" }, "junk"], extra: "<b>" },
  ] });
  assert.deepEqual(members, [{ name: "A", title: "Member", group: "Member", fullName: undefined, photo: undefined, facebookUrl: undefined,
    introduction: undefined, birthDate: undefined, interests: undefined, message: undefined, cohort: "2026", certificates: [{ title: "C", url: "https://x.org" }] }]);
  assert.equal(parseMembers({ members: [{ name: "A", title: "Member", group: "Admin" }] }), null);
  assert.equal(parseMembers({ members: [{ name: { toString: "x" }, title: "Member", group: "Member" }] }), null);
  assert.equal(parseMembers({ members: "nope" }), null);
  assert.equal(parseMembers(null), null);
});

test("parseNews keeps renderable stories and strips non-text values", () => {
  const news = parseNews({ news: [{
    date: "04.09", year: 2026, title: "T", description: "D", images: ["a.webp", 3, { src: "x" }, ""], tag: { a: 1 },
    bodyBlocks: [{ runs: [{ text: "hi", bold: "yes", size: 99 }, { text: 5 }] }, { runs: [] }, "junk"], history: [{ savedBy: "1" }],
  }] });
  assert.equal(news.length, 1);
  assert.deepEqual(news[0].images, ["a.webp"]);
  assert.equal(news[0].tag, "");
  assert.equal(news[0].year, "2026");
  assert.deepEqual(news[0].bodyBlocks, [{ runs: [{ text: "hi", bold: false, italic: false, underline: false, size: undefined }] }]);
  assert.equal("history" in news[0], false);
  assert.equal(parseNews({ news: [{ date: "04.09", title: "T", description: "D" }] }), null);
  assert.equal(parseNews({}), null);
});

test("parsePopup requires a boolean switch and text fields", () => {
  assert.deepEqual(parsePopup({ popup: { enabled: true, title: "a", description: "b", image: "c", facebookUrl: "d", x: 1 } }),
    { enabled: true, title: "a", description: "b", image: "c", facebookUrl: "d" });
  assert.equal(parsePopup({ popup: { enabled: "true", title: "a", description: "b", image: "c", facebookUrl: "d" } }), null);
  assert.equal(parsePopup({ popup: { enabled: true, title: "a", description: "b", image: 1, facebookUrl: "d" } }), null);
});
