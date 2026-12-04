// 🗝️ Dungeon - torch-lit stone vault: barred cell behind the slime, chains, barrels, a treasure hoard, dripping water.
import { DESK, LINE, f1, f2, clamp, lerp, ease, rng, mk, g, tf, flick, lightEl, shadow, FLAME, wobble, Embers, stoneWall, chair, deskTop, loadArt, seatImage, seatArt } from "../scene_kit.js";

export const meta = { id: "dungeon", emoji: "🗝️", name: "Dungeon", reading: false, gaming: false, seat: { y: 800 },
  cmds: [["torch", "🔥", "Torches"], ["chest", "💰", "Treasure"], ["rat", "🐀", "Rat"], ["eyes", "👀", "Eyes"]] };

export function build(back, front, api, fx) {
  const r = rng(21);
  const ARCH = "M 740 860 L 740 330 Q 740 172 960 150 Q 1180 172 1180 330 L 1180 860 Z";
  back.querySelector("defs").insertAdjacentHTML("beforeend", `
    <radialGradient id="dgCell" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#1a1424"/><stop offset="1" stop-color="#050308"/></radialGradient>
    <linearGradient id="dgBarrel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2212"/><stop offset=".35" stop-color="#8a5a30"/><stop offset=".55" stop-color="#7a4c26"/><stop offset="1" stop-color="#2a180c"/></linearGradient>
    <linearGradient id="dgIron" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1820"/><stop offset=".4" stop-color="#5a5868"/><stop offset="1" stop-color="#14121a"/></linearGradient>
    <linearGradient id="dgStain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <clipPath id="dgArchClip"><path d="${ARCH}"/></clipPath>`);
  const far = g(back), mid = g(back), near = g(back);

  // ---------------------------------------------------------------- walls, ceiling beams, water stains, cell
  let w = stoneWall(r, -60, -60, 1990, DESK + 80, 150, 76, ["#4a4458", "#433d52", "#4f4860", "#3e384c", "#46404f"], { cracks: true, moss: true, mortar: "#0c0810" });
  for (let i = 0; i < 9; i++) { const x = r() * 1920; w += `<rect x="${f1(x)}" y="40" width="${f1(14 + r() * 30)}" height="${f1(200 + r() * 400)}" fill="url(#dgStain)" opacity=".7"/>`; }
  w += `<path d="${ARCH}" fill="url(#dgCell)"/>`;
  g(far, w);
  const eyes = g(far, `<g class="e"><ellipse cx="-22" rx="11" ry="7" fill="#ffd23a"/><ellipse cx="22" rx="11" ry="7" fill="#ffd23a"/><ellipse cx="-22" rx="3" ry="6" fill="#2a0a00"/><ellipse cx="22" rx="3" ry="6" fill="#2a0a00"/></g>`, { transform: "translate(870 470)", opacity: 0 });
  lightEl(eyes, 0, 0, 70, 40, "#ffcc33", 0.6);
  let bars = "";
  for (let x = 766; x < 1170; x += 42) bars += `<rect x="${x - 6}" y="140" width="12" height="720" fill="url(#dgIron)" stroke="#06040a" stroke-width="2"/>`;
  bars += `<rect x="730" y="410" width="460" height="16" fill="url(#dgIron)" stroke="#06040a" stroke-width="2"/><rect x="730" y="640" width="460" height="16" fill="url(#dgIron)" stroke="#06040a" stroke-width="2"/>`;
  for (let x = 766; x < 1170; x += 42) bars += `<circle cx="${x}" cy="418" r="5" fill="#6a6878"/><circle cx="${x}" cy="648" r="5" fill="#6a6878"/>`;
  g(far, `<g clip-path="url(#dgArchClip)">${bars}</g>
    <path d="${ARCH}" fill="none" stroke="#0c0810" stroke-width="58"/><path d="${ARCH}" fill="none" stroke="#5a5368" stroke-width="46" stroke-dasharray="54 7"/>
    <path d="${ARCH}" fill="none" stroke="#fff" stroke-width="4" opacity=".1" transform="translate(-4 -4)"/>`);
  let beams = `<rect x="-60" y="-60" width="2040" height="120" fill="#24160e"/>`;
  for (let x = -40; x < 1960; x += 330) beams += `<rect x="${x}" y="-60" width="70" height="150" fill="#3a2414" stroke="${LINE}" stroke-width="4"/><rect x="${x}" y="-60" width="70" height="150" fill="url(#kCyl)"/>`;
  beams += `<rect x="-60" y="44" width="2040" height="40" fill="#4a2e1a" stroke="${LINE}" stroke-width="4"/><rect x="-60" y="44" width="2040" height="12" fill="#fff" opacity=".08"/><rect x="-60" y="84" width="2040" height="60" fill="url(#kTop)"/>`;
  // cobwebs
  const web = (x, y, sx) => { let s = `<g transform="translate(${x} ${y}) scale(${sx} 1)" stroke="#d8d0e8" stroke-width="1.6" fill="none" opacity=".45">`; for (let a = 0; a <= 90; a += 18) { const rad = a * Math.PI / 180; s += `<line x1="0" y1="0" x2="${f1(Math.cos(rad) * 170)}" y2="${f1(Math.sin(rad) * 170)}"/>`; } for (let k = 40; k < 170; k += 34) s += `<path d="M ${k} 0 Q ${f1(k * 0.75)} ${f1(k * 0.3)} ${f1(k * 0.7)} ${f1(k * 0.7)} Q ${f1(k * 0.3)} ${f1(k * 0.75)} 0 ${k}"/>`; return s + "</g>"; };
  g(far, beams + web(0, 84, 1) + web(1920, 84, -1));

  // ---------------------------------------------------------------- torches with real light on the walls
  const torches = [[520, 400], [1400, 400]].map(([x, y], i) => {
    const pool = lightEl(mid, x, y - 40, 470, 420, "#ff9a3a", 0.55);
    g(mid, `<path d="M ${x - 26} ${y + 40} L ${x + 26} ${y + 40} L ${x + 14} ${y + 62} L ${x - 14} ${y + 62} Z" fill="url(#dgIron)" stroke="${LINE}" stroke-width="3"/>
      <rect x="${x - 6}" y="${y + 60}" width="12" height="34" fill="url(#dgIron)" stroke="${LINE}" stroke-width="2.5"/><rect x="${x - 40}" y="${y + 86}" width="80" height="12" rx="4" fill="url(#dgIron)" stroke="${LINE}" stroke-width="2.5"/>
      <path d="M ${x - 12} ${y + 44} L ${x - 16} ${y - 6} L ${x + 16} ${y - 6} L ${x + 12} ${y + 44} Z" fill="#6a4020" stroke="${LINE}" stroke-width="3"/><path d="M ${x - 16} ${y - 6} h 32 v 12 h -32 Z" fill="#2a1a0a"/>`);
    const holder = g(mid, FLAME, { transform: `translate(${x} ${y - 6}) scale(2.2)` });
    const embers = new Embers(mid, x, y - 40, 12);
    return { pool, holder, fl: holder.firstChild, embers, ph: i * 2.7 };
  });

  // ---------------------------------------------------------------- chains
  const chains = [380, 1560].map((x, i) => {
    let s = "";
    for (let k = 0; k < 11; k++) s += k % 2 ? `<rect x="-4" y="${k * 24}" width="8" height="30" rx="4" fill="#5a5868" stroke="${LINE}" stroke-width="2.5"/>` : `<ellipse cy="${k * 24 + 14}" rx="11" ry="17" fill="none" stroke="${LINE}" stroke-width="8"/><ellipse cy="${k * 24 + 14}" rx="11" ry="17" fill="none" stroke="#6e6c7c" stroke-width="4"/>`;
    s += `<path d="M -20 270 q 20 34 40 0" fill="none" stroke="${LINE}" stroke-width="10"/><path d="M -20 270 q 20 34 40 0" fill="none" stroke="#6e6c7c" stroke-width="5"/>`;
    return { el: g(mid, s), x, ph: i * 1.9 };
  });

  // ---------------------------------------------------------------- barrels + crate (left), treasure hoard + chest (right)
  const barrel = (x, wd, h) => `${shadow(x + wd / 2, DESK, wd * 0.7, 16, 0.85)}<path d="M ${x} ${DESK} Q ${x - 14} ${DESK - h / 2} ${x} ${DESK - h} L ${x + wd} ${DESK - h} Q ${x + wd + 14} ${DESK - h / 2} ${x + wd} ${DESK} Z" fill="url(#dgBarrel)" stroke="${LINE}" stroke-width="4"/>
    ${[0.2, 0.4, 0.6, 0.8].map((k) => `<path d="M ${f1(x + wd * k)} ${DESK} Q ${f1(x + wd * k + (k - 0.5) * 16)} ${DESK - h / 2} ${f1(x + wd * k)} ${DESK - h}" stroke="#2a180c" stroke-width="2.5" fill="none" opacity=".6"/>`).join("")}
    ${[0.12, 0.85].map((k) => `<path d="M ${f1(x - (k > 0.5 ? 6 : 4))} ${f1(DESK - h * k)} Q ${x + wd / 2} ${f1(DESK - h * k + 10)} ${f1(x + wd + (k > 0.5 ? 6 : 4))} ${f1(DESK - h * k)}" stroke="#1a1820" stroke-width="13" fill="none"/><path d="M ${f1(x - 4)} ${f1(DESK - h * k - 3)} Q ${x + wd / 2} ${f1(DESK - h * k + 7)} ${f1(x + wd + 4)} ${f1(DESK - h * k - 3)}" stroke="#7a7888" stroke-width="3" fill="none"/>`).join("")}
    <ellipse cx="${x + wd / 2}" cy="${DESK - h}" rx="${wd / 2}" ry="12" fill="#5a3a1e" stroke="${LINE}" stroke-width="3.5"/>`;
  let left = barrel(70, 160, 220) + barrel(250, 150, 200);
  left += `${shadow(160, DESK - 220, 90, 10, 0.6)}<g transform="translate(95 ${DESK - 222})"><rect width="140" height="110" y="-110" fill="#7a5030" stroke="${LINE}" stroke-width="4"/><rect width="140" height="110" y="-110" fill="url(#kBevel)"/>
    <path d="M 0 -110 L 140 0 M 140 -110 L 0 0" stroke="#4a2e18" stroke-width="12"/><rect width="140" height="110" y="-110" fill="none" stroke="#4a2e18" stroke-width="10"/><rect width="140" height="110" y="-110" fill="none" stroke="${LINE}" stroke-width="4"/></g>`;
  g(mid, left);
  // gold hoard
  let gold = shadow(1700, DESK, 260, 24, 0.9);
  for (let i = 0; i < 70; i++) {
    const a = r(), x = 1480 + a * 420, hump = Math.sin(a * Math.PI) * 110, y = DESK - r() * hump;
    gold += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="13" ry="7" fill="url(#kGold)" stroke="#5a3a0a" stroke-width="1.5" transform="rotate(${f1(r() * 50 - 25)} ${f1(x)} ${f1(y)})"/>`;
  }
  for (let i = 0; i < 6; i++) gold += `<path d="M ${f1(1500 + r() * 380)} ${f1(DESK - r() * 70)} l 10 -14 l 10 14 l -10 12 Z" fill="${["#5fd6ff", "#ff5f8a", "#7aff9a"][i % 3]}" stroke="${LINE}" stroke-width="2"/>`;
  g(mid, gold);
  const sparkles = [];
  for (let i = 0; i < 8; i++) sparkles.push({ el: g(mid, `<path d="M 0 -10 L 3 -3 L 10 0 L 3 3 L 0 10 L -3 3 L -10 0 L -3 -3 Z" fill="#fff8d0"/>`), x: 1500 + r() * 380, y: DESK - 10 - r() * 90, ph: r() * 6 });
  // chest
  const cx = 1700, cy = DESK - 70;
  g(mid, `${shadow(cx, DESK - 64, 140, 14, 0.7)}<rect x="${cx - 110}" y="${cy - 90}" width="220" height="100" rx="6" fill="#7a4524" stroke="${LINE}" stroke-width="4"/><rect x="${cx - 110}" y="${cy - 90}" width="220" height="100" rx="6" fill="url(#kBevel)"/>
    <rect x="${cx - 110}" y="${cy - 90}" width="220" height="100" rx="6" fill="url(#kCyl)" opacity=".5"/>
    <rect x="${cx - 90}" y="${cy - 90}" width="18" height="100" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/><rect x="${cx + 72}" y="${cy - 90}" width="18" height="100" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/>`);
  const glowIn = lightEl(mid, cx, cy - 100, 180, 140, "#ffd76a", 0);
  const lid = g(mid, `<path d="M ${-110} 0 L ${-110} -40 Q 0 -100 110 -40 L 110 0 Z" fill="#8a5230" stroke="${LINE}" stroke-width="4"/><path d="M -110 -40 Q 0 -100 110 -40 L 110 -28 Q 0 -86 -110 -28 Z" fill="#fff" opacity=".12"/>
    <path d="M -90 0 L -90 -52 M 90 0 L 90 -52" stroke="#d8aa4a" stroke-width="16"/><rect x="-16" y="-14" width="32" height="34" rx="5" fill="url(#kGold)" stroke="${LINE}" stroke-width="3"/><circle cy="2" r="5" fill="${LINE}"/>`, { transform: `translate(${cx} ${cy - 90})` });
  const coins = g(mid);

  // ---------------------------------------------------------------- the slime's rickety chair
  const chairG = g(near, chair("rough"));
  const drips = [], dripG = g(back);
  const darkness = mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "#05020a", opacity: 0.12 }, back);

  // ---------------------------------------------------------------- front: rough wooden table
  const desk = g(front);
  let d = deskTop("#5a3a22", "#9a6a40", "#2e1c10");
  for (let x = -40; x < 1960; x += 180) d += `<line x1="${x}" y1="${DESK}" x2="${x - 6}" y2="${DESK + 44}" stroke="${LINE}" stroke-width="3" opacity=".7"/>`;
  for (let y = DESK + 60; y < 1080; y += 62) d += `<rect x="-80" y="${y}" width="2080" height="56" fill="#3a2414" stroke="${LINE}" stroke-width="3"/><rect x="-80" y="${y}" width="2080" height="10" fill="#fff" opacity=".05"/>`;
  for (let x = 60; x < 1920; x += 300) for (let y = DESK + 88; y < 1080; y += 62) d += `<circle cx="${x}" cy="${y}" r="4.5" fill="#7a7888" stroke="${LINE}" stroke-width="1.5"/>`;
  d += shadow(960, DESK + 8, 300, 16, 0.8);
  // lantern
  d += `${shadow(300, DESK + 4, 70, 10, 0.85)}<g transform="translate(300 ${DESK})"><rect x="-34" y="-12" width="68" height="12" rx="3" fill="url(#dgIron)" stroke="${LINE}" stroke-width="3"/>
    <path d="M -28 -12 L -28 -96 L 28 -96 L 28 -12" fill="#ffcf7a" fill-opacity=".35" stroke="${LINE}" stroke-width="3.5"/>
    <path d="M -28 -96 L 0 -122 L 28 -96 Z" fill="url(#dgIron)" stroke="${LINE}" stroke-width="3"/><path d="M -10 -122 Q 0 -146 10 -122" fill="none" stroke="${LINE}" stroke-width="5"/>
    <line x1="0" y1="-12" x2="0" y2="-96" stroke="${LINE}" stroke-width="3"/></g>`;
  // tankard, dice, dagger, map
  d += `${shadow(520, DESK + 3, 50, 8, 0.8)}<g transform="translate(520 ${DESK})"><path d="M -30 0 L -26 -78 L 26 -78 L 30 0 Z" fill="#8a8898" stroke="${LINE}" stroke-width="3.5"/><path d="M -30 0 L -26 -78 L 26 -78 L 30 0 Z" fill="url(#kCyl)"/>
    <path d="M 28 -62 Q 58 -56 52 -32 Q 48 -16 30 -18" fill="none" stroke="${LINE}" stroke-width="10"/><path d="M 28 -62 Q 58 -56 52 -32 Q 48 -16 30 -18" fill="none" stroke="#8a8898" stroke-width="5"/>
    <ellipse cy="-80" rx="30" ry="9" fill="#f4e8c8" stroke="${LINE}" stroke-width="3"/><path d="M -26 -18 h 52 M -27 -56 h 54" stroke="${LINE}" stroke-width="3" opacity=".5"/></g>
    ${shadow(1390, DESK + 2, 60, 6, 0.8)}<g transform="translate(1370 ${DESK - 30})"><rect width="30" height="30" rx="6" fill="#f2ece0" stroke="${LINE}" stroke-width="3"/><circle cx="9" cy="9" r="3" fill="${LINE}"/><circle cx="21" cy="21" r="3" fill="${LINE}"/><circle cx="15" cy="15" r="3" fill="${LINE}"/></g>
    <g transform="translate(1410 ${DESK - 26}) rotate(12)"><rect width="26" height="26" rx="5" fill="#e8414f" stroke="${LINE}" stroke-width="3"/><circle cx="8" cy="8" r="2.6" fill="#fff"/><circle cx="18" cy="18" r="2.6" fill="#fff"/></g>
    <g transform="translate(1560 ${DESK + 6}) rotate(-8)"><path d="M -8 0 L 0 -120 L 8 0 Z" fill="#c8cede" stroke="${LINE}" stroke-width="3"/><path d="M 0 -116 L 0 -6" stroke="#fff" stroke-width="2" opacity=".6"/>
      <rect x="-26" y="-8" width="52" height="10" rx="4" fill="url(#kGold)" stroke="${LINE}" stroke-width="2.5"/></g>
    ${shadow(1750, DESK + 4, 120, 10, 0.7)}<g transform="translate(1750 ${DESK})"><path d="M -110 -4 L 100 -4 L 110 -22 L -100 -22 Z" fill="#e8d4a4" stroke="${LINE}" stroke-width="3"/>
      <path d="M -80 -10 q 30 -8 50 0 t 50 -2 M 20 -16 l 8 6 l 8 -6 M 44 -12 l 6 -6" stroke="#8a5a30" stroke-width="2.5" fill="none" stroke-dasharray="6 4"/><path d="M 60 -14 l 6 -4 l 6 4 l -6 4 Z" fill="#e8414f"/>
      <ellipse cx="-108" cy="-12" rx="12" ry="12" fill="#d8c494" stroke="${LINE}" stroke-width="3"/></g>`;
  const deskStatic = g(desk, d);
  const lantern = g(desk, FLAME, { transform: `translate(300 ${DESK - 24}) scale(1.4)` });
  const lanternLight = lightEl(desk, 300, DESK - 60, 300, 220, "#ffa64a", 0.55);
  const rat = g(front, `<path d="M -36 -6 Q -70 -2 -86 -18" stroke="#c08a8a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cy="-14" rx="38" ry="16" fill="#7a7480" stroke="${LINE}" stroke-width="3"/><ellipse cx="34" cy="-18" rx="18" ry="12" fill="#7a7480" stroke="${LINE}" stroke-width="3"/>
    <circle cx="28" cy="-30" r="8" fill="#c8a0a8" stroke="${LINE}" stroke-width="2.5"/><circle cx="42" cy="-21" r="2.6" fill="${LINE}"/><circle cx="52" cy="-16" r="3" fill="#ff9aaa"/>
    <g class="lg"><line x1="-20" y1="-2" x2="-26" y2="4" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="-2" x2="26" y2="4" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/></g>`, { opacity: 0 });
  mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "url(#kVig)" }, front);

  // ---------------------------------------------------------------- behaviour
  const S = { flare: -99, chestT: -99, ratT: -99, nextRat: 40 + r() * 40, eyesT: -99, nextEyes: 25 + r() * 30, nextDrip: 1 };
  function cmd(name) {
    const t = performance.now() / 1000;
    if (name === "torch" || name === "torches" || name === "fire") { S.flare = t; api.sfx("whoosh"); api.react("surprised", 1.2); }
    else if (name === "chest" || name === "treasure" || name === "gold") {
      if (t - S.chestT < 4) return;
      S.chestT = t; api.sfx("chime"); api.react("starstruck", 3);
      coins.innerHTML = "";
      S.coins = [];
      for (let i = 0; i < 22; i++) S.coins.push({ el: g(coins, `<ellipse rx="11" ry="11" fill="url(#kGold)" stroke="#5a3a0a" stroke-width="2"/><path d="M -4 -4 L 4 4" stroke="#fff8d0" stroke-width="2"/>`), vx: (Math.random() - 0.5) * 520, vy: -420 - Math.random() * 380, x: S.coinAt ? S.coinAt[0] : cx, y: S.coinAt ? S.coinAt[1] : cy - 90, t0: t + i * 0.04 });
    } else if (name === "rat") { if (t - S.ratT > 4) { S.ratT = t; api.sfx("boop"); } }
    else if (name === "eyes" || name === "gate") { S.eyesT = t; api.react("shocked", 2); api.sfx("bonk"); }
  }
  function update(t, dt, px, py) {
    tf(far, `translate(${f1(px * 10)} ${f1(py * 5)})`); tf(mid, `translate(${f1(px * 20)} ${f1(py * 8)})`);
    tf(near, `translate(${f1(px * 30)} ${f1(py * 10)})`); tf(desk, `translate(${f1(-px * 14)} ${f1(-py * 3)})`);
    const fl = t - S.flare < 2.5 ? 1 + Math.sin(Math.PI * Math.min(1, (t - S.flare) / 2.5)) * 0.9 : 1;
    let lightSum = 0;
    for (const tc of torches) {
      const k = flick(t, tc.ph);
      lightSum += k;
      tc.pool.setAttribute("opacity", f2(0.55 * k * Math.min(1.6, fl)));
      tf(tc.pool, `scale(1)`);
      wobble(tc.fl, t, tc.ph, fl);
      tc.embers.update(t, dt, fl);
    }
    lanternLight.setAttribute("opacity", f2(0.55 * flick(t, 9)));
    wobble(lantern.firstChild, t, 9);
    room.slimeLight = 0.9 + (lightSum / 2 - 0.86) * 0.6 + (fl - 1) * 0.08;
    darkness.setAttribute("opacity", f2(0.14 - (fl - 1) * 0.1));
    for (const c of chains) tf(c.el, `translate(${c.x} 84) rotate(${f1(Math.sin(t * 0.8 + c.ph) * 2.5)})`);
    for (const s of sparkles) { const k = (Math.sin(t * 1.7 + s.ph * 3) + 1) / 2; tf(s.el, `translate(${f1(s.x)} ${f1(s.y)}) scale(${f2(Math.pow(k, 6))})`); }
    // eyes in the cell
    if (t > S.nextEyes) { S.eyesT = t; S.nextEyes = t + 40 + Math.random() * 50; }
    const ek = (t - S.eyesT) / 3;
    if (ek >= 0 && ek <= 1) {
      eyes.setAttribute("opacity", f2(Math.min(1, ek * 6, (1 - ek) * 6)));
      const blink = (ek > 0.45 && ek < 0.5) ? 0.1 : 1;
      tf(eyes.firstChild, `scale(1 ${blink})`);
      tf(eyes, `translate(${f1((S.eyeAt ? S.eyeAt[0] : 870) + Math.sin(ek * 4) * 30)} ${S.eyeAt ? S.eyeAt[1] : 470})`);
    } else eyes.setAttribute("opacity", 0);
    // chest
    const ck = t - S.chestT;
    const open = ck < 0.4 ? ease(ck / 0.4) : ck < 4 ? 1 : Math.max(0, 1 - (ck - 4) / 0.5);
    tf(lid, `translate(${cx} ${cy - 90}) translate(0 ${f1(-open * 10)}) scale(1 ${f2(1 - open * 1.7)})`);
    glowIn.setAttribute("opacity", f2(open * 0.8 * flick(t, 4)));
    if (S.coins) {
      for (const c of S.coins) {
        const tt = t - c.t0;
        if (tt < 0) { c.el.setAttribute("opacity", 0); continue; }
        const x = c.x + c.vx * tt, y = Math.min(DESK - 6, c.y + c.vy * tt + 900 * tt * tt);
        tf(c.el, `translate(${f1(x)} ${f1(y)}) scale(${f2(Math.abs(Math.cos(tt * 10)) * 0.8 + 0.2)} 1)`);
        c.el.setAttribute("opacity", f2(clamp(5 - tt * 1.5, 0, 1)));
      }
      if (ck > 4.5) { coins.innerHTML = ""; S.coins = null; }
    }
    // rat scurries along the table
    if (t > S.nextRat) { S.ratT = t; S.nextRat = t + 50 + Math.random() * 60; }
    const rk = (t - S.ratT) / 2.6;
    if (rk >= 0 && rk <= 1) {
      rat.setAttribute("opacity", 1);
      tf(rat, `translate(${f1(lerp(-120, 2040, rk))} ${f1(DESK + 6 - Math.abs(Math.sin(t * 22)) * 4)})`);
      tf(rat.querySelector(".lg"), `skewX(${f1(Math.sin(t * 30) * 25)})`);
    } else rat.setAttribute("opacity", 0);
    // drips from the ceiling
    if (t > S.nextDrip) {
      S.nextDrip = t + 0.8 + Math.random() * 1.8;
      const x = 560 + Math.random() * 800;
      drips.push({ x, t0: t, el: mk("ellipse", { rx: 3, ry: 5, fill: "#9ab8d8", opacity: 0.8 }, dripG), ring: mk("ellipse", { rx: 2, ry: 1, fill: "none", stroke: "#9ab8d8", "stroke-width": 2, opacity: 0 }, dripG) });
    }
    for (let i = drips.length - 1; i >= 0; i--) {
      const dr = drips[i], tt = t - dr.t0, y = 100 + 700 * tt * tt;
      if (y < DESK - 4) { dr.el.setAttribute("cx", f1(dr.x)); dr.el.setAttribute("cy", f1(y)); }
      else {
        dr.el.setAttribute("opacity", 0);
        const rk2 = (tt - Math.sqrt((DESK - 104) / 700)) / 0.5;
        dr.ring.setAttribute("cx", f1(dr.x)); dr.ring.setAttribute("cy", DESK - 2);
        dr.ring.setAttribute("rx", f1(4 + rk2 * 26)); dr.ring.setAttribute("ry", f1(1 + rk2 * 5)); dr.ring.setAttribute("opacity", f2(Math.max(0, 0.7 - rk2 * 0.7)));
        if (rk2 > 1) { dr.el.remove(); dr.ring.remove(); drips.splice(i, 1); }
      }
    }
  }
  // ---------------------------------------------------------------- painted art (rooms/art/dungeon/*.png)
  const art = { dir: "rooms/art/dungeon/", has: {} };
  loadArt(art, ["back_day", "seat", "chair", "front"]).then(() => {
    if (!art.has.back_day) return;
    [...far.children].forEach((c) => { if (c !== eyes) c.style.display = "none"; });
    far.prepend(mk("image", { href: art.dir + "back_day.png", x: -24, y: -14, width: 1968, height: 1107, preserveAspectRatio: "none" }));
    S.eyeAt = [955, 357];                                                     // inside the painted cell
    const keep = new Set([glowIn, coins]);
    torches.forEach((tc) => { keep.add(tc.pool); keep.add(tc.holder); tc.embers.list.forEach((e) => keep.add(e.el)); });
    sparkles.forEach((sp) => sp.el.style.display = "none");
    [...mid.children].forEach((c) => { if (!keep.has(c)) c.style.display = "none"; });
    [[547, 418], [1374, 418]].forEach(([x, y], i) => {                         // fire on the painted torches
      const tc = torches[i];
      tf(tc.holder, `translate(${x} ${y}) scale(2.2)`); tc.pool.setAttribute("cx", x); tc.pool.setAttribute("cy", y - 30);
      tc.embers.list.forEach((e) => { e.sx = x; e.sy = y - 34; });
    });
    glowIn.setAttribute("cx", 1700); glowIn.setAttribute("cy", 820); S.coinAt = [1700, 830];
    if (art.has.chair) {                                    // the slime sits on this chair's plank seat (seat line 610 in the image)
      [...chairG.children].forEach((c) => c.style.display = "none");
      seatArt(chairG, art.dir + "chair.png", 610, 800, 1.0);
      chairG.insertAdjacentHTML("beforeend", shadow(960, 802, 240, 16, 0.6));
    } else if (art.has.seat) seatImage(chairG, art.dir + "seat.png", [598, 36, 1320, 1080]);
    if (art.has.front) {
      deskStatic.style.display = "none";
      desk.prepend(mk("image", { href: art.dir + "front.png", width: 1920, height: 1080, transform: "translate(960 842) scale(.76 .9) translate(-960 -561)" }));
      tf(lantern, "translate(534 812) scale(1)"); lanternLight.setAttribute("cx", 534); lanternLight.setAttribute("cy", 790);
    }
  });
  const room = { update, cmd, slimeLight: 1, slimeFilter: "sepia(.18) saturate(1.05)", hand: null };
  return room;
}
