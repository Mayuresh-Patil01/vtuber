// Purple Slime face tracker  (v5)
import { EYES, EYES_DARK, MASKS, HATS, SIDE, HORNS, HEADSETS, WINGS, halo, HELD, hairShapes, wigShapes, DEFS, yt, shade, EYE_STYLES } from "./accessories.js";
import { PAINTED, onPaintReady, hairPic, haloPic, bodyPic, hatParts, COVER, eyeShapes, EYE_FX, heartEye, THROW_PICS, splatPic, HAND_PICS, setToonArt } from "./painted.js";
import { initScene, setScene, sceneCmd, updateScene, sceneInfo } from "./scene.js";
// Webcam -> MediaPipe Face + Hand Landmarkers -> animates the slime from ../slime_output/layers.json
// URL options:  ?demo  (fake face + hands, no camera)   ?debug  (show values + camera)
//               ?bg=green (solid background for chroma key)   ?mirror=0 (don't mirror)   ?mic=0 (no mic)
//               ?hands=0 (no hand tracking)   ?depth=0 (no move back/forward)

const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const HAND_MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const params = new URLSearchParams(location.search);
const DEMO = params.has("demo");
const PREVIEW = params.has("preview");
const SCENE_MODE = params.has("scene");           // full 1920x1080 page with a room around the slime
let ROOM = null, KBY = 0;                         // KBY: rooms can move the keyboard + mouse further onto their desk                                  // what the current room wants from the slime (reading / gaming)          // studio app preview: no camera, just shows the look
let DEBUG = params.has("debug");
let MIRROR = params.get("mirror") !== "0";
const USE_HANDS = params.get("hands") !== "0";
if (params.get("bg")) document.body.style.background = params.get("bg") === "green" ? "#00ff00" : params.get("bg");

const SVGNS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("slime-stage");
const dbg = document.getElementById("slime-debug");
const errBox = document.getElementById("slime-error");
const video = document.getElementById("slime-cam");

const G = {};   // group name -> <g>
const L = {};   // layer name -> <g>
const ELEMENTS = ["fire", "ice", "water", "earth", "plant", "lightning", "poison", "holy", "demonic", "void"];
// [outer jelly, outline, core] per element (matches tools/make_slime.py)
const PAL = {
  purple: ["#DCC8F7", "#6E44B8", "#A47BE3"], fire: ["#FF6A2B", "#6B1606", "#FFB238"],
  ice: ["#E6F6FF", "#4A90C2", "#A3D8F5"], water: ["#8CD0FF", "#1D5FA8", "#2E86DA"],
  earth: ["#A0805C", "#3E2C1E", "#6E5238"], plant: ["#B5E37E", "#2C661C", "#5BA83A"],
  lightning: ["#FFF3A6", "#946200", "#FFCE2E"], poison: ["#9BE15D", "#2F5F0F", "#74C238"],
  holy: ["#FFFBEA", "#BE9520", "#FFE08A"], demonic: ["#4E0C18", "#120105", "#B5122B"],
  void: ["#6B47A8", "#1A0D2E", "#2A1640"],
};
// per element: body opacity, lava-lamp blob colour, light face lines (for dark bodies)
const EL = {
  purple: { op: 1, blob: "#8E62D6" }, fire: { op: 1, blob: "#FFE38A" }, ice: { op: 0.93, blob: "#7FC4EE" },
  water: { op: 0.8, blob: "#1C6CC4" }, earth: { op: 1, blob: "#56402C", calm: true }, plant: { op: 1, blob: "#438F27" },
  lightning: { op: 1, blob: "#FFB300" }, poison: { op: 0.95, blob: "#5BAA2A" }, holy: { op: 0.97, blob: "#FFD45C" },
  demonic: { op: 1, blob: "#FF2E4D", light: false, darkSclera: true }, void: { op: 1, blob: "#3A2160", light: true },
};

function showError(msg) {
  errBox.style.display = "block";
  errBox.textContent += (errBox.textContent ? "\n" : "") + msg;
  console.error(msg);
}

