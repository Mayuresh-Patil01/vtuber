// Accessory + hair art for the slime (v2: shaded, with gradients).
// Coordinates are slime-local: origin = bottom centre of the body, y up is negative,
// top of head ~ y -128, eyes at x +-32 / y -54. Gradient ids are unique per item.

export const INK = "#2A1640";
const GOLD = "#FFD84D", GOLD_D = "#A16207";
export const yt = (x) => -126 + 0.0045 * x * x;           // top outline of the head at x

export function shade(hex, k) {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k > 1) { const t = k - 1; return `#${c(r + (255 - r) * t)}${c(g + (255 - g) * t)}${c(b + (255 - b) * t)}`; }
  return `#${c(r * k)}${c(g * k)}${c(b * k)}`;
}
const lg = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rg = (id, stops, cx = 0.35, cy = 0.3, r = 0.8) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const star = (cx, cy, r, fill = GOLD, line = GOLD_D) =>
  `<path d="M ${cx} ${cy - r} Q ${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy} Q ${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r} Q ${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy} Q ${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r} Z" fill="${fill}" stroke="${line}" stroke-width="1.2" stroke-linejoin="round"/>`;
const SH = (d, op = 0.22) => `<path d="${d}" fill="#000" opacity="${op}"/>`;          // soft shadow shape
const HI = (d, w = 3, op = 0.55) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;

// shared glow filter (added once to the stage <defs> by app.js)
export const DEFS = `
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="softglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`;

// ------------------------------------------------------------------ glasses (move with the face)
// clear glasses make the eyes look a bit smaller behind them; dark ones hide the eyes completely
export const EYES_DARK = new Set(["shades", "goggles_dark", "visor"]);
const lens = (id, tint, op) => rg(id, [[0, "#ffffff", op + 0.25], [0.6, tint, op], [1, shade(tint, 0.7), op + 0.1]], 0.3, 0.25, 0.9);
const temples = (y) => `<path d="M -58 ${y} L -96 ${y - 6} M 58 ${y} L 96 ${y - 6}" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
export const EYES = {
  specs: () => `<defs>${lens("lensA", "#CDE7FF", 0.1)}</defs>${temples(-58)}
    <circle cx="-33" cy="-54" r="25" fill="url(#lensA)" stroke="${INK}" stroke-width="3.6"/>
    <circle cx="33" cy="-54" r="25" fill="url(#lensA)" stroke="${INK}" stroke-width="3.6"/>
    <circle cx="-33" cy="-54" r="22.4" fill="none" stroke="#B9A3E3" stroke-width="1.2" opacity="0.7"/>
    <circle cx="33" cy="-54" r="22.4" fill="none" stroke="#B9A3E3" stroke-width="1.2" opacity="0.7"/>
    <path d="M -8 -58 Q 0 -65 8 -58" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    ${HI("M -50 -64 Q -46 -73 -37 -76", 2.8, 0.85)}${HI("M 16 -64 Q 20 -73 29 -76", 2.8, 0.85)}${HI("M -18 -40 L -15 -43", 2, 0.6)}`,
  square: () => `<defs>${lens("lensB", "#E2D6FF", 0.1)}</defs>${temples(-62)}
    <rect x="-60" y="-75" width="52" height="40" rx="10" fill="url(#lensB)" stroke="${INK}" stroke-width="3.8"/>
    <rect x="8" y="-75" width="52" height="40" rx="10" fill="url(#lensB)" stroke="${INK}" stroke-width="3.8"/>
    <path d="M -60 -75 L -8 -75 M 8 -75 L 60 -75" stroke="#5B3596" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M -8 -60 Q 0 -65 8 -60" fill="none" stroke="${INK}" stroke-width="3.4"/>
    ${HI("M -53 -67 L -43 -67", 2.6, 0.8)}${HI("M 15 -67 L 25 -67", 2.6, 0.8)}`,
  frameless: () => `<defs>${lens("lensF", "#EAF4FF", 0.08)}</defs>
    <path d="M -58 -60 L -96 -64 M 58 -60 L 96 -64" stroke="#8B7BB0" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="-33" cy="-55" rx="26" ry="22" fill="url(#lensF)" stroke="#ffffff" stroke-width="1.4" stroke-opacity="0.85"/>
    <ellipse cx="33" cy="-55" rx="26" ry="22" fill="url(#lensF)" stroke="#ffffff" stroke-width="1.4" stroke-opacity="0.85"/>
    <path d="M -8 -60 Q 0 -65 8 -60" fill="none" stroke="#8B7BB0" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-58" cy="-60" r="1.8" fill="#8B7BB0"/><circle cx="58" cy="-60" r="1.8" fill="#8B7BB0"/>
    ${HI("M -50 -66 Q -45 -73 -36 -75", 2.4, 0.9)}${HI("M 16 -66 Q 21 -73 30 -75", 2.4, 0.9)}`,
  visor: () => `<defs>${lg("visG", [[0, "#00F0FF", 0.85], [0.5, "#B84DFF", 0.75], [1, "#FF3DA8", 0.85]], 0, 0, 1, 0)}</defs>
    <path d="M -64 -60 L -98 -66 M 64 -60 L 98 -66" stroke="#1d1d2b" stroke-width="5" stroke-linecap="round"/>
    <path d="M -66 -74 Q 0 -84 66 -74 L 62 -42 Q 0 -34 -62 -42 Z" fill="#14121f" stroke="#2a2740" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -60 -70 Q 0 -79 60 -70 L 57 -47 Q 0 -40 -57 -47 Z" fill="url(#visG)" filter="url(#glow)"/>
    <path d="M -52 -58 L 52 -58" stroke="#ffffff" stroke-width="1.4" opacity="0.6" stroke-dasharray="6 4"/>
    ${HI("M -50 -68 L -30 -70", 2.6, 0.9)}`,
  shades: () => `<defs>${lg("shadeG", [[0, "#3a2a5e"], [0.55, "#0d0718"], [1, "#2b1d4a"]])}</defs>${temples(-66)}
    <path d="M -62 -72 L -6 -72 Q -6 -40 -34 -37 Q -60 -40 -62 -72 Z" fill="url(#shadeG)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M 6 -72 L 62 -72 Q 60 -40 34 -37 Q 6 -40 6 -72 Z" fill="url(#shadeG)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M -6 -68 Q 0 -72 6 -68" fill="none" stroke="${INK}" stroke-width="3.6"/>
    ${HI("M -54 -67 L -42 -48", 3.2, 0.5)}${HI("M -47 -67 L -40 -57", 1.6, 0.45)}${HI("M 14 -67 L 26 -48", 3.2, 0.5)}`,
  goggles: () => goggles("gogL", "#9FD8FF", 0.42),
  goggles_dark: () => goggles("gogD", "#1a1030", 0.97),
};
function goggles(id, tint, op) {
  return `<defs>${lens(id, tint, op)}${lg("strap", [[0, "#5B3596"], [1, "#2A1640"]])}</defs>
    <path d="M -104 -58 Q 0 -78 104 -58" fill="none" stroke="url(#strap)" stroke-width="11"/>
    <path d="M -104 -58 Q 0 -78 104 -58" fill="none" stroke="#C9A6FF" stroke-width="1.4" stroke-dasharray="3 5" opacity="0.6"/>
    ${[-33, 33].map((x) => `<circle cx="${x}" cy="-56" r="28" fill="#3A2160" stroke="${INK}" stroke-width="3.2"/>
      <circle cx="${x}" cy="-56" r="23" fill="url(#${id})" stroke="#8B6FC0" stroke-width="2.2"/>
      ${[0, 90, 180, 270].map((a) => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * 25.5).toFixed(1)}" cy="${(-56 + Math.sin(a * Math.PI / 180) * 25.5).toFixed(1)}" r="1.7" fill="#C9A6FF"/>`).join("")}
      ${HI(`M ${x - 14} -66 Q ${x - 9} -74 ${x} -75`, 3.2, 0.9)}`).join("")}
    <path d="M -7 -58 L 7 -58" stroke="#3A2160" stroke-width="8" stroke-linecap="round"/>`;
}

