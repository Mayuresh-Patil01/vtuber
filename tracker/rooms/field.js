// 🌄 Fantasy Field - a picnic on a hilltop: floating islands with waterfalls, a far castle, big swaying trees, butterflies.
import { W, DESK, LINE, f1, f2, clamp, lerp, rng, mk, g, tf, lightEl, shadow, skyKit, TIMES, chair, tintEl, hexMix, loadArt, seatImage, Drifters } from "../scene_kit.js";

// No chair, no table: the slime sits on a picnic mat on the grass (seat line y 930).
export const meta = { id: "field", emoji: "🌄", name: "Fantasy Field", reading: false, gaming: false, seat: { y: 930 },
  cmds: [["rain", "🌧️", "Rain"], ["rainbow", "🌈", "Rainbow"], ["wind", "🍃", "Wind"], ["bunny", "🐰", "Bunny"], ["butterflies", "🦋", "Butterflies"]] };

export function build(back, front, api, fx) {
  const r = rng(55);
  back.querySelector("defs").insertAdjacentHTML("beforeend", `
    <linearGradient id="fdHill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd06a"/><stop offset="1" stop-color="#4f9a46"/></linearGradient>
    <linearGradient id="fdHill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc45a"/><stop offset="1" stop-color="#3a7a3a"/></linearGradient>
    <linearGradient id="fdHill3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ab84e"/><stop offset="1" stop-color="#2f6a30"/></linearGradient>
    <linearGradient id="fdRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7a90"/><stop offset="1" stop-color="#3a3048"/></linearGradient>
    <linearGradient id="fdBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2414"/><stop offset=".4" stop-color="#7a5030"/><stop offset="1" stop-color="#2a180c"/></linearGradient>
    <radialGradient id="fdLeaf" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#9ee07a"/><stop offset=".6" stop-color="#4f9a46"/><stop offset="1" stop-color="#2a5a2a"/></radialGradient>
    <linearGradient id="fdFall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8f4ff" stop-opacity=".9"/><stop offset="1" stop-color="#d8f4ff" stop-opacity="0"/></linearGradient>`);
  const skyL = g(back), farL = g(back), midL = g(back), nearL = g(back);

  // ---------------------------------------------------------------- sky + rainbow + far mountains
  const sky = skyKit(skyL, { x: -60, y: -60, w: 2040, h: 760 }, r, { clouds: 8, cloudScale: 1.8, sunX: 0.78, moonX: 0.8 });
  const rainbow = g(skyL, ["#ff5f5f", "#ffa64a", "#ffe14a", "#6ad26a", "#4fa8ff", "#7a6aff", "#c07aff"].map((c, i) => `<path d="M ${300 + i * 16} 760 A ${660 - i * 16} ${520 - i * 14} 0 0 1 ${1620 - i * 16} 760" fill="none" stroke="${c}" stroke-width="16" opacity=".55"/>`).join(""), { opacity: 0 });
  const mtnPaths = [
    mk("path", { d: "M -60 700 L -60 430 L 140 300 L 300 390 L 470 250 L 640 380 L 820 290 L 1000 400 L 1180 270 L 1380 380 L 1560 240 L 1740 360 L 1980 300 L 1980 700 Z" }, farL),
  ];
  let snow = "";
  for (const [x, y] of [[140, 300], [470, 250], [820, 290], [1180, 270], [1560, 240]]) snow += `<path d="M ${x} ${y} L ${x - 40} ${y + 32} L ${x - 18} ${y + 26} L ${x} ${y + 40} L ${x + 18} ${y + 26} L ${x + 40} ${y + 32} Z" fill="#fff" opacity=".85"/>`;
  g(farL, snow);
  const haze = mk("rect", { x: -60, y: 300, width: 2040, height: 420, fill: "url(#kBot)", opacity: 0 }, farL);
  // floating islands with waterfalls
  const islands = [[420, 230, 1], [1500, 170, 0.8], [1080, 120, 0.45]].map(([x, y, s], i) => {
    const el = g(farL, `<path d="M -120 0 Q -100 60 -40 120 Q -10 170 0 210 Q 20 150 60 110 Q 110 60 120 0 Z" fill="url(#fdRock)" stroke="${LINE}" stroke-width="4"/>
      <path d="M -60 40 L -40 90 M 30 50 L 20 110 M 70 30 L 80 70" stroke="#000" stroke-width="3" opacity=".25"/>
      <ellipse rx="124" ry="22" fill="#6ab84e" stroke="${LINE}" stroke-width="4"/><ellipse cx="-20" cy="-6" rx="80" ry="10" fill="#9ee07a" opacity=".6"/>
      <rect x="-48" y="-62" width="12" height="54" fill="url(#fdBark)" stroke="${LINE}" stroke-width="2.5"/><circle cx="-42" cy="-76" r="34" fill="url(#fdLeaf)" stroke="${LINE}" stroke-width="3"/>
      <path d="M 40 -6 L 52 -40 L 64 -6 Z" fill="#9a8ab0" stroke="${LINE}" stroke-width="2.5"/>
      <rect x="96" y="6" width="16" height="230" fill="url(#fdFall)"/><path class="wf" d="M 100 10 V 230 M 108 10 V 230" stroke="#fff" stroke-width="3" stroke-dasharray="10 16" opacity=".8"/>`);
    return { el, x, y, s, ph: i * 2 };
  });
  // castle on a hill
  const castleCol = ["#c8c0d8", "#6a4ab0"];
  g(midL, `<path d="M 1160 700 Q 1330 560 1520 600 Q 1640 630 1720 700 Z" fill="url(#fdHill1)"/>
    <g transform="translate(1340 590)">${[[-60, -80, 30], [-20, -120, 34], [30, -90, 30], [70, -60, 24]].map(([x, h, w]) => `<rect x="${x}" y="${h}" width="${w}" height="${-h}" fill="${castleCol[0]}" stroke="${LINE}" stroke-width="3"/><rect x="${x}" y="${h}" width="${w}" height="${-h}" fill="url(#kCyl)" opacity=".6"/>
      <path d="M ${x - 6} ${h} L ${x + w / 2} ${h - 44} L ${x + w + 6} ${h} Z" fill="${castleCol[1]}" stroke="${LINE}" stroke-width="3"/><rect x="${x + w / 2 - 4}" y="${h + 16}" width="8" height="14" rx="4" fill="#3a2a5a"/>`).join("")}
      <rect x="-50" y="-40" width="120" height="40" fill="${castleCol[0]}" stroke="${LINE}" stroke-width="3"/><path d="M -2 0 v -26 q 8 -12 16 0 v 26 Z" fill="#3a2a5a"/></g>`);
  const flags = [[-3, -164], [47, -134], [-43, -124]].map(([x, y]) => mk("path", { fill: "#e8414f", stroke: LINE, "stroke-width": 2 }, midL)).map((el, i) => ({ el, x: 1340 + [-3, 47, -43][i] + 17, y: 590 + [-164, -134, -124][i] }));
  // rolling hills with a winding path and little trees
  const hills = [
    mk("path", { d: "M -60 760 L -60 620 Q 300 540 640 610 Q 900 660 1200 600 Q 1600 520 1980 610 L 1980 760 Z", fill: "url(#fdHill1)", stroke: LINE, "stroke-width": 3 }, midL),
    mk("path", { d: "M -60 860 L -60 690 Q 400 630 800 700 Q 1200 760 1600 680 Q 1800 650 1980 690 L 1980 860 Z", fill: "url(#fdHill2)", stroke: LINE, "stroke-width": 3 }, midL),
  ];
  let tiny = `<path d="M 900 860 Q 860 780 960 740 Q 1060 700 1000 650 Q 960 620 1010 600" fill="none" stroke="#e8d8a8" stroke-width="34" stroke-linecap="round" opacity=".85"/>
    <path d="M 900 860 Q 860 780 960 740 Q 1060 700 1000 650 Q 960 620 1010 600" fill="none" stroke="#000" stroke-width="34" stroke-linecap="round" opacity=".08" transform="translate(4 4)"/>`;
  for (const [x, y, s] of [[180, 600, 0.6], [260, 615, 0.45], [700, 630, 0.5], [1640, 590, 0.55], [1760, 610, 0.4], [520, 690, 0.7], [1420, 690, 0.65]])
    tiny += `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 0, 50, 10, 0.5)}<rect x="-8" y="-60" width="16" height="60" fill="url(#fdBark)" stroke="${LINE}" stroke-width="3"/><circle cy="-90" r="50" fill="url(#fdLeaf)" stroke="${LINE}" stroke-width="4"/><circle cx="-24" cy="-70" r="30" fill="url(#fdLeaf)" stroke="${LINE}" stroke-width="4"/></g>`;
  g(midL, tiny);
  const bunny = g(midL, `${shadow(0, 0, 26, 5, 0.5)}<g class="b"><ellipse cy="-18" rx="22" ry="16" fill="#fff" stroke="${LINE}" stroke-width="3"/><circle cx="18" cy="-30" r="12" fill="#fff" stroke="${LINE}" stroke-width="3"/>
    <ellipse cx="16" cy="-54" rx="5" ry="16" fill="#fff" stroke="${LINE}" stroke-width="3"/><ellipse cx="24" cy="-52" rx="5" ry="15" fill="#fff" stroke="${LINE}" stroke-width="3" transform="rotate(14 24 -52)"/><circle cx="22" cy="-32" r="2.5" fill="${LINE}"/><circle cx="-22" cy="-20" r="7" fill="#fff" stroke="${LINE}" stroke-width="2.5"/></g>`, { opacity: 0 });
  // big framing trees
  const tree = (x, flip) => {
    let s = `<g transform="translate(${x} 0) scale(${flip ? -1 : 1} 1)"><path d="M -60 ${DESK + 40} Q -40 600 -30 360 Q -20 260 20 200 L 50 210 Q 30 300 40 420 Q 60 640 80 ${DESK + 40} Z" fill="url(#fdBark)" stroke="${LINE}" stroke-width="5"/>
      <path d="M -20 700 q 10 -60 0 -120 M 20 600 q -10 -50 10 -110 M 0 450 q 8 -40 0 -80" stroke="#000" stroke-width="4" fill="none" opacity=".3"/>
      <path d="M 30 330 Q 120 280 200 300" stroke="${LINE}" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M 30 330 Q 120 280 200 300" stroke="#6a4428" stroke-width="14" fill="none" stroke-linecap="round"/></g>`;
    return s;
  };
  const treesG = g(nearL, tree(110, false) + tree(1810, true));
  const canopies = [[110, 1], [1810, -1]].map(([x, dir], i) => {
    let s = "";
    for (const [cx, cy, rr] of [[0, 120, 160], [-110, 190, 120], [120, 170, 130], [200, 260, 100], [-40, 260, 110], [60, 40, 110], [-150, 90, 90]])
      s += `<circle cx="${cx * dir}" cy="${cy}" r="${rr}" fill="url(#fdLeaf)" stroke="${LINE}" stroke-width="5"/>`;
    for (let k = 0; k < 14; k++) s += `<ellipse cx="${f1((r() * 360 - 180) * dir)}" cy="${f1(r() * 300)}" rx="14" ry="8" fill="#c8f0a0" opacity=".4" transform="rotate(${f1(r() * 180)})"/>`;
    return { el: g(nearL, s), x, ph: i * 1.7 };
  });
  // grass behind the table
  const grassG = [0, 1, 2].map(() => g(nearL));
  for (let i = 0; i < 260; i++) {
    const x = r() * 2000 - 40, h = 26 + r() * 40, c = ["#4f9a46", "#6ab84e", "#3a7a3a", "#8fd06a"][Math.floor(r() * 4)];
    mk("path", { d: `M ${f1(x - 5)} ${DESK + 4} Q ${f1(x)} ${f1(DESK - h * 0.6)} ${f1(x + (r() - 0.5) * 14)} ${f1(DESK - h)} Q ${f1(x + 3)} ${f1(DESK - h * 0.5)} ${f1(x + 5)} ${DESK + 4} Z`, fill: c }, grassG[i % 3]);
  }
  let flowers = "";
  for (let i = 0; i < 40; i++) { const x = r() * 1920, y = DESK - 10 - r() * 40, c = ["#ff7aa8", "#ffe14a", "#fff", "#b07aff", "#ff8a4a"][i % 5]; flowers += `<g transform="translate(${f1(x)} ${f1(y)})"><circle r="7" fill="${c}" stroke="${LINE}" stroke-width="1.5"/><circle r="3" fill="#ffd23a"/></g>`; }
  g(grassG[2], flowers);
  const chairG = g(nearL, chair("rustic"));
  const tintB = tintEl(back);
  const life = g(back);

  // ---------------------------------------------------------------- front: picnic table with a checked cloth
  front.querySelector("defs").insertAdjacentHTML("beforeend", `<pattern id="fdCheck" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#fff6ee"/><rect width="30" height="60" fill="#e8414f" opacity=".75"/><rect width="60" height="30" fill="#e8414f" opacity=".75"/></pattern>`);
  const desk = g(front);
  let d = `<rect x="-80" y="${DESK}" width="2080" height="46" fill="url(#fdCheck)"/><rect x="-80" y="${DESK}" width="2080" height="46" fill="url(#kBot)" opacity=".6"/>
    <path d="M -80 ${DESK + 44} L 2000 ${DESK + 44} L 2000 ${DESK + 150} ${Array.from({ length: 22 }, (_, i) => `Q ${f1(1950 - i * 96)} ${DESK + 176} ${f1(1904 - i * 96)} ${DESK + 150}`).join(" ")} L -80 ${DESK + 150} Z" fill="url(#fdCheck)" stroke="${LINE}" stroke-width="3"/>
    <rect x="-80" y="${DESK + 44}" width="2080" height="120" fill="url(#kBot)"/><rect x="-80" y="${DESK + 40}" width="2080" height="7" fill="${LINE}" opacity=".5"/>
    <rect x="-80" y="${DESK + 160}" width="2080" height="140" fill="#6a4a2a"/><rect x="-80" y="${DESK + 160}" width="2080" height="140" fill="url(#kBot)"/>`;
  d += shadow(960, DESK + 8, 300, 16, 0.6);
  d += `${shadow(300, DESK + 4, 150, 12, 0.7)}<g transform="translate(300 ${DESK})"><path d="M -110 0 L -96 -90 L 96 -90 L 110 0 Z" fill="#c8945a" stroke="${LINE}" stroke-width="4"/>
    ${[0, 1, 2, 3].map((k) => `<path d="M ${-104 + k * 2} ${-20 - k * 22} H ${104 - k * 2}" stroke="#8a5a30" stroke-width="4"/>`).join("")}${[-70, -35, 0, 35, 70].map((x) => `<path d="M ${x} 0 L ${x * 0.9} -90" stroke="#8a5a30" stroke-width="3"/>`).join("")}
    <path d="M -96 -90 Q 0 -190 96 -90" fill="none" stroke="${LINE}" stroke-width="14"/><path d="M -96 -90 Q 0 -190 96 -90" fill="none" stroke="#c8945a" stroke-width="8"/>
    <path d="M -96 -90 L 96 -90 L 80 -110 L -80 -110 Z" fill="#e8414f" stroke="${LINE}" stroke-width="3"/><circle cx="-40" cy="-112" r="18" fill="#e8414f" stroke="${LINE}" stroke-width="3"/><circle cx="-46" cy="-118" r="5" fill="#fff" opacity=".5"/></g>`;
  d += `${shadow(1460, DESK + 4, 110, 10, 0.7)}<g transform="translate(1460 ${DESK})"><path d="M -60 0 Q -80 -70 0 -80 Q 80 -70 60 0 Z" fill="#fff" stroke="${LINE}" stroke-width="4"/><path d="M -60 0 Q -80 -70 0 -80 Q 80 -70 60 0 Z" fill="url(#kCyl)" opacity=".5"/>
    <path d="M -40 -40 q 10 -10 20 0 t 20 0 t 20 0" stroke="#7aa8ff" stroke-width="5" fill="none"/><path d="M 60 -50 Q 110 -70 104 -90" stroke="${LINE}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M 60 -50 Q 110 -70 104 -90" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M -64 -50 Q -96 -40 -80 -14" stroke="${LINE}" stroke-width="10" fill="none"/><ellipse cy="-82" rx="30" ry="8" fill="#fff" stroke="${LINE}" stroke-width="3"/><circle cy="-94" r="8" fill="#7aa8ff" stroke="${LINE}" stroke-width="2.5"/></g>
    ${shadow(1600, DESK + 2, 40, 6, 0.7)}<g transform="translate(1600 ${DESK})"><path d="M -26 0 L -30 -40 L 30 -40 L 26 0 Z" fill="#fff" stroke="${LINE}" stroke-width="3.5"/><path d="M 28 -32 q 18 4 4 22" stroke="${LINE}" stroke-width="5" fill="none"/><ellipse cy="-40" rx="30" ry="7" fill="#c8742a" stroke="${LINE}" stroke-width="3"/></g>
    ${shadow(1760, DESK + 2, 50, 7, 0.7)}<g transform="translate(1760 ${DESK})"><path d="M -30 0 Q -40 -60 -18 -70 L 18 -70 Q 40 -60 30 0 Z" fill="#a8e0ff" fill-opacity=".55" stroke="${LINE}" stroke-width="3.5"/>
      ${[[-30, -150, "#ff7aa8"], [0, -170, "#ffe14a"], [30, -146, "#b07aff"], [-10, -128, "#fff"]].map(([x, y, c]) => `<path d="M 0 -60 Q ${x / 2} ${(y - 60) / 2} ${x} ${y}" stroke="#3a7a3a" stroke-width="4" fill="none"/><circle cx="${x}" cy="${y}" r="16" fill="${c}" stroke="${LINE}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="6" fill="#ffd23a"/>`).join("")}</g>`;
  const deskStatic = g(desk, d);
  const frontGrass = g(front);
  for (let i = 0; i < 120; i++) { const x = r() * 2000 - 40, h = 30 + r() * 60; mk("path", { d: `M ${f1(x - 6)} 1090 Q ${f1(x)} ${f1(1080 - h * 0.6)} ${f1(x + (r() - 0.5) * 20)} ${f1(1080 - h)} Q ${f1(x + 3)} ${f1(1080 - h * 0.5)} ${f1(x + 6)} 1090 Z`, fill: ["#3a7a3a", "#4f9a46", "#2f6a30"][i % 3] }, frontGrass); }
  const frontFx = g(fx);
  const tintF = tintEl(front);
  mk("rect", { x: -80, y: -80, width: 2080, height: 1240, fill: "url(#kVig)", opacity: 0.7 }, front);

  // ---------------------------------------------------------------- behaviour
  const S = { time: "", rainT: -99, bowT: -99, windT: -99, bunnyT: -99, nextBunny: 30 + r() * 40, flies: [], rain: [], drift: [], birdsT: 5 };
  const flyColors = ["#ff7aa8", "#ffd23a", "#7ac8ff", "#c07aff", "#ff9a4a"];
  function addFly(n, dur) {
    for (let i = 0; i < n; i++) {
      const c = flyColors[Math.floor(Math.random() * flyColors.length)];
      S.flies.push({ el: g(frontFx, `<g class="w"><ellipse cx="-8" cy="-4" rx="9" ry="12" fill="${c}" stroke="${LINE}" stroke-width="2"/><ellipse cx="8" cy="-4" rx="9" ry="12" fill="${c}" stroke="${LINE}" stroke-width="2"/></g><ellipse rx="2.5" ry="8" fill="${LINE}"/>`),
        cx: 300 + Math.random() * 1320, cy: 250 + Math.random() * 450, ph: Math.random() * 6, sp: 0.4 + Math.random() * 0.5, until: dur ? performance.now() / 1000 + dur : 1e12 });
    }
  }
  addFly(3);
  const fireflies = [];
  for (let i = 0; i < 26; i++) fireflies.push({ el: mk("circle", { r: 3, fill: "#f4ff9a" }, life), x: r() * 1920, y: 400 + r() * 420, ph: r() * 6 });
  const birds = g(back, [0, 1, 2, 3].map((i) => `<path d="M ${i * 40} ${i % 2 * 16} q 10 -10 20 0 q 10 -10 20 0" stroke="${LINE}" stroke-width="3" fill="none"/>`).join(""), { opacity: 0 });
  function setTime(m) {
    S.time = m; sky.set(m);
    const P = TIMES[m];
    mtnPaths[0].setAttribute("fill", P.far);
    for (const tnt of [tintB, tintF]) { tnt.setAttribute("fill", P.tint[0]); tnt.setAttribute("opacity", art.on ? 0 : f2(P.tint[1] * (tnt === tintF ? 0.7 : 1))); }
    if (art.on) {                         // painted plates carry their own light; just shade the cut-out layers to match
      art.back.setAttribute("href", art.dir + (art.has[m] ? `back_${m}.png` : "back_day.png"));
      const flt = { day: "", dusk: "sepia(.35) saturate(1.15) brightness(.88) hue-rotate(-8deg)", night: "brightness(.5) saturate(.75) hue-rotate(12deg)" }[m];
      for (const el of [nearL, desk]) el.style.filter = flt;
    }
    haze.setAttribute("opacity", m === "day" ? 0 : 0.4);
    room.slimeFilter = P.slime;
  }
  function cmd(name) {
    const t = performance.now() / 1000;
    if (name === "rain") { S.rainT = t; api.sfx("whoosh"); api.react("shocked", 1.5); }
    else if (name === "rainbow") { S.bowT = t; api.sfx("sparkle"); api.react("starstruck", 2.5); }
    else if (name === "wind" || name === "gust") {
      S.windT = t; api.sfx("whoosh"); api.react("surprised", 1.2);
      for (let i = 0; i < 34; i++) S.drift.push({ el: mk("ellipse", { rx: 9, ry: 5, fill: ["#ff7aa8", "#8fd06a", "#ffe14a", "#c8f0a0"][i % 4], stroke: LINE, "stroke-width": 1.2 }, frontFx), x: -100 - Math.random() * 900, y: 150 + Math.random() * 650, v: 700 + Math.random() * 500, ph: Math.random() * 6 });
    } else if (name === "bunny") S.bunnyT = t;
    else if (name === "butterflies" || name === "butterfly") {
      if (art.flySprites) {                          // a whole swarm of painted butterflies for 20 s
        if (S.swarm) S.swarm.d.items.forEach((i) => i.el.remove());
        S.swarm = { until: t + 20, d: new Drifters({ dir: art.dir, sprites: art.flySprites, n: 14, kind: "butterfly", area: [200, 200, 1720, 820], size: [30, 70], back: midL, fx: frontFx, frontShare: 0.35, avoid: [700, 560, 1220, 940] }) };
      } else addFly(10, 20);
      api.react("love", 2); api.sfx("sparkle");
    }
  }
  function update(t, dt, px, py, time) {
    if (time !== S.time) setTime(time);
    tf(skyL, `translate(${f1(px * 4)} ${f1(py * 2)})`); tf(farL, `translate(${f1(px * 9)} ${f1(py * 4)})`);
    tf(midL, `translate(${f1(px * 18)} ${f1(py * 7)})`); tf(nearL, `translate(${f1(px * 30)} ${f1(py * 10)})`);
    tf(desk, `translate(${f1(-px * 14)} ${f1(-py * 3)})`); tf(frontGrass, `translate(${f1(-px * 24)} ${f1(-py * 4)})`);
    const rk = t - S.rainT, raining = rk < 25, wk = t - S.windT, wind = wk < 5 ? Math.sin(Math.PI * wk / 5) : 0;
    sky.update(t, dt, raining ? 1 : wind);
    for (const is of islands) { tf(is.el, `translate(${is.x} ${f1(is.y + Math.sin(t * 0.5 + is.ph) * 10)}) scale(${is.s})`); is.el.querySelector(".wf").setAttribute("stroke-dashoffset", f1(-t * 60)); }
    for (const f of flags) { const w = Math.sin(t * 5 + f.x) * 4 * (1 + wind * 2); f.el.setAttribute("d", `M ${f.x} ${f.y} L ${f1(f.x + 26)} ${f1(f.y + 6 + w)} L ${f.x} ${f.y + 14} Z`); }
    const sway = 1 + wind * 5;
    if (art.trees) tf(art.trees, `translate(0 1080) skewX(${f1(Math.sin(t * 0.8) * 0.8 * sway + wind * 3)}) translate(0 -1080)`);
    for (const c of canopies) tf(c.el, `translate(${c.x} 0) rotate(${f1(Math.sin(t * 0.8 + c.ph) * 1.2 * sway)} 0 320)`);
    grassG.forEach((gg, i) => tf(gg, `translate(0 ${DESK}) skewX(${f1(Math.sin(t * 1.4 + i * 1.3) * 6 * sway + wind * 18)}) translate(0 ${-DESK})`));
    // rainbow + rain
    const bk = t - S.bowT;
    rainbow.setAttribute("opacity", f2(bk < 20 ? Math.min(1, bk / 1.5, (20 - bk) / 2) : 0));
    if (raining) {
      while (S.rain.length < 90) S.rain.push({ el: mk("line", { stroke: "#cfe4ff", "stroke-width": 2.5, "stroke-linecap": "round", opacity: 0.55 }, frontFx), x: Math.random() * 2100 - 100, y: Math.random() * -1100, v: 1300 + Math.random() * 500 });
    }
    S.rain = S.rain.filter((d) => {
      d.y += d.v * dt; d.x -= d.v * dt * 0.15;
      if (d.y > 1080) { if (!raining) { d.el.remove(); return false; } d.y = -40; d.x = Math.random() * 2100 - 100; }
      d.el.setAttribute("x1", f1(d.x)); d.el.setAttribute("y1", f1(d.y)); d.el.setAttribute("x2", f1(d.x - 8)); d.el.setAttribute("y2", f1(d.y + 34));
      return true;
    });
    const gloom = raining ? Math.min(1, rk / 2, (25 - rk) / 2) : 0;
    const P = TIMES[S.time];
    tintB.setAttribute("opacity", f2(Math.min(0.75, (art.on ? 0 : P.tint[1]) + gloom * 0.35)));
    if (gloom > 0) tintB.setAttribute("fill", hexMix(P.tint[0] === "#000000" ? "#6a7088" : P.tint[0], "#5a6078", gloom));
    else tintB.setAttribute("fill", P.tint[0]);
    room.slimeLight = 1 - gloom * 0.12;
    // drifting petals in the wind
    S.drift = S.drift.filter((p) => { p.x += p.v * dt; p.y += Math.sin(t * 3 + p.ph) * 60 * dt; p.el.setAttribute("cx", f1(p.x)); p.el.setAttribute("cy", f1(p.y)); p.el.setAttribute("transform", `rotate(${f1(t * 300 + p.ph * 50)} ${f1(p.x)} ${f1(p.y)})`); if (p.x > 2050) { p.el.remove(); return false; } return true; });
    // butterflies
    if (art.flies) art.flies.update(t, dt, wind);
    if (S.swarm) { S.swarm.d.update(t, dt, wind); if (performance.now() / 1000 > S.swarm.until) { S.swarm.d.items.forEach((i) => i.el.remove()); S.swarm = null; } }
    S.flies = S.flies.filter((b) => {
      if (t > b.until) { b.cy -= 200 * dt; if (b.cy < -60) { b.el.remove(); return false; } }
      const x = b.cx + Math.sin(t * b.sp + b.ph) * 260 + Math.sin(t * b.sp * 2.3 + b.ph) * 60 + wind * 300;
      const y = b.cy + Math.sin(t * b.sp * 1.7 + b.ph * 2) * 90;
      tf(b.el, `translate(${f1(x)} ${f1(y)}) rotate(${f1(Math.sin(t * 2 + b.ph) * 20)})`);
      tf(b.el.querySelector(".w"), `scale(${f2(0.25 + Math.abs(Math.sin(t * 14 + b.ph)) * 0.75)} 1)`);
      return true;
    });
    // fireflies at night
    const night = S.time === "night" ? 1 : S.time === "dusk" ? 0.4 : 0;
    for (const f of fireflies) { f.el.setAttribute("cx", f1(f.x + Math.sin(t * 0.6 + f.ph) * 40)); f.el.setAttribute("cy", f1(f.y + Math.sin(t * 0.9 + f.ph * 2) * 25)); f.el.setAttribute("opacity", f2(night * Math.max(0, Math.sin(t * 2 + f.ph * 3)))); }
    // birds now and then in the day
    if (t > S.birdsT) { S.birdsT = t + 25 + Math.random() * 25; S.birdT0 = t; S.birdY = 120 + Math.random() * 200; }
    const bk2 = (t - (S.birdT0 || -99)) / 14;
    if (bk2 >= 0 && bk2 <= 1 && S.time !== "night") { birds.setAttribute("opacity", 0.7); tf(birds, `translate(${f1(lerp(-200, 2100, bk2))} ${f1(S.birdY + Math.sin(t * 2) * 8)}) scale(${f2(0.9 + Math.sin(t * 9) * 0.1)} 1)`); } else birds.setAttribute("opacity", 0);
    // bunny hops across the hill
    if (t > S.nextBunny) { S.bunnyT = t; S.nextBunny = t + 50 + Math.random() * 50; }
    const nk = (t - S.bunnyT) / 7;
    if (nk >= 0 && nk <= 1 && art.bunny) {
      // 14 hops along the near grass, in front of the mat; the 4th landing (by the cookies) is a longer sit to look around
      bunny.setAttribute("opacity", 1);
      const q = nk < 0.24 ? nk / 0.24 * 4 : nk < 0.44 ? 4 : 4 + (nk - 0.44) / 0.56 * 10, n = Math.floor(q), fr = q - n;
      const air = clamp((fr - 0.3) / 0.7, 0, 1), h = Math.sin(Math.PI * air), go = n + air, x = lerp(1990, -70, go / 14);
      const up = h > 0.12;
      tf(bunny, `translate(${f1(x)} 1066) scale(-1.4 1.4)`);
      const squash = fr < 0.3 && q !== 4 ? Math.sin(fr / 0.3 * Math.PI) * 0.1 : 0;
      tf(bunny.querySelector(".b"), `translate(0 ${f1(-h * 34)}) rotate(${f1(up ? lerp(-16, 16, air) : 0)} 0 -30) scale(${f2(1 + squash * 0.6)} ${f2(1 - squash)})`);
      art.bunny.sit.setAttribute("opacity", up ? 0 : 1); art.bunny.hop.setAttribute("opacity", up ? 1 : 0);
    } else if (nk >= 0 && nk <= 1) {
      bunny.setAttribute("opacity", 1);
      const x = lerp(1900, 20, nk), hop = Math.abs(Math.sin(t * 6)) * 26;
      tf(bunny, `translate(${f1(x)} ${f1(748 - (x > 300 && x < 1620 ? 30 : 0))}) scale(-1 1)`);
      tf(bunny.querySelector(".b"), `translate(0 ${f1(-hop)})`);
    } else bunny.setAttribute("opacity", 0);
  }
  // ---------------------------------------------------------------- painted art (rooms/art/field/*.png)
  const art = { on: false, dir: "rooms/art/field/", has: {} };
  const MAT = { y: 930, s: 0.75, seat: 680 };          // mat.png: the point where the slime sits (image y) -> screen y
  // the picnic mat the slime sits on (a drawn one until rooms/art/field/mat.png exists)
  function drawnMat(parent) {
    const q = (u, v) => [lerp(lerp(600, 1320, u), lerp(380, 1540, u), v), lerp(872, 1062, v)];   // back edge narrow, front edge wide
    let m = shadow(960, 1000, 640, 90, 0.35), N = 9, M = 5;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const p = [q(i / N, j / M), q((i + 1) / N, j / M), q((i + 1) / N, (j + 1) / M), q(i / N, (j + 1) / M)];
      m += `<polygon points="${p.map((a) => a.map(f1).join(",")).join(" ")}" fill="${(i + j) % 2 ? "#fff6ee" : "#e04a54"}"/>`;
    }
    const c = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)];
    m += `<polygon points="${c.map((a) => a.map(f1).join(",")).join(" ")}" fill="none" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${c.map((a) => a.map(f1).join(",")).join(" ")}" fill="url(#kBot)" opacity=".35"/>`;
    return g(parent, m);
  }
  loadArt(art, ["back_day", "back_dusk", "back_night", "trees", "seat", "front", "mat", "butterflies", "bunny_sit", "bunny_hop"]).then(async () => {
    if (!art.has.back_day) return;
    art.on = true;
    [...skyL.children].forEach((c) => { if (c !== rainbow) c.style.display = "none"; });
    art.back = mk("image", { href: art.dir + "back_day.png", x: -24, y: -14, width: 1968, height: 1107, preserveAspectRatio: "none" });
    skyL.prepend(art.back);
    if (art.has.bunny_sit && art.has.bunny_hop) {      // painted bunny: a sitting and a leaping picture
      const b = bunny.querySelector(".b"); b.innerHTML = "";
      frontFx.appendChild(bunny);
      art.bunny = { sit: mk("image", { href: art.dir + "bunny_sit.png", x: -42, y: -90, width: 84, height: 92 }, b), hop: mk("image", { href: art.dir + "bunny_hop.png", x: -57, y: -64, width: 114, height: 65 }, b) };
    }
    farL.style.display = "none";
    [...midL.children].forEach((c) => { if (c !== bunny) c.style.display = "none"; });
    treesG.style.display = "none"; canopies.forEach((c) => c.el.style.display = "none"); grassG.forEach((gg) => gg.style.display = "none");
    if (art.has.trees) { art.trees = g(nearL); nearL.insertBefore(art.trees, chairG); art.trees.innerHTML = [[0, -640], [960, 640]].map(([x, dx]) => `<svg x="${x + dx}" y="0" width="960" height="1080" viewBox="${x} 0 960 1080"><image href="${art.dir}trees.png" width="1920" height="1080"/></svg>`).join(""); }   // pushed out so the castle and islands stay visible
    // no chair or table here: the slime sits on a picnic mat in the grass
    [...chairG.children].forEach((c) => c.style.display = "none");
    deskStatic.style.display = "none"; frontGrass.style.display = "none";
    art.mat = g(nearL);
    if (art.has.mat) mk("image", { href: art.dir + "mat.png", x: 0, y: 0, width: 1920, height: 1080, transform: `translate(960 ${MAT.y}) scale(${MAT.s}) translate(-960 ${-MAT.seat})` }, art.mat);
    else drawnMat(art.mat);
    art.mat.insertAdjacentHTML("beforeend", shadow(960, 934, 250, 22, 0.5));
    const man = await fetch(art.dir + "sprites.json").then((r) => r.json()).catch(() => null);
    if (man && man.butterflies) {                     // painted butterflies all over the meadow
      S.flies.forEach((b) => b.el.remove()); S.flies = [];
      art.flies = new Drifters({ dir: art.dir, sprites: man.butterflies, n: 9, kind: "butterfly", area: [60, 120, 1860, 900], size: [26, 64], back: midL, fx: frontFx, frontShare: 0.3, avoid: [700, 560, 1220, 940] });
      art.flySprites = man.butterflies;
    }
    S.time = "";
  });
  const room = { update, cmd, slimeLight: 1, slimeFilter: "", hand: null };
  return room;
}