const vis = (el, on) => { if (el) el.style.display = on ? "" : "none"; };
const tf = (el, t) => { if (el) el.setAttribute("transform", t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const f2 = (v) => v.toFixed(2);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const easeIn = (x) => x * x;
const easeOut = (x) => 1 - (1 - x) * (1 - x);
const easeOutBack = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

// ------------------------------------------------------------------ state
const S = {
  element: "purple", headset: true, keyboard: true, melt: false, mouse: true, bongo: true,
  forced: null,          // forced expression or null = automatic
  autoExpr: true,        // detect expressions from the face
  hands: "auto",         // tentacles: auto | on | off
  gestures: true,        // hand-sign presets
  depth: params.get("depth") !== "0",
  fx: {},                // fx layer name -> expiry time (s)
  micOn: params.get("mic") !== "0", micSens: 1,
};

// saved look + settings (from the server / studio app)
let CFG = {
  element: "purple", headset: true, catEars: false, keyboard: true, mouse: true, bongo: true, hands: "auto",
  gestures: true, depth: true, autoExpr: true, sensitivity: 1, micSens: 1,
  acc: { hat: null, hatColor: "#5B3596", side: null, horns: null, halo: null, eyes: null, mask: null, wings: null,
         hair: null, hairSlimy: true, hairColor: "#7B4FC4", held: null, heldPlace: "desk" },
  autoEmotes: { happy: true, laugh: true, angry: true, surprised: true, shocked: false, sad: false, smug: false,
                suspicious: false, confused: false, kiss: false, puff: true, yawn: true, tongue: false, dizzy: true },
  gestureList: { peace: true, thumbsup: true, middle: true, salute: true },
};

const F = { yaw: 0, pitch: 0, roll: 0, x: 0, gazeX: 0, gazeY: 0, jaw: 0 };
const raw = { found: false, yaw: 0, pitch: 0, roll: 0, x: 0, gazeX: 0, gazeY: 0, jaw: 0, faceW: 0, tongueRG: 0,
              face: { cx: 0.5, top: 0.3, w: 0.2 }, bs: {} };
const CH = ["smile", "smileL", "smileR", "browDown", "browUp", "browOutL", "browOutR", "frown", "pucker", "puff",
            "eyeWide", "squint", "jaw"];
const E = Object.fromEntries([...CH, "tongue"].map((k) => [k, 0]));
const base = { yaw: 0, pitch: 0, roll: 0, x: 0, faceW: 0, tongueRG: 0, ...Object.fromEntries(CH.map((k) => [k, 0])) };
let calib = { n: 0, sum: {} };
let faceFound = false, lastFaceTime = 0, trackerReady = false;

const TENT = {
  L: { e: 0, ev: 0, pts: null, tapY: 0, tapV: 0, el: null },
  R: { e: 0, ev: 0, pts: null, tapY: 0, tapV: 0, el: null },
};
const HANDS = {
  L: { lm: null, last: -99, gesture: "none", gCand: "none", gTime: 0, preset: null, presetT0: 0, holdUntil: 0, show: 0, showV: 0, el: null },
  R: { lm: null, last: -99, gesture: "none", gCand: "none", gTime: 0, preset: null, presetT0: 0, holdUntil: 0, show: 0, showV: 0, el: null },
};

// ------------------------------------------------------------------ art
const SHAPES = {};
const DEF = {};
const BASE_VB = { x: -195, y: -215, w: 390, h: 285 };

function samplePath(d, n) {
  const p = svgEl("path", { d });
  svg.appendChild(p);
  const len = p.getTotalLength();
  const pts = [];
  for (let i = 0; i < n; i++) { const q = p.getPointAtLength((len * i) / n); pts.push([q.x, q.y]); }
  p.remove();
  return pts;
}

async function loadArt() {
  const res = await fetch("../slime_output/layers.json");
  if (!res.ok) throw new Error("Could not load ../slime_output/layers.json (run tools/make_slime.py)");
  const tree = await res.json();
  for (const g of tree) {
    const ge = svgEl("g");
    ge.dataset.group = g.group;
    DEF[g.group] = { outer: [], core: [] };
    for (const l of g.layers) {
      const le = svgEl("g");
      le.innerHTML = l.svg;
      le.dataset.name = l.name;
      if (!l.visible) le.style.display = "none";
      L[l.name] = le;
      ge.appendChild(le);
      const p = le.querySelector("path");
      if (p && /(jelly_outer|outline|melt_outer)$/.test(l.name)) DEF[g.group].outer.push(p);
      if (p && /(jelly_core|melt_core)$/.test(l.name)) DEF[g.group].core.push(p);
      if (p && l.name.endsWith("jelly_core")) le.setAttribute("clip-path", "url(#slimeClip)");   // the core never spills out of the body
    }
    if (!g.visible) ge.style.display = "none";
    G[g.group] = ge;
    svg.appendChild(ge);
  }
  const mouthLayer = (name, html) => { const g = svgEl("g"); g.innerHTML = html; g.style.display = "none"; L.mouth_w.parentNode.insertBefore(g, L.mouth_w); L[name] = g; return g; };
  mouthLayer("mouth_rest", `<path d="M -8.5 -33 Q 0 -29.6 8.5 -33" fill="none" stroke="#2A1640" stroke-width="3" stroke-linecap="round"/>`);
  G.WIDE_TONGUE = mouthLayer("mouth_wide", `<path d="M -27 -41 Q 0 -46 27 -41 Q 32 -8 0 -5 Q -32 -8 -27 -41 Z" fill="#3A1838" stroke="#2A1640" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -23.5 -40.2 Q 0 -44.4 23.5 -40.2 Q 23 -34.5 20 -34 Q 0 -37 -20 -34 Q -23 -34.5 -23.5 -40.2 Z" fill="#fff"/><path class="tg" d="M -18 -15 Q -10 -24 0 -21 Q 10 -24 18 -15 Q 10 -7 0 -6.6 Q -10 -7 -18 -15 Z" fill="#E0567A"/>`).querySelector(".tg");
  if (PAINTED) for (const [side, x] of [["L", -32], ["R", 32]]) {          // heart eyes (love)
    const h = svgEl("g"); h.innerHTML = heartEye(x, -54); h.style.display = "none";
    L[`eye_${side}_star`].parentNode.insertBefore(h, L[`eye_${side}_star`]); L[`eye_${side}_heart`] = h;
  } else for (const side of ["L", "R"]) L[`eye_${side}_heart`] = svgEl("g");
  SHAPES.body = samplePath(L.jelly_outer.querySelector("path").getAttribute("d"), 84);
  // bigger, darker jelly core (less light rim) for a deeper slime look
  SHAPES.core = samplePath(L.jelly_core.querySelector("path").getAttribute("d"), 64).map(([x, y]) => [x * 1.07, -40 + (y + 40) * 1.22]);
  SHAPES.dome = SHAPES.body; SHAPES.domeCore = SHAPES.core;
  // toon body: the classic slime-drop outline (measured: 1.45x wider than tall, widest at 35% of the height,
  // rounded underside, soft narrowing top) - 84 points around the outline, starting at the bottom left
  SHAPES.drop = [[-27.0, 4.0], [-20.2, 4.0], [-13.3, 4.0], [-6.5, 4.0], [0.4, 4.0], [7.2, 4.0], [14.1, 4.0], [21.0, 4.0], [27.8, 3.9], [34.6, 2.9], [41.4, 2.0], [48.2, 1.1], [54.9, -0.1], [61.6, -1.7], [68.2, -3.7], [74.6, -6.1], [80.8, -8.9], [86.9, -12.1], [92.6, -15.9], [97.3, -20.8], [101.2, -26.4], [103.8, -32.7], [105.3, -39.4], [106.0, -46.3], [105.7, -53.1], [104.8, -59.9], [103.4, -66.6], [101.2, -73.1], [98.6, -79.4], [95.2, -85.4], [91.5, -91.2], [87.7, -96.9], [83.7, -102.4], [79.3, -107.7], [74.6, -112.7], [69.6, -117.3], [64.2, -121.6], [58.6, -125.5], [52.6, -128.9], [46.4, -131.7], [39.9, -133.9], [33.3, -135.7], [26.6, -137.4], [19.9, -138.7], [13.2, -139.9], [6.4, -141.0], [-0.4, -141.9], [-7.1, -140.8], [-13.9, -139.8], [-20.7, -138.6], [-27.4, -137.2], [-34.0, -135.5], [-40.6, -133.6], [-47.1, -131.4], [-53.3, -128.5], [-59.2, -125.1], [-64.8, -121.1], [-70.1, -116.8], [-75.1, -112.1], [-79.8, -107.1], [-84.2, -101.8], [-88.2, -96.2], [-91.9, -90.5], [-95.6, -84.7], [-98.9, -78.7], [-101.5, -72.4], [-103.6, -65.9], [-104.9, -59.1], [-105.7, -52.3], [-106.0, -45.5], [-105.1, -38.7], [-103.6, -32.0], [-100.8, -25.8], [-96.8, -20.2], [-92.0, -15.4], [-86.2, -11.7], [-80.1, -8.6], [-73.9, -5.8], [-67.4, -3.4], [-60.8, -1.5], [-54.2, 0.1], [-47.4, 1.2], [-40.6, 2.1], [-33.8, 3.0]];
  SHAPES.dropCore = SHAPES.domeCore;
  SHAPES.ball = Array.from({ length: 84 }, (_, i) => { const a = i / 84 * Math.PI * 2; return [Math.sin(a) * 84, Math.min(4, -68 - Math.cos(a) * 75)]; });
  SHAPES.ballCore = SHAPES.core.map(([x, y]) => [x * 0.8, -66 + (y + 50) * 1.05]);
  SHAPES.melt = samplePath(L.melt_outer.querySelector("path").getAttribute("d"), 84);
  SHAPES.meltCore = samplePath(L.melt_core.querySelector("path").getAttribute("d"), 64);

  const defs = svgEl("defs");
  defs.innerHTML = DEFS + `<clipPath id="slimeClip" clipPathUnits="userSpaceOnUse"><path id="slimeClipPath"/></clipPath>
    <filter id="goo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter>
    <filter id="handgoo" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"/></filter>
    <clipPath id="hairUnderHat" clipPathUnits="userSpaceOnUse"><rect x="-400" y="-128" width="800" height="500"/></clipPath>
    <clipPath id="mouthClip" clipPathUnits="userSpaceOnUse"><path id="mouthClipPath"/></clipPath>`;
  svg.insertBefore(defs, svg.firstChild);
  G.TENT = svgEl("g");
  svg.insertBefore(G.TENT, G.BODY);
  for (const side of ["L", "R"]) {
    const g = svgEl("g");
    const outer = svgEl("path", {});
    const edge = svgEl("path", { fill: "none", "stroke-width": "3.5", "stroke-linejoin": "round", "stroke-linecap": "round" });
    const core = svgEl("path", { opacity: "0.55" });
    const shine = svgEl("path", { fill: "none", stroke: "#fff", "stroke-width": "2.4", "stroke-linecap": "round", opacity: "0.6" });
    const rootBlob = svgEl("ellipse", {});
    g.append(outer, rootBlob, core, edge, shine);
    G.TENT.appendChild(g);
    TENT[side].el = { g, outer, core, shine, edge, rootBlob };
  }
  G.HANDS = svgEl("g");
  svg.insertBefore(G.HANDS, G.FX);
  G.TENT_FRONT = svgEl("g");                 // tentacles that hold a hand sign in front of the body
  svg.insertBefore(G.TENT_FRONT, G.HANDS);
  for (const side of ["L", "R"]) {
    const g = svgEl("g");
    const mk = () => {
      const grp = svgEl("g");
      const palm = svgEl("polygon", { "stroke-linejoin": "round" });
      const fingers = [0, 1, 2, 3, 4].map(() => svgEl("polyline", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      const tips = [0, 1, 2, 3, 4].map(() => svgEl("circle", {}));
      grp.append(palm, ...fingers, ...tips);
      grp.setAttribute("filter", "url(#handgoo)");          // melts palm + fingers into one jelly blob
      return { grp, palm, fingers, tips };
    };
    const outline = mk(), fill = mk(), core = mk();
    core.grp.setAttribute("opacity", "0.35");
    const shine = svgEl("ellipse", { rx: "3.2", ry: "2", fill: "#fff", opacity: "0.75" });
    const shine2 = svgEl("circle", { r: "1.2", fill: "#fff", opacity: "0.6" });
    g.append(outline.grp, fill.grp, core.grp, shine, shine2);
    G.HANDS.appendChild(g);
    HANDS[side].el = { g, outline, fill, core, shine, shine2 };
    vis(g, false);
  }
  vis(G.TENTACLES_TYPING, false);
  vis(G.TENTACLES_IDLE, false);
  G.SPLAT = svgEl("g"); svg.appendChild(G.SPLAT);       // things stuck on the face (tomato!)
  G.THROW = svgEl("g"); svg.appendChild(G.THROW);       // flying items, on top of everything
  G.INTERACT = svgEl("g"); svg.appendChild(G.INTERACT); // pat / boop hands
  G.PARTICLES = svgEl("g"); svg.appendChild(G.PARTICLES); // confetti + fireworks
  G.BUBBLE = svgEl("g", { opacity: "0" }); svg.appendChild(G.BUBBLE);   // chat name bubble
  G.BUBBLE.innerHTML = `<rect rx="7" fill="#F3E8FF" stroke="#2A1640" stroke-width="1.6"/><text text-anchor="middle" font-size="8"
    font-family="Segoe UI, Arial, sans-serif" font-weight="700" fill="#3A2160"></text>`;

  // accessory layers, in drawing order
  const grp = (before) => { const g = svgEl("g"); svg.insertBefore(g, before); return g; };
  G.ELBACK = grp(G.BODY);                   // element effects behind the body (holy rays)
  G.WINGS = grp(G.ELBACK);                  // wings, behind everything on the body
  G.WING_L = svgEl("g"); G.WING_R = svgEl("g"); G.WINGS.append(G.WING_L, G.WING_R);
  G.HAT_BACK = grp(G.BODY);                 // far rim / inside of a hat
  G.HAIR_OL = grp(G.BODY);                  // hair outline pass (behind the body = merged silhouette)
  G.ELOUT = grp(G.FACE);                    // element effects outside the body (embers, leaves...)
  G.HAIR_FILL = grp(G.FACE);                // hair fill pass (over the body outline = part of the body)
  G.LAVA = svgEl("g", { "clip-path": "url(#slimeClip)" });   // lava-lamp blobs inside the jelly
  G.LAVA_GOO = svgEl("g", { filter: "url(#goo)" });            // blobs + core melt together (metaballs)
  G.LAVA.appendChild(G.LAVA_GOO);
  G.ELIN = svgEl("g", { "clip-path": "url(#slimeClip)" });   // element effects inside the jelly
  // natural slime mouth (replaces the half-moon talking mouth)
  G.DYNMOUTH = svgEl("g");
  DM.path = svgEl("path", { fill: "#3A1838", stroke: "#2A1640", "stroke-width": "2.2", "stroke-linejoin": "round" });
  DM.tongue = svgEl("ellipse", { fill: "#E0567A", "clip-path": "url(#mouthClip)" });
  DM.shine = svgEl("path", { fill: "none", stroke: "#fff", "stroke-width": "1.4", "stroke-linecap": "round", opacity: "0.35" });
  DM.shine.style.display = "none";            // no white line on the mouth
  G.DYNMOUTH.append(DM.path, DM.tongue, DM.shine);
  G.FACE.appendChild(G.DYNMOUTH);
  G.ACC_FACE = grp(G.HEADSET);              // glasses / masks
  G.HAIR_TOP = svgEl("g"); svg.insertBefore(G.HAIR_TOP, G.ACC_FACE);   // wig: over the face, under glasses + headset
  G.CATEARS = grp(G.HANDS);                 // cat ears on the headset
  G.ACC_HEAD = grp(G.HANDS);                // hats, side piece, horns, halo
  for (const k of ["hat", "side", "horns", "halo"]) { G["ACC_" + k] = svgEl("g"); G.ACC_HEAD.appendChild(G["ACC_" + k]); }
  for (const k of ["eyes", "mask"]) { G["ACC_" + k] = svgEl("g"); G.ACC_FACE.appendChild(G["ACC_" + k]); }
  G.ACC_HELD = grp(G.FX);                   // mug / can held by a tentacle
  buildKeyboard();
  svg.insertBefore(G.KB, G.TENT_FRONT);     // the desk is IN FRONT of the slime (it sits behind its keyboard)
  G.ACC_DESK = grp(G.KB);                   // mug / can standing on the desk
  G.HS = grp(G.HEADSET);                    // headset accessory (replaces the fixed headset art)
  for (const k of ["band", "cupL", "cupR", "mic"]) { G["HS_" + k] = svgEl("g"); G.HS.appendChild(G["HS_" + k]); }
  vis(G.HEADSET, false);
}

// ------------------------------------------------------------------ bongo keyboard + mouse (drawn live)
const DM = { path: null, tongue: null, shine: null };
// 75% QWERTY: [key name from the keyboard driver, label, width in key units] - every row is 16 units
const NUMS = "1234567890".split("").map((k) => [k, k, 1]);
// compact gaming keyboard: [driver key name, label, width] - every row is 12 units
const KEY_ROWS = [
  [["esc", "Esc", 1], ...NUMS, ["backspace", "Bksp", 1]],
  [["tab", "Tab", 2], ..."qwertyuiop".split("").map((k) => [k, k.toUpperCase(), 1])],
  [["caps lock", "Caps", 1.25], ..."asdfghjkl".split("").map((k) => [k, k.toUpperCase(), 1]), ["enter", "Enter", 1.75]],
  [["shift", "Shift", 2], ..."zxcvbnm".split("").map((k) => [k, k.toUpperCase(), 1]), ["right shift", "Shift", 3]],
  [["ctrl", "Ctrl", 1.5], ["left windows", "Win", 1.25], ["alt", "Alt", 1.25], ["space", "", 5], ["right alt", "Alt", 1.5], ["right ctrl", "Ctrl", 1.5]],
];
const KB_UNITS = 12;
const KEY_ALIAS = { "left shift": "shift", "left ctrl": "ctrl", "left alt": "alt", "alt gr": "right alt", windows: "left windows",
  "right windows": "left windows", menu: "fn", "prtsc": "print screen", "print": "print screen", "del": "delete", "ins": "insert",
  "pgup": "page up", "pgdn": "page down", "return": "enter", "spacebar": "space", "esc": "esc", "escape": "esc" };
const KB = { keys: [], labels: [], info: [], lit: null, off: 0, idx: {}, zones: [[[], []], [[], []], [[], []]], pops: [], popI: 0 };
const MOUSE = { x: 0.5, y: 0.5, btn: 0, sx: 0.5, sy: 0.5, last: -99, g: null, body: null, btnL: null, btnR: null };
const PAD = { x: -92, y: 36 };
const KB_Y0 = 14, KB_Y1 = 57, ROW_H = 8.2;
const kbHW = (y) => lerp(64, 78, (y - KB_Y0) / (KB_Y1 - KB_Y0));
const kbX = (u, y) => -kbHW(y) + (2 * kbHW(y) * u) / KB_UNITS;
function keyPos(i) { const k = KB.info[i]; return [k.cx + KB.off, k.cy]; }
function buildKeyboard() {
  G.KB = svgEl("g");
  svg.insertBefore(G.KB, G.KEYBOARD);
  vis(G.KEYBOARD, false);
  KB.kbG = svgEl("g");
  const plate = `${-kbHW(KB_Y0) - 2},${KB_Y0 - 1} ${kbHW(KB_Y0) + 2},${KB_Y0 - 1} ${kbHW(KB_Y1) + 3},${KB_Y1 + 2} ${-kbHW(KB_Y1) - 3},${KB_Y1 + 2}`;
  KB.kbG.append(svgEl("polygon", { points: plate, fill: "#3A2160", stroke: "#2A1640", "stroke-width": "3", "stroke-linejoin": "round" }));
  KB.kbG.append(svgEl("polygon", { points: `${-kbHW(KB_Y1) - 3},${KB_Y1 + 2} ${kbHW(KB_Y1) + 3},${KB_Y1 + 2} ${kbHW(KB_Y1) + 2},${KB_Y1 + 6} ${-kbHW(KB_Y1) - 2},${KB_Y1 + 6}`, fill: "#24143e", stroke: "#2A1640", "stroke-width": "2" }));
  KEY_ROWS.forEach((row, r) => {
    let u = 0;
    const y0 = KB_Y0 + 1.5 + (KEY_ROWS.length - 1 - r) * ROW_H, y1 = y0 + ROW_H - 1.2;   // number row nearest the camera
    for (const [name, label, w] of row) {
      const a = KB_UNITS - (u + w) + 0.07, b = KB_UNITS - u - 0.07;   // mirrored: the slime's left keys are on our right
      const pts = [[kbX(a, y0), y0], [kbX(b, y0), y0], [kbX(b, y1), y1], [kbX(a, y1), y1]];
      const key = svgEl("polygon", { points: pts.map((q) => `${f2(q[0])},${f2(q[1])}`).join(" "), fill: "#C9A6FF", stroke: "#7d5fb5", "stroke-width": "0.7", "stroke-linejoin": "round" });
      const cy = (y0 + y1) / 2, cx = (kbX(a, cy) + kbX(b, cy)) / 2;
      // keycap letters face the slime, so for us they read upside down (like a real desk seen from the other side)
      const txt = svgEl("text", { x: f2(cx), y: f2(cy), "text-anchor": "middle", "dominant-baseline": "central", "font-size": label.length > 3 ? "2.6" : "3.3",
                                  "font-family": "Segoe UI, Arial, sans-serif", "font-weight": "700", fill: "#3A2160", transform: `rotate(180 ${f2(cx)} ${f2(cy)})` });
      txt.textContent = label;
      const i = KB.keys.length;
      KB.keys.push(key); KB.labels.push(txt);
      KB.info.push({ name, label: label || "Space", cx, cy, r });
      KB.idx[name] = i;
      const uc = u + w / 2;
      KB.zones[uc < 4 ? 0 : uc < 8 ? 1 : 2][r < 2 ? 0 : 1].push(i);
      KB.kbG.append(key, txt);
      u += w;
    }
  });
  KB.lit = new Float32Array(KB.keys.length);
  KB.popG = svgEl("g");
  for (let i = 0; i < 8; i++) {
    const g = svgEl("g", { opacity: "0" });
    const bg = svgEl("rect", { x: "-9", y: "-6", width: "18", height: "10", rx: "3", fill: "#F3E8FF", stroke: "#2A1640", "stroke-width": "1.4" });
    const tx = svgEl("text", { x: "0", y: "1.6", "text-anchor": "middle", "font-size": "5", "font-family": "Segoe UI, Arial, sans-serif", "font-weight": "800", fill: "#3A2160" });
    g.append(bg, tx);
    KB.popG.appendChild(g);
    KB.pops.push({ g, bg, tx, t0: -9, x: 0, y: 0 });
  }
  KB.padG = svgEl("g");
  KB.padG.append(svgEl("rect", { x: PAD.x - 24, y: PAD.y - 17, width: 48, height: 34, rx: 7, fill: "#2A1640", stroke: "#120a1f", "stroke-width": "2.5" }));
  MOUSE.g = svgEl("g");
  MOUSE.body = svgEl("ellipse", { cx: 0, cy: 0, rx: 8, ry: 11, fill: "#C9A6FF", stroke: "#2A1640", "stroke-width": "2.5" });
  MOUSE.btnL = svgEl("path", { d: "M -7.5 -2 Q -7 -10 0 -11 L 0 -2 Z", fill: "#DCC8F7" });
  MOUSE.btnR = svgEl("path", { d: "M 7.5 -2 Q 7 -10 0 -11 L 0 -2 Z", fill: "#DCC8F7" });
  MOUSE.g.append(MOUSE.body, MOUSE.btnL, MOUSE.btnR, svgEl("path", { d: "M 0 -11 L 0 -2 M -7.5 -2 L 7.5 -2", stroke: "#2A1640", "stroke-width": "1.6" }),
                 svgEl("rect", { x: -1.3, y: -9, width: 2.6, height: 4, rx: 1.2, fill: "#5B3596" }));
  KB.padG.appendChild(MOUSE.g);
  G.KB.append(KB.kbG, KB.padG, KB.popG);
}
// seen from the slime's side: your cursor going right moves its mouse to OUR left, going up moves it towards us
function mousePos() { return [PAD.x - (MOUSE.sx - 0.5) * 32, PAD.y + (0.5 - MOUSE.sy) * 20]; }
const keySide = { L: null, R: null }, lastKeyT = { L: -99, R: -99 };
let altSide = 1;
function pressKey(i) {
  const t = lastT / 1000;
  if (!S.keyboard) return;                    // no keyboard on the desk -> no typing motion
  lastActivity = t;
  KB.lit[i] = 1;
  const [kx, ky] = keyPos(i);
  const holding = CFG.acc.held && CFG.acc.heldPlace === "hand";
  let side;
  if (S.mouse) side = "R";                    // the other tentacle is on the mouse
  else side = kx < -6 ? "L" : kx > 6 ? "R" : ((altSide = -altSide) > 0 ? "L" : "R");
  if (holding && side === "L") side = "R";
  keySide[side] = i;
  lastKeyT[side] = t;
  TENT[side].tapV += 170;
}
function bongoKey(col, row) {                    // privacy mode: only the keyboard AREA is known
  S.exactKeysShown = false;
  const list = (KB.zones[col] || KB.zones[1])[row ? 1 : 0];
  if (list.length) pressKey(list[Math.floor(Math.random() * list.length)]);
}
function bongoKeyName(name) {                    // exact key (the streamer turned this on)
  S.exactKeysShown = true;
  const n = KEY_ALIAS[name] || name;
  const i = KB.idx[n];
  if (i !== undefined) pressKey(i);
  else { lastActivity = lastT / 1000; }
}
function bongoMouse(x, y, btn) {
  const t = lastT / 1000;
  if (!S.mouse) { MOUSE.x = x; MOUSE.y = y; MOUSE.btn = btn; return; }
  if (Math.abs(x - MOUSE.x) + Math.abs(y - MOUSE.y) > 0.0005 || btn !== MOUSE.btn) { MOUSE.last = t; lastActivity = t; }
  if (btn && !MOUSE.btn) TENT.L.tapV += 90;
  MOUSE.x = x; MOUSE.y = y; MOUSE.btn = btn;
}
function updateKeyboard(dt, t) {
  KB.off = S.mouse && S.keyboard ? 22 : 0;
  tf(KB.kbG, `translate(${KB.off} 0)`);
  vis(G.KB, !S.melt && (S.keyboard || S.mouse));
  vis(KB.kbG, S.keyboard);
  vis(KB.popG, S.keyboard);
  vis(KB.padG, S.mouse);
  for (let i = 0; i < KB.keys.length; i++) {
    const l = KB.lit[i];
    if (l <= 0) continue;
    KB.lit[i] = Math.max(0, l - dt * 4);
    const on = KB.lit[i] > 0.2;
    KB.keys[i].setAttribute("fill", on ? "#FFF6FF" : "#C9A6FF");
    KB.labels[i].setAttribute("fill", on ? "#B03A8A" : "#3A2160");
    const d = f2(KB.lit[i] * 1.2);
    tf(KB.keys[i], `translate(0 ${d})`);
    tf(KB.labels[i], `translate(0 ${d}) rotate(180 ${f2(KB.info[i].cx)} ${f2(KB.info[i].cy)})`);
  }
  for (const p of KB.pops) {
    const a = t - p.t0;
    if (a > 0.9) { if (p.g.getAttribute("opacity") !== "0") p.g.setAttribute("opacity", "0"); continue; }
    const k = a / 0.9;
    p.g.setAttribute("opacity", f2(1 - k * k));
    tf(p.g, `translate(${f2(p.x)} ${f2(p.y - 8 - easeOut(Math.min(1, a / 0.25)) * 8 - a * 6)}) scale(${f2(0.7 + 0.3 * easeOutBack(Math.min(1, a / 0.18)))})`);
  }
  const k = Math.min(1, dt * 18);
  MOUSE.sx += (MOUSE.x - MOUSE.sx) * k; MOUSE.sy += (MOUSE.y - MOUSE.sy) * k;
  const [mx, my] = mousePos();
  // buttons face away from the slime (towards the camera), like a mouse in front of it on the desk
  tf(MOUSE.g, `translate(${f2(mx)} ${f2(my)}) rotate(180) scale(${MOUSE.btn ? "1.05 0.92" : "1 1"})`);
  MOUSE.btnL.setAttribute("fill", MOUSE.btn & 1 ? "#FFF6FF" : "#DCC8F7");
  MOUSE.btnR.setAttribute("fill", MOUSE.btn & 2 ? "#FFF6FF" : "#DCC8F7");
}

// ------------------------------------------------------------------ elements: the whole body becomes the material
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const mk = (parent, tag, attrs) => { const e = svgEl(tag, attrs); parent.appendChild(e); return e; };
const blobPath = (r, seed) => {
  let d = "";
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, rr = r * (0.7 + rnd(seed, i) * 0.5);
    d += `${i ? " L" : "M"} ${f2(Math.cos(a) * rr)} ${f2(Math.sin(a) * rr * 0.6)}`;
  }
  return d + " Z";
};
const crackPath = (seed, x0, y0, len) => {
  let x = x0, y = y0, d = `M ${f2(x)} ${f2(y)}`;
  for (let i = 0; i < 5; i++) { x += (rnd(seed, i) - 0.5) * 16; y -= len / 5; d += ` L ${f2(x)} ${f2(y)}`; }
  return d;
};
const leafPath = (len, w) => `M 0 0 C ${-w} ${-len * 0.3} ${-w * 0.6} ${-len * 0.8} 0 ${-len} C ${w * 0.6} ${-len * 0.8} ${w} ${-len * 0.3} 0 0 Z`;
const sparkle = (r) => `M 0 ${-r} Q ${r * 0.18} ${-r * 0.18} ${r} 0 Q ${r * 0.18} ${r * 0.18} 0 ${r} Q ${-r * 0.18} ${r * 0.18} ${-r} 0 Q ${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;
let FXU = null, bodyTex = "", hairKey = "", paintTick = 0;
onPaintReady(() => { paintTick++; if (S.eyeStyle) setEyeStyle(S.element); bodyTex = ""; rebuildAccessories(); });

function placeInnerLayers() {
  const g = S.element === "void" ? G.ELEMENT_VOID : G.BODY;
  const core = [...g.children].find((c) => c.dataset.name && c.dataset.name.endsWith("jelly_core"));
  g.insertBefore(G.LAVA, core ? core.nextSibling : null);
  g.insertBefore(G.ELIN, G.LAVA.nextSibling);
  if (PAINTED && S.element !== "void") {                       // the painted jelly lies over the flat fill, under the lava bubbles
    if (!G.PBODY) { G.PBODY = svgEl("g", { "clip-path": "url(#slimeClip)" }); G.PBODY_IM = svgEl("image", { preserveAspectRatio: "none" }); G.PBODY.appendChild(G.PBODY_IM); }
    g.insertBefore(G.PBODY, G.LAVA);
    bodyTex = "";
  }
  if (PAINTED) {                                               // the painting has its own shine
    for (const n of ["shine_side", "shine_dot"]) if (L[n]) L[n].style.display = "none";
    G.LAVA.style.opacity = S.element === "void" ? 1 : 0.4;
  }
  const toon = S.toon && S.element !== "void";
  if (!G.TOON) {
    G.TOON = svgEl("g", { "clip-path": "url(#slimeClip)" });
    G.TOON_SHADE = svgEl("path", {}); G.TOON_LIT = svgEl("path", {});
    G.TOON.append(G.TOON_SHADE, G.TOON_LIT);
  }
  g.insertBefore(G.TOON, G.LAVA);
  vis(G.TOON, toon);
  if (L.jelly_core) vis(L.jelly_core, !toon);
  const base = (PAL[S.element] || PAL.purple)[0];
  G.TOON_SHADE.setAttribute("fill", shade(base, 0.74)); G.TOON_LIT.setAttribute("fill", base);
  if (G.PBODY) vis(G.PBODY, !toon);
  if (toon) G.LAVA.style.opacity = 0;
  for (const n of ["rim_light", "shine_side", "shine_dot"]) if (L[n] && toon) L[n].style.display = "none";
  if (L.shine_big) L.shine_big.style.display = PAINTED && !toon ? "none" : "";
  const ol = L.outline && L.outline.querySelector("path");
  if (ol) ol.setAttribute("stroke-width", toon ? "8" : ol.dataset.w || (ol.dataset.w = ol.getAttribute("stroke-width")));
  for (const side of ["L", "R"]) { const e = TENT[side] && TENT[side].el; if (e && e.edge) e.edge.setAttribute("stroke-width", toon ? "6" : "3.5"); }
}

function setBaseColor(hex) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || "")) return;
  PAL.purple = S.toon ? [hex, "#120b14", shade(hex, 0.8)]          // toon: flat colour, ink outline, one shadow tone
    : [shade(hex, 1.55), shade(hex, 0.48), hex];                // light shell, outline, core
  EL.purple.blob = shade(hex, 0.8);
  const n = parseInt(hex.slice(1), 16), lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  EL.purple.light = lum < 0.22;                                // very dark slime -> light face lines
}

function setBodyLook(el) {
  const pal = PAL[el] || PAL.purple, meta = EL[el] || EL.purple;
  if (el !== "void" && L.melt_outer) {
    L.melt_outer.querySelector("path").setAttribute("fill", pal[0]);
    L.melt_core.querySelector("path").setAttribute("fill", pal[2]);
    L.melt_outline.querySelector("path").setAttribute("stroke", pal[1]);
  }
  if (el !== "void") {
    L.jelly_outer.querySelector("path").setAttribute("fill", pal[0]);
    L.jelly_outer.querySelector("path").setAttribute("fill-opacity", S.toon ? 1 : meta.op);
    L.outline.querySelector("path").setAttribute("stroke", pal[1]);
    L.jelly_core.querySelector("path").setAttribute("fill", pal[2]);
    L.rim_light.style.opacity = el === "earth" || el === "demonic" ? 0.25 : 1;
  }
  placeInnerLayers();
  recolorFace(false);                        // face lines always stay dark
  setEyeStyle(el);
  buildElementFX(el);
}

function setEyeShapes(style) {
  const eyeCol = CFG.acc.eyeColor || (S.element === "purple" || !S.element ? shade(PAL.purple[2], 0.7) : "#7B4FC4");
  for (const side of ["L", "R"]) {
    const ex = side === "L" ? -32 : 32, sh = eyeShapes(style, ex, -54, eyeCol, S.element === "demonic" || S.element === "holy");
    if (PAINTED) for (const k in EYE_FX) if (L[`eye_${side}_${k}`]) L[`eye_${side}_${k}`].innerHTML = EYE_FX[k](ex, -54);
    L[`eye_${side}_white`].innerHTML = sh.white;
    L[`eye_${side}_iris`].innerHTML = sh.iris;
    L[`eye_${side}_highlight`].innerHTML = sh.highlight;
  }
  inkNodes = null;                                       // new shapes -> rebuild the line cache
  recolorFace(false);
}

function setEyeStyle(el) {
  const style = S.eyeStyle || "round";
  if (PAINTED) setEyeShapes(style);
  for (const side of ["L", "R"]) {
    const iris = L[`eye_${side}_iris`];
    if (!iris) continue;
    const x = side === "L" ? -32 : 32, y = -52;
    iris.querySelectorAll(".deco").forEach((d) => d.remove());
    const parts = iris.querySelectorAll(":scope > circle, :scope > ellipse");
    if (parts.length < 2) continue;                      // dot / slit eyes have no iris to decorate
    const [ring, pupil] = parts;
    const white = L[`eye_${side}_white`] && L[`eye_${side}_white`].querySelector("circle, ellipse, path");
    if (white) white.setAttribute("fill", el === "demonic" ? "#0b0306" : style === "cat" ? "#FFF8E6" : "#F6F0FF");
    iris.querySelectorAll(".deco").forEach((d) => d.remove());
    ring.setAttribute("fill", el === "demonic" ? "#E8132B" : el === "holy" ? "#E9B949" : style === "cat" ? "#F2B632" : style === "mega" ? "#2e2142"
      : el === "purple" ? shade(PAL.purple[2], 0.82) : "#7B4FC4");
    pupil.style.display = el === "demonic" || el === "holy" ? "none" : "";
    if (el === "demonic") {                  // fox / demon eye: vertical slit pupil + sigil ring
      iris.insertAdjacentHTML("beforeend", `<g class="deco">
        <circle cx="${x}" cy="${y}" r="7.6" fill="none" stroke="#3b0008" stroke-width="1.1" opacity="0.9"/>
        ${[0, 120, 240].map((a) => `<path d="M ${x} ${y - 7.6} q 2.6 0.6 2.2 3 q -1.6 -1.2 -2.2 -3 Z" fill="#3b0008" transform="rotate(${a} ${x} ${y})"/>`).join("")}
        <path d="M ${x} ${y - 8.6} Q ${x + 2.7} ${y} ${x} ${y + 8.6} Q ${x - 2.7} ${y} ${x} ${y - 8.6} Z" fill="#14000a"/></g>`);
    } else if (el === "holy") {              // holy: four-pointed sparkle in the eye
      const r = 7.4;
      iris.insertAdjacentHTML("beforeend", `<g class="deco"><path d="M ${x} ${y - r} Q ${x + 1.3} ${y - 1.3} ${x + r} ${y} Q ${x + 1.3} ${y + 1.3} ${x} ${y + r} Q ${x - 1.3} ${y + 1.3} ${x - r} ${y} Q ${x - 1.3} ${y - 1.3} ${x} ${y - r} Z" fill="#FFFFFF" stroke="#BE9520" stroke-width="0.8"/>
        <circle cx="${x}" cy="${y}" r="1.4" fill="#FFF6C2"/></g>`);
    }
  }
}

function buildElementFX(el) {
  for (const g of [G.ELIN, G.ELOUT, G.ELBACK]) g.innerHTML = "";
  FXU = null;
  const IN = G.ELIN, OUT = G.ELOUT, BACK = G.ELBACK;
  if (el === "fire") {                       // molten lava: drifting dark crust, glowing veins, embers
    const veins = [0, 1, 2, 3].map((i) => mk(IN, "path", { d: crackPath(i + 3, -60 + i * 38, -6, 80), fill: "none", stroke: "#FFE9A6", "stroke-width": "1.8", "stroke-linecap": "round", filter: "url(#glow)" }));
    const crust = [0, 1, 2, 3, 4].map((i) => mk(IN, "path", { d: blobPath(9 + rnd(i) * 7, i), fill: "#4A1206", opacity: "0.55" }));
    const embers = Array.from({ length: 12 }, () => mk(OUT, "circle", { r: "1.6", fill: "#FFB347", filter: "url(#glow)" }));
    FXU = (t) => {
      veins.forEach((v, i) => v.setAttribute("opacity", f2(0.45 + 0.4 * Math.sin(t * 2.5 + i * 2))));
      crust.forEach((c, i) => tf(c, `translate(${f2(-62 + i * 31 + Math.sin(t * 0.25 + i) * 12)} ${f2(-96 + (i % 2) * 22 + Math.sin(t * 0.35 + i * 2) * 8)}) rotate(${f2(t * 5 + i * 50)})`));
      embers.forEach((e, i) => {
        const ph = (t * 0.4 * (0.7 + rnd(i) * 0.6) + rnd(i, 2)) % 1, x0 = (rnd(i, 3) - 0.5) * 150;
        e.setAttribute("cx", f2(x0 + Math.sin(t * 2 + i) * 6)); e.setAttribute("cy", f2(yt(x0) - ph * 60));
        e.setAttribute("opacity", f2(1 - ph)); e.setAttribute("r", f2(2.2 * (1 - ph) + 0.4));
      });
    };
  } else if (el === "water") {               // watery: bubbles + moving light caustics
    const caus = [0, 1, 2].map((i) => mk(IN, "path", { d: `M -110 ${-30 - i * 28} q 14 -6 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0`, fill: "none", stroke: "#fff", "stroke-width": "1.6", opacity: "0.28" }));
    const bub = Array.from({ length: 14 }, (_, i) => mk(IN, "circle", { r: f2(1.4 + rnd(i, 5) * 3.2), fill: "#ffffff", "fill-opacity": "0.12", stroke: "#fff", "stroke-width": "1.1" }));
    FXU = (t) => {
      caus.forEach((c, i) => tf(c, `translate(${f2(Math.sin(t * 0.5 + i * 1.7) * 18)} ${f2(Math.sin(t * 0.8 + i) * 3)})`));
      bub.forEach((b, i) => {
        const ph = (t * 0.18 * (0.6 + rnd(i) * 0.8) + rnd(i, 3)) % 1, x0 = (rnd(i, 4) - 0.5) * 150;
        b.setAttribute("cx", f2(x0 + Math.sin(t * 2 + i) * 4)); b.setAttribute("cy", f2(lerp(-2, -118, ph)));
        b.setAttribute("opacity", f2(Math.min(1, (1 - ph) * 3)));
      });
    };
  } else if (el === "ice") {                 // frozen: crystal shards + twinkles
    const shards = Array.from({ length: 8 }, (_, i) => {
      const x = -66 + i * 19, y = -20 - rnd(i) * 80, r = 7 + rnd(i, 2) * 8;
      return mk(IN, "polygon", { points: `${x},${y - r} ${x + r * 0.6},${y} ${x},${y + r * 0.8} ${x - r * 0.5},${y - r * 0.1}`, fill: "#ffffff", "fill-opacity": "0.32", stroke: "#fff", "stroke-width": "1.1", "stroke-opacity": "0.8" });
    });
    const tw = Array.from({ length: 7 }, (_, i) => mk(OUT, "path", { d: sparkle(3 + rnd(i) * 2), fill: "#ffffff" }));
    FXU = (t) => {
      shards.forEach((s, i) => s.setAttribute("fill-opacity", f2(0.22 + 0.15 * Math.sin(t * 1.3 + i))));
      tw.forEach((s, i) => {
        const a = (i / 7) * Math.PI * 1.1 + 2.0, x = Math.cos(a) * 104, y = -60 + Math.sin(a) * 70;
        tf(s, `translate(${f2(x)} ${f2(y)}) scale(${f2(Math.max(0, Math.sin(t * 2.2 + i * 1.9)))})`);
      });
    };
  } else if (el === "earth") {               // rock: embedded stones, cracks, crumbling pebbles
    for (let i = 0; i < 5; i++) mk(IN, "path", { d: crackPath(i + 11, -70 + i * 35, -4, 60 + rnd(i) * 40), fill: "none", stroke: "#3E2C1E", "stroke-width": "1.7", "stroke-linecap": "round", opacity: "0.75" });
    for (let i = 0; i < 8; i++) {
      const x = -70 + i * 20 + (rnd(i) - 0.5) * 8, y = -14 - rnd(i, 2) * 90;
      mk(IN, "path", { d: blobPath(4 + rnd(i, 3) * 5, i + 20), transform: `translate(${f2(x)} ${f2(y)})`, fill: "#7C6248", stroke: "#3E2C1E", "stroke-width": "1.3" });
      mk(IN, "circle", { cx: f2(x - 1.5), cy: f2(y - 1.5), r: "1.2", fill: "#C9B08E", opacity: "0.7" });
    }
    const peb = [0, 1, 2].map((i) => mk(OUT, "path", { d: blobPath(2.5, i + 40), fill: "#7C6248", stroke: "#3E2C1E", "stroke-width": "1" }));
    FXU = (t) => peb.forEach((p, i) => {
      const ph = (t * 0.22 + i / 3) % 1, x = (i - 1) * 90 + (i === 1 ? 20 : 0), y0 = i === 1 ? -20 : -50;
      tf(p, `translate(${f2(x + (x > 0 ? 1 : -1) * ph * 10)} ${f2(y0 + ph * ph * 70)}) rotate(${f2(ph * 300)})`);
      p.setAttribute("opacity", f2(ph < 0.85 ? 1 : (1 - ph) * 6.6));
    });
  } else if (el === "plant") {               // plant: leaf veins inside, leaves + flower + vines outside
    mk(IN, "path", { d: "M 0 -4 L 0 -100 M 0 -30 Q -30 -40 -55 -62 M 0 -55 Q -24 -66 -44 -88 M 0 -30 Q 30 -40 55 -62 M 0 -55 Q 24 -66 44 -88 M 0 -78 Q -12 -88 -22 -102 M 0 -78 Q 12 -88 22 -102", fill: "none", stroke: "#E6F7C8", "stroke-width": "2", "stroke-linecap": "round", opacity: "0.5" });
    const vines = [-1, 1].map((m) => mk(OUT, "path", { d: `M ${70 * m} ${yt(70)} C ${98 * m} -96 ${108 * m} -70 ${100 * m} -44 C ${95 * m} -30 ${104 * m} -18 ${96 * m} -6`, fill: "none", stroke: "#2C661C", "stroke-width": "2.6", "stroke-linecap": "round" }));
    const vleaves = [[-100, -62, -1], [-103, -34, -1], [101, -70, 1], [100, -26, 1]].map(([x, y, m]) =>
      mk(OUT, "path", { d: leafPath(11, 5), transform: `translate(${x} ${y}) rotate(${m * 70})`, fill: "#6CC04A", stroke: "#2C661C", "stroke-width": "1.3" }));
    const leaves = [[-14, -2.2], [6, 0], [24, 2.4]].map(([x, r0]) => mk(OUT, "path", { d: leafPath(24, 9), fill: "#6CC04A", stroke: "#2C661C", "stroke-width": "1.8" }));
    const flower = mk(OUT, "g", {});
    flower.innerHTML = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-5" rx="3.6" ry="5.4" fill="#FFB3CF" stroke="#2C661C" stroke-width="1" transform="rotate(${a})"/>`).join("") + `<circle r="2.8" fill="#FFD84D"/>`;
    FXU = (t) => {
      leaves.forEach((l, i) => tf(l, `translate(${[-14, 6, 24][i]} ${f2(yt([-14, 6, 24][i]) + 4)}) rotate(${f2([-32, 0, 34][i] + Math.sin(t * 1.6 + i) * 8)})`));
      tf(flower, `translate(-52 ${f2(yt(-52) - 2)}) rotate(${f2(Math.sin(t * 1.2) * 10)})`);
      vleaves.forEach((l, i) => l.setAttribute("opacity", "1"));
    };
  } else if (el === "lightning") {           // electric: crackling bolts inside, sparks outside
    const glow = [0, 1, 2].map(() => mk(IN, "path", { fill: "none", stroke: "#FFE14D", "stroke-width": "5", opacity: "0.35", "stroke-linejoin": "round" }));
    const bolts = [0, 1, 2].map(() => mk(IN, "path", { fill: "none", stroke: "#FFFFFF", "stroke-width": "1.8", "stroke-linejoin": "round", filter: "url(#glow)" }));
    const sparks = [0, 1, 2, 3].map(() => mk(OUT, "path", { fill: "none", stroke: "#FFF3A0", "stroke-width": "2", "stroke-linejoin": "round", filter: "url(#glow)" }));
    let next = 0;
    FXU = (t) => {
      if (t < next) return;
      next = t + 0.08 + Math.random() * 0.07;
      bolts.forEach((b, i) => {
        let x = (Math.random() - 0.5) * 110, y = -112, d = `M ${f2(x)} ${f2(y)}`;
        for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 26; y += 18; d += ` L ${f2(x)} ${f2(y)}`; }
        const on = Math.random() < 0.75;
        b.setAttribute("d", on ? d : ""); glow[i].setAttribute("d", on ? d : "");
      });
      sparks.forEach((sp) => {
        if (Math.random() < 0.5) { sp.setAttribute("d", ""); return; }
        const a = Math.random() * Math.PI * 1.1 + 1.95, x = Math.cos(a) * 104, y = -60 + Math.sin(a) * 72;
        sp.setAttribute("d", `M ${f2(x)} ${f2(y)} l ${f2(Math.cos(a) * 6)} ${f2(Math.sin(a) * 6 - 3)} l -3 2 l ${f2(Math.cos(a) * 6)} ${f2(Math.sin(a) * 6)}`);
      });
    };
  } else if (el === "poison") {              // toxic: purple bubbles rising, popping on top, drips
    const bub = Array.from({ length: 12 }, (_, i) => mk(IN, "circle", { r: f2(2 + rnd(i, 7) * 4), fill: "#D8FFB0", "fill-opacity": "0.35", stroke: "#2F5F0F", "stroke-width": "1" }));
    const fumes = Array.from({ length: 7 }, () => mk(OUT, "circle", { fill: "#B8F57A", "fill-opacity": "0.32", filter: "url(#softglow)" }));
    const pops = [0, 1, 2, 3].map(() => mk(OUT, "circle", { fill: "#C9FF94", "fill-opacity": "0.35", stroke: "#2F5F0F", "stroke-width": "1.3" }));
    const drips = [-30, 34].map(() => mk(OUT, "path", { fill: "#9BE15D", stroke: "#2F5F0F", "stroke-width": "1.3" }));
    FXU = (t) => {
      bub.forEach((b, i) => {
        const ph = (t * 0.2 * (0.6 + rnd(i) * 0.8) + rnd(i, 3)) % 1, x0 = (rnd(i, 4) - 0.5) * 140;
        b.setAttribute("cx", f2(x0 + Math.sin(t * 1.6 + i) * 5)); b.setAttribute("cy", f2(lerp(-4, -112, ph)));
      });
      fumes.forEach((c, i) => {
        const ph = (t * 0.18 + i / 7) % 1, x0 = (rnd(i, 12) - 0.5) * 120;
        c.setAttribute("cx", f2(x0 + Math.sin(t * 0.8 + i) * 10 * ph)); c.setAttribute("cy", f2(yt(x0) - 6 - ph * 60));
        c.setAttribute("r", f2(5 + ph * 14)); c.setAttribute("opacity", f2(Math.sin(ph * Math.PI)));
      });
      pops.forEach((c, i) => {
        const ph = (t * 0.5 + i / 4) % 1, x = (rnd(i, 9) - 0.5) * 120;
        c.setAttribute("cx", f2(x)); c.setAttribute("cy", f2(yt(x) - 2)); c.setAttribute("r", f2(2 + ph * 6));
        c.setAttribute("opacity", f2(ph < 0.8 ? 1 : (1 - ph) * 5));
      });
      drips.forEach((d, i) => {
        const ph = (t * 0.35 + i * 0.5) % 1, x = [-30, 34][i], len = ph < 0.7 ? ph * 14 : 10;
        const y = ph < 0.7 ? 6 : 6 + (ph - 0.7) * 120;
        d.setAttribute("d", `M ${x - 3} ${y - len} Q ${x - 3} ${y} ${x} ${y + 3} Q ${x + 3} ${y} ${x + 3} ${y - len} Z`);
        d.setAttribute("opacity", f2(ph < 0.9 ? 1 : (1 - ph) * 10));
      });
    };
  } else if (el === "holy") {                // holy: rotating light rays behind, motes and sparkles
    const glow = mk(BACK, "g", {});
    glow.innerHTML = `<defs>
        <radialGradient id="holyRay" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="175"><stop offset="0" stop-color="#FFF8DC" stop-opacity="0.95"/>
          <stop offset="0.3" stop-color="#FFEBA8" stop-opacity="0.55"/><stop offset="1" stop-color="#FFE08A" stop-opacity="0"/></radialGradient>
        <radialGradient id="holyGlow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150"><stop offset="0" stop-color="#FFF6D0" stop-opacity="0.85"/>
          <stop offset="0.45" stop-color="#FFE9A0" stop-opacity="0.35"/><stop offset="1" stop-color="#FFE08A" stop-opacity="0"/></radialGradient></defs>
      <circle cx="0" cy="0" r="150" fill="url(#holyGlow)"/>`;
    const rays = mk(BACK, "g", { filter: "url(#softglow)" });
    rays.innerHTML = Array.from({ length: 16 }, (_, i) => `<path d="M 0 0 L ${i % 2 ? -11 : -17} -175 L ${i % 2 ? 11 : 17} -175 Z" fill="url(#holyRay)" transform="rotate(${i * 22.5})"/>`).join("");
    const motes = Array.from({ length: 9 }, () => mk(IN, "circle", { r: "2.4", fill: "#ffffff", filter: "url(#glow)" }));
    const tw = Array.from({ length: 6 }, (_, i) => mk(OUT, "path", { d: sparkle(3.4 + rnd(i) * 2), fill: "#FFE9A0", stroke: "#BE9520", "stroke-width": "0.8" }));
    FXU = (t) => {
      tf(rays, `translate(0 -62) rotate(${f2(t * 6)})`);
      tf(glow, `translate(0 -62) scale(${f2(1 + Math.sin(t * 1.3) * 0.04)})`);
      motes.forEach((m, i) => {
        const ph = (t * 0.12 + rnd(i)) % 1, x0 = (rnd(i, 2) - 0.5) * 120;
        m.setAttribute("cx", f2(x0 + Math.sin(t + i) * 6)); m.setAttribute("cy", f2(lerp(-6, -112, ph)));
        m.setAttribute("opacity", f2(Math.sin(ph * Math.PI)));
      });
      tw.forEach((s, i) => {
        const a = (i / 6) * Math.PI * 1.2 + 1.9, x = Math.cos(a) * 112, y = -64 + Math.sin(a) * 80;
        tf(s, `translate(${f2(x)} ${f2(y)}) scale(${f2(Math.max(0, Math.sin(t * 1.8 + i * 1.7)))})`);
      });
    };
  } else if (el === "demonic") {             // demonic: glowing red cracks, dark smoke and embers
    const cracks = [0, 1, 2, 3].map((i) => mk(IN, "path", { d: crackPath(i + 30, -54 + i * 36, -6, 90), fill: "none", stroke: "#FF3B3B", "stroke-width": "1.8", "stroke-linecap": "round", filter: "url(#glow)" }));
    const smoke = Array.from({ length: 7 }, () => mk(OUT, "circle", { fill: "#1A0206", "fill-opacity": "0.5" }));
    const embers = Array.from({ length: 8 }, () => mk(OUT, "circle", { r: "1.5", fill: "#FF4D4D", filter: "url(#glow)" }));
    FXU = (t) => {
      cracks.forEach((c, i) => c.setAttribute("opacity", f2(0.4 + 0.5 * Math.abs(Math.sin(t * 1.8 + i)))));
      smoke.forEach((c, i) => {
        const ph = (t * 0.25 + i / 7) % 1, x0 = (rnd(i, 6) - 0.5) * 110;
        c.setAttribute("cx", f2(x0 + Math.sin(t + i) * 8 * ph)); c.setAttribute("cy", f2(yt(x0) - 4 - ph * 46));
        c.setAttribute("r", f2(4 + ph * 10)); c.setAttribute("opacity", f2((1 - ph) * 0.9));
      });
      embers.forEach((e, i) => {
        const ph = (t * 0.45 + rnd(i, 2)) % 1, x0 = (rnd(i, 8) - 0.5) * 140;
        e.setAttribute("cx", f2(x0 + Math.sin(t * 3 + i) * 4)); e.setAttribute("cy", f2(yt(x0) - ph * 50));
        e.setAttribute("opacity", f2(1 - ph));
      });
    };
  }
}

