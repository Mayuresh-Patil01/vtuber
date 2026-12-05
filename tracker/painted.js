// Painted accessories: pictures from items/*.png laid over the same spots as the drawn art in accessories.js.
// Grey pictures are recolored with the colour you pick in the Studio. Add ?drawn to the page address for the old drawn art.
import { EYE_STYLES, HATS, SIDE, HORNS, EYES, MASKS, HEADSETS, WINGS, HELD, shade } from "./accessories.js";

const DIR = "/tracker/items/", TOON_DIR = "/tracker/items_toon/";
// the Toon body wears its own versions of every piece (items_toon/, made by toonify.py): flat colours, thick ink outline.
// Those pictures are a bit bigger (the outline), pad.json says how much, so the box grows to keep the piece in place.
const PAD = await fetch(TOON_DIR + "pad.json").then((r) => r.json()).catch(() => ({}));
let TOON = false;
export const setToonArt = (v) => { TOON = !!v; };
const src = (name) => (TOON && PAD[name] ? TOON_DIR : DIR) + name + ".png";
const grow = (name, [x, y, w, h]) => {
  const p = TOON && PAD[name];
  if (!p) return [x, y, w, h];
  const W = w * (1 + 2 * p[0]), H = h * (1 + 2 * p[1]);           // pad is a share of the original size
  return [x - (W - w) / 2, y - (H - h) / 2, W, H];
};
export const PAINTED = !new URLSearchParams(location.search).has("drawn");
const imgs = {}, tints = {};
let ready = () => {};
export const onPaintReady = (fn) => { ready = fn; };

