// 🏰 Great Hall - the slime on a golden throne under a rose window, pillars, banners, chandeliers, a banquet table.
import { DESK, LINE, f1, f2, clamp, lerp, ease, rng, mk, g, tf, flick, lightEl, shadow, candle, FLAME, wobble, stoneWall, skyKit, TIMES, chair, deskTop, loadArt, seatImage, seatArt, Embers } from "../scene_kit.js";

// The slime sits far away on a throne at the top of the stairs at the end of the hall (seat line y 515, 62% size).
export const meta = { id: "hall", emoji: "🏰", name: "Great Hall", reading: false, gaming: false, seat: { y: 540, s: 0.5 },
  cmds: [["fanfare", "🎺", "Fanfare"], ["knight", "🛡️", "Knight"], ["flames", "🔥", "Blue flames"]] };
// blue braziers in the painted hall (after zooming the plate 1.35x toward the dais)
const PLATE = { z: 1.7, x: -672, y: -371.5 };        // zoomed so the throne (312 px) fits the stair landing, whose edge lands on y 690
const BRAZ = [[217, 640], [393, 660], [514, 682], [703, 470], [1208, 470], [1405, 682], [1521, 660], [1702, 640]].map(([x, y]) => [960 + (x - 960) / 1.35 * PLATE.z, (600 + (y - 600) / 1.35) * PLATE.z + PLATE.y]);