const LAVA_N = 6;
let lavaBlobs = null;
let coreClone = null;
function updateLava(t, dCore, coreT) {
  if (!lavaBlobs) {
    coreClone = mk(G.LAVA_GOO, "path", {});
    lavaBlobs = Array.from({ length: LAVA_N }, () => mk(G.LAVA_GOO, "circle", {}));
  }
  const meta = EL[S.element] || EL.purple;
  coreClone.style.display = PAINTED && S.element !== "void" ? "none" : "";
  coreClone.setAttribute("d", dCore);
  coreClone.setAttribute("transform", coreT);
  coreClone.setAttribute("fill", (PAL[S.element] || PAL.purple)[2]);
  const speed = meta.calm ? 0.35 : 1;
  lavaBlobs.forEach((b, i) => {
    const period = (11 + i * 2.3) / speed;
    const ph = ((t / period) + i * 0.21) % 1;
    const x = Math.sin(t * 0.35 * speed + i * 2.1) * 42 * (1 - ph * 0.3) + (i - 2.5) * 9;
    const y = lerp(4, -116, ph);
    const r = (9 + rnd(i, 4) * 11) * Math.pow(Math.sin(ph * Math.PI), 0.6) + 2;
    b.setAttribute("cx", f2(x)); b.setAttribute("cy", f2(y)); b.setAttribute("r", f2(r * (1 + Math.sin(t * 1.7 + i) * 0.12)));
    b.setAttribute("fill", meta.blob);
    b.setAttribute("opacity", "1");
  });
}

// ------------------------------------------------------------------ accessories
function headsetType() {
  if (CFG.headset === false) return null;
  if (CFG.acc.headset !== undefined) return CFG.acc.headset;
  return CFG.catEars ? "cat" : "gaming";
}
function haloKind() {
  const h = CFG.acc.halo;
  if (h !== "element") return h;
  return S.element === "purple" ? "angel" : S.element;
}
function rebuildAccessories() {
  const a = CFG.acc;
  const hatP = a.hat && HATS[a.hat] ? hatParts(a.hat, a.hatColor) : { back: "", front: "" };
  G.ACC_hat.innerHTML = hatP.front; G.HAT_BACK.innerHTML = hatP.back;
  G.ACC_side.innerHTML = a.side && SIDE[a.side] ? SIDE[a.side]() : "";
  G.ACC_horns.innerHTML = a.horns && HORNS[a.horns] ? HORNS[a.horns]() : "";
  G.ACC_halo.innerHTML = a.halo ? (PAINTED ? haloPic(haloKind()) : halo(haloKind())) : "";
  G.ACC_eyes.innerHTML = a.eyes && EYES[a.eyes] ? EYES[a.eyes]() : "";
  G.ACC_mask.innerHTML = a.mask && MASKS[a.mask] ? MASKS[a.mask]() : "";
  G.CATEARS.innerHTML = "";
  const hs = headsetType();
  if (hs && HEADSETS[hs]) {
    const parts = HEADSETS[hs](a.headsetColor || "#3A2160", a.headsetAccent || "#C9A6FF");
    G.HS_band.innerHTML = `<defs>${parts.defs}</defs>${parts.band}`;
    G.HS_cupL.innerHTML = parts.cupL; G.HS_cupR.innerHTML = parts.cupR; G.HS_mic.innerHTML = parts.mic;
  } else for (const k of ["band", "cupL", "cupR", "mic"]) G["HS_" + k].innerHTML = "";
  const item = a.held && HELD[a.held] ? HELD[a.held]() : "";
  G.ACC_HELD.innerHTML = a.heldPlace === "hand" ? item : "";
  const w = a.wings && WINGS[a.wings] ? WINGS[a.wings]() : "";
  G.WING_R.innerHTML = w;                    // left wing = mirrored copy (with its own gradient ids)
  G.WING_L.innerHTML = w ? `<g transform="scale(-1 1)">${w.replace(/id="(\w+)"/g, 'id="$1L"').replace(/url\(#(\w+)\)/g, "url(#$1L)")}</g>` : "";
  G.ACC_DESK.innerHTML = a.heldPlace === "hand" || !item ? "" :
    `<ellipse cx="0" cy="1" rx="15" ry="3" fill="#000" opacity="0.18"/>${item}`;
}

// BASE = your saved look from the server; OV = a temporary change from chat (snaps back after a minute)
let BASE = null, OV = null, LOOKS = null;
const OUTFIT = ["hat", "side", "horns", "halo", "eyes", "mask", "hair", "held", "wings"];
function fullLook(look) {                     // a look replaces the whole outfit (empty slots = nothing)
  const acc = Object.fromEntries(OUTFIT.map((k) => [k, null]));
  acc.eyeStyle = "round";
  return { ...look, acc: { ...acc, ...(look.acc || {}) } };
}
function withOverride(base) {
  const acc0 = Object.fromEntries(OUTFIT.map((k) => [k, null]));
  const live = OV && lastT / 1000 < OV.until ? OV.patch : {};
  return { ...base, ...live, acc: { ...acc0, ...(base.acc || {}), ...(live.acc || {}) } };
}
function setOverride(patch) {
  const t = lastT / 1000, dur = (CFG.chat && CFG.chat.duration) || 60;
  const prev = OV && t < OV.until ? OV.patch : {};
  OV = { patch: { ...prev, ...patch, acc: { ...(prev.acc || {}), ...(patch.acc || {}) } }, until: t + dur };
  if (BASE) applyConfig(withOverride(BASE));
  sfx("pop");
}
async function loadConfig() {
  try {
    const res = await fetch("/config");
    if (res.ok) { BASE = await res.json(); applyConfig(withOverride(BASE)); }
  } catch { /* running without the server */ }
}
async function loadLooks() { try { LOOKS = await (await fetch("presets.json")).json(); } catch { LOOKS = null; } }
function findLook(id) {
  for (const l of LOOKS ? [...LOOKS.looks, ...LOOKS.seasonal] : []) if (l.id === id) return l;
  const mine = (CFG.myLooks || {})[id];
  return mine ? { id, look: mine } : null;
}
function applyConfig(c) {
  CFG = { ...CFG, ...c, acc: { ...CFG.acc, ...(c.acc || {}) }, autoEmotes: { ...CFG.autoEmotes, ...(c.autoEmotes || {}) },
          gestureList: { ...CFG.gestureList, ...(c.gestureList || {}) } };
  const es = CFG.acc.eyeStyle || "round";
  if (es !== S.eyeStyle || (CFG.acc.eyeColor || "") !== (S.eyeColor || "")) { S.eyeColor = CFG.acc.eyeColor; S.eyeStyle = es; setEyeShapes(es); setEyeStyle(S.element); }
  const toonNow = CFG.style === "toon", styleChanged = toonNow !== !!S.toon;
  if (styleChanged) {                        // the Toon body wears its own toon versions of every piece
    S.toon = toonNow; S.baseColor = null; setToonArt(toonNow); hairKey = "";
    if (PAINTED) for (const [side, x] of [["L", -32], ["R", 32]]) L[`eye_${side}_heart`].innerHTML = heartEye(x, -54);
    if (S.eyeStyle) setEyeShapes(S.eyeStyle);
  }
  const baseChanged = (CFG.baseColor || "") !== (S.baseColor || "");
  if (baseChanged) { S.baseColor = CFG.baseColor; setBaseColor(CFG.baseColor); }
  if (!CFG.baseColor && styleChanged) setBaseColor("#A47BE3");
  if (CFG.element !== S.element || !S.looked || baseChanged || styleChanged) { S.element = CFG.element; S.looked = true; setBodyLook(S.element); P.vs -= 1.2; }
  const shape = CFG.style === "toon" ? "drop" : CFG.shape === "ball" ? "ball" : "dome";
  if (S.shape !== shape && SHAPES.ball) { S.shape = shape; SHAPES.body = SHAPES[shape]; SHAPES.core = SHAPES[shape + "Core"]; bodyTex = ""; P.vs -= 1.6; }
  S.headset = CFG.headset; S.keyboard = CFG.keyboard; S.hands = CFG.hands; S.gestures = CFG.gestures;
  S.depth = CFG.depth; S.autoExpr = CFG.autoExpr; S.micSens = 1 / (CFG.micSens || 1);
  S.mouse = CFG.mouse; S.bongo = CFG.bongo;
  if (SCENE_MODE) setScene(CFG);
  ROOM = SCENE_MODE ? sceneInfo() : null;
  if (ROOM && !ROOM.gaming) { S.keyboard = false; S.mouse = false; S.depth = false; }
  KBY = ROOM ? ROOM.kbShift : 0;
  if (G.KB) tf(G.KB, KBY ? `translate(0 ${KBY})` : "");   // only the gaming room keeps the desk set-up + lean-in zoom
  rebuildAccessories();
}

// ------------------------------------------------------------------ tracking
let faceLm = null, handLm = null, lastVideoTime = -1, frameNo = 0;
const tcan = document.createElement("canvas");
tcan.width = 160; tcan.height = 90;
const tctx = tcan.getContext("2d", { willReadFrequently: true });

