// Faerie — The Enchanted Realm: presentational building blocks.
// All artwork here is original SVG drawn for Faerie House (no third-party game assets).
import type { CSSProperties, ReactNode } from "react";

/* ---------- Runes ---------- */
// An original glyph set on a 24×24 grid. Strokes only, so they inherit currentColor.
const runePaths = {
  hearth: "M12 3v18M5 9l7-6 7 6M7 21v-7h10v7M9.5 17h5",          // belonging — a roof over the house
  sprout: "M12 21V9M12 13c-4 0-6-3-6-7 4 0 6 3 6 7Zm0-2c0-4 2-7 6-7 0 4-2 7-6 7ZM8 21h8", // growth
  kindness: "M12 20 4.5 12.5a4 4 0 0 1 5.7-5.7L12 8.6l1.8-1.8a4 4 0 0 1 5.7 5.7Z M12 8.6V20", // kindness
  legacy: "M12 2v20M6 6l6 4 6-4M6 13l6 4 6-4M4 22h16",            // legacy — a branching tree
  star: "M12 2v20M2 12h20M5 5l14 14M19 5 5 19",
  wing: "M12 21V5M12 5c-3 1-7 4-8 9 3-1 5-1 8 1M12 5c3 1 7 4 8 9-3-1-5-1-8 1",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm10-3v6M9 12h6",
  gate: "M5 22V8l7-5 7 5v14M9 22v-7a3 3 0 0 1 6 0v7",
} as const;
export type RuneKind = keyof typeof runePaths;

export function RuneIcon({ kind, size = 28, className }: { kind: RuneKind; size?: number; className?: string }) {
  return (
    <svg className={`rune-icon ${className ?? ""}`} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={runePaths[kind]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Rune circle (magic seal behind the emblem) ---------- */
const sealGlyphs: RuneKind[] = ["hearth", "sprout", "kindness", "legacy", "wing", "eye", "gate", "star"];

export function RuneCircle({ className }: { className?: string }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <svg className={`rune-circle ${className ?? ""}`} viewBox="0 0 400 400" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="realm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1DEAA" />
          <stop offset=".5" stopColor="#C8AA6E" />
          <stop offset="1" stopColor="#8E703E" />
        </linearGradient>
      </defs>
      <g className="rune-circle-outer" stroke="url(#realm-gold)">
        <circle cx="200" cy="200" r="194" strokeWidth="1" opacity=".55" />
        <circle cx="200" cy="200" r="184" strokeWidth=".6" opacity=".4" strokeDasharray="2 6" />
        {ticks.map((i) => (
          <line key={i} x1="200" y1={i % 6 === 0 ? 8 : 12} x2="200" y2="18" strokeWidth={i % 6 === 0 ? 1.4 : .7}
            transform={`rotate(${i * 5} 200 200)`} opacity={i % 6 === 0 ? .9 : .45} />
        ))}
      </g>
      <g className="rune-circle-glyphs" color="#C8AA6E">
        {sealGlyphs.map((kind, i) => (
          <g key={kind} transform={`rotate(${i * 45} 200 200) translate(188 22) scale(1)`}>
            <path d={runePaths[kind]} stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
          </g>
        ))}
      </g>
      <g className="rune-circle-inner" stroke="#63DDB2">
        <circle cx="200" cy="200" r="150" strokeWidth=".8" opacity=".35" />
        <path d="M200 50 330 275H70Z" strokeWidth=".7" opacity=".28" />
        <path d="M200 350 70 125h260Z" strokeWidth=".7" opacity=".28" />
        <circle cx="200" cy="200" r="122" strokeWidth=".6" opacity=".3" strokeDasharray="1 5" />
      </g>
    </svg>
  );
}

/* ---------- Ornamental divider ---------- */
export function OrnamentalDivider({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={`ornament-divider ${className ?? ""}`} aria-hidden={label ? undefined : true}>
      <span className="ornament-line" />
      <svg width="54" height="18" viewBox="0 0 54 18" fill="none" aria-hidden="true">
        <path d="M27 1 35 9l-8 8-8-8Z" stroke="currentColor" strokeWidth="1" />
        <path d="M27 5.5 30.5 9 27 12.5 23.5 9Z" fill="currentColor" />
        <path d="M1 9h14M39 9h14M15 9l3-3M15 9l3 3M39 9l-3-3M39 9l-3 3" stroke="currentColor" strokeWidth="1" />
      </svg>
      {label && <span className="ornament-label">{label}</span>}
      <span className="ornament-line" />
    </div>
  );
}

/* ---------- Section heading ---------- */
export function SectionHeading({ index, kicker, children, aside, id, className }: {
  index: string; kicker: string; children: ReactNode; aside?: ReactNode; id?: string; className?: string;
}) {
  return (
    <div className={`realm-heading ${className ?? ""}`} data-reveal>
      <div>
        <p className="realm-kicker"><span className="realm-kicker-index">{index}</span><span className="realm-kicker-bar" aria-hidden="true" />{kicker}</p>
        <h2 id={id}>{children}</h2>
      </div>
      {aside && <div className="realm-heading-aside">{aside}</div>}
    </div>
  );
}

/* ---------- Magical particles ---------- */
// Deterministic positions so server and client markup match.
export function MagicalParticles({ count = 26, className }: { count?: number; className?: string }) {
  return (
    <div className={`magic-particles ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const x = (i * 37.7 + 11) % 100;
        const delay = -((i * 1.37) % 14);
        const duration = 11 + ((i * 2.3) % 9);
        const size = 2 + ((i * 7) % 4);
        const drift = ((i % 5) - 2) * 14;
        return <span key={i} style={{ "--x": `${x}%`, "--delay": `${delay}s`, "--dur": `${duration}s`, "--size": `${size}px`, "--drift": `${drift}px` } as CSSProperties} />;
      })}
    </div>
  );
}

/* ---------- Ambient forest (layered artwork) ---------- */
export function ForestLayers({ base = "", className }: { base?: string; className?: string }) {
  return (
    <div className={`forest-layers ${className ?? ""}`} aria-hidden="true">
      <img className="forest-layer forest-back" src={`${base}images/realm/forest-back.svg`} alt="" decoding="async" />
      <span className="forest-fog forest-fog-a" />
      <img className="forest-layer forest-mid" src={`${base}images/realm/forest-mid.svg`} alt="" decoding="async" />
      <span className="forest-fog forest-fog-b" />
      <img className="forest-layer forest-front" src={`${base}images/realm/forest-front.svg`} alt="" decoding="async" />
    </div>
  );
}

/* ---------- Roman numerals for chapter numbering ---------- */
export function roman(value: number) {
  const table: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let n = value; let out = "";
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out || "0";
}
