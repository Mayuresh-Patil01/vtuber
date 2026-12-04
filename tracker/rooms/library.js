// 📚 Castle Library - the slime reads a book at a desk, sitting in a velvet chair in front of a tall window.
import { DESK, LINE, f1, f2, clamp, lerp, ease, rng, mk, g, tf, flick, lightEl, shadow, candle, FLAME, wobble, openBook, flap, BOOK_COLORS,
         stoneWall, skyKit, TIMES, chair, deskTop, loadArt, Drifters, seatArt } from "../scene_kit.js";

export const meta = { id: "library", emoji: "📚", name: "Castle Library", reading: true, gaming: false, seat: { y: 800 },
  cmds: [["book", "📖", "Spellbook"], ["page", "📄", "Turn page"], ["candles", "🕯️", "Candles"], ["owl", "🦉", "Owl"], ["chaos", "📚", "Book chaos"]] };

const U = 2.304, OY = 800 - 8 * 2.304;                    // screen px per slime unit, slime origin y (for tentacle targets)
const toU = (x, y) => [(x - 960) / U, (y - OY) / U];

// a sheet of paper turning over the spine: a soft curved surface, shaded strip by strip, with writing on it
function pageLeaf(parent) {
  const N = 12, el = g(parent, "", { opacity: 0 }), cast = mk("path", { fill: "#2a1608", opacity: 0.28 }, el);
  const strips = Array.from({ length: N }, () => mk("path", { "stroke-width": 1, "stroke-linejoin": "round" }, el));
  const lines = Array.from({ length: 7 }, (_, i) => mk("path", { fill: "none", stroke: "#8a7458", "stroke-width": i ? 1.8 : 3, "stroke-linecap": "round", opacity: 0.55 }, el));
  const rim = mk("path", { fill: "none", stroke: LINE, "stroke-width": 2.4, "stroke-linejoin": "round" }, el);
  const draw = (BK, e) => {
    // walk along the paper from the spine; it bends while it is pulled over, and is flat at both ends
    const bend = Math.sin(Math.PI * e), prof = [[0, 0]], ang = [];
    let X = 0, Z = 0;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, a = clamp(Math.PI * (1 - e) + bend * (u - 0.45) * 0.95, 0, Math.PI);   // PI = lying left, 0 = lying right
      X += Math.cos(a) / N; Z += Math.sin(a) / N; prof.push([X, Z]); ang.push(a);
    }
    const at = (i, v) => { const [x, z] = prof[i]; return [960 + x * lerp(BK.w, BK.wb, v) * (1 + z * 0.06), lerp(BK.top, BK.bot, v) - z * lerp(118, 138, v) - Math.sin(Math.PI * i / N) * 6 * (1 - bend)]; };
    const pt = (p) => f1(p[0]) + " " + f1(p[1]), row = (v) => prof.map((_, i) => pt(at(i, v)));
    ang.forEach((a, i) => {
      const l = clamp(0.88 + Math.sin(a) * 0.05 + Math.cos(a) * 0.07 - (i < 2 ? (2 - i) * 0.07 : 0), 0.5, 1), c = `rgb(${Math.round(250 * l)},${Math.round(234 * l)},${Math.round(202 * l)})`;
      strips[i].setAttribute("d", `M ${pt(at(i, 0))} L ${pt(at(i + 1, 0))} L ${pt(at(i + 1, 1))} L ${pt(at(i, 1))} Z`);
      strips[i].setAttribute("fill", c); strips[i].setAttribute("stroke", c);
    });
    lines.forEach((ln, j) => { const v = 0.14 + j * 0.12, n = j % 3 === 2 ? N - 4 : N - 2; ln.setAttribute("d", "M " + prof.slice(2, n + 1).map((_, i) => pt(at(i + 2, v))).join(" L ")); });
    rim.setAttribute("d", `M ${row(0).join(" L ")} L ${row(1).reverse().join(" L ")} Z`);
    const sx = (v) => 960 + X * lerp(BK.w, BK.wb, v);
    cast.setAttribute("d", `M 960 ${BK.top} L ${f1(sx(0) + Z * 26)} ${BK.top} L ${f1(sx(1) + Z * 34)} ${BK.bot} L 960 ${BK.bot} Z`);
    cast.setAttribute("opacity", f2(0.3 * bend));
    return at(N, 0.35);
  };
  return { el, draw };
}