function load(url) {
  if (!imgs[url]) imgs[url] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });
  return imgs[url];
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
// recolor a grey picture: ramp = colours from black to white. Made once per colour, then reused.
export function tinted(name, ramp) {
  const url = src(name), key = url + ramp.join();
  if (tints[key]) return tints[key];
  tints[key] = BLANK;
  load(url).then((im) => {
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, stops = ramp.map(rgb), n = stops.length - 1;
    for (let i = 0; i < p.length; i += 4) {
      const v = p[i] / 255 * n, a = Math.min(n - 1, Math.floor(v)), f = v - a, A = stops[a], B = stops[a + 1];
      p[i] = A[0] + (B[0] - A[0]) * f; p[i + 1] = A[1] + (B[1] - A[1]) * f; p[i + 2] = A[2] + (B[2] - A[2]) * f;
    }
    x.putImageData(d, 0, 0);
    c.toBlob((b) => { tints[key] = URL.createObjectURL(b); ready(); });
  }).catch(() => {});
  return tints[key];
}
export const ramp = (c) => ["#120a1c", shade(c, 0.45), shade(c, 0.78), shade(c, 1.06), shade(c, 1.32)];
const image = (href, [x, y, w, h], extra = "") => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${extra}/>`;
export const pic = (name, box, extra) => image(src(name), grow(name, box), extra);
const tpic = (name, c, box) => image(tinted(name, ramp(c)), grow(name, box));

// where each picture sits: [x, y, width, height] in slime units
const HAT = { cap: [-100, -178, 204, 106, 1], beanie: [-96, -206, 192, 132, 1], wizard: [-116, -216, 232, 136, 1], tophat: [-80, -212, 160, 114, 1],
  cowboy: [-118, -178, 236, 92, 1], viking: [-128, -188, 256, 106], hardhat: [-97, -178, 194, 92], santa: [-99, -186, 214, 108], knight: [-125, -179, 250, 194],
  hood: [-124, -172, 248, 190, 1], pumpkin: [-128, -140, 256, 156], partyhat: [-30, -196, 60, 84], crown: [-58, -188, 116, 78] };
const HAIRBOX = {
  wig: { fluffy: [-128, -176, 256, 180], bangs: [-122, -162, 244, 168], spiky: [-132, -190, 264, 182], twintails: [-156, -164, 312, 176], ponytail: [-118, -166, 290, 172],
    long: [-124, -166, 248, 180], bob: [-128, -164, 256, 148], catears: [-124, -182, 248, 172], ahoge: [-122, -226, 244, 212] },
  jel: { fluffy: [-128, -180, 256, 178], bangs: [-118, -160, 236, 166], spiky: [-116, -196, 232, 176], twintails: [-146, -164, 292, 164], ponytail: [-114, -168, 270, 164],
    long: [-124, -164, 248, 172], bob: [-126, -162, 252, 142], catears: [-126, -178, 252, 160], drips: [-104, -134, 208, 74], ahoge: [-20, -196, 46, 84] } };

// hats that cover the whole face: the eyes move to the holes (dx apart, dy down) and stay there
export const COVER = { knight: { dx: 15, dy: 2 }, pumpkin: { dx: 15, dy: -27 } };
// the line between the part of a hat in front of the head and the part (inside, far rim, underside) that goes BEHIND the slime
const FRONT = {
  beanie: "M0 0H1V.93L.9 .895Q.84 .86 .75 .83Q.62 .8 .5 .797Q.36 .79 .25 .805Q.13 .83 .09 .86L.05 .92L0 .9Z",
  wizard: "M0 0H1V.888L.8 .886Q.68 .855 .55 .81Q.42 .765 .33 .735Q.24 .715 .1 .713L0 .742Z",
  hood: "M0 0H1V1H0ZM.215 .47L.13 .72L.16 .785L.32 .86L.42 .82V.6L.27 .44ZM.785 .47L.87 .72L.84 .785L.68 .86L.58 .82V.6L.73 .44Z",
  cap: "M0 0H1V1H.2L.19 .83Q.1 .8 .05 .85L0 .84Z",
};
// { back, front } svg for a hat; back is "" when the whole hat is in front
export function hatParts(k, color) {
  const svg = HATS[k] ? HATS[k](color || "#5B3596") : "";
  if (!PAINTED || !FRONT[k] || !HAT[k]) return { back: "", front: svg };
  const [x, y, w, h] = HAT[k];
  const clip = `<clipPath id="hatFront"><path transform="translate(${x} ${y}) scale(${w} ${h})" d="${FRONT[k]}" clip-rule="evenodd"/></clipPath>`;
  return { back: svg, front: `${clip}<g clip-path="url(#hatFront)">${svg}</g>` };
}

// hair picture for a style, or "" when there is none
export function hairPic(style, slimy, color) {
  const set = slimy ? "jel" : "wig", box = HAIRBOX[set][style];
  if (!PAINTED || !box) return "";
  const p = image(tinted(`${set}_${style}`, slimy ? color : ramp(color)), grow(`${set}_${style}`, box));
  return style === "drips" ? `<g clip-path="url(#slimeClip)"><g class="mv">${p}</g></g>` : p;
}
const EYE = { specs: [-58, -78, 116, 48], square: [-62, -76, 124, 44], frameless: [-58, -74, 116, 36], shades: [-68, -80, 136, 52], goggles: [-66, -84, 132, 60], goggles_dark: [-66, -84, 132, 60], visor: [-82, -84, 164, 64] };
const MASK = { medical: [-78, -52, 156, 60], ninja: [-72, -46, 168, 50], fox: [-66, -132, 132, 140], oni: [-70, -128, 140, 136], bandana: [-76, -44, 152, 48], hockey: [-64, -122, 128, 128] };
const WING = { angel: [60, -176, 92, 148], demon: [58, -170, 108, 120], fairy: [60, -170, 108, 146], bat: [58, -156, 118, 118] };
export const HALOS = ["angel", "fire", "ice", "water", "plant", "lightning", "holy", "demonic", "void", "earth", "poison"];
const HELDBOX = { coffee: [-19, -44, 42, 44], darkcan: [-12, -50, 24, 50], energy: [-12, -50, 24, 50] };

export function haloPic(kind) {
  const k = HALOS.includes(kind) ? kind : "angel", w = 124, h = k === "fire" || k === "ice" ? 92 : 78;
  return pic("halo_" + k, [-w / 2, -176 - h / 2, w, h]);
}
// getters: the picture follows the body (toon or not) at the moment it is used
export const THROW_PICS = { get tomato() { return pic("tomato", [-12, -12, 24, 24]); }, get heart() { return pic("heart", [-12, -10, 24, 21]); },
  get star() { return pic("star", [-14, -14, 28, 28]); }, get bonk() { return pic("hammer", [-12, -14, 24, 42]); } };
export const splatPic = () => pic("splat", [-24, -24, 48, 56]);
export const HAND_PICS = { get pat() { return pic("hand_pat", [-228, -176, 300, 226]); }, get poke() { return pic("hand_poke", [0, -23, 250, 94]); },
  get squish() { return pic("hand_squish", [-74, -96, 124, 234]); }, get hammer() { return `<g transform="rotate(-90)">${pic("hammer", [-52, -182, 104, 186])}</g>`; } };

if (PAINTED) {
  for (const k in HAT) { const b = HAT[k].slice(0, 4); HATS[k] = HAT[k][4] ? (c) => tpic("hat_" + k, c || "#5B3596", b) : () => pic("hat_" + k, b); }
  SIDE.crown = () => `<g transform="translate(62 -112) rotate(24)">${pic("hat_crown", [-30, -32, 60, 40])}</g>`;
  SIDE.bow = () => `<g transform="translate(64 -108) rotate(18)">${pic("side_bow", [-33, -28, 66, 66])}</g>`;
  // star clip stays drawn: a flat orange sticker star suits the toon style
  SIDE.flower = () => `<g transform="translate(-66 -112) rotate(-12)">${pic("side_flower", [-24, -24, 48, 48])}</g>`;
  HORNS.unicorn = () => pic("horn_unicorn", [-14, -202, 28, 90]);
  HORNS.antlers = () => pic("horn_antlers", [-96, -196, 192, 108]);
  HORNS.demon = () => pic("horn_demon", [-88, -190, 176, 92]);
  for (const k in EYE) EYES[k] = () => pic("eye_" + k, EYE[k]);
  for (const k in MASK) MASKS[k] = () => pic("mask_" + k, MASK[k]);
  for (const k in WING) WINGS[k] = () => pic("wing_" + k, WING[k]);
  for (const k in HELDBOX) HELD[k] = () => pic("held_" + k, HELDBOX[k]);
  const none = { defs: "", band: "", cupL: "", cupR: "", mic: "" };
  const cups = (c) => ({ cupL: tpic("hs_cupL", c, [-131, -96, 38, 68]), cupR: tpic("hs_cupR", c, [93, -96, 38, 68]) });
  HEADSETS.gaming = (c) => ({ ...none, ...cups(c), band: tpic("hs_band", c, [-122, -160, 244, 80]), mic: tpic("hs_mic", c, [34, -38, 74, 28]) });
  HEADSETS.cat = (c) => ({ ...none, ...cups(c), band: tpic("hs_bandcat", c, [-122, -168, 244, 88]) });
  HEADSETS.studio = (c) => ({ ...none, band: tpic("hs_studio", c, [-126, -158, 252, 138]) });
  HEADSETS.earbuds = (c) => ({ ...none, cupL: tpic("ear_bud", c, [-112, -78, 22, 48]), cupR: `<g transform="scale(-1 1)">${tpic("ear_bud", c, [-112, -78, 22, 48])}</g>` });
}
// painted eyes: the eyeball, iris and highlight stay separate so the eyes still follow your gaze
// calm, sharp slits: high at the outer end, curving down toward the middle of the face, thick in the middle and pointed at the ends
EYE_STYLES.slit = (x, y) => {
  const o = x < 0 ? -1 : 1, p = (a, b) => `${x + a * o} ${y + b}`;
  return { white: "", highlight: "", iris: `<path d="M ${p(21, -11)} Q ${p(5, -4.5)} ${p(-17, 8)} Q ${p(-4, 8.5)} ${p(8, 2)} Q ${p(17, -3)} ${p(21, -11)} Z" fill="#2A1640" stroke="#2A1640" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M ${p(15, -5.5)} Q ${p(5, 0)} ${p(-6, 5)}" fill="none" stroke="#8E6BC9" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>` };
};
const DRAWN_EYES = { ...EYE_STYLES };
export function eyeShapes(style, x, y, color, drawn) {
  const old = (DRAWN_EYES[style] || DRAWN_EYES.round)(x, y);
  if (!PAINTED || drawn) return old;
  const m = (s) => x < 0 ? `<g transform="translate(${2 * x} 0) scale(-1 1)">${s}</g>` : s, hi = { highlight: old.highlight };
  const ir = ["#08040f", shade(color, 0.3), shade(color, 0.58), shade(color, 0.95), shade(color, 1.35)];
  if (style === "round") return { white: pic("pupil_round_white", [x - 19.5, y - 19.8, 39, 39.6]), iris: image(tinted("pupil_round_iris", ir), grow("pupil_round_iris", [x - 12, y - 9.8, 24, 24])), ...hi };
  if (style === "anime") return { white: m(pic("pupil_anime_white", [x - 16.5, y - 28, 41, 52])), iris: image(tinted("pupil_anime_iris", ir), grow("pupil_anime_iris", [x - 10, y - 12, 20, 30])), ...hi };
  if (style === "cat") return { white: pic("pupil_round_white", [x - 19.5, y - 19.8, 39, 39.6]), iris: pic("pupil_cat_iris", [x - 13, y - 13, 26, 26]), ...hi };
  if (style === "dot") return { white: "", iris: pic("pupil_dot", [x - 16, y - 20, 32, 41]), highlight: `<ellipse cx="${x - 4}" cy="${y - 7}" rx="3.6" ry="4.6" fill="#fff"/><circle cx="${x + 4.5}" cy="${y + 7}" r="1.7" fill="#fff" opacity="0.8"/>` };
  if (style === "mega") return { white: pic("pupil_mega_white", [x - 22, y - 22, 44, 44]), iris: "", ...hi };
  return old;
}
export const EYE_FX = { star: (x, y) => pic("pupil_star", [x - 21, y - 21, 42, 41]), spiral: (x, y) => pic("pupil_spiral", [x - 19, y - 19, 38, 38]),
  shock: (x, y) => pic("pupil_round_white", [x - 20, y - 20, 40, 40]) + `<circle cx="${x}" cy="${y}" r="3.5" fill="#2A1640"/>` };
export const heartEye = (x, y) => pic("pupil_heart", [x - 20, y - 18, 40, 37]);

// the painted jelly: dark -> core -> shell -> highlight
export const bodyPic = (pal, ball) => tinted(ball ? "body_ball" : "body", [shade(pal[1], 0.8), shade(pal[2], 0.72), shade(pal[2], 0.92), shade(pal[2], 1.12), pal[0]]);