async function initTracking() {
  const { FaceLandmarker, HandLandmarker, FilesetResolver } = await import(`${MP}/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const make = async (Cls, opts) => {
    try { return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: "GPU" } }); }
    catch (e) { console.warn("GPU failed, using CPU", e); return Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: "CPU" } }); }
  };
  faceLm = await make(FaceLandmarker, { baseOptions: { modelAssetPath: FACE_MODEL }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true });
  if (USE_HANDS) {
    try {
      handLm = await make(HandLandmarker, {
        baseOptions: { modelAssetPath: HAND_MODEL }, runningMode: "VIDEO", numHands: 2,
        minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5,
      });
    } catch (e) { console.warn("hand tracking unavailable", e); }
  }
  // higher resolution so smaller / further-away hands are still found
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
  video.srcObject = stream;
  await video.play();
  trackerReady = true;
  console.error("slime status: face tracking ready" + (handLm ? " + hand tracking" : "") + ` (${video.videoWidth}x${video.videoHeight})`);
}

function track(nowMs) {
  if (!faceLm || video.readyState < 2 || video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;
  frameNo++;
  const r = faceLm.detectForVideo(video, nowMs);
  if (handLm && S.gestures) processHands(handLm.detectForVideo(video, nowMs).landmarks || []);
  if (!r.faceLandmarks || !r.faceLandmarks.length) { raw.found = false; return; }
  const p = r.faceLandmarks[0];
  const b = {};
  for (const c of r.faceBlendshapes[0].categories) b[c.categoryName] = c.score;
  // feature vector for "teach my face": every face shape except gaze direction and blinks
  if (!FEAT) FEAT = r.faceBlendshapes[0].categories.map((c) => c.categoryName)
    .filter((n) => n !== "_neutral" && !n.startsWith("eyeLook") && !n.startsWith("eyeBlink"));
  raw.feat = FEAT.map((n) => b[n] || 0);
  raw.feat.push(calib.n >= 30 ? clamp((raw.tongueRG - base.tongueRG) / 0.3, -1, 2) * 0.5 : 0);
  const eyeA = p[33], eyeB = p[263], nose = p[1], top = p[10], chin = p[152], cheekA = p[234], cheekB = p[454];
  const m = MIRROR ? -1 : 1;
  const mx = (x) => (MIRROR ? 1 - x : x);
  raw.found = true;
  raw.roll = m * Math.atan2(eyeB.y - eyeA.y, eyeB.x - eyeA.x);
  raw.yaw = m * ((nose.x - cheekA.x) / (cheekB.x - cheekA.x) - 0.5) * 2;
  raw.pitch = ((nose.y - top.y) / (chin.y - top.y) - 0.5) * 2;
  raw.x = m * (nose.x - 0.5) * 2;
  raw.faceW = Math.hypot(cheekB.x - cheekA.x, cheekB.y - cheekA.y);                      // bigger = closer
  raw.face = { cx: mx((cheekA.x + cheekB.x) / 2), top: top.y, w: Math.abs(cheekB.x - cheekA.x), chin: chin.y };
  raw.jaw = b.jawOpen;
  raw.gazeX = m * ((b.eyeLookOutLeft - b.eyeLookInLeft) + (b.eyeLookInRight - b.eyeLookOutRight)) / 2;
  raw.gazeY = ((b.eyeLookDownLeft + b.eyeLookDownRight) - (b.eyeLookUpLeft + b.eyeLookUpRight)) / 2;
  // second opinion from the iris landmarks (works better than blend shapes behind glasses)
  if (p.length > 473) {
    const eye = (o, i, ir, tp, bt) => {
      const w = Math.hypot(p[i].x - p[o].x, p[i].y - p[o].y) || 1e-3;
      const cx = (p[o].x + p[i].x) / 2, cy = (p[tp].y + p[bt].y) / 2;
      return { gx: (p[ir].x - cx) / (w / 2), gy: (p[ir].y - cy) / (w / 2), ear: Math.hypot(p[tp].x - p[bt].x, p[tp].y - p[bt].y) / w };
    };
    const a = eye(33, 133, 468, 159, 145), c = eye(263, 362, 473, 386, 374);
    raw.irisX = m * (a.gx + c.gx) / 2; raw.irisY = (a.gy + c.gy) / 2; raw.ear = (a.ear + c.ear) / 2;
  }
  const sw = (l, r2) => (MIRROR ? [r2, l] : [l, r2]);
  const [sL, sR] = sw(b.mouthSmileLeft, b.mouthSmileRight);
  const [oL, oR] = sw(b.browOuterUpLeft, b.browOuterUpRight);
  const [kL, kR] = sw(b.eyeBlinkLeft, b.eyeBlinkRight);
  raw.bs = {
    smile: (b.mouthSmileLeft + b.mouthSmileRight) / 2, smileL: sL, smileR: sR,
    browDown: (b.browDownLeft + b.browDownRight) / 2, browUp: b.browInnerUp, browOutL: oL, browOutR: oR,
    frown: (b.mouthFrownLeft + b.mouthFrownRight) / 2,
    pucker: b.mouthPucker, puff: b.cheekPuff,
    eyeWide: (b.eyeWideLeft + b.eyeWideRight) / 2,
    squint: (b.eyeSquintLeft + b.eyeSquintRight) / 2,
    jaw: b.jawOpen, blinkL: kL, blinkR: kR,
  };
  // tongue-out: MediaPipe has no tongue shape, so look at the colour just under the lower lip
  if (frameNo % 2 === 0) {
    try {
      tctx.drawImage(video, 0, 0, 160, 90);
      const a = p[17], c = p[152];
      const patch = (x, y) => { const d = tctx.getImageData(clamp(Math.round(x * 160) - 3, 0, 154), clamp(Math.round(y * 90) - 2, 0, 86), 6, 4).data;
        let rr = 0, gg = 0; for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; } return rr / (gg + 1); };
      const px = Math.round((a.x + (c.x - a.x) * 0.3) * 160), py = Math.round((a.y + (c.y - a.y) * 0.3) * 90);
      const d = tctx.getImageData(clamp(px - 3, 0, 154), clamp(py - 2, 0, 86), 6, 4).data;
      let rr = 0, gg = 0;
      for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; }
      // redness under the lip compared with your cheeks (so room lighting cancels out)
      const cheek = (patch(p[50].x, p[50].y) + patch(p[280].x, p[280].y)) / 2;
      raw.tongueRG = (rr / (gg + 1)) / Math.max(0.5, cheek);
    } catch { /* ignore */ }
  }
}

// ------------------------------------------------------------------ hands -> preset gestures
function processHands(list) {
  const t = lastT / 1000;
  const taken = {};
  for (const lm of list) {
    const pts = lm.map((p) => [MIRROR ? 1 - p.x : p.x, p.y]);
    const side = pts[0][0] < 0.5 ? "L" : "R";
    if (taken[side]) continue;
    taken[side] = true;
    const st = HANDS[side];
    if (!st.lm || t - st.last > 0.4) st.lm = pts.map((p) => p.slice());
    else for (let i = 0; i < 21; i++) { st.lm[i][0] += (pts[i][0] - st.lm[i][0]) * 0.6; st.lm[i][1] += (pts[i][1] - st.lm[i][1]) * 0.6; }
    st.last = t;
  }
}

function classifyHand(lm) {
  const scale = dist(lm[0], lm[9]) || 1e-3;
  const ext = [1, 2, 3, 4].map((f) => dist(lm[f * 4 + 1], lm[f * 4 + 4]) / scale > 0.6);
  const thumb = dist(lm[4], lm[5]) / scale > 0.5;
  const [i, m, r, p] = ext;
  if (i && m && r && p && faceFound) {           // flat hand up at your forehead = salute
    const pc = [(lm[0][0] + lm[9][0]) / 2, (lm[0][1] + lm[9][1]) / 2];
    const f = raw.face;
    if (pc[1] < f.top + f.w * 0.55 && Math.abs(pc[0] - f.cx) < f.w * 1.4) return "salute";
  }
  if (!i && m && !r && !p) return "middle";
  if (i && m && !r && !p) return "peace";
  const folded = [1, 2, 3, 4].every((f) => dist(lm[f * 4 + 1], lm[f * 4 + 4]) / scale < 0.5);
  if (folded && dist(lm[4], lm[5]) / scale > 0.55 && lm[4][1] < lm[5][1] - 0.08 * scale && lm[4][1] < lm[0][1] - 0.6 * scale) return "thumbsup";
  return "other";
}

// preset animations: [thumb,index,middle,ring,pinky], finger splay, where the hand goes (right side), rotation
const PRESETS = {
  // front = held in front of the body like a person would (thumbs up / peace), middle finger pushed towards the camera
  peace:    { ext: [0, 1, 1, 0, 0], splay: 1.3, tip: [50, -60], angle: -0.2, front: true, scale: 1.05 },
  thumbsup: { ext: [1, 0, 0, 0, 0], splay: 1, tip: [30, -30], angle: 0.74, front: true, scale: 1.15, mirror: true },   // sideways fist, thumb straight up
  middle:   { ext: [0, 0, 1, 0, 0], splay: 1, tip: [20, -42], angle: -0.04, front: true, scale: 1.45 },
  salute:   { ext: [0, 1, 1, 1, 1], splay: 0.1, tip: [80, -122], angle: -1.0 },
};
const GESTURE_EXPR = { middle: "smug", thumbsup: "happy", peace: "wink", salute: "salute" };
const GESTURE_FX = { thumbsup: "fx_sparkles", peace: "fx_sparkles" };

function handShape(ext, angle, splayK) {
  // unit hand pointing up, wrist at 0,0 (y down). returns 21 [x,y]
  const P = [[0, 0]];
  P.push(...(ext[0] ? [[-0.35, -0.3], [-0.6, -0.55], [-0.8, -0.8], [-0.95, -1.05]] : [[-0.35, -0.3], [-0.6, -0.55], [-0.45, -0.75], [-0.2, -0.85]]));
  const mcp = [[-0.32, -0.95], [0, -1.0], [0.28, -0.95], [0.52, -0.85]], splay = [-0.06, 0, 0.05, 0.1], len = [1, 1.08, 1, 0.8];
  for (let f = 0; f < 4; f++) {
    const [mx, my] = mcp[f];
    const sp = splay[f] * splayK, k = len[f];
    P.push([mx, my]);
    if (ext[f + 1]) P.push([mx + sp * 0.9, my - 0.45 * k], [mx + sp * 1.6, my - 0.75 * k], [mx + sp * 2, my - 1.0 * k]);
    else P.push([mx, my - 0.3], [mx + 0.02, my - 0.12], [mx + 0.02, my + 0.15]);
  }
  const ca = Math.cos(angle), sa = Math.sin(angle);
  return P.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
}

function presetPose(side) {
  // fixed pose: the hand stays put (stuck to the slime) until you put your hand down
  const st = HANDS[side], pr = PRESETS[st.drawPreset];
  const sgn = side === "R" ? 1 : -1;
  let pts = handShape(pr.ext, pr.angle, pr.splay);
  if ((sgn < 0) !== !!pr.mirror) pts = pts.map(([x, y]) => [-x, y]);   // fingers curl towards the body
  return { pts, tip: [pr.tip[0] * sgn, pr.tip[1]] };
}

function updateHands(dt, t) {
  for (const side of ["L", "R"]) {
    const st = HANDS[side];
    const visible = S.gestures && !S.melt && st.lm && t - st.last < 0.5;
    if (visible) {
      const g = classifyHand(st.lm);
      if (g === st.gCand) st.gTime += dt; else { st.gCand = g; st.gTime = 0; }
      if (st.gCand !== st.gesture && st.gTime > 0.3) st.gesture = st.gCand;
      const allowed = PRESETS[st.gesture] && CFG.gestureList[st.gesture] !== false;
      if (allowed && !st.preset) { st.preset = st.gesture; st.drawPreset = st.gesture; st.showV += 6; }
      else if (allowed && st.preset && st.gesture !== st.preset && st.gTime > 0.4) { st.preset = st.gesture; st.drawPreset = st.gesture; st.showV += 4; }
    } else {
      st.gesture = "none";
      st.preset = null;                          // hand down -> slime puts its hand away
    }
    st.showV += (((st.preset ? 1 : 0) - st.show) * 150 - st.showV * 11) * dt;
    st.show = clamp(st.show + st.showV * dt, 0, 1.25);
  }
}

function gestureExpression() {
  for (const side of ["L", "R"]) {
    const st = HANDS[side];
    if (st.preset && st.show > 0.4) return GESTURE_EXPR[st.preset];
  }
  return null;
}

function drawHand(side, tip, groupT, t) {
  const st = HANDS[side], el = st.el;
  if (st.show < 0.03 || !st.drawPreset) { vis(el.g, false); return; }
  vis(el.g, true);
  const pal = PAL[S.element];
  const { pts } = presetPose(side);
  const HS = 24;
  // jelly fingers: each joint wobbles a little, more toward the tips
  const loc = (i) => {
    const f = i === 0 ? 0 : Math.floor((i - 1) / 4), j = i === 0 ? 0 : (i - 1) % 4;
    const w = Math.sin(t * 6 + f * 1.3) * 0.035 * j;
    return [(pts[i][0] + w) * HS, (pts[i][1] + w * 0.5) * HS];
  };
  const palmPts = [0, 1, 5, 9, 13, 17].map(loc).map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ");
  const chains = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
  const fingerPts = chains.map((c) => c.map(loc).map((p) => `${f2(p[0])},${f2(p[1])}`).join(" "));
  const set = (part, color, palmW, fingerW, fillPalm) => {
    part.palm.setAttribute("points", palmPts);
    part.palm.setAttribute("fill", fillPalm);
    part.palm.setAttribute("stroke", color);
    part.palm.setAttribute("stroke-width", palmW);
    part.fingers.forEach((f, i) => {
      f.setAttribute("points", fingerPts[i]);
      f.setAttribute("stroke", color);
      f.setAttribute("stroke-width", i === 0 ? fingerW + 1 : fingerW);
    });
    part.tips.forEach((c, i) => {                          // round droplet fingertips
      const q = loc(chains[i][3]);
      c.setAttribute("cx", f2(q[0])); c.setAttribute("cy", f2(q[1]));
      c.setAttribute("r", f2(fingerW / 2 + 1.4)); c.setAttribute("fill", color);
    });
  };
  set(el.outline, pal[1], 15, 13.5, pal[1]);
  set(el.fill, pal[0], 10.5, 9.5, pal[0]);
  set(el.core, pal[2], 4, 3.4, pal[2]);           // darker jelly core inside, like the body
  // jelly "wrist" (outline + fill) so the hand flows out of the tentacle tip
  if (!el.wrist) { el.wrist = svgEl("ellipse", { rx: "8", ry: "6" }); el.fill.grp.appendChild(el.wrist); }
  if (!el.wristO) { el.wristO = svgEl("ellipse", { rx: "10", ry: "8" }); el.outline.grp.appendChild(el.wristO); }
  const w0 = loc(0);
  el.wrist.setAttribute("cx", f2(w0[0])); el.wrist.setAttribute("cy", f2(w0[1] + 2)); el.wrist.setAttribute("fill", pal[0]);
  el.wristO.setAttribute("cx", f2(w0[0])); el.wristO.setAttribute("cy", f2(w0[1] + 2)); el.wristO.setAttribute("fill", pal[1]);
  const c = loc(9), c2 = loc(10);
  el.shine.setAttribute("cx", f2(c[0] * 0.5 - 4)); el.shine.setAttribute("cy", f2(c[1] * 0.5));
  el.shine2.setAttribute("cx", f2(c2[0] - 2)); el.shine2.setAttribute("cy", f2(c2[1]));
  const wob = Math.sin(t * 7.5) * 0.05;
  const s = st.show * (PRESETS[st.drawPreset].scale || 1);
  tf(el.g, `${groupT} translate(${f2(tip[0])} ${f2(tip[1])}) scale(${f2(s * (1 + wob))} ${f2(s * (1 - wob))})`);
}

// ------------------------------------------------------------------ demo (no camera)
const DEMO_GESTURES = [["peace", [0, 1, 1, 0, 0], 0], ["thumbsup", [1, 0, 0, 0, 0], 0], ["middle", [0, 0, 1, 0, 0], 0],
                       ["salute", [0, 1, 1, 1, 1], 0]];
let demoGesture = null, demoLevel = 0, demoDepth = 1, demoTongue = 0;

function demoFace(t) {
  raw.found = true;
  const shake = (t % 24) > 20 && (t % 24) < 21.5;
  raw.yaw = shake ? Math.sin(t * 22) * 0.6 : Math.sin(t * 0.7) * 0.45;
  raw.pitch = Math.sin(t * 0.5) * 0.15;
  raw.roll = Math.sin(t * 0.4) * 0.15;
  raw.x = Math.sin(t * 0.3) * 0.3;
  raw.jaw = 0;
  raw.gazeX = Math.sin(t * 1.3) * 0.5;
  raw.gazeY = 0;
  raw.faceW = 0.25 * demoDepth;
  raw.tongueRG = 1.3 + demoTongue;
  raw.face = { cx: 0.5, top: 0.25, w: 0.22, chin: 0.6 };
  raw.bs = { smile: 0.05, smileL: 0.05, smileR: 0.05, browDown: 0.05, browUp: 0.05, browOutL: 0.05, browOutR: 0.05,
             frown: 0.02, pucker: 0.05, puff: 0, eyeWide: 0, squint: 0.05, jaw: demoTongue ? 0.2 : 0, blinkL: 0.05, blinkR: 0.05 };
  demoLevel = (Math.sin(t * 0.9) > 0) ? Math.max(0, Math.sin(t * 11) * Math.sin(t * 3.7)) * 0.08 : 0;
  if (demoGesture !== null) {
    const [name, ext] = DEMO_GESTURES[demoGesture];
    const u = handShape(ext.map(Boolean), 0, 1);
    const cx = name === "salute" ? 0.42 : 0.2, cy = name === "salute" ? 0.32 : 0.55;
    processHands([u.map(([x, y]) => ({ x: cx + x * 0.085 * (MIRROR ? -1 : 1), y: cy + y * 0.085 }))]);
  }
}

function previewFace(t) {
  raw.found = true;
  raw.yaw = Math.sin(t * 0.5) * 0.12; raw.pitch = Math.sin(t * 0.37) * 0.04; raw.roll = Math.sin(t * 0.3) * 0.05;
  raw.x = 0; raw.jaw = 0; raw.gazeX = 0; raw.gazeY = 0; raw.faceW = 0.25; raw.tongueRG = 1.3;
  raw.face = { cx: 0.5, top: 0.25, w: 0.22, chin: 0.6 };
  raw.bs = { smile: 0, smileL: 0, smileR: 0, browDown: 0, browUp: 0, browOutL: 0, browOutR: 0, frown: 0, pucker: 0,
             puff: 0, eyeWide: 0, squint: 0, jaw: 0, blinkL: 0.05, blinkR: 0.05 };
}

// ------------------------------------------------------------------ calibration (learns your neutral face)
function recalibrate() { calib = { n: 0, sum: {} }; eyeBase = 0.15; }
function calibrate() {
  if (calib.n >= 30 || !raw.found) return;
  const v = { yaw: raw.yaw, pitch: raw.pitch, roll: raw.roll, x: raw.x, faceW: raw.faceW, tongueRG: raw.tongueRG,
              irisX: raw.irisX || 0, irisY: raw.irisY || 0, ear: raw.ear || 0 };
  for (const k of CH) v[k] = raw.bs[k] || 0;
  for (const [k, val] of Object.entries(v)) calib.sum[k] = (calib.sum[k] || 0) + val;
  calib.n++;
  if (calib.n === 30) for (const k of Object.keys(calib.sum)) base[k] = calib.sum[k] / 30;
}

// ------------------------------------------------------------------ eyes: real blink animation + life
let eyeBase = 0.15, eyesClosed = false;
function updateEyes(dt) {
  const b = raw.bs;
  if (!faceFound || b.blinkL === undefined) { eyesClosed = false; return; }
  const avg = (b.blinkL + b.blinkR) / 2;
  const angleComp = Math.abs(F.yaw) * 0.35 + Math.max(0, F.pitch) * 0.3 + Math.abs(F.gazeY) * 0.1;
  if (avg < eyeBase + 0.3) eyeBase += (avg - eyeBase) * Math.min(1, dt * 0.5);
  const eff = (avg - eyeBase - angleComp) / Math.max(0.2, 1 - eyeBase);
  let lmClosed = false;                      // eye-opening from landmarks, relative to your calibrated open eyes
  if (raw.ear !== undefined && base.ear > 0.05) lmClosed = raw.ear / base.ear < (eyesClosed ? 0.72 : 0.55);
  if (!eyesClosed && (eff > 0.5 || lmClosed)) eyesClosed = true;
  else if (eyesClosed && eff < 0.3 && !lmClosed) eyesClosed = false;
}

let blinkT0 = -9, prevClosed = false, lastBlink = 0, nextAuto = 3, doubleBlink = 0;
function eyeOpenness(t) {
  if (eyesClosed && !prevClosed) { blinkT0 = t; lastBlink = t; }
  if (!eyesClosed && prevClosed) blinkT0 = t - 0.12;              // you opened your eyes: animate open
  prevClosed = eyesClosed;
  if (!eyesClosed && t - lastBlink > nextAuto) {                  // natural idle blinks (glasses hide some real ones)
    blinkT0 = t; lastBlink = t; nextAuto = 2.5 + Math.random() * 3.5;
    if (Math.random() < 0.2) doubleBlink = t + 0.3;
  }
  if (doubleBlink && t >= doubleBlink) { blinkT0 = t; lastBlink = t; doubleBlink = 0; }
  const a = t - blinkT0;
  if (eyesClosed && a >= 0.07) return 0;
  if (a < 0.07) return 1 - easeIn(a / 0.07);
  if (a < 0.11) return 0;
  if (a < 0.27) return easeOut((a - 0.11) / 0.16);
  return 1;
}

const sac = { x: 0, y: 0, tx: 0, ty: 0, next: 0 };
function updateSaccade(dt, t) {
  if (t > sac.next) { sac.tx = (Math.random() - 0.5) * 3.2; sac.ty = (Math.random() - 0.5) * 2; sac.next = t + 0.8 + Math.random() * 2.2; }
  const k = Math.min(1, dt * 25);
  sac.x += (sac.tx - sac.x) * k; sac.y += (sac.ty - sac.y) * k;
}

// ------------------------------------------------------------------ mic (talking) - adapts to your room noise
let analyser = null, micBuf = null, audioCtx = null, micOK = false, micErr = "";
let level = 0, noiseFloor = 0.004, micEnv = 0, freqBuf = null, vowel = 0.5;
async function initMic() {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } });
    audioCtx = new AudioContext();
    const src = audioCtx.createMediaStreamSource(s);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    micBuf = new Float32Array(analyser.fftSize);
    micOK = true;
    console.error("slime status: mic ready (" + (s.getAudioTracks()[0]?.label || "default mic") + ")");
  } catch (e) { micErr = String(e && e.message || e); console.error("slime status: mic unavailable - " + micErr); }
}
function updateMic(dt) {
  if (DEMO) { level = demoLevel; micOK = true; }
  else if (analyser && S.micOn) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    analyser.getFloatTimeDomainData(micBuf);
    let s = 0;
    for (const v of micBuf) s += v * v;
    level = Math.sqrt(s / micBuf.length);
    // rough vowel: lots of high-frequency energy = wide "ee/eh", mostly low = round "oo/oh"
    if (!freqBuf) freqBuf = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(freqBuf);
    const hz = audioCtx.sampleRate / analyser.fftSize, band = (a, b) => {
      let sum = 0, n = 0; for (let i = Math.floor(a / hz); i <= Math.ceil(b / hz) && i < freqBuf.length; i++) { sum += freqBuf[i]; n++; } return n ? sum / n : 0; };
    const low = band(250, 900), high = band(1800, 4000);
    if (micEnv > 0.1) vowel += (clamp((high / (low + 1) - 0.25) / 0.7, 0, 1) - vowel) * Math.min(1, dt * 18);
  } else level = 0;
  if (!micOK || !S.micOn) { micEnv += (0 - micEnv) * Math.min(1, dt * 12); return; }
  noiseFloor += (level - noiseFloor) * Math.min(1, dt * (level < noiseFloor ? 3 : 0.04));
  const thr = Math.max(0.0035, noiseFloor * 2.6) * S.micSens;
  // loudness in dB above your talking threshold: whisper ~small, normal ~half, yelling = wide open
  const db = level > thr ? 20 * Math.log10(level / thr) : 0;
  const open = level > thr ? clamp(0.13 + db / (26 / (CFG.mouthGain || 1)), 0, 1) : 0;
  micEnv += (open - micEnv) * Math.min(1, dt * (open > micEnv ? 35 : 14));
}

// ------------------------------------------------------------------ expressions
const EX = {
  neutral:    { eyes: "open",    idle: "mouth_rest",      talk: "mouth_talk",  blush: 0.6 },
  happy:      { eyes: "happy",   idle: "mouth_w",      talk: "mouth_wide",  blush: 1, big: "mouth_wide" },
  laugh:      { eyes: "happy",   idle: "mouth_wide",   talk: "mouth_wide",  blush: 1, big: "mouth_wide", bounce: 1 },
  angry:      { eyes: "angry",   idle: "mouth_o",      talk: "mouth_shout", blush: 0, fx: "fx_anger", rumble: 1 },
  surprised:  { eyes: "open",    idle: "mouth_o",      talk: "mouth_shout", blush: 0.4, fx: "fx_shock", wide: 1.2, hop: 1 },
  shocked:    { eyes: "shock",   idle: "mouth_shout",  talk: "mouth_shout", blush: 0, fx: "fx_shock", hop: 1.6, stretch: 0.06 },
  sad:        { eyes: "open",    idle: "mouth_frown",  talk: "mouth_talk",  blush: 0.3, fx: "fx_tears", droop: 0.05, small: 0.94 },
  cry:        { eyes: "closed",  idle: "mouth_frown",  talk: "mouth_shout", blush: 0.7, fx: "fx_cry", droop: 0.06, rumble: 0.4 },
  love:       { eyes: PAINTED ? "heart" : "happy",   idle: "mouth_kiss",   talk: "mouth_grin",  blush: 1, fx: "fx_hearts" },
  kiss:       { eyes: "happy",   idle: "mouth_kiss",   talk: "mouth_kiss",  blush: 1, fx: "fx_hearts" },
  puff:       { eyes: "angry",   idle: "mouth_o",      talk: "mouth_o",     blush: 1, fx: "fx_puff", inflate: 0.14 },
  smug:       { eyes: "halflid", idle: "mouth_smug",   talk: "mouth_talk",  blush: 0.5 },
  suspicious: { eyes: "halflid", idle: "mouth_flat",   talk: "mouth_talk",  blush: 0.2 },
  confused:   { eyes: "confused", idle: "mouth_flat",  talk: "mouth_talk",  blush: 0.4, fx: "fx_question", tilt: 9 },
  nervous:    { eyes: "open",    idle: "mouth_wavy",   talk: "mouth_wavy",  blush: 0.5, fx: "fx_sweat", jitter: 1 },
  sleepy:     { eyes: "closed",  idle: "mouth_o",      talk: "mouth_talk",  blush: 0.4, fx: "fx_zzz", droop: 0.08 },
  yawn:       { eyes: "closed",  idle: "mouth_yawn",   talk: "mouth_yawn",  blush: 0.4, big: "mouth_yawn", stretch: 0.09, tilt: -6 },
  starstruck: { eyes: "star",    idle: "mouth_grin",   talk: "mouth_grin",  blush: 1, fx: "fx_sparkles", bounce: 1, hands: "cheer" },
  dizzy:      { eyes: "spiral",  idle: "mouth_wavy",   talk: "mouth_wavy",  blush: 0.4, fx: "fx_dizzy", wobble: 1 },
  squished:   { eyes: "angry",   idle: "mouth_wavy",   talk: "mouth_wavy",  blush: 1 },
  wink:       { eyes: "wink",    idle: "mouth_rest",      talk: "mouth_grin",  blush: 0.9, fx: "fx_sparkles" },
  tongue:     { eyes: "wink",    idle: "mouth_tongue", talk: "mouth_tongue", blush: 0.9, big: "mouth_tongue", tilt: 6 },
  salute:     { eyes: "open",    idle: "mouth_flat",   talk: "mouth_talk",  blush: 0.5, stretch: 0.06 },
};
const EYE_KINDS = ["heart", "closed", "happy", "angry", "halflid", "star", "spiral", "shock"];
const MOUTHS = ["mouth_rest", "mouth_wide", "mouth_w", "mouth_talk", "mouth_shout", "mouth_grin", "mouth_o", "mouth_kiss", "mouth_frown", "mouth_smug",
                "mouth_wavy", "mouth_flat", "mouth_yawn", "mouth_tongue"];
const FXS = ["fx_sparkles", "fx_sweat", "fx_anger", "fx_hearts", "fx_tears", "fx_zzz", "fx_dizzy", "fx_shock", "fx_cry",
             "fx_puff", "fx_question"];

let dizzyUntil = 0;
// ---------------------------------------------------------------- "teach my face": your own recorded expressions
let FEAT = null;                 // names of the face measurements (from MediaPipe)
let FS = [];                     // smoothed live measurements
const isTrained = (n) => !!(CFG.trained && CFG.trained.neutral && CFG.trained[n] && CFG.trained[n].length === FS.length);
// which taught face is your face CLOSEST to? closeness: 1 = exactly the taught face, 0 = as far as your neutral face
const fdist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
function trainedScores() {
  const T = CFG.trained;
  if (!T || !T.neutral || !FS.length || T.neutral.length !== FS.length) return null;
  const N = T.neutral, scores = {};
  let best = null, bestD = fdist(FS, N);                         // neutral is a candidate too
  for (const [name, M] of Object.entries(T)) {
    if (name === "neutral" || !M || M.length !== FS.length) continue;
    const span = fdist(N, M), d = fdist(FS, M);
    scores[name] = span < 0.06 ? 0 : 1 - d / span;               // too close to neutral to tell apart -> 0
    if (emoteOn(name) && EX[name] && span >= 0.06 && d < bestD) { best = name; bestD = d; }
  }
  return { scores, best };
}
const trainedThreshold = () => (0.45 + (micEnv > 0.3 ? 0.08 : 0)) / (CFG.sensitivity || 1);

const emoteOn = (name) => CFG.autoEmotes[name] !== false;
function detectExpression(t) {
  const k = CFG.sensitivity || 1;                 // higher = triggers more easily
  if (S.temp && t < S.temp.until) return S.temp.name;          // reaction to a thrown item
  if (t < dizzyUntil && S.autoExpr && emoteOn("dizzy")) return "dizzy";
  const ge = S.gestures ? gestureExpression() : null;
  if (ge) return ge;
  // AFK: no face for a while -> the slime dozes off
  if (CFG.afkSleep !== false && !PREVIEW && !DEMO && trackerReady && !faceFound && lastT - lastFaceTime > 8000) return "sleepy";
  if (!faceFound || !S.autoExpr || calib.n < 30) return "neutral";
  // 1) expressions you taught: pick the closest one
  const ts = trainedScores();
  if (ts && ts.best && ts.scores[ts.best] >= trainedThreshold()) return ts.best;
  if (ts && !ts.best && Object.keys(ts.scores).length) {
    // your face is closest to your taught neutral: only untaught expressions can still trigger below
  }
  // 2) built-in rules for the ones you haven't taught
  const rule = (n, ok) => !isTrained(n) && emoteOn(n) && ok;
  if (rule("puff", E.puff > 0.45 / k)) return "puff";
  if (rule("kiss", E.pucker > 0.55 / k && E.jaw < 0.2)) return "kiss";
  if (rule("yawn", E.jaw > 0.5 && micEnv < 0.15 && E.smile < 0.35)) return "yawn";
  if (rule("shocked", E.jaw > 0.45 && E.eyeWide > 0.45 / k && E.browUp > 0.3 / k)) return "shocked";
  if (rule("laugh", E.smile > 0.5 / k && E.jaw > 0.3)) return "laugh";
  if (rule("angry", E.browDown > 0.42 / k)) return "angry";
  if (rule("surprised", E.browUp > 0.55 / k && E.eyeWide > 0.3 / k)) return "surprised";
  if (rule("confused", Math.abs(E.browOutL - E.browOutR) > 0.4 / k && E.browDown < 0.2)) return "confused";
  if (rule("smug", Math.abs(E.smileL - E.smileR) > 0.35 / k && E.smile > 0.15)) return "smug";
  if (rule("tongue", E.tongue > 0.75 / k && micEnv < 0.08 && E.jaw > 0.04 && E.jaw < 0.55 && E.smile < 0.4)) return "tongue";
  if (rule("happy", E.smile > 0.45 / k)) return "happy";
  if (rule("suspicious", E.squint > 0.65 / k && E.smile < 0.2 && E.jaw < 0.2)) return "suspicious";
  if (rule("sad", E.frown > 0.4 / k)) return "sad";
  return "neutral";
}

// recording: "train:<name>" -> 1.8 s get ready, then 2 s of samples -> saved to the config
let TR = null;
function startTraining(name) {
  if (PREVIEW || DEMO || !trackerReady) return;
  TR = { name, t0: lastT / 1000, samples: [] };
}
function updateTraining(t) {
  if (!TR) return;
  const a = t - TR.t0;
  if (a > 1.8 && a < 3.8 && faceFound && raw.feat && raw.feat.length) TR.samples.push(raw.feat.slice());
  if (a < 3.8) return;
  const done = TR;
  TR = null;
  if (done.samples.length < 10) { trainMsg = "No face seen - try again"; trainMsgT = t; return; }
  const mean = done.samples[0].map((_, i) => +(done.samples.reduce((acc, v) => acc + v[i], 0) / done.samples.length).toFixed(4));
  trainMsg = `Saved: ${done.name}`; trainMsgT = t;
  fetch("/config", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trained: { [done.name]: mean }, trainedFeat: FEAT.concat(["tongue"]),
                           faceProfiles: { [CFG.activeProfile || "Default"]: { [done.name]: mean } } }) }).catch(() => {});
}
let trainMsg = "", trainMsgT = -9;
function trainingState(t) {
  if (TR) { const a = t - TR.t0; return { name: TR.name, phase: a < 1.8 ? "ready" : "hold", left: +(a < 1.8 ? 1.8 - a : 3.8 - a).toFixed(1) }; }
  if (t - trainMsgT < 3) return { msg: trainMsg };
  return null;
}

// an emotion must be held a moment before it shows, and stays at least ~1 s -> no spamming
const ENTER_TIME = { yawn: 0.55, neutral: 0.3, tongue: 0.6 };
let expr = "neutral", exprCand = "neutral", candTime = 0, exprTime = 0, exprChangeT = -9;
function updateExpression(dt, t) {
  const want = S.forced || detectExpression(t);
  if (want === exprCand) candTime += dt; else { exprCand = want; candTime = 0; }
  exprTime += dt;
  const fromGesture = exprCand === gestureExpression() || exprCand === "dizzy" || (S.temp && exprCand === S.temp.name);
  const need = S.forced || fromGesture ? 0.05 : (ENTER_TIME[exprCand] ?? 0.3);
  const minShow = S.forced || fromGesture ? 0 : 0.9;
  if (exprCand !== expr && candTime >= need && exprTime >= minShow) {
    expr = exprCand;
    exprTime = 0;
    exprChangeT = t;
    P.vs -= EX[expr].hop ? 0.9 * EX[expr].hop : 0.6;
  }
}

// how close each automatic expression is to triggering (1 = triggers). Shown live in the studio / test lab.
function emoteMeters() {
  const k = CFG.sensitivity || 1, q = (v, th) => clamp(v / th, 0, 1.5);
  const ts = trainedScores(), thr = trainedThreshold();
  const out = {
    happy: q(E.smile, 0.45 / k),
    laugh: Math.min(q(E.smile, 0.5 / k), q(E.jaw, 0.25), q(micEnv, 0.2)),
    angry: q(E.browDown, 0.42 / k),
    surprised: Math.min(q(E.browUp, 0.55 / k), q(E.eyeWide, 0.3 / k)),
    shocked: Math.min(q(E.jaw, 0.45), q(E.eyeWide, 0.45 / k), q(E.browUp, 0.3 / k)),
    sad: q(E.frown, 0.4 / k),
    smug: Math.min(q(Math.abs(E.smileL - E.smileR), 0.35 / k), q(E.smile, 0.15)),
    suspicious: q(E.squint, 0.65 / k),
    confused: q(Math.abs(E.browOutL - E.browOutR), 0.4 / k),
    kiss: E.jaw < 0.2 ? q(E.pucker, 0.55 / k) : 0,
    puff: q(E.puff, 0.45 / k),
    yawn: micEnv < 0.15 ? Math.min(q(E.jaw, 0.5), E.smile < 0.35 ? 1 : 0) : 0,
    tongue: micEnv < 0.08 ? q(E.tongue, 0.75 / k) : 0,
    dizzy: q(reversals.length, 7),
  };
  // taught ones: closeness to YOUR face; only the face that would actually win can fill the bar
  if (ts) for (const [n, v] of Object.entries(ts.scores)) out[n] = n === ts.best ? clamp(v / thr, 0, 1.5) : Math.min(0.95, clamp(v / thr, 0, 1.5));
  out.laugh = isTrained("laugh") ? out.laugh : Math.min(q(E.smile, 0.5 / k), q(E.jaw, 0.3));
  return out;
}
let lastPost = 0;
function postState(t) {
  if (PREVIEW || DEMO || location.protocol === "file:" || t - lastPost < 0.25) return;
  lastPost = t;
  const body = {
    t: Date.now(), face: faceFound, calibrated: calib.n >= 30, expr, forced: S.forced, meters: emoteMeters(),
    hands: { L: HANDS.L.gesture, R: HANDS.R.gesture, presetL: HANDS.L.preset, presetR: HANDS.R.preset },
    eyes: { closed: eyesClosed, gazeX: +F.gazeX.toFixed(2), gazeY: +F.gazeY.toFixed(2) },
    mic: { ok: micOK, level: +(level * 1000).toFixed(1), talk: +micEnv.toFixed(2) }, depth: +SPR.z.x.toFixed(2),
    mouth: +lastMouth.toFixed(2), training: trainingState(t),
    cmdlog: CMDLOG, page: SCENE_MODE ? "room" : "slime",
    trained: CFG.trained ? Object.keys(CFG.trained).filter((n) => CFG.trained[n]) : [],
  };
  fetch("/state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
}

let lastYaw = 0, lastDir = 0, reversals = [];
function detectShake(dt, t) {
  const v = (F.yaw - lastYaw) / Math.max(dt, 1e-3);
  lastYaw = F.yaw;
  if (Math.abs(v) > 3.0) {
    const dir = Math.sign(v);
    if (dir !== lastDir) { reversals.push(t); lastDir = dir; }
  }
  reversals = reversals.filter((r) => t - r < 1.5);
  if (reversals.length >= 7 && S.autoExpr) { dizzyUntil = t + 2.5; reversals = []; }
}

// ------------------------------------------------------------------ tentacles (procedural, gooey)
const POSES = {
  type:  { p0: [-58, -40], p1: [-112, -46], p2: [-120, 20], p3: [-64, 31] },
  cheer: { p0: [-58, -50], p1: [-118, -62], p2: [-132, -104], p3: [-112, -140] },
};
let lastActivity = -99, lastKeyTap = 0, tapSide = 1;

function activity(kind) {
  const t = lastT / 1000;
  lastActivity = t;
  if (kind === "keys" && t - lastKeyTap > 0.07) {
    lastKeyTap = t;
    tapSide = -tapSide;
    (tapSide > 0 ? TENT.R : TENT.L).tapV += 140;
  } else if (kind === "mouse") TENT.R.tapV += 25;
}

function bez(p, u) {
  const a = 1 - u;
  return [a * a * a * p[0][0] + 3 * a * a * u * p[1][0] + 3 * a * u * u * p[2][0] + u * u * u * p[3][0],
          a * a * a * p[0][1] + 3 * a * a * u * p[1][1] + 3 * a * u * u * p[2][1] + u * u * u * p[3][1]];
}

function tentacleShape(pts, e, t, side) {
  const N = 24, rootW = 32, tipW = 13;
  const c = [];
  const ee = Math.min(e, 1);
  for (let i = 0; i <= N; i++) c.push(bez(pts, (i / N) * ee));
  const Lp = [], Rp = [], Cl = [], Cr = [], Sh = [];
  const ph = side === "L" ? 0 : 1.3;
  for (let i = 0; i <= N; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const nx = -ty, ny = tx;
    const s = i / N;
    // gooey: thick root, bulb tip, pulses of goo travelling down, wavy body, stretched thin when overshooting
    const bulb = Math.exp(-Math.pow((s - 0.9) / 0.09, 2)) * 5;
    const glob = Math.exp(-Math.pow((s - ((t * 0.6 + ph) % 1.2)) / 0.08, 2)) * 4;
    const thin = e > 1 ? 1 - (e - 1) * 1.5 : 1;
    const w = (lerp(rootW, tipW, Math.pow(s, 0.8)) + bulb + glob) * (1 + 0.14 * Math.sin(t * 3.2 - s * 7 + ph)) * thin / 2;
    const wob = (Math.sin(t * 2.1 - s * 4 + ph * 1.5) * 4 + Math.sin(t * 4.7 - s * 9) * 1.2) * s;
    const cx = c[i][0] + nx * wob, cy = c[i][1] + ny * wob + s * s * 3 * Math.sin(t * 1.3 + ph);
    Lp.push([cx + nx * w, cy + ny * w]);
    Rp.push([cx - nx * w, cy - ny * w]);
    Cl.push([cx + nx * w * 0.42, cy + ny * w * 0.42]);
    Cr.push([cx - nx * w * 0.42, cy - ny * w * 0.42]);
    if (s > 0.3 && s < 0.85) Sh.push([cx + nx * w * 0.55, cy + ny * w * 0.55]);
  }
  const tip = c[N], a = c[N - 1];
  let tx = tip[0] - a[0], ty = tip[1] - a[1];
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl; ty /= tl;
  const cap = (l, r, k) => {
    const lw = l[N], rw = r[N];
    const rr = Math.hypot(lw[0] - rw[0], lw[1] - rw[1]) * 0.7 * k;
    return `C ${f2(lw[0] + tx * rr)} ${f2(lw[1] + ty * rr)} ${f2(rw[0] + tx * rr)} ${f2(rw[1] + ty * rr)} ${f2(rw[0])} ${f2(rw[1])}`;
  };
  const l2s = (pts) => pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join(" L ");
  const path = (l, r, k) => "M " + l.map((p) => `${f2(p[0])} ${f2(p[1])}`).join(" L ") + " " + cap(l, r, k) +
    " L " + r.slice().reverse().map((p) => `${f2(p[0])} ${f2(p[1])}`).join(" L ") + " Z";
  const shine = Sh.length > 1 ? "M " + Sh.map((p) => `${f2(p[0])} ${f2(p[1])}`).join(" L ") : "";
  // the edge stroke is open at the root, so the tentacle grows out of the body without a seam line
  const edge = "M " + l2s(Lp) + " " + cap(Lp, Rp, 1) + " L " + l2s(Rp.slice().reverse());
  return { outline: path(Lp, Rp, 1), edge, core: path(Cl, Cr, 0.6), shine, tip, root: c[0], rootW };
}

let heldTip = null;
function tipTarget(side, tip, front) {
  const m = side === "L" ? 1 : -1;
  if (front === "desk") {                    // from the side of the body, over the front of the desk
    const p1 = [-104 * m, -2];
    return [[-80 * m, -26], p1, [tip[0] + (p1[0] - tip[0]) * 0.45, tip[1] - 16], tip];
  }
  if (front) {                               // reach around the side and come in front of the body
    const p1 = [-104 * m, -6];
    return [[-74 * m, -34], p1, [tip[0] + (p1[0] - tip[0]) * 0.35, tip[1] + 24], tip];
  }
  const p1 = [-112 * m, -46];
  return [[-58 * m, -40], p1, [tip[0] + (p1[0] - tip[0]) * 0.45, Math.min(tip[1], p1[1]) - 16], tip];
}
function updateTentacles(dt, t, ex, groupT) {
  const pal = PAL[S.element];
  vis(G.TENT, !S.melt); vis(G.TENT_FRONT, !S.melt);
  tf(G.TENT, groupT); tf(G.TENT_FRONT, groupT);
  heldTip = null;
  for (const side of ["L", "R"]) {
    const st = TENT[side], hand = HANDS[side];
    const m = side === "L" ? 1 : -1;
    const handOn = !!hand.drawPreset && (!!hand.preset || hand.show > 0.05);
    const holding = side === "L" && CFG.acc.held && CFG.acc.heldPlace === "hand";
    const always = S.hands === "on", never = S.hands === "off";
    let target = null, show = false, desk = false;
    if (handOn) {
      target = tipTarget(side, presetPose(side).tip, PRESETS[hand.drawPreset].front);
      show = !!hand.preset;
    } else if (holding) {
      const sip = IDLE && IDLE.name === "sip" ? Math.sin(Math.PI * clamp((t - IDLE.t0) / IDLE.dur, 0, 1)) : 0;
      target = tipTarget(side, [lerp(-126, -40, sip), lerp(-38, -44, sip) + Math.sin(t * 1.4) * 2]);   // sips the drink now and then
      show = true;
    } else if (ROOM && ROOM.reading && !never && sceneInfo() && sceneInfo().hand) {   // reading: tentacles hold the book, one turns pages
      target = tipTarget(side, sceneInfo().hand[side], "desk");
      show = true; desk = true;
    } else if (ex.hands === "cheer" && !never) {
      const P0 = POSES.cheer;
      target = ["p0", "p1", "p2", "p3"].map((k) => [P0[k][0] * m, P0[k][1]]);
      show = true;
    } else if (S.bongo && (S.keyboard || S.mouse) && !never) {
      if (side === "L" && S.mouse && !holding && (always || t - MOUSE.last < 2.2)) {
        const [mx, my] = mousePos();
        target = tipTarget(side, [mx, my - 7 + KBY], "desk");
        show = true; desk = true;
      } else if (S.keyboard && keySide[side] !== null && (always || t - lastKeyT[side] < 2.2)) {
        const [kx, ky] = keyPos(keySide[side]);
        target = tipTarget(side, [kx, ky - 5 + KBY], "desk");
        show = true; desk = true;
      } else if (always && S.keyboard) {
        const [kx, ky] = keyPos(KB.idx[side === "L" ? "k" : "s"]);
        target = tipTarget(side, [kx, ky - 5 + KBY], "desk");
        show = true; desk = true;
      }
    } else if (!never && !S.bongo && S.keyboard && (always || t - lastActivity < 1.6)) {
      const P0 = POSES.type;
      target = ["p0", "p1", "p2", "p3"].map((k) => [P0[k][0] * m, P0[k][1]]);
      show = true;
    }
    if (S.melt) show = false;
    if (!target) target = st.pts ? st.pts.map((p) => p.slice()) : tipTarget(side, [-64 * m, 31]);
    if (!st.pts) st.pts = target.map((p) => p.slice());
    const follow = handOn ? [0.4, 0.22, 0.16, 0.2] : S.bongo ? [0.4, 0.25, 0.2, 0.28] : [0.4, 0.18, 0.1, 0.07];
    for (let i = 0; i < 4; i++) {
      const k = 1 - Math.pow(1 - follow[i], dt * 60);
      st.pts[i][0] += (target[i][0] - st.pts[i][0]) * k;
      st.pts[i][1] += (target[i][1] - st.pts[i][1]) * k;
    }
    st.tapV += (-st.tapY * 520 - st.tapV * 15) * dt;
    st.tapY += st.tapV * dt;
    const pts = st.pts.map((p) => p.slice());
    pts[3][1] += st.tapY * 0.12;
    pts[2][1] += st.tapY * 0.05;
    if (ex.hands === "cheer" && !handOn && !holding) {
      const w = Math.sin(t * 7 + (side === "L" ? 0 : Math.PI));
      pts[3][0] += w * 10;
      pts[2][0] += w * 4;
    }
    const goal = show ? 1 : 0;
    st.ev += ((goal - st.e) * (goal > st.e ? 90 : 40) - st.ev * (goal > st.e ? 10 : 9)) * dt;
    st.e = clamp(st.e + st.ev * dt, 0, 1.15);
    const el = st.el;
    const wantFront = (handOn && PRESETS[hand.drawPreset].front) || (desk && !handOn) ? G.TENT_FRONT : G.TENT;
    if (el.g.parentNode !== wantFront) wantFront.appendChild(el.g);
    if (st.e < 0.02) { vis(el.g, false); drawHand(side, pts[3], groupT, t); continue; }
    vis(el.g, true);
    const shp = tentacleShape(pts, st.e, t, side);
    el.outer.setAttribute("d", shp.outline);
    el.outer.setAttribute("fill", pal[0]);
    el.outer.setAttribute("fill-opacity", (EL[S.element] || EL.purple).op);
    el.edge.setAttribute("d", shp.edge);
    el.edge.setAttribute("stroke", pal[1]);
    el.rootBlob.setAttribute("cx", f2(shp.root[0])); el.rootBlob.setAttribute("cy", f2(shp.root[1]));
    el.rootBlob.setAttribute("rx", f2(shp.rootW * 0.62)); el.rootBlob.setAttribute("ry", f2(shp.rootW * 0.5));
    el.rootBlob.setAttribute("fill", pal[0]);
    el.core.setAttribute("d", shp.core);
    el.core.setAttribute("fill", pal[2]);
    el.shine.setAttribute("d", shp.shine);
    drawHand(side, shp.tip, groupT, t);
    if (holding && st.e > 0.6) heldTip = shp.tip;
  }
}

// ------------------------------------------------------------------ living jelly body
function closedPath(pts) {
  const n = pts.length;
  let d = `M ${f2(pts[0][0])} ${f2(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ` C ${f2(p1[0] + (p2[0] - p0[0]) / 6)} ${f2(p1[1] + (p2[1] - p0[1]) / 6)} ${f2(p2[0] - (p3[0] - p1[0]) / 6)} ${f2(p2[1] - (p3[1] - p1[1]) / 6)} ${f2(p2[0])} ${f2(p2[1])}`;
  }
  return d + " Z";
}

function deform(pts, D, height) {
  const cy = -height * 0.45;
  return pts.map(([x, y]) => {
    const h = clamp(-y / height, 0, 1);
    const th = Math.atan2(y - cy, x);
    const r = D.amp * (Math.sin(th * 3 + D.t * 1.3) * 1.1 + Math.sin(th * 5 - D.t * 1.9) * 0.6 + Math.sin(th * 2 - D.t * 0.7) * 0.8)
              * (0.35 + h * 0.65)
            + D.vib * Math.sin(th * 4 + D.t * 13) * (0.3 + h);               // jiggle after bumps
    const dx = x, dy = y - cy, len = Math.hypot(dx, dy) || 1;
    let nx = x + (dx / len) * r, ny = y + (dy / len) * r;
    if (h < 0.05) ny = Math.max(ny, y - 0.5);
    nx += D.drag * Math.pow(h, 1.5);                    // top trails behind movement
    nx += x * D.spread * (1 - h);                       // bottom spreads when squished
    nx += D.lean * Math.sin(h * Math.PI);               // mass shifts toward where you turn
    ny += D.sag * Math.sin(h * Math.PI) * (1 - Math.abs(x) / 110);   // nodding sloshes the middle
    for (const dn of D.dents || []) {                        // pokes / squeezes / bonks push the jelly in
      const dd = Math.hypot(nx - dn.x, ny - dn.y);
      if (dd < dn.r) { const f = Math.pow(1 - dd / dn.r, 2) * dn.depth; nx += dn.dir[0] * f; ny += dn.dir[1] * f; }
    }
    return [nx, ny];
  });
}

// ------------------------------------------------------------------ physics
const P = { bx: 0, vx: 0, sq: 0, vs: 0, inflate: 0 };
const SPR = { fx: { x: 0, v: 0 }, fy: { x: 0, v: 0 }, roll: { x: 0, v: 0 }, z: { x: 1, v: 0 } };
function spring(s, target, k, c, dt) { s.v += ((target - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; }
let wasTalking = false, prevVx = 0, lastMouth = 0;
let IDLE = null, lastBusy = 0, nextIdle = 8, idleGX = 0;
const melt0 = () => S.melt;
const WOB = { x: 0, v: 0 }, FIT = { dx: 0, dy: 0, k: 1, kw: 1 }, REST = {};   // jelly wobble; how the head moved / how wide it is (hats and hair follow it)
const HB = { x: 0, v: 0 }, HY = { x: 0, v: 0 };          // bouncy accessories (angle + vertical lag)

function applyZoom(z) {
  // closer -> bigger, further -> smaller and a little higher (towards the horizon)
  const ay = -20;
  const w = BASE_VB.w / z, h = BASE_VB.h / z;
  svg.setAttribute("viewBox", `${f2(BASE_VB.x / z)} ${f2(ay + (BASE_VB.y - ay) / z)} ${f2(w)} ${f2(h)}`);
}

// ------------------------------------------------------------------ frame
let lastT = performance.now();

function frame(now) {
  if (now <= lastT) { if (!frame.manual) requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;

  if (DEMO) demoFace(t); else if (PREVIEW) previewFace(t); else track(now);

  if (raw.found) { faceFound = true; lastFaceTime = now; calibrate(); }
  else if (now - lastFaceTime > 500) faceFound = false;

  const kPose = 1 - Math.pow(2e-4, dt);
  const kExp = 1 - Math.pow(1e-5, dt);
  for (const k of ["yaw", "pitch", "roll", "x"]) F[k] += ((faceFound ? raw[k] - base[k] : 0) - F[k]) * kPose;
  const lmOK = raw.irisX !== undefined && calib.n >= 30;
  const tgx = faceFound ? clamp(raw.gazeX * 0.5 + (lmOK ? (raw.irisX - base.irisX) * 2.6 : 0), -1.3, 1.3) : 0;
  const tgy = faceFound ? clamp(raw.gazeY * 0.5 + (lmOK ? (raw.irisY - base.irisY) * 3.2 : 0), -1.3, 1.3) : 0;
  F.gazeX += (tgx - F.gazeX) * kExp; F.gazeY += (tgy - F.gazeY) * kExp;
  F.jaw += ((faceFound ? raw.jaw : 0) - F.jaw) * kExp;
  for (const k of CH) {
    const rv = faceFound ? (raw.bs[k] || 0) : 0;
    const nv = clamp((rv - base[k]) / Math.max(0.15, 1 - base[k]), 0, 1);
    E[k] += (nv - E[k]) * kExp;
  }
  const tongueN = faceFound && calib.n >= 30 ? clamp((raw.tongueRG - base.tongueRG) / 0.3, 0, 1) : 0;
  E.tongue += (tongueN - E.tongue) * kExp;
  if (raw.feat && faceFound) {
    if (FS.length !== raw.feat.length) FS = raw.feat.slice();
    for (let i = 0; i < FS.length; i++) FS[i] += (raw.feat[i] - FS[i]) * kExp;
  }
  updateTraining(t);
  updateEyes(dt);
  updateSaccade(dt, t);
  detectShake(dt, t);
  updateHands(dt, t);
  updateExpression(dt, t);
  const ex = EX[expr];
  const eyeO = eyeOpenness(t);
  const pop = 0.5 + 0.5 * easeOutBack(clamp((t - exprChangeT) / 0.22, 0, 1));   // faces pop in on change

  // --- depth: move back / forward with you
  const zTarget = S.depth && faceFound && base.faceW > 0 ? clamp(Math.pow(raw.faceW / base.faceW, 0.85), 0.6, 1.45) : (S.depth ? SPR.z.x : 1);
  applyZoom(spring(SPR.z, zTarget, 30, 9, dt));

  // --- mouth: mic does the talking, camera adds big openings (yawn, shock, laugh)
  updateMic(dt);
  const camOpen = smooth(0.35, 0.7, F.jaw);                 // big openings (yawn / gasp)
  const camTalk = smooth(0.08, 0.5, F.jaw);                 // your real mouth movement
  const mouth = Math.max(micEnv, camTalk);
  lastMouth = mouth;
  const talking = mouth > 0.12;
  if (talking && !wasTalking) P.vs -= 0.8;
  wasTalking = talking;

  // --- idle personality: when you're quiet and still, the slime does little things on its own
  const tempOn = S.temp && t < S.temp.until;
  if (talking || Math.abs(SPR.fx.v) > 25 || (expr !== "neutral" && !tempOn) || t - lastActivity < 2 || ANIMS.length) lastBusy = t;
  if (!IDLE && !melt0() && CFG.idle !== false && t - lastBusy > 6 && t > nextIdle) {
    const opts = ["look", "stretch", "bounce", "hum", "look"];
    if (CFG.acc.held && CFG.acc.heldPlace === "hand") opts.push("sip", "sip");
    const name = opts[Math.floor(Math.random() * opts.length)];
    IDLE = { name, t0: t, dur: { look: 2.6, stretch: 1.5, bounce: 1.1, hum: 2.2, sip: 2.4 }[name] };
    nextIdle = t + 7 + Math.random() * 7;
    if (name === "hum") S.temp = { name: "happy", until: t + 2.2 };
    if (name === "bounce") sfx("boing");
  }
  if (IDLE && (t - IDLE.t0 > IDLE.dur || t - lastBusy < 0.05)) IDLE = null;
  const idleA = IDLE ? (t - IDLE.t0) / IDLE.dur : 0;
  idleGX = IDLE && IDLE.name === "look" ? (idleA < 0.45 ? -5.5 : idleA < 0.9 ? 5.5 : 0) : idleGX * 0.85;

  // --- flowing motion (under-damped springs = jelly overshoot)
  const ball = S.shape === "ball", J = clamp(CFG.jiggle ?? 1, 0, 2), loose = (ball ? 1.5 : 1) * J;      // J = jiggle slider
  const damp = (c) => c / (0.55 + 0.45 * Math.max(0.25, loose));                                         // looser jelly rings longer
  const fx = spring(SPR.fx, clamp(F.yaw * 60, -30, 30), 160, damp(12), dt);
  const fy = spring(SPR.fy, clamp(F.pitch * 140, -28, 28), 160, damp(11), dt);          // nodding: much stronger now
  const rollT = clamp(F.roll * 57.3 * 0.95, -28, 28) + (ex.tilt || 0);
  const roll = spring(SPR.roll, rollT * (ball ? 1.15 : S.toon ? 0.45 : 1), 110, damp(9), dt) + (ex.wobble ? Math.sin(t * 6) * 9 : 0) + animContrib(t).roll;
  const turn = fx / 30;
  const targetX = clamp(F.x * 45 + F.yaw * 26, -55, 55) + (ex.rumble ? Math.sin(t * 40) * 1.6 * ex.rumble : 0)
                + (ex.jitter ? Math.sin(t * 27) * 1.2 : 0);
  P.vx += ((targetX * (ball ? 1.25 : 1) - P.bx) * (ball ? 105 : 90) - P.vx * damp(6.5)) * dt;
  P.bx += P.vx * dt;
  const accel = (P.vx - prevVx) / Math.max(dt, 1e-3);
  prevVx = P.vx;
  P.vs += (-P.sq * (ball ? 165 : 190) - P.vs * damp(4.5)) * dt - Math.min(2, Math.abs(accel) * 0.00018 * loose) - Math.abs(SPR.fy.v) * 0.0006 * loose * Math.min(1.5, dt * 60);
  spring(WOB, clamp(-P.vx * 0.055 - SPR.roll.v * 0.03, -10, 10) * loose * (S.toon ? 0.3 : 1), 150, damp(6), dt);                  // the body shears and swings back
  P.sq += P.vs * dt;
  P.inflate += ((ex.inflate || 0) - P.inflate) * Math.min(1, dt * 8);
  const breathe = Math.sin(t * 2.2) * 0.014 + Math.sin(t * 0.9) * 0.007;
  const bounce = ex.bounce ? Math.abs(Math.sin(t * 7)) * 0.07 : 0;
  const idleSq = IDLE && IDLE.name === "stretch" ? 0.17 * Math.sin(Math.PI * idleA) : 0;
  const anim = animContrib(t);
  const squash = clamp(breathe + P.sq + bounce + idleSq + anim.sq + (ex.stretch || 0) - (ex.droop || 0) - fy * 0.0045 +
                       (talking ? Math.sin(t * 18) * 0.014 * (0.5 + loose * 0.5) * mouth : 0), ball ? -0.34 : -0.26, ball ? 0.34 : 0.26) * (S.toon ? 0.5 : 1);
  const grow = (1 + P.inflate) * (ex.small || 1);
  const sy = (1 + squash) * grow, sx = (1 - squash * 0.8) * grow * (1 + anim.sx);
  const hopY = bounce * -60 + fy * 0.25 + anim.hop
    + (IDLE && IDLE.name === "bounce" ? -Math.abs(Math.sin(idleA * Math.PI * 2)) * 12 : 0);
  const bodyT = `translate(${f2(P.bx)} ${f2(hopY)}) rotate(${f2(roll)}) skewX(${f2(-turn * 3 + WOB.x)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`;

  const rig = S.toon ? 0.3 : 1;                 // toon = firm jelly: the outline keeps its shape
  const D = {
    t,
    amp: (ball ? 0.5 + Math.min(1.6, Math.abs(P.vx) * 0.012) * loose : 1.5 + Math.min(3.2, (Math.abs(P.vx) + Math.abs(SPR.fx.v) * 0.25 + Math.abs(SPR.fy.v) * 0.25) * 0.025)) * (S.toon ? 0.15 : 1),
    vib: clamp(Math.abs(P.vs) * 2.2, 0, 3.5) * (0.4 + 0.6 * J) * rig,
    drag: clamp(-P.vx * 0.16 - SPR.fx.v * 0.04, -30, 30) * rig,
    spread: clamp(-P.sq * 0.6, -0.1, 0.15) * rig,
    lean: turn * 6 * rig,
    sag: clamp(SPR.fy.v * 0.05, -7, 7) * rig,
    dents: animDents(t),
  };

  const el = S.element, melt = S.melt;
  const bodyGroup = el === "void" ? "ELEMENT_VOID" : "BODY";
  vis(G.BODY, !melt && el !== "void");
  if (L.rim_light) L.rim_light.style.display = ball ? "none" : "";
  for (const e of ELEMENTS) vis(G[`ELEMENT_${e.toUpperCase()}`], !melt && e === "void" && el === "void");
  for (const g of [G.ELIN, G.ELOUT, G.ELBACK]) vis(g, !melt);
  vis(G.FACE, !melt);
  vis(G.HEADSET, !melt && S.headset);
  vis(G.MELT_FORM, melt);
  vis(G.GROUND, !melt);

  tf(G.GROUND, `translate(${f2(P.bx * 0.8)} 0) scale(${(sx * (1 - Math.abs(P.sq)) * (1 + hopY / 200)).toFixed(3)} 1)`);

  if (melt) {
    const dOuter = closedPath(deform(SHAPES.melt, { ...D, amp: D.amp * 1.3 }, 55));
    const dCore = closedPath(deform(SHAPES.meltCore, { ...D, amp: D.amp * 1.3 }, 55));
    for (const p of DEF.MELT_FORM.outer) p.setAttribute("d", dOuter);
    for (const p of DEF.MELT_FORM.core) p.setAttribute("d", dCore);
    tf(G.MELT_FORM, `translate(${f2(P.bx * 0.5)} 0) scale(${f2(1 + Math.sin(t * 2) * 0.02)} ${f2(1 + P.sq)})`);
  } else {
    const bodyPts = deform(SHAPES.body, D, 125);
    const dOuter = closedPath(bodyPts);
    {                                            // where is the top of the head now, and how wide is it there?
      const measure = (pts) => {
        let top = 1e9; for (const p of pts) if (p[1] < top) top = p[1];
        let n = 0, cx = 0, l = 0, r = 0, l2 = 0, r2 = 0;
        for (const [x, y] of pts) { if (y < top + 14) { cx += x; n++; } if (y < top + 36) { l = Math.min(l, x); r = Math.max(r, x); } if (y < top + 75) { l2 = Math.min(l2, x); r2 = Math.max(r2, x); } }
        return { top, cx: cx / Math.max(1, n), w: r - l, w2: r2 - l2 };
      };
      if (!REST.dome) REST.dome = measure(SHAPES.dome);
      const M = measure(bodyPts), k = Math.min(1, dt * 30);
      FIT.dx += (M.cx - FIT.dx) * k; FIT.dy += (M.top - REST.dome.top - FIT.dy) * k;
      FIT.k += (clamp(M.w / REST.dome.w, 0.7, 1.15) - FIT.k) * k; FIT.kw += (clamp(M.w2 / REST.dome.w2, 0.7, 1.15) - FIT.kw) * k;
    }
    if (G.TOON && S.toon && S.element !== "void") {     // lit from the front, upper left: shadow hugs the lower right edge
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [x, y] of bodyPts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = 0.93;
      G.TOON_SHADE.setAttribute("d", dOuter); G.TOON_LIT.setAttribute("d", dOuter);
      tf(G.TOON_LIT, `translate(${f2(cx - 7)} ${f2(cy - 8)}) scale(${k}) translate(${f2(-cx)} ${f2(-cy)})`);
    }
    if (G.PBODY && S.element !== "void") {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [x, y] of bodyPts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const ox = fx * 0.12 + D.drag * 0.1;
      const im = G.PBODY_IM, set = (k, v) => im.setAttribute(k, f2(v));
      set("x", x0 - 4 + Math.min(ox, 4)); set("y", y0 - 3); set("width", x1 - x0 + 8); set("height", y1 - y0 + 6);
      const tex = bodyPic(PAL[S.element] || PAL.purple, ball);
      if (tex !== bodyTex) { bodyTex = tex; im.setAttribute("href", tex); }
    }
    // the dark core oozes slowly like a lava lamp
    const dCore = closedPath(deform(SHAPES.core, { ...D, amp: D.amp * 1.9 + 1.2, t: t * 0.6 + 0.7 }, 125));
    document.getElementById("slimeClipPath").setAttribute("d", dOuter);
    updateLava(t, dCore, `translate(${f2(fx * 0.4 + D.drag * 0.2)} ${f2(fy * 0.4)})`);
    if (FXU) FXU(t);
    tf(G.ELOUT, bodyT); tf(G.ELBACK, bodyT);
    for (const p of DEF[bodyGroup].outer) p.setAttribute("d", dOuter);
    for (const p of DEF[bodyGroup].core) p.setAttribute("d", dCore);
    const g = G[bodyGroup];
    tf(g, bodyT);
    for (const layer of g.children) {
      const n = layer.dataset.name;
      if (!n) continue;                      // lava / element layers have no name
      if (n.endsWith("jelly_core")) tf(layer.firstElementChild, `translate(${f2(fx * 0.4 + D.drag * 0.2)} ${f2(fy * 0.4)})`);
      else if (n.includes("shine")) tf(layer, `translate(${f2(-fx * 0.3 + D.drag * 0.75)} ${f2(-fy * 0.3)})`);
      else if (n.endsWith("_extras")) tf(layer, `translate(${f2(fx * 0.15 + D.drag * 0.9)} 0)`);
      else if (n.endsWith("rim_light")) tf(layer, `translate(${f2(D.drag * 0.05)} 0)`);
    }
  }

  const tentT = `translate(${f2(P.bx)} ${f2(hopY)}) rotate(${f2(roll * 0.6)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`;
  updateTentacles(dt, t, ex, tentT);

  // --- face
  const faceDrag = D.drag * 0.4;
  const cover = PAINTED && CFG.acc.hat && COVER[CFG.acc.hat] || null;
  const slide = cover ? 0.15 : ball ? 1.2 : 1;                  // ball: the face slides around the sphere and narrows near its edge
  tf(G.FACE, `${bodyT} translate(${f2(fx * slide + (cover ? FIT.dx * 0.8 : faceDrag))} ${f2(fy * slide + (cover ? FIT.dy : ball ? -6 : 0))}) translate(0 -45) scale(${((1 - Math.abs(turn) * (ball ? 0.16 : 0.06)) * (ball ? 0.95 : 1)).toFixed(3)} ${ball ? (1 - Math.abs(fy) / 28 * 0.1).toFixed(3) : 1}) translate(0 45)`);
  const glasses = CFG.acc.eyes, darkG = EYES_DARK.has(glasses) && !melt;
  const wideK = (ex.wide || 1) * (1 + E.eyeWide * 0.4) * (glasses && !darkG ? 0.8 : 1);   // eyes look smaller behind clear glasses
  for (const side of ["L", "R"]) {
    const ex0 = side === "L" ? -32 : 32, ey = -54, hole = cover ? `translate(${(side === "L" ? -1 : 1) * cover.dx} ${cover.dy}) ` : "";
    let kind = ex.eyes;
    if (kind === "wink") kind = side === "L" ? "happy" : "open";
    if (kind === "confused") kind = side === "L" ? "open" : "halflid";
    const sizeK = 1 + (side === "L" ? -turn : turn) * 0.04;
    const o = kind === "open" ? eyeO : 1;
    const showOpen = kind === "open" && o > 0.1;
    const sy2 = Math.max(o, 0.06) * pop;
    // eyelid closes from the top: scale toward a point a bit below the eye centre
    const eyeT = `${hole}translate(${ex0} ${ey + 5}) scale(${(sizeK * wideK).toFixed(3)} ${(sizeK * wideK * sy2).toFixed(3)}) translate(${-ex0} ${-ey - 5})`;
    for (const part of ["white", "iris", "highlight"]) {
      const layer = L[`eye_${side}_${part}`];
      vis(layer, showOpen && !darkG);
      if (!showOpen || darkG) continue;
      let t2 = eyeT;
      const gx = clamp(F.gazeX * 7.5 + turn * 2 + sac.x + idleGX, -7, 7), gy = clamp(F.gazeY * 5 + sac.y, -5, 5);
      if (part === "iris") t2 += ` translate(${f2(gx)} ${f2(gy)}) translate(${ex0} ${ey + 2}) scale(${f2(1 / (1 + E.eyeWide * 0.25))}) translate(${-ex0} ${-ey - 2})`;
      if (part === "highlight") t2 += ` translate(${f2(gx * 0.35)} ${f2(gy * 0.2)}) translate(${ex0 - 3.5} ${ey - 3}) scale(${f2(1 + Math.sin(t * 3 + ex0) * 0.12)}) translate(${-ex0 + 3.5} ${-ey + 3})`;
      tf(layer, t2);
    }
    for (const k of EYE_KINDS) {
      const layer = L[`eye_${side}_${k}`];
      // closed line fades in as the lid comes down during a blink
      const blinkLine = k === "closed" && kind === "open" && o < 0.45;
      const on = (k === kind || blinkLine) && !darkG;
      vis(layer, on);
      if (!on) continue;
      layer.style.opacity = blinkLine ? clamp(1 - (o - 0.05) / 0.4, 0, 1) : 1;
      let extra = "";
      if (k === "spiral") extra = ` rotate(${f2((t * 400) % 360)} ${ex0} ${ey})`;
      if (k === "star") extra = ` translate(${ex0} ${ey}) scale(${f2(1 + Math.sin(t * 9) * 0.1)}) translate(${-ex0} ${-ey})`;
      if (k === "shock") extra = ` translate(${ex0} ${ey}) scale(${f2(1.05 + Math.sin(t * 30) * 0.03)}) translate(${-ex0} ${-ey})`;
      if (k === "happy" || k === "angry" || k === "halflid") extra = ` translate(0 ${f2(Math.sin(t * 2.4) * 0.6)})`;
      const ps = blinkLine ? 1 : pop;
      tf(layer, `${hole}translate(${ex0} ${ey}) scale(${sizeK.toFixed(3)} ${(sizeK * ps).toFixed(3)}) translate(${-ex0} ${-ey})${extra}`);
    }
  }

  for (const s of ["blush_L", "blush_R"]) {
    vis(L[s], ex.blush > 0);
    if (L[s]) { L[s].style.opacity = ex.blush * (0.9 + Math.sin(t * 1.7) * 0.1); }
  }

  let m = ex.idle;
  if (camOpen > 0.5) m = ex.big || ex.talk;
  else if (talking) m = ex.talk;
  const scalable = ["mouth_talk", "mouth_shout", "mouth_grin", "mouth_yawn", "mouth_wide"].includes(m);
  let mScale = 1;
  if (scalable) mScale = m === "mouth_talk" ? 0.3 + mouth * 0.95 : m === "mouth_yawn" ? 0.6 + camOpen * 0.5 : m === "mouth_wide" ? 0.82 + Math.max(mouth, camOpen) * 0.3 + Math.sin(t * 9) * 0.03 : (talking ? 0.55 + mouth * 0.6 : 0.85);
  if (m === "mouth_tongue") mScale = 1 + Math.sin(t * 6) * 0.06;
  // talking / shouting use the soft blobby slime mouth instead of the half-moon
  const dyn = m === "mouth_talk" || m === "mouth_shout";
  vis(G.DYNMOUTH, dyn);
  if (dyn) {
    const a = m === "mouth_shout" ? Math.max(0.65, mouth) : mouth;
    // vowel shape from your voice (wide "ee" <-> round "oo"); wobbles on its own when there's no mic
    const v = micOK && !DEMO && micEnv > 0.1 ? vowel : 0.5 + 0.5 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1);
    const w = (4.5 + 5 * v + 6 * a) * pop, h = (2 + 19 * a * (1.15 - 0.4 * v)) * pop, y0 = -37;
    const d = `M ${f2(-w)} ${y0} C ${f2(-w * 0.45)} ${f2(y0 - 2.4)} ${f2(w * 0.45)} ${f2(y0 - 2.4)} ${f2(w)} ${y0} C ${f2(w * 1.05)} ${f2(y0 + h * 0.75)} ${f2(w * 0.55)} ${f2(y0 + h)} 0 ${f2(y0 + h)} C ${f2(-w * 0.55)} ${f2(y0 + h)} ${f2(-w * 1.05)} ${f2(y0 + h * 0.75)} ${f2(-w)} ${y0} Z`;
    const hole = CFG.acc.mouthStyle === "hole";
    vis(DM.tongue, !hole);
    DM.path.setAttribute("fill", hole ? "#0b0510" : "#3A1838");
    DM.path.setAttribute("d", d);
    document.getElementById("mouthClipPath").setAttribute("d", d);
    DM.tongue.setAttribute("cx", "0"); DM.tongue.setAttribute("cy", f2(y0 + h * 0.95));
    DM.tongue.setAttribute("rx", f2(w * 0.6)); DM.tongue.setAttribute("ry", f2(Math.max(1, h * 0.42)));
    DM.shine.setAttribute("d", `M ${f2(-w * 0.55)} ${f2(y0 + 1.2)} Q 0 ${f2(y0 - 0.6)} ${f2(w * 0.3)} ${f2(y0 + 0.6)}`);
  }
  if (m === "mouth_wide") vis(G.WIDE_TONGUE, CFG.acc.mouthStyle !== "hole");
  for (const name of MOUTHS) {
    vis(L[name], name === m && !dyn);
    if (name === m) tf(L[name], `translate(0 -36) scale(${f2(m === "mouth_talk" ? 1 + mouth * 0.15 : 1)} ${(mScale * pop).toFixed(3)}) translate(0 36)`);
  }

  vis(G.HEADSET, false);
  vis(G.HS, !melt && !!headsetType());
  if (!melt && headsetType()) {
    if (PAINTED) {                              // the whole headset is worn by the jelly: same stretch, sway and wobble
      tf(G.HS, `${bodyT} translate(${f2(FIT.dx * 0.6)} ${f2(FIT.dy * 0.85)}) rotate(${f2(clamp(HB.x * loose, -18, 18) * 0.2)} 0 -70) scale(${f2(FIT.kw)} 1)`);
      for (const k of ["band", "cupL", "cupR", "mic"]) G["HS_" + k].removeAttribute("transform");
    } else {
    tf(G.HS, bodyT);
    tf(G.HS_band, `translate(${f2(fx * 0.12 + D.drag * 0.85)} ${f2(fy * 0.1)})`);
    tf(G.HS_cupL, `translate(${f2(fx * 0.25 + D.drag * 0.45)} ${f2(fy * 0.2)})`);
    tf(G.HS_cupR, `translate(${f2(fx * 0.25 + D.drag * 0.45)} ${f2(fy * 0.2)})`);
    tf(G.HS_mic, `translate(${f2(fx * 0.6 + faceDrag * 0.8)} ${f2(fy * 0.65)})`);
    }
  }

  // accessories ride the jelly
  const accOn = !melt;
  for (const g of [G.HAIR_OL, G.HAIR_FILL, G.HAIR_TOP, G.ACC_FACE, G.ACC_HEAD, G.ACC_HELD]) vis(g, accOn);
  vis(G.CATEARS, accOn && S.headset && CFG.catEars);
  vis(G.ACC_DESK, !melt && (S.keyboard || S.mouse));
  spring(HB, clamp(-P.vx * 0.09 - SPR.fx.v * 0.025, -16, 16), 70, 6, dt);     // hats lag and wobble when you move
  spring(HY, clamp(-P.sq * 40, -10, 10), 120, 7, dt);
  const lift = Math.min(0, HY.x * loose) + Math.min(0, -Math.abs(P.vs) * loose * 0.6);                         // hats hop up, never sink in
  const topT = `${bodyT} translate(${f2(FIT.dx)} ${f2(FIT.dy + lift)}) rotate(${f2(clamp(HB.x * loose, -18, 18) * 0.6)} 0 -118) translate(0 -118) scale(${f2(FIT.k)} 1) translate(0 118)`;
  const bigHair = PAINTED && CFG.acc.hair && CFG.acc.hair !== "drips" && CFG.acc.hair !== "ahoge" && !cover;
  const small = CFG.acc.hat === "crown" || CFG.acc.hat === "partyhat";
  const onHair = !bigHair ? "" : small ? " translate(0 -36)" : " translate(0 -20) translate(0 -118) scale(1.18 1) translate(0 118)";
  tf(G.ACC_HEAD, topT); tf(G.HAT_BACK, topT + onHair); vis(G.HAT_BACK, !melt); tf(G.ACC_hat, onHair.trim());
  tf(G.ACC_side, bigHair ? "translate(0 -22)" : ""); tf(G.ACC_horns, bigHair ? "translate(0 -26)" : "");
  tf(G.ACC_halo, `translate(${f2(-D.drag * 0.3)} ${f2(Math.sin(t * 2) * 2.5 - (bigHair ? CFG.acc.hat ? 50 : 32 : CFG.acc.hat ? 42 : 0))})`);
  tf(G.CATEARS, `${bodyT} translate(${f2(fx * 0.12 + D.drag * 0.85)} ${f2(fy * 0.1)})`);
  tf(G.ACC_FACE, `${G.FACE.getAttribute("transform")} translate(0 ${f2(HY.x * 0.3)}) rotate(${f2(HB.x * 0.25)} 0 -54)`);
  // wings flap gently, more when you move
  vis(G.WINGS, !melt && !!CFG.acc.wings);
  if (CFG.acc.wings && !melt) {
    const fast = CFG.acc.wings === "fairy" ? Math.sin(t * 16) * 9 : 0;
    const flap = Math.sin(t * 2.6) * 7 + fast + clamp(Math.abs(P.vx) * 0.05, 0, 12);
    tf(G.WINGS, `translate(${f2(P.bx)} ${f2(hopY)}) rotate(${f2(roll * 0.6)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`);
    tf(G.WING_R, `rotate(${f2(-flap + HB.x * 0.4)} 60 -70)`);
    tf(G.WING_L, `rotate(${f2(flap + HB.x * 0.4)} -60 -70)`);
  }
  if (CFG.acc.hair && !melt) {
    const slimy = CFG.acc.hairSlimy !== false;
    const hairT = PAINTED ? `${bodyT} translate(${f2(FIT.dx * 0.8)} ${f2(FIT.dy + Math.min(0, HY.x * 0.4))}) scale(${f2(FIT.kw)} 1)` : `${bodyT} translate(${f2(fx * 0.15 + D.drag * 0.7)} ${f2(fy * 0.1 + HY.x * 0.4)})`;
    const palH = PAL[S.element] || PAL.purple;
    const hp = hairPic(CFG.acc.hair, slimy, slimy ? [shade(palH[1], 0.75), shade(palH[2], 0.75), palH[2], shade(palH[2], 1.35), "#ffffff"] : CFG.acc.hairColor || "#7B4FC4");
    if (hp) {                                    // painted hair: rebuilt only when the style or colour changes
      const sway = `skewX(${f2(clamp(-D.drag * 0.12 + Math.sin(t * 1.7) * 0.5, -5, 5))})`;
      if (hp + slimy !== hairKey || !(G.HAIR_TOP.firstChild || G.HAIR_FILL.firstChild)) { hairKey = hp + slimy; G.HAIR_OL.innerHTML = ""; G.HAIR_FILL.innerHTML = slimy ? `<g>${hp}</g>` : ""; G.HAIR_TOP.innerHTML = slimy ? "" : `<g>${hp}</g>`; }
      const gg = (slimy ? G.HAIR_FILL : G.HAIR_TOP).firstChild;
      if (gg) { if (bigHair && CFG.acc.hat && !small) gg.setAttribute("clip-path", "url(#hairUnderHat)"); else gg.removeAttribute("clip-path"); }   // no hair poking through the hat
      const mv = gg && gg.querySelector(".mv");      // drips are cut to the body's own outline, so only the paint inside moves
      if (mv) { tf(mv, `translate(${f2(FIT.dx * 0.6)} ${f2(FIT.dy)}) scale(${f2(FIT.kw)} 1)`); gg.removeAttribute("transform"); }
      else if (gg) tf(gg, `translate(0 -140) ${sway} translate(0 140)`);
    } else if (slimy) {                          // slimy: made of the slime, merged into the body
      const h = hairShapes(CFG.acc.hair, t, D.drag, P.vx);
      const pal = PAL[S.element] || PAL.purple, meta = EL[S.element] || EL.purple;
      let ol = "", fl = "";
      for (const d of h.shapes) {
        ol += `<path d="${d}" fill="${pal[1]}" stroke="${pal[1]}" stroke-width="7" stroke-linejoin="round"/>`;
        fl += `<path d="${d}" fill="${pal[0]}" fill-opacity="${meta.op}"/>`;
      }
      for (const d of h.curls) {
        ol += `<path d="${d}" fill="none" stroke="${pal[1]}" stroke-width="10" stroke-linecap="round"/>`;
        fl += `<path d="${d}" fill="none" stroke="${pal[0]}" stroke-width="5" stroke-linecap="round"/>`;
      }
      for (const d of h.strands) fl += `<path d="${d}" fill="none" stroke="${pal[2]}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>`;
      if (h.shapes.length) fl += `<path d="M -62 ${f2(yt(-62) - 7)} Q -38 ${f2(yt(-38) - 13)} -12 ${f2(yt(-12) - 11)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.65"/>`;
      fl += h.ties.join("");
      G.HAIR_OL.innerHTML = ol; G.HAIR_FILL.innerHTML = fl; G.HAIR_TOP.innerHTML = "";
    } else {                                     // wig: anime hair WORN on the head, fringe over the face
      const w = wigShapes(CFG.acc.hair, t, D.drag, P.vx);
      const c = CFG.acc.hairColor || "#7B4FC4", line = "#1a1020";
      const grad = `<defs><linearGradient id="wigG" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stop-color="${shade(c, 1.25)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, 0.72)}"/></linearGradient></defs>`;
      const part = (d) => `<path d="${d}" fill="url(#wigG)" stroke="${line}" stroke-width="2.8" stroke-linejoin="round"/>`;
      let back = "", top = grad;
      for (const d of w.back) back += `<path d="${d}" fill="${shade(c, 0.85)}" stroke="${line}" stroke-width="2.8" stroke-linejoin="round"/>`;
      top += `<path d="M -84 -70 Q 0 -86 84 -70" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round" opacity="0.13"/>`;   // shadow under the fringe
      for (const d of w.front) top += part(d);
      for (const d of w.tufts) top += part(d);
      if (w.curl) top += `<path d="${w.curl}" fill="none" stroke="${line}" stroke-width="8" stroke-linecap="round"/><path d="${w.curl}" fill="none" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/>`;
      top += `<path d="${w.shine}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 7" opacity="0.4"/>`;   // anime "angel ring" shine
      top += w.ties.join("");
      G.HAIR_OL.innerHTML = back; G.HAIR_FILL.innerHTML = ""; G.HAIR_TOP.innerHTML = top;
    }
    tf(G.HAIR_OL, hairT); tf(G.HAIR_FILL, PAINTED && CFG.acc.hair === "drips" ? bodyT : hairT); tf(G.HAIR_TOP, PAINTED ? `${hairT} translate(${f2(fx * 0.18)} ${f2(Math.min(0, fy * 0.12))})` : `${bodyT} translate(${f2(fx * 0.6 + D.drag * 0.6)} ${f2(fy * 0.5 + HY.x * 0.4)})`);
  } else if (G.HAIR_OL.firstChild || G.HAIR_FILL.firstChild || G.HAIR_TOP.firstChild) { G.HAIR_OL.innerHTML = ""; G.HAIR_FILL.innerHTML = ""; G.HAIR_TOP.innerHTML = ""; }
  if (heldTip) tf(G.ACC_HELD, `${tentT} translate(${f2(heldTip[0])} ${f2(heldTip[1] + 16)}) rotate(${f2(Math.sin(t * 1.4) * 4)})`);
  vis(G.ACC_HELD, accOn && !!heldTip);
  tf(G.ACC_DESK, `translate(${S.mouse && S.keyboard ? 124 : 104} ${46 + KBY})`);
  updateKeyboard(dt, t);

  const gestFx = ["L", "R"].map((s) => HANDS[s].show > 0.5 && GESTURE_FX[HANDS[s].preset]).find(Boolean);
  tf(G.FX, `${bodyT} translate(${f2(D.drag * 0.6)} ${f2(Math.sin(t * 3) * 2)})`);
  for (const name of FXS) {
    const on = ((S.fx[name] && S.fx[name] > t) || ex.fx === name || gestFx === name) && !melt;
    vis(L[name], on);
    if (!on) continue;
    if (name === "fx_anger") tf(L[name], `translate(61 -106) scale(${f2(1 + Math.sin(t * 10) * 0.1)}) translate(-61 106)`);
    else if (name === "fx_dizzy") tf(L[name], `translate(${f2(Math.sin(t * 5) * 6)} 0)`);
    else if (name === "fx_zzz") tf(L[name], `translate(${f2(Math.sin(t * 1.5) * 3)} ${f2(-((t * 6) % 10))})`);
    else if (name === "fx_question") tf(L[name], `rotate(${f2(Math.sin(t * 3) * 8)} 82 -120)`);
    else if (name === "fx_hearts" || name === "fx_sparkles") tf(L[name], `translate(0 ${f2(Math.sin(t * 4) * 3)})`);
    else tf(L[name], "");
  }

  if (DEBUG) {
    dbg.style.display = "block";
    video.style.display = DEMO ? "none" : "block";
    dbg.textContent =
      `${DEMO ? "DEMO MODE" : trackerReady ? (faceFound ? "face: tracking" : "face: NOT FOUND") : "loading tracker..."}` +
      `${handLm ? "  hands: on" : USE_HANDS && !DEMO ? "  hands: loading/off" : ""}` +
      `${calib.n < 30 && faceFound ? "   calibrating... look at the camera" : ""}\n` +
      `expression: ${expr}${S.forced ? " (forced)" : S.autoExpr ? "" : " (auto off)"}   element: ${el}${melt ? "  MELT" : ""}   tentacles: ${S.hands}\n` +
      `hand L: ${HANDS.L.gesture}${HANDS.L.preset ? " -> " + HANDS.L.preset : ""}   hand R: ${HANDS.R.gesture}${HANDS.R.preset ? " -> " + HANDS.R.preset : ""}   gestures ${S.gestures ? "on" : "off"}\n` +
      `gaze ${F.gazeX.toFixed(2)},${F.gazeY.toFixed(2)}  eye-open ${(raw.ear || 0).toFixed(2)} (yours ${(base.ear || 0).toFixed(2)})\n` +
      `depth ${SPR.z.x.toFixed(2)}${S.depth ? "" : " (off)"}   yaw ${F.yaw.toFixed(2)}  pitch ${F.pitch.toFixed(2)}  roll ${F.roll.toFixed(2)}   eyes ${eyesClosed ? "CLOSED" : "open"}\n` +
      `smile ${E.smile.toFixed(2)}  browDown ${E.browDown.toFixed(2)}  browUp ${E.browUp.toFixed(2)}  frown ${E.frown.toFixed(2)}  jaw ${E.jaw.toFixed(2)}\n` +
      `pucker ${E.pucker.toFixed(2)}  puff ${E.puff.toFixed(2)}  wide ${E.eyeWide.toFixed(2)}  squint ${E.squint.toFixed(2)}  tongue ${E.tongue.toFixed(2)} (rg ${raw.tongueRG.toFixed(2)} / base ${base.tongueRG.toFixed(2)})\n` +
      `mic ${micOK ? (S.micOn ? "on" : "off") : "NOT AVAILABLE " + micErr}  level ${(level * 1000).toFixed(1)}  floor ${(noiseFloor * 1000).toFixed(1)}  sens x${(1 / S.micSens).toFixed(2)}  ${"#".repeat(Math.round(micEnv * 20))}\n\n` +
      `keys: 0-6 element  7 tentacles  8 auto-expr  9 gestures  H headset  T keyboard  M melt  F5 depth\n` +
      `      Q happy W angry E sad R love Y laugh U nervous I surprised O puff S smug\n` +
      `      F sleepy G dizzy J shocked K cry L kiss P starstruck ; wink  F1 yawn F2 suspicious F3 confused F4 tongue  A auto\n` +
      `      Z hearts X sparkles V sweat B tears   C recalibrate  N mic  [ ] mic sens  F10 mirror  D debug`;
  } else {
    dbg.style.display = "none";
    video.style.display = "none";
  }

  updateThrows(t);
  if (SCENE_MODE) updateScene(t, dt, P.bx / 40, F.pitch / 15);
  updateInteract(t, `translate(${f2(P.bx)} ${f2(hopY)}) rotate(${f2(roll * 0.6)})`);
  updateParticles(dt);
  updateBubble(t, P.bx);
  if (OV && t > OV.until) { OV = null; if (BASE) applyConfig(withOverride(BASE)); sfx("pop"); }
  postState(t);
  if (!frame.manual) requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ throwables: viewers / you can throw things at the slime
const THROW_ART = {
  tomato: `<circle r="9" fill="#E8414F" stroke="#2A1640" stroke-width="2"/><path d="M -4 -8 L 0 -12 L 4 -8 L 0 -9 Z" fill="#4CAF50" stroke="#2E5E14" stroke-width="1"/><circle cx="-3" cy="-3" r="2.4" fill="#fff" opacity="0.7"/>`,
  heart: `<path d="M 0 9 C -14 0 -10 -11 0 -5 C 10 -11 14 0 0 9 Z" fill="#FF5C8A" stroke="#2A1640" stroke-width="2"/><circle cx="-5" cy="-3" r="2" fill="#fff" opacity="0.7"/>`,
  star: `<path d="M 0 -11 Q 2 -2 11 0 Q 2 2 0 11 Q -2 2 -11 0 Q -2 -2 0 -11 Z" fill="#FFD84D" stroke="#A16207" stroke-width="1.6"/>`,
  bonk: `<rect x="-2.2" y="-2" width="4.4" height="20" rx="2" fill="#C49A3A" stroke="#2A1640" stroke-width="1.6"/><rect x="-11" y="-12" width="22" height="12" rx="5" fill="#FF7AA8" stroke="#2A1640" stroke-width="2"/>`,
};
const THROW_REACT = { tomato: ["shocked", 1.3], heart: ["love", 2.2], star: ["starstruck", 2.2], bonk: ["dizzy", 2.4] };
let throws = [];
function throwItem(kind) {
  if (paused() || S.melt) { logCmd("throw:" + kind, paused() ? "skipped: page paused" : "skipped: melted"); return; }
  logCmd("throw:" + kind, "played");
  if (!THROW_ART[kind] || S.melt) return;
  const g = svgEl("g");
  g.innerHTML = PAINTED ? THROW_PICS[kind] : THROW_ART[kind];
  G.THROW.appendChild(g);
  const side = Math.random() < 0.5 ? -1 : 1;
  // land somewhere new: of a few random spots, the one furthest from the splats already there
  const live = throws.filter((th) => !th.done).map((th) => th.to);
  let to = [0, -70], best = -1;
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()), p = [Math.cos(a) * r * (S.shape === "ball" ? 58 : 76), -60 + Math.sin(a) * r * 46];
    const d = live.length ? Math.min(...live.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) : Math.random();
    if (d > best) { best = d; to = p; }
  }
  throws.push({ kind, g, to, size: 0.5 + Math.random() * 0.35, turn: Math.random() * 360, t0: lastT / 1000, side, from: [side * 215, -120 + Math.random() * 90], spin: (Math.random() < 0.5 ? -1 : 1) * (400 + Math.random() * 300) });
}
function updateThrows(t) {
  for (const th of throws) {
    const a = (t - th.t0) / 0.55;
    if (a < 1) {
      const to = [P.bx + th.to[0], th.to[1]];
      const x = lerp(th.from[0], to[0], a), y = lerp(th.from[1], to[1], a) - Math.sin(a * Math.PI) * 55;
      tf(th.g, `translate(${f2(x)} ${f2(y)}) rotate(${f2(a * th.spin)}) scale(1.4)`);
    } else if (!th.hit) {
      th.hit = true;
      P.vs -= th.kind === "bonk" ? 3.2 : 2.2;                      // squish!
      P.vx += -th.side * (th.kind === "bonk" ? 300 : 200);
      const [name, dur] = THROW_REACT[th.kind];
      sfx({ tomato: "splat", heart: "chime", star: "sparkle", bonk: "bonk" }[th.kind]);
      S.temp = { name, until: t + dur };
      th.g.remove();
      if (th.kind === "tomato") {                                   // tomato splat on the face, slides off
        const sp = svgEl("g");
        sp.innerHTML = `<path d="M -14 -4 Q -18 -14 -6 -15 Q 0 -22 8 -14 Q 18 -14 14 -3 Q 20 6 8 8 Q 6 16 0 9 Q -8 16 -9 7 Q -20 6 -14 -4 Z" fill="#E8414F" stroke="#9A1B2A" stroke-width="1.6" opacity="0.92"/>
          <circle cx="-4" cy="-6" r="2.4" fill="#FFB3B3" opacity="0.8"/><circle cx="20" cy="10" r="2.2" fill="#E8414F"/><circle cx="-19" cy="12" r="1.8" fill="#E8414F"/>`;
        if (PAINTED) sp.innerHTML = splatPic();
        G.SPLAT.appendChild(sp);
        th.splat = { g: sp, t0: t, x: th.to[0], y: th.to[1] };
      }
    }
    if (th.splat) {
      const a2 = t - th.splat.t0;
      tf(th.splat.g, `translate(${f2(th.splat.x)} ${f2(th.splat.y + a2 * 9)}) scale(${f2((1 + Math.min(a2, 0.15) * 2) * th.size)}) rotate(${f2(PAINTED ? th.turn : 0)})`);
      th.splat.g.setAttribute("opacity", f2(clamp(1 - (a2 - 2.2) / 0.8, 0, 1)));
      if (a2 > 3) { th.splat.g.remove(); th.done = true; }
    } else if (th.hit) th.done = true;
  }
  throws = throws.filter((th) => !th.done);
  if (G.SPLAT) tf(G.SPLAT, G.FACE.getAttribute("transform") || "");
}

// ------------------------------------------------------------------ sound effects (made with Web Audio, no files)
let sfxCtx = null;
function sfx(name) {
  if (!name || PREVIEW || CFG.sfx === false) return;              // the studio preview stays quiet (OBS plays them)
  try { if (!sfxCtx) sfxCtx = new AudioContext(); if (sfxCtx.state === "suspended") sfxCtx.resume(); } catch { return; }
  const ac = sfxCtx, now = ac.currentTime;
  const out = ac.createGain(); out.gain.value = CFG.sfxVolume ?? 0.6; out.connect(ac.destination);
  const tone = (type, f0, f1, dur, g = 0.5, delay = 0) => {
    const o = ac.createOscillator(), e = ac.createGain(), t0 = now + delay;
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(g, t0 + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(e); e.connect(out); o.start(t0); o.stop(t0 + dur + 0.03);
  };
  const noise = (dur, g, f, delay = 0, q = 1) => {
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), e = ac.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q; e.gain.value = g;
    src.connect(bp); bp.connect(e); e.connect(out); src.start(now + delay);
  };
  switch (name) {
    case "squish": tone("sine", 420, 80, 0.38, 0.6); noise(0.28, 0.5, 600, 0, 0.8); break;
    case "pat": tone("sine", 230, 150, 0.1, 0.45); noise(0.06, 0.3, 1400); break;
    case "boing": tone("sine", 170, 760, 0.24, 0.5); tone("sine", 760, 320, 0.26, 0.3, 0.22); break;
    case "boop": tone("triangle", 880, 1400, 0.13, 0.45); break;
    case "pop": tone("sine", 600, 1500, 0.07, 0.4); break;
    case "whoosh": noise(0.6, 0.7, 900, 0, 0.6); break;
    case "bonk": tone("square", 300, 110, 0.12, 0.22); tone("sine", 1250, 1150, 0.35, 0.2, 0.05); break;
    case "splat": noise(0.32, 0.8, 500, 0, 0.7); tone("sine", 220, 60, 0.3, 0.4); break;
    case "chime": [880, 1175, 1568].forEach((f, i) => tone("sine", f, f, 0.5, 0.22, i * 0.08)); break;
    case "sparkle": [1568, 2093, 2637].forEach((f, i) => tone("triangle", f, f * 1.01, 0.25, 0.14, i * 0.06)); break;
    case "confetti": for (let i = 0; i < 6; i++) tone("sine", 700 + i * 140, 1700, 0.07, 0.28, i * 0.05); break;
    case "firework": noise(0.5, 0.9, 200, 0, 0.5); for (let i = 0; i < 9; i++) noise(0.05, 0.35, 3200, 0.3 + i * 0.07, 2); break;
  }
}

// ------------------------------------------------------------------ interactions (chat or studio): pat, squish, stretch, boop, spin, jump, bonk
let ANIMS = [];
const SKIN = "#FFDCCB", SKIN_LN = "#1a1020";
// a cartoon hand from simple parts: ["l", x1, y1, x2, y2, width] = finger / arm, ["e", cx, cy, rx, ry, rot] = palm / fist.
// drawn twice (dark outline pass, then skin) so it reads as one smooth shape with a single outline
function humanHand(parts) {
  const pass = (c, ex) => parts.map(([k, ...q]) => k === "l"
    ? `<line x1="${q[0]}" y1="${q[1]}" x2="${q[2]}" y2="${q[3]}" stroke="${c}" stroke-width="${q[4] + ex}" stroke-linecap="round"/>`
    : `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2] + ex / 2}" ry="${q[3] + ex / 2}" fill="${c}" transform="rotate(${q[4] || 0} ${q[0]} ${q[1]})"/>`).join("");
  return pass(SKIN_LN, 4.6) + pass(SKIN, 0);
}
const HAND_PAT = humanHand([["l", -190, -140, -26, -16, 36], ["e", 0, 0, 33, 21, 18], ["l", 18, -12, 47, -3, 11.5], ["l", 22, -1, 53, 9, 11.5],
  ["l", 20, 9, 49, 20, 11], ["l", 14, 16, 38, 28, 10], ["l", -8, -16, 16, -30, 11.5]])
  + `<path d="M 30 -7 L 36 -5 M 34 4 L 41 6 M 32 14 L 38 17" stroke="#E8B8A2" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="-6" cy="-6" rx="10" ry="5" fill="#fff" opacity="0.35"/>`;
const HAND_POKE = humanHand([["l", 58, 8, 230, 36, 32], ["e", 44, 4, 21, 18, 0], ["e", 40, 17, 16, 8, 0], ["l", 34, -11, 54, -15, 10], ["l", 0, 0, 30, 0, 11.5]])
  + `<ellipse cx="42" cy="-2" rx="8" ry="4" fill="#fff" opacity="0.35"/>`;
const HAND_SQUISH = humanHand([["l", 6, 26, 50, 170, 40], ["e", 0, 0, 23, 31, 0], ["l", -11, -26, -13, -60, 10.5], ["l", 0, -28, 0, -64, 10.5],
  ["l", 11, -26, 13, -60, 10.5], ["l", 19, -20, 25, -50, 9.5], ["l", -19, -6, -38, -27, 10.5]])
  + `<ellipse cx="-6" cy="-6" rx="7" ry="11" fill="#fff" opacity="0.3"/>`;
const HAMMER = `<line x1="0" y1="0" x2="-128" y2="0" stroke="${SKIN_LN}" stroke-width="14" stroke-linecap="round"/>
  <line x1="0" y1="0" x2="-128" y2="0" stroke="#D8A64A" stroke-width="9" stroke-linecap="round"/>
  <rect x="-180" y="-25" width="56" height="50" rx="16" fill="#E8414F" stroke="${SKIN_LN}" stroke-width="3"/>
  <rect x="-180" y="-25" width="11" height="50" rx="5" fill="#FFD84D" stroke="${SKIN_LN}" stroke-width="2.4"/>
  <rect x="-135" y="-25" width="11" height="50" rx="5" fill="#FFD84D" stroke="${SKIN_LN}" stroke-width="2.4"/>
  <path d="M -164 -16 Q -152 -20 -140 -16" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.6" fill="none"/>`;
const DUR = { pat: 2.4, squish: 2.0, stretch: 1.1, boop: 1.3, spin: 1.0, jump: 0.8, bonk: 1.4 };

// OBS pauses a browser source that is not on screen: drop commands then, so they don't all play later
const paused = () => performance.now() - lastT > 1500 || document.visibilityState === "hidden";
// what this page did with the last commands (shown at /cmdlog): helps when a command seems to do nothing in OBS
const CMDLOG = [];
function logCmd(cmd, how) {
  CMDLOG.push({ at: Date.now(), cmd, how, gap: Math.round(performance.now() - lastT), vis: document.visibilityState, room: !!SCENE_MODE });
  if (CMDLOG.length > 12) CMDLOG.shift();
}
function interact(kind) {
  if (paused() || S.melt) { logCmd("act2:" + kind, paused() ? "skipped: page paused" : "skipped: melted"); return; }
  logCmd("act2:" + kind, "played");
  const t = lastT / 1000;
  if (S.melt || !DUR[kind]) return;
  const a = { kind, t0: t, dur: DUR[kind], n: 0, el: null };
  const make = (html) => { const g = svgEl("g"); g.innerHTML = html; G.INTERACT.appendChild(g); return g; };
  if (kind === "pat") { a.el = make(PAINTED ? HAND_PICS.pat : HAND_PAT); S.temp = { name: "happy", until: t + 2.6 }; S.fx.fx_sparkles = t + 2.4; }
  if (kind === "boop") a.el = make(PAINTED ? HAND_PICS.poke : HAND_POKE);
  if (kind === "squish") { a.el = make(((h) => `<g class="hl" transform="scale(-1 1)">${h}</g><g class="hr">${h}</g>`)(PAINTED ? HAND_PICS.squish : HAND_SQUISH)); S.temp = { name: "squished", until: t + 2.1 }; }
  if (kind === "bonk") a.el = make(PAINTED ? HAND_PICS.hammer : HAMMER);
  if (kind === "stretch") { P.vs += 3.4; S.temp = { name: "surprised", until: t + 1.1 }; sfx("boing"); }
  if (kind === "spin") sfx("whoosh");
  if (kind === "jump") sfx("boing");
  ANIMS.push(a);
}
// eased in/out amount for an interaction phase
const phase = (k, a0, a1) => clamp((k - a0) / (a1 - a0), 0, 1);
function patPress(k) { return k < 0.15 || k > 0.85 ? 0 : 1 - Math.abs(Math.sin(((k - 0.15) / 0.7) * Math.PI * 3)); }     // 1 = hand on the head
function pokeAmt(k) { return k < 0.35 ? 0 : k < 0.5 ? easeOut(phase(k, 0.35, 0.5)) : k < 0.68 ? 1 : 1 - easeIn(phase(k, 0.68, 0.85)); }
function squeezeAmt(k) { return k < 0.15 || k > 0.85 ? 0 : Math.pow(Math.max(0, Math.sin(((k - 0.15) / 0.7) * Math.PI * 3)), 0.7); }
function bonkAngle(k) {
  if (k < 0.28) return lerp(45, 72, easeOut(k / 0.28));                    // wind up
  if (k < 0.38) return lerp(72, -32, easeIn(phase(k, 0.28, 0.38)));         // SWING
  if (k < 0.55) return -32 + Math.sin(phase(k, 0.38, 0.55) * Math.PI) * 4;  // stuck on the head
  return lerp(-32, 80, easeIn(phase(k, 0.55, 1)));                          // lift away
}
function animContrib(t) {
  let roll = 0, hop = 0, sq = 0, sx = 0;
  for (const a of ANIMS) {
    const k = clamp((t - a.t0) / a.dur, 0, 1);
    if (a.kind === "spin") roll += 360 * (1 - Math.pow(1 - k, 3));
    if (a.kind === "jump") hop += -75 * Math.sin(Math.PI * Math.min(1, k * 1.15));
    if (a.kind === "stretch") sq += 0.18 * Math.sin(Math.PI * k);
    if (a.kind === "squish") { const q = squeezeAmt(k); sx -= 0.15 * q; sq += 0.12 * q; }
    if (a.kind === "pat") sq -= 0.035 * patPress(k);
  }
  return { roll, hop, sq, sx };
}
function animDents(t) {
  const out = [];
  for (const a of ANIMS) {
    const k = clamp((t - a.t0) / a.dur, 0, 1);
    if (a.kind === "boop") out.push({ x: 100, y: -58, r: 48, depth: 30 * pokeAmt(k), dir: [-1, 0] });
    if (a.kind === "squish") { const q = squeezeAmt(k); out.push({ x: 102, y: -50, r: 50, depth: 20 * q, dir: [-1, 0] }, { x: -102, y: -50, r: 50, depth: 20 * q, dir: [1, 0] }); }
    if (a.kind === "pat") out.push({ x: 4, y: -128, r: 52, depth: 8 * patPress(k), dir: [0, 1] });
    if (a.kind === "bonk" && k > 0.36 && k < 0.62) out.push({ x: 0, y: -130, r: 75, depth: 28 * (1 - phase(k, 0.38, 0.62)), dir: [0, 1] });
  }
  return out;
}
function updateInteract(t, baseT) {
  tf(G.INTERACT, baseT);
  for (const a of ANIMS) {
    const k = (t - a.t0) / a.dur;
    const fade = clamp(Math.min(k * 8, (1 - k) * 8), 0, 1);
    if (a.kind === "pat" && a.el) {                         // big hand comes from the top-left and pats the head
      const inA = easeOut(phase(k, 0, 0.15)), outA = easeIn(phase(k, 0.85, 1));
      const press = patPress(k), n = Math.floor(((k - 0.15) / 0.7) * 3 + 0.5);
      if (k > 0.15 && k < 0.85 && n > a.n) { a.n = n; P.vs -= 1.0; sfx("pat"); }
      const x = lerp(-170, 6, inA) + lerp(0, -170, outA) + Math.sin(k * 20) * 3, y = lerp(-280, -138, inA) + lerp(0, -150, outA) - (1 - press) * 16;
      tf(a.el, `translate(${f2(x)} ${f2(y)})`);
      a.el.setAttribute("opacity", f2(fade));
    }
    if (a.kind === "boop" && a.el) {                        // a finger pokes into the side of the jelly
      const amt = pokeAmt(k), app = easeOut(phase(k, 0, 0.35)), back = easeIn(phase(k, 0.85, 1));
      if (!a.n && amt > 0.2) { a.n = 1; S.temp = { name: "surprised", until: t + 1 }; sfx("boop"); }
      const tipX = lerp(230, 112, app) - 30 * amt + 120 * back;
      tf(a.el, `translate(${f2(tipX)} -58)`);
      a.el.setAttribute("opacity", f2(fade));
    }
    if (a.kind === "squish" && a.el) {                      // two hands squeeze the sides, three times
      const q = squeezeAmt(k), inA = easeOut(phase(k, 0, 0.15)), outA = easeIn(phase(k, 0.85, 1));
      const n = Math.floor(((k - 0.15) / 0.7) * 3);
      if (k > 0.15 && k < 0.85 && n >= a.n) { a.n = n + 1; P.vs -= 0.8; sfx("squish"); }
      const gap = 128 - 26 * q + lerp(90, 0, inA) + 90 * outA, y = -44 + lerp(110, 0, inA) + 110 * outA;
      tf(a.el.querySelector(".hr"), `translate(${f2(gap)} ${f2(y)}) rotate(-8) scale(1.15)`);
      tf(a.el.querySelector(".hl"), `scale(-1 1) translate(${f2(gap)} ${f2(y)}) rotate(-8) scale(1.15)`);
      a.el.setAttribute("opacity", f2(fade));
    }
    if (a.kind === "bonk" && a.el) {                        // a big squeaky hammer BONKS the head
      if (!a.n && k >= 0.38) {
        a.n = 1; P.vs -= 5.8; sfx("bonk");
        S.temp = { name: "dizzy", until: t + 2 }; S.fx.fx_dizzy = t + 2;
      }
      tf(a.el, `translate(128 -178) rotate(${f2(bonkAngle(k))})`);
      a.el.setAttribute("opacity", f2(clamp((1 - k) * 6, 0, 1)));
    }
    if (a.kind === "spin" && !a.dizzy && k >= 1) { a.dizzy = true; S.temp = { name: "dizzy", until: t + 1.4 }; }
    if (a.kind === "jump" && !a.landed && k >= 0.87) { a.landed = true; P.vs -= 2.6; sfx("squish"); }
  }
  ANIMS = ANIMS.filter((a) => { const done = t - a.t0 > a.dur + 0.05; if (done && a.el) a.el.remove(); return !done; });
}

// ------------------------------------------------------------------ confetti + fireworks
let PARTS = [];
const PCOL = ["#FF7AA8", "#FFD84D", "#9FD8FF", "#B388FF", "#66E3A4", "#FF8A2B"];
function burst(kind) {
  if (paused()) return;
  if (kind === "confetti") {
    sfx("confetti");
    for (let i = 0; i < 60; i++) {
      const el = svgEl("rect", { width: "4", height: "7", rx: "1", fill: PCOL[i % PCOL.length] });
      G.PARTICLES.appendChild(el);
      PARTS.push({ el, x: (Math.random() - 0.5) * 380, y: -230 - Math.random() * 60, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 50,
                   r: Math.random() * 360, vr: (Math.random() - 0.5) * 600, life: 0, max: 3.2, g: 25, sway: Math.random() * 6 });
    }
  } else if (kind === "fireworks") {
    for (let b = 0; b < 3; b++) setTimeout(() => {
      sfx("firework");
      const cx = (Math.random() - 0.5) * 260, cy = -150 - Math.random() * 50, col = PCOL[Math.floor(Math.random() * PCOL.length)];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2, sp = 70 + Math.random() * 40;
        const el = svgEl("circle", { r: "2.2", fill: col, filter: "url(#glow)" });
        G.PARTICLES.appendChild(el);
        PARTS.push({ el, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0, vr: 0, life: 0, max: 1.3, g: 40, drag: 1.6 });
      }
    }, b * 450);
  }
}
function updateParticles(dt) {
  for (const p of PARTS) {
    p.life += dt;
    if (p.drag) { p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt); }
    p.vy += p.g * dt; p.x += (p.vx + (p.sway ? Math.sin(p.life * 4 + p.sway) * 20 : 0)) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    const fade = clamp((p.max - p.life) / 0.5, 0, 1);
    if (p.el.tagName === "rect") tf(p.el, `translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(p.r)})`);
    else { p.el.setAttribute("cx", f2(p.x)); p.el.setAttribute("cy", f2(p.y)); }
    p.el.setAttribute("opacity", f2(fade));
  }
  PARTS = PARTS.filter((p) => { if (p.life > p.max) { p.el.remove(); return false; } return true; });
}

// ------------------------------------------------------------------ chat bubble ("name: !pat")
let bubbleT = -9;
function showBubble(text) {
  const tx = G.BUBBLE.querySelector("text"), rc = G.BUBBLE.querySelector("rect");
  tx.textContent = String(text).slice(0, 40);
  const w = Math.max(30, tx.textContent.length * 4.6 + 14);
  rc.setAttribute("x", f2(-w / 2)); rc.setAttribute("y", "-9"); rc.setAttribute("width", f2(w)); rc.setAttribute("height", "15");
  tx.setAttribute("y", "1.6");
  bubbleT = lastT / 1000;
}
function updateBubble(t, bx) {
  const a = t - bubbleT;
  if (a > 3.5) { if (G.BUBBLE.getAttribute("opacity") !== "0") G.BUBBLE.setAttribute("opacity", "0"); return; }
  G.BUBBLE.setAttribute("opacity", f2(clamp(Math.min(a * 6, (3.5 - a) * 3), 0, 1)));
  tf(G.BUBBLE, `translate(${f2(bx)} ${f2(-196 - easeOut(Math.min(1, a * 4)) * 4)})`);
}

// dark face lines are invisible on the dark void slime -> swap them to light lavender
const INK = "#2A1640", LIGHT_INK = "#F3E8FF";
let inkNodes = null;
function recolorFace(light) {
  if (!inkNodes) {
    inkNodes = [];
    for (const n of [...G.FACE.querySelectorAll("*"), ...G.FX.querySelectorAll("*")]) {
      for (const attr of ["fill", "stroke"]) {
        if ((n.getAttribute(attr) || "").toUpperCase() === INK) inkNodes.push([n, attr]);
      }
    }
  }
  for (const [n, attr] of inkNodes) n.setAttribute(attr, light ? LIGHT_INK : INK);
}

// ------------------------------------------------------------------ commands (keys, control panel, global hotkeys)
function poof() { P.vs -= 1.5; }
function run(cmd) {
  const t = lastT / 1000;
  if (cmd === "purple" || ELEMENTS.includes(cmd)) { S.element = cmd; S.melt = false; setBodyLook(cmd); poof(); }
  else if (cmd === "headset") S.headset = !S.headset;
  else if ((cmd === "typing" || cmd === "keyboard") && !(ROOM && !ROOM.gaming)) S.keyboard = !S.keyboard;
  else if (cmd === "hands") S.hands = { auto: "on", on: "off", off: "auto" }[S.hands];
  else if (cmd === "gestures") S.gestures = !S.gestures;
  else if (cmd === "depth" && !(ROOM && !ROOM.gaming)) S.depth = !S.depth;
  else if (cmd === "autoexpr") S.autoExpr = !S.autoExpr;
  else if (cmd === "melt") { S.melt = !S.melt; poof(); }
  else if (cmd.startsWith("expr:")) { const e = cmd.slice(5); S.forced = e === "auto" || S.forced === e || !EX[e] ? null : e; }
  else if (cmd === "fx:confetti" || cmd === "fx:fireworks") burst(cmd.slice(3));
  else if (cmd.startsWith("fx:")) { S.fx[`fx_${cmd.slice(3)}`] = t + 3; sfx(cmd === "fx:hearts" ? "chime" : "sparkle"); }
  else if (cmd.startsWith("act2:")) interact(cmd.slice(5));
  else if (cmd.startsWith("scene:")) sceneCmd(cmd.slice(6));
  else if (cmd.startsWith("bubble:")) showBubble(cmd.slice(7));
  else if (cmd.startsWith("chatacc:")) {
    const [slot, val] = cmd.slice(8).split("=");
    if (slot === "element") setOverride({ element: val });
    else if (OUTFIT.includes(slot) || slot === "eyeStyle") setOverride({ acc: { [slot]: val === "off" ? null : val } });
  } else if (cmd.startsWith("chatlook:")) {
    const l = findLook(cmd.slice(9));
    if (l) { setOverride(fullLook(l.look)); if (l.fx) burst(l.fx); }
  } else if (cmd === "sfxtest") sfx("boing");
  else if (cmd.startsWith("act:")) activity(cmd.slice(4));
  else if (cmd.startsWith("key:")) { const [c, r] = cmd.slice(4).split(",").map(Number); if (S.bongo) bongoKey(c, r); else activity("keys"); }
  else if (cmd.startsWith("kname:")) { if (S.bongo) bongoKeyName(cmd.slice(6)); else activity("keys"); }
  else if (cmd.startsWith("mouse:")) { const [x, y, b] = cmd.slice(6).split(",").map(Number); bongoMouse(x, y, b); }
  else if (cmd === "config") loadConfig();
  else if (cmd.startsWith("throw:")) throwItem(cmd.slice(6));
  else if (cmd === "calibrate") recalibrate();
  else if (cmd.startsWith("train:")) startTraining(cmd.slice(6));
  else if (cmd === "debug") DEBUG = !DEBUG;
  else if (cmd === "mic") S.micOn = !S.micOn;
  else if (cmd === "mic+") S.micSens = Math.max(0.2, S.micSens * 0.8);
  else if (cmd === "mic-") S.micSens = Math.min(5, S.micSens * 1.25);
  else if (cmd === "mirror") { MIRROR = !MIRROR; recalibrate(); }
}

// (no keyboard shortcuts: everything is controlled from the studio app)
addEventListener("click", () => { if (audioCtx && audioCtx.state === "suspended") audioCtx.resume(); });

function connectServer() {
  if (location.protocol === "file:") return;
  const es = new EventSource("/events");
  es.onmessage = (e) => run(e.data);
  let opened = false;
  es.onopen = () => { if (opened) { loadLooks(); loadConfig(); } opened = true; };     // server restarted: pick up the latest settings
}

window.SLIME = {
  S, F, E, P, base, raw, HANDS, TENT, SPR, run, get ROOM() { return ROOM; }, get CFG() { return CFG; }, applyConfig,
  get calib() { return calib; }, get expr() { return expr; },
  demoGesture(i) { demoGesture = i; },
  testTrained(fs) { FS = fs; return trainedScores(); },     // tests the taught-face matcher without a camera
  demoDepth(z) { demoDepth = z; }, demoTongue(v) { demoTongue = v; },
  sim(seconds) { frame.manual = true; for (let i = 0; i < seconds * 60; i++) frame(lastT + 1000 / 60); frame.manual = false; },
};

// ------------------------------------------------------------------ start
(async () => {
  initScene({ sfx, react: (name, dur) => { S.temp = { name, until: lastT / 1000 + dur }; }, bubble: (txt) => showBubble(txt), burst: (k) => burst(k) });
  try { await loadArt(); }
  catch (e) { showError("Art failed to load: " + e.message); return; }
  await loadLooks();
  await loadConfig();
  if (!S.looked) { S.looked = true; setBodyLook(S.element); }
  connectServer();
  requestAnimationFrame(frame);
  if (!DEMO && !PREVIEW) {
    const startTracking = () => initTracking().then(() => { errBox.style.display = "none"; }).catch((e) => { setTimeout(startTracking, 15000); showError(
      "Face tracking failed: " + (e && e.message || e) +
      "\n- Is the webcam used by another app?\n- In OBS, start OBS with start_vtuber.bat (see SETUP.md)\n- Trying again every 15 seconds"); });
    startTracking();
    if (S.micOn) initMic();
  }
})();