export function build(back, front, api, fx) {
  const r = rng(7);
  const WIN = "M 780 650 L 780 300 Q 780 140 960 100 Q 1140 140 1140 300 L 1140 650 Z";
  back.querySelector("defs").insertAdjacentHTML("beforeend", `
    <linearGradient id="lbRay" x1="0" y1="0" x2="0" y2="1"><stop class="rc" offset="0" stop-opacity=".9"/><stop class="rc" offset="1" stop-opacity="0"/></linearGradient>
    <linearGradient id="lbWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3c2415"/><stop offset=".5" stop-color="#5a3721"/><stop offset="1" stop-color="#3c2415"/></linearGradient>
    <clipPath id="lbWinClip"><path d="${WIN}"/></clipPath>`);
  const far = g(back), mid = g(back), near = g(back);

  // ---------------------------------------------------------------- far: stone wall + window
  g(far, stoneWall(r, -60, -60, 1990, DESK + 80, 140, 62, ["#3a2a48", "#352642", "#3f2e4e", "#30223c"], { cracks: true }));
  const sky = skyKit(g(far, "", { "clip-path": "url(#lbWinClip)" }), { x: 780, y: 100, w: 360, h: 550 }, r, { mountains: true, castle: true, clouds: 4 });
  g(far, `<path d="${WIN}" fill="none" stroke="#1a0e08" stroke-width="44"/><path d="${WIN}" fill="none" stroke="#6e4a2e" stroke-width="22"/>
    <path d="${WIN}" fill="none" stroke="#8a6040" stroke-width="6" transform="translate(-3 -3)" opacity=".6"/>
    <line x1="960" y1="104" x2="960" y2="650" stroke="#4a3020" stroke-width="12"/><line x1="780" y1="400" x2="1140" y2="400" stroke="#4a3020" stroke-width="12"/>
    <circle cx="960" cy="240" r="48" fill="none" stroke="#4a3020" stroke-width="10"/>
    <rect x="744" y="642" width="432" height="30" rx="6" fill="#5a3a26" stroke="#1a0e08" stroke-width="4"/><rect x="744" y="642" width="432" height="10" rx="4" fill="#fff" opacity=".12"/>
    <path d="M 760 672 h 400 l -18 18 h -364 Z" fill="#000" opacity=".35"/>`);
  const winGlow = lightEl(far, 960, 380, 560, 460, "#9fc4ff", 0.3);
  const rays = [[800, 1120, 1430, 880, 1], [830, 920, 1150, 980, 0.7], [1010, 1110, 1400, 1270, 0.6]].map(([a, b, c, d]) =>
    mk("path", { d: `M ${a} 180 L ${b} 180 L ${c} ${DESK} L ${d} ${DESK} Z`, fill: "url(#lbRay)" }, far));
  g(far, `<rect x="-60" y="-60" width="2040" height="300" fill="url(#kTop)"/>`);   // dark ceiling

  // ---------------------------------------------------------------- mid: shelves, ladder, owl, floating books + candles
  function shelf(x0, x1, towardWin) {
    const w = x1 - x0;
    let s = shadow((x0 + x1) / 2, DESK, w * 0.6, 40, 0.8) + `<rect x="${x0}" y="140" width="${w}" height="${DESK}" fill="url(#lbWood)" stroke="${LINE}" stroke-width="5"/>
      <rect x="${x0 + 22}" y="162" width="${w - 44}" height="${DESK}" fill="#1a0f09"/>`;
    for (const py of [300, 470, 640, 810]) {
      let x = x0 + 30;
      while (x < x1 - 46) {
        if (r() < 0.07) {
          const c = ["#5fd6c0", "#ff7aa8", "#9a7cff", "#ffd36b"][Math.floor(r() * 4)];
          s += r() < 0.5
            ? `<g transform="translate(${f1(x + 22)} ${py})">${shadow(0, -2, 26, 6, 0.6)}<rect x="-6" y="-58" width="12" height="16" fill="#cfe3ea" stroke="${LINE}" stroke-width="2.5"/><rect x="-8" y="-64" width="16" height="8" rx="2" fill="#8a5a3a" stroke="${LINE}" stroke-width="2.5"/>
               <circle cy="-24" r="22" fill="${c}" fill-opacity=".85" stroke="${LINE}" stroke-width="3"/><circle cy="-24" r="22" fill="url(#kCyl)" opacity=".6"/><circle cx="-8" cy="-32" r="5" fill="#fff" opacity=".7"/></g>`
            : `<g transform="translate(${f1(x + 22)} ${py})">${shadow(0, -2, 22, 6, 0.6)}<path d="M 0 -62 L 16 -30 L 8 0 L -8 0 L -16 -30 Z" fill="${c}" fill-opacity=".85" stroke="${LINE}" stroke-width="3"/><path d="M 0 -62 L 16 -30 L 8 0 L 0 0 Z" fill="#000" opacity=".2"/><path d="M 0 -62 L 4 -30 L 0 0" stroke="#fff" stroke-width="2" opacity=".5" fill="none"/></g>`;
          x += 50; continue;
        }
        const bw = 17 + r() * 17, bh = 92 + r() * 46, c = BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)];
        const lean = r() < 0.07 ? -9 : 0;
        s += `<g transform="rotate(${lean} ${f1(x)} ${py})"><rect x="${f1(x)}" y="${f1(py - bh)}" width="${f1(bw)}" height="${f1(bh)}" rx="2.5" fill="${c}" stroke="${LINE}" stroke-width="2.5"/>
          <rect x="${f1(x)}" y="${f1(py - bh)}" width="${f1(bw)}" height="${f1(bh)}" rx="2.5" fill="url(#kCyl)" opacity=".75"/>
          <line x1="${f1(x + 3)}" y1="${f1(py - bh + 13)}" x2="${f1(x + bw - 3)}" y2="${f1(py - bh + 13)}" stroke="#e8c76a" stroke-width="2.4" opacity=".75"/>
          <line x1="${f1(x + 3)}" y1="${f1(py - 14)}" x2="${f1(x + bw - 3)}" y2="${f1(py - 14)}" stroke="#e8c76a" stroke-width="2.4" opacity=".75"/>
          ${r() < 0.35 ? `<rect x="${f1(x + 4)}" y="${f1(py - bh / 2 - 9)}" width="${f1(bw - 8)}" height="18" rx="2" fill="#e8dcc0" opacity=".7"/>` : ""}</g>`;
        x += bw + (lean ? 12 : 1.5);
      }
      // shading inside each compartment: shadow under the plank above + darker far side
      s += `<rect x="${x0 + 22}" y="${py - 152}" width="${w - 44}" height="70" fill="url(#kTop)"/>
        <rect x="${towardWin ? x0 + 22 : x1 - 140}" y="${py - 152}" width="118" height="152" fill="url(#${towardWin ? "kSideL" : "kSideR"})"/>
        <rect x="${x0 + 12}" y="${py}" width="${w - 24}" height="18" fill="#6a4228" stroke="${LINE}" stroke-width="3.5"/>
        <path d="M ${x0 + 16} ${py + 3} h ${w - 32}" stroke="#a8743f" stroke-width="3" opacity=".6"/>`;
    }
    s += `<rect x="${x0}" y="140" width="24" height="${DESK}" fill="#4a2c18" stroke="${LINE}" stroke-width="4"/><rect x="${x1 - 24}" y="140" width="24" height="${DESK}" fill="#4a2c18" stroke="${LINE}" stroke-width="4"/>
      <rect x="${x0 - 16}" y="118" width="${w + 32}" height="32" rx="7" fill="#6a4228" stroke="${LINE}" stroke-width="5"/><path d="M ${x0 - 8} 122 h ${w + 16}" stroke="#a8743f" stroke-width="4" opacity=".6"/>
      <rect x="${x0 - 16}" y="148" width="${w + 32}" height="18" fill="#000" opacity=".35"/>`;
    return s;
  }
  const shelvesG = g(mid, shelf(30, 500, true) + shelf(1420, 1890, false));
  let ladder = shadow(1530, DESK, 110, 14, 0.7);
  const rail = (x1, x2) => `<line x1="${x1}" y1="${DESK}" x2="${x2}" y2="150" stroke="${LINE}" stroke-width="20" stroke-linecap="round"/><line x1="${x1}" y1="${DESK}" x2="${x2}" y2="150" stroke="#8a5a34" stroke-width="12" stroke-linecap="round"/><line x1="${x1 - 3}" y1="${DESK}" x2="${x2 - 3}" y2="150" stroke="#c08a50" stroke-width="3" opacity=".6"/>`;
  ladder += rail(1480, 1555) + rail(1580, 1640);
  for (let k = 0.08; k < 1; k += 0.11) ladder += `<line x1="${f1(lerp(1480, 1555, k))}" y1="${f1(lerp(DESK, 150, k))}" x2="${f1(lerp(1580, 1640, k))}" y2="${f1(lerp(DESK, 150, k))}" stroke="${LINE}" stroke-width="13" stroke-linecap="round"/>
    <line x1="${f1(lerp(1480, 1555, k))}" y1="${f1(lerp(DESK, 150, k))}" x2="${f1(lerp(1580, 1640, k))}" y2="${f1(lerp(DESK, 150, k))}" stroke="#a8743f" stroke-width="6" stroke-linecap="round"/>`;
  const ladderG = g(mid, ladder);

  const owl = g(mid, "", { transform: "translate(300 122)" });
  owl.innerHTML = shadow(0, 2, 50, 8, 0.6) + `<path d="M -10 0 v 8 M 10 0 v 8" stroke="#e8a33a" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="-30" cy="-34" rx="14" ry="30" fill="#5e4430" stroke="${LINE}" stroke-width="3.5"/><ellipse cx="30" cy="-34" rx="14" ry="30" fill="#5e4430" stroke="${LINE}" stroke-width="3.5"/>
    <ellipse cy="-40" rx="34" ry="42" fill="#8a6a4a" stroke="${LINE}" stroke-width="4"/><ellipse cy="-40" rx="34" ry="42" fill="url(#kCyl)" opacity=".6"/>
    <ellipse cy="-26" rx="21" ry="24" fill="#d8c0a0"/><path d="M -8 -30 l 4 4 l 4 -4 M 2 -20 l 4 4 l 4 -4 M -12 -16 l 4 4 l 4 -4" stroke="#a58660" stroke-width="2" fill="none"/>`;
  const head = g(owl, `<path d="M -30 -74 L -24 -96 L -12 -78 Z M 30 -74 L 24 -96 L 12 -78 Z" fill="#8a6a4a" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="-14" cy="-60" r="14" fill="#ffe08a" stroke="${LINE}" stroke-width="3"/><circle cx="14" cy="-60" r="14" fill="#ffe08a" stroke="${LINE}" stroke-width="3"/>
    <circle class="p" cx="-14" cy="-60" r="6.5" fill="${LINE}"/><circle class="p" cx="14" cy="-60" r="6.5" fill="${LINE}"/>
    <circle cx="-17" cy="-63" r="2.4" fill="#fff"/><circle cx="11" cy="-63" r="2.4" fill="#fff"/>
    <path d="M -6 -50 L 0 -40 L 6 -50 Z" fill="#e8a33a" stroke="${LINE}" stroke-width="2"/>`);
  const lids = g(head, `<rect x="-29" y="-75" width="30" height="30" rx="14" fill="#8a6a4a" stroke="${LINE}" stroke-width="3"/><rect x="-1" y="-75" width="30" height="30" rx="14" fill="#8a6a4a" stroke="${LINE}" stroke-width="3"/>`, { opacity: 0 });

  const floaters = [[610, 560, "#2e4a7a", 0], [1330, 500, "#7a2e3a", 2], [1270, 300, "#3a6b4a", 4]].map(([x, y, c, ph]) => ({ x, y, ph, el: g(mid, openBook(c)) }));
  const candles = [];
  for (let i = 0; i < 9; i++) {
    const x = 560 + i * 100 + (r() - 0.5) * 40, y = 120 + r() * 170, h = 38 + r() * 34;
    const el = g(mid, candle(h)), holder = g(el, FLAME, { transform: `translate(0 ${f1(-h - 6)})` });
    candles.push({ x, y, el, holder, fl: holder.firstChild, ph: r() * 6 });
  }
  const candleLight = lightEl(mid, 960, 210, 760, 300, "#ffb860", 0.42);
  const hoot = g(mid, `<rect x="0" y="-30" width="150" height="46" rx="16" fill="#fff7e8" stroke="${LINE}" stroke-width="3.5"/><path d="M 14 14 L 0 32 L 30 14" fill="#fff7e8" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>
    <text x="75" y="2" text-anchor="middle" font-family="Nunito, Segoe UI, sans-serif" font-weight="800" font-size="24" fill="#3a2414">Hoo! Hoo!</text>`, { opacity: 0, transform: "translate(350 70)" });

  // ---------------------------------------------------------------- near: the slime's velvet chair
  const chairG = g(near, chair("velvet"));
  const dark = mk("path", { d: `M -60 -60 H 1980 V 1140 H -60 Z ${WIN}`, "fill-rule": "evenodd", fill: "#07030e", opacity: 0 }, back);
  const motes = [];
  for (let i = 0; i < 40; i++) motes.push({ el: mk("circle", { r: f1(1.2 + r() * 2.4), fill: "#fff" }, back), y: 200 + r() * 640, v: 4 + r() * 10, ph: r() * 6 });
  const backFx = g(back);

  // ---------------------------------------------------------------- front: desk, reading book, spellbook, candelabra
  front.querySelector("defs").insertAdjacentHTML("beforeend", `<radialGradient id="lbMagic"><stop offset="0" stop-color="#d9b8ff" stop-opacity=".9"/><stop offset="1" stop-color="#9a6cf0" stop-opacity="0"/></radialGradient>`);
  const desk = g(front);
  let d = deskTop("#7a4e2c", "#c08a5a", "#3e2414", { grain: true });
  for (let i = 0; i < 7; i++) d += `<rect x="${-30 + i * 300}" y="${DESK + 70}" width="260" height="150" rx="16" fill="none" stroke="#6a4228" stroke-width="5" opacity=".8"/><rect x="${-18 + i * 300}" y="${DESK + 82}" width="236" height="126" rx="12" fill="none" stroke="${LINE}" stroke-width="3" opacity=".6"/>`;
  d += shadow(960, DESK + 8, 300, 16, 0.75);                                     // the slime's shadow on the desk
  d += shadow(235, DESK + 4, 170, 12, 0.8) + `<g stroke="${LINE}" stroke-width="3.5"><rect x="100" y="${DESK - 38}" width="270" height="38" rx="5" fill="#6a2a2a"/>
    <rect x="124" y="${DESK - 72}" width="226" height="34" rx="5" fill="#2e4a7a"/><rect x="112" y="${DESK - 102}" width="246" height="30" rx="5" fill="#3a6b4a"/></g>
    <rect x="100" y="${DESK - 102}" width="270" height="102" fill="url(#kBot)" opacity=".5"/>
    <rect x="102" y="${DESK - 30}" width="12" height="22" fill="#efe1c2"/>
    <path d="M 124 ${DESK - 22} h 230 M 136 ${DESK - 56} h 200 M 128 ${DESK - 88} h 216" stroke="#e8c76a" stroke-width="3" opacity=".7"/>
    <g transform="translate(250 ${DESK - 102})"><circle cy="-34" r="34" fill="#9a7cff" fill-opacity=".4" stroke="${LINE}" stroke-width="3.5"/><circle cy="-34" r="34" fill="url(#kCyl)" opacity=".5"/><circle cx="-10" cy="-46" r="9" fill="#fff" opacity=".6"/>
      <path d="M -26 0 h 52 l -8 -10 h -36 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/></g>
    ${shadow(450, DESK + 2, 46, 8, 0.8)}<g transform="translate(450 ${DESK})"><path d="M -26 0 Q -30 -36 -12 -40 h 24 Q 30 -36 26 0 Z" fill="#1d1a2e" stroke="${LINE}" stroke-width="3.5"/><path d="M -20 -4 Q -24 -30 -10 -34" stroke="#fff" stroke-width="3" opacity=".25" fill="none"/><rect x="-12" y="-50" width="24" height="12" rx="3" fill="#2a2640" stroke="${LINE}" stroke-width="3"/>
      <path d="M 4 -46 Q 40 -120 96 -190 Q 70 -110 10 -46 Z" fill="#f8f4ff" stroke="${LINE}" stroke-width="3"/><path d="M 8 -48 Q 50 -120 94 -186" stroke="#c9b8e8" stroke-width="2" fill="none"/></g>`;
  d += shadow(1550, DESK + 4, 140, 12, 0.8) + `<g transform="translate(1550 ${DESK})"><path d="M -118 0 L 118 0 L 100 -36 L -100 -36 Z" fill="#5a1f3a" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M -2 -4 L -108 -4 L -92 -36 Q -48 -44 -2 -34 Z" fill="#f3e6c8" stroke="${LINE}" stroke-width="2.5"/><path d="M 2 -4 L 108 -4 L 92 -36 Q 48 -44 2 -34 Z" fill="#f3e6c8" stroke="${LINE}" stroke-width="2.5"/>
    <rect x="-14" y="-40" width="28" height="38" fill="url(#kCyl)" opacity=".5"/>
    <path d="M -84 -14 h 64 M -80 -22 h 58 M -76 -29 h 40 M 22 -14 h 62 M 22 -22 h 56 M 24 -29 h 44" stroke="#9a6cf0" stroke-width="2.4" opacity=".7"/></g>`;
  d += shadow(1770, DESK + 4, 80, 12, 0.85) + `<g transform="translate(1770 ${DESK})"><ellipse rx="58" ry="11" fill="url(#kGold)" stroke="${LINE}" stroke-width="3.5"/><rect x="-7" y="-92" width="14" height="88" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/>
    <path d="M -56 -100 Q -56 -66 0 -66 Q 56 -66 56 -100" fill="none" stroke="${LINE}" stroke-width="12"/><path d="M -56 -100 Q -56 -66 0 -66 Q 56 -66 56 -100" fill="none" stroke="#d8aa4a" stroke-width="6"/>
    <g transform="translate(-56 -100)">${candle(56)}</g><g transform="translate(0 -96)">${candle(78)}</g><g transform="translate(56 -100)">${candle(50)}</g></g>`;
  const deskStatic = g(desk, d);
  const deskFlames = [[1714, DESK - 162], [1770, DESK - 180], [1826, DESK - 156]].map(([x, y]) => { const h = g(desk, FLAME, { transform: `translate(${x} ${y})` }); return { h, fl: h.firstChild }; });
  const deskLight = lightEl(desk, 1770, DESK - 150, 420, 300, "#ffb860", 0.5);

  // the book the slime reads (lying open on the desk, the slime's side faces up)
  const RB = g(desk);
  RB.innerHTML = shadow(960, 884, 250, 14, 0.9) + `<path d="M 736 882 L 1184 882 L 1166 814 L 754 814 Z" fill="#3a2a5a" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 742 878 L 1178 878" stroke="#d4a640" stroke-width="3" opacity=".8"/>
    <path d="M 956 874 L 750 876 L 766 822 Q 860 808 956 818 Z" fill="#efe2c4" stroke="${LINE}" stroke-width="3"/>
    <path d="M 964 874 L 1170 876 L 1154 822 Q 1060 808 964 818 Z" fill="#efe2c4" stroke="${LINE}" stroke-width="3"/>
    <path d="M 752 880 L 958 878 M 1168 880 L 962 878" stroke="#c8b898" stroke-width="2"/>
    <path d="M 790 838 h 140 M 786 848 h 150 M 782 858 h 120 M 990 838 h 140 M 986 848 h 150 M 994 858 h 100" stroke="#8a7a68" stroke-width="2.5" opacity=".6"/>
    <circle cx="1060" cy="845" r="12" fill="none" stroke="#9a6cf0" stroke-width="2.5" opacity=".7"/><path d="M 1060 833 L 1064 845 L 1060 857 L 1056 845 Z" fill="#9a6cf0" opacity=".7"/>
    <rect x="938" y="814" width="44" height="66" fill="url(#kCyl)" opacity=".55"/>`;
  const leaf = pageLeaf(RB), TURN = 1.7;

  const magic = g(desk, `<ellipse cy="-30" rx="150" ry="90" fill="url(#lbMagic)"/><circle cy="-120" r="70" fill="none" stroke="#d9b8ff" stroke-width="3" stroke-dasharray="10 8"/><circle cy="-120" r="52" fill="none" stroke="#d9b8ff" stroke-width="2" stroke-dasharray="3 9"/>`, { opacity: 0, transform: `translate(1550 ${DESK})` });
  magic.firstChild.style.mixBlendMode = "screen";
  const frontFx = g(fx);
  const darkF = mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "#07030e", opacity: 0 }, front);
  mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "url(#kVig)" }, front);

  // ---------------------------------------------------------------- behaviour
  const S = { lit: true, light: 1, blinkAt: 2, blinkT: -9, lookAt: 5, look: 0, lookT: 0, hootUntil: 0, bookT: -99, chaos: null, runes: [], turnT: -99, nextTurn: 9 + r() * 10, time: "", baseDark: 0 };
  const winLights = {};
  function setTime(m) {
    const P = TIMES[m];
    S.time = m; S.baseDark = P.dark;
    sky.set(m);
    if (art.on) art.back.setAttribute("href", art.dir + (art.has[m] ? `back_${m}.png` : "back_day.png"));
    back.querySelectorAll("#lbRay .rc").forEach((s) => s.setAttribute("stop-color", P.ray));
    S.rayA = P.rayA;
    winGlow.setAttribute("opacity", { day: 0.38, dusk: 0.3, night: 0.18 }[m]);
    winGlow.setAttribute("fill", `url(#kL${{ day: "fff3cf", dusk: "ffb88a", night: "9fb4ff" }[m]})`);
    if (!winLights[m]) { lightEl(far, 0, 0, 1, 1, "#" + { day: "fff3cf", dusk: "ffb88a", night: "9fb4ff" }[m], 0).remove(); winLights[m] = 1; }
    for (const m2 of motes) m2.el.setAttribute("fill", P.ray);
    room.slimeFilter = m === "night" ? "saturate(.92)" : m === "dusk" ? "sepia(.1)" : "";
  }
  function startTurn() { if (S.turnT > performance.now() / 1000 - TURN - 0.3) return; S.turnT = performance.now() / 1000; S.nextTurn = S.turnT + 14 + Math.random() * 18; api.sfx("whoosh"); }

  function cmd(name) {
    const t = performance.now() / 1000;
    if (name === "candles" || name === "candle" || name === "lights") {
      S.lit = !S.lit; api.sfx(S.lit ? "sparkle" : "whoosh"); api.react(S.lit ? "happy" : "shocked", 1.6);
    } else if (name === "owl") {
      S.hootUntil = t + 2.2; api.sfx("boop"); setTimeout(() => api.sfx("boop"), 380); api.react("surprised", 1.2);
    } else if (name === "page") startTurn();
    else if (name === "book" || name === "spellbook") {
      S.bookT = t; api.sfx("sparkle"); api.react("starstruck", 2.6);
      for (let i = 0; i < 16; i++) {
        const e = mk("text", { "font-size": f1(26 + Math.random() * 18), "text-anchor": "middle", fill: "#e6d2ff", "font-family": "Segoe UI Symbol, serif" }, frontFx);
        e.textContent = "✦ᚠᚱᛟ☽✧ᛉᚦ◈ᛗ"[Math.floor(Math.random() * 10)];
        S.runes.push({ e, t0: t + i * 0.12, x: (S.runeX || 1550) + (Math.random() - 0.5) * 180, sway: Math.random() * 6, dur: 1.8 + Math.random() });
      }
    } else if (name === "chaos" || name === "books") {
      if (S.chaos) return;
      api.sfx("whoosh"); api.react("surprised", 1.5); setTimeout(() => api.react("dizzy", 1.6), 3300);
      const list = [];
      for (let i = 0; i < 14; i++) {
        const left = i % 2 === 0, sx = left ? 80 + Math.random() * 380 : 1460 + Math.random() * 380, sy = [240, 410, 580, 750][Math.floor(Math.random() * 4)];
        const el = art.books ? g(frontFx, `<image href="${art.dir}${art.books[i % art.books.length].f}" x="-60" y="-55" width="120" height="110"/>`) : g(frontFx, openBook(BOOK_COLORS[i % BOOK_COLORS.length]));
        list.push({ el, sprite: !!art.books, sx, sy, a0: (i / 14) * Math.PI * 2, s: 0.65 + Math.random() * 0.4, inFront: true });
      }
      S.chaos = { t0: t, list };
    }
  }

  const BK = { w: 202, wb: 208, top: 818, bot: 874 };                    // the reading book: half width, page top, page bottom
  let REST_L = toU(754, 818), REST_R = toU(1166, 818);
  function update(t, dt, px, py, time) {
    if (time !== S.time) setTime(time);
    tf(far, `translate(${f1(px * 10)} ${f1(py * 5)})`);
    tf(mid, `translate(${f1(px * 22)} ${f1(py * 9)})`);
    tf(near, `translate(${f1(px * 30)} ${f1(py * 10)})`);
    tf(desk, `translate(${f1(-px * 14)} ${f1(-py * 3)})`);
    const want = S.lit ? S.baseDark : 0.55 + S.baseDark * 0.5;
    S.light += ((1 - want) - S.light) * Math.min(1, dt * 4);
    dark.setAttribute("opacity", f2(1 - S.light)); darkF.setAttribute("opacity", f2((1 - S.light) * 0.75));
    room.slimeLight = clamp(0.35 + S.light * 0.7, 0.5, 1) * (S.lit ? 0.97 + (flick(t, 1) - 0.86) * 0.2 : 1);
    const fk = flick(t);
    candleLight.setAttribute("opacity", S.lit ? f2(0.42 * fk) : 0);
    deskLight.setAttribute("opacity", S.lit ? f2(0.5 * flick(t, 3)) : 0);
    if (art.drift) { for (const d of art.drift) { d.lit = S.lit; d.update(t, dt); } }
    for (const c of candles) {
      tf(c.el, `translate(${f1(c.x)} ${f1(c.y + Math.sin(t * 0.9 + c.ph) * 9)})`);
      c.holder.setAttribute("opacity", S.lit ? 1 : 0);
      if (S.lit) wobble(c.fl, t, c.ph * 3);
    }
    deskFlames.forEach((f, i) => { f.h.setAttribute("opacity", S.lit ? 1 : 0); if (S.lit) wobble(f.fl, t, i * 2.3); });
    for (const f of floaters) {
      tf(f.el, `translate(${f.x} ${f1(f.y + Math.sin(t * 0.8 + f.ph) * 14)}) rotate(${f1(Math.sin(t * 0.6 + f.ph) * 8)})`);
      flap(f.el, 8 + Math.sin(t * 2.4 + f.ph) * 10);
    }
    rays.forEach((ry, i) => ry.setAttribute("opacity", f2(S.rayA * [1, 0.7, 0.55][i] * (0.75 + Math.sin(t * 0.5 + i * 2) * 0.25))));
    for (const m of motes) {
      m.y -= m.v * dt; if (m.y < 190) m.y = 840;
      const k = (m.y - 180) / 660, x0 = lerp(810, 890, k), x1 = lerp(1110, 1420, k);
      m.el.setAttribute("cx", f1(lerp(x0, x1, (Math.sin(m.ph) + 1) / 2) + Math.sin(t * 0.7 + m.ph) * 12)); m.el.setAttribute("cy", f1(m.y));
      m.el.setAttribute("opacity", f2(clamp(0.25 + Math.sin(t * 1.3 + m.ph * 5) * 0.35, 0, 0.6) * (S.time === "night" ? 0.6 : 1)));
    }
    sky.update(t, dt);
    // owl
    if (t > S.blinkAt) { S.blinkT = t; S.blinkAt = t + 2.5 + Math.random() * 4; }
    lids.setAttribute("opacity", t - S.blinkT < 0.16 ? 1 : 0);
    if (t > S.lookAt) { S.look = [-1, 0, 1, 0][Math.floor(Math.random() * 4)]; S.lookAt = t + 3 + Math.random() * 6; }
    S.lookT += (S.look - S.lookT) * Math.min(1, dt * 6);
    const hooting = t < S.hootUntil, hb = hooting ? Math.abs(Math.sin(t * 9)) * 6 : 0;
    tf(head, `translate(${f1(S.lookT * 6)} ${f1(-hb)}) rotate(${f1(S.lookT * 6)} 0 -60)`);
    head.querySelectorAll(".p").forEach((p) => p.setAttribute("r", hooting ? 8.5 : 6.5));
    if (art.owl) {                                                               // painted owl: blinks, leans when it looks around, puffs up when it hoots
      const shut = t - S.blinkT < 0.16 && !hooting, puff = hb * 0.012, br = Math.sin(t * 1.6) * 0.008;
      art.owl.open.setAttribute("opacity", shut ? 0 : 1); art.owl.shut.setAttribute("opacity", shut ? 1 : 0);
      tf(art.owl.g, `rotate(${f1(S.lookT * 4)}) scale(${(1 + puff * 0.6).toFixed(3)} ${(1 + puff + br).toFixed(3)})`);
    }
    hoot.setAttribute("opacity", hooting ? 1 : 0); tf(hoot, `translate(${art.on ? 510 : 350} ${f1((art.on ? 90 : 70) - hb)})`);
    // reading: turn a page now and then; the slime's right tentacle (screen left) flips it over
    if (t > S.nextTurn) startTurn();
    const k = (t - S.turnT) / TURN;
    room.hand = { L: REST_L, R: REST_R };
    if (k >= 0 && k <= 1) {
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      const P = leaf.draw(BK, e);
      // the left tentacle lifts the page to the middle and lets go, the right one catches it and lays it down
      if (e < 0.46) room.hand.L = toU(Math.min(P[0] - 6, 930), P[1] + 8);
      if (e > 0.62) room.hand.R = toU(Math.max(P[0] + 6, 990), P[1] + 8);
      leaf.el.setAttribute("opacity", f2(Math.min(1, k * 14, (1 - k) * 14)));
    } else leaf.el.setAttribute("opacity", 0);
    // spellbook magic
    const bk = t - S.bookT;
    magic.setAttribute("opacity", f2(bk < 3.2 ? Math.min(1, bk * 3) * Math.min(1, (3.2 - bk) * 2) : 0));
    magic.querySelectorAll("circle").forEach((c, i) => tf(c, `translate(0 -120) rotate(${f1(t * (i ? -60 : 40))}) translate(0 120)`));
    S.runes = S.runes.filter((u) => {
      const kk = (t - u.t0) / u.dur;
      if (kk > 1) { u.e.remove(); return false; }
      u.e.setAttribute("x", f1(u.x + Math.sin(t * 3 + u.sway) * 18)); u.e.setAttribute("y", f1(DESK - 40 - Math.max(0, kk) * 360));
      u.e.setAttribute("opacity", kk < 0 ? 0 : f2(Math.sin(Math.PI * kk)));
      return true;
    });
    // book chaos
    if (S.chaos) {
      const kk = (t - S.chaos.t0) / 4.6;
      for (const b of S.chaos.list) {
        const ang = b.a0 + Math.max(0, kk - 0.15) * Math.PI * 3.2;
        const ox = 960 + Math.cos(ang) * 560, oy = 470 + Math.sin(ang) * 170 - 40;
        const into = clamp(kk / 0.15, 0, 1), out = clamp((kk - 0.82) / 0.18, 0, 1);
        const x = lerp(lerp(b.sx, ox, into), b.sx, out), y = lerp(lerp(b.sy, oy, into), b.sy, out);
        const fr = Math.sin(ang) > 0 && into >= 1 && out <= 0;
        if (fr !== b.inFront) { (fr ? frontFx : backFx).appendChild(b.el); b.inFront = fr; }
        tf(b.el, `translate(${f1(x)} ${f1(y)}) scale(${f2(b.s * (fr ? 1.15 : 0.85))}) rotate(${f1(Math.cos(ang) * 14)})`);
        if (!b.sprite) flap(b.el, 14 + Math.sin(t * 14 + b.a0 * 3) * 18);
      }
      if (kk >= 1) { for (const b of S.chaos.list) b.el.remove(); S.chaos = null; }
    }
  }
  // ---------------------------------------------------------------- painted art (rooms/art/library/*.png) replaces the drawn room
  const art = { on: false, dir: "rooms/art/library/", has: {} };
  loadArt(art, ["back_day", "back_dusk", "back_night", "chair", "book", "front", "owl_open", "owl_blink"]).then(async () => {
    if (!art.has.back_day) return;
    art.on = true;
    [...far.children].forEach((c) => c.style.display = "none");               // wall, window, sky, rays: all painted now
    art.back = mk("image", { x: -24, y: -14, width: 1968, height: 1107, preserveAspectRatio: "none" });
    far.prepend(art.back);
    shelvesG.style.display = ladderG.style.display = "none";
    tf(owl, "translate(460 142)");                                               // perch on the painted shelf top
    if (art.has.owl_open && art.has.owl_blink) {
      [...owl.children].forEach((c, i) => { if (i) c.style.display = "none"; });    // keep its soft shadow
      const og = g(owl, ""), im = (n) => mk("image", { href: art.dir + n + ".png", x: -38, y: -114, width: 77, height: 118 }, og);
      art.owl = { g: og, open: im("owl_open"), shut: im("owl_blink") };
    }
    dark.setAttribute("d", "M -60 -60 H 1980 V 1140 H -60 Z M 760 660 L 760 280 Q 760 60 960 20 Q 1160 60 1160 280 L 1160 660 Z");
    if (art.has.chair) {                                                         // the slime sits ON this chair's cushion (seat line 690 in the image)
      [...chairG.children].forEach((c) => c.style.display = "none");
      tf(seatArt(chairG, art.dir + "chair.png", 690, 800, 1), "translate(960 800) scale(1.02 .78) translate(-960 -690)");   // low back: the window shows above it
      chairG.insertAdjacentHTML("beforeend", shadow(960, 802, 250, 18, 0.55));
    }
    if (art.has.book) {                                                          // thick painted book, flattened a little into the desk's perspective
      [...RB.children].forEach((c) => { if (c !== leaf.el) c.style.display = "none"; });
      RB.insertAdjacentHTML("afterbegin", shadow(960, 1000, 250, 16, 0.8) + `<image href="${art.dir}book.png" x="0" y="0" width="1920" height="1080" transform="translate(960 846) scale(.266 .165) translate(-960 -114)"/>`);
      Object.assign(BK, { w: 170, wb: 206, top: 858, bot: 966 });
      REST_L = toU(960 - 165, 905); REST_R = toU(960 + 165, 905);
    }
    const man = await fetch(art.dir + "sprites.json").then((r) => r.json()).catch(() => null);
    if (man) {                                                                   // painted candles + books drifting all around the room
      art.books = man.books;
      candles.forEach((c) => c.el.style.display = "none"); floaters.forEach((f) => f.el.style.display = "none");
      art.drift = [
        new Drifters({ dir: art.dir, sprites: man.candles, n: 12, kind: "candle", area: [80, 50, 1840, 430], size: [50, 120], back: mid, fx: frontFx, frontShare: 0.12, avoid: [690, 360, 1230, 860] }),
        new Drifters({ dir: art.dir, sprites: man.books, n: 8, kind: "book", area: [80, 150, 1840, 720], size: [60, 150], back: mid, fx: frontFx, frontShare: 0.25, avoid: [690, 360, 1230, 860] }),
      ];
      mid.appendChild(hoot);
    }
    if (art.has.front) {
      deskStatic.style.display = "none";
      desk.prepend(mk("image", { href: art.dir + "front.png", x: -24, y: 160, width: 1968, height: 1107, preserveAspectRatio: "none" }));
      [[1708, 546], [1800, 494], [1880, 536]].forEach(([x, y], i) => tf(deskFlames[i].h, `translate(${x} ${y})`));
      deskLight.setAttribute("cx", 1800); deskLight.setAttribute("cy", 520);
      tf(magic, "translate(1545 846)"); S.runeX = 1545;
    }
    S.time = "";                                                                  // re-apply the time of day with the painted plates
  });
  const room = { update, cmd, slimeLight: 1, slimeFilter: "", hand: null };
  return room;
}
