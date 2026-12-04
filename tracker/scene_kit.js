// scene_kit.js - shared drawing helpers for the rooms: light, shade, skies, chairs, candles, books.
// Shading is done with gradients (no blur filters) so the rooms stay light on OBS.

export const NS = "http://www.w3.org/2000/svg";
export const SLIME_DROP = 62;     // rooms without a keyboard: the slime sits this much lower, its bottom tucked behind the table edge
export const W = 1920, H = 1080, DESK = 842, LINE = "#140a06";
export const f1 = (v) => (+v).toFixed(1);
export const f2 = (v) => (+v).toFixed(3);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => k * k * (3 - 2 * k);
export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function mk(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
export function g(parent, html = "", attrs = {}) { const e = mk("g", attrs, parent); if (html) e.innerHTML = html; return e; }
export const tf = (el, t) => el.setAttribute("transform", t);
// candle / torch flicker, 0.75 .. 1
export const flick = (t, s = 0) => 0.86 + Math.sin(t * 13.1 + s) * 0.06 + Math.sin(t * 29.7 + s * 2.3) * 0.045 + Math.sin(t * 4.3 + s * 0.7) * 0.04;

export function hexMix(a, b, k) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, "0")).join("");
}

// ------------------------------------------------------------------ defs every layer gets
export function baseDefs(svg) {
  let d = svg.querySelector("defs");
  if (!d) { d = mk("defs"); svg.prepend(d); }
  d.insertAdjacentHTML("beforeend", `
    <radialGradient id="kShadow"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".55" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="kGlow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".7"/><stop offset=".4" stop-color="#ffb04a" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="kBevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    <linearGradient id="kCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".28" stop-color="#fff" stop-opacity=".1"/><stop offset=".42" stop-color="#fff" stop-opacity=".2"/><stop offset=".7" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
    <linearGradient id="kTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="kBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <linearGradient id="kSideL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="kSideR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <linearGradient id="kGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".35" stop-color="#e8b84a"/><stop offset=".7" stop-color="#b07a24"/><stop offset="1" stop-color="#7a4e14"/></linearGradient>
    <radialGradient id="kVig" cx=".5" cy=".46" r=".78"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>`);
  return d;
}
// soft dark ellipse = contact shadow / ambient occlusion
export const shadow = (cx, cy, rx, ry, op = 0.6) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#kShadow)" opacity="${op}"/>`;
// additive light pool (screen blend) - brightens whatever is under it in its colour
export function lightEl(parent, cx, cy, rx, ry, color, op = 0.5) {
  const id = "kL" + color.replace("#", "");
  if (!document.getElementById(id)) {
    const svg = parent.ownerSVGElement || parent;
    svg.querySelector("defs").insertAdjacentHTML("beforeend", `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset=".32" stop-color="${color}" stop-opacity=".42"/><stop offset=".7" stop-color="${color}" stop-opacity=".1"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
  }
  const e = mk("ellipse", { cx: f1(cx), cy: f1(cy), rx: f1(rx), ry: f1(ry), fill: `url(#${id})`, opacity: op }, parent);
  e.style.mixBlendMode = "screen";
  return e;
}
// a light whose colour changes every frame (RGB strips, monitor glow)
export function dynLight(parent, id, cx, cy, rx, ry, op = 0.5) {
  const svg = parent.ownerSVGElement || parent;
  svg.querySelector("defs").insertAdjacentHTML("beforeend", `<radialGradient id="${id}"><stop class="a" offset="0" stop-opacity=".85"/><stop class="b" offset=".4" stop-opacity=".35"/><stop class="c" offset="1" stop-opacity="0"/></radialGradient>`);
  const e = mk("ellipse", { cx: f1(cx), cy: f1(cy), rx: f1(rx), ry: f1(ry), fill: `url(#${id})`, opacity: op }, parent);
  e.style.mixBlendMode = "screen";
  const stops = [...svg.querySelectorAll(`#${id} stop`)];
  e.setColor = (c) => stops.forEach((s) => s.setAttribute("stop-color", c));
  return e;
}
// mood tint over a whole layer (dusk / night / rain), multiply blend
export function tintEl(parent) {
  const e = mk("rect", { x: -80, y: -80, width: W + 160, height: H + 160, fill: "#000", opacity: 0 }, parent);
  e.style.mixBlendMode = "multiply";
  return e;
}

// ------------------------------------------------------------------ fire
export const FLAME = `<g class="fl"><path d="M0 -36 C 13 -19 15 -6 0 0 C -15 -6 -13 -19 0 -36 Z" fill="#ff7a22" opacity=".92"/>
  <path d="M0 -27 C 9 -14 10 -5 0 0 C -10 -5 -9 -14 0 -27 Z" fill="#ffc23f"/><path d="M0 -15 C 5 -8 5 -3 0 0 C -5 -3 -5 -8 0 -15 Z" fill="#fff6d0"/></g>`;
export function wobble(fl, t, s, big = 1) {
  tf(fl, `scale(${f2((0.92 + Math.sin(t * 17 + s) * 0.08) * big)} ${f2((0.9 + Math.sin(t * 23 + s * 1.7) * 0.14 + Math.sin(t * 9 + s) * 0.05) * big)}) skewX(${f1(Math.sin(t * 7 + s) * 7)})`);
}
export function candle(h, wax = "#efe1c2") {
  return `<rect x="-8" y="${-h}" width="16" height="${h}" rx="3" fill="${wax}" stroke="${LINE}" stroke-width="2.5"/>
    <rect x="-8" y="${-h}" width="16" height="${h}" rx="3" fill="url(#kCyl)" opacity=".7"/>
    <path d="M -8 ${-h + 4} q 4 10 8 2 q 3 12 8 -2" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>
    <line x1="0" y1="${-h}" x2="0" y2="${-h - 7}" stroke="${LINE}" stroke-width="2"/>`;
}
export class Embers {           // little sparks rising from a fire
  constructor(parent, x, y, n = 10, col = "#ffb04a") { this.list = []; for (let i = 0; i < n; i++) this.list.push({ el: mk("circle", { r: 1.6 + Math.random() * 1.8, fill: col }, parent), x, y, k: Math.random(), sx: x, sy: y, v: 0.25 + Math.random() * 0.35, ph: Math.random() * 6 }); }
  update(t, dt, boost = 1) {
    for (const e of this.list) {
      e.k += dt * e.v * boost;
      if (e.k > 1) { e.k = 0; e.ph = Math.random() * 6; }
      e.el.setAttribute("cx", f1(e.sx + Math.sin(t * 2 + e.ph) * 14 * e.k + (e.ph - 3) * 6 * e.k));
      e.el.setAttribute("cy", f1(e.sy - e.k * 150 * Math.min(2, boost)));
      e.el.setAttribute("opacity", f2(Math.sin(Math.PI * e.k) * 0.9));
    }
  }
}

// ------------------------------------------------------------------ books
export const BOOK_COLORS = ["#7a2e3a", "#2e4a7a", "#3a6b4a", "#8a6a2a", "#5a3a7a", "#7a4a2a", "#2a5a5a", "#9a3a5a", "#4a4a6a", "#6a2a2a"];
export function openBook(c) {
  const half = `<path d="M0 6 Q -26 -6 -54 2 L -54 -30 Q -26 -38 0 -24 Z" fill="${c}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 0 Q -24 -12 -48 -5 L -48 -30 Q -24 -36 0 -26 Z" fill="#f3e6c8" stroke="${LINE}" stroke-width="2"/>
    <path d="M0 0 Q -24 -12 -48 -5 L -48 -30 Q -24 -36 0 -26 Z" fill="url(#kSideR)" opacity=".5"/>
    <path d="M -10 -20 L -40 -24 M -10 -14 L -40 -18 M -10 -8 L -34 -12" stroke="#b8a888" stroke-width="2"/>`;
  return `<g class="L">${half}</g><g class="R" transform="scale(-1 1)">${half}</g>`;
}
export function flap(el, a) {
  el.querySelector(".L").setAttribute("transform", `rotate(${f1(a)})`);
  el.querySelector(".R").setAttribute("transform", `scale(-1 1) rotate(${f1(a)})`);
}

// ------------------------------------------------------------------ stone walls (each block shaded)
export function stoneWall(r, x0, y0, x1, y1, bw, bh, cols, o = {}) {
  let s = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${o.mortar || "#120a18"}"/>`;
  for (let y = y0, row = 0; y < y1; y += bh, row++) {
    for (let x = x0 - (row % 2) * bw / 2 - r() * 20; x < x1; x += bw) {
      const w = bw - 5 - r() * 8, c = cols[Math.floor(r() * cols.length)];
      s += `<rect x="${f1(x + 3)}" y="${f1(y + 3)}" width="${f1(w)}" height="${bh - 5}" rx="${o.rx ?? 9}" fill="${c}"/>
        <rect x="${f1(x + 3)}" y="${f1(y + 3)}" width="${f1(w)}" height="${bh - 5}" rx="${o.rx ?? 9}" fill="url(#kBevel)"/>`;
      if (o.cracks && r() < 0.07) { const cx = x + 20 + r() * (w - 40); s += `<path d="M ${f1(cx)} ${y + 6} l ${f1(r() * 14 - 7)} ${f1(bh * 0.35)} l ${f1(r() * 14 - 7)} ${f1(bh * 0.3)}" stroke="#0a0610" stroke-width="2.5" fill="none" opacity=".6"/>`; }
      if (o.moss && y > y1 - bh * 3.2 && r() < 0.35) s += `<ellipse cx="${f1(x + r() * w)}" cy="${f1(y + bh - 6)}" rx="${f1(18 + r() * 30)}" ry="${f1(6 + r() * 8)}" fill="#4f7a3a" opacity=".55"/>`;
    }
  }
  return s;
}

// ------------------------------------------------------------------ time of day
export const TIMES = {
  day: { s: ["#4f9ef0", "#94cbff", "#e6f4ff"], far: "#9fb4e0", mid: "#7c93c4", near: "#5b75a8", ray: "#fff3cf", rayA: 0.24, stars: 0, cloud: "#ffffff", cloudSh: "#c4d4ee", cloudA: 0.95, sun: 1, sunY: 0.22, moon: 0, tint: ["#000000", 0], dark: 0, slime: "" },
  dusk: { s: ["#2e2461", "#b8507a", "#ffb067"], far: "#8a5a8e", mid: "#5a3c70", near: "#3a2650", ray: "#ffc89a", rayA: 0.2, stars: 0.35, cloud: "#ffc4a8", cloudSh: "#a0587a", cloudA: 0.88, sun: 1, sunY: 0.82, moon: 0, tint: ["#ff9a6a", 0.28], dark: 0.08, slime: "sepia(.18) saturate(1.1)" },
  night: { s: ["#060a24", "#171c52", "#363577"], far: "#2c2c5c", mid: "#1e1c46", near: "#141032", ray: "#b8c8ff", rayA: 0.13, stars: 1, cloud: "#56568c", cloudSh: "#28284e", cloudA: 0.45, sun: 0, moon: 1, tint: ["#30347a", 0.5], dark: 0.2, slime: "brightness(.86) saturate(.85) hue-rotate(-8deg)" },
};
let skyN = 0;
// a sky inside box {x,y,w,h}: gradient, stars, sun or moon, shaded clouds, shooting stars, optional mountains + castle
export function skyKit(parent, box, r, o = {}) {
  const id = "ksky" + (++skyN), { x, y, w, h } = box;
  (parent.ownerSVGElement || parent).querySelector("defs").insertAdjacentHTML("beforeend",
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></linearGradient>`);
  const root = g(parent);
  g(root, `<rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" fill="url(#${id})"/>`);
  let st = "";
  for (let i = 0, n = Math.round(w * h / 2600); i < n; i++) st += `<circle cx="${f1(x + r() * w)}" cy="${f1(y + r() * h * 0.75)}" r="${f1(0.8 + r() * 2.1)}" fill="#fff"/>`;
  const stars = g(root, st);
  const sun = g(root, `<circle r="${f1(Math.min(w, 600) * 0.28)}" fill="url(#kL${"fff0b0"})"/><circle r="${f1(Math.min(w, 600) * 0.1)}" fill="#fff4c8"/>`);
  lightEl(sun, 0, 0, 1, 1, "#fff0b0", 0).remove();      // makes sure the sun's glow gradient exists
  const moonR = Math.min(w, 600) * 0.09;
  const moon = g(root, `<circle r="${f1(moonR * 2.2)}" fill="#c8d0ff" opacity=".16"/><circle r="${f1(moonR)}" fill="#f2efff"/><circle cx="${f1(-moonR * 0.3)}" cy="${f1(-moonR * 0.25)}" r="${f1(moonR * 0.2)}" fill="#d8d2f0"/><circle cx="${f1(moonR * 0.35)}" cy="${f1(moonR * 0.3)}" r="${f1(moonR * 0.14)}" fill="#d8d2f0"/>`,
    { transform: `translate(${f1(x + w * (o.moonX ?? 0.72))} ${f1(y + h * 0.24)})` });
  const clouds = [];
  for (let i = 0, n = o.clouds ?? Math.max(2, Math.round(w / 140)); i < n; i++) {
    const sc = (o.cloudScale || 1) * (0.6 + r() * 0.7);
    const el = g(root, `<g class="cs"><ellipse cx="0" cy="10" rx="70" ry="18"/><ellipse cx="-36" cy="12" rx="40" ry="14"/></g>
      <g class="c"><ellipse rx="60" ry="20"/><circle cx="-26" cy="-8" r="24"/><circle cx="12" cy="-16" r="30"/><circle cx="40" cy="-4" r="20"/></g>`);
    clouds.push({ el, x: x + r() * w, y: y + h * (0.12 + r() * 0.45), v: (4 + r() * 8) * (o.cloudSpeed || 1), sc });
  }
  const shoot = mk("line", { stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, root);
  let mtns = null;
  if (o.mountains) {
    const by = y + h;
    mtns = [
      mk("path", { d: `M ${x - 10} ${by} L ${x - 10} ${f1(by - h * 0.3)} L ${f1(x + w * 0.18)} ${f1(by - h * 0.46)} L ${f1(x + w * 0.36)} ${f1(by - h * 0.34)} L ${f1(x + w * 0.55)} ${f1(by - h * 0.52)} L ${f1(x + w * 0.78)} ${f1(by - h * 0.36)} L ${x + w + 10} ${f1(by - h * 0.44)} L ${x + w + 10} ${by} Z` }, root),
      mk("path", { d: `M ${x - 10} ${by} L ${x - 10} ${f1(by - h * 0.16)} Q ${f1(x + w * 0.25)} ${f1(by - h * 0.3)} ${f1(x + w * 0.5)} ${f1(by - h * 0.2)} Q ${f1(x + w * 0.75)} ${f1(by - h * 0.1)} ${x + w + 10} ${f1(by - h * 0.22)} L ${x + w + 10} ${by} Z` }, root),
    ];
    if (o.castle) {
      const cx = x + w * 0.62, cy = by - h * 0.2;
      mtns.push(mk("path", { d: `M ${f1(cx - 40)} ${f1(cy + 6)} v -34 h 9 v -10 h 7 v 10 h 7 v -26 l 8 -14 l 8 14 v 26 h 7 v -10 h 7 v 10 h 9 v 34 Z M ${f1(cx + 34)} ${f1(cy + 6)} v -22 h 7 v -8 h 6 v 8 h 6 v -16 l 6 -10 l 6 10 v 38 Z` }, root));
    }
  }
  let shootAt = 6 + r() * 10, shootT = -9, shootY = 0, cur = null;
  return {
    root,
    set(time) {
      const P = TIMES[time]; cur = time;
      root.ownerSVGElement.querySelectorAll(`#${id} stop`).forEach((s, i) => s.setAttribute("stop-color", P.s[i]));
      stars.setAttribute("opacity", P.stars); moon.setAttribute("opacity", P.moon); sun.setAttribute("opacity", P.sun);
      tf(sun, `translate(${f1(x + w * (o.sunX ?? 0.7))} ${f1(y + h * P.sunY)})`);
      for (const c of clouds) { c.el.querySelector(".c").setAttribute("fill", P.cloud); c.el.querySelector(".cs").setAttribute("fill", P.cloudSh); c.el.setAttribute("opacity", P.cloudA); }
      if (mtns) { mtns[0].setAttribute("fill", P.far); mtns[1].setAttribute("fill", P.mid); if (mtns[2]) mtns[2].setAttribute("fill", P.near); }
    },
    update(t, dt, extraCloud = 0) {
      for (const c of clouds) {
        c.x += c.v * dt * (1 + extraCloud * 3);
        if (c.x > x + w + 120) c.x = x - 120;
        tf(c.el, `translate(${f1(c.x)} ${f1(c.y)}) scale(${f2(c.sc)})`);
      }
      if (cur === "night" && t > shootAt) { shootT = t; shootAt = t + 10 + Math.random() * 16; shootY = y + h * (0.08 + Math.random() * 0.3); }
      const k = (t - shootT) / 0.7;
      if (k >= 0 && k <= 1) {
        const sx = lerp(x + w * 0.95, x + w * 0.1, k), sy = shootY + k * h * 0.15;
        shoot.setAttribute("x1", f1(sx)); shoot.setAttribute("y1", f1(sy)); shoot.setAttribute("x2", f1(sx + 60)); shoot.setAttribute("y2", f1(sy - 16));
        shoot.setAttribute("opacity", f2(Math.sin(k * Math.PI)));
      } else shoot.setAttribute("opacity", 0);
      if (cur === "night") { const kids = stars.children; for (let i = Math.floor(t * 7) % 9; i < kids.length; i += 9) kids[i].setAttribute("opacity", f2(0.35 + Math.random() * 0.65)); }
    },
  };
}

// ------------------------------------------------------------------ the seat behind the slime (centre x 960, seat at the desk)
export function chair(kind) {
  const AO = shadow(960, 640, 330, 290, 0.7);         // the slime's soft shadow on the chair back
  if (kind === "velvet" || kind === "rough" || kind === "rustic") {
    const wood = { velvet: "#5a3721", rough: "#4a3020", rustic: "#9a6a3e" }[kind];
    const dark = { velvet: "#3a2213", rough: "#2e1c12", rustic: "#6a4524" }[kind];
    const post = (x) => `<rect x="${x - 17}" y="300" width="34" height="560" rx="6" fill="${wood}" stroke="${LINE}" stroke-width="4"/><rect x="${x - 17}" y="300" width="34" height="560" rx="6" fill="url(#kCyl)"/>
      <circle cx="${x}" cy="290" r="22" fill="${wood}" stroke="${LINE}" stroke-width="4"/><circle cx="${x}" cy="290" r="22" fill="url(#kCyl)"/>
      <circle cx="${x}" cy="262" r="12" fill="${wood}" stroke="${LINE}" stroke-width="3.5"/><circle cx="${x - 5}" cy="284" r="6" fill="#fff" opacity=".18"/>`;
    let back = "";
    if (kind === "velvet") {
      back = `<path d="M 760 860 L 760 360 Q 760 302 820 292 Q 960 244 1100 292 Q 1160 302 1160 360 L 1160 860 Z" fill="${wood}" stroke="${LINE}" stroke-width="5"/>
        <path d="M 786 860 L 786 370 Q 792 326 840 318 Q 960 282 1080 318 Q 1128 326 1134 370 L 1134 860 Z" fill="#6a2448" stroke="${LINE}" stroke-width="3"/>
        <path d="M 786 860 L 786 370 Q 792 326 840 318 Q 960 282 1080 318 Q 1128 326 1134 370 L 1134 860 Z" fill="url(#kCyl)" opacity=".9"/>
        <path d="M 786 370 Q 792 326 840 318 Q 960 282 1080 318 Q 1128 326 1134 370 L 1134 420 L 786 420 Z" fill="#fff" opacity=".06"/>`;
      for (let yy = 360; yy < 840; yy += 70) for (let xx = 830 + ((yy / 70) % 2) * 45; xx < 1100; xx += 90)
        back += `<path d="M ${xx} ${yy} l 45 35 M ${xx} ${yy} l -45 35" stroke="#3a0f26" stroke-width="2" opacity=".5"/><circle cx="${xx}" cy="${yy}" r="5" fill="#d4a640" stroke="${LINE}" stroke-width="1.5"/>`;
      back += `<path d="M 900 262 Q 930 226 960 240 Q 990 226 1020 262 Q 990 252 960 268 Q 930 252 900 262 Z" fill="#c9a24a" stroke="${LINE}" stroke-width="3"/><circle cx="960" cy="236" r="10" fill="#c9a24a" stroke="${LINE}" stroke-width="3"/>`;
    } else if (kind === "rough") {
      back = "";
      for (const [yy, hh] of [[330, 70], [430, 60], [520, 60], [610, 60]]) back += `<rect x="770" y="${yy}" width="380" height="${hh}" rx="6" fill="${wood}" stroke="${LINE}" stroke-width="4" transform="rotate(${f1((yy % 3) - 1)} 960 ${yy})"/><rect x="770" y="${yy}" width="380" height="${hh}" rx="6" fill="url(#kBevel)"/>
        <circle cx="790" cy="${yy + hh / 2}" r="4" fill="#8a8a9a" stroke="${LINE}" stroke-width="1.5"/><circle cx="1130" cy="${yy + hh / 2}" r="4" fill="#8a8a9a" stroke="${LINE}" stroke-width="1.5"/>`;
      back += `<path d="M 900 440 l 10 20 l -6 14 l 12 18" stroke="${LINE}" stroke-width="3" fill="none"/>`;
    } else {
      back = `<path d="M 772 320 Q 960 270 1148 320 L 1148 362 Q 960 312 772 362 Z" fill="${wood}" stroke="${LINE}" stroke-width="4"/><path d="M 772 320 Q 960 270 1148 320 L 1148 340 Q 960 292 772 340 Z" fill="#fff" opacity=".15"/>`;
      for (let xx = 812; xx < 1130; xx += 52) back += `<rect x="${xx - 9}" y="${f1(340 - Math.cos((xx - 960) / 300) * 30)}" width="18" height="520" rx="8" fill="${wood}" stroke="${LINE}" stroke-width="3.5"/><rect x="${xx - 9}" y="340" width="18" height="520" rx="8" fill="url(#kCyl)"/>`;
      back += `<rect x="772" y="560" width="376" height="26" rx="8" fill="${dark}" stroke="${LINE}" stroke-width="3.5"/>`;
    }
    return back + post(760) + post(1160) + AO;
  }
  if (kind === "throne") {
    return `<path d="M 680 860 L 680 300 Q 690 220 760 210 L 800 210 Q 830 150 880 160 Q 920 90 960 70 Q 1000 90 1040 160 Q 1090 150 1120 210 L 1160 210 Q 1230 220 1240 300 L 1240 860 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="5"/>
      <path d="M 680 860 L 680 300 Q 690 220 760 210 L 800 210 Q 830 150 880 160 Q 920 90 960 70 Q 1000 90 1040 160 Q 1090 150 1120 210 L 1160 210 Q 1230 220 1240 300 L 1240 860 Z" fill="url(#kCyl)" opacity=".7"/>
      <path d="M 730 860 L 730 320 Q 740 262 800 256 Q 880 210 960 180 Q 1040 210 1120 256 Q 1180 262 1190 320 L 1190 860 Z" fill="#8a1a2a" stroke="${LINE}" stroke-width="4"/>
      <path d="M 730 860 L 730 320 Q 740 262 800 256 Q 880 210 960 180 Q 1040 210 1120 256 Q 1180 262 1190 320 L 1190 860 Z" fill="url(#kCyl)" opacity=".85"/>
      <path d="M 960 200 L 960 860" stroke="#5a0a18" stroke-width="3" opacity=".5"/>
      <path d="M 920 120 L 935 90 L 950 115 L 960 82 L 970 115 L 985 90 L 1000 120 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/>
      <circle cx="960" cy="138" r="16" fill="#5fd6ff" stroke="${LINE}" stroke-width="3.5"/><circle cx="954" cy="132" r="5" fill="#fff" opacity=".8"/>
      <circle cx="790" cy="232" r="10" fill="#e8414f" stroke="${LINE}" stroke-width="2.5"/><circle cx="1130" cy="232" r="10" fill="#e8414f" stroke="${LINE}" stroke-width="2.5"/>
      <rect x="640" y="560" width="100" height="40" rx="14" fill="url(#kGold)" stroke="${LINE}" stroke-width="4"/><rect x="1180" y="560" width="100" height="40" rx="14" fill="url(#kGold)" stroke="${LINE}" stroke-width="4"/>
      <rect x="652" y="598" width="28" height="262" fill="url(#kGold)" stroke="${LINE}" stroke-width="3.5"/><rect x="1240" y="598" width="28" height="262" fill="url(#kGold)" stroke="${LINE}" stroke-width="3.5"/>` + AO;
  }
  if (kind === "gaming") {
    return `<path d="M 770 860 L 760 380 Q 760 280 820 262 Q 960 222 1100 262 Q 1160 280 1160 380 L 1150 860 Z" fill="#1d1628" stroke="${LINE}" stroke-width="5"/>
      <path d="M 770 860 L 760 380 Q 760 280 820 262 Q 960 222 1100 262 Q 1160 280 1160 380 L 1150 860 Z" fill="url(#kCyl)" opacity=".8"/>
      <path d="M 850 860 L 846 330 Q 960 300 1074 330 L 1070 860 Z" fill="#6a3fb0" stroke="${LINE}" stroke-width="3"/>
      <path d="M 850 860 L 846 330 Q 960 300 1074 330 L 1070 860 Z" fill="url(#kCyl)" opacity=".7"/>
      <path d="M 880 860 L 878 345 M 1040 860 L 1042 345" stroke="#c9a7ff" stroke-width="2" stroke-dasharray="7 6" opacity=".6"/>
      <ellipse cx="960" cy="300" rx="96" ry="34" fill="#2a2038" stroke="${LINE}" stroke-width="3.5"/><ellipse cx="960" cy="300" rx="96" ry="34" fill="url(#kCyl)" opacity=".6"/>
      <path d="M 960 284 C 974 296 978 304 960 316 C 942 304 946 296 960 284 Z" fill="#c9a7ff"/>` + AO;
  }
  return AO;
}

// ------------------------------------------------------------------ shared desk / table front
export function deskTop(top, edge, front, o = {}) {
  let d = `<rect x="-80" y="${DESK}" width="2080" height="44" fill="${top}"/><rect x="-80" y="${DESK}" width="2080" height="44" fill="url(#kBot)" opacity=".5"/>
    <rect x="-80" y="${DESK}" width="2080" height="4" fill="${edge}" opacity=".7"/>
    <rect x="-80" y="${DESK + 42}" width="2080" height="260" fill="${front}"/><rect x="-80" y="${DESK + 42}" width="2080" height="200" fill="url(#kBot)"/>
    <rect x="-80" y="${DESK + 40}" width="2080" height="8" fill="${LINE}" opacity=".7"/>`;
  if (o.grain) for (let i = 0; i < 9; i++) d += `<path d="M ${-40 + i * 230} ${DESK + 12 + (i % 3) * 9} q 60 -4 120 0 t 110 2" stroke="#000" stroke-width="2" fill="none" opacity=".18"/>`;
  return d;
}

// ------------------------------------------------------------------ painted art: which files exist for a room
export async function loadArt(art, names) {
  await Promise.all(names.map(async (n) => {
    try { const r = await fetch(art.dir + n + ".png", { method: "HEAD" }); art.has[n.replace("back_", "")] = art.has[n] = r.ok; } catch { art.has[n] = false; }
  }));
  return art;
}
// a painted seat (green-screened, 1920x1080) placed so its top sits at `top` and it is `width` wide, centred on the slime
export function seatImage(chairG, href, bbox, top = 250, width = 630) {
  [...chairG.children].forEach((c, i, all) => { if (i < all.length - 1) c.style.display = "none"; });   // keep only the soft shadow
  const [x0, y0, x1] = bbox, s = width / (x1 - x0), cx = (x0 + x1) / 2;
  chairG.prepend(mk("image", { href, x: 0, y: 0, width: 1920, height: 1080, transform: `translate(960 ${top}) scale(${f2(s)}) translate(${-cx} ${-y0})` }));
}

// ------------------------------------------------------------------ things that float around the whole room (candles, books, butterflies)
// o: { dir, sprites:[{f,w,h,wick}], n, area:[x0,y0,x1,y1], size:[far,near] (candles: height, others: width, px),
//      kind: "candle"|"book"|"butterfly", back: <g> behind the slime, fx: <g> in front of it, frontShare, avoid:[x0,y0,x1,y1] }
export class Drifters {
  constructor(o) {
    this.o = o; this.items = []; this.lit = true;
    const R = () => Math.random();
    for (let i = 0; i < o.n; i++) {
      const sp = o.sprites[i % o.sprites.length];
      const z = (i + R()) / o.n;                               // spread evenly through the depth
      const front = !!o.fx && z > 1 - (o.frontShare ?? 0.2);
      const size = lerp(o.size[0], o.size[1], z);
      const k = o.kind === "candle" ? size / sp.h : size / sp.w;
      const w = sp.w * k, h = sp.h * k;
      const el = g(front ? o.fx : o.back);
      const img = mk("image", { href: o.dir + sp.f, x: f1(-w / 2), y: f1(-h / 2), width: f1(w), height: f1(h) }, el);
      img.setAttribute("opacity", 1);
      const it = { el, img, z, front, w, h, open: /open|fly_[456]/.test(sp.f), p: Array.from({ length: 7 }, () => R() * 6.28),
                   bx: lerp(o.area[0], o.area[2], R()), by: lerp(o.area[1], o.area[3], R()),
                   vx: (R() - 0.5) * (o.kind === "butterfly" ? 60 : o.kind === "book" ? 18 : 6), r0: (R() - 0.5) * 30, sp: 0.6 + R() * 0.8 };
      if (o.kind === "candle") {
        const wx = ((sp.wick ?? 0.5) - 0.5) * w;
        it.glow = lightEl(el, wx, -h / 2 - size * 0.12, size * 0.9, size * 0.8, "#ffb860", 0.55);
        const holder = g(el, FLAME, { transform: `translate(${f1(wx)} ${f1(-h / 2 + 2)}) scale(${f2(size / 160)})` });
        it.holder = holder; it.fl = holder.firstChild;
      }
      this.items.push(it);
    }
    // nearer things are drawn on top
    for (const it of [...this.items].sort((a, b) => a.z - b.z)) it.el.parentNode.appendChild(it.el);
  }
  update(t, dt, wind = 0) {
    const { area, avoid, kind } = this.o, m = 140;
    for (const it of this.items) {
      const P = it.p;
      it.bx += (it.vx + wind * (kind === "butterfly" ? 260 : 80)) * dt;
      if (it.bx > area[2] + m) it.bx = area[0] - m; else if (it.bx < area[0] - m) it.bx = area[2] + m;
      let x, y, rot, sx = 1, sy = 1;
      if (kind === "candle") {
        x = it.bx + Math.sin(t * 0.3 * it.sp + P[0]) * 18;
        y = it.by + Math.sin(t * 0.7 * it.sp + P[1]) * (8 + 14 * it.z);
        rot = Math.sin(t * 0.5 + P[2]) * 3;
      } else if (kind === "book") {
        x = it.bx + Math.sin(t * 0.22 * it.sp + P[0]) * 60 + Math.sin(t * 0.6 + P[1]) * 14;
        y = it.by + Math.sin(t * 0.37 * it.sp + P[2]) * 34 + Math.sin(t * 1.1 + P[3]) * 6;
        rot = it.r0 + Math.sin(t * 0.33 + P[4]) * 11;
        if (it.open) sy = 1 + Math.sin(t * 2.6 + P[5]) * 0.05;
      } else {
        const ph = t * it.sp;
        x = it.bx + Math.sin(ph * 0.5 + P[0]) * 170 + Math.sin(ph * 1.3 + P[1]) * 40;
        y = it.by + Math.sin(ph * 0.7 + P[2]) * 90 + Math.sin(ph * 2.3 + P[3]) * 18;
        const dx = Math.cos(ph * 0.5 + P[0]) * 85 + it.vx;
        rot = clamp(dx * 0.12, -25, 25);
        sx = 0.22 + 0.78 * Math.abs(Math.sin(t * 13 * (0.8 + it.sp * 0.3) + P[4]));
      }
      if (it.front && avoid && x > avoid[0] && x < avoid[2] && y > avoid[1] && y < avoid[3])
        x = x < (avoid[0] + avoid[2]) / 2 ? avoid[0] : avoid[2];     // never float across the slime's face
      tf(it.el, `translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${f2(sx)} ${f2(sy)})`);
      if (it.holder) {
        it.holder.setAttribute("opacity", this.lit ? 1 : 0);
        it.glow.setAttribute("opacity", this.lit ? f2(0.55 * flick(t, P[6])) : 0);
        if (this.lit) wobble(it.fl, t, P[6] * 3);
      }
    }
  }
  setVisible(on) { for (const it of this.items) it.el.style.display = on ? "" : "none"; }
}

// a painted chair/throne (cut-out, 1920x1080 image) placed so that its seat line `seatImgY` lands on screen y `seatY`
export function seatArt(parent, href, seatImgY, seatY, scale = 1) {
  return mk("image", { href, x: 0, y: 0, width: 1920, height: 1080, transform: `translate(960 ${seatY}) scale(${f2(scale)}) translate(-960 ${-seatImgY})` }, parent);
}