// ------------------------------------------------------------------ masks (move with the face)
export const MASKS = {
  medical: () => `<defs>${lg("medG", [[0, "#EAF6FF"], [1, "#B9D9EE"]])}</defs>
    <path d="M -48 -45 Q -72 -50 -88 -60 M 48 -45 Q 72 -50 88 -60" fill="none" stroke="#F4FAFF" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M -49 -48 Q 0 -58 49 -48 L 44 -19 Q 0 -4 -44 -19 Z" fill="url(#medG)" stroke="#6E8FA8" stroke-width="2.6" stroke-linejoin="round"/>
    ${SH("M -44 -24 Q 0 -10 44 -24 L 44 -19 Q 0 -4 -44 -19 Z", 0.12)}
    <path d="M -45 -41 Q 0 -49 45 -41 M -44 -33 Q 0 -40 44 -33 M -43 -26 Q 0 -31 43 -26" fill="none" stroke="#8FB2CB" stroke-width="1.6"/>
    <path d="M -6 -52 Q 0 -54 6 -52" stroke="#9FB8C9" stroke-width="2.4" fill="none"/>
    ${HI("M -38 -45 Q -20 -50 -4 -50", 2.2, 0.7)}`,
  ninja: () => `<defs>${lg("ninG", [[0, "#3A2160"], [1, "#160c28"]])}</defs>
    <path d="M -76 -50 Q 0 -63 76 -50 L 70 -13 Q 0 3 -70 -13 Z" fill="url(#ninG)" stroke="#0d0618" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M -52 -40 Q 0 -48 52 -40 M -48 -28 Q 0 -34 48 -28 M -40 -18 Q 0 -22 40 -18" fill="none" stroke="#5B3596" stroke-width="1.8"/>
    <path d="M 74 -46 Q 96 -40 102 -24 Q 92 -30 80 -32 Z M 74 -40 Q 92 -26 90 -8 Q 84 -20 76 -26 Z" fill="#2A1640" stroke="#0d0618" stroke-width="2"/>
    ${HI("M -56 -48 Q -30 -55 -8 -56", 2.4, 0.3)}`,
  fox: () => `<defs>${lg("foxG", [[0, "#FFFFFF"], [1, "#E8E2F2"]])}</defs>
    <path d="M -60 -92 L -52 -126 L -30 -99 Q 0 -107 30 -99 L 52 -126 L 60 -92 Q 71 -50 42 -21 Q 0 -3 -42 -21 Q -71 -50 -60 -92 Z" fill="url(#foxG)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M -51 -118 L -45 -104 L -36 -101 Z M 51 -118 L 45 -104 L 36 -101 Z" fill="#E0304F"/>
    ${SH("M 30 -30 Q 50 -50 58 -88 Q 68 -50 42 -21 Z", 0.08)}
    <path d="M -47 -60 Q -32 -71 -15 -60 Q -32 -52 -47 -60 Z M 47 -60 Q 32 -71 15 -60 Q 32 -52 47 -60 Z" fill="${INK}"/>
    <path d="M -51 -69 Q -32 -84 -11 -69 M 51 -69 Q 32 -84 11 -69" fill="none" stroke="#E0304F" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M -55 -48 Q -46 -44 -40 -36 M 55 -48 Q 46 -44 40 -36" fill="none" stroke="#E0304F" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 0 -96 L -6 -85 L 0 -78 L 6 -85 Z" fill="#E0304F"/>
    <ellipse cx="0" cy="-41" rx="4" ry="3" fill="${INK}"/>
    <path d="M -15 -30 Q 0 -21 15 -30" fill="none" stroke="#E0304F" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M 34 -18 Q 30 -6 22 0" fill="none" stroke="#E0304F" stroke-width="2"/><circle cx="22" cy="2" r="2.4" fill="#E0304F"/>
    ${HI("M -46 -92 Q -30 -100 -14 -100", 2.4, 0.9)}`,
  oni: () => `<defs>${rg("oniG", [[0, "#F05A5F"], [0.7, "#C2272D"], [1, "#7a0f14"]], 0.4, 0.35, 0.8)}${lg("hornO", [[0, "#FFF6E0"], [1, "#D9C7A0"]])}</defs>
    <path d="M -46 -99 L -42 -126 L -27 -102 Z M 46 -99 L 42 -126 L 27 -102 Z" fill="url(#hornO)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M -63 -86 Q 0 -114 63 -86 Q 74 -46 45 -17 Q 0 -1 -45 -17 Q -74 -46 -63 -86 Z" fill="url(#oniG)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M -52 -77 Q -32 -70 -13 -65 M 52 -77 Q 32 -70 13 -65" stroke="${INK}" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M -45 -58 Q -31 -67 -17 -56 Q -32 -50 -45 -58 Z M 45 -58 Q 31 -67 17 -56 Q 32 -50 45 -58 Z" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <circle cx="-31" cy="-58" r="2.6" fill="${INK}"/><circle cx="31" cy="-58" r="2.6" fill="${INK}"/>
    <path d="M -8 -48 Q 0 -44 8 -48" fill="none" stroke="#7a0f14" stroke-width="2.4"/>
    <path d="M -30 -35 Q 0 -46 30 -35 Q 21 -19 0 -17 Q -21 -19 -30 -35 Z" fill="#3b0d12" stroke="${INK}" stroke-width="2.2"/>
    <path d="M -21 -36 L -15 -24 L -10 -37 Z M 21 -36 L 15 -24 L 10 -37 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="1"/>
    <path d="M -6 -20 L 0 -25 L 6 -20 Z" fill="#FFFFFF"/>
    ${HI("M -48 -88 Q -30 -98 -10 -100", 2.6, 0.45)}`,
  bandana: () => `<defs>${lg("banG", [[0, "#3A2160"], [1, "#1a0f2e"]])}</defs>
    <path d="M -74 -48 Q 0 -60 74 -48 L 64 -20 Q 30 -6 0 2 Q -30 -6 -64 -20 Z" fill="url(#banG)" stroke="#0d0618" stroke-width="2.6" stroke-linejoin="round"/>
    ${[[-40, -40], [-14, -30], [16, -38], [40, -28], [0, -16], [-28, -20], [28, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#C9A6FF" opacity="0.8"/><circle cx="${x}" cy="${y}" r="0.9" fill="#1a0f2e"/>`).join("")}
    <path d="M 70 -46 Q 92 -40 100 -26 Q 88 -30 76 -34 Z" fill="#2A1640" stroke="#0d0618" stroke-width="2"/>`,
  hockey: () => `<defs>${lg("hockG", [[0, "#FFFFFF"], [1, "#DCD6C8"]])}</defs>
    <path d="M -59 -96 Q 0 -116 59 -96 Q 71 -50 43 -17 Q 0 -1 -43 -17 Q -71 -50 -59 -96 Z" fill="url(#hockG)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    ${SH("M 32 -26 Q 52 -50 58 -92 Q 70 -50 43 -17 Z", 0.08)}
    <path d="M -47 -60 Q -32 -69 -17 -60 Q -32 -52 -47 -60 Z M 47 -60 Q 32 -69 17 -60 Q 32 -52 47 -60 Z" fill="${INK}"/>
    ${[[-30, -85], [-15, -91], [0, -93], [15, -91], [30, -85], [-8, -41], [0, -37], [8, -41], [-20, -31], [20, -31], [-8, -27], [8, -27], [0, -23]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${INK}"/>`).join("")}
    <path d="M -52 -48 L -41 -41 L -52 -34 M 52 -48 L 41 -41 L 52 -34" fill="none" stroke="#E0304F" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M 0 -100 L 0 -70" stroke="#E0304F" stroke-width="2" opacity="0.6"/>
    ${HI("M -46 -96 Q -26 -106 -6 -106", 2.6, 0.9)}`,
};

// ------------------------------------------------------------------ hats / helmets (one at a time)
export const HATS = {
  cap: (c) => `<defs>${rg("capG", [[0, shade(c, 1.35)], [0.6, c], [1, shade(c, 0.6)]], 0.35, 0.2, 0.9)}${lg("brimG", [[0, shade(c, 0.95)], [1, shade(c, 0.55)]])}</defs>
    <path d="M -80 -101 Q -84 -154 0 -156 Q 84 -154 80 -101 Q 0 -115 -80 -101 Z" fill="url(#capG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 0 -156 Q -8 -130 -2 -110 M -44 -146 Q -46 -122 -40 -106 M 44 -146 Q 46 -122 40 -106" fill="none" stroke="${shade(c, 0.6)}" stroke-width="1.6"/>
    <circle cx="0" cy="-156" r="5" fill="${shade(c, 0.75)}" stroke="${INK}" stroke-width="2"/>
    <path d="M -16 -140 Q -10 -152 -2 -140 Q 4 -128 -6 -124 Q -18 -126 -16 -140 Z" fill="#DCC8F7" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="-11" cy="-134" r="1.6" fill="${INK}"/><circle cx="-4" cy="-134" r="1.6" fill="${INK}"/>
    <path d="M -74 -104 Q 0 -127 96 -101 Q 120 -93 100 -85 Q 22 -101 -74 -97 Z" fill="url(#brimG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${SH("M -74 -98 Q 10 -104 100 -86 Q 22 -96 -74 -94 Z", 0.25)}
    ${HI("M -66 -132 Q -54 -146 -34 -150", 3.4, 0.45)}${HI("M 20 -112 Q 60 -112 92 -100", 2, 0.35)}`,
  beanie: (c) => `<defs>${rg("beanG", [[0, shade(c, 1.3)], [0.65, c], [1, shade(c, 0.6)]], 0.35, 0.25, 0.9)}</defs>
    <path d="M -84 -98 Q -88 -166 0 -168 Q 88 -166 84 -98 Z" fill="url(#beanG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${Array.from({ length: 13 }, (_, i) => { const x = -66 + i * 11; const top = -160 + Math.abs(x) * 0.35; return `<path d="M ${x} ${top} Q ${x + 2} ${(top - 110) / 2} ${x} -112" fill="none" stroke="${shade(c, 0.7)}" stroke-width="1.4" opacity="0.7"/>`; }).join("")}
    <path d="M -90 -108 Q 0 -123 90 -108 L 90 -89 Q 0 -104 -90 -89 Z" fill="${shade(c, 0.8)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${Array.from({ length: 17 }, (_, i) => { const x = -84 + i * 10.5; const y0 = -110 + Math.abs(x) * 0.02; return `<path d="M ${x} ${y0} L ${x} ${y0 + 15}" stroke="${shade(c, 0.55)}" stroke-width="2"/>`; }).join("")}
    <g transform="translate(0 -172)">
      <circle r="14" fill="${shade(c, 1.25)}" stroke="${INK}" stroke-width="2.6"/>
      ${Array.from({ length: 10 }, (_, i) => { const a = i * 0.63; return `<path d="M ${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)} l ${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)}" stroke="${shade(c, 0.85)}" stroke-width="1.6" stroke-linecap="round"/>`; }).join("")}
      ${HI("M -8 -6 Q -4 -11 2 -11", 2.4, 0.7)}
    </g>
    ${HI("M -64 -140 Q -50 -156 -28 -160", 3.4, 0.35)}`,
  wizard: (c) => `<defs>${lg("wizG", [[0, shade(c, 1.2)], [0.5, c], [1, shade(c, 0.55)]], 0, 0, 1, 0)}</defs>
    <ellipse cx="0" cy="-112" rx="98" ry="16" fill="${shade(c, 0.7)}" stroke="${INK}" stroke-width="3"/>
    ${SH("M -60 -118 Q 0 -126 60 -118 Q 0 -108 -60 -118 Z", 0.3)}
    <path d="M -52 -117 Q -24 -150 4 -186 Q 18 -206 40 -200 Q 18 -184 20 -156 Q 26 -134 54 -117 Q 0 -128 -52 -117 Z" fill="url(#wizG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -48 -126 Q 0 -138 50 -126 L 48 -117 Q 0 -129 -48 -117 Z" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="2"/>
    <rect x="-8" y="-133" width="14" height="13" rx="2" fill="none" stroke="${GOLD_D}" stroke-width="2.4"/>
    ${star(6, -160, 8)}${star(-20, -142, 4.5)}${star(26, -146, 3.5)}
    <path d="M 10 -186 Q 2 -170 -4 -150" fill="none" stroke="${shade(c, 0.6)}" stroke-width="1.6"/>
    ${HI("M -30 -132 Q -14 -156 2 -176", 3, 0.3)}`,
  tophat: (c) => `<defs>${lg("topG", [[0, shade(c, 0.6)], [0.35, shade(c, 1.25)], [0.6, c], [1, shade(c, 0.5)]], 0, 0, 1, 0)}</defs>
    <ellipse cx="0" cy="-113" rx="82" ry="14" fill="${shade(c, 0.75)}" stroke="${INK}" stroke-width="3"/>
    <path d="M -48 -118 L -45 -190 Q 0 -198 45 -190 L 48 -118 Q 0 -127 -48 -118 Z" fill="url(#topG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-191" rx="45" ry="8" fill="${shade(c, 1.1)}" stroke="${INK}" stroke-width="3"/>
    <path d="M -48 -138 Q 0 -147 48 -138 L 48 -124 Q 0 -133 -48 -124 Z" fill="#E0567A" stroke="${INK}" stroke-width="2"/>
    <path d="M 26 -137 Q 38 -146 44 -134 Q 38 -126 26 -129 Z" fill="#FF7AA8" stroke="${INK}" stroke-width="1.6"/>
    ${HI("M -30 -182 L -28 -146", 4, 0.4)}${HI("M -22 -182 L -21 -160", 1.8, 0.35)}`,
  cowboy: (c) => `<defs>${rg("cowG", [[0, shade(c, 1.3)], [0.6, c], [1, shade(c, 0.55)]], 0.4, 0.2, 0.9)}</defs>
    <path d="M -47 -116 Q -48 -172 -22 -170 Q 0 -158 22 -170 Q 48 -172 47 -116 Z" fill="url(#cowG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -14 -165 Q 0 -150 14 -165" fill="none" stroke="${shade(c, 0.55)}" stroke-width="2"/>
    <path d="M -47 -128 Q 0 -136 47 -128 L 47 -118 Q 0 -127 -47 -118 Z" fill="${shade(c, 0.45)}" stroke="${INK}" stroke-width="1.8"/>
    ${[-30, -10, 10, 30].map((x) => `<circle cx="${x}" cy="${-124 - (47 - Math.abs(x)) * 0.05}" r="2" fill="#E8E8F0"/>`).join("")}
    <path d="M -114 -126 Q -98 -104 0 -110 Q 98 -104 114 -126 Q 120 -110 98 -100 Q 0 -90 -98 -100 Q -120 -110 -114 -126 Z" fill="${shade(c, 0.85)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${SH("M -98 -102 Q 0 -94 98 -102 Q 0 -98 -98 -102 Z", 0.3)}
    ${HI("M -30 -160 Q -36 -140 -34 -126", 3, 0.35)}`,
  viking: () => `<defs>${rg("vikG", [[0, "#EEF2F6"], [0.5, "#A6AFBA"], [1, "#5D6670"]], 0.35, 0.2, 0.9)}${lg("vikH", [[0, "#FFF8EA"], [1, "#CDBB94"]])}</defs>
    <path d="M -84 -104 C -98 -118 -116 -136 -108 -168 Q -98 -142 -72 -128 Z M 84 -104 C 98 -118 116 -136 108 -168 Q 98 -142 72 -128 Z" fill="url(#vikH)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M -100 -144 Q -92 -140 -88 -134 M 100 -144 Q 92 -140 88 -134" stroke="#A88E5A" stroke-width="3" fill="none"/>
    <path d="M -88 -96 Q -92 -162 0 -164 Q 92 -162 88 -96 Q 0 -110 -88 -96 Z" fill="url(#vikG)" stroke="#3B4450" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -6 -163 L -6 -104 L 6 -104 L 6 -163 Z" fill="#C49A3A" stroke="#5C4415" stroke-width="1.6"/>
    <path d="M -90 -108 Q 0 -123 90 -108 L 90 -94 Q 0 -109 -90 -94 Z" fill="#C49A3A" stroke="#5C4415" stroke-width="2"/>
    ${[-74, -50, -26, 26, 50, 74].map((x) => `<circle cx="${x}" cy="${-101 - (90 - Math.abs(x)) * 0.12}" r="2.6" fill="#F3D27A" stroke="#5C4415" stroke-width="0.8"/>`).join("")}
    ${HI("M -62 -146 Q -42 -158 -20 -160", 4, 0.5)}`,
  hardhat: () => `<defs>${rg("hardG", [[0, "#FFF0A8"], [0.5, "#FFC21A"], [1, "#C98A00"]], 0.35, 0.2, 0.9)}</defs>
    <path d="M -84 -100 Q -88 -162 0 -164 Q 88 -162 84 -100 Z" fill="url(#hardG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -15 -162 Q 0 -168 15 -162 L 13 -104 L -13 -104 Z" fill="#FFD95C" stroke="#B37A00" stroke-width="1.8"/>
    <path d="M -102 -103 Q 0 -118 102 -103 Q 106 -94 98 -92 Q 0 -105 -98 -92 Q -106 -94 -102 -103 Z" fill="#E6A800" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-56" y="-138" width="22" height="14" rx="3" fill="#DCC8F7" stroke="${INK}" stroke-width="1.6" transform="rotate(-12 -45 -131)"/>
    ${HI("M -64 -146 Q -48 -158 -26 -160", 4, 0.6)}`,
  santa: () => `<defs>${rg("santaG", [[0, "#FF6B6B"], [0.6, "#D7263D"], [1, "#8E1020"]], 0.35, 0.25, 0.9)}</defs>
    <path d="M -74 -104 Q -70 -150 -10 -160 Q 40 -168 70 -140 Q 92 -118 104 -82 Q 82 -100 66 -112 Q 30 -118 -74 -104 Z" fill="url(#santaG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -20 -150 Q 30 -164 64 -132" fill="none" stroke="#7a0d18" stroke-width="2" opacity="0.6"/>
    <path d="M -86 -100 Q 0 -124 86 -102 Q 92 -90 84 -84 Q 0 -104 -84 -86 Q -94 -90 -86 -100 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    ${Array.from({ length: 9 }, (_, i) => { const x = -70 + i * 17; return `<circle cx="${x}" cy="${-96 - (70 - Math.abs(x)) * 0.12}" r="3.4" fill="#EDEAF5"/>`; }).join("")}
    <circle cx="106" cy="-78" r="12" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="102" cy="-82" r="3" fill="#EDEAF5"/><circle cx="110" cy="-74" r="2.6" fill="#EDEAF5"/>
    <path d="M 24 -132 l 3 -10 l 4 9 l -4 3 Z" fill="#66BB6A" stroke="#2E5E14" stroke-width="1"/><circle cx="27" cy="-128" r="2.6" fill="#E0304F"/>
    ${HI("M -54 -132 Q -36 -148 -14 -152", 3.4, 0.45)}`,
  knight: () => `<defs>${rg("knG", [[0, "#F4F7FA"], [0.5, "#A9B3BE"], [1, "#56606B"]], 0.35, 0.2, 0.9)}</defs>
    <path d="M -2 -162 Q 30 -196 70 -186 Q 40 -176 24 -158 Z" fill="#E0304F" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M -90 -94 Q -94 -164 0 -166 Q 94 -164 90 -94 L 88 -70 Q 0 -84 -88 -70 Z" fill="url(#knG)" stroke="#2f3740" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -84 -96 Q 0 -108 84 -96 L 84 -80 Q 0 -92 -84 -80 Z" fill="#3b444e"/>
    ${[-60, -40, -20, 0, 20, 40, 60].map((x) => `<rect x="${x - 6}" y="${-95 - (84 - Math.abs(x)) * 0.05}" width="12" height="3.2" rx="1.6" fill="#1b2026"/>`).join("")}
    <path d="M 0 -166 L 0 -110" stroke="#6B7580" stroke-width="5"/>
    ${[-70, 70].map((x) => `<circle cx="${x}" cy="-112" r="3" fill="#D9C06A" stroke="#5C4415" stroke-width="1"/>`).join("")}
    ${HI("M -62 -146 Q -42 -158 -20 -160", 4, 0.55)}`,
  hood: (c) => `<defs>${rg("hoodG", [[0, shade(c, 1.25)], [0.6, c], [1, shade(c, 0.5)]], 0.4, 0.2, 0.9)}</defs>
    <path d="M -104 -40 Q -118 -150 -20 -170 Q 30 -178 60 -160 Q 120 -130 104 -40 Q 96 -86 64 -110 Q 0 -134 -64 -110 Q -96 -86 -104 -40 Z" fill="url(#hoodG)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -64 -110 Q 0 -134 64 -110" fill="none" stroke="${shade(c, 0.45)}" stroke-width="4"/>
    <path d="M 40 -164 Q 70 -150 88 -120" fill="none" stroke="${shade(c, 0.6)}" stroke-width="2"/>
    ${HI("M -84 -100 Q -78 -136 -44 -152", 3.4, 0.3)}`,
  pumpkin: () => `<defs>${rg("pumpG", [[0, "#FFB25B"], [0.6, "#F07F1A"], [1, "#A44A08"]], 0.35, 0.25, 0.9)}</defs>
    <path d="M -4 -150 Q -2 -164 8 -170" fill="none" stroke="#4E7A2A" stroke-width="5" stroke-linecap="round"/>
    <path d="M 8 -164 Q 26 -170 30 -158 Q 18 -156 8 -164 Z" fill="#66BB6A" stroke="#2E5E14" stroke-width="1.4"/>
    ${[-46, -16, 16, 46].map((x, i) => `<ellipse cx="${x}" cy="-128" rx="${i % 3 ? 26 : 22}" ry="28" fill="url(#pumpG)" stroke="${INK}" stroke-width="2.4"/>`).join("")}
    <ellipse cx="0" cy="-128" rx="24" ry="30" fill="url(#pumpG)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M -14 -134 l 6 -8 l 6 8 Z M 4 -134 l 6 -8 l 6 8 Z" fill="#3b1a02"/>
    <path d="M -14 -118 l 4 4 l 4 -4 l 4 4 l 4 -4 l 4 4 l 4 -4" fill="none" stroke="#3b1a02" stroke-width="2.6" stroke-linejoin="round"/>
    ${HI("M -56 -142 Q -50 -152 -40 -154", 3, 0.5)}`,
  partyhat: () => `<defs>${lg("partyG", [[0, "#FF7AA8"], [1, "#7B4FC4"]], 0, 0, 1, 1)}</defs>
    <g transform="translate(20 -118) rotate(14)">
      <path d="M -24 6 L 0 -58 L 24 6 Q 0 12 -24 6 Z" fill="url(#partyG)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M -16 -14 L 16 -4 M -9 -34 L 11 -26" stroke="#FFD84D" stroke-width="3.4" stroke-linecap="round"/>
      ${[[-10, -2], [6, -18], [-4, -40], [12, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#9FD8FF"/>`).join("")}
      <circle cx="0" cy="-60" r="6" fill="#FFD84D" stroke="${INK}" stroke-width="2"/>
      <path d="M -24 6 Q 0 12 24 6" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="2 3"/>
    </g>`,
  crown: () => `<defs>${lg("crownG", [[0, "#FFF2A6"], [0.5, GOLD], [1, "#C9891A"]])}</defs>
    <path d="M -46 -116 L -52 -160 L -27 -137 L 0 -170 L 27 -137 L 52 -160 L 46 -116 Q 0 -126 -46 -116 Z" fill="url(#crownG)" stroke="${GOLD_D}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -46 -128 Q 0 -137 46 -128" fill="none" stroke="${GOLD_D}" stroke-width="2"/>
    <circle cx="-52" cy="-162" r="4.6" fill="#E0567A" stroke="${GOLD_D}" stroke-width="1.4"/><circle cx="0" cy="-172" r="5.4" fill="#7B4FC4" stroke="${GOLD_D}" stroke-width="1.4"/><circle cx="52" cy="-162" r="4.6" fill="#3E9BE0" stroke="${GOLD_D}" stroke-width="1.4"/>
    <path d="M 0 -134 L -6 -127 L 0 -120 L 6 -127 Z" fill="#E0304F" stroke="${GOLD_D}" stroke-width="1.4"/>
    <circle cx="-26" cy="-124" r="3" fill="#3E9BE0"/><circle cx="26" cy="-124" r="3" fill="#66BB6A"/>
    ${HI("M -40 -140 L -42 -126", 3, 0.7)}${HI("M -2 -170 L -1 -166", 2, 0.9)}`,
};

// ------------------------------------------------------------------ side pieces (combine with a hat)
export const SIDE = {
  star: () => `<g transform="translate(-70 -108) rotate(-16)"><path d="M 0 -21 Q 2 -19 6.5 -7.5 Q 19 -7.5 20.5 -6.5 Q 20 -4.5 10.5 3 Q 14.5 16 13 17.5 Q 11 18 0 10.5 Q -11 18 -13 17.5 Q -14.5 16 -10.5 3 Q -20 -4.5 -20.5 -6.5 Q -19 -7.5 -6.5 -7.5 Q -2 -19 0 -21 Z" fill="#FF8A1F" stroke="#120b14" stroke-width="3.6" stroke-linejoin="round"/><path d="M -3 -9 Q -6 -2 -9 -1" fill="none" stroke="#FFD08A" stroke-width="2.4" stroke-linecap="round"/></g>`,
  crown: () => `<g transform="translate(62 -112) rotate(24) scale(0.5) translate(0 118)">${HATS.crown().replace(/crownG/g, "crownS")}</g>`,
  bow: () => `<defs>${lg("bowG", [[0, "#FFB3CF"], [1, "#E0567A"]])}</defs>
    <g transform="translate(66 -112) rotate(18)">
      <path d="M 0 0 L -24 -15 Q -31 0 -24 15 Z M 0 0 L 24 -15 Q 31 0 24 15 Z" fill="url(#bowG)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M -4 3 L -12 22 L -5 19 L -2 24 Z M 4 3 L 12 22 L 5 19 L 2 24 Z" fill="#E0567A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M -18 -8 Q -10 -4 -6 -1 M 18 -8 Q 10 -4 6 -1" stroke="#B83A6A" stroke-width="1.4" fill="none"/>
      <circle cx="0" cy="0" r="6.5" fill="#FF7AA8" stroke="${INK}" stroke-width="2.4"/>
      ${HI("M -20 -9 Q -16 -12 -12 -11", 2, 0.8)}
    </g>`,
  flower: () => `<g transform="translate(-66 -112)">
      ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-10" rx="6.5" ry="10" fill="#FFE3F0" stroke="${INK}" stroke-width="1.8" transform="rotate(${a})"/>
        <ellipse cx="0" cy="-9" rx="2.5" ry="5" fill="#FFB3CF" transform="rotate(${a})"/>`).join("")}
      <circle r="5.5" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/><circle cx="-1.5" cy="-1.5" r="1.6" fill="#fff"/>
      <path d="M 6 6 Q 16 10 18 20 Q 10 16 6 6 Z" fill="#66BB6A" stroke="#2E5E14" stroke-width="1.4"/>
    </g>`,
};

// ------------------------------------------------------------------ horns
export const HORNS = {
  unicorn: () => `<defs>${lg("uniG", [[0, "#FFFDF0"], [0.5, "#FFE9A8"], [1, "#F2B8E6"]], 0, 0, 1, 0)}</defs>
    <path d="M -12 -124 Q -4 -160 0 -194 Q 4 -160 12 -124 Z" fill="url(#uniG)" stroke="${GOLD_D}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M -10 -134 Q 0 -128 9 -140 M -7 -150 Q 0 -145 6 -156 M -4 -166 Q 0 -162 3 -172" stroke="${GOLD_D}" stroke-width="2" fill="none"/>
    ${HI("M -6 -134 Q -3 -160 -1 -182", 2, 0.8)}
    ${star(16, -176, 4, "#FFFFFF", "#F2B8E6")}`,
  antlers: () => `<defs>${lg("antG", [[0, "#C8A27A"], [1, "#7A5634"]])}</defs>
    ${[-1, 1].map((m) => `<path d="M ${34 * m} -122 Q ${48 * m} -150 ${42 * m} -176 M ${42 * m} -150 Q ${60 * m} -156 ${68 * m} -172 M ${45 * m} -138 Q ${30 * m} -150 ${24 * m} -166 M ${60 * m} -158 Q ${74 * m} -160 ${84 * m} -168"
      fill="none" stroke="#3E2C1E" stroke-width="9" stroke-linecap="round"/>
      <path d="M ${34 * m} -122 Q ${48 * m} -150 ${42 * m} -176 M ${42 * m} -150 Q ${60 * m} -156 ${68 * m} -172 M ${45 * m} -138 Q ${30 * m} -150 ${24 * m} -166 M ${60 * m} -158 Q ${74 * m} -160 ${84 * m} -168"
      fill="none" stroke="url(#antG)" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M ${50 * m} -162 l ${6 * m} -6 l ${3 * m} 7 Z" fill="#66BB6A"/>`).join("")}`,
  demon: () => `<defs>${lg("demH", [[0, "#5B3596"], [0.6, "#2A1640"], [1, "#120a1f"]])}</defs>
    <path d="M -58 -111 Q -92 -132 -80 -180 Q -70 -150 -36 -123 Z" fill="url(#demH)" stroke="#0d0618" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 58 -111 Q 92 -132 80 -180 Q 70 -150 36 -123 Z" fill="url(#demH)" stroke="#0d0618" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M -54 -118 Q -60 -122 -66 -122 M -62 -132 Q -68 -136 -74 -136 M -70 -148 Q -74 -151 -78 -152 M 54 -118 Q 60 -122 66 -122 M 62 -132 Q 68 -136 74 -136 M 70 -148 Q 74 -151 78 -152" stroke="#7B4FC4" stroke-width="1.6" fill="none"/>
    ${HI("M -68 -132 Q -78 -150 -78 -168", 2, 0.5)}${HI("M 64 -128 Q 74 -146 76 -164", 2, 0.4)}`,
};

// ------------------------------------------------------------------ headsets (gaming style, any colour)
// returned in parts so app.js can move them separately: band rides the top, cups the sides, mic follows the mouth
const cupG = (id, c) => rg(id, [[0, shade(c, 1.45)], [0.55, c], [1, shade(c, 0.55)]], 0.35, 0.3, 0.9);
function gamingCups(c, a, id) {
  return [-1, 1].map((m) => {
    const x = 107 * m;
    return `<rect x="${x - 15}" y="-94" width="30" height="58" rx="13" fill="url(#${id})" stroke="${INK}" stroke-width="3"/>
      <rect x="${m < 0 ? x + 9 : x - 17}" y="-88" width="8" height="46" rx="4" fill="${shade(c, 0.4)}"/>
      <ellipse cx="${x + 3 * m}" cy="-65" rx="9" ry="19" fill="${shade(c, 0.7)}" stroke="${a}" stroke-width="2.6" filter="url(#glow)"/>
      <path d="M ${x + 3 * m} -76 l 5 -4 l 5 4 l -5 4 Z" fill="${a}" opacity="0.9" transform="translate(${-5} 10)"/>
      ${HI(`M ${x - 8} -86 Q ${x - 4} -90 ${x + 2} -90`, 2.2, 0.6)}`;
  });
}
function gamingBand(c, a) {
  return `<path d="M -100 -70 C -104 -168 104 -168 100 -70" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
    <path d="M -100 -70 C -104 -168 104 -168 100 -70" fill="none" stroke="${c}" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M -64 -133 C -30 -148 30 -148 64 -133" fill="none" stroke="${a}" stroke-width="2.4" stroke-linecap="round" filter="url(#glow)"/>
    <path d="M -34 -146 C -12 -152 12 -152 34 -146 L 32 -136 C 10 -141 -10 -141 -32 -136 Z" fill="${shade(c, 0.55)}" stroke="${INK}" stroke-width="2"/>`;
}
function micBoom(c, a) {
  return `<path d="M -112 -44 Q -104 -16 -54 -24" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M -112 -44 Q -104 -16 -54 -24" fill="none" stroke="${shade(c, 0.8)}" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="-58" y="-30" width="14" height="11" rx="5.5" fill="${INK}"/>
    <circle cx="-46" cy="-24.5" r="2" fill="${a}" filter="url(#glow)"/>`;
}
export const HEADSETS = {
  gaming: (c, a) => { const [L, R] = gamingCups(c, a, "hsG"); return { defs: cupG("hsG", c), band: gamingBand(c, a), cupL: L, cupR: R, mic: micBoom(c, a) }; },
  cat: (c, a) => {
    const [L, R] = gamingCups(c, a, "hsC");
    const ears = `<path d="M -74 -128 Q -67 -154 -58 -171 Q -46 -151 -36 -139 Z M 74 -128 Q 67 -154 58 -171 Q 46 -151 36 -139 Z" fill="${c}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M -65 -134 Q -61 -151 -58 -160 Q -51 -148 -46 -140 Z M 65 -134 Q 61 -151 58 -160 Q 51 -148 46 -140 Z" fill="${a}" filter="url(#glow)" opacity="0.9"/>`;
    return { defs: cupG("hsC", c), band: ears + gamingBand(c, a), cupL: L, cupR: R, mic: micBoom(c, a) };
  },
  studio: (c, a) => {
    const cup = (m) => { const x = 106 * m; return `<path d="M ${x} -96 L ${x} -84" stroke="#9AA3AD" stroke-width="4"/>
      <ellipse cx="${x}" cy="-62" rx="17" ry="26" fill="url(#hsS)" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="${x + 2 * m}" cy="-62" rx="10" ry="17" fill="${shade(c, 0.5)}" stroke="${a}" stroke-width="1.6"/>
      ${HI(`M ${x - 9} -80 Q ${x - 4} -86 ${x + 2} -86`, 2.2, 0.6)}`; };
    return { defs: cupG("hsS", c), band: `<path d="M -104 -92 C -108 -170 108 -170 104 -92" fill="none" stroke="#5D6670" stroke-width="5" stroke-linecap="round"/>
      <path d="M -70 -138 C -30 -154 30 -154 70 -138" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      <path d="M -70 -138 C -30 -154 30 -154 70 -138" fill="none" stroke="${shade(c, 0.85)}" stroke-width="6" stroke-linecap="round"/>`,
      cupL: cup(-1), cupR: cup(1), mic: "" };
  },
  earbuds: (c, a) => {
    const bud = (m) => { const x = 99 * m; return `<path d="M ${x + 2 * m} -58 L ${x + 6 * m} -36" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <path d="M ${x + 2 * m} -58 L ${x + 6 * m} -36" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${x}" cy="-62" r="8.5" fill="url(#hsE)" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="${x + 1.5 * m}" cy="-62" r="3" fill="${a}" filter="url(#glow)"/>`; };
    return { defs: cupG("hsE", c), band: "", cupL: bud(-1), cupR: bud(1), mic: "" };
  },
  wired: (c, a) => {
    const bud = (m) => { const x = 99 * m; return `<path d="M ${x} -56 C ${x + 6 * m} -30 ${x - 10 * m} -6 ${40 * m} 6 C ${20 * m} 12 6 14 0 16" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M ${x} -56 C ${x + 6 * m} -30 ${x - 10 * m} -6 ${40 * m} 6 C ${20 * m} 12 6 14 0 16" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="${x}" cy="-62" r="7.5" fill="url(#hsW)" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="${x + 1.2 * m}" cy="-62" r="2.4" fill="${a}"/>`; };
    const pod = `<rect x="58" y="-4" width="7" height="13" rx="3" fill="${c}" stroke="${INK}" stroke-width="1.8" transform="rotate(-30 61 2)"/>`;
    return { defs: cupG("hsW", c), band: "", cupL: bud(-1), cupR: bud(1) + pod, mic: "" };
  },
};

// cat ears for the headset
export const CAT_EARS = () => `<defs>${lg("catG", [[0, "#5B3596"], [1, "#2A1640"]])}</defs>
  <path d="M -73 -127 Q -66 -152 -57 -169 Q -46 -150 -36 -138 Z M 73 -127 Q 66 -152 57 -169 Q 46 -150 36 -138 Z" fill="url(#catG)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M -64 -134 Q -60 -150 -57 -158 Q -50 -147 -45 -139 Z M 64 -134 Q 60 -150 57 -158 Q 50 -147 45 -139 Z" fill="#FF9EC7"/>
  <circle cx="-57" cy="-146" r="2" fill="#C9A6FF"><animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/></circle>
  <circle cx="57" cy="-146" r="2" fill="#C9A6FF"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.6s" repeatCount="indefinite"/></circle>`;

// ------------------------------------------------------------------ halos (angel + elemental), glowing
export const HALO_COLORS = {
  angel: [GOLD, "#FFF6C2"], purple: [GOLD, "#FFF6C2"], fire: ["#FF7A3D", "#FFD84D"], ice: ["#8CCBF2", "#F2FBFF"],
  water: ["#3E9BE0", "#C8E8FF"], earth: ["#9C7B58", "#E3CDB0"], plant: ["#5EAE3A", "#D8EEBC"], lightning: ["#F5C518", "#FFF4B8"],
  poison: ["#7A3FBF", "#B5F27A"], holy: ["#FFE08A", "#FFFFFF"], demonic: ["#C4162E", "#FF8A8A"], void: ["#7B4FC4", "#F3E8FF"],
};
export function halo(kind) {
  const [c, hi] = HALO_COLORS[kind] || HALO_COLORS.angel;
  const ring = `<ellipse cx="0" cy="-168" rx="44" ry="10" fill="none" stroke="${c}" stroke-width="9" opacity="0.45" filter="url(#softglow)"/>
    <ellipse cx="0" cy="-168" rx="44" ry="10" fill="none" stroke="${shade(c, 0.7)}" stroke-width="6"/>
    <ellipse cx="0" cy="-168" rx="44" ry="10" fill="none" stroke="${c}" stroke-width="4"/>
    <ellipse cx="0" cy="-169" rx="41" ry="8" fill="none" stroke="${hi}" stroke-width="1.6"/>`;
  const pts = [-36, -18, 0, 18, 36].map((x) => [x, -168 - Math.sqrt(Math.max(0, 1 - (x / 44) ** 2)) * 10]);
  let extra = "";
  if (kind === "fire") extra = pts.map(([x, y]) => `<path d="M ${x - 5} ${y} Q ${x - 4} ${y - 11} ${x} ${y - 17} Q ${x + 4} ${y - 10} ${x + 5} ${y} Z" fill="#FF5A36" stroke="#9A3412" stroke-width="1.1"/><path d="M ${x - 2} ${y} Q ${x} ${y - 7} ${x} ${y - 9} Q ${x + 2} ${y - 5} ${x + 2} ${y} Z" fill="#FFD84D"/>`).join("");
  if (kind === "ice") extra = pts.map(([x, y]) => `<polygon points="${x - 4},${y} ${x},${y - 14} ${x + 4},${y}" fill="#F2FBFF" stroke="#3B82B6" stroke-width="1.3"/>`).join("");
  if (kind === "water") extra = pts.map(([x, y]) => `<path d="M ${x} ${y - 12} Q ${x + 5} ${y - 4} ${x} ${y} Q ${x - 5} ${y - 4} ${x} ${y - 12} Z" fill="#9FD8FF" stroke="#1D4F91" stroke-width="1.2"/>`).join("");
  if (kind === "plant") extra = pts.map(([x, y]) => `<path d="M ${x} ${y} C ${x - 9} ${y - 6} ${x - 4} ${y - 14} ${x} ${y - 12} C ${x + 4} ${y - 14} ${x + 9} ${y - 6} ${x} ${y} Z" fill="#66BB6A" stroke="#2E5E14" stroke-width="1.2"/>`).join("");
  if (kind === "earth") extra = pts.map(([x, y]) => `<path d="M ${x - 5} ${y} L ${x - 3} ${y - 7} L ${x + 3} ${y - 8} L ${x + 5} ${y - 1} Z" fill="#8B6B4A" stroke="#4A3524" stroke-width="1.2"/>`).join("");
  if (kind === "lightning") extra = `<path d="M -40 -168 l 8 -8 l 4 6 l 8 -9 l 4 7 l 8 -9 l 4 7 l 8 -8 l 4 6 l 8 -8 l 4 6 l 8 -8" fill="none" stroke="#FFF3A0" stroke-width="2.2" stroke-linejoin="round" filter="url(#glow)"/>`;
  if (kind === "poison") extra = pts.map(([x, y], i) => `<circle cx="${x}" cy="${y - 5 - (i % 2) * 3}" r="${3 + (i % 3)}" fill="#B5F27A" fill-opacity="0.5" stroke="#3E6B12" stroke-width="1.2"/>`).join("");
  if (kind === "holy") extra = pts.map(([x, y]) => star(x, y - 7, 4.5, "#FFFFFF", GOLD)).join("");
  if (kind === "demonic") extra = pts.map(([x, y]) => `<path d="M ${x - 3} ${y} L ${x} ${y - 11} L ${x + 3} ${y} Z" fill="#1A0206" stroke="#C4162E" stroke-width="1.2"/>`).join("");
  if (kind === "void") extra = pts.map(([x, y]) => star(x, y - 7, 4, "#F3E8FF", "#C9A6FF")).join("");
  if (kind === "angel" || kind === "purple") extra = star(-46, -176, 4.5, "#FFF6C2", GOLD_D) + star(48, -160, 3.5, "#FFF6C2", GOLD_D);
  return ring + extra;
}

// ------------------------------------------------------------------ drinks
export const HELD = {
  coffee: () => `<defs>${lg("mugG", [[0, "#FFFFFF"], [0.6, "#EDE3FB"], [1, "#C9B6EA"]], 0, 0, 1, 0)}</defs>
    <path d="M -5 -40 q -5 -7 0 -13 q 5 -6 0 -12 M 5 -38 q -5 -7 0 -13 q 5 -6 0 -12" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.7">
      <animateTransform attributeName="transform" type="translate" values="0 4; 0 -4; 0 4" dur="2.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.15;0.8;0.15" dur="2.4s" repeatCount="indefinite"/></path>
    <path d="M 13 -25 q 13 0 13 9.5 q 0 9.5 -13 9.5" fill="none" stroke="${INK}" stroke-width="6"/>
    <path d="M 13 -25 q 13 0 13 9.5 q 0 9.5 -13 9.5" fill="none" stroke="#EDE3FB" stroke-width="2.6"/>
    <path d="M -15 -31 L 15 -31 L 13 -2 Q 0 3 -13 -2 Z" fill="url(#mugG)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-31" rx="15" ry="4" fill="#5A3220" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="-3" cy="-31.5" rx="6" ry="1.4" fill="#C08A5A" opacity="0.8"/>
    <path d="M -9 -18 Q -6 -25 0 -20 Q 6 -25 9 -18 Q 6 -11 0 -9 Q -6 -11 -9 -18 Z" fill="#DCC8F7" stroke="${INK}" stroke-width="1.4"/>
    <circle cx="-3.5" cy="-17" r="1.2" fill="${INK}"/><circle cx="3.5" cy="-17" r="1.2" fill="${INK}"/>
    ${HI("M -10 -25 L -9 -7", 2.4, 0.8)}`,
  darkcan: () => `<defs>${lg("dcG", [[0, "#2e2838"], [0.3, "#4a4258"], [0.55, "#16121d"], [1, "#0b0910"]], 0, 0, 1, 0)}${lg("tinG", [[0, "#F4F6F9"], [1, "#9AA1AB"]], 0, 0, 1, 0)}</defs>
    <rect x="-10.5" y="-40" width="21" height="40" rx="4" fill="url(#dcG)" stroke="#000" stroke-width="2.4"/>
    <ellipse cx="0" cy="-40" rx="10.5" ry="3.2" fill="url(#tinG)" stroke="#555" stroke-width="1.2"/>
    <path d="M -3 -41 L 3 -41" stroke="#6B7580" stroke-width="1.6"/>
    <path d="M -7 -32 L 0 -22 L -5 -18 L 6 -6 M -2 -33 L 5 -25 M 2 -16 L 7 -10" fill="none" stroke="#55FF6A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <rect x="-10.5" y="-3" width="21" height="3" fill="#2e2838"/>
    ${HI("M -6 -35 L -6 -5", 2.2, 0.35)}`,
  energy: () => `<defs>${lg("ecG", [[0, "#1d4fb0"], [0.3, "#4f8cf0"], [0.6, "#2F6FDF"], [1, "#163f8f"]], 0, 0, 1, 0)}${lg("tinE", [[0, "#F4F6F9"], [1, "#9AA1AB"]], 0, 0, 1, 0)}</defs>
    <rect x="-10.5" y="-40" width="21" height="40" rx="4" fill="url(#ecG)" stroke="${INK}" stroke-width="2.4"/>
    <ellipse cx="0" cy="-40" rx="10.5" ry="3.2" fill="url(#tinE)" stroke="#6B7580" stroke-width="1.2"/>
    <rect x="-10.5" y="-15" width="21" height="6" fill="#DDE6FA"/>
    <polygon points="2,-35 -6,-23 0,-23 -3,-11 7,-26 1,-26" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1.2" stroke-linejoin="round" filter="url(#glow)"/>
    ${HI("M -6 -35 L -6 -5", 2.2, 0.5)}`,
};

// ------------------------------------------------------------------ hair made of the slime itself
// Returns shapes (filled), curls (stroked) and detail strands. app.js draws an outline pass behind the body
// and a fill pass in front of the body outline, so the hair merges into the body like one blob.
export const HAIR_STYLES = ["fluffy", "bangs", "spiky", "twintails", "ponytail", "long", "bob", "catears", "drips", "ahoge"];

function volume(bumps, lift, t) {
  const top = [], bot = [];
  for (let i = 0; i <= 36; i++) {
    const x = -92 + (184 * i) / 36;
    const b = Math.abs(Math.sin(((x + 92) / 184) * Math.PI * bumps)) * 6;
    const wob = Math.sin(t * 1.7 + x * 0.05) * 0.8;
    top.push(`${x.toFixed(1)} ${(yt(x) - lift - b + wob).toFixed(1)}`);
    bot.unshift(`${x.toFixed(1)} ${(yt(x) + 7).toFixed(1)}`);
  }
  return `M ${top.join(" L ")} L ${bot.join(" L ")} Z`;
}

export function hairShapes(style, t, drag, vx) {
  const s = drag * 0.4 + Math.sin(t * 1.8) * 2.5 - vx * 0.03;           // sway
  const sw = drag * 0.7 + Math.sin(t * 2.1) * 4 - vx * 0.05;             // swing for tails
  const shapes = [], curls = [], strands = [], ties = [];
  const strandSet = (n, len) => {
    for (let i = 0; i < n; i++) {
      const x = -66 + (132 * i) / (n - 1);
      strands.push(`M ${x} ${yt(x) - 4} Q ${x + s * 0.3 + (x > 0 ? 4 : -4)} ${yt(x) + len * 0.5} ${x + s * 0.5 + (x > 0 ? 7 : -7)} ${yt(x) + len}`);
    }
  };
  const lock = (side, len, out) => {
    const m = side, x0 = 84 * m;
    return `M ${x0 - 6 * m} ${yt(x0) - 2} C ${(x0 + out * m).toFixed(1)} ${yt(x0) + 10} ${(x0 + (out + 4) * m + s).toFixed(1)} ${yt(x0) + len * 0.6} ${(x0 + (out - 6) * m + s).toFixed(1)} ${yt(x0) + len} C ${(x0 + (out - 10) * m + s * 0.6).toFixed(1)} ${yt(x0) + len * 0.6} ${x0 + 2 * m} ${yt(x0) + 20} ${x0 - 14 * m} ${yt(x0 - 14 * m) + 6} Z`;
  };
  if (style === "fluffy") {
    shapes.push(volume(5, 11, t), lock(-1, 78, 26), lock(1, 78, 26));
    curls.push(`M -2 ${yt(0) - 10} C -6 -158 ${10 + s} -168 ${18 + s} -156 C ${22 + s} -148 ${12 + s} -142 ${9 + s} -150`);
    strandSet(6, 22);
  } else if (style === "bangs") {
    shapes.push(volume(7, 8, t));
    for (const x of [-56, -32, -8, 16, 40, 62]) strands.push(`M ${x} ${yt(x) - 2} Q ${x + s * 0.4} ${yt(x) + 14} ${x + s * 0.7 + (x > 0 ? 2 : -2)} ${yt(x) + 26}`);
  } else if (style === "spiky") {
    shapes.push(volume(4, 4, t));
    [-74, -48, -22, 4, 30, 56, 80].forEach((x, i) => {
      const nx = x / 105, ny = -1, l = Math.hypot(nx, ny), len = [26, 36, 44, 46, 40, 32, 24][i];
      const tx = x + (nx / l) * len + s * 0.6, ty = yt(x) + (ny / l) * len;
      shapes.push(`M ${x - 12} ${yt(x - 12) + 4} Q ${x - 6 + s * 0.2} ${yt(x) - len * 0.5} ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${x + 4 + s * 0.2} ${yt(x) - len * 0.45} ${x + 12} ${yt(x + 12) + 4} Z`);
    });
  } else if (style === "twintails") {
    shapes.push(volume(5, 7, t));
    for (const m of [-1, 1]) {
      shapes.push(`M ${74 * m} ${yt(74) - 2} C ${118 * m} ${-118} ${(140 * m + sw).toFixed(1)} -80 ${(134 * m + sw).toFixed(1)} -34 C ${(132 * m + sw).toFixed(1)} -14 ${(124 * m + sw).toFixed(1)} -2 ${(118 * m + sw).toFixed(1)} 6 C ${(120 * m + sw * 0.7).toFixed(1)} -24 ${(114 * m + sw * 0.5).toFixed(1)} -60 ${88 * m} -92 Z`);
      ties.push(`<circle cx="${80 * m}" cy="-106" r="7" fill="#FF7AA8" stroke="#2A1640" stroke-width="2.2"/><circle cx="${78 * m}" cy="-108" r="2" fill="#fff" opacity="0.8"/>`);
    }
    strandSet(5, 18);
  } else if (style === "ponytail") {
    shapes.push(volume(5, 7, t));
    shapes.push(`M 44 ${yt(44) - 6} C 100 -168 ${(140 + sw).toFixed(1)} -130 ${(136 + sw).toFixed(1)} -80 C ${(134 + sw).toFixed(1)} -56 ${(122 + sw).toFixed(1)} -36 ${(114 + sw).toFixed(1)} -26 C ${(120 + sw * 0.7).toFixed(1)} -64 ${(108 + sw * 0.4).toFixed(1)} -112 66 ${yt(66) + 4} Z`);
    ties.push(`<circle cx="60" cy="${yt(60) - 8}" r="7" fill="#FF7AA8" stroke="#2A1640" stroke-width="2.2"/>`);
    strandSet(5, 18);
  } else if (style === "long") {
    shapes.push(volume(5, 9, t));
    for (const m of [-1, 1]) shapes.push(`M ${86 * m} ${yt(86) - 4} C ${122 * m} -96 ${(128 * m + s).toFixed(1)} -40 ${(118 * m + s).toFixed(1)} 4 L ${(102 * m + s).toFixed(1)} 6 C ${(108 * m + s * 0.6).toFixed(1)} -36 ${104 * m} -70 ${82 * m} -86 Z`);
    strandSet(6, 20);
  } else if (style === "bob") {
    shapes.push(volume(6, 9, t));
    for (const m of [-1, 1]) shapes.push(`M ${86 * m} ${yt(86) - 6} C ${124 * m} -98 ${(128 * m + s * 0.5).toFixed(1)} -56 ${(112 * m + s * 0.5).toFixed(1)} -38 C ${104 * m} -32 ${98 * m} -46 ${92 * m} -60 Z`);
    strandSet(6, 20);
  } else if (style === "catears") {
    for (const m of [-1, 1]) shapes.push(`M ${74 * m} ${yt(74) + 6} Q ${70 * m + s * 0.3} -150 ${62 * m + s * 0.4} -166 Q ${48 * m} -150 ${34 * m} ${yt(34) + 4} Z`);
    for (const m of [-1, 1]) strands.push(`M ${64 * m} ${yt(64) - 2} Q ${62 * m} -140 ${60 * m} -152`);
  } else if (style === "drips") {
    shapes.push(volume(3, 5, t));
    [[-70, 0.0], [-34, 0.35], [10, 0.7], [52, 0.2], [80, 0.55]].forEach(([x, ph]) => {
      const k = (Math.sin(t * 0.9 + ph * 6) + 1) / 2;
      const len = 10 + k * 22, w = 7;
      const side = x / 100;
      const bx = x + side * 6, by = yt(x) + 2;
      shapes.push(`M ${bx - w} ${by} C ${bx - w} ${by + len * 0.5} ${bx - 3 + side * len * 0.4} ${by + len - 6} ${bx + side * len * 0.4} ${by + len} C ${bx + 3 + side * len * 0.4} ${by + len - 6} ${bx + w} ${by + len * 0.5} ${bx + w} ${by} Z`);
    });
  } else if (style === "ahoge") {
    curls.push(`M -2 ${yt(0) + 2} C -6 -152 ${10 + s} -164 ${18 + s} -152 C ${22 + s} -144 ${12 + s} -138 ${9 + s} -146`);
  }
  return { shapes, curls, strands, ties };
}


// ------------------------------------------------------------------ eye styles (open eyes)
// each returns { white, iris, highlight } for one eye at (x, y). iris must keep "ring" + "pupil" circles
// when the style supports element eyes (demonic / holy decorations).
export const EYE_STYLES = {
  round: (x, y) => ({
    white: `<circle cx="${x}" cy="${y}" r="17" fill="#F6F0FF" stroke="${INK}" stroke-width="3.5"/>`,
    iris: `<circle cx="${x}" cy="${y + 2}" r="10" fill="#7B4FC4"/><circle cx="${x}" cy="${y + 2}" r="4.5" fill="${INK}"/>`,
    highlight: `<circle cx="${x - 3.5}" cy="${y - 3}" r="3.8" fill="#fff"/><circle cx="${x + 4}" cy="${y + 6}" r="1.7" fill="#fff"/>`,
  }),
  anime: (x, y) => ({
    white: `<ellipse cx="${x}" cy="${y}" rx="15.5" ry="19.5" fill="#F6F0FF" stroke="${INK}" stroke-width="3.2"/>
      <path d="M ${x - 16} ${y - 9} Q ${x} ${y - 25} ${x + 16} ${y - 9}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`,
    iris: `<ellipse cx="${x}" cy="${y + 2}" rx="11" ry="15" fill="#7B4FC4"/>
      <circle cx="${x}" cy="${y + 3}" r="5.2" fill="${INK}"/>
      <path d="M ${x - 9} ${y + 9} Q ${x} ${y + 17} ${x + 9} ${y + 9}" fill="none" stroke="#C9A6FF" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>`,
    highlight: `<ellipse cx="${x - 4}" cy="${y - 5}" rx="4.6" ry="6.2" fill="#fff"/><circle cx="${x + 5}" cy="${y + 7}" r="2.2" fill="#fff"/><circle cx="${x + 5.5}" cy="${y - 7}" r="1.4" fill="#fff" opacity="0.85"/>`,
  }),
  cat: (x, y) => ({
    white: `<path d="M ${x - 17} ${y} Q ${x} ${y - 21} ${x + 17} ${y} Q ${x} ${y + 21} ${x - 17} ${y} Z" fill="#FFF8E6" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`,
    iris: `<circle cx="${x}" cy="${y}" r="10.5" fill="#F2B632"/><ellipse cx="${x}" cy="${y}" rx="2.6" ry="9.5" fill="${INK}"/>`,
    highlight: `<circle cx="${x - 4}" cy="${y - 4}" r="2.6" fill="#fff"/>`,
  }),
  dot: (x, y) => ({
    white: "",
    iris: `<ellipse cx="${x}" cy="${y + 1}" rx="6.5" ry="8.5" fill="${INK}"/>`,
    highlight: `<circle cx="${x - 2.2}" cy="${y - 2.5}" r="2.2" fill="#fff"/>`,
  }),
  // slime-anime style: closed, content slits with little expression marks at the outer corners
  slit: (x, y) => {
    const o = x < 0 ? -1 : 1;
    return {
      white: "",
      iris: `<path d="M ${x - 15} ${y + 1} Q ${x} ${y - 4} ${x + 15} ${y + 1}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M ${x + 15 * o} ${y + 1} l ${4 * o} -3.5 M ${x + 13 * o} ${y + 4} l ${4.5 * o} 1" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
      highlight: "",
    };
  },
};


// ------------------------------------------------------------------ wings (behind the body; app.js flaps each side)
// returns the RIGHT wing (x > 0); app.js mirrors it for the left side
export const WINGS = {
  angel: () => `<defs>${lg("angW", [[0, "#FFFFFF"], [1, "#E7E2F5"]], 0, 0, 1, 0)}</defs>
    ${[0, 1, 2, 3].map((i) => `<path d="M 60 ${-80 + i * 10} Q ${120 + i * 6} ${-150 + i * 22} ${150 - i * 4} ${-118 + i * 26} Q ${118 + i * 4} ${-96 + i * 18} 62 ${-60 + i * 10} Z"
      fill="url(#angW)" stroke="#9A8FBF" stroke-width="2" stroke-linejoin="round"/>`).join("")}
    <path d="M 70 -90 Q 120 -140 146 -118" fill="none" stroke="#fff" stroke-width="2.4" opacity="0.8"/>`,
  demon: () => `<defs>${lg("demW", [[0, "#5B1022"], [1, "#1A0206"]], 0, 0, 1, 0)}</defs>
    <path d="M 60 -84 L 150 -150 L 140 -110 L 166 -96 L 136 -80 L 154 -58 L 116 -62 L 120 -36 L 62 -56 Z" fill="url(#demW)" stroke="#120105" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M 64 -76 L 146 -142 M 70 -70 L 158 -96 M 70 -64 L 150 -60 M 66 -58 L 118 -40" stroke="#8E1B30" stroke-width="2" fill="none"/>`,
  fairy: () => `<defs>${lg("faiW", [[0, "#B8F2FF", 0.85], [1, "#F2B8FF", 0.6]], 0, 0, 1, 1)}</defs>
    <path d="M 62 -82 Q 120 -170 160 -122 Q 150 -86 64 -70 Z" fill="url(#faiW)" stroke="#8EC9E6" stroke-width="2"/>
    <path d="M 62 -66 Q 130 -60 136 -24 Q 104 -16 62 -54 Z" fill="url(#faiW)" stroke="#8EC9E6" stroke-width="2"/>
    <circle cx="120" cy="-118" r="2.4" fill="#fff"/><circle cx="104" cy="-36" r="1.8" fill="#fff"/>`,
  bat: () => `<path d="M 60 -80 Q 100 -130 150 -110 Q 132 -100 138 -84 Q 120 -94 112 -76 Q 100 -88 88 -66 Q 78 -78 62 -60 Z" fill="#2A1640" stroke="#0d0618" stroke-width="2.4" stroke-linejoin="round"/>`,
};

// glossy "mega" eyes (Dranag0n-style giant shiny eyes) - added to EYE_STYLES
EYE_STYLES.mega = (x, y) => ({
  white: `<ellipse cx="${x}" cy="${y}" rx="20" ry="22" fill="#14101f" stroke="${INK}" stroke-width="3.2"/>`,
  iris: `<ellipse cx="${x}" cy="${y + 1}" rx="17" ry="19" fill="#2e2142"/><circle cx="${x}" cy="${y + 3}" r="11" fill="#0b0714"/>`,
  highlight: `<ellipse cx="${x - 6}" cy="${y - 8}" rx="7.5" ry="8.5" fill="#fff"/><circle cx="${x + 7}" cy="${y + 9}" r="3.6" fill="#fff"/>
    <circle cx="${x + 8}" cy="${y - 10}" r="2" fill="#fff" opacity="0.9"/><path d="M ${x - 14} ${y + 10} Q ${x - 6} ${y + 18} ${x + 4} ${y + 17}" fill="none" stroke="#7B5BB0" stroke-width="2" opacity="0.8"/>`,
});

// ------------------------------------------------------------------ anime WIG (normal hair): sits ON the head like worn hair
// returns { back: [d], front: [d], tufts: [d], ties: [svg], shine: d } in slime coords. Front parts are drawn OVER the face
// (fringe partly over the eyes, side locks over the body edge); back parts go behind the body.
const hl = (x) => -96 + 0.0034 * x * x;                  // hairline across the forehead
export function wigShapes(style, t, drag, vx) {
  const s = drag * 0.35 + Math.sin(t * 1.7) * 1.6 - vx * 0.02;          // sway
  const sw = drag * 0.6 + Math.sin(t * 2) * 3.5 - vx * 0.04;            // swing for tails
  const back = [], front = [], tufts = [], ties = [];
  // cap: covers the top of the head with some volume above it
  const puff = style === "fluffy" ? 10 : style === "spiky" ? 2 : 6;
  front.push(`M -104 -60 C -110 -112 -66 ${-146 - puff} 0 ${-146 - puff} C 66 ${-146 - puff} 110 -112 104 -60
    L 94 -66 C 84 -88 44 ${hl(40) - 4} 0 ${hl(0) - 4} C -44 ${hl(-40) - 4} -84 -88 -94 -66 Z`);
  // fringe: swept bangs hanging over the forehead, tips reaching the top of the eyes
  const bangs = style === "spiky"
    ? [[-70, 13, -66, -8], [-44, 14, -60, -10], [-16, 15, -58, -6], [12, 15, -60, 6], [40, 14, -62, 10], [66, 13, -68, 8]]
    : [[-72, 14, -70, -6], [-48, 15, -62, -8], [-22, 16, -58, -9], [4, 16, -60, -8], [30, 15, -63, -6], [54, 14, -66, -4], [76, 12, -72, -3]];
  for (const [x, w, tipY, off] of bangs) {
    const y0 = hl(x - w) - 4, y1 = hl(x + w) - 4, tx = x + off + s * 0.5;
    tufts.push(`M ${x - w} ${y0} Q ${x - w * 0.2 + off * 0.3} ${(y0 + tipY) / 2 + 2} ${tx} ${tipY + Math.sin(t * 2 + x) * 0.6}
      Q ${x + w * 0.55 + off * 0.2} ${(y1 + tipY) / 2 - 2} ${x + w} ${y1} Z`);
  }
  // side locks framing the face (in front of the body edge)
  const lockLen = style === "long" ? 70 : style === "bob" ? 30 : 48;
  for (const m of [-1, 1]) {
    tufts.push(`M ${86 * m} -92 C ${108 * m} -70 ${106 * m + s} ${-56 + lockLen * 0.4} ${(98 * m + s).toFixed(1)} ${-50 + lockLen}
      C ${(90 * m + s * 0.6).toFixed(1)} ${-60 + lockLen * 0.6} ${82 * m} -70 ${70 * m} -84 Z`);
  }
  if (style === "bob") for (const m of [-1, 1]) front.push(`M ${100 * m} -86 C ${120 * m} -70 ${118 * m + s * 0.5} -40 ${102 * m} -26 C ${94 * m} -34 ${92 * m} -56 ${88 * m} -76 Z`);
  if (style === "long") for (const m of [-1, 1]) back.push(`M ${80 * m} -120 C ${130 * m} -96 ${(128 * m + s).toFixed(1)} -30 ${(118 * m + s).toFixed(1)} 10 L ${(96 * m + s).toFixed(1)} 12 C ${104 * m} -30 ${100 * m} -80 ${70 * m} -110 Z`);
  if (style === "twintails") for (const m of [-1, 1]) {
    back.push(`M ${78 * m} -116 C ${130 * m} -126 ${(152 * m + sw).toFixed(1)} -80 ${(144 * m + sw).toFixed(1)} -30 C ${(140 * m + sw).toFixed(1)} -4 ${(128 * m + sw).toFixed(1)} 10 ${(120 * m + sw).toFixed(1)} 16 C ${(124 * m + sw * 0.6).toFixed(1)} -24 ${(116 * m + sw * 0.4).toFixed(1)} -70 ${88 * m} -96 Z`);
    ties.push(`<circle cx="${84 * m}" cy="-112" r="7.5" fill="#FF7AA8" stroke="#1a1020" stroke-width="2.4"/><circle cx="${82 * m}" cy="-114" r="2.2" fill="#fff" opacity="0.8"/>`);
  }
  if (style === "ponytail") {
    back.push(`M 40 -146 C 110 -170 ${(150 + sw).toFixed(1)} -120 ${(146 + sw).toFixed(1)} -66 C ${(144 + sw).toFixed(1)} -40 ${(132 + sw).toFixed(1)} -22 ${(122 + sw).toFixed(1)} -14 C ${(128 + sw * 0.6).toFixed(1)} -60 ${(118 + sw * 0.4).toFixed(1)} -110 70 -136 Z`);
    ties.push(`<circle cx="64" cy="-142" r="7.5" fill="#FF7AA8" stroke="#1a1020" stroke-width="2.4"/>`);
  }
  if (style === "spiky" || style === "messy") [-60, -30, 0, 30, 60].forEach((x, i) => {
    const len = [22, 30, 34, 28, 20][i];
    front.push(`M ${x - 13} ${-140 + Math.abs(x) * 0.18} L ${x + s * 0.6 + (x > 0 ? 6 : -6)} ${-140 + Math.abs(x) * 0.18 - len} L ${x + 13} ${-138 + Math.abs(x) * 0.18} Z`);
  });
  if (style === "catears") for (const m of [-1, 1]) front.push(`M ${74 * m} -124 Q ${70 * m} -160 ${60 * m + s * 0.3} -176 Q ${44 * m} -158 ${34 * m} -140 Z`);
  const curl = style === "ahoge" || style === "fluffy" || style === "bangs"
    ? `M 2 ${-150 - puff} C -2 ${-176 - puff} ${16 + s} ${-186 - puff} ${24 + s} ${-174 - puff} C ${28 + s} ${-166 - puff} ${18 + s} ${-160 - puff} ${14 + s} ${-168 - puff}` : "";
  const shine = `M -64 ${-126 - puff * 0.5} Q -30 ${-140 - puff * 0.6} 6 ${-138 - puff * 0.6}`;
  return { back, front, tufts, ties, curl, shine };
}
