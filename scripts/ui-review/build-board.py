"""Generate outputs/ui-review/review-board.html from the files in outputs/ui-review/board.

python scripts/ui-review/build-board.py outputs/ui-review
Run make-diffs.py first. The page is self-contained (inline CSS/JS) and opens from file://.
"""
import json
import os
import sys

root = sys.argv[1] if len(sys.argv) > 1 else "outputs/ui-review"
board = os.path.join(root, "board")


def listing(sub):
    folder = os.path.join(board, sub)
    return sorted(f[:-5] for f in os.listdir(folder) if f.endswith(".webp")) if os.path.isdir(folder) else []


diff_pct = {}
summary_path = os.path.join(root, "diff", "diff-summary.json")
if os.path.exists(summary_path):
    for row in json.load(open(summary_path, encoding="utf-8")):
        diff_pct[row["view"]] = row["changedPixels"]

data = {
    "views": [
        ["home", "Home · HCM"], ["members", "Members"], ["top20", "Top 20"], ["news", "News"],
        ["story", "Story · Kick Off"], ["qn-home", "Quy Nhơn · Home"], ["qn-members", "Quy Nhơn · Members"], ["not-found", "404"],
    ],
    "devices": [["desktop", "Desktop 1440"], ["tablet", "Tablet 768"], ["mobile", "Mobile 390"], ["w360", "360"], ["w1920", "1920"]],
    "files": {k: listing(k) for k in ("before", "after", "after-firefox", "after-webkit", "diff", "flows-before", "flows-after")},
    "diffPct": diff_pct,
    "flows": [
        ["menu-open", "Mobile menu open"], ["keyboard-focus", "Keyboard focus (3 × Tab)"], ["member-filter", "Member role filter"],
        ["member-card-hover", "Champion card hover"], ["member-profile", "Member profile dialog"], ["gallery-next", "Story gallery → next"],
    ],
    "issues": [
        ["Baseline", "A1", "No coherent art direction: light startup hero vs dark game-themed pages", "Resolved: one Enchanted Realm system"],
        ["Baseline", "A2", "Two stylesheets overriding each other, 139.5 KB CSS", "Resolved: single system, 82.2 KB (−41 %)"],
        ["Baseline", "A3", "253 KB PNG used as a 54 px logo (mobile LCP element)", "Resolved: 5.9 KB / 41.9 KB WebP derivatives"],
        ["Baseline", "A4", "7 font styles, render-blocking font CSS", "Improved: only used weights; no longer flagged"],
        ["Baseline", "A5", "47 controls under 44 px on mobile home", "Resolved: 0 besides 2 exempt inline links"],
        ["Baseline", "A6", "No theme-color / color-scheme", "Resolved"],
        ["QA", "R1", "Mobile menu clipped by header backdrop-filter", "Fixed: blur moved to ::before"],
        ["QA", "R2–R3", "Forest seam at 95 % width; hard tree tips at 1920", "Fixed: max-width none + masks"],
        ["QA", "R4", "Tablet HUD overlapping hero CTAs", "Fixed: HUD in flow ≤1023 px"],
        ["QA", "R5–R6", "Top 20 card specificity; empty gallery column", "Fixed"],
        ["QA", "R7", "Lighthouse a11y 96: contrast, label-in-name, brand name", "Fixed: a11y 100"],
        ["QA", "R8–R9", "Seal parallax cancelled by fill-mode; zero-length ticks", "Fixed"],
        ["QA", "R10", "404 emblem preloaded a 253 KB PNG on every page", "Fixed: 963 → 710 KB"],
        ["QA", "R11", "Hero seal competing with hero photo for bandwidth", "Fixed: priority removed"],
        ["QA", "R12", "Quy Nhơn members hero photo had been swapped", "Fixed: original photo restored"],
        ["QA", "R13", "Closing mobile menu swallowed taps for 300 ms", "Fixed: pointer-events"],
        ["QA", "R14", "Footer, year filter and profile links 40 px tall", "Fixed: 44 px"],
        ["Pre-existing", "P1–P6", "Backend CORS on localhost; QN data test; worker typings; QN noindex; 2 lint warnings; mobile perf < 90 on both builds", "Documented, unchanged"],
    ],
}

html = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Faerie — Enchanted Realm · UI Review Board</title>
<style>
:root{--void:#070E0C;--forest:#102B23;--surface:#13291F;--gold:#C8AA6E;--gold-l:#F1DEAA;--energy:#C7F755;--spirit:#63DDB2;--ivory:#F0EBDD;--muted:#9AAFA3;--line:rgba(200,170,110,.24)}
*{box-sizing:border-box}
body{margin:0;background:var(--void);color:var(--ivory);font:15px/1.55 "Segoe UI",system-ui,sans-serif}
a{color:var(--gold-l)}
header{padding:28px clamp(16px,4vw,48px) 20px;border-bottom:1px solid var(--line);background:linear-gradient(180deg,#0B1814,var(--void))}
.kicker{color:var(--gold);font-size:12px;letter-spacing:.24em;text-transform:uppercase;margin:0 0 6px}
h1{margin:0;font:700 clamp(26px,3.4vw,40px)/1.1 Georgia,serif;letter-spacing:.04em}
h1 em{font-style:normal;color:var(--gold-l)}
h2{font:700 20px/1.2 Georgia,serif;letter-spacing:.04em;margin:0 0 14px;color:var(--gold-l)}
.meta{color:var(--muted);margin:8px 0 0}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-top:18px}
.stat{border:1px solid var(--line);background:rgba(19,41,31,.55);padding:10px 12px}
.stat b{display:block;font-size:19px;white-space:nowrap;color:var(--ivory)}
.stat span{color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.stat.warn b{color:#F2C46D}.stat.good b{color:var(--energy)}
.toolbar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:14px 22px;align-items:center;padding:12px clamp(16px,4vw,48px);background:rgba(7,14,12,.96);border-bottom:1px solid var(--line)}
.group{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.group>span{color:var(--gold);font-size:11px;letter-spacing:.2em;text-transform:uppercase;margin-right:4px}
button.chip{min-height:36px;padding:0 12px;border:1px solid var(--line);background:transparent;color:var(--muted);font:600 13px "Segoe UI",sans-serif;cursor:pointer}
button.chip[aria-pressed=true]{border-color:var(--gold-l);color:var(--void);background:var(--gold-l)}
button.chip:focus-visible{outline:2px solid var(--energy);outline-offset:2px}
main{padding:24px clamp(16px,4vw,48px) 64px}
section{margin-bottom:44px}
.grid{display:grid;gap:22px}
.card{border:1px solid var(--line);background:rgba(16,43,35,.35);padding:14px}
.card h3{margin:0 0 10px;font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-l);display:flex;justify-content:space-between;gap:12px}
.card h3 small{color:var(--muted);letter-spacing:.04em;text-transform:none;font-weight:400}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.pair.three{grid-template-columns:repeat(3,1fr)}
figure{margin:0}
figcaption{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-bottom:6px}
img{display:block;width:100%;height:auto;border:1px solid rgba(240,235,221,.08);background:#0B1612}
.mobile-pair{max-width:900px}
.scroller{max-height:78vh;overflow:auto;border:1px solid var(--line)}
.slider{position:relative;overflow:hidden;max-width:100%}
.slider .top{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos,50%)) 0 0)}
.slider .top img{height:100%;object-fit:cover;object-position:top left}
.slider .bar{position:absolute;top:0;bottom:0;left:var(--pos,50%);width:2px;background:var(--energy);pointer-events:none}
.slider input{width:100%;margin-top:8px;accent-color:var(--energy)}
.slider .tag{position:absolute;top:8px;padding:2px 8px;background:rgba(7,14,12,.8);font-size:11px;letter-spacing:.16em}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
th{color:var(--gold);font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600}
td.k{white-space:nowrap;color:var(--muted)}
.empty{color:var(--muted);font-style:italic}
ul.lim li{margin-bottom:6px}
@media (max-width:760px){.pair,.pair.three{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
</head>
<body>
<header>
  <p class="kicker">UI Review Board · feat/faerie-enchanted-realm</p>
  <h1>FAERIE — <em>The Enchanted Realm</em></h1>
  <p class="meta">Before = <code>main</code> (6e1f2fa) · After = branch HEAD. Captured with Playwright 1.55 (Chromium, Firefox, WebKit) on 2026-12-08. Deployed as a protected Vercel preview (share link held by the owner); production is unchanged.</p>
  <div class="stats">
    <div class="stat warn"><b>87 / 100</b><span>Internal rubric (target 90)</span></div>
    <div class="stat warn"><b>92–93 → 90–92</b><span>Lighthouse desktop perf</span></div>
    <div class="stat warn"><b>71–75 → 70–71</b><span>Mobile perf (default)</span></div>
    <div class="stat"><b>67–73 → 72–74</b><span>Mobile perf (--disable-gpu)</span></div>
    <div class="stat good"><b>785 → 711 KB</b><span>Home transfer</span></div>
    <div class="stat good"><b>100</b><span>Accessibility (both)</span></div>
    <div class="stat good"><b>0</b><span>Overflow · broken img (3 engines)</span></div>
    <div class="stat good"><b>47 → 2*</b><span>Controls &lt;44 px, mobile home</span></div>
  </div>
</header>
<div class="toolbar" role="toolbar" aria-label="Board filters">
  <div class="group" id="g-view"><span>Route</span></div>
  <div class="group" id="g-device"><span>Device</span></div>
  <div class="group" id="g-mode"><span>Mode</span></div>
</div>
<main>
  <section aria-labelledby="h-compare"><h2 id="h-compare">Comparison</h2><div class="grid" id="compare"></div></section>
  <section aria-labelledby="h-flows"><h2 id="h-flows">Flows (before → after)</h2><div class="grid" id="flows"></div></section>
  <section aria-labelledby="h-issues"><h2 id="h-issues">Issues found and resolved</h2>
    <table><thead><tr><th>Source</th><th>ID</th><th>Issue</th><th>Outcome</th></tr></thead><tbody id="issues"></tbody></table>
    <p class="meta">Full evidence: UI_UX_AUDIT.md · TEST_REPORT.md. *Remaining 2 are inline text links inside sentences (WCAG-exempt, also on main).</p>
  </section>
  <section aria-labelledby="h-lim"><h2 id="h-lim">Limitations</h2>
    <ul class="lim">
      <li>Mobile Lighthouse performance is below the 90 target on <b>both</b> builds; simulated LCP is 5.2–5.3 s (main 4.5–5.4 s).</li>
      <li>Desktop scores 90–92 against 92–93 on main: first paint is earlier, but Speed Index is slower (2.0–2.5 s vs 1.3–1.5 s); the cause was not isolated.</li>
      <li>No real-device, screen-reader or Safari testing; WebKit means Playwright WebKit on Windows.</li>
      <li>Backend CORS blocks localhost, so every capture shows bundled fallback data (identical on main).</li>
      <li>Pre-existing: 1 failing QN data test, 2 worker typing errors, Quy Nhơn <code>noindex</code>.</li>
    </ul>
  </section>
</main>
<script>
const DATA = __DATA__;
const state = { view: "home", device: "desktop", mode: "side" };
const modes = [["side","Side by side"],["slider","Slider"],["diff","Pixel diff"],["full","Full page"],["browsers","Cross-browser"]];
const has = (set, name) => DATA.files[set].includes(name);
const img = (set, name, alt) => `<img src="board/${set}/${name}.webp" alt="${alt}" loading="lazy" decoding="async">`;
function chips(id, items, key) {
  const g = document.getElementById(id);
  g.insertAdjacentHTML("beforeend", items.map(([v, l]) => `<button class="chip" type="button" data-key="${key}" data-value="${v}" aria-pressed="${state[key] === v}">${l}</button>`).join(""));
}
chips("g-view", [["all", "All"], ...DATA.views], "view");
chips("g-device", DATA.devices, "device");
chips("g-mode", modes, "mode");
document.querySelector(".toolbar").addEventListener("click", (e) => {
  const b = e.target.closest("button.chip"); if (!b) return;
  state[b.dataset.key] = b.dataset.value;
  document.querySelectorAll(`button.chip[data-key="${b.dataset.key}"]`).forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
  render();
});
function card(view, label) {
  const d = state.device, name = `${view}--${d}`, full = `${name}--full`;
  const pct = DATA.diffPct[name];
  const head = `<h3>${label} <small>${d}${pct !== undefined ? ` · ${(pct * 100).toFixed(1)}% pixels changed` : ""}</small></h3>`;
  const narrow = d === "mobile" || d === "w360" ? " mobile-pair" : "";
  if (state.mode === "browsers") {
    const cells = [["after", "Chromium"], ["after-firefox", "Firefox"], ["after-webkit", "WebKit"]].map(([s, l]) => has(s, name) ? `<figure><figcaption>${l}</figcaption>${img(s, name, `${label} in ${l}`)}</figure>` : `<figure><figcaption>${l}</figcaption><p class="empty">not captured</p></figure>`).join("");
    return `<article class="card">${head}<div class="pair three${narrow}">${cells}</div></article>`;
  }
  if (state.mode === "diff") {
    return has("diff", `${name}--pixel-diff`) ? `<article class="card">${head}${img("diff", `${name}--pixel-diff`, `Pixel difference for ${label}`)}</article>` : "";
  }
  if (state.mode === "full") {
    if (!has("after", full)) return "";
    return `<article class="card">${head}<div class="pair${narrow}"><figure><figcaption>Before</figcaption><div class="scroller">${has("before", full) ? img("before", full, `${label} before, full page`) : '<p class="empty">no baseline</p>'}</div></figure><figure><figcaption>After</figcaption><div class="scroller">${img("after", full, `${label} after, full page`)}</div></figure></div></article>`;
  }
  if (!has("after", name)) return "";
  if (state.mode === "slider" && has("before", name)) {
    return `<article class="card${narrow}">${head}<div class="slider" style="--pos:50%">${img("after", name, `${label} after`)}<div class="top">${img("before", name, `${label} before`)}</div><div class="bar"></div><span class="tag" style="left:8px">BEFORE</span><span class="tag" style="right:8px">AFTER</span></div><input type="range" min="0" max="100" value="50" aria-label="Reveal before or after for ${label}"></article>`;
  }
  return `<article class="card">${head}<div class="pair${narrow}"><figure><figcaption>Before</figcaption>${has("before", name) ? img("before", name, `${label} before`) : '<p class="empty">no baseline</p>'}</figure><figure><figcaption>After</figcaption>${img("after", name, `${label} after`)}</figure></div></article>`;
}
function render() {
  const views = state.view === "all" ? DATA.views : DATA.views.filter(([v]) => v === state.view);
  const html = views.map(([v, l]) => card(v, l)).join("");
  document.getElementById("compare").innerHTML = html || '<p class="empty">No capture for this route at this device size (360/1920 exist for Home, Members, News and Story).</p>';
  document.querySelectorAll(".slider").forEach((s) => {
    const input = s.parentElement.querySelector("input[type=range]");
    input.addEventListener("input", () => s.style.setProperty("--pos", input.value + "%"));
  });
  const dev = state.device === "w360" ? "mobile" : state.device === "w1920" ? "desktop" : state.device;
  document.getElementById("flows").innerHTML = DATA.flows.map(([f, l]) => {
    const n = `${f}--${dev}`;
    if (!has("flows-after", n)) return "";
    return `<article class="card"><h3>${l} <small>${dev}</small></h3><div class="pair${dev === "mobile" ? " mobile-pair" : ""}"><figure><figcaption>Before</figcaption>${has("flows-before", n) ? img("flows-before", n, `${l} before`) : '<p class="empty">not available on main at this size</p>'}</figure><figure><figcaption>After</figcaption>${img("flows-after", n, `${l} after`)}</figure></div></article>`;
  }).join("") || '<p class="empty">No flows at this device size.</p>';
}
document.getElementById("issues").innerHTML = DATA.issues.map(([s, id, t, o]) => `<tr><td class="k">${s}</td><td class="k">${id}</td><td>${t}</td><td>${o}</td></tr>`).join("");
render();
</script>
</body>
</html>
"""

out = os.path.join(root, "review-board.html")
with open(out, "w", encoding="utf-8") as handle:
    handle.write(html.replace("__DATA__", json.dumps(data, ensure_ascii=False)))
print(out, {k: len(v) for k, v in data["files"].items()})
