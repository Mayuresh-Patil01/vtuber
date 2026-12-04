// 🎮 Gamer Den - the slime's cosy tower room for gaming: RGB lights, neon sign, fairy lights, a sleepy cat, potion fridge.
// The only room that keeps the keyboard, mouse and lean-in zoom.
import { DESK, LINE, f1, f2, clamp, lerp, rng, mk, g, tf, lightEl, dynLight, shadow, skyKit, TIMES, chair, deskTop, loadArt, seatImage, seatArt } from "../scene_kit.js";

export const meta = { id: "den", emoji: "🎮", name: "Gamer Den", reading: false, gaming: true, seat: { y: 790 }, kbShift: 33,
  cmds: [["rgb", "🌈", "RGB mode"], ["gg", "🏆", "GG!"], ["cat", "🐱", "Cat"], ["lights", "💡", "Lights"]] };

const hsl = (h, s = 85, l = 62) => `hsl(${Math.round(((h % 360) + 360) % 360)}, ${s}%, ${l}%)`;
export function build(back, front, api, fx) {
  const r = rng(77);
  back.querySelector("defs").insertAdjacentHTML("beforeend", `
    <linearGradient id="dnPlank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2236"/><stop offset=".5" stop-color="#4a2c44"/><stop offset="1" stop-color="#36203a"/></linearGradient>
    <clipPath id="dnWin"><circle cx="1500" cy="300" r="140"/></clipPath>`);
  const far = g(back), mid = g(back), near = g(back);
  const P0 = { neon: [390, 250, 1], cat: [290, DESK - 190], steam: [372, DESK - 86] };

  // ---------------------------------------------------------------- wooden walls, beams, round window
  let w = `<rect x="-60" y="-60" width="2040" height="${DESK + 140}" fill="#2a1830"/>`;
  for (let x = -60; x < 1990; x += 74 + Math.floor(r() * 10)) w += `<rect x="${x}" y="-60" width="72" height="${DESK + 140}" fill="url(#dnPlank)" stroke="#120814" stroke-width="3"/><rect x="${x + 6}" y="-60" width="6" height="${DESK + 140}" fill="#fff" opacity=".04"/>${r() < 0.4 ? `<ellipse cx="${x + 36}" cy="${f1(100 + r() * 600)}" rx="6" ry="10" fill="#1a0c18" opacity=".6"/>` : ""}`;
  w += `<rect x="-60" y="-60" width="2040" height="90" fill="#24121e" stroke="${LINE}" stroke-width="4"/><rect x="-60" y="22" width="2040" height="12" fill="#000" opacity=".4"/>`;
  for (const x of [-20, 640, 1280, 1900]) w += `<rect x="${x - 26}" y="-60" width="52" height="${DESK + 140}" fill="#3a2014" stroke="${LINE}" stroke-width="4"/><rect x="${x - 26}" y="-60" width="52" height="${DESK + 140}" fill="url(#kCyl)"/>`;
  g(far, w);
  const sky = skyKit(g(far, "", { "clip-path": "url(#dnWin)" }), { x: 1360, y: 160, w: 280, h: 280 }, r, { mountains: true, castle: true, clouds: 3, cloudScale: 0.5 });
  g(far, `<circle cx="1500" cy="300" r="150" fill="none" stroke="#1a0c10" stroke-width="34"/><circle cx="1500" cy="300" r="150" fill="none" stroke="#7a5034" stroke-width="20"/>
    <line x1="1500" y1="160" x2="1500" y2="440" stroke="#5a3a24" stroke-width="10"/><line x1="1360" y1="300" x2="1640" y2="300" stroke="#5a3a24" stroke-width="10"/>
    <path d="M 1330 470 h 340 l -20 20 h -300 Z" fill="#5a3a24" stroke="${LINE}" stroke-width="3"/>`);
  const winLight = lightEl(far, 1500, 300, 300, 260, "#9fb4ff", 0.25);
  // tapestry with a dragon
  g(far, `${shadow(1250, 560, 110, 20, 0.5)}<rect x="1150" y="130" width="190" height="400" fill="#3a1a5a" stroke="${LINE}" stroke-width="4"/><rect x="1150" y="130" width="190" height="400" fill="url(#kCyl)" opacity=".6"/>
    <path d="M 1150 530 l 19 26 l 19 -26 l 19 26 l 19 -26 l 19 26 l 19 -26 l 19 26 l 19 -26 l 19 26 l 19 -26" fill="#3a1a5a" stroke="${LINE}" stroke-width="3"/>
    <path d="M 1190 380 Q 1220 300 1260 330 Q 1290 260 1310 300 L 1290 320 Q 1300 360 1270 380 Q 1290 420 1250 430 Q 1200 440 1190 380 Z" fill="#d4a640" opacity=".85"/>
    <rect x="1140" y="120" width="210" height="16" rx="8" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/>`);

  // ---------------------------------------------------------------- shelves with trinkets, neon sign, LED strip, fairy lights
  let sh = "";
  for (const y of [420, 580]) sh += `${shadow(400, y + 20, 300, 18, 0.6)}<rect x="110" y="${y}" width="560" height="20" rx="4" fill="#6a4228" stroke="${LINE}" stroke-width="3.5"/><rect x="110" y="${y}" width="560" height="6" fill="#fff" opacity=".12"/>`;
  sh += `<g transform="translate(160 420)"><path d="M -24 0 Q -30 -44 0 -48 Q 30 -44 24 0 Z" fill="#9a6cf0" stroke="${LINE}" stroke-width="3"/><circle cx="-8" cy="-26" r="4" fill="${LINE}"/><circle cx="8" cy="-26" r="4" fill="${LINE}"/></g>
    <g transform="translate(230 420)"><path d="M -18 0 Q -22 -34 0 -36 Q 22 -34 18 0 Z" fill="#5fd6c0" stroke="${LINE}" stroke-width="3"/><circle cx="-6" cy="-20" r="3" fill="${LINE}"/><circle cx="6" cy="-20" r="3" fill="${LINE}"/></g>
    <g transform="translate(330 420)"><path d="M -26 0 h 52 l -8 -12 h -36 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><path d="M -24 -70 Q -24 -30 0 -26 Q 24 -30 24 -70 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><rect x="-5" y="-28" width="10" height="16" fill="url(#kGold)"/><path d="M -24 -62 q -16 0 -14 14 q 2 10 14 8 M 24 -62 q 16 0 14 14 q -2 10 -14 8" fill="none" stroke="${LINE}" stroke-width="4"/></g>
    <g transform="translate(440 420) rotate(-20)"><rect x="-3" y="-110" width="6" height="96" fill="#c8cede" stroke="${LINE}" stroke-width="2.5"/><rect x="-18" y="-16" width="36" height="7" rx="3" fill="url(#kGold)" stroke="${LINE}" stroke-width="2"/><rect x="-4" y="-10" width="8" height="18" fill="#6a2a2a"/></g>
    <g transform="translate(560 420)"><rect x="-22" y="-30" width="44" height="30" rx="6" fill="#c8742a" stroke="${LINE}" stroke-width="3"/><path d="M -10 -30 q -16 -26 4 -40 q 6 16 -4 40 M 6 -30 q 6 -30 22 -34 q -4 22 -22 34" fill="#5fbf5a" stroke="${LINE}" stroke-width="2.5"/></g>
    <g transform="translate(200 580)">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 26}" y="${-90 + (i % 2) * 10}" width="22" height="${90 - (i % 2) * 10}" rx="3" fill="${["#7a2e3a", "#2e4a7a", "#3a6b4a", "#8a6a2a", "#5a3a7a", "#2a5a5a"][i]}" stroke="${LINE}" stroke-width="2.5"/>`).join("")}</g>
    <g transform="translate(470 580)"><circle cy="-34" r="32" fill="#7ac8ff" fill-opacity=".4" stroke="${LINE}" stroke-width="3"/><circle cx="-10" cy="-46" r="8" fill="#fff" opacity=".6"/><path d="M -24 0 h 48 l -6 -8 h -36 Z" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/></g>
    <g transform="translate(600 580)"><path d="M -20 0 Q -26 -50 0 -56 Q 26 -50 20 0 Z" fill="#ff7aa8" stroke="${LINE}" stroke-width="3"/><path d="M -14 -54 L -20 -70 L -6 -58 Z M 14 -54 L 20 -70 L 6 -58 Z" fill="#ff7aa8" stroke="${LINE}" stroke-width="2.5"/><circle cx="-7" cy="-32" r="3" fill="${LINE}"/><circle cx="7" cy="-32" r="3" fill="${LINE}"/></g>`;
  const shelvesG = g(mid, sh);
  // neon "GG" sign
  const neon = g(mid, "", { transform: "translate(390 250)" });
  const NEON = `<path d="M -40 -40 Q -90 -40 -90 0 Q -90 40 -40 40 L -30 40 L -30 4 L -54 4" /><path d="M 90 -40 Q 40 -40 40 0 Q 40 40 90 40 L 100 40 L 100 4 L 76 4"/>`;
  const neonLayers = [[22, 0.12], [12, 0.25], [6, 0.9], [2.5, 1]].map(([sw, op], i) => g(neon, NEON, { fill: "none", stroke: i === 3 ? "#ffe0f8" : "#ff4fd8", "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: op }));
  const neonLight = lightEl(mid, 390, 250, 300, 200, "#ff4fd8", 0.35);
  const neonFrame = g(mid, `<rect x="270" y="190" width="240" height="120" rx="14" fill="none" stroke="#2a1830" stroke-width="3" opacity=".6"/>`);
  // RGB strip along the top of the wall + under the top beam
  const led = mk("rect", { x: -60, y: 36, width: 2040, height: 8, rx: 4, fill: "#ff4fd8" }, mid);
  const ledLights = [200, 700, 1200, 1700].map((x, i) => dynLight(mid, "dnLed" + i, x, 60, 420, 200, 0.5));
  // fairy lights
  const bulbs = [];
  let wire = "";
  for (const [x0, x1, sag] of [[60, 640, 80], [660, 1260, 70], [1300, 1880, 90]]) {
    wire += `<path d="M ${x0} 90 Q ${(x0 + x1) / 2} ${90 + sag * 2} ${x1} 90" fill="none" stroke="#1a1020" stroke-width="3"/>`;
    for (let k = 0.06; k < 1; k += 0.11) { const x = lerp(x0, x1, k), y = 90 + sag * 4 * k * (1 - k); bulbs.push({ el: mk("circle", { cx: f1(x), cy: f1(y + 9), r: 7, fill: "#ffd27a" }, mid), ph: r() * 6 }); }
  }
  const wireG = g(mid, wire);
  // bed corner + sleepy cat (left), potion fridge (right)
  const bedG = g(mid, `${shadow(220, DESK, 300, 22, 0.8)}<rect x="-60" y="${DESK - 170}" width="480" height="180" rx="20" fill="#5a3a7a" stroke="${LINE}" stroke-width="4"/><rect x="-60" y="${DESK - 170}" width="480" height="180" rx="20" fill="url(#kBot)"/>
    <path d="M -60 ${DESK - 150} Q 180 ${DESK - 200} 420 ${DESK - 140} L 420 ${DESK - 60} Q 180 ${DESK - 100} -60 ${DESK - 70} Z" fill="#9a6cf0" stroke="${LINE}" stroke-width="3.5"/>
    <path d="M 0 ${DESK - 160} q 30 20 60 0 q 30 20 60 0 q 30 20 60 0 q 30 20 60 0 q 30 20 60 0 q 30 20 60 0" fill="none" stroke="#c9a7ff" stroke-width="3" opacity=".6"/>
    <rect x="-40" y="${DESK - 250}" width="150" height="90" rx="40" fill="#f2ecff" stroke="${LINE}" stroke-width="3.5"/><rect x="-40" y="${DESK - 250}" width="150" height="90" rx="40" fill="url(#kBot)" opacity=".5"/>
    <g transform="translate(130 ${DESK - 190})"><path d="M -40 30 Q -50 -40 0 -46 Q 50 -40 40 30 Z" fill="#a47be3" stroke="${LINE}" stroke-width="3.5"/><circle cx="-14" cy="-10" r="5" fill="${LINE}"/><circle cx="14" cy="-10" r="5" fill="${LINE}"/><path d="M -6 4 q 6 6 12 0" stroke="${LINE}" stroke-width="3" fill="none"/><ellipse cx="-24" cy="2" rx="7" ry="4" fill="#ff9ac0" opacity=".7"/><ellipse cx="24" cy="2" rx="7" ry="4" fill="#ff9ac0" opacity=".7"/></g>`);
  const cat = g(mid, "", { transform: `translate(290 ${DESK - 190})` });
  cat.innerHTML = `${shadow(0, 26, 80, 10, 0.6)}<path d="M 50 20 Q 90 10 70 -20" stroke="#e8964a" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M 50 20 Q 90 10 70 -20" stroke="${LINE}" stroke-width="18" fill="none" stroke-linecap="round" opacity=".0"/>
    <ellipse rx="64" ry="34" fill="#e8964a" stroke="${LINE}" stroke-width="4"/><path d="M -30 -20 q 10 16 0 30 M 0 -30 q 10 16 0 34 M 30 -26 q 10 16 0 30" stroke="#b86a2a" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const catHead = g(cat, `<path d="M -26 -18 L -20 -44 L -6 -26 Z M 26 -18 L 20 -44 L 6 -26 Z" fill="#e8964a" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/><circle r="28" fill="#e8964a" stroke="${LINE}" stroke-width="4"/>
    <g class="sl"><path d="M -16 -2 q 6 5 12 0 M 4 -2 q 6 5 12 0" stroke="${LINE}" stroke-width="3" fill="none"/></g>
    <g class="aw" opacity="0"><circle cx="-10" cy="-3" r="6" fill="#9ae06a" stroke="${LINE}" stroke-width="2"/><circle cx="10" cy="-3" r="6" fill="#9ae06a" stroke="${LINE}" stroke-width="2"/><ellipse cx="-10" cy="-3" rx="2" ry="5" fill="${LINE}"/><ellipse cx="10" cy="-3" rx="2" ry="5" fill="${LINE}"/></g>
    <path d="M -3 8 l 3 3 l 3 -3 Z" fill="#ff8aaa"/><path d="M -20 10 h -16 M -20 14 l -14 4 M 20 10 h 16 M 20 14 l 14 4" stroke="${LINE}" stroke-width="1.8"/>`, { transform: "translate(-56 -10)" });
  const meow = g(mid, `<rect x="0" y="-30" width="110" height="44" rx="16" fill="#fff7e8" stroke="${LINE}" stroke-width="3.5"/><text x="55" y="0" text-anchor="middle" font-family="Nunito, Segoe UI, sans-serif" font-weight="800" font-size="22" fill="#3a2414">Mrrp!</text>`, { opacity: 0, transform: `translate(250 ${DESK - 300})` });
  let fridge = `${shadow(1710, DESK, 160, 18, 0.8)}<rect x="1580" y="${DESK - 280}" width="260" height="280" rx="16" fill="#e8e4f0" stroke="${LINE}" stroke-width="4"/><rect x="1580" y="${DESK - 280}" width="260" height="280" rx="16" fill="url(#kCyl)" opacity=".6"/>
    <rect x="1600" y="${DESK - 260}" width="220" height="240" rx="10" fill="#1a1230" stroke="${LINE}" stroke-width="3"/>`;
  for (const [row, y] of [[0, DESK - 150], [1, DESK - 40]]) {
    fridge += `<rect x="1606" y="${y + 2}" width="208" height="6" fill="#8a8aa8"/>`;
    for (let i = 0; i < 6; i++) { const c = ["#5fd6c0", "#ff4fd8", "#ffd23a", "#7a6aff", "#ff5f6a", "#7aff9a"][(i + row * 2) % 6]; fridge += `<rect x="${1614 + i * 34}" y="${y - 70}" width="26" height="70" rx="6" fill="${c}" stroke="${LINE}" stroke-width="2.5"/><rect x="${1617 + i * 34}" y="${y - 62}" width="6" height="52" rx="3" fill="#fff" opacity=".45"/><rect x="${1614 + i * 34}" y="${y - 44}" width="26" height="16" fill="#fff" opacity=".35"/>`; }
  }
  fridge += `<rect x="1600" y="${DESK - 260}" width="220" height="240" rx="10" fill="#9ad8ff" opacity=".12"/><path d="M 1620 ${DESK - 250} l 40 0 l -60 200" stroke="#fff" stroke-width="6" opacity=".15"/><rect x="1824" y="${DESK - 200}" width="8" height="80" rx="4" fill="#8a8aa8" stroke="${LINE}" stroke-width="2"/>`;
  const fridgeG = g(mid, fridge);
  const fridgeLight = lightEl(mid, 1710, DESK - 140, 240, 200, "#9ad8ff", 0.35);
  // ---------------------------------------------------------------- gaming chair + its RGB rim
  const chairG = g(near, chair("gaming"));
  const rim = mk("path", { d: "M 770 860 L 760 380 Q 760 280 820 262 Q 960 222 1100 262 Q 1160 280 1160 380 L 1150 860", fill: "none", stroke: "#ff4fd8", "stroke-width": 5, opacity: 0.8 }, near);
  const dark = mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "#05020a", opacity: 0 }, back);

  // ---------------------------------------------------------------- front: desk with an RGB edge, mug, potion can, plush
  const desk = g(front);
  let d = deskTop("#2a1e30", "#6a5a7a", "#1a1220", { grain: false });
  d += shadow(960, DESK + 8, 320, 16, 0.7);
  d += `${shadow(380, DESK + 3, 50, 8, 0.85)}<g transform="translate(380 ${DESK})"><path d="M -34 0 L -36 -76 L 36 -76 L 34 0 Z" fill="#f2ecff" stroke="${LINE}" stroke-width="3.5"/><path d="M -34 0 L -36 -76 L 36 -76 L 34 0 Z" fill="url(#kCyl)" opacity=".6"/>
    <path d="M 34 -60 Q 62 -56 58 -34 Q 54 -16 34 -18" fill="none" stroke="${LINE}" stroke-width="11"/><path d="M 34 -60 Q 62 -56 58 -34 Q 54 -16 34 -18" fill="none" stroke="#f2ecff" stroke-width="5"/>
    <ellipse cy="-76" rx="36" ry="8" fill="#5a3420" stroke="${LINE}" stroke-width="3"/><path d="M -10 -40 C 4 -30 6 -24 -10 -14 C -26 -24 -24 -30 -10 -40 Z" fill="#9a6cf0"/></g>
    ${shadow(1500, DESK + 2, 36, 6, 0.85)}<g transform="translate(1500 ${DESK})"><rect x="-22" y="-86" width="44" height="86" rx="8" fill="#ff4fd8" stroke="${LINE}" stroke-width="3.5"/><rect x="-22" y="-86" width="44" height="86" rx="8" fill="url(#kCyl)"/>
      <rect x="-22" y="-60" width="44" height="30" fill="#1a1230" opacity=".7"/><path d="M -6 -56 L 4 -46 L -2 -46 L 6 -34" stroke="#ffd23a" stroke-width="3.5" fill="none"/><ellipse cy="-86" rx="22" ry="6" fill="#c8cede" stroke="${LINE}" stroke-width="3"/></g>
    ${shadow(1720, DESK + 3, 80, 10, 0.85)}<g transform="translate(1720 ${DESK})"><path d="M -60 0 Q -70 -90 0 -96 Q 70 -90 60 0 Z" fill="#7ac8ff" stroke="${LINE}" stroke-width="4"/><path d="M -60 0 Q -70 -90 0 -96 Q 70 -90 60 0 Z" fill="url(#kCyl)" opacity=".5"/>
      <circle cx="-20" cy="-52" r="7" fill="${LINE}"/><circle cx="20" cy="-52" r="7" fill="${LINE}"/><circle cx="-23" cy="-55" r="2.5" fill="#fff"/><circle cx="17" cy="-55" r="2.5" fill="#fff"/><path d="M -8 -36 q 8 8 16 0" stroke="${LINE}" stroke-width="3.5" fill="none"/>
      <path d="M -30 -92 L -20 -118 L -8 -94 M 30 -92 L 20 -118 L 8 -94" fill="#7ac8ff" stroke="${LINE}" stroke-width="3"/></g>`;
  const deskStatic = g(desk, d);
  const edge = mk("rect", { x: -80, y: DESK + 40, width: 2080, height: 6, fill: "#ff4fd8" }, desk);
  const steam = [0, 1].map((i) => mk("path", { d: "M 0 0 q 10 -16 0 -32 q -10 -16 0 -32", fill: "none", stroke: "#fff", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, desk));
  const screen = dynLight(fx, "dnScreen", 960, 520, 420, 330, 0.2);    // the game's light on the slime's face
  const frontFx = g(front);
  const darkF = mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "#05020a", opacity: 0 }, front);
  mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "url(#kVig)" }, front);

  // ---------------------------------------------------------------- behaviour
  const MODES = ["rainbow", "purple", "red", "ocean", "off"];
  const S = { time: "", mode: 0, ggT: -99, catT: -99, nextCat: 60 + r() * 60, lit: true, light: 1, flick: 0 };
  function cmd(name) {
    const t = performance.now() / 1000;
    if (name === "rgb") { S.mode = (S.mode + 1) % MODES.length; api.sfx("pop"); }
    else if (name === "gg") { S.ggT = t; api.sfx("sparkle"); api.react("starstruck", 2.5); api.burst && api.burst("confetti"); }
    else if (name === "cat") { if (t - S.catT > 5) { S.catT = t; } }
    else if (name === "lights") { S.lit = !S.lit; api.sfx(S.lit ? "pop" : "whoosh"); }
  }
  function ledColor(t, i) {
    const m = MODES[S.mode];
    if (m === "rainbow") return hsl(t * 60 + i * 50);
    if (m === "purple") return hsl(275 + Math.sin(t * 1.5 + i) * 15, 80, 62);
    if (m === "red") return hsl(350 + Math.sin(t * 2 + i) * 10, 90, 58);
    if (m === "ocean") return hsl(190 + Math.sin(t * 1.2 + i) * 25, 85, 60);
    return "#000000";
  }
  function update(t, dt, px, py, time) {
    if (time !== S.time) { S.time = time; sky.set(time); if (art.sky) { art.sky.set(time); if (art.view) art.view.setAttribute("href", `${art.dir}view_${time === "dusk" ? "dusk" : "day"}.png`); art.skyG.style.display = time === "night" ? "none" : ""; } winLight.setAttribute("opacity", { day: 0.4, dusk: 0.3, night: 0.2 }[time]); }
    sky.update(t, dt); if (art.sky) art.sky.update(t, dt);
    tf(far, `translate(${f1(px * 10)} ${f1(py * 5)})`); tf(mid, `translate(${f1(px * 20)} ${f1(py * 8)})`);
    tf(near, `translate(${f1(px * 28)} ${f1(py * 10)})`); tf(desk, `translate(${f1(-px * 14)} ${f1(-py * 3)})`);
    const on = MODES[S.mode] !== "off";
    const c0 = ledColor(t, 0);
    led.setAttribute("fill", on ? c0 : "#2a2030"); rim.setAttribute("stroke", on ? ledColor(t, 2) : "#2a2030"); edge.setAttribute("fill", on ? ledColor(t, 1) : "#2a2030");
    ledLights.forEach((l, i) => { l.setColor(ledColor(t, i)); l.setAttribute("opacity", on ? 0.45 : 0); });
    screen.setColor(hsl(200 + Math.sin(t * 0.7) * 60 + Math.sin(t * 2.3) * 20, 80, 65));
    screen.setAttribute("opacity", f2(0.16 + Math.sin(t * 3.1) * 0.03 + (Math.random() < 0.02 ? 0.06 : 0)));
    // neon sign: steady, flickers now and then, goes wild on !gg
    const gg = t - S.ggT < 3;
    if (Math.random() < 0.004) S.flick = t;
    const nOn = gg ? (Math.sin(t * 30) > 0 ? 1 : 0.3) : (t - S.flick < 0.25 ? (Math.sin(t * 60) > 0 ? 1 : 0.2) : 1);
    neonLayers.forEach((l, i) => l.setAttribute("opacity", f2([0.12, 0.25, 0.9, 1][i] * nOn)));
    neonLight.setAttribute("opacity", f2(0.35 * nOn * (gg ? 1.6 : 1)));
    tf(neon, `translate(${P0.neon[0]} ${P0.neon[1]}) scale(${f2(P0.neon[2] * (gg ? 1 + Math.sin(t * 12) * 0.05 : 1))})`);
    for (const b of bulbs) b.el.setAttribute("opacity", f2(0.6 + Math.sin(t * 2.2 + b.ph * 3) * 0.4));
    fridgeLight.setAttribute("opacity", f2(0.3 + Math.sin(t * 0.8) * 0.04));
    // room light switch
    S.light += ((S.lit ? 1 : 0.45) - S.light) * Math.min(1, dt * 4);
    dark.setAttribute("opacity", f2((1 - S.light) * 1.1)); darkF.setAttribute("opacity", f2((1 - S.light) * 0.8));
    room.slimeLight = 0.75 + S.light * 0.25;
    // mug steam
    steam.forEach((s, i) => { const k = (t * 0.45 + i / 2) % 1; tf(s, `translate(${P0.steam[0] + i * 14} ${f1(P0.steam[1] - k * 60)}) scale(${f2(0.5 + k * 0.5)})`); s.setAttribute("opacity", f2(Math.sin(Math.PI * k) * 0.4)); });
    // cat: sleeps (breathing), wakes up on !cat or every few minutes
    if (t > S.nextCat) { S.catT = t; S.nextCat = t + 90 + Math.random() * 90; }
    const ck = (t - S.catT) / 3.2, awake = ck >= 0 && ck <= 1;
    tf(cat, `translate(${P0.cat[0]} ${P0.cat[1]}) scale(${f2(1 + Math.sin(t * 1.6) * 0.02)} ${f2(1 + Math.sin(t * 1.6) * 0.04)})`);
    tf(catHead, `translate(-56 ${f1(-10 - (awake ? Math.sin(Math.PI * ck) * 24 : 0))}) rotate(${f1(awake ? Math.sin(t * 4) * 8 : 0)})`);
    catHead.querySelector(".sl").setAttribute("opacity", awake ? 0 : 1); catHead.querySelector(".aw").setAttribute("opacity", awake ? 1 : 0);
    meow.setAttribute("opacity", awake && ck > 0.2 && ck < 0.7 ? 1 : 0);
    if (art.cats) { art.cats[0].style.display = awake ? "none" : ""; art.cats[1].style.display = awake ? "" : "none"; }
    if (awake && !S.meowed && ck > 0.2) { S.meowed = true; api.sfx("boop"); } else if (!awake) S.meowed = false;
  }
  // ---------------------------------------------------------------- painted art (rooms/art/den/*.png)
  const art = { dir: "rooms/art/den/", has: {} };
  loadArt(art, ["back_night", "back_day", "seat", "chair", "front", "cat_sleep", "cat_awake", "view_day", "view_dusk"]).then(() => {
    if (!art.has.back_night && !art.has.back_day) return;
    [...far.children].forEach((c) => c.style.display = "none");
    far.prepend(mk("image", { href: art.dir + (art.has.back_night ? "back_night.png" : "back_day.png"), x: -24, y: -14, width: 1968, height: 1107, preserveAspectRatio: "none" }));
    art.skyG = g(far);                            // day / dusk seen through the painted porthole (the painting itself is night)
    art.skyG.innerHTML = '<clipPath id="dnPort"><ellipse cx="1686" cy="452" rx="107" ry="145"/></clipPath>';
    art.sky = skyKit(g(art.skyG, "", { "clip-path": "url(#dnPort)" }), { x: 1560, y: 290, w: 250, h: 330 }, rng(5), { mountains: true, castle: true, clouds: 3, cloudScale: 0.5 });
    if (art.has.view_day && art.has.view_dusk) {            // painted valley behind the glass
      art.view = mk("image", { x: 1579, y: 307, width: 214, height: 290, preserveAspectRatio: "none", "clip-path": "url(#dnPort)" }, art.skyG);
      g(art.skyG, '<ellipse cx="1686" cy="452" rx="107" ry="145" fill="url(#dnGlass)"/>');
      art.skyG.insertAdjacentHTML("afterbegin", '<linearGradient id="dnGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0c30" stop-opacity=".35"/></linearGradient>');
    }
    g(art.skyG, '<rect x="1663" y="310" width="25" height="286" fill="#6b4338" stroke="#2a1418" stroke-width="3"/><ellipse cx="1686" cy="452" rx="107" ry="145" fill="none" stroke="#2a1418" stroke-width="4"/>');
    S.time = "";
    for (const el of [shelvesG, neonFrame, wireG, bedG, fridgeG, rim]) el.style.display = "none";
    bulbs.forEach((b) => b.el.style.display = "none");
    led.style.display = "none"; P0.neon = [471, 285, 0.75]; neonLight.setAttribute("cx", 485); neonLight.setAttribute("cy", 290);   // neon sign on the painted board
    fridgeLight.setAttribute("cx", 1790); fridgeLight.setAttribute("cy", 820);
    if (art.has.cat_sleep && art.has.cat_awake) {
      [...cat.children].forEach((c) => c.style.display = "none");
      art.cats = [mk("image", { href: art.dir + "cat_sleep.png", x: -112, y: -149, width: 224, height: 149 }, cat),
                  mk("image", { href: art.dir + "cat_awake.png", x: -122, y: -175, width: 244, height: 175 }, cat)];
      P0.cat = [300, 840]; tf(meow, "translate(330 650)");
    }
    if (art.has.chair) {                                    // the slime sits on the gaming chair's cushion (seat line 636 in the image)
      [...chairG.children].forEach((c) => c.style.display = "none");
      seatArt(chairG, art.dir + "chair.png", 636, 790, 1.05);
      chairG.insertAdjacentHTML("beforeend", shadow(960, 792, 240, 16, 0.6));
    } else if (art.has.seat) seatImage(chairG, art.dir + "seat.png", [601, 116, 1320, 1080], 230, 660);
    if (art.has.front) {
      deskStatic.style.display = "none";
      desk.prepend(mk("image", { href: art.dir + "front.png", x: 0, y: 103, width: 1920, height: 1080 }));
      edge.setAttribute("y", 1000); P0.steam = [150, 845];
    }
  });
  const room = { update, cmd, slimeLight: 1, slimeFilter: "", hand: null };
  return room;
}
