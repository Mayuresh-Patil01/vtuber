// scene.js - fantasy rooms around the slime.
// Only used when the slime page is opened with ?scene (OBS source sized 1920x1080).
// Layers, bottom to top: "back" (the room), "front" (tables / desks), the slime itself, "fx" (things that pass in front of the slime).
// The slime is drawn ABOVE the table: it sits on a seat whose cushion top is at meta.seat.y, so its body never overlaps the table,
// while its tentacles, book and keyboard can rest on the table top.
// Each room (rooms/*.js) exports meta = { id, emoji, name, gaming, reading, cmds, seat: {y, s}, kbShift } and
// build(back, front, api, fx) -> { update, cmd }.
import { W, H, f1, clamp, mk, baseDefs } from "./scene_kit.js";
import * as library from "./rooms/library.js";
import * as dungeon from "./rooms/dungeon.js";
import * as hall from "./rooms/hall.js";
import * as field from "./rooms/field.js";
import * as den from "./rooms/den.js";

const ROOMS = { library, dungeon, hall, field, den };
export const SCENE_LIST = Object.values(ROOMS).map((r) => r.meta);

let api = null, room = null, roomId = null, back = null, front = null, fx = null, slimeEl = null;
let px = 0, py = 0, timeCfg = "auto", timeOverride = null;

function layer(id, z) {
  const s = mk("svg", { id, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice" });
  Object.assign(s.style, { position: "fixed", left: 0, top: 0, width: "100vw", height: "100vh", zIndex: z, pointerEvents: "none" });
  document.body.appendChild(s);
  baseDefs(s);
  return s;
}
// the slime box follows the room's own coordinates (the room fills the screen like CSS "cover"),
// so it always sits on its seat whatever the window shape is
const U = 898.6 / 390, BODY_BOTTOM = 8;                      // px per slime unit at scale 1, lowest point of the body (slime units)
let placed = null;
function placeSlime(seat) {
  placed = seat;
  if (!seat) { slimeEl.removeAttribute("style"); document.body.style.background = "transparent"; return; }
  const vw = innerWidth, vh = innerHeight, k = Math.max(vw / W, vh / H);
  const ox = (vw - W * k) / 2, oy = (vh - H * k) / 2;
  const s = seat.s || 1, bw = 898.6 * s, bh = 657 * s;
  const bottom = seat.y + (70 - BODY_BOTTOM) * U * s;          // box bottom = viewBox y 70; body bottom (y 8) lands on the seat
  Object.assign(slimeEl.style, { position: "fixed", left: `${f1(ox + ((seat.x || 960) - bw / 2) * k)}px`, top: `${f1(oy + (bottom - bh) * k)}px`,
                                 width: `${f1(bw * k)}px`, height: `${f1(bh * k)}px`, bottom: "auto", zIndex: 3, overflow: "visible" });
  document.body.style.background = "#120c18";
}
addEventListener("resize", () => { if (placed) placeSlime(placed); });
function timeNow() {
  const want = timeOverride && timeOverride.until > performance.now() ? timeOverride.mode : timeCfg;
  if (want && want !== "auto") return want;
  const h = new Date().getHours();
  return h >= 7 && h < 17 ? "day" : (h >= 17 && h < 20) || (h >= 5 && h < 7) ? "dusk" : "night";
}

// ------------------------------------------------------------------ public API (called from app.js)
export function initScene(a) { api = a; slimeEl = document.getElementById("slime-stage"); }
export function setScene(cfg) {
  timeCfg = cfg.sceneTime || "auto";
  const want = ROOMS[cfg.scene] ? cfg.scene : null;
  if (want === roomId) return;
  if (back) { back.remove(); front.remove(); fx.remove(); back = front = fx = room = null; }
  roomId = want;
  if (want) {
    back = layer("scene-back", 0); front = layer("scene-front", 2); fx = layer("scene-fx", 4);
    room = ROOMS[want].build(back, front, api, fx);
    room.meta = ROOMS[want].meta;
  }
  placeSlime(want ? { y: 800, s: 1, ...(ROOMS[want].meta.seat || {}) } : null);
}
// what the slime should do in this room: gaming rooms keep keyboard, mouse and lean-in zoom; reading rooms give it a book
export function sceneInfo() {
  return room ? { gaming: !!room.meta.gaming, reading: !!room.meta.reading, hand: room.hand || null, kbShift: room.meta.kbShift || 0 } : null;
}
export function sceneCmd(name) {
  if (!room) return;
  if (name === "day" || name === "dusk" || name === "night") { timeOverride = { mode: name, until: performance.now() + 5 * 60e3 }; api.sfx("chime"); return; }
  room.cmd(name);
}
export function updateScene(t, dt, headX, headY) {
  if (!room) return;
  px += (clamp(headX, -1, 1) - px) * Math.min(1, dt * 3);
  py += (clamp(headY, -1, 1) - py) * Math.min(1, dt * 3);
  room.update(t, dt, px, py, timeNow());
  const light = room.slimeLight ?? 1, extra = room.slimeFilter || "";
  const f = (light < 0.99 ? `brightness(${f1(light * 100)}%) ` : "") + extra;
  if (f !== slimeEl._f) { slimeEl.style.filter = f; slimeEl._f = f; }
}