const BANNER = "#8a1a2a";
export function build(back, front, api, fx) {
  const r = rng(33);
  const LANCET = (cx) => `M ${cx - 70} 640 L ${cx - 70} 290 Q ${cx - 70} 200 ${cx} 170 Q ${cx + 70} 200 ${cx + 70} 290 L ${cx + 70} 640 Z`;
  back.querySelector("defs").insertAdjacentHTML("beforeend", `
    <clipPath id="hlWinL"><path d="${LANCET(410)}"/></clipPath><clipPath id="hlWinR"><path d="${LANCET(1510)}"/></clipPath>
    <linearGradient id="hlBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="hlRose"><stop offset="0" stop-color="#fff6d0" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>`);
  const far = g(back), mid = g(back), near = g(back);

  // ---------------------------------------------------------------- wall, lancet windows, rose window
  g(far, stoneWall(r, -60, -60, 1990, DESK + 80, 230, 110, ["#6a5a5e", "#625256", "#705f60", "#5c4d52", "#675759"], { rx: 6, mortar: "#2a1e22" }));
  const skies = [skyKit(g(far, "", { "clip-path": "url(#hlWinL)" }), { x: 340, y: 170, w: 140, h: 470 }, r, { mountains: true, clouds: 2, cloudScale: 0.5 }),
                 skyKit(g(far, "", { "clip-path": "url(#hlWinR)" }), { x: 1440, y: 170, w: 140, h: 470 }, r, { mountains: true, castle: true, clouds: 2, cloudScale: 0.5, moonX: 0.4 })];
  for (const cx of [410, 1510]) g(far, `<path d="${LANCET(cx)}" fill="none" stroke="#2a1e22" stroke-width="40"/><path d="${LANCET(cx)}" fill="none" stroke="#8a7a78" stroke-width="22"/>
    <line x1="${cx}" y1="174" x2="${cx}" y2="640" stroke="#4a3a3a" stroke-width="8"/>${[300, 410, 520].map((y) => `<line x1="${cx - 70}" y1="${y}" x2="${cx + 70}" y2="${y}" stroke="#4a3a3a" stroke-width="6"/>`).join("")}
    <rect x="${cx - 96}" y="636" width="192" height="26" rx="5" fill="#8a7a78" stroke="#2a1e22" stroke-width="4"/>`);
  // rose window
  const RX = 960, RY = 250, RR = 175;
  let rose = `<circle cx="${RX}" cy="${RY}" r="${RR + 28}" fill="#2a1e22"/><circle cx="${RX}" cy="${RY}" r="${RR + 22}" fill="#8a7a78"/><circle cx="${RX}" cy="${RY}" r="${RR}" fill="#1a1230"/>`;
  const glass = ["#e8414f", "#3a6ee8", "#ffd23a", "#9a4ae8", "#2ec4b6", "#ff8a2b"];
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, am = (a0 + a1) / 2;
    const p = (a, rr) => `${f1(RX + Math.cos(a) * rr)} ${f1(RY + Math.sin(a) * rr)}`;
    rose += `<path d="M ${p(a0, 70)} L ${p(a0, RR - 6)} A ${RR - 6} ${RR - 6} 0 0 1 ${p(a1, RR - 6)} L ${p(a1, 70)} A 70 70 0 0 0 ${p(a0, 70)} Z" fill="${glass[i % 6]}" stroke="#14101c" stroke-width="5"/>
      <circle cx="${f1(RX + Math.cos(am) * 122)}" cy="${f1(RY + Math.sin(am) * 122)}" r="18" fill="${glass[(i + 3) % 6]}" stroke="#14101c" stroke-width="4"/>`;
  }
  for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2; rose += `<path d="M ${RX} ${RY} L ${f1(RX + Math.cos(a0) * 70)} ${f1(RY + Math.sin(a0) * 70)} A 70 70 0 0 1 ${f1(RX + Math.cos(a1) * 70)} ${f1(RY + Math.sin(a1) * 70)} Z" fill="${glass[(i + 2) % 6]}" stroke="#14101c" stroke-width="4"/>`; }
  rose += `<circle cx="${RX}" cy="${RY}" r="22" fill="#ffd23a" stroke="#14101c" stroke-width="4"/><circle cx="${RX}" cy="${RY}" r="${RR}" fill="url(#hlRose)" opacity=".35"/>`;
  g(far, rose);
  const roseGlow = lightEl(far, RX, RY, 360, 320, "#ffd8a0", 0.35);
  // coloured light beams falling from the rose window
  const beams = [["#ff5f6a", -90, 120], ["#5f8aff", 0, 60], ["#ffd23a", 90, 110], ["#b57aff", 40, 200]].map(([c, dx, spread]) => {
    const e = mk("path", { d: `M ${RX + dx - 40} ${RY} L ${RX + dx + 40} ${RY} L ${RX + dx + 260 + spread} ${DESK} L ${RX + dx + 120} ${DESK} Z`, fill: c, opacity: 0.1 }, far);
    e.style.mixBlendMode = "screen";
    return e;
  });
  g(far, `<rect x="-60" y="-60" width="2040" height="200" fill="url(#kTop)"/>`);

  // ---------------------------------------------------------------- pillars, banners, chandeliers
  let pil = "";
  for (const x of [170, 650, 1270, 1750]) {
    pil += `${shadow(x, DESK, 110, 18, 0.8)}<rect x="${x - 60}" y="40" width="120" height="${DESK}" fill="#8a7a7a" stroke="${LINE}" stroke-width="4"/><rect x="${x - 60}" y="40" width="120" height="${DESK}" fill="url(#kCyl)"/>
      ${[0, 1, 2, 3, 4].map((k) => `<line x1="${x - 60 + 20 + k * 20}" y1="140" x2="${x - 60 + 20 + k * 20}" y2="${DESK - 70}" stroke="#000" stroke-width="3" opacity=".18"/>`).join("")}
      <rect x="${x - 78}" y="80" width="156" height="60" rx="6" fill="#9a8a88" stroke="${LINE}" stroke-width="4"/><rect x="${x - 78}" y="80" width="156" height="60" rx="6" fill="url(#kCyl)" opacity=".7"/>
      <path d="M ${x - 78} 110 q 20 -24 40 0 q 20 24 38 0 q 20 -24 38 0 q 20 24 40 0" fill="none" stroke="${LINE}" stroke-width="3" opacity=".5"/>
      <rect x="${x - 80}" y="${DESK - 70}" width="160" height="70" rx="6" fill="#9a8a88" stroke="${LINE}" stroke-width="4"/><rect x="${x - 80}" y="${DESK - 70}" width="160" height="70" rx="6" fill="url(#kCyl)" opacity=".7"/>`;
  }
  const pillarsG = g(mid, pil);
  // banners: drawn as strips so they can wave
  const banners = [650, 1270].map((x) => ({ x, el: mk("path", { fill: BANNER, stroke: LINE, "stroke-width": 4, "stroke-linejoin": "round" }, mid), shade: mk("path", { fill: "url(#kCyl)", opacity: 0.7 }, mid), trim: mk("path", { fill: "none", stroke: "#d4a640", "stroke-width": 6 }, mid), crest: g(mid, `<path d="M 0 -40 C 26 -40 34 -8 30 10 C 26 28 -26 28 -30 10 C -34 -8 -26 -40 0 -40 Z" fill="#d4a640" stroke="${LINE}" stroke-width="3"/>
    <path d="M -22 -40 L -14 -62 L -4 -46 L 0 -66 L 4 -46 L 14 -62 L 22 -40 Z" fill="#d4a640" stroke="${LINE}" stroke-width="3"/><circle cx="-10" cy="-8" r="5" fill="${LINE}"/><circle cx="10" cy="-8" r="5" fill="${LINE}"/><path d="M -8 6 Q 0 12 8 6" stroke="${LINE}" stroke-width="3" fill="none"/>`), rod: g(mid, `<rect x="-100" y="-8" width="200" height="16" rx="8" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><circle cx="-104" r="12" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><circle cx="104" r="12" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/>`, { transform: `translate(${x} 160)` }) }));
  // chandeliers
  const chand = [410, 1510].map((x, i) => {
    const el = g(mid, `<line x1="0" y1="-200" x2="0" y2="-20" stroke="${LINE}" stroke-width="5"/><ellipse rx="110" ry="22" fill="none" stroke="${LINE}" stroke-width="14"/><ellipse rx="110" ry="22" fill="none" stroke="#6a5a3a" stroke-width="8"/>
      ${[-90, -45, 0, 45, 90].map((dx) => `<g transform="translate(${dx} ${f1(Math.sqrt(Math.max(0, 1 - (dx / 110) ** 2)) * 22)})">${candle(30)}</g>`).join("")}`);
    const flames = [-90, -45, 0, 45, 90].map((dx) => { const h = g(el, FLAME, { transform: `translate(${dx} ${f1(Math.sqrt(Math.max(0, 1 - (dx / 110) ** 2)) * 22 - 38)})` }); return h.firstChild; });
    const light = lightEl(mid, x, 150, 380, 260, "#ffbe70", 0.45);
    return { x, el, flames, light, ph: i * 1.3 };
  });
  // knight walking past in the background
  const knight = g(mid, `${shadow(0, 0, 50, 8, 0.7)}<g class="body"><rect x="-22" y="-120" width="44" height="64" rx="12" fill="#a8aebe" stroke="${LINE}" stroke-width="3.5"/><rect x="-22" y="-120" width="44" height="64" rx="12" fill="url(#kCyl)"/>
    <circle cy="-142" r="24" fill="#a8aebe" stroke="${LINE}" stroke-width="3.5"/><rect x="-16" y="-148" width="32" height="6" rx="3" fill="${LINE}"/><path d="M 0 -166 Q 30 -196 40 -160" fill="none" stroke="#e8414f" stroke-width="12" stroke-linecap="round"/>
    <rect x="-14" y="-110" width="28" height="40" fill="${BANNER}" stroke="${LINE}" stroke-width="2.5"/></g>
    <g class="lg"><rect x="-18" y="-58" width="14" height="58" rx="6" fill="#8a90a0" stroke="${LINE}" stroke-width="3"/><rect x="4" y="-58" width="14" height="58" rx="6" fill="#8a90a0" stroke="${LINE}" stroke-width="3"/></g>
    <line x1="28" y1="-100" x2="28" y2="-220" stroke="#6a4a2a" stroke-width="7"/><path d="M 28 -236 L 36 -218 L 20 -218 Z" fill="#c8cede" stroke="${LINE}" stroke-width="2.5"/>`, { opacity: 0 });
  // ---------------------------------------------------------------- throne
  const chairG = g(near, chair("throne"));
  const petals = g(back);

  // ---------------------------------------------------------------- front: banquet table
  const desk = g(front);
  let d = deskTop("#7a1a2a", "#c8505a", "#5a0e1c");
  for (let x = -60; x < 1980; x += 70) d += `<path d="M ${x} ${DESK + 44} Q ${x + 18} ${DESK + 120} ${x + 6} ${DESK + 190}" stroke="#000" stroke-width="14" opacity=".18" fill="none"/><path d="M ${x + 30} ${DESK + 44} Q ${x + 44} ${DESK + 120} ${x + 36} ${DESK + 190}" stroke="#fff" stroke-width="6" opacity=".06" fill="none"/>`;
  d += `<path d="M -80 ${DESK + 186} ${Array.from({ length: 41 }, (_, i) => `Q ${-55 + i * 52} ${DESK + 206} ${-29 + i * 52} ${DESK + 186}`).join(" ")}" fill="none" stroke="#d4a640" stroke-width="8"/>`;
  for (let x = -55; x < 2000; x += 104) d += `<line x1="${x}" y1="${DESK + 196}" x2="${x}" y2="${DESK + 222}" stroke="#d4a640" stroke-width="5"/><circle cx="${x}" cy="${DESK + 226}" r="7" fill="url(#kGold)"/>`;
  d += `<rect x="-80" y="${DESK + 2}" width="2080" height="10" fill="#d4a640" opacity=".6"/>` + shadow(960, DESK + 8, 320, 16, 0.75);
  const goblet = (x) => `${shadow(x, DESK + 3, 40, 7, 0.85)}<g transform="translate(${x} ${DESK})"><ellipse rx="26" ry="6" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><rect x="-5" y="-50" width="10" height="48" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/>
    <path d="M -30 -100 Q -30 -54 0 -50 Q 30 -54 30 -100 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><ellipse cy="-100" rx="30" ry="7" fill="#6a0a1a" stroke="${LINE}" stroke-width="3"/><circle cx="-10" cy="-80" r="6" fill="#e8414f" stroke="${LINE}" stroke-width="2"/></g>`;
  d += goblet(440) + goblet(1480);
  d += `${shadow(230, DESK + 4, 130, 12, 0.85)}<g transform="translate(230 ${DESK})"><path d="M -110 -50 Q -100 0 0 0 Q 100 0 110 -50 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3.5"/>
    ${[[-60, -70, "#e8414f"], [-20, -82, "#7ac74f"], [24, -76, "#e8414f"], [64, -66, "#ffb03a"], [-40, -100, "#9a4ae8"], [6, -108, "#9a4ae8"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="${c === "#9a4ae8" ? 14 : 26}" fill="${c}" stroke="${LINE}" stroke-width="3"/><circle cx="${x - 7}" cy="${y - 8}" r="6" fill="#fff" opacity=".4"/>`).join("")}</g>`;
  d += `${shadow(1720, DESK + 4, 70, 10, 0.85)}<g transform="translate(1720 ${DESK})"><ellipse rx="44" ry="9" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><rect x="-6" y="-90" width="12" height="86" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/>
    <path d="M -46 -96 Q -46 -64 0 -64 Q 46 -64 46 -96" fill="none" stroke="${LINE}" stroke-width="11"/><path d="M -46 -96 Q -46 -64 0 -64 Q 46 -64 46 -96" fill="none" stroke="#d8aa4a" stroke-width="5"/>
    <g transform="translate(-46 -96)">${candle(44)}</g><g transform="translate(0 -92)">${candle(62)}</g><g transform="translate(46 -96)">${candle(44)}</g></g>`;
  const deskStatic = g(desk, d);
  const tFlames = [[1674, DESK - 146], [1720, DESK - 160], [1766, DESK - 146]].map(([x, y]) => g(desk, FLAME, { transform: `translate(${x} ${y})` }).firstChild);
  const tLight = lightEl(desk, 1720, DESK - 130, 360, 260, "#ffbe70", 0.45);
  const feast = g(desk, `${shadow(600, DESK + 4, 150, 12, 0.85)}<g class="f1" transform="translate(600 ${DESK})"><ellipse rx="140" ry="16" fill="#e8e4f0" stroke="${LINE}" stroke-width="3.5"/>
      <path d="M -90 -10 Q -100 -90 -10 -96 Q 80 -96 90 -20 Q 60 0 -90 -10 Z" fill="#c8742a" stroke="${LINE}" stroke-width="4"/><path d="M -70 -40 Q -60 -80 -10 -84" stroke="#ffd08a" stroke-width="8" opacity=".6" fill="none" stroke-linecap="round"/>
      <path d="M 80 -40 L 130 -70" stroke="#c8742a" stroke-width="20" stroke-linecap="round"/><circle cx="136" cy="-74" r="12" fill="#f4ece0" stroke="${LINE}" stroke-width="3"/><circle cx="146" cy="-66" r="10" fill="#f4ece0" stroke="${LINE}" stroke-width="3"/></g>
    ${shadow(1310, DESK + 4, 110, 10, 0.85)}<g class="f2" transform="translate(1310 ${DESK})"><ellipse rx="100" ry="13" fill="#e8e4f0" stroke="${LINE}" stroke-width="3.5"/>
      <rect x="-70" y="-90" width="140" height="80" rx="10" fill="#ff9ac0" stroke="${LINE}" stroke-width="4"/><rect x="-70" y="-90" width="140" height="80" rx="10" fill="url(#kCyl)" opacity=".5"/>
      <path d="M -70 -60 q 17 18 35 0 q 17 18 35 0 q 17 18 35 0 q 17 18 35 0" fill="none" stroke="#fff" stroke-width="7"/><rect x="-74" y="-100" width="148" height="18" rx="9" fill="#fff4f8" stroke="${LINE}" stroke-width="3.5"/>
      <rect x="-4" y="-136" width="8" height="38" fill="#fff" stroke="${LINE}" stroke-width="2"/><circle cx="-36" cy="-104" r="9" fill="#e8414f" stroke="${LINE}" stroke-width="2.5"/><circle cx="36" cy="-104" r="9" fill="#e8414f" stroke="${LINE}" stroke-width="2.5"/></g>`, { opacity: 0 });
  const fl3 = g(feast, FLAME, { transform: `translate(1310 ${DESK - 140}) scale(.7)` }).firstChild;
  const steam = [0, 1, 2].map((i) => mk("path", { d: "M 0 0 q 12 -20 0 -40 q -12 -20 0 -40", fill: "none", stroke: "#fff", "stroke-width": 5, "stroke-linecap": "round", opacity: 0 }, feast));
  mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "url(#kVig)" }, front);
  const tintB = mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "#000", opacity: 0 }, back);
  tintB.style.mixBlendMode = "multiply";

  // ---------------------------------------------------------------- behaviour
  const S = { time: "", feastT: -99, fanT: -99, knightT: -99, petals: [] };
  function setTime(m) {
    S.time = m; skies.forEach((s) => s.set(m));
    if (art.on) art.back.setAttribute("href", art.dir + (art.has[m] ? `back_${m}.png` : "back_day.png"));
    const P = TIMES[m];
    tintB.setAttribute("fill", P.tint[0]); tintB.setAttribute("opacity", f2(P.tint[1] * 0.5));
    S.beamA = { day: 0.13, dusk: 0.1, night: 0.05 }[m];
    roseGlow.setAttribute("opacity", { day: 0.4, dusk: 0.3, night: 0.15 }[m]);
    room.slimeFilter = m === "night" ? "saturate(.92)" : m === "dusk" ? "sepia(.12)" : "";
  }
  function cmd(name) {
    const t = performance.now() / 1000;
    if (name === "feast" || name === "food") { S.feastT = t; api.sfx("pop"); api.react("love", 2.5); }
    else if (name === "fanfare" || name === "bell") {
      S.fanT = t; api.sfx("chime"); setTimeout(() => api.sfx("sparkle"), 250); api.react("starstruck", 2.5);
      for (let i = 0; i < 46; i++) S.petals.push({ el: mk("ellipse", { rx: 7, ry: 4, fill: ["#ff7aa8", "#ffd23a", "#ff5f6a", "#fff"][i % 4], stroke: LINE, "stroke-width": 1 }, petals), x: Math.random() * 1920, y: -40 - Math.random() * 500, v: 90 + Math.random() * 80, ph: Math.random() * 6 });
    } else if (name === "knight") { if (t - S.knightT > 9) { S.knightT = t; api.sfx("boop"); } }
    else if (name === "flames" || name === "fire") { S.flameT = t; api.sfx("whoosh"); api.react("surprised", 1.2); }
  }
  function update(t, dt, px, py, time) {
    if (time !== S.time && !art.throne) setTime(time);
    if (art.throne && time !== S.time) {          // indoors: the time of day changes the colour and strength of the light
      S.time = time;
      far.style.filter = { day: "brightness(1.28) saturate(.9)", dusk: "brightness(1.08) sepia(.22) hue-rotate(18deg)", night: "" }[time];
    }
    tf(far, `translate(${f1(px * 10)} ${f1(py * 5)})`); tf(mid, `translate(${f1(px * 20)} ${f1(py * 8)})`);
    tf(near, `translate(${f1(px * 28)} ${f1(py * 10)})`); tf(desk, `translate(${f1(-px * 14)} ${f1(-py * 3)})`);
    skies.forEach((s) => s.update(t, dt));
    beams.forEach((b, i) => b.setAttribute("opacity", f2(S.beamA * (0.75 + Math.sin(t * 0.6 + i * 1.7) * 0.25))));
    // banners wave (harder during a fanfare)
    const fan = t - S.fanT < 4 ? 1 - (t - S.fanT) / 4 : 0;
    for (const [i, b] of banners.entries()) {
      if (b.img) {                                   // painted banner: sways from its rod, harder during a fanfare
        const sw = Math.sin(t * (1.3 + fan * 4) + i * 2) * (1.2 + fan * 6);
        tf(b.img, `translate(${b.x} 150) rotate(${f1(sw)}) skewX(${f1(Math.sin(t * (1.7 + fan * 5) + i) * (1 + fan * 5))})`);
        continue;
      }
      const amp = 6 + fan * 30, top = 160, bot = 720, w0 = 85;
      const wv = (y, s) => Math.sin(t * (1.6 + fan * 4) + y * 0.012 + i * 2 + s) * amp * ((y - top) / (bot - top));
      let L = "", R = "";
      for (let y = top; y <= bot; y += 40) { L += ` L ${f1(b.x - w0 + wv(y, 0))} ${y}`; R = ` L ${f1(b.x + w0 + wv(y, 0.6))} ${y}` + R; }
      const tip = `L ${f1(b.x + wv(bot + 60, 0.3))} ${bot + 60}`;
      const dd = `M ${b.x - w0} ${top}${L} ${tip}${R.replace(/^ L/, " L")} Z`;
      b.el.setAttribute("d", dd); b.shade.setAttribute("d", dd);
      let T = `M ${f1(b.x - w0 + 14)} ${top + 20}`;
      for (let y = top + 20; y <= bot - 20; y += 40) T += ` L ${f1(b.x - w0 + 14 + wv(y, 0))} ${y}`;
      b.trim.setAttribute("d", T + ` M ${f1(b.x + w0 - 14)} ${top + 20}` + Array.from({ length: 14 }, (_, k) => ` L ${f1(b.x + w0 - 14 + wv(top + 20 + k * 40, 0.6))} ${top + 20 + k * 40}`).join(""));
      tf(b.crest, `translate(${f1(b.x + wv(360, 0.3))} 360)`);
    }
    for (const c of chand) {
      tf(c.el, `translate(${c.x} 210) rotate(${f1(Math.sin(t * 0.7 + c.ph) * 1.5)})`);
      c.flames.forEach((f, i) => wobble(f, t, c.ph + i));
      c.light.setAttribute("opacity", f2(0.45 * flick(t, c.ph)));
    }
    tFlames.forEach((f, i) => wobble(f, t, i * 2)); wobble(fl3, t, 7);
    tLight.setAttribute("opacity", f2(0.45 * flick(t, 5)));
    room.slimeLight = 0.98 + (flick(t, 2) - 0.86) * 0.1;
    // feast
    const fk = t - S.feastT, show = fk < 25 ? 1 : 0;
    feast.setAttribute("opacity", show);
    if (show) {
      const pop = fk < 0.5 ? 1 + Math.sin(fk / 0.5 * Math.PI) * 0.2 : 1;
      tf(feast.querySelector(".f1"), `translate(600 ${DESK}) scale(${f2(pop)})`);
      tf(feast.querySelector(".f2"), `translate(1310 ${DESK}) scale(${f2(fk < 0.2 ? 0 : fk < 0.7 ? 1 + Math.sin((fk - 0.2) / 0.5 * Math.PI) * 0.2 : 1)})`);
      steam.forEach((s, i) => { const k = ((t * 0.5 + i / 3) % 1); tf(s, `translate(${560 + i * 40} ${f1(DESK - 100 - k * 80)}) scale(${f2(0.6 + k * 0.5)})`); s.setAttribute("opacity", f2(Math.sin(Math.PI * k) * 0.45)); });
    }
    // petals
    S.petals = S.petals.filter((p) => {
      p.y += p.v * dt; p.x += Math.sin(t * 2 + p.ph) * 40 * dt;
      p.el.setAttribute("cx", f1(p.x)); p.el.setAttribute("cy", f1(p.y)); p.el.setAttribute("transform", `rotate(${f1(t * 120 + p.ph * 60)} ${f1(p.x)} ${f1(p.y)})`);
      if (p.y > DESK + 20) { p.el.remove(); return false; }
      return true;
    });
    if (art.throne) {
      // blue fire flickers; !flames makes it roar
      const fl = t - (S.flameT || -99) < 3 ? 1 + Math.sin(Math.PI * (t - S.flameT) / 3) * 1.2 : 1;
      art.fires.forEach((f) => { f.l.setAttribute("opacity", f2(0.5 * flick(t, f.ph) * Math.min(2, fl))); f.e.update(t, dt, fl); f.l.setAttribute("rx", f1(130 * fl)); f.l.setAttribute("ry", f1(170 * fl));
        const up = fl - 1, w = f.tongues ? 0.55 + up * 0.3 : up * 3.6;
        tf(f.fire, `translate(${f1(f.x)} ${f1(f.y)}) scale(${f2(w)} ${f2(f.tongues ? 0.25 + up * 0.75 : w)})`);
        if (f.tongues) {
          f.fire.setAttribute("opacity", f2(clamp(up * 4, 0, 1)));
          if (up > 0.01) f.tongues.forEach((q) => q.im.setAttribute("x", -209 * (Math.floor(t * 14 + q.o) % 8)));
        }
      });
      if (art.guards) art.guards.forEach((q) => tf(q.b, `scale(1 ${(1 + Math.sin(t * 1.3 + q.ph) * 0.004).toFixed(4)})`));
      art.mist.forEach((m) => { m.x += m.v * dt; if (m.x > 2200) m.x = -300; m.el.setAttribute("cx", f1(m.x)); });
      room.slimeLight = 0.92 + (flick(t, 2) - 0.86) * 0.25 * fl;
      // knight walks up the carpet toward the throne, bows at the foot of the stairs, fades away
      const kk = (t - S.knightT) / 8;
      if (kk >= 0 && kk <= 1) {
        const walk = Math.min(1, kk / 0.55), bow = kk > 0.55 && kk < 0.8 ? Math.sin((kk - 0.55) / 0.25 * Math.PI) : 0;
        const y = lerp(1250, 1000, ease(walk)), sc = lerp(1.35, 0.7, ease(walk));
        knight.setAttribute("opacity", f2(Math.min(1, kk * 8, (1 - kk) * 5)));
        tf(knight, `translate(${f1(960 + Math.sin(t * 4) * 3)} ${f1(y)}) scale(${f2(sc)})`);
        if (art.knight) tf(art.knight, walk < 1 ? `translate(0 ${f1(-Math.abs(Math.sin(t * 5)) * 4)}) rotate(${f1(Math.sin(t * 5) * 1.6)})` : `scale(${f2(1 + bow * 0.03)} ${f2(1 - bow * 0.13)})`);
        tf(knight.querySelector(".body"), `translate(0 ${f1(walk < 1 ? -Math.abs(Math.sin(t * 8)) * 4 : bow * 10)}) rotate(${f1(bow * 30)} 0 -56)`);
        tf(knight.querySelector(".lg"), walk < 1 ? `skewX(${f1(Math.sin(t * 8) * 18)})` : "");
      } else knight.setAttribute("opacity", 0);
      return;
    }
    // knight crosses the hall, bows at the left window
    const kk = (t - S.knightT) / 9;
    if (kk >= 0 && kk <= 1) {
      knight.setAttribute("opacity", 1);
      const walkA = kk < 0.3 ? kk / 0.3 : kk < 0.5 ? 1 : 1 + (kk - 0.5) / 0.5;
      const x = walkA <= 1 ? lerp(-100, 410, walkA) : lerp(410, 2020, walkA - 1);
      const bow = kk >= 0.3 && kk < 0.5 ? Math.sin((kk - 0.3) / 0.2 * Math.PI) : 0, walking = !(kk >= 0.3 && kk < 0.5);
      tf(knight, `translate(${f1(x)} ${DESK - 4}) scale(.62)`);
      tf(knight.querySelector(".body"), `translate(0 ${f1(walking ? -Math.abs(Math.sin(t * 8)) * 4 : bow * 10)}) rotate(${f1(bow * 28)} 0 -56)`);
      tf(knight.querySelector(".lg"), walking ? `skewX(${f1(Math.sin(t * 8) * 18)})` : "");
    } else knight.setAttribute("opacity", 0);
  }
  // ---------------------------------------------------------------- painted art (rooms/art/hall/*.png)
  const art = { on: false, dir: "rooms/art/hall/", has: {} };
  loadArt(art, ["back_day", "back_dusk", "back_night", "seat", "front", "banner", "roast", "cake", "hall_back", "throne", "knight", "guard", "flame_sheet"]).then(() => {
    if (art.has.hall_back) {                       // the dark throne room: a long hall, the throne at the top of the stairs
      art.throne = true;
      for (const el of [far, mid, near]) [...el.children].forEach((c) => c.style.display = "none");
      [...desk.children].forEach((c) => c.style.display = "none");
      tintB.style.display = "none";
      far.prepend(mk("image", { href: art.dir + "hall_back.png", x: PLATE.x, y: PLATE.y, width: 1920 * PLATE.z, height: 1080 * PLATE.z, preserveAspectRatio: "none" }));
      if (art.has.throne) seatArt(near, art.dir + "throne.png", 724, 540, 0.5);
      else mk("image", { href: art.dir + "seat.png", x: 0, y: 0, width: 1920, height: 1080, transform: "translate(960 190) scale(.465) translate(-960 -70)" }, near);
      near.insertAdjacentHTML("beforeend", shadow(960, 542, 115, 9, 0.6));
      art.fires = BRAZ.map(([x, y], i) => ({ l: lightEl(mid, x, y - 30, 130, 170, "#4f9dff", 0.5), e: new Embers(mid, x, y - 40, 7, "#9fd0ff"), x, y: y + 62, fire: g(mid, FLAME.replace("#ff7a22", "#1f7dff").replace("#ffc23f", "#57d0ff").replace("#fff6d0", "#eefcff"), { transform: "scale(0)", opacity: 0.7 }), ph: i * 1.7 }));
      art.mist = Array.from({ length: 7 }, (_, i) => ({ el: lightEl(front, -300 + i * 380, 930 + (i % 3) * 45, 420, 70, "#9fb4ff", 0.14), x: -300 + i * 380, v: 12 + (i % 3) * 8 }));
      knight.style.display = ""; mid.appendChild(knight);
      if (art.has.flame_sheet) art.fires.forEach((f) => {   // painted blue fire: three tongues per brazier, 8 frames each
        f.fire.remove();
        f.fire = g(mid, "", { opacity: 0 }); f.fire.style.mixBlendMode = "screen";
        f.tongues = [[-24, 0.72, -1], [26, 0.64, 1], [0, 1, 1]].map(([dx, s, m], i) => {
          const h = g(f.fire, "", { transform: `translate(${dx} 0) scale(${s * m} ${s})` });
          const clip = mk("svg", { x: -104.5, y: -345, width: 209, height: 360, viewBox: "0 0 209 360" }, h);
          return { im: mk("image", { href: art.dir + "flame_sheet.png", x: 0, y: 0, width: 1672, height: 360 }, clip), o: i * 3 + f.ph * 2 };
        });
      });
      if (art.has.guard) {                         // two guards stand at the foot of the stairs, halberds on the outside
        art.guards = [[706, 1], [1214, -1]].map(([x, m]) => {
          const h = g(mid, shadow(0, 0, 62, 8, 0.75), { transform: `translate(${x} 978) scale(${m} 1)` }), b = g(h, "");
          mk("image", { href: art.dir + "guard.png", x: -85, y: -318, width: 138, height: 320 }, b);
          return { b, ph: m };
        });
      }
      mid.appendChild(knight);
      if (art.has.knight) {                        // painted knight, seen from behind as he walks up to the throne
        [...knight.children].forEach((c, i) => { if (i) c.style.display = "none"; });
        art.knight = g(knight, "");
        mk("image", { href: art.dir + "knight.png", x: -95, y: -428, width: 190, height: 428 }, art.knight);
      }
      S.time = "x";
      return;
    }
    if (!art.has.back_day) return;
    art.on = true;
    [...far.children].forEach((c) => c.style.display = "none");
    art.back = mk("image", { href: art.dir + "back_day.png", x: -24, y: -14, width: 1968, height: 1107, preserveAspectRatio: "none" });
    far.prepend(art.back);
    pillarsG.style.display = "none";
    chand.forEach((c, i) => { c.el.style.display = "none"; c.light.setAttribute("cx", [390, 1530][i]); c.light.setAttribute("cy", 270); });
    if (art.has.banner) banners.forEach((b, i) => {
      for (const k of ["el", "shade", "trim", "crest", "rod"]) b[k].style.display = "none";
      b.x = [632, 1288][i];
      b.img = g(mid, "", {}); mk("image", { href: art.dir + "banner.png", x: -117, y: 0, width: 234, height: 555 }, b.img);
      mid.insertBefore(b.img, knight);
    });
    if (art.has.seat) seatImage(chairG, art.dir + "seat.png", [628, 70, 1293, 1080], 150, 720);
    if (art.has.front) {
      deskStatic.style.display = "none";
      desk.prepend(mk("image", { href: art.dir + "front.png", x: 0, y: 116, width: 1920, height: 1080 }));
      [[1760, 693], [1811, 675], [1861, 698]].forEach(([x, y], i) => tf(tFlames[i].parentNode, `translate(${x} ${y})`));
      tLight.setAttribute("cx", 1810); tLight.setAttribute("cy", 680);
    }
    if (art.has.roast && art.has.cake) {
      feast.querySelector(".f1").innerHTML = `<image href="${art.dir}roast.png" x="-170" y="-176" width="340" height="196"/>`;
      feast.querySelector(".f2").innerHTML = `<image href="${art.dir}cake.png" x="-112" y="-178" width="224" height="193"/>`;
      fl3.parentNode.style.display = "none";
    }
    S.time = "";
  });
  const room = { update, cmd, slimeLight: 1, slimeFilter: "", hand: null };
  return room;
}
