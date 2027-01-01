/**
 * Rooms that belong only to the Terrace mansion (man-terrace). Other home styles never call these.
 * Placement uses the interior frame: x across, z back, y up from that room's floor.
 */
import { Color3, DynamicTexture, Quaternion, StandardMaterial, Texture, TransformNode } from "@babylonjs/core";
import * as F from "./cityFurniture.js";
import { createKit } from "./cityProps.js";
import { placeCartModels } from "./cityGarageCarts.js";

const WOOD = "#c4a574";
const WOOD_DARK = "#8a5a32";
const CREAM = "#f7f4ef";
const BLUSH = "#e7c9c4";
const STONE = "#d9d4cc";
/** Opening through the stairwell floor and the basement ceiling. The ramp below fills it. */
const DOWN = { x: -14.8, x0: -15.52, x1: -14.08, z0: -6.4, z1: -0.84 };
/** The round glass elevator in the stair hall. The wood stair, with its fish-tank rail, winds round it. */
const TANK = { x: 8.6, z: -5.6 };
/** Where the upstairs hallway starts; the landing at the top of the stair runs out to it. */
const UP = -2;

const room = (id, kind, name, lv, x0, z0, x1, z1, o = {}) => ({ id, kind, name, lv, x0, z0, x1, z1, ...o });
const door = (lv, axis, line, c, w, o = {}) => ({ lv, axis, line, c, w, ...o });

/**
 * The whole floor plan. Walk in the front door (z = -10, facing +z): the foyer, the living room
 * straight ahead with the kitchen on its left, a hallway on the left by the front door (garage,
 * a bedroom, the basement stairs, the movie room), and the round stair and glass elevator on the right.
 * `shift` moves a room's furnishings from where they were first laid out to where the room is now.
 */
export function applyTerraceLayout(layout, style) {
  if (style.id !== "man-terrace") return layout;
  layout.levels = [{ y: 0, h: 3.4 }, { y: 3.7, h: 3.1 }, { y: -3.9, h: 3.2 }];
  layout.rooms = [
    room("entrance", "entrance", "foyer", 0, -5, -10, 5, -2, { tall: true, noWindows: true, floor: ["marble", "#f3eee6", "#dfd7ca"], skylight: [-2.8, -5.8, 1.6, -2.8] }),
    room("living", "living", "living", 0, -5, -2, 6, 12, { tall: true, shift: [11, 2] }),
    room("kitchen", "kitchen", "kitchen", 0, -16, 0, -5, 12, { noWindows: true, floor: ["marble", "#ece4d8", "#dfd5c6"] }),
    room("pantry", "hall", "kitchen", 0, -18.8, 1.6, -16, 4.4, { noWindows: true, floor: ["marble", "#f2eee6", "#dcd4c6"] }),
    room("dining", "dining", "dining", 0, -27, 6, -16, 12, { shift: [-11, 16], floor: ["marble", "#f3eee6", "#dfd7ca"] }),
    room("hall0", "hall", "hallway", 0, -24, -9, -5, -7),
    room("bedC", "bedroom", "bedroom", 0, -16, -16, -5, -9, { terrace: "c", shift: [-21, -6] }),
    room("garage", "garage", "garage", 0, -24, -18, -16, -9, { shift: [-40, -15] }),
    room("movie", "movie", "movieRoom", 0, -13.6, -7, -5, 0, { terrace: "theater", noWindows: true, floor: ["carpet", "#c4b096", "#000"] }),
    room("stairwell", "hall", "basement", 0, -16, -7, -13.6, 0, { noWindows: true }),
    room("stairHall", "hall", "hallway", 0, 5, -10, 12, -2, { tall: true }),
    room("laundry", "laundry", "laundry", 0, 6, -2, 10, 4, { shift: [1, -6] }),
    room("powder", "bath", "bathroom", 0, 6, 4, 10, 12, { noWindows: true }),
    room("game", "game", "gameRoom", 0, 12, -12, 23, -2),
    room("sitting", "sitting", "sitting", 0, 10, -2, 23, 12),
    room("deck", "poolDeck", "poolDeck", 0, -27, 12, 23, 41, { out: true }),
    room("hall1", "hall", "hallway", 1, 6, -2, 23, 0.5),
    room("bed2", "bedroom", "bedroom", 1, 12, -12, 23, -2, { terrace: "a", shift: [7, -2] }),
    room("bed3", "bedroom", "bedroom", 1, 6, 0.5, 12, 8, { terrace: "b", shift: [1, -2] }),
    room("mainBath", "bath", "bathroom", 1, 12, 0.5, 16, 6.5, { noWindows: true }),
    room("main", "bedroom", "mainBedroom", 1, 16, 0.5, 23, 6.5, { main: true, terrace: "d", shift: [21, -3.5] }),
    room("balcony", "balcony", "balcony", 1, 16, 6.5, 23, 8.5, { out: true }),
    room("basement", "basement", "basement", 2, -16, -8, 18, 12, { noWindows: true }),
  ];
  layout.doors = [
    door(0, "x", -10, 0, 1.8, { exit: true, double: true }),
    door(0, "x", -2, -0.6, 4, { double: true }),
    door(0, "z", -5, -8, 2, { double: true }),
    door(0, "z", 5, -8, 2, { double: true }),
    door(0, "x", -9, -10, 1.0),
    door(0, "x", -9, -20, 1.4),
    door(0, "x", -7, -6.2, 1.2),
    door(0, "x", -7, -14.8, 1.2),
    door(0, "z", -5, 8.5, 2.6, { double: true }),
    door(0, "x", 12, -7.1, 1.6, { double: true }),
    door(0, "z", -16, 9, 2.4, { double: true }),
    door(0, "z", -16, 3.15, 1.68, { double: true }),
    door(0, "z", 6, 1, 0.9),
    door(0, "z", 6, 8, 0.9),
    door(0, "z", 12, -3, 1.2),
    door(0, "x", -2, 17, 1.4),
    door(0, "x", 12, 16, 1.6, { kind: "glass" }),
    door(1, "x", -2, -0.6, 5.2, { kind: "none" }),
    door(1, "x", -2, 9, 6, { kind: "rail", skip: [[TANK.x + 0.92, TANK.x + 2.69]] }),
    door(1, "x", -2, 17.5, 1.0),
    door(1, "x", 0.5, 11, 1.0),
    door(1, "x", 0.5, 14, 0.9),
    door(1, "x", 0.5, 20.5, 1.0),
    door(1, "x", 6.5, 19.5, 1.0),
  ];
  layout.holes = [
    { lv: 0, x0: DOWN.x0, z0: DOWN.z0, x1: DOWN.x1, z1: DOWN.z1 },
    { lv: 3, x0: DOWN.x0, z0: DOWN.z0, x1: DOWN.x1, z1: DOWN.z1 },
  ];
  layout.pools = [
    { lv: 0, x0: -3, z0: 15, x1: 9, z1: 21, depth: 1.8, steps: "x0" },
    { lv: 2, x0: -1.2, z0: 1.5, x1: 7.2, z1: 10.2, depth: 1.15, steps: "z0" },
  ];
  layout.glass = { entrance: ["z0"], living: ["z1"], dining: ["z1"], main: ["z1"] };
  layout.slide = null;
  layout.roof = {
    y: 7.1,
    under: 6.8,
    penthouse: true,
    rects: [[5.5, -10, 23, 6.5]],
    edges: [[5.5, -10, 23, -10], [23, -10, 23, 6.5], [5.5, 6.5, 23, 6.5], [5.5, -10, 5.5, 6.5]],
  };
  // The round glass elevator rides straight up the middle of the stair.
  layout.elevator = {
    x0: TANK.x - 0.8,
    z0: TANK.z - 0.8,
    x1: TANK.x + 0.8,
    z1: TANK.z + 0.8,
    // Every door on the same (east) side, so you leave the way you walked in on every floor.
    stops: [
      { y: -3.9, side: "x1", label: "B", nameKey: "lift.basement" },
      { y: 0, side: "x1", label: "1", nameKey: "lift.ground", start: true },
      { y: 3.7, side: "x1", label: "2", nameKey: "lift.upper" },
      { y: 7.1, side: "x1", label: "R", nameKey: "lift.roof" },
    ],
  };
  // Nearly a full turn round the elevator: it starts north-east of the elevator, winds round the
  // back and the front, and ends over the elevator's east door heading toward the upstairs hallway.
  // On the east side it only passes once, at the top, so the ground-floor door has head room.
  layout.stairs = [{
    lv: 0, kind: "floating", w: 1.05, rails: "right", hex: "#6b442c", tank: "#3ec6ff",
    arc: { cx: TANK.x, cz: TANK.z, r: 1.9, a0: 0.9, a1: Math.PI / 2 - Math.PI * 2 },
  }];
  return layout;
}

/** Gold rings round the clear glass elevator, the landing at the top of the stair, and the bright ramp down to the basement. */
export function terraceStairs(style, { box, S }) {
  if (style.id !== "man-terrace") return;
  const { x: cx, z: cz } = TANK;
  const water = "#3ec6ff";
  const gold = "#c6a15a";
  const fish = ["#ffd23f", "#3ec6c0", "#ff6b6b", "#f4f1ea", "#7a5cff"];
  // The elevator is plain clear glass: a gold ring at every floor and a round gold crown at the ceiling.
  for (const y of [-3.88, 0.02, 3.72]) S.ring(2.2, 0.07, cx, y, cz, gold);
  S.cyl(2.7, 2.7, 0.3, cx, 6.65, cz, gold, { tess: 24 });
  S.cyl(3.0, 3.0, 0.04, cx, 6.78, cz, "#e6e1d8", { tess: 24 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    S.cyl(0.12, 0.12, 0.02, cx + Math.sin(a) * 1.15, 6.49, cz + Math.cos(a) * 1.15, "#fff1d0", { glow: 1, tess: 8 });
  }
  // Landing at the top: from the elevator's upstairs door and the last step, out to the upstairs hallway.
  const top = 3.7;
  const deck = (x0, z0, x1, z1) => {
    S.box(x1 - x0, 0.12, z1 - z0, (x0 + x1) / 2, top - 0.06, (z0 + z1) / 2, "#6b442c");
    box((x0 + x1) / 2, top - 0.06, (z0 + z1) / 2, x1 - x0, 0.12, z1 - z0);
  };
  deck(cx + 0.92, cz, cx + 2.45, UP);
  deck(cx + 0.92, cz - 0.5, cx + 1.3, cz);
  const tankRail = (x0, z0, x1, z1) => {
    const w = Math.max(0.24, x1 - x0);
    const d = Math.max(0.24, z1 - z0);
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    S.box(w, 1.0, d, x, top + 0.46, z, water, { alpha: 0.45, glow: 0.45 });
    S.box(w + 0.04, 0.05, d + 0.04, x, top + 0.98, z, gold);
    for (let i = 0; i < 4; i += 1) {
      const u = (i + 0.5) / 4;
      S.ball(0.07, x0 + (x1 - x0) * u, top + 0.35 + (i % 2) * 0.25, z0 + (z1 - z0) * u, fish[i % fish.length], { seg: 5 });
    }
    box(x, top + 0.5, z, w, 1.1, d);
  };
  tankRail(cx + 2.45, cz, cx + 2.69, UP);
  tankRail(cx + 0.92, cz + 0.55, cx + 1.16, UP);
  tankRail(cx + 0.92, cz - 0.74, cx + 1.3, cz - 0.5);

  // The ramp down to the basement, bright all the way: pale treads with a lit edge, a solid cream base
  // underneath, a glowing handrail and step lights on the wall, glass on the open side, and soft glowing walls.
  const y0 = 0.02;
  const y1 = -3.88;
  const n = 18;
  const dist = DOWN.z1 - DOWN.z0;
  const run = dist / n;
  const zc = (DOWN.z0 + DOWN.z1) / 2;
  const pitch = -Math.atan2(y1 - y0, dist);
  const len = Math.hypot(dist, y1 - y0);
  const mid = (y0 + y1) / 2;
  const cream = "#fbf5ea";
  const led = "#ffd9a0";
  const pane = "#d8ecf4";
  for (let k = 0; k < n; k += 1) {
    const z = DOWN.z0 + (k + 0.5) * run;
    const tread = y0 + ((k + 1) / n) * (y1 - y0);
    S.box(1.32, 0.05, run + 0.02, DOWN.x, tread, z, "#f3ead9");
    S.box(1.2, 0.006, 0.04, DOWN.x, tread + 0.028, z + run / 2 - 0.03, led, { glow: 1 });
    const under = tread - 0.025 - y1;
    if (under > 0.02) S.box(1.32, under, run + 0.02, DOWN.x, y1 + under / 2, z, "#f1ebe1");
    // Nobody walks into the base from the basement; the collider stays well under the ramp.
    const solidH = tread - 0.3 - y1;
    if (solidH > 0.3) box(DOWN.x, y1 + solidH / 2, z, 1.32, solidH, run);
    if (k % 3 === 1) S.box(0.03, 0.08, 0.22, -15.895, tread + 0.3, z, led, { glow: 1 });
  }
  const cy = mid - 0.06 / Math.cos(pitch);
  box(DOWN.x, cy, zc, 1.5, 0.14, len, Quaternion.RotationYawPitchRoll(0, pitch, 0));
  S.box(0.05, 0.05, len, -15.86, mid + 0.86, zc, led, { glow: 1, rx: pitch });
  S.box(0.06, 0.06, len, -15.84, mid + 0.92, zc, gold, { rx: pitch });
  S.box(0.03, 0.85, len, DOWN.x1 - 0.03, mid + 0.47, zc, pane, { alpha: 0.3, glow: 0.05, rx: pitch });
  S.box(0.05, 0.05, len, DOWN.x1 - 0.03, mid + 0.92, zc, gold, { rx: pitch });
  // Soft glowing cream on the walls round the ramp, and on the edges of the opening in the floor.
  S.box(0.02, 7.3, 6.84, -15.905, -0.25, -3.5, cream, { glow: 0.28 });
  S.box(0.02, 3.4, 6.84, -13.695, 1.7, -3.5, cream, { glow: 0.22 });
  S.box(2.24, 3.4, 0.02, -14.8, 1.7, -0.095, cream, { glow: 0.22 });
  for (const x of [DOWN.x0 + 0.01, DOWN.x1 - 0.01]) S.box(0.02, 0.7, dist, x, -0.35, zc, cream, { glow: 0.2 });
  for (const z of [DOWN.z0 + 0.01, DOWN.z1 - 0.01]) S.box(DOWN.x1 - DOWN.x0, 0.7, 0.02, DOWN.x, -0.35, z, cream, { glow: 0.2 });
  // A glass rail along the open side of the opening upstairs.
  S.box(0.03, 0.9, dist, -13.98, 0.47, zc, pane, { alpha: 0.3, glow: 0.05 });
  S.box(0.06, 0.05, dist, -13.98, 0.95, zc, gold);
  box(-13.98, 0.5, zc, 0.06, 1.0, dist);
}

/**
 * Custom rooms for this mansion. Returns true when the caller should skip the shared furnisher.
 */
export function terraceRooms(kind, r, api) {
  if (api.style.id !== "man-terrace") return false;
  if (kind === "hall" && (r.id === "stairHall" || r.id === "stairwell")) return true;
  if (r.shift) return placeRoom(kind, ...shifted(r, api, r.shift));
  return placeRoom(kind, r, api);
}

/** Where each kit primitive keeps its x and z arguments. */
const XZ = { box: [3, 5], fbox: [3, 5], cyl: [3, 5], ball: [1, 3], ring: [2, 4] };

/** The room and api as the furnishing code first saw them, drawing everything `[dx, dz]` over. */
function shifted(r, api, [dx, dz]) {
  const move = (fn, [ix, iz]) => (...args) => {
    args[ix] += dx;
    args[iz] += dz;
    return fn(...args);
  };
  const K = new Proxy(api.K, {
    get: (kit, name) => (XZ[name] && kit[name] ? move(kit[name].bind(kit), XZ[name]) : kit[name]),
  });
  const occ = { push: (...rects) => r.occ.push(...rects.map(([x0, z0, x1, z1]) => [x0 + dx, z0 + dz, x1 + dx, z1 + dz])) };
  const moved = { ...r, x0: r.x0 - dx, x1: r.x1 - dx, z0: r.z0 - dz, z1: r.z1 - dz, occ };
  return [moved, { ...api, K, box: move(api.box, [0, 2]), dx, dz }];
}

function placeRoom(kind, r, api) {
  if (kind === "poolDeck") {
    gym(r, api);
    return false;
  }
  if (kind === "gym") return true;
  if (kind === "living") return living(r, api);
  if (kind === "sitting") return sittingRoom(r, api);
  if (kind === "kitchen") return kitchen(r, api);
  if (kind === "hall" && r.id === "pantry") return pantry(r, api);
  if (kind === "hall" && (r.id === "hall0" || r.id === "hall1")) return terraceHall(r, api);
  if (kind === "game") return gameRoom(r, api);
  if (kind === "garage") return garage(r, api);
  if (kind === "bedroom" && r.terrace) return bedroom(r, api);
  if (kind === "laundry") return laundry(r, api);
  if (kind === "basement") return basement(r, api);
  if (kind === "dining") return diningRoom(r, api);
  if (kind === "entrance") return foyer(r, api);
  if (kind === "movie" && r.terrace === "theater") return theater(r, api);
  if (kind === "bath" && r.id === "powder") return powderBath(r, api);
  if (kind === "bath" && r.id === "mainBath") return mainBathRoom(r, api);
  return false;
}

function spot(api, x, z, ry, r, lift = 0) {
  return F.frame(api.ctx, x + (api.dx ?? 0), z + (api.dz ?? 0), ry, r.y + lift);
}

/** Shared modern-luxury palette for the remaining Cozy Mansion rooms. */
const LUX = {
  plaster: "#f5f1ea",
  charcoal: "#2a2c30",
  walnut: "#6b4a33",
  walnutDk: "#483020",
  bronze: "#b8955c",
  led: "#ffe3b5",
  stone: "#e8e0d4",
  cream: "#f3efe6",
};

function luxCove(K, r, y, hy) {
  const i = 0.18;
  K.box(r.x1 - r.x0 - 0.4, 0.025, 0.04, (r.x0 + r.x1) / 2, y + hy, r.z0 + i, LUX.led, { glow: 1 });
  K.box(r.x1 - r.x0 - 0.4, 0.025, 0.04, (r.x0 + r.x1) / 2, y + hy, r.z1 - i, LUX.led, { glow: 1 });
  K.box(0.04, 0.025, r.z1 - r.z0 - 0.4, r.x0 + i, y + hy, (r.z0 + r.z1) / 2, LUX.led, { glow: 1 });
  K.box(0.04, 0.025, r.z1 - r.z0 - 0.4, r.x1 - i, y + hy, (r.z0 + r.z1) / 2, LUX.led, { glow: 1 });
}

function luxDownlights(K, r, y, low) {
  const step = low ? 2.4 : 1.85;
  for (let x = r.x0 + 0.85; x <= r.x1 - 0.7; x += step) {
    for (let z = r.z0 + 0.85; z <= r.z1 - 0.7; z += step) {
      K.cyl(0.09, 0.09, 0.014, x, y + r.h - 0.02, z, "#fff6de", { glow: 1, tess: 8 });
    }
  }
}

function linearBar(p, w, y) {
  p.cyl(0.012, 0.012, 0.26, 0, y + 0.16, 0, LUX.charcoal, { tess: 6 });
  p.box(w, 0.035, 0.07, 0, y, 0, LUX.charcoal);
  p.box(w - 0.1, 0.018, 0.045, 0, y - 0.028, 0, LUX.led, { glow: 1 });
}

function floatingShelves(p, w = 2.2) {
  for (const hy of [0.72, 1.28, 1.84]) {
    p.box(w, 0.035, 0.26, 0, hy, 0, LUX.walnut);
    p.box(w - 0.28, 0.14, 0.16, -0.08, hy + 0.09, -0.02, LUX.cream);
  }
  p.box(w - 0.4, 0.02, 0.04, 0, 0.68, -0.12, LUX.led, { glow: 0.85 });
  p.solid(w, 1.95, 0.3, 0, 0.98, 0);
}

function walnutHeadboard(p, w) {
  p.box(w + 0.7, 1.55, 0.06, 0, 1.15, 0.12, LUX.walnut);
  p.box(w + 0.74, 0.03, 0.02, 0, 1.94, 0.09, LUX.led, { glow: 0.7 });
}

function living(r, api) {
  const { K, ctx, flames, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxCove(K, r, y, 3.58);
  luxDownlights(K, r, y, low);
  const fire = spot(api, -7.4, -3.55, Math.PI, r);
  fire.box(3.6, 2.7, 0.08, 0, 1.35, 0.08, LUX.walnut);
  fire.box(2.7, 0.08, 0.42, 0, 0.08, -0.12, LUX.stone);
  fire.box(2.35, 0.38, 0.14, 0, 0.42, -0.1, LUX.charcoal);
  fire.box(2.15, 0.24, 0.04, 0, 0.42, -0.18, "#0c0c0e");
  for (let i = 0; i < 7; i += 1) {
    const fx = (i - 3) * 0.28;
    const h = 0.22 + ((i * 17) % 7) * 0.02;
    flames.push(fire.live.cyl(0, 0.12, h, fx, 0.36 + h / 2, -0.2, i % 2 ? "#ff9a2a" : "#ffcf5a", { glow: 1, tess: 6 }));
  }
  fire.box(2.15, 0.72, 0.04, 0, 1.62, -0.08, "#111216");
  fire.box(2.02, 0.62, 0.02, 0, 1.62, -0.11, "#1d2a3a", { glow: 0.38 });
  fire.box(2.4, 0.03, 0.08, 0, 0.86, -0.16, LUX.led, { glow: 0.8 });
  fire.solid(3.6, 2.7, 0.42, 0, 1.35, 0);
  for (const x of [-1.85, 1.85]) modernOliveTree(spot(api, -7.4 + x, -3.05, 0, r), low);
  F.piano(spot(api, -14.2, 2.2, -Math.PI / 2, r));
  F.rug(spot(api, -11, 3.6, 0, r), { w: 6.2, d: 4.2, hex: "#f3eee4" });
  F.sofa(spot(api, -11.6, 4.8, 0, r), { w: 3.2, fabric: CREAM, pillows: ["#e7d3c4", CREAM] });
  F.sofa(spot(api, -8.4, 3.2, Math.PI / 2, r), { w: 2.6, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  const table = spot(api, -10.6, 3.3, 0, r);
  table.box(1.35, 0.04, 0.72, 0, 0.38, 0, LUX.stone);
  table.box(1.15, 0.32, 0.52, 0, 0.18, 0, LUX.walnut);
  table.box(1.05, 0.02, 0.08, 0, 0.03, 0, LUX.led, { glow: 0.7 });
  table.solid(1.35, 0.42, 0.72, 0, 0.21, 0);
  linearBar(spot(api, -11, 3.2, 0, r), 2.4, r.h - 1.55);
  F.wallArt(spot(api, -15.55, 4.2, -Math.PI / 2, r), { w: 1.2, h: 0.8, y: 1.7, motif: "abstract" });
  return true;
}

/**
 * Lounge on the right, reading nook on the left. The strip between them (x 14.6..18.4) is the
 * walk from the game-room door (x ≈ 17, z = -2) to the glass deck door (x ≈ 16, z = 12).
 */
function sittingRoom(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  r.occ.push([14.6, r.z0, 18.4, r.z1]);
  F.rug(spot(api, 20.7, 4.7, 0, r), { w: 3.6, d: 4.6, hex: "#f3eee4" });
  F.sofa(spot(api, 20.7, 2.95, Math.PI, r), { w: 2.5, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  F.sofa(spot(api, 20.7, 6.45, 0, r), { w: 2.5, fabric: CREAM, pillows: [BLUSH, CREAM] });
  const table = spot(api, 20.7, 4.7, 0, r);
  table.box(1.2, 0.035, 0.7, 0, 0.36, 0, LUX.stone);
  table.box(1.02, 0.3, 0.52, 0, 0.17, 0, LUX.walnut);
  table.solid(1.2, 0.4, 0.7, 0, 0.2, 0);
  F.armchair(spot(api, 22.25, 4.7, Math.PI / 2, r), { fabric: BLUSH });
  F.floorLamp(spot(api, 22.45, 2.95, 0, r), 0, 0, { arc: true });
  minimalPlanter(spot(api, 22.4, 6.45, 0, r), 0.42, 0.38, LUX.charcoal);
  linearBar(spot(api, 20.7, 4.7, 0, r), 1.8, r.h - 0.72);
  floatingShelves(spot(api, 20.4, -1.72, Math.PI, r), 2.3);
  modernOliveTree(spot(api, 22.35, -1.35, 0, r), low);
  barCart(spot(api, 21.2, 11.67, 0, r));
  minimalPlanter(spot(api, 22.45, 11.45, 0, r), 0.36, 0.34, "#3a3d44");
  r.occ.push([18.9, r.z0, r.x1, 7.0], [20.6, 11.2, r.x1, r.z1]);
  floatingShelves(spot(api, 10.28, 0.8, -Math.PI / 2, r), 2.2);
  F.rug(spot(api, 12.4, 3.3, 0, r), { w: 2.8, round: true, hex: "#efe3d6" });
  F.armchair(spot(api, 11.3, 3.3, -Math.PI / 2, r), { fabric: CREAM });
  F.armchair(spot(api, 13.5, 3.3, Math.PI / 2, r), { fabric: CREAM });
  const side = spot(api, 12.4, 3.3, 0, r);
  side.cyl(0.42, 0.42, 0.035, 0, 0.42, 0, LUX.stone, { tess: 18 });
  side.cyl(0.08, 0.08, 0.38, 0, 0.2, 0, LUX.charcoal, { tess: 8 });
  F.tableLamp(side, 0.08, 0.44, 0);
  side.solid(0.46, 0.46, 0.46, 0, 0.23, 0);
  F.floorLamp(spot(api, 10.5, 4.25, 0, r), 0, 0, { arc: true });
  F.wallArt(spot(api, 10.1, 6.2, -Math.PI / 2, r), { w: 1.3, h: 0.85, y: 1.6, motif: "abstract" });
  F.desk(spot(api, 10.41, 9.0, -Math.PI / 2, r), { w: 1.3 });
  minimalPlanter(spot(api, 10.45, -1.45, 0, r), 0.34, 0.32, LUX.charcoal);
  minimalPlanter(spot(api, 10.45, 11.45, 0, r), 0.32, 0.3, "#3a3d44");
  r.occ.push([r.x0, r.z0, 14.2, 4.8], [r.x0, 5.6, 11.5, r.z1]);
  return true;
}

/** Slim modern hall: runner, linear light, and a floating console that stays clear of every door. */
function terraceHall(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const alongX = r.x1 - r.x0 > r.z1 - r.z0;
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  luxCove(K, r, y, r.h - 0.07);
  if (alongX) {
    K.box(r.x1 - r.x0 - 1.2, 0.02, 0.06, cx, y + r.h - 0.05, cz, LUX.led, { glow: 1 });
    F.rug(spot(api, cx, cz, Math.PI / 2, r), { w: 0.85, d: r.x1 - r.x0 - 1.6, hex: "#f4efe4" });
  } else {
    K.box(0.06, 0.02, r.z1 - r.z0 - 1.2, cx, y + r.h - 0.05, cz, LUX.led, { glow: 1 });
    F.rug(spot(api, cx, cz, 0, r), { w: 0.85, d: r.z1 - r.z0 - 1.6, hex: "#f4efe4" });
  }
  if (!low) luxDownlights(K, r, y, true);
  if (r.id === "hall0") {
    F.wallArt(spot(api, r.x0 + 0.16, cz, -Math.PI / 2, r), { w: 0.9, h: 0.6, y: 1.55, motif: "abstract" });
    wallSconce(spot(api, r.x0 + 0.14, cz + 0.7, -Math.PI / 2, r), 1.85);
  } else {
    F.wallArt(spot(api, r.x1 - 0.16, cz, Math.PI / 2, r), { w: 0.9, h: 0.6, y: 1.55, motif: "abstract" });
    wallSconce(spot(api, r.x0 + 2.2, r.z1 - 0.14, 0, r), 1.85);
  }
  return true;
}

/** Modern game lounge: plaster walls, linear light, charcoal media, and the same pool table. */
function gameRoom(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  K.box(r.x1 - r.x0 - 0.4, 2.4, 0.05, (r.x0 + r.x1) / 2, y + 1.35, r.z0 + 0.12, LUX.walnut);
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  F.poolTable(spot(api, cx, cz, 0, r));
  r.occ.push([cx - 1.4, cz - 1.0, cx + 1.4, cz + 1.0]);
  F.arcade(spot(api, r.x0 + 0.7, r.z0 + 2.2, -Math.PI / 2, r), "#d8eef8");
  F.arcade(spot(api, r.x0 + 0.7, r.z0 + 3.4, -Math.PI / 2, r), "#c9d4c0");
  r.occ.push([r.x0, r.z0 + 1.6, r.x0 + 1.3, r.z0 + 4.0]);
  const media = spot(api, r.x1 - 0.28, cz, Math.PI / 2, r);
  media.box(2.2, 0.38, 0.4, 0, 0.22, 0, LUX.charcoal);
  media.box(1.7, 0.95, 0.04, 0, 1.28, -0.12, "#111216");
  media.box(1.58, 0.86, 0.02, 0, 1.28, -0.15, "#1d2a3a", { glow: 0.35 });
  media.box(1.9, 0.02, 0.05, 0, 0.44, -0.16, LUX.led, { glow: 0.85 });
  media.solid(2.2, 0.42, 0.42, 0, 0.21, 0);
  F.sofa(spot(api, r.x1 - 2.3, cz, Math.PI / 2, r), { w: 2.3, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  r.occ.push([r.x1 - 3.1, cz - 1.3, r.x1, cz + 1.3]);
  linearBar(spot(api, cx, cz, 0, r), 2.6, r.h - 0.7);
  F.wallArt(spot(api, cx - 2.4, r.z1 - 0.16, 0, r), { w: 1.0, h: 0.7, y: 1.65, motif: "abstract" });
  return true;
}

/** Two gold trays on little wheels with bottles and glasses on top. Back faces +z. */
function barCart(p) {
  const gold = "#d4af37";
  for (const hy of [0.3, 0.78]) p.box(0.9, 0.03, 0.44, 0, hy, 0, gold);
  for (const [x, z] of [[-0.42, -0.19], [0.42, -0.19], [-0.42, 0.19], [0.42, 0.19]]) {
    p.cyl(0.03, 0.03, 0.76, x, 0.44, z, gold, { tess: 6 });
    p.cyl(0.12, 0.12, 0.03, x, 0.06, z, "#2a2c31", { rz: Math.PI / 2, tess: 10 });
  }
  ["#3f6b3a", "#8a1f2e", "#c9a46a"].forEach((hex, i) => {
    const x = -0.3 + i * 0.17;
    p.cyl(0.09, 0.1, 0.26, x, 0.93, 0.08, hex, { alpha: 0.85, tess: 8 });
    p.cyl(0.03, 0.03, 0.1, x, 1.11, 0.08, hex, { tess: 6 });
  });
  for (const x of [0.18, 0.32]) p.cyl(0.07, 0.05, 0.1, x, 0.85, -0.08, "#e9f4f8", { alpha: 0.5, tess: 8 });
  p.cyl(0.3, 0.22, 0.08, 0, 0.36, 0, CREAM, { tess: 12 });
  for (const [x, z] of [[-0.06, 0.02], [0.06, -0.03], [0, 0.07]]) p.ball(0.1, x, 0.42, z, "#ffd23f", { seg: 6 });
  p.solid(0.92, 0.95, 0.46, 0, 0.47, 0);
}

const kitchenMatCache = new WeakMap();

/** Cached procedural materials for the redesigned luxury kitchen and walk-in pantry. */
function kitchenMats(scene) {
  if (kitchenMatCache.has(scene)) return kitchenMatCache.get(scene);

  // 1. Warm fluted / reeded frosted glass for the pantry French double doors.
  const fTex = new DynamicTexture("terrace-pantry-fluted", { width: 256, height: 64 }, scene, true);
  fTex.hasAlpha = true;
  const fg = fTex.getContext();
  fg.clearRect(0, 0, 256, 64);
  const ribs = 32;
  const rw = 256 / ribs;
  for (let i = 0; i < ribs; i += 1) {
    const x = i * rw;
    const gr = fg.createLinearGradient(x, 0, x + rw, 0);
    gr.addColorStop(0.0, "rgba(128, 102, 78, 0.58)");
    gr.addColorStop(0.28, "rgba(255, 232, 198, 0.28)");
    gr.addColorStop(0.55, "rgba(255, 240, 216, 0.42)");
    gr.addColorStop(0.85, "rgba(182, 148, 114, 0.46)");
    gr.addColorStop(1.0, "rgba(118, 92, 68, 0.58)");
    fg.fillStyle = gr;
    fg.fillRect(x, 0, rw + 0.5, 64);
  }
  fTex.update();
  const fluted = new StandardMaterial("terrace-pantry-fluted-mat", scene);
  fluted.diffuseTexture = fTex;
  fluted.useAlphaFromDiffuseTexture = true;
  fluted.emissiveColor = new Color3(0.32, 0.24, 0.15);
  fluted.specularColor = new Color3(0.35, 0.32, 0.28);
  fluted.backFaceCulling = false;
  fluted.disableDepthWrite = true;

  // 2. Soft vertical warm champagne-gold glow wash fading downward from under-shelf / under-cabinet LEDs.
  const gTex = new DynamicTexture("terrace-led-wash", { width: 16, height: 128 }, scene, true);
  gTex.hasAlpha = true;
  const gg = gTex.getContext();
  gg.clearRect(0, 0, 16, 128);
  const gGrad = gg.createLinearGradient(0, 0, 0, 128);
  gGrad.addColorStop(0.0, "rgba(255, 242, 212, 0.58)");
  gGrad.addColorStop(0.24, "rgba(255, 228, 178, 0.22)");
  gGrad.addColorStop(0.62, "rgba(255, 214, 152, 0.06)");
  gGrad.addColorStop(1.0, "rgba(255, 206, 140, 0.0)");
  gg.fillStyle = gGrad;
  gg.fillRect(0, 0, 16, 128);
  gTex.update();
  const glowWash = new StandardMaterial("terrace-led-wash-mat", scene);
  glowWash.diffuseTexture = gTex;
  glowWash.emissiveTexture = gTex;
  glowWash.useAlphaFromDiffuseTexture = true;
  glowWash.disableLighting = true;
  glowWash.disableDepthWrite = true;
  glowWash.specularColor = Color3.Black();
  glowWash.backFaceCulling = false;

  // 3. Soft warm daylight window with crisp horizontal Venetian blinds (above kitchen sink).
  const bTex = new DynamicTexture("terrace-kitchen-blinds", { width: 256, height: 256 }, scene, true);
  const bg = bTex.getContext();
  const sky = bg.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#eef5f8");
  sky.addColorStop(0.6, "#dce6e8");
  sky.addColorStop(1, "#c8d4c8");
  bg.fillStyle = sky;
  bg.fillRect(0, 0, 256, 256);
  // Subtle exterior greenery/soft clouds on the bottom half.
  bg.fillStyle = "rgba(130, 152, 122, 0.25)";
  bg.fillRect(0, 168, 256, 88);
  // Horizontal blinds covering the upper ~55% of the window.
  for (let y = 4; y < 142; y += 8) {
    bg.fillStyle = "#c8c2b8";
    bg.fillRect(0, y, 256, 3);
    bg.fillStyle = "rgba(95, 88, 80, 0.45)";
    bg.fillRect(0, y + 3, 256, 1.5);
  }
  bg.fillStyle = "#b5afa5";
  bg.fillRect(0, 142, 256, 6);
  // Vertical blind cords.
  bg.fillStyle = "rgba(120, 114, 106, 0.5)";
  bg.fillRect(46, 0, 2, 145);
  bg.fillRect(208, 0, 2, 145);
  bTex.update();
  const blinds = new StandardMaterial("terrace-kitchen-blinds-mat", scene);
  blinds.diffuseTexture = bTex;
  blinds.emissiveTexture = bTex;
  blinds.emissiveColor = new Color3(0.72, 0.72, 0.70);
  blinds.specularColor = new Color3(0.2, 0.2, 0.2);

  // 4. Sleek glossy warm cream / champagne-beige flat-panel cabinet finish.
  const glossCream = new StandardMaterial("terrace-kitchen-gloss-cream", scene);
  glossCream.diffuseColor = Color3.FromHexString("#d8cec0");
  glossCream.emissiveColor = Color3.FromHexString("#3e362c");
  glossCream.specularColor = new Color3(0.45, 0.42, 0.38);
  glossCream.specularPower = 56;

  // 5. Bright brushed stainless steel for fridge, ovens, and range hood.
  const steelMat = new StandardMaterial("terrace-kitchen-steel", scene);
  steelMat.diffuseColor = Color3.FromHexString("#b2b6ba");
  steelMat.emissiveColor = Color3.FromHexString("#323539");
  steelMat.specularColor = new Color3(0.55, 0.57, 0.60);
  steelMat.specularPower = 40;

  const res = { fluted, glowWash, blinds, glossCream, steelMat };
  kitchenMatCache.set(scene, res);
  return res;
}

function kitchen(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const scene = K.parent.getScene();
  const { glowWash, blinds, glossCream, steelMat } = kitchenMats(scene);

  const SEAM = "#9a8e7f";
  const QUARTZ_A = "#f3ede4";
  const QUARTZ_B = "#e4dbd0";
  const KICK = "#6e6255";
  const LED = "#ffe4b2";
  const DOWNLIGHT = "#fff6de";
  const GOLD = "#c8a358";
  const GOLD_DARK = "#9e7c38";
  const STEEL = "#9da1a5";
  const STEEL_DARK = "#585c61";
  const DARK = "#1d1e21";

  // Room interior: x in [-15.92, -5.08], z in [0.08, 11.92], y in [0, 3.4].
  // Doorways kept 100% clear:
  //   Living:   x = -5,  z = 7.2..9.8
  //   Dining:   x = -16, z = 7.8..10.2
  //   Backyard: z = 12,  x = -7.9..-6.3
  //   Pantry:   x = -16, z = 2.31..3.99

  // ---- 1. Recessed tray ceiling with continuous warm golden-white LED cove strip ----
  const ceilY = y + 3.38;
  const soffitY = y + 3.18;
  const soffitH = 0.22;
  const tx0 = -14.1, tx1 = -6.2, tz0 = 1.35, tz1 = 10.3;
  // Inner flat tray ceiling (warm soft off-white, gently lit to counter downward shadow without blooming).
  K.box(tx1 - tx0, 0.04, tz1 - tz0, (tx0 + tx1) / 2, ceilY, (tz0 + tz1) / 2, "#ece3d6", { glow: 0.24 });
  // Perimeter dropped soffits.
  K.box(10.84, soffitH, tz0 - 0.08, -10.5, soffitY + soffitH / 2, (0.08 + tz0) / 2, "#e2d8c9", { glow: 0.20 });
  K.box(10.84, soffitH, 11.92 - tz1, -10.5, soffitY + soffitH / 2, (tz1 + 11.92) / 2, "#e2d8c9", { glow: 0.20 });
  K.box(tx0 - (-15.92), soffitH, tz1 - tz0, (-15.92 + tx0) / 2, soffitY + soffitH / 2, (tz0 + tz1) / 2, "#e2d8c9", { glow: 0.20 });
  K.box(-5.08 - tx1, soffitH, tz1 - tz0, (tx1 - 5.08) / 2, soffitY + soffitH / 2, (tz0 + tz1) / 2, "#e2d8c9", { glow: 0.20 });
  // Warm cream wall liner panels flanking the pantry doorway (prevents cool ambient shadow tint).
  // Stop above the floor so the wall baseboard stays visible, including the plain stretch by the cooking wall.
  const linerH = 3.09;
  const linerY = y + 0.09 + linerH / 2;
  K.box(0.015, linerH, 2.20, -15.908, linerY, 1.18, "#dfd5c7", { glow: 0.16 });
  K.box(0.015, linerH, 0.45, -15.908, linerY, 4.22, "#dfd5c7", { glow: 0.16 });
  K.box(0.015, 0.14, 1.72, -15.908, y + 3.11, 3.15, "#dfd5c7", { glow: 0.16 });
  K.box(1.16, linerH, 0.015, -15.34, linerY, 0.092, "#dfd5c7", { glow: 0.16 });
  // Baseboard on the plain west wall beside the cooking wall. The pantry doorway stays open.
  K.box(0.02, 0.09, 2.20, -15.888, y + 0.045, 1.18, "#ffffff");
  K.box(0.02, 0.09, 0.45, -15.888, y + 0.045, 4.22, "#ffffff");
  // Continuous glowing warm LED cove strip around all 4 inner edges of the tray.
  const ledY = soffitY + 0.03;
  K.box(tx1 - tx0, 0.035, 0.04, (tx0 + tx1) / 2, ledY, tz0 + 0.02, LED, { glow: 1 });
  K.box(tx1 - tx0, 0.035, 0.04, (tx0 + tx1) / 2, ledY, tz1 - 0.02, LED, { glow: 1 });
  K.box(0.04, 0.035, tz1 - tz0, tx0 + 0.02, ledY, (tz0 + tz1) / 2, LED, { glow: 1 });
  K.box(0.04, 0.035, tz1 - tz0, tx1 - 0.02, ledY, (tz0 + tz1) / 2, LED, { glow: 1 });
  // Tiny recessed downlights in the tray and perimeter soffits.
  for (const [dx, dz, dy] of [
    [-12.6, 2.5, ceilY - 0.025], [-7.6, 2.5, ceilY - 0.025],
    [-12.6, 8.8, ceilY - 0.025], [-7.6, 8.8, ceilY - 0.025],
    [-15.0, 2.0, soffitY - 0.005], [-15.0, 5.6, soffitY - 0.005], [-15.0, 9.0, soffitY - 0.005],
    [-5.65, 2.0, soffitY - 0.005], [-5.65, 5.6, soffitY - 0.005], [-5.65, 9.0, soffitY - 0.005],
    [-11.8, 0.72, soffitY - 0.005], [-8.4, 0.72, soffitY - 0.005],
    [-11.8, 11.1, soffitY - 0.005], [-8.4, 11.1, soffitY - 0.005],
  ]) {
    K.cyl(0.09, 0.09, 0.015, dx, dy, dz, DOWNLIGHT, { glow: 1, tess: 8 });
  }

  // Helper: small potted green plant.
  const plant = (p, lx, py, lz, scale = 1) => {
    p.cyl(0.11 * scale, 0.08 * scale, 0.13 * scale, lx, py + 0.065 * scale, lz, "#ede6dc", { tess: 10 });
    for (const [ox, oy, oz, r0, col] of [
      [0, 0.20, 0, 0.11, "#3f6e3f"], [-0.06, 0.17, 0.03, 0.08, "#52824d"],
      [0.06, 0.18, -0.02, 0.08, "#477844"], [0.01, 0.25, -0.04, 0.07, "#5e8f58"],
    ]) {
      p.ball(r0 * 2 * scale, lx + ox * scale, py + oy * scale, lz + oz * scale, col, { seg: 6 });
    }
  };

  // ---- 2. Cooking wall (south wall z = 0.08, x = -14.8..-5.08, facing +z) ----
  const cook = spot(api, -10.0, 0.08, Math.PI, r);
  // Note: in `cook` (ry = PI), +lx goes toward -x (right when looking south at the stove),
  //       -lx goes toward +x (left when looking south), -lz goes toward +z (into the kitchen).
  const cw = 9.6, cx = -0.06; // spans x = -14.74..-5.14
  // Recessed toe-kick + continuous warm LED strip.
  cook.box(cw, 0.08, 0.54, cx, 0.04, -0.27, KICK);
  cook.box(cw, 0.028, 0.028, cx, 0.035, -0.555, LED, { glow: 1 });
  // Lower glossy cream handleless cabinets.
  cook.box(cw, 0.80, 0.64, cx, 0.48, -0.32, null, { material: glossCream });
  // Subtle horizontal drawer seam + vertical door seams.
  cook.box(cw, 0.008, 0.006, cx, 0.50, -0.644, SEAM);
  for (let i = -4; i <= 4; i += 1) cook.box(0.008, 0.80, 0.006, cx + i * 1.15, 0.48, -0.644, SEAM);
  // Cream-white quartz countertop.
  cook.fbox(cw + 0.06, 0.04, 0.68, cx, 0.90, -0.34, "marble", QUARTZ_A, QUARTZ_B);
  // Glossy cream-beige backsplash.
  cook.box(cw, 0.66, 0.02, cx, 1.25, -0.01, "#dfd5c7", { glow: 0.15 });
  // 2 stacked rows of floor-to-ceiling glossy cream upper cabinets.
  cook.box(cw, 0.82, 0.40, cx, 1.99, -0.20, null, { material: glossCream });
  cook.box(cw, 0.78, 0.40, cx, 2.79, -0.20, null, { material: glossCream });
  cook.box(cw, 0.009, 0.006, cx, 2.40, -0.404, SEAM);
  for (let i = -4; i <= 4; i += 1) cook.box(0.008, 1.60, 0.006, cx + i * 1.15, 2.38, -0.404, SEAM);
  // Under-cabinet warm LED strip + soft golden glow wash spanning the full backsplash.
  cook.box(cw - 0.08, 0.018, 0.028, cx, 1.57, -0.36, LED, { glow: 1 });
  if (!low) cook.box(cw - 0.04, 0.65, 0.004, cx, 1.25, -0.032, null, { material: glowWash });
  // Flush stainless under-cabinet range hood + black gas cooktop + stainless stockpot (centered at x = -10.0 -> lx = 0).
  cook.box(1.18, 0.075, 0.44, 0, 1.545, -0.22, null, { material: steelMat });
  cook.box(1.10, 0.012, 0.36, 0, 1.505, -0.22, STEEL_DARK);
  cook.box(1.12, 0.025, 0.50, 0, 0.932, -0.35, DARK);
  for (const [bx, bz] of [[-0.32, -0.24], [0.32, -0.24], [-0.32, -0.46], [0.32, -0.46], [0, -0.35]]) {
    cook.cyl(0.11, 0.12, 0.022, bx, 0.952, bz, "#2d2f33", { tess: 10 });
  }
  // Shiny stainless stockpot on the right burner.
  cook.cyl(0.24, 0.22, 0.16, 0.30, 1.035, -0.28, STEEL, { tess: 14 });
  cook.cyl(0.25, 0.25, 0.02, 0.30, 1.12, -0.28, "#b8bcc0", { tess: 14 });
  cook.cyl(0.05, 0.04, 0.03, 0.30, 1.14, -0.28, STEEL_DARK, { tess: 8 });
  // Left of stove (when looking south -> -lx): leaning round wood & cream cutting boards + small potted plant.
  cook.cyl(0.32, 0.32, 0.02, -2.55, 1.08, -0.06, "#8c5c34", { rx: Math.PI / 2 - 0.15, tess: 16 });
  cook.cyl(0.28, 0.28, 0.02, -2.28, 1.06, -0.09, "#efe7db", { rx: Math.PI / 2 - 0.18, tess: 16 });
  plant(cook, -3.15, 0.92, -0.28, 1.0);
  // Right of stove (when looking south -> +lx): olive oil & glass bottles + small potted plant.
  for (const [bx, bh, col] of [[2.15, 0.26, "#3a4528"], [2.30, 0.22, "#2a311e"], [2.44, 0.20, "#c89d54"], [2.58, 0.16, "#e8dfd2"]]) {
    cook.cyl(0.042, 0.052, bh, bx, 0.92 + bh / 2, -0.24, col, { tess: 10 });
    cook.cyl(0.018, 0.024, 0.05, bx, 0.92 + bh + 0.025, -0.24, GOLD_DARK, { tess: 8 });
  }
  plant(cook, 3.15, 0.92, -0.28, 1.0);
  cook.solid(cw, 0.92, 0.68, cx, 0.46, -0.34);

  // ---- 3. Appliance wall (east wall x = -5.08, z = 0.72..5.55, facing -x) ----
  const app = spot(api, -5.08, 3.14, -Math.PI / 2, r);
  // In `app` (ry = -PI/2): +lx -> +z, -lx -> -z, +lz -> -x (into the kitchen).
  const aw = 4.82;
  // Recessed glowing toe-kick + tall glossy cream surround cabinetry.
  app.box(aw, 0.08, 0.62, 0, 0.04, 0.31, KICK);
  app.box(aw, 0.028, 0.028, 0, 0.035, 0.635, LED, { glow: 1 });
  // Tall glossy cabinets left of ovens, between ovens & fridge, right of fridge, and across the top.
  app.box(0.82, 3.10, 0.72, -2.00, 1.63, 0.36, null, { material: glossCream });
  app.box(0.28, 3.10, 0.72, -0.58, 1.63, 0.36, null, { material: glossCream });
  app.box(1.48, 3.10, 0.72, 1.67, 1.63, 0.36, null, { material: glossCream });
  app.box(2.70, 0.88, 0.72, -0.35, 2.74, 0.36, null, { material: glossCream });
  app.box(0.90, 0.62, 0.72, -1.16, 0.39, 0.36, null, { material: glossCream });
  // Vertical seam lines on tall right cabinet.
  app.box(0.008, 3.10, 0.006, 1.67, 1.63, 0.724, SEAM);
  // Built-in stacked stainless double wall ovens (lx = -1.16, y = 0.70..2.22).
  for (const oy of [1.06, 1.78]) {
    app.box(0.84, 0.64, 0.68, -1.16, oy, 0.36, null, { material: steelMat });
    app.box(0.70, 0.42, 0.02, -1.16, oy - 0.04, 0.705, DARK);
    app.box(0.76, 0.09, 0.02, -1.16, oy + 0.25, 0.705, "#2b2d31");
    app.box(0.56, 0.022, 0.045, -1.16, oy + 0.16, 0.73, "#d4d8dc", { glow: 0.25 });
  }
  // Brushed stainless-steel French-door fridge (lx = 0.26, w = 1.24, y = 0.08..2.26).
  app.box(1.22, 2.18, 0.74, 0.26, 1.17, 0.38, null, { material: steelMat });
  app.box(0.014, 1.38, 0.01, 0.26, 1.56, 0.755, STEEL_DARK); // vertical split
  app.box(1.22, 0.014, 0.01, 0.26, 0.86, 0.755, STEEL_DARK); // freezer split
  // Vertical stainless French-door handles + horizontal freezer pull.
  app.box(0.026, 0.72, 0.055, 0.16, 1.48, 0.78, "#d4d8dc", { glow: 0.25 });
  app.box(0.026, 0.72, 0.055, 0.36, 1.48, 0.78, "#d4d8dc", { glow: 0.25 });
  app.box(0.76, 0.026, 0.055, 0.26, 0.74, 0.78, "#d4d8dc", { glow: 0.25 });
  // Dark water & ice dispenser recess on left French door.
  app.box(0.24, 0.34, 0.02, -0.06, 1.52, 0.752, DARK);
  app.solid(aw, 3.18, 0.76, 0, 1.59, 0.38);

  // ---- 4. Sink & window wall (north wall z = 11.92, x = -15.0..-8.5, facing -z) ----
  const sink = spot(api, -11.75, 11.92, 0, r);
  // In `sink` (ry = 0): +lx -> +x, -lz -> -z (into the kitchen).
  const sw = 6.50;
  sink.box(sw, 0.08, 0.54, 0, 0.04, -0.27, KICK);
  sink.box(sw, 0.028, 0.028, 0, 0.035, -0.555, LED, { glow: 1 });
  sink.box(sw, 0.80, 0.64, 0, 0.48, -0.32, null, { material: glossCream });
  for (let i = -3; i <= 3; i += 1) sink.box(0.008, 0.80, 0.006, i * 0.92, 0.48, -0.644, SEAM);
  sink.fbox(sw + 0.06, 0.04, 0.68, 0, 0.90, -0.34, "marble", QUARTZ_A, QUARTZ_B);
  // Dark matte-black undermount sink + brushed-gold gooseneck faucet & soap dispenser.
  sink.box(0.92, 0.015, 0.46, 0.10, 0.922, -0.34, DARK);
  sink.box(0.86, 0.012, 0.40, 0.10, 0.916, -0.34, "#111214");
  sink.cyl(0.022, 0.028, 0.28, 0.10, 1.06, -0.10, GOLD, { tess: 8 });
  sink.ring(0.14, 0.02, 0.10, 1.20, -0.17, GOLD, { rz: Math.PI / 2, tess: 12 });
  sink.cyl(0.028, 0.032, 0.12, 0.34, 0.98, -0.11, GOLD, { tess: 8 }); // soap dispenser
  // Framed daylight window with horizontal blinds above the sink (lx = -1.25..+1.55, y = 1.18..2.65).
  sink.box(2.96, 1.62, 0.08, 0.15, 1.92, -0.04, "#e6dfd4");
  sink.box(2.78, 1.46, 0.02, 0.15, 1.92, -0.085, null, { material: blinds });
  // Glossy cream upper cabinets flanking the window + top soffit beam.
  sink.box(1.92, 1.62, 0.38, -2.29, 2.37, -0.19, null, { material: glossCream });
  sink.box(1.62, 1.62, 0.38, 2.44, 2.37, -0.19, null, { material: glossCream });
  sink.box(2.96, 0.46, 0.38, 0.15, 2.95, -0.19, null, { material: glossCream });
  sink.box(1.86, 0.018, 0.026, -2.29, 1.55, -0.35, LED, { glow: 1 });
  sink.box(1.56, 0.018, 0.026, 2.44, 1.55, -0.35, LED, { glow: 1 });
  if (!low) {
    sink.box(1.86, 0.62, 0.004, -2.29, 1.24, -0.032, null, { material: glowWash });
    sink.box(1.56, 0.62, 0.004, 2.44, 1.24, -0.032, null, { material: glowWash });
  }
  // Glass vase with tall green leafy branches beside the sink.
  sink.cyl(0.08, 0.11, 0.24, 1.85, 1.04, -0.30, "#e2ecef", { alpha: 0.45, tess: 10 });
  for (const [ox, oy, oz, sz, col] of [
    [0, 0.44, 0, 0.16, "#3f6e3f"], [-0.10, 0.38, 0.04, 0.12, "#548650"],
    [0.10, 0.42, -0.03, 0.13, "#497946"], [-0.04, 0.56, -0.04, 0.10, "#60925a"],
  ]) {
    sink.ball(sz * 2, 1.85 + ox, 0.92 + oy, -0.30 + oz, col, { seg: 6 });
  }
  plant(sink, -2.10, 0.92, -0.30, 0.95);
  sink.solid(sw, 0.92, 0.68, 0, 0.46, -0.34);

  // ---- 5. Sleek west-wall side counter north of the pantry door (x = -15.92, z = 4.45..7.25) ----
  const west = spot(api, -15.92, 5.85, Math.PI / 2, r);
  // In `west` (ry = PI/2): +lz -> +x (into the kitchen).
  const ww = 2.80;
  west.box(ww, 0.08, 0.50, 0, 0.04, 0.25, KICK);
  west.box(ww, 0.028, 0.028, 0, 0.035, 0.515, LED, { glow: 1 });
  west.box(ww, 0.80, 0.60, 0, 0.48, 0.30, null, { material: glossCream });
  west.fbox(ww + 0.04, 0.04, 0.64, 0, 0.90, 0.32, "marble", QUARTZ_A, QUARTZ_B);
  west.box(ww, 0.66, 0.02, 0, 1.25, 0.01, "#dfd5c7", { glow: 0.15 });
  west.box(ww, 1.60, 0.38, 0, 2.38, 0.19, null, { material: glossCream });
  west.box(ww - 0.08, 0.018, 0.026, 0, 1.57, 0.35, LED, { glow: 1 });
  if (!low) west.box(ww - 0.04, 0.65, 0.004, 0, 1.25, 0.032, null, { material: glowWash });
  plant(west, -0.65, 0.92, 0.30, 0.95);
  west.solid(ww, 0.92, 0.64, 0, 0.46, 0.32);

  // ---- 6. Center island with recessed glowing LED toe-kick + gold tray, vase & candle ----
  const isle = spot(api, -10.0, 4.0, 0, r);
  const iw = 1.65, id = 3.20;
  isle.box(iw - 0.20, 0.09, id - 0.20, 0, 0.045, 0, KICK);
  // Glowing LED toe-kick on all 4 sides of the island.
  isle.box(iw - 0.16, 0.03, 0.03, 0, 0.035, id / 2 - 0.09, LED, { glow: 1 });
  isle.box(iw - 0.16, 0.03, 0.03, 0, 0.035, -(id / 2 - 0.09), LED, { glow: 1 });
  isle.box(0.03, 0.03, id - 0.16, iw / 2 - 0.09, 0.035, 0, LED, { glow: 1 });
  isle.box(0.03, 0.03, id - 0.16, -(iw / 2 - 0.09), 0.035, 0, LED, { glow: 1 });
  // Sleek handleless glossy cream island body + quartz top.
  isle.box(iw, 0.79, id, 0, 0.485, 0, null, { material: glossCream });
  isle.fbox(iw + 0.08, 0.05, id + 0.08, 0, 0.905, 0, "marble", QUARTZ_A, QUARTZ_B);
  // Round brushed-gold tray, matte cream vase with lush greenery, and glowing amber candle.
  const ty = 0.93;
  isle.cyl(0.56, 0.54, 0.022, 0, ty + 0.011, 0.08, GOLD, { tess: 18 });
  isle.cyl(0.18, 0.22, 0.24, 0.08, ty + 0.14, 0.02, "#f2ece2", { tess: 12 });
  for (const [ox, oy, oz, sz, col] of [
    [0.08, 0.34, 0.02, 0.17, "#3f6e3f"], [-0.04, 0.30, 0.10, 0.12, "#548650"],
    [0.19, 0.32, -0.05, 0.13, "#497946"], [0.06, 0.44, -0.04, 0.10, "#60925a"],
  ]) {
    isle.ball(sz * 2, ox, ty + oy, oz, col, { seg: 6 });
  }
  isle.cyl(0.095, 0.09, 0.12, -0.14, ty + 0.08, 0.18, "#c88438", { alpha: 0.72, tess: 10 });
  isle.ball(0.055, -0.14, ty + 0.11, 0.18, "#ffe396", { glow: 1, seg: 6 });
  isle.solid(iw + 0.06, 0.93, id + 0.06, 0, 0.465, 0);

  // ---- 7. 3-pendant brass chandelier over the island ----
  const chanX = -10.0, chanZ = 4.0;
  K.cyl(0.42, 0.42, 0.04, chanX, ceilY - 0.03, chanZ, GOLD, { glow: 0.25, tess: 16 });
  for (const [ox, oz, tipY] of [[-0.12, 0.06, 2.02], [0.0, -0.08, 2.22], [0.12, 0.06, 2.12]]) {
    const px = chanX + ox, pz = chanZ + oz;
    const rodTop = ceilY - 0.04;
    const tubeBot = tipY + 0.08;
    const tubeH = 0.34;
    const tubeTop = tubeBot + tubeH;
    const rodH = rodTop - tubeTop;
    K.cyl(0.012, 0.012, rodH, px, tubeTop + rodH / 2, pz, GOLD_DARK, { glow: 0.18, tess: 6 });
    K.cyl(0.058, 0.058, tubeH, px, tubeBot + tubeH / 2, pz, GOLD, { glow: 0.28, tess: 10 });
    K.cyl(0.054, 0.054, 0.09, px, tipY + 0.045, pz, "#fff0cc", { glow: 1, tess: 10 });
  }

  return true;
}

/** Walk-in pantry off the kitchen's west wall: black-framed fluted glass doors + L-shaped glowing oak interior. */
function pantry(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const { fluted, glowWash } = kitchenMats(K.parent.getScene());

  // Room x: -18.8..-16.0, z: 1.6..4.4. Frame centered at doorway wall (-16, 3.0) facing -x into the pantry.
  // Local axes: lx in [-1.32, +1.32] (left = -z, right = +z), lz in [0.08, 2.72] (into pantry = -x).
  const p = spot(api, -16.0, 3.0, -Math.PI / 2, r);
  const BLK = "#171615";
  const OAK_DARK = "#6b482c";
  const LED = "#ffd996";
  const DOWNLIGHT = "#fff4d8";
  const QUARTZ_A = "#f4f0e8";
  const QUARTZ_B = "#d8d0c4";

  // ---- 1. Tall slim black-framed French double glass doors (door at z = 3.15 -> lx = +0.15, w = 1.68, h = 3.05) ----
  const dc = 0.15;
  const dw = 1.68, dh = 3.05, fw = 0.045;
  p.box(fw, dh, 0.20, dc - dw / 2 + fw / 2, dh / 2, 0, BLK); // left jamb
  p.box(fw, dh, 0.20, dc + dw / 2 - fw / 2, dh / 2, 0, BLK); // right jamb
  p.box(dw, fw, 0.20, dc, dh - fw / 2, 0, BLK); // header
  p.box(dw, 0.008, 0.18, dc, 0.004, 0, "#242220"); // slim threshold

  const leafW = 0.785, leafH = dh - fw;
  const scene = K.parent.getScene();
  const makeLeaf = (lx, lz, dir, openDelta) => {
    const [wx, wz] = p.world(lx, lz);
    const node = new TransformNode("terrace-pantry-leaf", scene);
    node.parent = api.animNode;
    node.position.set(wx, r.y, wz);
    node.rotation.y = -Math.PI / 2;
    const lf = createKit(scene, node, api.mats);
    const cx = dir * (leafW / 2);
    const st = 0.032, fd = 0.045;
    lf.box(st, leafH, fd, dir * (st / 2), leafH / 2, 0, BLK);
    lf.box(st, leafH, fd, dir * (leafW - st / 2), leafH / 2, 0, BLK);
    lf.box(leafW, 0.038, fd, cx, 0.019, 0, BLK);
    lf.box(leafW, 0.035, fd, cx, leafH - 0.0175, 0, BLK);
    for (const my of [0.75, 1.50, 2.25]) lf.box(leafW - st * 2, 0.022, fd, cx, my, 0, BLK);
    lf.box(leafW - st * 2, leafH - 0.075, 0.012, cx, leafH / 2, 0, null, { material: fluted });
    lf.box(0.068, 0.36, 0.075, dir * (leafW - 0.045), 1.04, 0, BLK);
    return { node, baseRy: -Math.PI / 2, openDelta };
  };
  const swing = (84 * Math.PI) / 180;
  const leftLeaf = makeLeaf(dc - dw / 2 + fw, 0.01, 1, -swing);
  const rightLeaf = makeLeaf(dc + dw / 2 - fw, 0.01, -1, swing);
  api.addDoor({
    axis: "z",
    line: -16.0,
    c: 3.0 + dc,
    w: dw,
    y: r.y,
    h: dh,
    fixedSwing: true,
    leaves: [leftLeaf, rightLeaf],
  });

  // ---- 2. Warm honey-oak ceiling, recessed downlights & wood-grain wall paneling ----
  p.box(2.64, 0.05, 2.64, 0, 3.04, 1.40, "#c89d72", { glow: 0.44 });
  p.cyl(0.11, 0.11, 0.015, 0.42, 3.01, 0.72, DOWNLIGHT, { glow: 1, tess: 8 });
  p.cyl(0.11, 0.11, 0.015, 0.10, 3.01, 1.72, DOWNLIGHT, { glow: 1, tess: 8 });
  // Back wall & left wall warm honey-oak wood-grain paneling (softly lit so it reads warm & bright).
  p.box(2.64, 2.16, 0.03, 0, 1.98, 2.705, "#c99c6e", { glow: 0.32 });
  p.box(0.03, 3.04, 2.64, -1.305, 1.52, 1.40, "#c99c6e", { glow: 0.32 });
  p.box(0.04, 3.04, 0.44, 1.30, 1.52, 2.50, "#c49668", { glow: 0.28 }); // right end trim
  // Soft cream interior finish on right wall.
  p.box(0.02, 3.04, 2.20, 1.31, 1.52, 1.18, "#ece3d6", { glow: 0.38 });
  // Top-edge glowing warm LED strip under the oak ceiling.
  p.box(2.60, 0.018, 0.024, 0, 3.00, 2.67, LED, { glow: 1 });
  p.box(0.024, 0.018, 2.58, -1.27, 3.00, 1.40, LED, { glow: 1 });
  if (!low) {
    p.box(2.60, 0.50, 0.004, 0, 2.75, 2.680, null, { material: glowWash });
    p.box(0.004, 0.50, 2.58, -1.280, 2.75, 1.40, null, { material: glowWash });
  }

  // ---- 3. L-shaped 3 tiers of thick wrap-around floating warm oak upper shelves ----
  for (const [sy, gap] of [[1.46, 0.54], [1.98, 0.48], [2.48, 0.46]]) {
    // Back run & left run.
    p.box(2.64, 0.055, 0.36, 0, sy - 0.0275, 2.54, "#be8f60", { glow: 0.26 });
    p.box(0.36, 0.055, 2.24, -1.14, sy - 0.0275, 1.24, "#be8f60", { glow: 0.26 });
    // Bright warm golden LED strip tucked along the back underside of every shelf.
    p.box(2.60, 0.016, 0.024, 0, sy - 0.062, 2.67, LED, { glow: 1 });
    p.box(0.024, 0.016, 2.52, -1.27, sy - 0.062, 1.40, LED, { glow: 1 });
    if (!low) {
      p.box(2.60, gap, 0.004, 0, sy - 0.055 - gap / 2, 2.680, null, { material: glowWash });
      p.box(0.004, gap, 2.52, -1.280, sy - 0.055 - gap / 2, 1.40, null, { material: glowWash });
    }
  }

  // ---- 4. Neatly lined clear glass storage jars with lids & matte white canisters ----
  const jar = (jx, jy, jz, rad, h, fill, frac = 0.78, lid = "#d4cbb8") => {
    p.cyl(rad * 1.68, rad * 1.68, h * frac, jx, jy + (h * frac) / 2, jz, fill, { glow: 0.22, tess: 9 });
    p.cyl(rad * 2, rad * 2, h - 0.01, jx, jy + (h - 0.01) / 2, jz, "#e9f1f2", { alpha: 0.34, tess: 10 });
    p.cyl(rad * 1.94, rad * 1.94, 0.024, jx, jy + h + 0.008, jz, lid, { glow: 0.22, tess: 10 });
  };
  const canister = (cx, cy, cz, rad, h) => {
    p.cyl(rad * 2, rad * 2, h - 0.006, cx, cy + (h - 0.006) / 2, cz, "#f2efe9", { glow: 0.28, tess: 10 });
    p.cyl(rad * 1.96, rad * 1.96, 0.02, cx, cy + h + 0.008, cz, "#e6e0d6", { glow: 0.24, tess: 10 });
  };

  // Shelf 1 (y = 1.46): left = tall dry-goods jars + chunky jars; back = 2 white canisters + 5 tall golden pasta jars.
  for (const [jz, rad, h, col, fr] of [
    [0.32, 0.095, 0.30, "#f3efe8", 0.72], [0.58, 0.095, 0.30, "#9a958d", 0.85],
    [0.84, 0.090, 0.28, "#f1ede5", 0.68], [1.08, 0.085, 0.26, "#6c7d5c", 0.74],
    [1.36, 0.100, 0.20, "#bfa06d", 0.78], [1.62, 0.095, 0.19, "#8a6846", 0.70],
    [1.88, 0.090, 0.18, "#6e5038", 0.66],
  ]) jar(-1.12, 1.46, jz, rad, h, col, fr);
  canister(-0.68, 1.46, 2.52, 0.09, 0.20);
  canister(-0.44, 1.46, 2.52, 0.09, 0.20);
  for (const [jx, col] of [[-0.04, "#e0b868"], [0.24, "#d4a650"], [0.52, "#e6c278"], [0.80, "#cfa04a"], [1.08, "#dcb460"]]) {
    jar(jx, 1.46, 2.52, 0.095, 0.32, col, 0.84);
  }

  // Shelf 2 (y = 1.98): left = varied jars + 2 white canisters near corner; back = 6 dry-goods jars.
  for (const [jz, rad, h, col, fr] of [
    [0.32, 0.100, 0.28, "#efe6d5", 0.76], [0.60, 0.095, 0.26, "#a87f5a", 0.70],
    [0.88, 0.090, 0.25, "#c7a978", 0.82], [1.14, 0.090, 0.24, "#8b6442", 0.74],
    [1.40, 0.090, 0.24, "#b5966a", 0.80],
  ]) jar(-1.12, 1.98, jz, rad, h, col, fr);
  canister(-1.12, 1.98, 1.82, 0.085, 0.21);
  canister(-1.12, 1.98, 2.08, 0.085, 0.21);
  for (const [jx, col, fr] of [
    [-0.78, "#7d6248", 0.72], [-0.42, "#f0e8d8", 0.80], [-0.06, "#c9a972", 0.75],
    [0.32, "#687858", 0.70], [0.68, "#f3efe7", 0.78], [1.04, "#a69780", 0.84],
  ]) jar(jx, 1.98, 2.52, 0.095, 0.26, col, fr);

  // Shelf 3 (y = 2.48): top row of neatly lined jars on both runs.
  for (const [jz, col, fr] of [
    [0.40, "#c8ad7c", 0.78], [0.74, "#f2ede4", 0.72], [1.08, "#b5a080", 0.80],
    [1.42, "#876546", 0.70], [1.76, "#e8dcc6", 0.82],
  ]) jar(-1.12, 2.48, jz, 0.090, 0.24, col, fr);
  for (const [jx, col, fr] of [
    [-0.74, "#74593f", 0.74], [-0.42, "#f1ece2", 0.78], [-0.10, "#6e7e5c", 0.70],
    [0.22, "#c69658", 0.76], [0.54, "#f0e6d2", 0.84], [0.84, "#a38d72", 0.78], [1.12, "#cbb082", 0.86],
  ]) jar(jx, 2.48, 2.52, 0.085, 0.25, col, fr);

  // ---- 5. L-shaped cream/white speckled countertop (y = 0.87..0.90) ----
  p.fbox(2.64, 0.036, 0.58, 0, 0.882, 2.43, "marble", QUARTZ_A, QUARTZ_B);
  p.fbox(0.58, 0.036, 2.00, -1.03, 0.882, 1.14, "marble", QUARTZ_A, QUARTZ_B);

  // ---- 6. Left counter appliances (front to back, y = 0.90) ----
  // Sleek black air fryer (lz = 0.42).
  p.box(0.30, 0.30, 0.30, -1.04, 1.05, 0.42, "#1e1f22");
  p.box(0.28, 0.03, 0.28, -1.04, 1.21, 0.42, "#141517");
  p.box(0.03, 0.14, 0.10, -0.88, 1.02, 0.42, "#111214");
  p.box(0.008, 0.02, 0.04, -0.886, 1.14, 0.42, "#ffd996", { glow: 0.9 });
  // White-base glass blender (lz = 0.92).
  p.cyl(0.18, 0.22, 0.15, -1.04, 0.975, 0.92, "#efece6", { tess: 12 });
  p.cyl(0.20, 0.16, 0.25, -1.04, 1.175, 0.92, "#e8f1f3", { alpha: 0.45, tess: 12 });
  p.cyl(0.16, 0.16, 0.025, -1.04, 1.06, 0.92, "#35383d", { tess: 10 });
  p.cyl(0.21, 0.21, 0.03, -1.04, 1.315, 0.92, "#efece6", { tess: 12 });
  p.box(0.04, 0.16, 0.03, -0.92, 1.18, 0.92, "#efece6"); // handle
  // Round white rice cooker with dark lid & front panel (lz = 1.42).
  p.cyl(0.30, 0.28, 0.19, -1.04, 0.995, 1.42, "#f4f2ec", { tess: 14 });
  p.cyl(0.26, 0.30, 0.04, -1.04, 1.11, 1.42, "#2f3237", { tess: 14 });
  p.box(0.015, 0.07, 0.11, -0.89, 0.99, 1.42, "#232529");
  // Compact white-and-black espresso/coffee machine (lz = 1.88).
  p.box(0.28, 0.26, 0.16, -1.06, 1.03, 1.88, "#f2efe9");
  p.box(0.10, 0.24, 0.14, -0.90, 1.02, 1.88, "#1c1d20");
  p.box(0.10, 0.02, 0.14, -0.90, 0.91, 1.88, "#9ea2a6");

  // ---- 7. Back counter styling (left to right, y = 0.90) ----
  // Leaning wooden cutting boards in the corner.
  p.box(0.26, 0.34, 0.022, -0.92, 1.07, 2.61, "#9e6e44", { rx: -0.14 });
  p.box(0.22, 0.28, 0.022, -0.74, 1.04, 2.62, "#b38255", { rx: -0.16 });
  // Wooden board piled with yellow/orange/red fruit.
  p.box(0.54, 0.026, 0.30, -0.20, 0.913, 2.42, "#6d4728");
  for (const [fx, fy, fz, col] of [
    [-0.32, 0.97, 2.39, "#f2c94c"], [-0.21, 0.97, 2.45, "#eb8b34"], [-0.10, 0.97, 2.38, "#d9534f"],
    [-0.25, 0.97, 2.34, "#e8b647"], [-0.13, 0.97, 2.48, "#c44d3c"], [-0.20, 1.03, 2.41, "#f2a63b"],
    [-0.03, 0.97, 2.43, "#f0c84b"],
  ]) p.ball(0.095, fx, fy, fz, col, { seg: 6 });
  // Brushed-metal utensil crock with wooden & black spoons/spatulas.
  p.cyl(0.16, 0.15, 0.19, 0.56, 0.995, 2.46, "#8b8d90", { tess: 12 });
  p.cyl(0.02, 0.02, 0.28, 0.52, 1.12, 2.45, "#b88250", { rz: 0.18, tess: 6 });
  p.cyl(0.02, 0.02, 0.30, 0.59, 1.13, 2.48, "#1d1e20", { rz: -0.16, tess: 6 });
  p.box(0.065, 0.08, 0.015, 0.61, 1.28, 2.48, "#1d1e20", { rz: -0.16 });
  p.cyl(0.02, 0.02, 0.26, 0.56, 1.11, 2.43, "#a87444", { rz: 0.05, tess: 6 });
  // Dark glass bottle, matte cream ceramic bottle, and a loose orange.
  p.cyl(0.09, 0.10, 0.22, 0.86, 1.01, 2.46, "#23211e", { tess: 10 });
  p.cyl(0.032, 0.04, 0.07, 0.86, 1.155, 2.46, "#23211e", { tess: 8 });
  p.cyl(0.09, 0.10, 0.21, 1.05, 1.005, 2.48, "#e6dfd3", { tess: 10 });
  p.cyl(0.032, 0.04, 0.07, 1.05, 1.145, 2.48, "#d4cbbd", { tess: 8 });
  p.ball(0.09, 0.74, 0.945, 2.38, "#e67e22", { seg: 6 });

  // ---- 8. Below left counter: open oak shelves, wire produce basket, stacked bowls & mugs ----
  for (const sy of [0.52, 0.16]) {
    p.box(0.50, 0.036, 2.00, -1.04, sy - 0.018, 1.14, "#c29466", { glow: 0.24 });
    p.box(0.018, 0.014, 1.94, -1.27, sy - 0.044, 1.14, LED, { glow: 0.7 });
  }
  p.box(0.52, 0.86, 0.035, -1.04, 0.43, 0.155, "#c29466", { glow: 0.24 }); // front end panel
  // Dark wire/mesh produce basket with red & yellow fruit/veggies (lz = 0.62, y = 0.52).
  p.box(0.40, 0.15, 0.66, -1.00, 0.595, 0.62, "#2c2d30", { alpha: 0.42 });
  for (const [bx, bz, bw, bd] of [
    [-1.00, 0.29, 0.42, 0.02], [-1.00, 0.95, 0.42, 0.02],
    [-1.20, 0.62, 0.02, 0.66], [-0.80, 0.62, 0.02, 0.66],
  ]) p.box(bw, 0.02, bd, bx, 0.67, bz, "#222326");
  for (const [vx, vz, col] of [
    [-1.02, 0.42, "#c93b3b"], [-0.92, 0.50, "#e6b83c"], [-1.08, 0.58, "#d9534f"],
    [-0.95, 0.66, "#f0c84b"], [-1.04, 0.76, "#b83232"], [-0.92, 0.82, "#e89f38"],
  ]) p.ball(0.10, vx, 0.57, vz, col, { seg: 6 });
  // Stacked white ceramic bowls with thin dark rim stripes.
  const bowlStack = (bx, by, bz, n) => {
    for (let i = 0; i < n; i += 1) {
      const yy = by + i * 0.042;
      p.cyl(0.22, 0.14, 0.055, bx, yy + 0.028, bz, "#f2efe9", { tess: 12 });
      p.ring(0.215, 0.012, bx, yy + 0.054, bz, "#2c2c2c", { tess: 12 });
    }
  };
  bowlStack(-1.00, 0.52, 1.38, 3);
  bowlStack(-1.00, 0.52, 1.72, 2);
  bowlStack(-1.00, 0.16, 1.78, 3);
  // White mugs / tumblers on lower shelf.
  for (const [mx, mz] of [[-1.06, 1.12], [-0.90, 1.18], [-1.04, 1.38], [-0.90, 1.44]]) {
    p.cyl(0.095, 0.09, 0.125, mx, 0.16 + 0.0625, mz, "#f2efe9", { tess: 10 });
  }

  // ---- 9. Below back counter: sleek warm oak 3-drawer flat-front cabinet ----
  p.box(2.04, 0.06, 0.46, 0.29, 0.03, 2.47, OAK_DARK); // recessed toe-kick
  p.box(2.04, 0.80, 0.54, 0.29, 0.46, 2.44, "#c6996b", { glow: 0.24 });
  for (const dy of [0.32, 0.58]) p.box(2.04, 0.01, 0.008, 0.29, dy, 2.166, OAK_DARK); // drawer seams
  for (const py of [0.29, 0.55, 0.82]) p.box(0.32, 0.022, 0.018, 0.29, py, 2.164, OAK_DARK); // recessed top-edge pulls
  // Subtle corner divider seam.
  p.box(0.01, 0.80, 0.008, -0.73, 0.46, 2.166, OAK_DARK);

  // ---- 10. Solid colliders on the L-shaped counters & shelving base ----
  p.solid(2.64, 0.90, 0.58, 0, 0.45, 2.43);
  p.solid(0.58, 0.90, 2.00, -1.03, 0.45, 1.14);
  return true;
}

function garage(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  K.box(r.x1 - r.x0 - 0.2, 0.08, r.z1 - r.z0 - 0.2, (r.x0 + r.x1) / 2, y + r.h - 0.05, (r.z0 + r.z1) / 2, "#1a1614");
  const step = low ? 0.5 : 0.32;
  const slat = (x, z, alongX) => {
    if (alongX) K.box(0.1, r.h - 0.25, 0.06, x, y + (r.h - 0.25) / 2, z, WOOD);
    else K.box(0.06, r.h - 0.25, 0.1, x, y + (r.h - 0.25) / 2, z, WOOD);
  };
  for (let z = r.z0 + 0.25; z < r.z1 - 0.2; z += step) {
    if (z > -2.35 && z < -0.85) continue;
    slat(r.x0 + 0.12, z, false);
  }
  for (let x = r.x0 + 0.4; x < r.x1 - 0.2; x += step) {
    slat(x, r.z0 + 0.1, true);
    // The door in from the hallway is in the middle of this wall.
    if (x < 19.2 || x > 20.8) slat(x, r.z1 - 0.1, true);
  }
  for (let z = r.z0 + 0.3; z < r.z1 - 0.2; z += step) slat(r.x1 - 0.12, z, false);
  const cols = [17.3, 20, 22.7];
  for (const x of cols) {
    for (let i = -2; i <= 2; i += 1) K.box(0.08, 2.15, 0.1, x + i * 0.1, y + 1.08, 0.5, WOOD_DARK);
    K.box(0.62, 0.55, 0.62, x, y + 2.45, 0.5, "#f7f4ef", { glow: 0.85 });
    api.box(x, y + 1.1, 0.5, 0.55, 2.2, 0.5);
  }
  for (const x of [18.6, 21.4]) {
    K.box(2.2, 0.025, 4.6, x, y + 0.03, 2.4, "#5e5a56");
    K.box(2.05, 0.02, 0.035, x, y + 0.05, 0.2, "#f4f1ea", { glow: 1 });
    K.box(2.05, 0.02, 0.035, x, y + 0.05, 4.6, "#f4f1ea", { glow: 1 });
    K.box(0.035, 0.02, 4.4, x - 1.02, y + 0.05, 2.4, "#f4f1ea", { glow: 1 });
    K.box(0.035, 0.02, 4.4, x + 1.02, y + 0.05, 2.4, "#f4f1ea", { glow: 1 });
  }
  // On the painted stalls, noses toward the outside wall, clear of the hallway door and the posts.
  const parked = [
    { id: "pinkcart", x: 18.6, z: 3.05 },
    { id: "familycart", x: 21.4, z: 3.18 },
  ];
  const dx = api.dx ?? 0;
  const dz = api.dz ?? 0;
  for (const spot of parked) {
    const halfL = spot.id === "familycart" ? 1.48 : 1.22;
    r.occ.push([spot.x - 0.7, spot.z - halfL, spot.x + 0.7, spot.z + halfL]);
    api.box(spot.x, y + 0.55, spot.z, 1.25, 1.05, halfL * 2);
    if (api.garageCarts && api.base) {
      api.garageCarts.push({
        id: spot.id,
        x: api.base.x + spot.x + dx,
        y: api.base.y + y + 0.85,
        z: api.base.z + spot.z + dz,
      });
    }
  }
  for (const model of placeCartModels(api.ctx.scene, api.ctx.a.parent, parked.map((spot) => ({
    id: spot.id, x: spot.x + dx, y: y + 0.02, z: spot.z + dz, heading: Math.PI,
  })))) api.cartMeshes?.push(...model.parts);
  return true;
}

function bedroom(r, api) {
  if (r.terrace === "a") return bedA(r, api);
  if (r.terrace === "b") return bedB(r, api);
  if (r.terrace === "c") return bedC(r, api);
  if (r.terrace === "d") return bedD(r, api);
  return false;
}

function bedA(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  const bed = spot(api, 10.2, -7.4, Math.PI, r);
  walnutHeadboard(bed, 1.9);
  F.bed(bed, { w: 1.9, duvet: CREAM });
  floatingShelves(spot(api, 10.2, -9.55, Math.PI, r), 2.6);
  linearBar(spot(api, 10.2, -7.2, 0, r), 1.6, r.h - 0.55);
  F.dresser(spot(api, 13.6, -2.4, Math.PI / 2, r), { w: 1.3 });
  F.rug(spot(api, 8.4, -3.0, 0, r), { w: 2.6, d: 2.0, hex: CREAM });
  const pouf = spot(api, 8.2, -2.6, 0, r);
  pouf.cyl(0.62, 0.62, 0.36, 0, 0.2, 0, CREAM, { tess: 16 });
  pouf.solid(0.64, 0.38, 0.64, 0, 0.19, 0);
  minimalPlanter(spot(api, 13.4, -8.6, 0, r), 0.38, 0.34, LUX.charcoal);
  F.wallArt(spot(api, 6.4, -6.4, -Math.PI / 2, r), { w: 1.1, h: 0.75, y: 1.65, motif: "abstract" });
  return true;
}

function bedB(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  const bed = spot(api, 8.6, 8.6, 0, r);
  walnutHeadboard(bed, 1.7);
  F.bed(bed, { w: 1.7, duvet: CREAM });
  F.sofa(spot(api, 8.2, 6.3, Math.PI, r), { w: 2.2, fabric: CREAM, pillows: [BLUSH, CREAM] });
  F.rug(spot(api, 8, 6.6, 0, r), { w: 3.4, d: 2.6, hex: "#f6f1e6" });
  const otto = spot(api, 6.6, 4.3, 0, r);
  otto.cyl(0.72, 0.72, 0.34, 0, 0.18, 0, CREAM, { tess: 18 });
  otto.solid(0.74, 0.36, 0.74, 0, 0.18, 0);
  const vanity = spot(api, 5.45, 6.4, -Math.PI / 2, r);
  vanity.box(1.15, 0.08, 0.42, 0, 0.74, 0, LUX.walnut);
  vanity.box(1.05, 0.62, 0.36, 0, 0.38, 0, LUX.cream);
  vanity.box(0.7, 0.9, 0.02, 0, 1.55, 0.08, "#e4edf2", { glow: 0.22 });
  vanity.box(0.78, 0.02, 0.03, 0, 2.02, 0.06, LUX.led, { glow: 0.8 });
  vanity.solid(1.15, 0.78, 0.44, 0, 0.39, 0);
  const stool = spot(api, 5.9, 6.4, 0, r);
  stool.cyl(0.3, 0.3, 0.08, 0, 0.42, 0, CREAM, { tess: 12 });
  stool.cyl(0.04, 0.04, 0.38, 0, 0.2, 0, LUX.charcoal, { tess: 8 });
  stool.spot("sit", 0, 0.01, 0, { dry: -Math.PI / 2, exit: [0.65, 0], reach: 1.3 });
  F.dresser(spot(api, 5.5, 8.2, -Math.PI / 2, r), { w: 0.9, mirror: false });
  linearBar(spot(api, 8.0, 6.4, 0, r), 1.5, r.h - 0.55);
  F.wallArt(spot(api, 10.7, 6.4, Math.PI / 2, r), { w: 1.1, h: 0.75, y: 1.65, motif: "abstract" });
  return true;
}

function bedC(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  const bed = spot(api, 8.2, -8.4, Math.PI, r);
  walnutHeadboard(bed, 1.45);
  F.bed(bed, { w: 1.45, duvet: CREAM });
  const desk = spot(api, 13.4, -9.45, Math.PI, r);
  desk.box(2.2, 0.05, 0.55, 0, 0.76, 0, LUX.walnut);
  desk.box(2.1, 0.68, 0.48, 0, 0.38, 0.02, LUX.cream);
  desk.box(0.7, 0.4, 0.04, 0.55, 1.12, -0.18, "#1c2430");
  desk.box(0.62, 0.32, 0.02, 0.55, 1.12, -0.21, "#243044", { glow: 0.35 });
  desk.box(0.42, 0.42, 0.38, 0, 0.46, -0.68, LUX.cream);
  desk.solid(2.2, 0.78, 0.55, 0, 0.39, 0);
  linearBar(spot(api, 10.4, -8.2, 0, r), 2.0, r.h - 0.55);
  F.wallArt(spot(api, 6.2, -8.0, -Math.PI / 2, r), { w: 1.0, h: 0.7, y: 1.6, motif: "abstract" });
  minimalPlanter(spot(api, 12.2, -8.6, 0, r), 0.32, 0.3, LUX.charcoal);
  return true;
}

function bedD(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  // Balcony door is at z = 10, x ≈ -1.5. Furniture stays clear of that opening.
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  const bed = spot(api, -3.5, 6.4, -Math.PI / 2, r);
  walnutHeadboard(bed, 1.7);
  F.bed(bed, { w: 1.7, duvet: CREAM });
  const bench = spot(api, -2.1, 6.4, -Math.PI / 2, r);
  bench.box(1.35, 0.08, 0.4, 0, 0.4, 0, LUX.cream);
  bench.box(1.28, 0.32, 0.08, 0, 0.2, 0, LUX.charcoal);
  bench.solid(1.35, 0.46, 0.42, 0, 0.23, 0);
  bench.spot("sit", 0, 0.06, 0, { exit: [0, -0.75], reach: 1.4 });
  F.wallArt(spot(api, -4.7, 6.4, -Math.PI / 2, r), { w: 1.3, h: 0.8, y: 1.7, motif: "abstract" });
  linearBar(spot(api, -3.5, 6.4, 0, r), 1.8, r.h - 0.55);
  F.lounger(spot(api, 0.6, 6.2, Math.PI / 2, r));
  minimalPlanter(spot(api, 0.4, 8.2, 0, r), 0.34, 0.32, LUX.charcoal);
  F.rug(spot(api, -2.6, 6.4, 0, r), { w: 3.2, d: 2.4, hex: "#f4efe4" });
  return true;
}

function laundry(r, api) {
  const { ctx, K, low } = api;
  ctx.ceil = r.h;
  const scene = K.parent.getScene();
  const { glowWash } = kitchenMats(scene);
  const OAK = "#c6a06e";
  const SEAM = "#8a6a42";
  const LED = "#ffe4b2";
  const WHITE = "#f4f4f2";
  const DARK = "#1a1c1f";
  const TOWEL = "#f3ead8";
  const CEIL = "#f3ebe0";
  const FAUCET = "#2a2c30";
  // Shifted laundry frame. Door is on the west wall (x = r.x0), centered in z.
  const ix0 = r.x0 + 0.08;
  const ix1 = r.x1 - 0.08;
  const iz0 = r.z0 + 0.08;
  const iz1 = r.z1 - 0.08;
  const cx = (ix0 + ix1) / 2;
  const cz = (iz0 + iz1) / 2;
  const tallD = 0.58;
  const runD = 0.62;
  const backX = ix1 - runD;
  const leftZ = iz1 - tallD;
  const rightD = 0.60;
  const rightZ = iz0 + rightD;

  // Warm cream ceiling and one recessed downlight, covering the default grid.
  const room = spot(api, cx, cz, 0, r);
  room.box(ix1 - ix0 + 0.1, 0.03, iz1 - iz0 + 0.1, 0, r.h - 0.035, 0, CEIL, { glow: 0.26 });
  room.cyl(0.12, 0.12, 0.014, 0.05, r.h - 0.048, -0.1, "#fff6e4", { glow: 1, tess: 12 });

  const wood = (p, w, h, d, lx, hy, lz) => p.fbox(w, h, d, lx, hy, lz, "walnut", OAK, "#000");
  const seams = (p, w, h, y, lz, count, mid = 0) => {
    const step = w / count;
    for (let i = 1; i < count; i += 1) p.box(0.008, h - 0.02, 0.006, mid - w / 2 + i * step, y, lz, SEAM);
  };

  // ---- Tall left wardrobe on the south wall (left when walking in from the door) ----
  const left = spot(api, (ix0 + 0.28 + backX) / 2, iz1, Math.PI, r);
  const tallW = backX - (ix0 + 0.28);
  wood(left, tallW, r.h - 0.08, tallD, 0, (r.h - 0.08) / 2, tallD / 2);
  seams(left, tallW, r.h - 0.12, (r.h - 0.08) / 2, tallD + 0.004, 3);
  left.box(0.018, 0.72, 0.028, tallW / 2 - 0.12, 1.18, tallD + 0.012, DARK);
  left.solid(tallW, r.h - 0.08, tallD, 0, (r.h - 0.08) / 2, tallD / 2);

  // ---- Back wall: two white front-loaders under a continuous wood counter ----
  const back = spot(api, ix1, cz, -Math.PI / 2, r);
  const backZ0 = rightZ;
  const backZ1 = leftZ;
  const backLen = backZ1 - backZ0;
  const backMid = (backZ0 + backZ1) / 2 - cz;
  const washX = 1.74;
  const dryX = 1.10;
  wood(back, backLen, 0.08, runD - 0.04, backMid, 0.04, runD / 2);
  // Lower wood cabinets north of the machines, plus a filler south of them against the wardrobe.
  const cabN0 = backZ0 - cz;
  const cabN1 = dryX - 0.32;
  const cabN = cabN1 - cabN0;
  const cabNMid = (cabN0 + cabN1) / 2;
  if (cabN > 0.2) {
    wood(back, cabN, 0.78, runD, cabNMid, 0.47, runD / 2);
    seams(back, cabN, 0.74, 0.47, runD + 0.004, Math.max(2, Math.round(cabN / 0.48)), cabNMid);
  }
  const cabS0 = washX + 0.32;
  const cabS1 = backZ1 - cz;
  const cabS = cabS1 - cabS0;
  if (cabS > 0.08) wood(back, cabS, 0.78, runD, (cabS0 + cabS1) / 2, 0.47, runD / 2);
  const machine = (lx) => {
    back.box(0.60, 0.84, 0.58, lx, 0.46, 0.31, WHITE);
    back.box(0.60, 0.09, 0.02, lx, 0.835, 0.605, "#ececea");
    back.box(0.18, 0.035, 0.012, lx + 0.16, 0.835, 0.618, DARK);
    back.cyl(0.028, 0.028, 0.012, lx - 0.18, 0.835, 0.618, "#c8ccd0", { rx: Math.PI / 2, tess: 10 });
    back.cyl(0.46, 0.46, 0.035, lx, 0.42, 0.608, DARK, { rx: Math.PI / 2, tess: 20 });
    back.cyl(0.34, 0.34, 0.016, lx, 0.42, 0.624, "#3d4650", { rx: Math.PI / 2, tess: 16 });
    back.cyl(0.10, 0.10, 0.012, lx + 0.18, 0.42, 0.632, "#d8dde2", { rx: Math.PI / 2, tess: 12 });
  };
  machine(washX);
  machine(dryX);
  wood(back, backLen + 0.04, 0.04, runD + 0.04, backMid, 0.90, runD / 2 + 0.01);
  back.box(backLen, 0.12, 0.02, backMid, 0.98, 0.02, "#efe6d8", { glow: 0.16 });
  wood(back, backLen, 1.58, 0.38, backMid, 2.39, 0.19);
  seams(back, backLen, 1.54, 2.39, 0.384, Math.max(3, Math.round(backLen / 0.7)), backMid);
  back.box(backLen - 0.06, 0.03, 0.04, backMid, 1.545, 0.34, LED, { glow: 1 });
  back.box(backLen - 0.08, 0.36, 0.012, backMid, 1.34, 0.03, "#ffd7a0", { glow: 0.42 });
  if (!low) back.box(backLen - 0.04, 0.58, 0.004, backMid, 1.28, 0.028, null, { material: glowWash });
  back.solid(backLen, 0.92, runD, backMid, 0.46, runD / 2);
  back.solid(backLen, 1.58, 0.38, backMid, 2.39, 0.19);

  // Folded towels, greenery, and bottles on the back counter.
  back.box(0.28, 0.05, 0.20, -1.35, 0.945, 0.28, TOWEL);
  back.box(0.26, 0.045, 0.18, -1.35, 0.992, 0.28, "#efe4cc");
  back.box(0.24, 0.04, 0.17, -1.35, 1.034, 0.28, TOWEL);
  back.cyl(0.07, 0.09, 0.16, -0.92, 1.00, 0.26, "#e8e2d6", { tess: 10 });
  for (const [ox, oy, oz, s, col] of [[0, 0.16, 0, 0.10, "#3f6e3f"], [-0.05, 0.13, 0.02, 0.07, "#52824d"], [0.05, 0.14, -0.02, 0.07, "#477844"], [0.01, 0.22, -0.03, 0.06, "#5e8f58"]]) {
    back.ball(s * 2, -0.92 + ox, 1.00 + oy, 0.26 + oz, col, { seg: 6 });
  }
  for (const [bx, bh, col] of [[-0.52, 0.20, "#d8c49a"], [-0.42, 0.16, "#f0ebe3"], [-0.33, 0.18, "#c9b48a"]]) {
    back.cyl(0.028, 0.034, bh, bx, 0.92 + bh / 2, 0.24, col, { tess: 8 });
    back.cyl(0.012, 0.016, 0.03, bx, 0.92 + bh + 0.015, 0.24, "#8a7358", { tess: 6 });
  }

  // ---- Right wall: wrapping wood counter, undermount sink, and tall dark faucet ----
  const right = spot(api, (ix0 + 0.35 + backX) / 2, iz0, 0, r);
  const rightW = backX - (ix0 + 0.35);
  wood(right, rightW, 0.08, rightD - 0.04, 0, 0.04, rightD / 2);
  wood(right, rightW, 0.78, rightD, 0, 0.47, rightD / 2);
  seams(right, rightW, 0.74, 0.47, rightD + 0.004, Math.max(3, Math.round(rightW / 0.5)));
  wood(right, rightW + 0.04, 0.04, rightD + 0.04, 0, 0.90, rightD / 2 + 0.01);
  right.box(rightW, 0.12, 0.02, 0, 0.98, 0.02, "#efe6d8", { glow: 0.16 });
  wood(right, rightW, 1.58, 0.38, 0, 2.39, 0.19);
  seams(right, rightW, 1.54, 2.39, 0.384, Math.max(3, Math.round(rightW / 0.7)));
  right.box(rightW - 0.06, 0.03, 0.04, 0, 1.545, 0.34, LED, { glow: 1 });
  right.box(rightW - 0.08, 0.36, 0.012, 0, 1.34, 0.03, "#ffd7a0", { glow: 0.42 });
  if (!low) right.box(rightW - 0.04, 0.58, 0.004, 0, 1.28, 0.028, null, { material: glowWash });
  // Slim undermount sink toward the back of the right run, with a tall dark faucet.
  const sinkX = rightW / 2 - 0.55;
  right.box(0.46, 0.018, 0.30, sinkX, 0.905, rightD / 2 + 0.02, DARK);
  right.box(0.40, 0.06, 0.24, sinkX, 0.875, rightD / 2 + 0.02, "#2c3136");
  right.cyl(0.022, 0.026, 0.32, sinkX, 1.08, 0.12, FAUCET, { tess: 8 });
  right.cyl(0.018, 0.018, 0.16, sinkX, 1.22, 0.20, FAUCET, { rx: Math.PI / 2, tess: 8 });
  right.cyl(0.016, 0.02, 0.05, sinkX + 0.12, 0.945, 0.14, FAUCET, { tess: 8 });
  right.solid(rightW, 0.92, rightD, 0, 0.46, rightD / 2);
  right.solid(rightW, 1.58, 0.38, 0, 2.39, 0.19);

  r.occ.push(
    [ix0 + 0.28, leftZ, backX, iz1],
    [backX, backZ0, ix1, backZ1],
    [ix0 + 0.35, iz0, backX, rightZ],
  );
  return true;
}

const basementSunsetCache = new WeakMap();

/** Glowing panoramic beach-sunset material for a basement window, keeping the sun round by softly extending the outer edges. */
function basementSunsetMat(scene, key, aspect) {
  let cache = basementSunsetCache.get(scene);
  if (!cache) {
    cache = new Map();
    basementSunsetCache.set(scene, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const w = 1024;
  const h = Math.round(w / aspect);
  const tex = new DynamicTexture(`terrace-basement-sunset-${key}`, { width: w, height: h }, scene, true);
  tex.wrapU = 0;
  tex.wrapV = 0;
  const g = tex.getContext();
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#f5be95");
  sky.addColorStop(0.45, "#f7a97c");
  sky.addColorStop(0.55, "#d97a54");
  sky.addColorStop(0.78, "#9c624e");
  sky.addColorStop(1, "#df9668");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.42, h * 0.35);
  sun.addColorStop(0, "#fff8e8");
  sun.addColorStop(0.25, "rgba(255, 224, 170, 0.85)");
  sun.addColorStop(1, "rgba(255, 190, 140, 0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
  tex.update();

  const img = new Image();
  img.onload = () => {
    if (scene.isDisposed) return;
    const ctx2 = tex.getContext();
    const sy = Math.round(img.height * 0.04);
    const sh = Math.round(img.height * 0.92);
    const natAspect = img.width / sh;
    const cw = Math.min(w, Math.round(h * natAspect));
    const cx = Math.floor((w - cw) / 2);
    // Seamlessly mirror-extend the sun-free outer strips so the whole wall fills without squishing the sun.
    if (cx > 0) {
      const strip = Math.round(img.width * 0.34);
      ctx2.save();
      ctx2.translate(cx + 1, 0);
      ctx2.scale(-1, 1);
      ctx2.drawImage(img, 0, sy, strip, sh, 0, 0, cx + 2, h);
      ctx2.restore();
      const rx = cx + cw;
      const rw = w - rx;
      ctx2.save();
      ctx2.translate(rx - 1, 0);
      ctx2.scale(-1, 1);
      ctx2.drawImage(img, img.width - strip, sy, strip, sh, -(rw + 2), 0, rw + 2, h);
      ctx2.restore();
    }
    ctx2.drawImage(img, 0, sy, img.width, sh, cx, 0, cw, h);
    tex.update();
  };
  img.src = `${import.meta.env.BASE_URL}views/basement-sunset.png`;

  const mat = new StandardMaterial(`terrace-basement-sunset-mat-${key}`, scene);
  mat.emissiveTexture = tex;
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.disableLighting = true;
  mat.backFaceCulling = true;
  mat.fogEnabled = false;
  cache.set(key, mat);
  return mat;
}

function basement(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const scene = K.parent.getScene();
  const pane = "#fff1e4";
  const trim = "#f7f4ef";
  const mullion = "#efeae0";
  const wall = "#f4f1ea";
  const frameGlow = { glow: 0.28 };
  const wallH = r.h - 0.02;
  const wallCy = y + wallH / 2;
  const winH = wallH - 0.16;
  const winCy = wallCy;
  const sideSunset = basementSunsetMat(scene, "side", 8.5 / winH);
  const endSunset = basementSunsetMat(scene, "end", 12.76 / winH);
  // Full-wall panoramic sunset windows flanking both sides of the pool (solid cream on the outer room sides).
  for (const [x, face] of [[-4, 1], [9, -1]]) {
    K.box(0.14, wallH, 8.72, x, wallCy, 6.36, wall);
    K.box(8.5, winH, 0.014, x + face * 0.088, winCy, 6.33, null, { material: sideSunset, ry: -face * Math.PI / 2 });
    K.box(0.008, winH, 8.5, x + face * 0.11, winCy, 6.33, pane, { alpha: 0.08 });
    K.box(0.08, 0.08, 8.66, x + face * 0.105, y + 0.05, 6.33, trim, frameGlow);
    K.box(0.08, 0.08, 8.66, x + face * 0.105, y + wallH - 0.05, 6.33, trim, frameGlow);
    K.box(0.08, wallH, 0.08, x + face * 0.105, wallCy, 2.04, trim, frameGlow);
    for (const mz of [4.91, 7.75]) K.box(0.05, winH, 0.05, x + face * 0.122, winCy, mz, mullion, frameGlow);
    K.box(0.02, 0.02, 8.46, x + face * 0.138, y + 0.105, 6.33, "#ffd4a8", { glow: 0.7 });
  }
  K.box(0.35, 0.06, 8.8, -1.35, y + 0.04, 5.8, "#d8cfc2");
  K.box(0.35, 0.06, 8.8, 7.35, y + 0.04, 5.8, "#d8cfc2");
  K.box(8.6, 0.06, 0.3, 3, y + 0.04, 1.35, "#d8cfc2");
  K.box(8.6, 0.06, 0.3, 3, y + 0.04, 10.35, "#d8cfc2");
  // Full-wall panoramic sunset window across the end of the pool, meeting both side windows cleanly at the corners.
  K.box(13.14, wallH, 0.16, 2.5, wallCy, 10.72, wall);
  K.box(12.76, winH, 0.014, 2.5, winCy, 10.62, null, { material: endSunset });
  K.box(12.76, winH, 0.008, 2.5, winCy, 10.595, pane, { alpha: 0.08 });
  K.box(12.92, 0.08, 0.1, 2.5, y + 0.05, 10.57, trim, frameGlow);
  K.box(12.92, 0.08, 0.1, 2.5, y + wallH - 0.05, 10.57, trim, frameGlow);
  K.box(0.1, wallH, 0.1, -3.89, wallCy, 10.57, trim, frameGlow);
  K.box(0.1, wallH, 0.1, 8.89, wallCy, 10.57, trim, frameGlow);
  for (const mx of [-1.33, 1.22, 3.78, 6.33]) K.box(0.05, winH, 0.06, mx, winCy, 10.55, mullion, frameGlow);
  K.box(12.66, 0.02, 0.02, 2.5, y + 0.105, 10.515, "#ffd4a8", { glow: 0.7 });
  F.plantPot(spot(api, -8.2, 7.4, 0, r), 0, 0, "fiddle");
  if (!low) {
    F.lounger(spot(api, 8.15, 4.2, Math.PI / 2, r));
    F.lounger(spot(api, 8.15, 7.2, Math.PI / 2, r));
    for (const z of [3.2, 5.4, 8.2]) F.plantPot(spot(api, 8.3, z, 0, r), 0, 0, "fiddle");
  }
  F.sofa(spot(api, 13.2, 6.4, -Math.PI / 2, r), { w: 2.8, fabric: CREAM, pillows: [CREAM, "#e7d3c4"] });
  F.sofa(spot(api, 14.9, 8.2, 0, r), { w: 2.2, fabric: CREAM, pillows: [CREAM] });
  F.coffeeTable(spot(api, 14.6, 6.5, 0, r), { w: 1.1, round: true, top: "#2a2c31" });
  const tv = spot(api, 17.7, 6.4, Math.PI / 2, r);
  tv.box(2.2, 0.45, 0.45, 0, 0.25, 0, "#2a2c31");
  tv.box(2.1, 0.03, 0.4, 0, 0.49, 0, WOOD);
  tv.box(1.9, 1.1, 0.06, 0, 1.55, 0.2, "#111216");
  tv.box(1.8, 1.0, 0.02, 0, 1.55, 0.16, "#1d2a3a", { glow: 0.35 });
  tv.solid(2.2, 0.5, 0.45, 0, 0.25, 0);
  K.box(7.5, 0.03, 0.05, 13.5, y + r.h - 0.08, 3.2, "#ffd9a0", { glow: 1 });
  K.box(0.05, 0.03, 6, 10.2, y + r.h - 0.08, 6.5, "#ffd9a0", { glow: 1 });
  K.box(0.05, 0.03, 6, 16.8, y + r.h - 0.08, 6.5, "#ffd9a0", { glow: 1 });
  // Bright and warm all over: a glowing cove round the whole ceiling and wall lights.
  const cove = "#ffe6bf";
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  for (const [w, d, x, z] of [[r.x1 - r.x0 - 0.5, 0.05, cx, r.z0 + 0.2], [r.x1 - r.x0 - 0.5, 0.05, cx, r.z1 - 0.2], [0.05, r.z1 - r.z0 - 0.5, r.x0 + 0.2, cz], [0.05, r.z1 - r.z0 - 0.5, r.x1 - 0.2, cz]]) {
    K.box(w, 0.03, d, x, y + r.h - 0.05, z, cove, { glow: 1 });
  }
  // A softly glowing ceiling, cut round the ramp and the elevator shaft.
  const top = y + r.h - 0.003;
  const glowCeil = (x0, z0, x1, z1) => K.box(x1 - x0, 0.004, z1 - z0, (x0 + x1) / 2, top, (z0 + z1) / 2, "#fff8ee", { glow: 0.28 });
  glowCeil(r.x0 + 0.1, -0.6, r.x1 - 0.1, r.z1 - 0.1);
  glowCeil(r.x0 + 0.1, r.z0 + 0.1, DOWN.x0 - 0.08, -0.6);
  glowCeil(DOWN.x0 - 0.08, r.z0 + 0.1, DOWN.x1 + 0.08, DOWN.z0 - 0.08);
  glowCeil(DOWN.x1 + 0.08, r.z0 + 0.1, TANK.x - 1, -0.6);
  glowCeil(TANK.x - 1, r.z0 + 0.1, TANK.x + 1, TANK.z - 1);
  glowCeil(TANK.x - 1, TANK.z + 1, TANK.x + 1, -0.6);
  glowCeil(TANK.x + 1, r.z0 + 0.1, r.x1 - 0.1, -0.6);
  for (const [x, z] of [[-15.88, 2.5], [-15.88, 6], [-15.88, 9.5], [17.88, -6], [17.88, -2.5], [17.88, 1]]) {
    K.box(0.05, 0.5, 0.16, x, y + 1.9, z, "#fff1d0", { glow: 1 });
    K.box(0.02, 1.2, 0.7, x, y + 2.3, z, "#fff6e6", { glow: 0.3 });
  }
  // A game corner by the bottom of the ramp: a ping-pong table, and a sofa on a rug.
  const pong = spot(api, -9.5, 1.2, 0, r);
  pong.box(1.52, 0.05, 2.74, 0, 0.76, 0, "#2f7a5a");
  pong.box(0.03, 0.006, 2.74, 0, 0.79, 0, "#ffffff");
  for (const z of [-1.355, 1.355]) pong.box(1.52, 0.006, 0.03, 0, 0.79, z, "#ffffff");
  pong.box(1.7, 0.15, 0.02, 0, 0.86, 0, "#f4f1ea", { alpha: 0.7 });
  for (const [x, z] of [[-0.6, -1.1], [0.6, -1.1], [-0.6, 1.1], [0.6, 1.1]]) pong.box(0.06, 0.74, 0.06, x, 0.37, z, "#2a2c31");
  pong.cyl(0.16, 0.16, 0.015, 0.4, 0.795, -0.9, "#e23b4a", { tess: 12 });
  pong.cyl(0.16, 0.16, 0.015, -0.4, 0.795, 0.9, "#3a6bd6", { tess: 12 });
  pong.ball(0.04, 0.1, 0.81, 0.3, "#ffffff", { seg: 6 });
  pong.solid(1.55, 0.8, 2.8, 0, 0.4, 0);
  F.rug(spot(api, -10, 9.6, 0, r), { w: 3.6, d: 2.6, hex: "#f3eee4" });
  F.sofa(spot(api, -10, 11.1, 0, r), { w: 3, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  F.coffeeTable(spot(api, -10, 9.5, 0, r), { w: 1.0, round: true, top: CREAM });
  F.plantPot(spot(api, -12.3, 11.3, 0, r), 0, 0, "fiddle");
  return true;
}

function diningRoom(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  luxCove(K, r, y, r.h - 0.08);
  luxDownlights(K, r, y, low);
  for (const x of [-14.4, -7.2]) {
    const z = -4.22;
    K.box(1.5, 1.05, 0.03, x, y + 1.7, z, "#efe8dc");
    K.box(1.56, 0.02, 0.02, x, y + 2.24, z, LUX.charcoal);
  }
  K.box(r.x1 - r.x0 - 0.5, 2.55, 0.05, (r.x0 + r.x1) / 2, y + 1.4, r.z0 + 0.12, LUX.walnut);
  const cab = spot(api, -15.55, -7, Math.PI / 2, r);
  cab.box(2.2, 2.3, 0.08, 0, 1.35, 0, "#1a1c20");
  cab.box(2.0, 2.05, 0.03, 0, 1.35, -0.04, "#d5e6ee", { alpha: 0.35 });
  for (const hy of [0.7, 1.25, 1.8]) cab.box(1.9, 0.04, 0.28, 0, hy, 0.08, "#3a3d44");
  cab.solid(2.2, 2.3, 0.35, 0, 1.2, 0.05);
  const table = spot(api, -11, -7.1, 0, r);
  table.box(3.3, 0.05, 1.02, 0, 0.74, 0, LUX.stone);
  table.box(3.22, 0.04, 0.94, 0, 0.7, 0, LUX.walnut);
  table.box(2.4, 0.012, 0.38, 0, 0.78, 0, "#f4f1ea");
  for (const [x, z] of [[-1.45, -0.38], [1.45, -0.38], [-1.45, 0.38], [1.45, 0.38]]) table.box(0.04, 0.7, 0.04, x, 0.36, z, "#1a1c20");
  for (const x of [-1.15, -0.35, 0.45, 1.15]) table.cyl(0.16, 0.16, 0.02, x, 0.8, 0.28, CREAM, { tess: 10 });
  table.box(0.7, 0.1, 0.28, 0, 0.84, 0, "#3f8a4a");
  table.ball(0.16, 0, 0.92, 0, "#4e9a52", { seg: 6 });
  for (const x of [-0.28, 0.28]) table.cyl(0.04, 0.04, 0.12, x, 0.88, 0.12, CREAM, { tess: 6 });
  table.solid(3.3, 0.78, 1.05, 0, 0.39, 0);
  F.rug(spot(api, -11, -7.1, 0, r), { w: 4.4, d: 2.6, hex: "#f6f1e6" });
  const seats = [[-12.1, -7.95, 0], [-9.9, -7.95, 0], [-12.1, -6.25, Math.PI], [-9.9, -6.25, Math.PI], [-12.95, -7.1, -Math.PI / 2], [-9.05, -7.1, Math.PI / 2]];
  for (const [x, z, ry] of seats) armChair(spot(api, x, z, ry, r));
  linearBar(spot(api, -11, -7.1, 0, r), 2.4, 2.35);
  const board = spot(api, -7.3, -4.42, Math.PI, r);
  board.box(2.3, 0.08, 0.42, 0, 0.78, 0, LUX.walnut);
  board.box(2.2, 0.68, 0.38, 0, 0.38, 0, LUX.cream);
  board.box(2.05, 0.02, 0.04, 0, 0.04, -0.12, LUX.led, { glow: 0.8 });
  board.solid(2.3, 0.82, 0.44, 0, 0.41, 0);
  F.wallArt(board, { w: 0.7, h: 0.55, y: 1.55, motif: "abstract" });
  F.wallArt(board.sub(0.9, 0), { w: 0.55, h: 0.7, y: 1.55, motif: "abstract" });
  modernOliveTree(spot(api, -5.7, -4.7, 0, r), low);
  return true;
}

function armChair(p) {
  p.box(0.52, 0.08, 0.5, 0, 0.42, 0, CREAM);
  p.box(0.46, 0.36, 0.08, 0, 0.72, 0.18, CREAM);
  p.box(0.08, 0.28, 0.42, -0.26, 0.52, 0, "#2a241c");
  p.box(0.08, 0.28, 0.42, 0.26, 0.52, 0, "#2a241c");
  p.cyl(0.5, 0.5, 0.06, 0, 0.78, 0.22, "#2a241c", { rx: Math.PI / 2, tess: 12 });
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.16], [0.2, 0.16]]) p.box(0.04, 0.4, 0.04, x, 0.2, z, "#2a241c");
  p.solid(0.56, 0.7, 0.52, 0, 0.35, 0);
}

/** Modern dark-basalt architectural tiered fountain: clean low basin, cantilevered stone discs, warm LED glow. */
function tieredFountain(p) {
  const basalt = "#2b2d31";
  const basaltHi = "#3d4046";
  const stone = "#c9c2b8";
  const bronze = "#b8955c";
  const water = "#7fd0eb";
  const led = "#ffe0ad";
  // Low circular basalt basin with recessed bronze shadow base and warm under-glow.
  p.cyl(1.12, 1.06, 0.05, 0, 0.025, 0, "#1d1e21", { tess: 24 });
  p.ring(1.16, 0.018, 0, 0.045, 0, led, { glow: 0.9 });
  p.cyl(1.24, 1.24, 0.24, 0, 0.16, 0, basalt, { tess: 24 });
  p.ring(1.22, 0.024, 0, 0.28, 0, basaltHi);
  p.cyl(1.12, 1.12, 0.03, 0, 0.265, 0, water, { alpha: 0.58, glow: 0.36, tess: 20 });
  p.ring(0.56, 0.016, 0, 0.275, 0, led, { alpha: 0.7, glow: 0.95 });
  // Sleek tapered honed-stone & basalt center column.
  p.cyl(0.19, 0.22, 0.62, 0, 0.58, 0, basaltHi, { tess: 16 });
  // Middle cantilevered flat stone/basalt water disc (aligned with fountainDrips r = 0.44, y = 0.92).
  p.cyl(0.84, 0.78, 0.09, 0, 0.92, 0, stone, { tess: 22 });
  p.ring(0.84, 0.018, 0, 0.965, 0, bronze);
  p.cyl(0.76, 0.76, 0.025, 0, 0.965, 0, water, { alpha: 0.56, glow: 0.38, tess: 18 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    p.box(0.03, 0.62, 0.04, Math.sin(a) * 0.41, 0.62, Math.cos(a) * 0.41, water, { alpha: 0.32, glow: 0.45 });
  }
  // Upper slim column & cantilevered top disc (aligned with fountainDrips r = 0.23, y = 1.38).
  p.cyl(0.11, 0.14, 0.36, 0, 1.16, 0, basalt, { tess: 14 });
  p.cyl(0.46, 0.42, 0.075, 0, 1.36, 0, stone, { tess: 18 });
  p.ring(0.46, 0.014, 0, 1.398, 0, bronze);
  p.cyl(0.4, 0.4, 0.02, 0, 1.398, 0, water, { alpha: 0.58, glow: 0.42, tess: 16 });
  // Minimal brushed-bronze vertical spout finial.
  p.cyl(0.032, 0.042, 0.14, 0, 1.47, 0, bronze, { glow: 0.18, tess: 12 });
  p.solid(1.36, 0.9, 1.36, 0, 0.45, 0);
}

/** Little drops falling off the fountain's two bowls, and where its trickling sound comes from. */
function fountainDrips(p, api) {
  api.drips?.push({ x: p.x, y: p.y0 + 0.8, z: p.z });
  if (!api.animators) return;
  const water = "#bfeaff";
  const drops = [];
  const add = (n, radius, top, bottom, turn) => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + turn;
      const mesh = p.live.ball(0.045, Math.sin(a) * radius, top, Math.cos(a) * radius, water, { alpha: 0.75, glow: 0.5, seg: 4, sy: 1.5 });
      drops.push({ mesh, top: mesh.position.y, fall: top - bottom, rate: 1.4 + ((i * 7) % 5) * 0.2, phase: (i * 0.37) % 1 });
    }
  };
  add(api.low ? 2 : 4, 0.23, 1.38, 1.0, Math.PI / 4);
  add(api.low ? 3 : 6, 0.44, 0.92, 0.31, Math.PI / 12);
  api.animators.push((time) => {
    for (const d of drops) {
      const u = (time * d.rate + d.phase) % 1;
      d.mesh.position.y = d.top - d.fall * u * u;
    }
  });
}

/** Sleek frameless tall pill-shaped backlit architectural mirror. Local -z faces into the room. */
function modernBacklitMirror(p, cy, low) {
  const w = 0.88;
  const h = 1.48;
  const r = w / 2;
  const midH = h - w;
  const tess = low ? 14 : 24;
  const glass = "#e4edf2";
  const halo = "#ffe2b0";
  const bronze = "#b8955c";
  // Soft warm LED halo behind the mirror.
  p.box(w + 0.14, midH, 0.008, 0, cy, -0.006, halo, { alpha: 0.34, glow: 0.95 });
  p.cyl(w + 0.14, w + 0.14, 0.008, 0, cy + midH / 2, -0.006, halo, { rx: Math.PI / 2, alpha: 0.34, glow: 0.95, tess });
  p.cyl(w + 0.14, w + 0.14, 0.008, 0, cy - midH / 2, -0.006, halo, { rx: Math.PI / 2, alpha: 0.34, glow: 0.95, tess });
  // Slim matte brushed-bronze pill bezel standing off the wall.
  p.box(w + 0.036, midH, 0.022, 0, cy, -0.024, bronze, { glow: 0.12 });
  p.cyl(w + 0.036, w + 0.036, 0.022, 0, cy + midH / 2, -0.024, bronze, { rx: Math.PI / 2, glow: 0.12, tess });
  p.cyl(w + 0.036, w + 0.036, 0.022, 0, cy - midH / 2, -0.024, bronze, { rx: Math.PI / 2, glow: 0.12, tess });
  // Crisp reflective mirror glass face.
  p.box(w, midH, 0.012, 0, cy, -0.034, glass, { glow: 0.28 });
  p.cyl(w, w, 0.012, 0, cy + midH / 2, -0.034, glass, { rx: Math.PI / 2, glow: 0.28, tess });
  p.cyl(w, w, 0.012, 0, cy - midH / 2, -0.034, glass, { rx: Math.PI / 2, glow: 0.28, tess });
  // Subtle diagonal architectural sheen streak.
  p.box(0.08, 0.92, 0.004, -r * 0.28, cy + 0.1, -0.042, "#ffffff", { alpha: 0.22, glow: 0.5, rz: 0.26 });
}

/** Floating minimalist walnut & honed-stone foyer console with warm under-glow and minimal decor. */
function floatingConsole(p, w = 1.42) {
  const d = 0.36;
  const y = 0.78;
  const walnut = "#5e402c";
  const walnutDk = "#452e1f";
  const stone = "#f2ede5";
  const led = "#ffe0ad";
  // Dark walnut drawer carcass with twin flush vertical reveal lines.
  p.box(w, 0.14, d, 0, y, -d / 2, walnut);
  p.box(w - 0.02, 0.012, d - 0.02, 0, y - 0.072, -d / 2, walnutDk);
  p.box(0.012, 0.12, 0.008, 0, y, -d - 0.002, "#241810");
  // Honed warm-ivory stone top slab overhanging slightly.
  p.box(w + 0.03, 0.032, d + 0.02, 0, y + 0.086, -d / 2, stone, { glow: 0.12 });
  // Warm recessed LED strip beneath the floating console.
  p.box(w - 0.12, 0.014, 0.03, 0, y - 0.082, -0.1, led, { glow: 1 });
  const topY = y + 0.102;
  // Minimalist matte ceramic vases on the left.
  p.cyl(0.055, 0.11, 0.22, -w * 0.32, topY + 0.11, -0.17, "#e9e2d7", { tess: 14 });
  p.cyl(0.04, 0.075, 0.14, -w * 0.21, topY + 0.07, -0.2, "#35373b", { tess: 12 });
  // Stacked minimalist coffee-table art books at center.
  p.box(0.28, 0.028, 0.2, 0.02, topY + 0.014, -0.18, "#2c2d30");
  p.box(0.24, 0.024, 0.17, 0.03, topY + 0.04, -0.18, "#dcd4c7");
  // Sculptural warm glowing alabaster orb lamp on a slim bronze plinth (right).
  p.cyl(0.11, 0.12, 0.026, w * 0.33, topY + 0.013, -0.18, "#b8955c", { tess: 14 });
  p.ball(0.15, w * 0.33, topY + 0.098, -0.18, "#fff2d6", { glow: 0.92, seg: 10 });
  p.solid(w + 0.04, 0.95, d + 0.04, 0, 0.475, -d / 2);
}

/** Sculpted indoor olive tree in a matte-charcoal fluted architectural planter with warm uplight. */
function modernOliveTree(p, low) {
  const pot = "#2d2f33";
  const potRib = "#3b3e44";
  const bronze = "#b8955c";
  const trunk = "#5d5144";
  const greens = ["#7d8c70", "#6c7b60", "#8f9e81"];
  p.cyl(0.56, 0.56, 0.56, 0, 0.28, 0, pot, { tess: 20 });
  p.ring(0.58, 0.02, 0, 0.04, 0, bronze);
  p.ring(0.57, 0.018, 0, 0.56, 0, "#474a51");
  if (!low) {
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      p.box(0.024, 0.49, 0.02, Math.sin(a) * 0.285, 0.29, Math.cos(a) * 0.285, potRib, { ry: a });
    }
  }
  p.cyl(0.5, 0.5, 0.02, 0, 0.565, 0, "#c8c2b8", { tess: 16 });
  // Tiny recessed warm uplight puck on the pebbles.
  p.cyl(0.08, 0.08, 0.012, 0.14, 0.575, -0.12, "#ffe6be", { glow: 0.95, tess: 10 });
  // Slender gently curved multi-branch olive trunk.
  p.cyl(0.055, 0.085, 0.92, 0, 1.0, 0, trunk, { tess: 10, rz: 0.06, rx: -0.04 });
  const branches = [
    [-0.14, 0.06, 0.72, -0.18, 0.34, 1.38],
    [0.16, -0.08, 0.68, 0.22, -0.32, 1.36],
    [0.02, 0.12, 0.78, 0.28, 0.08, 1.44],
  ];
  for (const [bx, bz, bh, rx, rz, by] of branches) {
    p.cyl(0.025, 0.042, bh, bx, by + bh * 0.35, bz, trunk, { tess: 8, rx, rz });
  }
  // Airy layered clusters of muted modern sage-olive foliage.
  const puffs = low
    ? [[-0.28, 2.02, 0.08, 0.58], [0.3, 1.98, -0.14, 0.56], [0.04, 2.24, 0.18, 0.64], [0, 2.42, -0.04, 0.52]]
    : [
        [-0.32, 1.98, 0.12, 0.54], [-0.18, 2.22, -0.08, 0.52], [-0.4, 2.16, -0.1, 0.4],
        [0.34, 1.96, -0.14, 0.52], [0.22, 2.22, 0.1, 0.5], [0.42, 2.12, 0.12, 0.38],
        [0.02, 2.28, 0.24, 0.54], [-0.04, 2.44, 0.0, 0.56], [0.1, 2.38, -0.22, 0.44],
        [0.0, 2.6, 0.06, 0.38],
      ];
  puffs.forEach(([px, py, pz, s], i) => {
    p.ball(s, px, py, pz, greens[i % greens.length], { seg: 8, sy: 0.72 });
  });
  p.solid(0.62, 0.9, 0.62, 0, 0.45, 0);
}

/** Sleek modern vertical matte-black & brushed-bronze linear LED wall sconce. Local -z faces into the room. */
function wallSconce(p, cy) {
  const blk = "#232528";
  const bronze = "#b8955c";
  p.box(0.036, 0.62, 0.022, 0, cy, -0.012, blk);
  p.cyl(0.028, 0.028, 0.54, 0, cy, -0.034, "#fff2d4", { glow: 1, tess: 10 });
  p.box(0.048, 0.024, 0.048, 0, cy + 0.28, -0.026, bronze, { glow: 0.15 });
  p.box(0.048, 0.024, 0.048, 0, cy - 0.28, -0.026, bronze, { glow: 0.15 });
  // Soft vertical warm wall wash.
  p.box(0.22, 0.76, 0.006, 0, cy, -0.005, "#ffe6be", { alpha: 0.14, glow: 0.85 });
}

/** Minimal matte-stone cylindrical planter with sleek architectural snake-plant blades. */
function minimalPlanter(p, d, h, potHex) {
  p.cyl(d, d, h, 0, h / 2, 0, potHex, { tess: 18 });
  p.cyl(d - 0.04, d - 0.04, 0.015, 0, h - 0.004, 0, "#d2cbc0", { tess: 14 });
  const blades = [
    [0, 0, 0.52, 0.04, 0.04, "#3e5f44"],
    [-0.05, 0.04, 0.44, -0.14, 0.16, "#4d7253"],
    [0.05, -0.03, 0.48, 0.12, -0.14, "#34523a"],
    [-0.03, -0.06, 0.38, -0.18, -0.1, "#5c8362"],
    [0.06, 0.05, 0.4, 0.16, 0.18, "#45684b"],
  ];
  for (const [bx, bz, bh, rx, rz, col] of blades) {
    p.box(0.055, bh, 0.012, bx, h + bh * 0.46, bz, col, { rx, rz, ry: bx * 12 });
  }
  p.solid(d + 0.04, h + 0.15, d + 0.04, 0, h / 2, 0);
}

/** Low modern upholstered cream bouclé bench with slim matte-black sled legs. Local -z faces into the room. */
function boucleBench(p, w = 1.56) {
  const d = 0.46;
  const fabric = "#f1ece3";
  const blk = "#232528";
  // Slim matte-black sled legs & under-frame.
  p.box(w - 0.14, 0.025, d - 0.12, 0, 0.34, 0, blk);
  for (const sx of [-(w / 2 - 0.12), w / 2 - 0.12]) {
    p.box(0.028, 0.34, 0.028, sx, 0.17, -d / 2 + 0.08, blk);
    p.box(0.028, 0.34, 0.028, sx, 0.17, d / 2 - 0.08, blk);
    p.box(0.028, 0.022, d - 0.14, sx, 0.011, 0, blk);
  }
  // Plush rounded bouclé seat cushion.
  p.box(w, 0.12, d - 0.08, 0, 0.41, 0, fabric, { glow: 0.14 });
  p.cyl(0.12, 0.12, w, 0, 0.41, -d / 2 + 0.04, fabric, { rz: Math.PI / 2, glow: 0.14, tess: 12 });
  p.cyl(0.12, 0.12, w, 0, 0.41, d / 2 - 0.04, fabric, { rz: Math.PI / 2, glow: 0.14, tess: 12 });
  // Small bolster accent pillow on one end.
  p.cyl(0.15, 0.15, 0.36, -w / 2 + 0.22, 0.53, 0, "#d8cfc2", { rx: Math.PI / 2, tess: 12 });
  p.solid(w + 0.04, 0.55, d + 0.04, 0, 0.275, 0);
}

function foyer(r, api) {
  const { S, ctx, sbox, box, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  // Sleek contemporary luxury palette matching Cozy Mansion's modern kitchen, pantry & spa bathrooms.
  const PLASTER = "#f5f1ea";
  const STONE = "#e6dfd4";
  const CHARCOAL = "#2a2c30";
  const CHARCOAL_HI = "#3b3e44";
  const WALNUT = "#6b4a33";
  const WALNUT_DK = "#483020";
  const BRONZE = "#b8955c";
  const LED = "#ffe3b5";
  const GLASS = "#d8eef8";
  const MARBLE_LT = { kind: "marble", hex: "#f4efe7", alt: "#cbc1b2", size: 2.8 };
  const MARBLE_DK = { kind: "marble", hex: "#313439", alt: "#4d525a", size: 2.2 };
  const pG = { glow: 0.18 };
  const stG = { glow: 0.14 };
  const cG = { glow: 0.08 };
  const brG = { glow: 0.14 };

  // Helper for crisp vertical walnut fluted wood slat panels on walls facing -z or x.
  const flutedPanel = (span, h, cx, cy, cz, dir) => {
    const step = low ? 0.12 : 0.075;
    const count = Math.max(2, Math.floor(span / step));
    const slatW = step * 0.52;
    if (dir === "z") {
      S.box(span, h, 0.022, cx, cy, cz + 0.012, WALNUT_DK);
      for (let i = 0; i < count; i += 1) {
        const sx = cx - span / 2 + (i + 0.5) * (span / count);
        S.box(slatW, h, 0.026, sx, cy, cz - 0.012, WALNUT, { glow: 0.08 });
      }
    } else {
      const sign = dir === "x+" ? 1 : -1;
      S.box(0.022, h, span, cx - sign * 0.012, cy, cz, WALNUT_DK);
      for (let i = 0; i < count; i += 1) {
        const sz = cz - span / 2 + (i + 0.5) * (span / count);
        S.box(0.026, h, slatW, cx + sign * 0.012, cy, sz, WALNUT, { glow: 0.08 });
      }
    }
  };

  // --- Flush brushed-bronze geometric inlay border on the marble foyer floor ---
  const fy = y + 0.008;
  for (const [fw, fd, t] of [[3.9, 4.9, 0.032], [3.52, 4.52, 0.016]]) {
    S.box(fw, 0.006, t, -0.6, fy, -5.9 - fd / 2, BRONZE, brG);
    S.box(fw, 0.006, t, -0.6, fy, -5.9 + fd / 2, BRONZE, brG);
    S.box(t, 0.006, fd, -0.6 - fw / 2, fy, -5.9, BRONZE, brG);
    S.box(t, 0.006, fd, -0.6 + fw / 2, fy, -5.9, BRONZE, brG);
  }

  // --- Back wall (z = -2): sleek charcoal architectural portal + fluted walnut & veined marble ---
  // Far-left tall dark veined-marble corner wall behind the modern basalt fountain.
  sbox(1.06, 6.8, 0.06, -4.39, y + 3.4, -2.09, MARBLE_DK);
  S.box(0.022, 6.8, 0.03, -3.86, y + 3.4, -2.12, BRONZE, brG);
  wallSconce(spot(api, -4.39, -2.12, 0, r), 2.1);

  // Left vertical fluted walnut slat feature panel (x = -3.84..-2.74) with recessed warm LED edge.
  flutedPanel(1.06, 3.38, -3.29, y + 1.73, -2.1, "z");
  S.box(0.018, 3.38, 0.02, -2.75, y + 1.73, -2.13, LED, { glow: 1 });

  // Right feature span (x = 1.54..3.82): honed light veined marble slab flanked by walnut fluted slats & warm LEDs.
  sbox(1.42, 3.38, 0.06, 2.68, y + 1.73, -2.09, MARBLE_LT);
  flutedPanel(0.42, 3.38, 1.75, y + 1.73, -2.1, "z");
  flutedPanel(0.42, 3.38, 3.61, y + 1.73, -2.1, "z");
  for (const lx of [1.97, 3.39]) S.box(0.018, 3.38, 0.02, lx, y + 1.73, -2.12, LED, { glow: 1 });

  // Far-right clean warm plaster wall behind the modern olive tree.
  S.box(1.1, 3.44, 0.06, 4.39, y + 1.72, -2.09, PLASTER, pG);

  // Crisp minimalist dark shadow-gap baseboards along back wall piers.
  for (const [bx, bw] of [[-4.39, 1.06], [-3.29, 1.08], [2.68, 2.28], [4.39, 1.1]]) {
    S.box(bw, 0.06, 0.04, bx, y + 0.03, -2.12, CHARCOAL);
  }

  // Sleek slim matte-charcoal architectural portal around the 4 m living-room opening (x = -2.6..1.4 stays 100% open!).
  S.box(0.08, 3.42, 0.24, -2.62, y + 1.71, -2.06, CHARCOAL, cG);
  S.box(0.08, 3.42, 0.24, 1.42, y + 1.71, -2.06, CHARCOAL, cG);
  S.box(4.12, 0.1, 0.26, -0.6, y + 3.43, -2.07, CHARCOAL, cG);
  // Continuous recessed warm LED cove strip along the portal header.
  S.box(3.96, 0.022, 0.04, -0.6, y + 3.37, -2.13, LED, { glow: 1 });

  // --- Upper-level bridge fascia (y = 3.48..5.10) & frameless glass balcony railing ---
  S.box(9.84, 0.34, 0.28, 0, y + 3.65, -2.14, CHARCOAL, cG);
  // Warm linear LED edge strip tucked under the bridge overhang lip.
  S.box(9.6, 0.018, 0.03, 0, y + 3.47, -2.22, LED, { glow: 0.9 });
  S.box(9.84, 1.28, 0.09, 0, y + 4.46, -2.07, STONE, stG);
  S.box(9.84, 0.035, 0.12, 0, y + 5.1, -2.08, BRONZE, brG);
  // Clean backing on the living-room side for the lv 1 open span (x = -3.2..2.0).
  S.box(5.2, 1.4, 0.06, -0.6, y + 4.4, -1.96, PLASTER, pG);
  // Frameless ultra-clear glass balcony railing (x = -3.18..1.98, y = 5.15..6.12) with slim matte-black top cap.
  S.box(5.2, 0.06, 0.12, -0.6, y + 5.15, -2.0, CHARCOAL, cG);
  S.box(5.16, 0.94, 0.022, -0.6, y + 5.64, -2.0, GLASS, { alpha: 0.22, glow: 0.14 });
  S.box(5.2, 0.03, 0.042, -0.6, y + 6.12, -2.0, CHARCOAL, cG);
  // Minimal brushed-bronze low-profile glass clamp standoffs (no bulky vertical posts).
  for (let i = 0; i <= 5; i += 1) {
    S.cyl(0.036, 0.036, 0.04, -3.0 + (4.8 * i) / 5, y + 5.16, -2.06, BRONZE, { rx: Math.PI / 2, tess: 10 });
  }
  // Upper-level clean warm-plaster & charcoal side walls flanking the glass balcony.
  S.box(1.74, 1.7, 0.09, -4.06, y + 5.95, -2.07, PLASTER, pG);
  S.box(2.94, 1.7, 0.09, 3.46, y + 5.95, -2.07, PLASTER, pG);
  flutedPanel(1.6, 1.22, 3.46, y + 5.95, -2.12, "z");
  // Invisible solid upper barrier across the lv 1 balcony opening.
  box(-0.6, y + 5.25, -2.0, 5.2, 3.1, 0.2);

  // --- Sculptural 3-tier staggered LED ring chandelier in the double-height volume ---
  const ch = spot(api, -0.6, -4.3, 0, r);
  const rings = [
    { d: 1.92, ry: 0, rx: 0.06, rz: -0.04, cy: 5.05 },
    { d: 1.32, ry: 0.4, rx: -0.08, rz: 0.07, cy: 4.52 },
    { d: 0.78, ry: -0.3, rx: 0.05, rz: 0.06, cy: 4.08 },
  ];
  for (const rg of rings) {
    ch.ring(rg.d, 0.038, 0, rg.cy, 0, CHARCOAL, { rx: rg.rx, rz: rg.rz });
    ch.ring(rg.d - 0.02, 0.022, 0, rg.cy - 0.012, 0, "#fff4dc", { rx: rg.rx, rz: rg.rz, glow: 1 });
    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI * 2 + rg.ry;
      const rr = rg.d / 2;
      const len = 6.72 - rg.cy;
      ch.cyl(0.006, 0.006, len, Math.cos(a) * rr, rg.cy + len / 2, Math.sin(a) * rr, CHARCOAL_HI, { tess: 4 });
    }
  }
  // Recessed pinhole downlights & crisp perimeter warm LED cove along the high ceiling (y = 6.76).
  for (const [dx, dz] of [[-3.8, -8.8], [-3.8, -5.2], [2.8, -8.8], [2.8, -5.2], [2.8, -3.1], [-0.6, -8.2]]) {
    S.cyl(0.11, 0.11, 0.014, dx, y + 6.76, dz, "#fff4dc", { glow: 1, tess: 10 });
  }
  S.box(9.6, 0.03, 0.06, 0, y + 6.74, -2.14, LED, { glow: 0.85 });
  S.box(0.06, 0.03, 7.6, -4.84, y + 6.74, -5.98, LED, { glow: 0.85 });
  S.box(0.06, 0.03, 7.6, 4.84, y + 6.74, -5.98, LED, { glow: 0.85 });

  // --- Left wall (x = -5): minimalist floating soffit, backlit mirror & console, dark marble pier ---
  // Slim matte-charcoal framing around left hallway (z = -9..-7, h = 3.2 stays 100% open!).
  S.box(0.1, 3.24, 0.1, -4.89, y + 1.62, -9.05, CHARCOAL, cG);
  S.box(0.1, 3.24, 0.1, -4.89, y + 1.62, -6.95, CHARCOAL, cG);
  S.box(0.12, 0.1, 2.2, -4.89, y + 3.27, -8.0, CHARCOAL, cG);
  // Sleek flat floating modern ceiling soffit over the hallway alcove (warm perimeter LED glow + pinholes).
  S.box(1.38, 0.12, 2.66, -4.22, y + 3.36, -8.0, PLASTER, pG);
  S.box(1.42, 0.022, 2.7, -4.22, y + 3.3, -8.0, CHARCOAL, cG);
  S.box(0.022, 0.018, 2.62, -3.52, y + 3.32, -8.0, LED, { glow: 0.95 });
  for (const cz of [-8.55, -7.45]) S.cyl(0.09, 0.09, 0.012, -4.22, y + 3.285, cz, "#fff4dc", { glow: 1, tess: 8 });

  // Clean honed-marble & warm-plaster focal wall (z = -6.78..-4.56) hosting backlit mirror & floating console.
  S.box(0.06, 3.44, 2.24, -4.91, y + 1.72, -5.67, PLASTER, pG);
  sbox(0.03, 3.16, 1.54, -4.87, y + 1.72, -5.67, MARBLE_LT);
  for (const lz of [-6.45, -4.89]) S.box(0.018, 3.16, 0.018, -4.86, y + 1.72, lz, LED, { glow: 0.9 });
  S.box(0.04, 0.06, 2.24, -4.88, y + 0.03, -5.67, CHARCOAL);
  modernBacklitMirror(spot(api, -4.84, -5.67, -Math.PI / 2, r), 1.88, low);
  floatingConsole(spot(api, -4.84, -5.67, -Math.PI / 2, r), 1.38);
  r.occ.push([-4.95, -6.38, -4.42, -4.96]);

  // Tall dark veined-marble architectural pier between the console wall and the corner fountain.
  sbox(0.28, 6.8, 0.78, -4.79, y + 3.4, -4.17, MARBLE_DK);
  S.box(0.3, 0.06, 0.8, -4.79, y + 0.03, -4.17, CHARCOAL);
  S.box(0.02, 6.8, 0.02, -4.64, y + 3.4, -4.56, BRONZE, brG);
  wallSconce(spot(api, -4.64, -4.17, -Math.PI / 2, r), 2.05);
  box(-4.79, y + 1.8, -4.17, 0.28, 3.6, 0.78);

  // Dark marble behind the back-left fountain corner + clean warm plaster upper left wall.
  sbox(0.06, 3.44, 1.72, -4.91, y + 1.72, -2.93, MARBLE_DK);
  S.box(0.06, 3.36, 7.8, -4.91, y + 5.12, -5.98, PLASTER, pG);
  // Modern upper-left clerestory window with slim matte-black architectural mullions.
  S.box(0.08, 1.68, 2.24, -4.88, y + 5.45, -7.65, "#eef8ff", { glow: 0.68 });
  S.box(0.1, 0.045, 2.32, -4.87, y + 6.3, -7.65, CHARCOAL, cG);
  S.box(0.1, 0.045, 2.32, -4.87, y + 4.6, -7.65, CHARCOAL, cG);
  S.box(0.1, 1.74, 0.045, -4.87, y + 5.45, -8.78, CHARCOAL, cG);
  S.box(0.1, 1.74, 0.045, -4.87, y + 5.45, -6.52, CHARCOAL, cG);
  S.box(0.09, 1.68, 0.028, -4.86, y + 5.45, -7.65, CHARCOAL, cG);

  // --- Right wall (x = 5): stair-hall opening (z = -9..-7 stays 100% open!) + fluted walnut & bouclé bench ---
  S.box(0.1, 3.44, 0.1, 4.89, y + 1.72, -9.05, CHARCOAL, cG);
  S.box(0.1, 3.44, 0.1, 4.89, y + 1.72, -6.95, CHARCOAL, cG);
  S.box(0.12, 0.1, 2.2, 4.89, y + 3.49, -8.0, CHARCOAL, cG);
  S.box(0.06, 3.44, 4.72, 4.91, y + 1.72, -4.43, PLASTER, pG);
  S.box(0.04, 0.06, 4.72, 4.88, y + 0.03, -4.43, CHARCOAL);
  // Center vertical fluted walnut panel flanked by sleek vertical warm LED channels.
  flutedPanel(2.04, 3.38, 4.89, y + 1.73, -4.55, "x-");
  for (const lz of [-5.59, -3.51]) S.box(0.018, 3.38, 0.018, 4.86, y + 1.73, lz, LED, { glow: 0.9 });
  // Minimalist large framed monochrome abstract artwork above the bouclé bench.
  S.box(0.026, 1.24, 1.02, 4.85, y + 1.78, -4.55, CHARCOAL, cG);
  S.box(0.018, 1.16, 0.94, 4.84, y + 1.78, -4.55, "#f0ebe2", pG);
  S.cyl(0.46, 0.46, 0.012, 4.83, y + 1.88, -4.48, "#d4c8b8", { rz: Math.PI / 2, tess: 20 });
  S.ring(0.54, 0.018, 4.825, y + 1.7, -4.62, CHARCOAL, { rz: Math.PI / 2 });
  S.box(0.01, 0.016, 0.46, 4.825, y + 1.48, -4.42, BRONZE, brG);
  wallSconce(spot(api, 4.86, -6.15, Math.PI / 2, r), 2.05);
  wallSconce(spot(api, 4.86, -3.05, Math.PI / 2, r), 2.05);
  // Low upholstered cream bouclé bench tucked cleanly along the right feature wall (clear of all doors).
  const benchSpot = spot(api, 4.48, -4.55, Math.PI / 2, r);
  boucleBench(benchSpot, 1.54);
  benchSpot.spot?.("sit", 0, 0.02, 0, { exit: [0, -0.78], reach: 1.4 });
  r.occ.push([4.18, -5.36, 4.88, -3.74]);

  // Upper right wall: crisp stone fascia continuation + clean warm plaster above.
  S.box(0.06, 0.34, 7.8, 4.91, y + 3.65, -5.98, CHARCOAL, cG);
  S.box(0.06, 1.28, 7.8, 4.91, y + 4.46, -5.98, STONE, stG);
  S.box(0.06, 1.7, 7.8, 4.91, y + 5.95, -5.98, PLASTER, pG);

  // Slim matte-black architectural beam along the front curtain wall top (z = -9.88, never blocks front door).
  S.box(9.84, 0.14, 0.14, 0, y + 6.72, -9.86, CHARCOAL, cG);

  // --- Back-left corner modern dark-basalt tiered fountain (animated drips + drip sound preserved) ---
  const fountain = spot(api, -4.08, -2.92, 0, r);
  tieredFountain(fountain);
  fountainDrips(fountain, api);
  r.occ.push([-4.95, -3.72, -3.3, -2.1]);

  // --- Modern indoor greenery in architectural planters ---
  modernOliveTree(spot(api, 4.18, -2.68, 0.25, r), low);
  r.occ.push([3.68, -3.18, 4.7, -2.18]);
  minimalPlanter(spot(api, 1.98, -2.44, 0, r), 0.36, 0.44, "#dfd8cc");
  minimalPlanter(spot(api, -3.28, -2.42, 0, r), 0.32, 0.38, "#33363b");
  return true;
}

const theaterMatCache = new WeakMap();

/** Cached non-tiling DynamicTexture materials for the Cozy Mansion movie room (star ceiling & screen). */
function theaterMaterials(scene) {
  let cached = theaterMatCache.get(scene);
  if (cached) return cached;

  // 1. Fiber-optic starry night tray ceiling with warm golden LED cove bounce along all edges.
  const scW = 512;
  const scH = 512;
  const starTex = new DynamicTexture("terrace-star-ceiling", { width: scW, height: scH }, scene, true);
  const sc = starTex.getContext();
  sc.fillStyle = "#201810";
  sc.fillRect(0, 0, scW, scH);
  // Soft warm golden-amber cove wash hugging all four perimeter edges (matches photo's tray glow).
  const edges = [
    sc.createLinearGradient(0, 0, 0, 96),
    sc.createLinearGradient(0, scH, 0, scH - 96),
    sc.createLinearGradient(0, 0, 96, 0),
    sc.createLinearGradient(scW, 0, scW - 96, 0),
  ];
  for (const g of edges) {
    g.addColorStop(0, "rgba(224, 174, 98, 0.78)");
    g.addColorStop(0.28, "rgba(162, 118, 60, 0.34)");
    g.addColorStop(1, "rgba(32, 24, 16, 0)");
    sc.fillStyle = g;
    sc.fillRect(0, 0, scW, scH);
  }
  // Subtle velvety plaster/acoustic micro-grain.
  const rand = F.seeded(90210);
  for (let i = 0; i < 650; i += 1) {
    sc.fillStyle = rand() > 0.5 ? "rgba(255,244,224,0.035)" : "rgba(12,9,6,0.06)";
    sc.fillRect(rand() * scW, rand() * scH, 2 + rand() * 3, 2 + rand() * 3);
  }
  // Hundreds of fine fiber-optic pinpoint stars.
  for (let i = 0; i < 420; i += 1) {
    const sx = 14 + rand() * (scW - 28);
    const sy = 14 + rand() * (scH - 28);
    const sr = 0.6 + Math.pow(rand(), 2.2) * 1.9;
    const alpha = 0.42 + rand() * 0.58;
    const tone = i % 7 === 0 ? `rgba(226, 240, 255, ${alpha})` : i % 3 === 0 ? `rgba(255, 244, 214, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    sc.fillStyle = tone;
    sc.beginPath();
    sc.arc(sx, sy, sr, 0, Math.PI * 2);
    sc.fill();
  }
  // Brighter twinkling hero starburst stars with soft halos & delicate 4-point cross flares.
  const heroStars = [
    [135, 118, 12], [358, 102, 14], [242, 232, 10], [108, 305, 11], [392, 276, 13],
    [198, 396, 10], [312, 372, 12], [286, 148, 8], [168, 224, 9], [418, 178, 9],
    [96, 198, 8], [344, 214, 8], [228, 318, 9], [430, 352, 8],
  ];
  for (const [hx, hy, hr] of heroStars) {
    const hg = sc.createRadialGradient(hx, hy, 0.5, hx, hy, hr);
    hg.addColorStop(0, "rgba(255, 255, 255, 1)");
    hg.addColorStop(0.22, "rgba(255, 248, 230, 0.85)");
    hg.addColorStop(0.55, "rgba(255, 234, 192, 0.25)");
    hg.addColorStop(1, "rgba(255, 234, 192, 0)");
    sc.fillStyle = hg;
    sc.beginPath();
    sc.arc(hx, hy, hr, 0, Math.PI * 2);
    sc.fill();
    sc.strokeStyle = "rgba(255, 252, 244, 0.72)";
    sc.lineWidth = 1.1;
    sc.beginPath();
    sc.moveTo(hx - hr * 0.95, hy);
    sc.lineTo(hx + hr * 0.95, hy);
    sc.moveTo(hx, hy - hr * 0.95);
    sc.lineTo(hx, hy + hr * 0.95);
    sc.stroke();
  }
  // Two subtle dark matte recessed ceiling speaker grilles matching the photo.
  for (const [vx, vy, vr] of [[256, 86, 10], [176, 428, 11]]) {
    sc.fillStyle = "rgba(18, 14, 10, 0.88)";
    sc.beginPath();
    sc.arc(vx, vy, vr, 0, Math.PI * 2);
    sc.fill();
  }
  starTex.update();
  const starMat = new StandardMaterial("terrace-star-ceiling-mat", scene);
  starMat.diffuseTexture = starTex;
  starMat.diffuseColor = new Color3(0.28, 0.24, 0.2);
  starMat.emissiveTexture = starTex;
  starMat.emissiveColor = new Color3(0.92, 0.88, 0.82);
  starMat.specularColor = new Color3(0.04, 0.04, 0.04);
  starMat.fogEnabled = false;

  // 2. Cozy glowing silver-warm cinematic movie screen (soft dreamy golden-hour horizon scene
  //    harmonizing with the cream/taupe/gold room palette — not a blank flat rectangle).
  const mw = 512;
  const mh = 256;
  const screenTex = new DynamicTexture("terrace-movie-screen", { width: mw, height: mh }, scene, true);
  const mc = screenTex.getContext();
  const sky = mc.createLinearGradient(0, 0, 0, mh);
  sky.addColorStop(0, "#2f2f40");
  sky.addColorStop(0.34, "#6a5c66");
  sky.addColorStop(0.6, "#b99476");
  sky.addColorStop(0.72, "#e0c29a");
  sky.addColorStop(1, "#4c3e34");
  mc.fillStyle = sky;
  mc.fillRect(0, 0, mw, mh);
  // Soft warm glowing sun/moon orb & atmospheric bloom near center-right.
  const sunX = 286;
  const sunY = 128;
  const bloom = mc.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  bloom.addColorStop(0, "rgba(255, 244, 220, 0.94)");
  bloom.addColorStop(0.16, "rgba(244, 214, 168, 0.68)");
  bloom.addColorStop(0.45, "rgba(220, 176, 128, 0.22)");
  bloom.addColorStop(1, "rgba(220, 176, 128, 0)");
  mc.fillStyle = bloom;
  mc.fillRect(0, 0, mw, mh);
  // Gentle soft clouds & twilight stars.
  const mRand = F.seeded(42424);
  for (let i = 0; i < 48; i += 1) {
    mc.fillStyle = `rgba(255, 250, 238, ${0.25 + mRand() * 0.55})`;
    mc.beginPath();
    mc.arc(mRand() * mw, mRand() * 88, 0.7 + mRand() * 1.1, 0, Math.PI * 2);
    mc.fill();
  }
  const drawCloud = (cx, cy, rx, ry, alpha) => {
    const cg = mc.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    cg.addColorStop(0, `rgba(255, 242, 224, ${alpha})`);
    cg.addColorStop(1, "rgba(255, 242, 224, 0)");
    mc.save();
    mc.translate(cx, cy);
    mc.scale(1, ry / rx);
    mc.fillStyle = cg;
    mc.beginPath();
    mc.arc(0, 0, rx, 0, Math.PI * 2);
    mc.fill();
    mc.restore();
  };
  drawCloud(126, 78, 88, 22, 0.34);
  drawCloud(392, 68, 96, 24, 0.3);
  drawCloud(210, 108, 110, 18, 0.28);
  // Layered misty distant mountain ridges.
  const ridge = (baseY, amp, freq, phase, col) => {
    mc.fillStyle = col;
    mc.beginPath();
    mc.moveTo(0, mh);
    for (let x = 0; x <= mw; x += 8) {
      const y = baseY - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.3 + phase * 1.7) * (amp * 0.38);
      mc.lineTo(x, y);
    }
    mc.lineTo(mw, mh);
    mc.closePath();
    mc.fill();
  };
  ridge(168, 22, 0.011, 0.4, "rgba(118, 96, 86, 0.72)");
  ridge(180, 16, 0.014, 2.2, "rgba(84, 67, 58, 0.88)");
  // Calm reflective lake in the lower third with shimmering golden sun reflection.
  const water = mc.createLinearGradient(0, 182, 0, mh);
  water.addColorStop(0, "#7c6758");
  water.addColorStop(0.35, "#59493e");
  water.addColorStop(1, "#332922");
  mc.fillStyle = water;
  mc.fillRect(0, 182, mw, mh - 182);
  for (let i = 0; i < 26; i += 1) {
    const t = i / 25;
    const wy = 185 + t * 62;
    const ww = 16 + t * 54 + Math.sin(i * 3.1) * 10;
    mc.fillStyle = `rgba(255, 232, 188, ${(1 - t * 0.65) * 0.42})`;
    mc.fillRect(sunX - ww / 2, wy, ww, 1.8);
  }
  // Subtle cinematic projector edge vignette (keeps the screen warm and inviting).
  const vig = mc.createRadialGradient(mw / 2, mh / 2, mh * 0.38, mw / 2, mh / 2, mw * 0.58);
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(22, 16, 12, 0.34)");
  mc.fillStyle = vig;
  mc.fillRect(0, 0, mw, mh);
  screenTex.update();
  const screenMat = new StandardMaterial("terrace-movie-screen-mat", scene);
  screenMat.diffuseTexture = screenTex;
  screenMat.diffuseColor = new Color3(0.24, 0.22, 0.2);
  screenMat.emissiveTexture = screenTex;
  screenMat.emissiveColor = new Color3(0.78, 0.74, 0.68);
  screenMat.specularColor = new Color3(0.05, 0.05, 0.05);
  screenMat.fogEnabled = false;

  cached = { starMat, screenMat };
  theaterMatCache.set(scene, cached);
  return cached;
}

/** Classic brass wall sconce with a glowing tapered cream shade (scene bloom adds a soft warm halo). */
function theaterSconce(p, cy) {
  const brass = "#d4af64";
  const brassDk = "#9c7b3a";
  // Brass wall backplate & delicate stem/arm.
  p.cyl(0.11, 0.11, 0.022, 0, cy - 0.1, -0.011, brassDk, { rx: Math.PI / 2, glow: 0.14, tess: 14 });
  p.box(0.024, 0.024, 0.11, 0, cy - 0.1, -0.06, brass, { glow: 0.22 });
  p.cyl(0.022, 0.022, 0.14, 0, cy - 0.09, -0.105, brass, { glow: 0.22, tess: 8 });
  p.ball(0.036, 0, cy - 0.17, -0.105, brass, { glow: 0.24, seg: 6 });
  // Glowing tapered cream fabric shade.
  p.cyl(0.09, 0.165, 0.21, 0, cy + 0.07, -0.105, "#ffecc2", { glow: 0.96, tess: 16 });
  p.cyl(0.096, 0.096, 0.014, 0, cy + 0.175, -0.105, brass, { glow: 0.24, tess: 14 });
  p.cyl(0.17, 0.17, 0.014, 0, cy - 0.035, -0.105, brass, { glow: 0.24, tess: 14 });
}

/** Decorative recessed arched dark-paneled door accent matching the movie room photo's far wall. */
function theaterArchedDoor(S, x, y, cz, col) {
  const { taupeLt, taupeMd, taupeDk, espresso, brass, tlG, tmG, tdG, esG } = col;
  // Outer rectangular door casing & taupe surround panel.
  S.box(0.05, 2.48, 1.18, x + 0.025, y + 1.24, cz, taupeLt, tlG);
  S.box(0.06, 2.34, 1.04, x + 0.03, y + 1.17, cz, taupeMd, tmG);
  // Lower rectangular recessed door panel (distinct x offsets prevent any z-fighting).
  S.box(0.014, 0.68, 0.72, x + 0.068, y + 0.48, cz, taupeDk, tdG);
  S.box(0.014, 0.56, 0.6, x + 0.078, y + 0.48, cz, espresso, esG);
  // Upper dark espresso arched panel (rectangle + smooth arched top).
  S.box(0.045, 0.94, 0.74, x + 0.06, y + 1.44, cz, espresso, esG);
  S.cyl(0.74, 0.74, 0.045, x + 0.06, y + 1.91, cz, espresso, { rz: Math.PI / 2, ...esG, tess: 20 });
  // Arch molding trim segments hugging the curved top.
  const r = 0.4;
  const segs = 9;
  for (let i = 0; i < segs; i += 1) {
    const a = ((i + 0.5) / segs) * Math.PI;
    const pz = cz - Math.cos(a) * r;
    const py = y + 1.91 + Math.sin(a) * r;
    S.box(0.065, 0.055, 0.16, x + 0.066, py, pz, taupeLt, { rx: a - Math.PI / 2, ...tlG });
  }
  // Vertical side arch jambs & brass doorknob.
  for (const dz of [-0.39, 0.39]) S.box(0.065, 1.02, 0.05, x + 0.066, y + 1.4, cz + dz, taupeLt, tlG);
  S.ball(0.065, x + 0.09, y + 1.0, cz - 0.36, brass, { glow: 0.3, seg: 8 });
  S.cyl(0.06, 0.06, 0.016, x + 0.064, y + 1.0, cz - 0.36, brass, { rz: Math.PI / 2, glow: 0.25, tess: 10 });
}

/** Ultra-plush cream modular theater sofa with plump crowned cushions, throw pillows, and draped blankets. */
function plushTheaterSofa(p, col) {
  const { cream, creamLt, creamDk, oat, taupeLt, cG, clG, cdG, oG, tlG } = col;
  const w = 4.4;
  const d = 1.12;
  // Low recessed dark espresso plinth feet.
  for (const fx of [-w / 2 + 0.14, 0, w / 2 - 0.14]) {
    for (const fz of [-d / 2 + 0.14, d / 2 - 0.14]) p.box(0.08, 0.06, 0.08, fx, 0.03, fz, "#2c231b", { glow: 0.05 });
  }
  // Thick upholstered base deck.
  p.box(w, 0.24, d, 0, 0.18, 0, creamDk, cdG);
  // Wide chunky padded left & right armrests with soft rounded top rolls.
  const armW = 0.28;
  for (const sx of [-1, 1]) {
    const ax = sx * (w / 2 - armW / 2);
    p.box(armW, 0.42, d, ax, 0.45, 0, cream, cG);
    p.cyl(armW * 0.96, armW * 0.96, d - 0.02, ax, 0.65, 0, creamLt, { rx: Math.PI / 2, ...clG, tess: 12 });
    p.cyl(0.24, 0.24, armW - 0.02, ax, 0.56, -d / 2 + 0.02, cream, { rz: Math.PI / 2, ...cG, tess: 10 });
  }
  // Thick supportive backrest shell.
  p.box(w - 0.04, 0.62, 0.24, 0, 0.59, d / 2 - 0.12, creamDk, cdG);
  p.cyl(0.22, 0.22, w - 0.08, 0, 0.89, d / 2 - 0.12, cream, { rz: Math.PI / 2, ...cG, tess: 10 });
  // 3 oversized plump seat cushions + 3 plush leaning back cushions.
  const inner = w - armW * 2;
  const cw = inner / 3;
  for (let i = 0; i < 3; i += 1) {
    const cx = -inner / 2 + cw * (i + 0.5);
    // Seat cushion base + crowned pillow-top + soft rounded front bullnose.
    p.box(cw - 0.04, 0.16, d - 0.24, cx, 0.38, -0.09, cream, cG);
    p.box(cw - 0.1, 0.07, d - 0.34, cx, 0.48, -0.1, creamLt, clG);
    p.cyl(0.18, 0.18, cw - 0.06, cx, 0.4, -d / 2 + 0.04, creamLt, { rz: Math.PI / 2, ...clG, tess: 10 });
    // Plump leaning back cushion + crowned front bolster + soft top roll.
    p.box(cw - 0.05, 0.48, 0.22, cx, 0.72, d / 2 - 0.31, cream, { rx: -0.2, ...cG });
    p.box(cw - 0.14, 0.38, 0.1, cx, 0.72, d / 2 - 0.42, creamLt, { rx: -0.2, ...clG });
    p.cyl(0.2, 0.2, cw - 0.08, cx, 0.94, d / 2 - 0.26, creamLt, { rz: Math.PI / 2, ...clG, tess: 10 });
  }
  // Soft layered throw pillows (cream, oatmeal, and subtle warm knit texture stripes).
  const pillows = [
    [-1.54, 0.68, 0.05, 0.46, 0.42, oat, -0.26, 0.16, 0.12, oG],
    [-1.22, 0.65, -0.02, 0.4, 0.36, creamLt, -0.32, 0.06, -0.1, clG],
    [0.08, 0.66, 0.02, 0.44, 0.4, oat, -0.28, -0.04, 0.08, oG],
    [1.18, 0.66, 0.0, 0.44, 0.4, creamLt, -0.3, -0.08, -0.12, clG],
    [1.56, 0.68, 0.06, 0.46, 0.42, taupeLt, -0.25, -0.16, 0.1, tlG],
  ];
  for (const [px, py, pz, pw, ph, hex, rx, ry, rz, g] of pillows) {
    p.box(pw, ph, 0.13, px, py, pz, hex, { rx, ry, rz, ...g });
    p.box(pw * 0.82, ph * 0.78, 0.08, px, py, pz - 0.05, hex, { rx, ry, rz, ...g });
  }
  // Prominent chunky-knit draped throw blanket hugging the left-side backrest & arm (matches photo!).
  // (Sofa is rotated ry = Math.PI, so local -x sits on the east/near side toward the doorway!)
  p.box(1.18, 0.08, 0.36, -0.78, 0.99, d / 2 - 0.26, oat, { rx: -0.08, ...oG });
  p.box(1.08, 0.44, 0.08, -0.78, 0.74, d / 2 - 0.43, oat, { rx: -0.22, ...oG });
  p.box(0.96, 0.07, 0.56, -0.82, 0.53, -0.14, oat, { rz: 0.04, ...oG });
  p.box(0.64, 0.22, 0.07, -0.92, 0.4, -d / 2 + 0.01, oat, { rx: 0.12, ...oG });
  // Second folded knit throw casually draped over the far-right backrest crest.
  p.box(0.86, 0.07, 0.32, 1.05, 0.98, d / 2 - 0.26, creamDk, { rx: -0.08, ...cdG });
  p.box(0.78, 0.34, 0.07, 1.05, 0.78, d / 2 - 0.42, creamDk, { rx: -0.22, ...cdG });
  p.solid(w + 0.02, 0.72, d + 0.02, 0, 0.36, 0);
}

/** Matching oversized plush cream ottoman with rounded pillow-top and solid collider. */
function plushOttoman(p, w, d, col) {
  const { cream, creamLt, creamDk, cG, clG, cdG } = col;
  for (const fx of [-w / 2 + 0.1, w / 2 - 0.1]) {
    for (const fz of [-d / 2 + 0.1, d / 2 - 0.1]) p.box(0.06, 0.05, 0.06, fx, 0.025, fz, "#2c231b", { glow: 0.05 });
  }
  p.box(w, 0.22, d, 0, 0.16, 0, creamDk, cdG);
  p.box(w - 0.02, 0.14, d - 0.02, 0, 0.33, 0, cream, cG);
  p.box(w - 0.1, 0.06, d - 0.1, 0, 0.42, 0, creamLt, clG);
  p.cyl(0.14, 0.14, w - 0.04, 0, 0.35, -d / 2 + 0.02, creamLt, { rz: Math.PI / 2, ...clG, tess: 8 });
  p.cyl(0.14, 0.14, w - 0.04, 0, 0.35, d / 2 - 0.02, creamLt, { rz: Math.PI / 2, ...clG, tess: 8 });
  p.solid(w, 0.44, d, 0, 0.22, 0);
}

function theater(r, api) {
  const { S, ctx, sbox, box, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const { starMat, screenMat } = theaterMaterials(ctx.scene);

  // Inner room faces (movie is x: -13.6..-5.0, z: -7.0..0.0, h: 3.4, wall half-thickness 0.08).
  const wx0 = r.x0 + 0.14; // -13.46 (visible west cladding face)
  const wx1 = r.x1 - 0.14; // -5.14  (visible east cladding face)
  const wz0 = r.z0 + 0.14; // -6.86  (visible south cladding face; doorway x = -6.80..-5.60 stays open!)
  const wz1 = r.z1 - 0.14; // -0.14  (visible north cladding face — giant movie screen wall)
  const inW = wx1 - wx0;   // 8.32
  const inD = wz1 - wz0;   // 6.72
  const cx = (wx0 + wx1) / 2; // -9.30
  const cz = (wz0 + wz1) / 2; // -3.50
  const soffY = 3.0;       // bottom of outer ceiling soffit

  // Warm quiet-luxury honey-taupe, toasted-beige, and golden-brass palette (balanced subtle glow
  // keeps vertical paneling warm while preventing horizontal cream surfaces from blowing out).
  const col = {
    taupe: "#826649",
    taupeLt: "#9d805f",
    taupeMd: "#695038",
    taupeDk: "#4d3a27",
    soffit: "#6f553b",
    espresso: "#241b13",
    bezel: "#121110",
    cream: "#b29b7d",
    creamLt: "#bfa98c",
    creamDk: "#947e62",
    oat: "#9e8769",
    brass: "#d4af64",
    brassDk: "#9c7b3a",
    cove: "#ffd47e",
    bulb: "#ffefc4",
    tG: { glow: 0.1 },
    tlG: { glow: 0.13 },
    tmG: { glow: 0.08 },
    tdG: { glow: 0.06 },
    sfG: { glow: 0.1 },
    esG: { glow: 0.05 },
    cG: { glow: 0 },
    clG: { glow: 0 },
    cdG: { glow: 0 },
    oG: { glow: 0 },
  };
  const { taupe, taupeLt, taupeMd, taupeDk, soffit, bezel, cream, creamLt, creamDk, brassDk, cove, bulb } = col;
  const { tG, tlG, tmG, tdG, sfG, cG, clG, cdG } = col;

  // Crisp recessed picture-frame molding helper (shortened vertical bars avoid corner z-fighting).
  const panelFrame = (w, h, px, py, pz, dir, hex = taupeLt, o = tlG) => {
    const t = 0.036;
    const d = 0.022;
    const vh = Math.max(0.02, h - t);
    if (dir === "z") {
      S.box(w, t, d, px, py + h / 2, pz, hex, o);
      S.box(w, t, d, px, py - h / 2, pz, hex, o);
      S.box(t, vh, d, px - w / 2 + t / 2, py, pz, hex, o);
      S.box(t, vh, d, px + w / 2 - t / 2, py, pz, hex, o);
    } else {
      S.box(d, t, w, px, py + h / 2, pz, hex, o);
      S.box(d, t, w, px, py - h / 2, pz, hex, o);
      S.box(d, vh, t, px, py, pz - w / 2 + t / 2, hex, o);
      S.box(d, vh, t, px, py, pz + w / 2 - t / 2, hex, o);
    }
  };

  // --- 1. Starry recessed tray/cove ceiling with tiered molding & glowing warm LED perimeter ---
  const soffW = 0.84;
  const tx0 = wx0 + soffW; // -12.62
  const tx1 = wx1 - soffW; // -5.98
  const tz0 = wz0 + soffW; // -6.02
  const tz1 = wz1 - soffW; // -0.98
  const tw = tx1 - tx0;    // 6.64
  const td = tz1 - tz0;    // 5.04
  const soffH = 0.4;
  // Four outer ceiling soffit slabs surrounding the recessed star tray.
  S.box(inW + 0.12, soffH, soffW, cx, y + soffY + soffH / 2, wz0 + soffW / 2, soffit, sfG);
  S.box(inW + 0.12, soffH, soffW, cx, y + soffY + soffH / 2, wz1 - soffW / 2, soffit, sfG);
  S.box(soffW, soffH, td, wx0 + soffW / 2, y + soffY + soffH / 2, cz, soffit, sfG);
  S.box(soffW, soffH, td, wx1 - soffW / 2, y + soffY + soffH / 2, cz, soffit, sfG);
  // Helper for rectangular ring bands around the tray opening.
  const trayRing = (inset, thick, yBot, h, hex, o) => {
    const rw = tw - inset * 2;
    const rd = td - inset * 2;
    const yc = y + yBot + h / 2;
    S.box(rw + thick * 2, h, thick, cx, yc, tz0 + inset + thick / 2, hex, o);
    S.box(rw + thick * 2, h, thick, cx, yc, tz1 - inset - thick / 2, hex, o);
    S.box(thick, h, rd, tx0 + inset + thick / 2, yc, cz, hex, o);
    S.box(thick, h, rd, tx1 - inset - thick / 2, yc, cz, hex, o);
  };
  // Stepped crown tiers climbing up into the tray + double warm LED cove glow strips.
  trayRing(0.0, 0.08, 3.0, 0.1, taupeLt, tlG);
  trayRing(0.06, 0.04, 3.09, 0.036, cove, { glow: 1.0 });
  trayRing(0.08, 0.1, 3.11, 0.11, taupe, tG);
  trayRing(0.16, 0.05, 3.21, 0.048, cove, { glow: 1.0 });
  trayRing(0.19, 0.1, 3.23, 0.014, "#ffd27a", { alpha: 0.14, glow: 0.85 });
  trayRing(0.18, 0.06, 3.24, 0.06, taupeDk, tdG);
  // Starry night ceiling panel (non-tiling DynamicTexture with warm golden edge bounce + stars).
  S.box(tw - 0.32, 0.04, td - 0.32, cx, y + 3.3, cz, null, { material: starMat });
  // Subtle real 3D glowing pinpoint star beads at deterministic positions for crisp parallax sparkle.
  const sRand = F.seeded(7731);
  const starCount = low ? 10 : 22;
  for (let i = 0; i < starCount; i += 1) {
    const sx = tx0 + 0.38 + sRand() * (tw - 0.76);
    const sz = tz0 + 0.38 + sRand() * (td - 0.76);
    const big = i % 5 === 0;
    S.ball(big ? 0.038 : 0.02, sx, y + 3.274, sz, big ? "#ffffff" : bulb, { glow: 1.0, seg: 4 });
    if (big && !low) S.cyl(0.11, 0.11, 0.004, sx, y + 3.276, sz, "#fff3d4", { alpha: 0.24, glow: 1.0, tess: 10 });
  }
  // Recessed pinhole downlights spaced evenly around the outer soffit underside.
  const downlight = (dx, dz) => {
    S.cyl(0.1, 0.1, 0.012, dx, y + soffY - 0.004, dz, taupeDk, { tess: 10 });
    S.cyl(0.065, 0.065, 0.014, dx, y + soffY - 0.008, dz, bulb, { glow: 1.0, tess: 10 });
  };
  for (const dx of [-12.0, -10.2, -8.4, -6.6]) {
    downlight(dx, wz0 + soffW * 0.5);
    downlight(dx, wz1 - soffW * 0.5);
  }
  for (const dz of [-5.2, -3.5, -1.8]) {
    downlight(wx0 + soffW * 0.5, dz);
    downlight(wx1 - soffW * 0.5, dz);
  }
  // Stepped wall crown molding around all four walls meeting the soffit.
  for (const [hy, hh, d, hex, o] of [[2.96, 0.08, 0.12, taupeLt, tlG], [2.89, 0.06, 0.07, taupeDk, tdG]]) {
    S.box(inW + 0.06, hh, d, cx, y + hy, wz0 + d / 2, hex, o);
    S.box(inW + 0.06, hh, d, cx, y + hy, wz1 - d / 2, hex, o);
    S.box(d, hh, inD + 0.06, wx0 + d / 2, y + hy, cz, hex, o);
    S.box(d, hh, inD + 0.06, wx1 - d / 2, y + hy, cz, hex, o);
  }

  // --- 2. North wall (z = 0, inner face wz1 = -0.14): giant framed cinema screen & two-tier stage ---
  S.box(inW + 0.12, soffY + 0.04, 0.06, cx, y + soffY / 2, wz1 + 0.03, taupe, tG);
  S.box(inW + 0.08, 0.14, 0.03, cx, y + 0.07, wz1 - 0.015, taupeDk, tdG);
  // Flanking grand pilasters & header beam framing the giant cinema screen.
  for (const px of [-12.22, -6.38]) {
    S.box(0.4, soffY - 0.08, 0.12, px, y + (soffY - 0.08) / 2, wz1 - 0.05, taupeLt, tlG);
    S.box(0.46, 0.14, 0.16, px, y + 2.78, wz1 - 0.06, taupeLt, tlG);
    panelFrame(0.24, 2.08, px, y + 1.56, wz1 - 0.115, "z", taupeDk, tdG);
    theaterSconce(spot(api, px, wz1 - 0.11, 0, r), 1.66);
  }
  S.box(6.28, 0.18, 0.13, cx, y + 2.76, wz1 - 0.055, taupeLt, tlG);
  S.box(5.46, 2.18, 0.04, cx, y + 1.56, wz1 - 0.02, taupeDk, tdG);
  // Outer-left and outer-right paneled wall bays beside the screen pilasters.
  for (const bx of [-12.94, -5.66]) {
    S.box(0.96, 0.06, 0.03, bx, y + 0.92, wz1 - 0.015, taupeLt, tlG);
    panelFrame(0.68, 0.56, bx, y + 0.52, wz1 - 0.01, "z");
    panelFrame(0.68, 1.56, bx, y + 1.88, wz1 - 0.01, "z");
  }
  // Sleek recessed matte-black bezel frame + glowing cinema screen.
  const sw = 4.96;
  const sh = 1.78;
  const sy = 1.56;
  const bt = 0.15;
  S.box(sw + bt * 2, bt, 0.08, cx, y + sy + sh / 2 + bt / 2, wz1 - 0.06, bezel, { glow: 0.04 });
  S.box(sw + bt * 2, bt, 0.08, cx, y + sy - sh / 2 - bt / 2, wz1 - 0.06, bezel, { glow: 0.04 });
  S.box(bt, sh, 0.08, cx - sw / 2 - bt / 2, y + sy, wz1 - 0.06, bezel, { glow: 0.04 });
  S.box(bt, sh, 0.08, cx + sw / 2 + bt / 2, y + sy, wz1 - 0.06, bezel, { glow: 0.04 });
  S.box(sw, sh, 0.02, cx, y + sy, wz1 - 0.055, null, { material: screenMat });

  // Two-tier plush cream upholstered stage/riser directly under the screen (matches photo!).
  const stW = inW - 0.08; // 8.24
  // Upper tier (z = -0.14 .. -0.98, y = 0..0.40).
  S.box(stW, 0.34, 0.84, cx, y + 0.17, wz1 - 0.42, creamDk, cdG);
  S.box(stW, 0.07, 0.86, cx, y + 0.37, wz1 - 0.43, creamLt, clG);
  S.cyl(0.08, 0.08, stW, cx, y + 0.37, wz1 - 0.85, creamLt, { rz: Math.PI / 2, ...clG, tess: 8 });
  S.box(stW - 0.16, 0.022, 0.022, cx, y + 0.32, wz1 - 0.845, cove, { glow: 0.48 });
  box(cx, y + 0.2, wz1 - 0.42, stW, 0.4, 0.84);
  // Lower tier (z = -0.98 .. -1.64, y = 0..0.20).
  S.box(stW, 0.14, 0.66, cx, y + 0.07, wz1 - 1.31, creamDk, cdG);
  S.box(stW, 0.065, 0.68, cx, y + 0.17, wz1 - 1.32, cream, cG);
  S.cyl(0.07, 0.07, stW, cx, y + 0.17, wz1 - 1.65, creamLt, { rz: Math.PI / 2, ...clG, tess: 8 });
  // Warm under-lip LED strip along the bottom of the lower step + soft floor glow wash.
  S.box(stW - 0.08, 0.026, 0.028, cx, y + 0.02, wz1 - 1.645, cove, { glow: 0.78 });
  S.box(stW - 0.12, 0.008, 0.26, cx, y + 0.008, wz1 - 1.77, "#ffd98e", { alpha: 0.15, glow: 0.6 });
  // 6 tiny square brass-framed recessed step lights along the lower riser face.
  for (let i = 0; i < 6; i += 1) {
    const lx = cx - 3.3 + i * 1.32;
    S.box(0.11, 0.08, 0.016, lx, y + 0.095, wz1 - 1.648, brassDk, { glow: 0.18 });
    S.box(0.068, 0.044, 0.02, lx, y + 0.095, wz1 - 1.652, bulb, { glow: 1.0 });
  }
  box(cx, y + 0.1, wz1 - 1.31, stW, 0.2, 0.66);
  // Minimal dark glass bottle & tiny cream candle votive on the far-left end of the upper stage.
  S.cyl(0.06, 0.09, 0.26, wx0 + 0.42, y + 0.53, wz1 - 0.52, "#2f2a24", { glow: 0.06, tess: 10 });
  S.cyl(0.03, 0.03, 0.1, wx0 + 0.42, y + 0.71, wz1 - 0.52, "#2f2a24", { glow: 0.06, tess: 8 });
  S.cyl(0.07, 0.07, 0.09, wx0 + 0.58, y + 0.45, wz1 - 0.46, creamLt, { glow: 0.35, tess: 10 });

  // --- 3. West wall (x = -13.6, inner face wx0 = -13.46): credenza, 2 sconces & arched door ---
  S.box(0.06, soffY + 0.04, inD + 0.12, wx0 - 0.03, y + soffY / 2, cz, taupe, tG);
  // Split baseboard & chair rail around the decorative arched door (z = -3.30 .. -2.10).
  for (const [zA, zB] of [[wz0, -3.3], [-2.1, wz1]]) {
    S.box(0.03, 0.14, zB - zA, wx0 + 0.015, y + 0.07, (zA + zB) / 2, taupeDk, tdG);
    S.box(0.03, 0.06, zB - zA, wx0 + 0.015, y + 0.92, (zA + zB) / 2, taupeLt, tlG);
  }
  // Vertical pilasters separating the credenza bay, arched door, and screen-corner bay.
  for (const pz of [-6.76, -5.12, -3.44, -1.96, -0.24]) {
    S.box(0.05, soffY - 0.12, 0.12, wx0 + 0.025, y + (soffY - 0.12) / 2, pz, taupeLt, tlG);
  }
  // Built-in low taupe credenza cabinet (z = -6.68 .. -3.56) with marble countertop & 4 panel doors.
  const credZ = -5.12;
  const credL = 3.12;
  S.box(0.42, 0.08, credL - 0.06, wx0 + 0.21, y + 0.04, credZ, taupeDk, tdG);
  S.box(0.46, 0.7, credL, wx0 + 0.23, y + 0.43, credZ, taupeMd, tmG);
  sbox(0.52, 0.045, credL + 0.06, wx0 + 0.26, y + 0.805, credZ, { kind: "marble", hex: "#dfd4c2", alt: "#b5a48e", size: 2.2 });
  for (let i = 0; i < 4; i += 1) {
    const dz = credZ - credL / 2 + (credL * (i + 0.5)) / 4;
    panelFrame(0.62, 0.54, wx0 + 0.465, y + 0.43, dz, "x", taupeLt, tlG);
    S.ball(0.032, wx0 + 0.485, y + 0.43, dz + (i % 2 === 0 ? 0.22 : -0.22), col.brass, { glow: 0.28, seg: 6 });
  }
  box(wx0 + 0.26, y + 0.41, credZ, 0.52, 0.82, credL + 0.06);
  // Two symmetrical upper picture-frame panels & matching brass/cream wall sconces above the credenza.
  for (const sz of [-5.94, -4.3]) {
    panelFrame(1.26, 1.56, wx0 + 0.015, y + 1.88, sz, "x");
    theaterSconce(spot(api, wx0 + 0.01, sz, -Math.PI / 2, r), 1.88);
  }
  // Decorative recessed arched dark-paneled door accent (z = -2.70, between credenza and screen corner).
  theaterArchedDoor(S, wx0, y, -2.7, col);
  // Far-right screen-corner bay (z = -1.10) with lower/upper panels & compact black wall-mounted AV box.
  panelFrame(1.26, 0.56, wx0 + 0.015, y + 0.52, -1.1, "x");
  panelFrame(1.26, 1.56, wx0 + 0.015, y + 1.88, -1.1, "x");
  S.box(0.18, 0.14, 0.34, wx0 + 0.11, y + 1.68, -1.24, "#1a1918", { glow: 0.05 });
  S.box(0.02, 0.025, 0.025, wx0 + 0.205, y + 1.66, -1.14, "#ffd27a", { glow: 0.9 });

  // --- 4. East wall (x = -5.0, inner face wx1 = -5.14): symmetrical paneled bays & 2 sconces ---
  S.box(0.06, soffY + 0.04, inD + 0.12, wx1 + 0.03, y + soffY / 2, cz, taupe, tG);
  S.box(0.03, 0.14, inD + 0.08, wx1 - 0.015, y + 0.07, cz, taupeDk, tdG);
  S.box(0.03, 0.06, inD + 0.08, wx1 - 0.015, y + 0.92, cz, taupeLt, tlG);
  for (const pz of [-6.76, -5.12, -3.5, -1.88, -0.24]) {
    S.box(0.05, soffY - 0.12, 0.12, wx1 - 0.025, y + (soffY - 0.12) / 2, pz, taupeLt, tlG);
  }
  for (const [bz, hasSconce] of [[-5.94, false], [-4.31, true], [-2.69, true], [-1.06, false]]) {
    panelFrame(1.26, 0.56, wx1 - 0.015, y + 0.52, bz, "x");
    panelFrame(1.26, 1.56, wx1 - 0.015, y + 1.88, bz, "x");
    if (hasSconce) theaterSconce(spot(api, wx1 - 0.01, bz, Math.PI / 2, r), 1.88);
  }

  // --- 5. South wall (z = -7.0, inner face wz0 = -6.86): paneled wall + clear entrance doorway ---
  // Entrance doorway x = -6.80..-5.60, y = 0..2.10 stays 100% open and unobstructed!
  const doorL = -6.8;
  const doorR = -5.6;
  const doorC = -6.2;
  const doorH = 2.1;
  // Main wall cladding left of doorway, narrow strip right of doorway, and header above doorway.
  const leftW = doorL - wx0; // 6.66
  S.box(leftW + 0.06, soffY + 0.04, 0.06, (wx0 + doorL) / 2, y + soffY / 2, wz0 - 0.03, taupe, tG);
  S.box(leftW, 0.14, 0.03, (wx0 + doorL) / 2, y + 0.07, wz0 + 0.015, taupeDk, tdG);
  S.box(leftW, 0.06, 0.03, (wx0 + doorL) / 2, y + 0.92, wz0 + 0.015, taupeLt, tlG);
  const rightW = wx1 - doorR; // 0.46
  S.box(rightW + 0.06, soffY + 0.04, 0.06, (doorR + wx1) / 2, y + soffY / 2, wz0 - 0.03, taupe, tG);
  S.box(rightW, 0.14, 0.03, (doorR + wx1) / 2, y + 0.07, wz0 + 0.015, taupeDk, tdG);
  S.box(doorR - doorL + 0.04, soffY - doorH + 0.04, 0.06, doorC, y + (doorH + soffY) / 2, wz0 - 0.03, taupe, tG);
  // Warm taupe doorway casing trim (strictly outside x = -6.80..-5.60 and above y = 2.10).
  S.box(0.11, doorH, 0.08, doorL - 0.055, y + doorH / 2, wz0 + 0.01, taupeLt, tlG);
  S.box(0.11, doorH, 0.08, doorR + 0.055, y + doorH / 2, wz0 + 0.01, taupeLt, tlG);
  S.box(doorR - doorL + 0.24, 0.12, 0.09, doorC, y + doorH + 0.06, wz0 + 0.015, taupeLt, tlG);
  // 3 symmetrical paneled bays on the south wall behind the sofa + center sconce.
  for (const px of [-13.36, -11.2, -9.04, -6.92]) {
    S.box(0.12, soffY - 0.12, 0.05, px, y + (soffY - 0.12) / 2, wz0 + 0.025, taupeLt, tlG);
  }
  for (const [bx, hasSconce] of [[-12.28, false], [-10.12, true], [-7.98, false]]) {
    panelFrame(1.68, 0.56, bx, y + 0.52, wz0 + 0.015, "z");
    panelFrame(1.68, 1.56, bx, y + 1.88, wz0 + 0.015, "z");
    if (hasSconce) theaterSconce(spot(api, bx, wz0 + 0.01, Math.PI, r), 1.88);
  }
  // Compact sleek ceiling-mounted cinema projector tucked high above the seating center.
  const projZ = wz0 + 0.52;
  S.cyl(0.05, 0.05, 0.26, cx, y + soffY - 0.13, projZ, "#22201e", { tess: 8 });
  S.box(0.52, 0.16, 0.42, cx, y + soffY - 0.3, projZ, "#1e1c1a", { glow: 0.05 });
  S.cyl(0.09, 0.09, 0.04, cx, y + soffY - 0.3, projZ + 0.22, "#d8ebff", { rx: Math.PI / 2, glow: 0.85, tess: 12 });

  // --- 6. Ultra-plush cream theater sofa, 3 matching ottomans & marble side tray table ---
  // Centered at x = -9.85, leaving a generous 2.5 m wide walkway from the doorway (x = -6.2, z = -7).
  const tSofa = spot(api, -9.85, -4.95, Math.PI, r);
  plushTheaterSofa(tSofa, col);
  for (const sx of [-1.25, 0, 1.25]) tSofa.spot("sit", sx, 0.02, -0.1, { exit: [sx, -0.95], reach: 1.7 });
  plushOttoman(spot(api, -11.35, -3.62, 0, r), 1.16, 0.84, col);
  plushOttoman(spot(api, -9.48, -3.62, 0, r), 1.16, 0.84, col);
  plushOttoman(spot(api, -8.23, -3.62, 0, r), 1.16, 0.84, col);
  // Small cream marble-topped tray table nestled between the left and center ottomans (matches photo!).
  const tbl = spot(api, -10.41, -3.76, 0, r);
  tbl.box(0.46, 0.38, 0.54, 0, 0.19, 0, taupeDk, tdG);
  tbl.box(0.52, 0.036, 0.6, 0, 0.398, 0, creamLt, clG);
  tbl.box(0.32, 0.025, 0.22, 0, 0.425, 0.06, creamDk, cdG);
  tbl.solid(0.52, 0.44, 0.6, 0, 0.22, 0);

  // Plush carpet floor stays naturally lit from the room's carpet finish (no washed-out glow overlay).

  r.occ.push(
    [wx0, wz1 - 1.7, wx1, wz1],       // two-tier stage
    [wx0, -6.75, wx0 + 0.58, -3.48],  // west credenza
    [-12.15, -5.6, -7.55, -3.15],     // sofa + ottomans + tray table
  );
  return true;
}

/** The big glass gym at the back of the yard. Its doorway faces the house on the z0 side. */
const GYM = { x0: -25.5, x1: -5.5, z0: 27, z1: 39, h: 4.8, door: -15, doorW: 3.6 };

function gym(r, api) {
  const { K, box, sbox } = api;
  const y = r.y;
  // Out the kitchen door, round the left of the pool, and in through the gym's wide doorway.
  rockPath(r, api, [[-7.1, 12.15], [-7.3, 15], [-8.4, 18.2], [-10.4, 21], [-12.9, 23.4], [-14.6, 25.4], [GYM.door, 26.9]]);
  const { x0, x1, z0, z1, h: H } = GYM;
  const W = x1 - x0;
  const D = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const dl = GYM.door - GYM.doorW / 2;
  const dr = GYM.door + GYM.doorW / 2;
  const black = "#1a1c20";
  const glassHex = "#d5e6ee";
  r.occ.push([x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3]);
  sbox(W, 0.04, D, cx, y + 0.02, cz, { kind: "wood", hex: "#c9a27a", alt: "#000" });

  // Glass on the front and both sides, a solid back wall for the mirror, a flat roof.
  const mullions = (axis, line, a, b) => {
    const n = Math.max(1, Math.round((b - a) / 2.4));
    for (let i = 0; i <= n; i += 1) {
      const t = a + ((b - a) * i) / n;
      if (axis === "x") K.box(0.1, H, 0.1, t, y + H / 2, line, black);
      else K.box(0.1, H, 0.1, line, y + H / 2, t, black);
    }
    for (const hy of [0.06, H - 0.06]) {
      if (axis === "x") K.box(b - a, 0.12, 0.12, (a + b) / 2, y + hy, line, black);
      else K.box(0.12, 0.12, b - a, line, y + hy, (a + b) / 2, black);
    }
  };
  for (const [a, b] of [[x0, dl], [dr, x1]]) {
    K.box(b - a, H, 0.04, (a + b) / 2, y + H / 2, z0, glassHex, { alpha: 0.28 });
    box((a + b) / 2, y + H / 2, z0, b - a, H, 0.2);
    mullions("x", z0, a, b);
  }
  K.box(GYM.doorW, H - 3.1, 0.04, GYM.door, y + (H + 3.1) / 2, z0, glassHex, { alpha: 0.28 });
  K.box(GYM.doorW, 0.12, 0.12, GYM.door, y + 3.1, z0, black);
  K.box(GYM.doorW, 0.12, 0.12, GYM.door, y + H - 0.06, z0, black);
  box(GYM.door, y + (H + 3.1) / 2, z0, GYM.doorW, H - 3.1, 0.2);
  for (const x of [x0, x1]) {
    K.box(0.04, H, D, x, y + H / 2, cz, glassHex, { alpha: 0.28 });
    box(x, y + H / 2, cz, 0.2, H, D);
    mullions("z", x, z0, z1);
  }
  K.box(W + 0.1, H, 0.2, cx, y + H / 2, z1, CREAM);
  box(cx, y + H / 2, z1, W, H, 0.2);
  K.box(W + 0.8, 0.3, D + 0.8, cx, y + H + 0.15, cz, CREAM);
  K.box(W + 0.84, 0.12, D + 0.84, cx, y + H + 0.04, cz, black);
  box(cx, y + H + 0.15, cz, W, 0.3, D);
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      K.box(2.6, 0.06, 0.4, x0 + (W * (i + 0.5)) / 4, y + H - 0.08, z0 + (D * (j + 0.5)) / 3, "#fff6e0", { glow: 1 });
    }
  }
  // A glowing dumbbell over the doorway.
  const sign = "#ffd23f";
  K.box(1.1, 0.1, 0.1, GYM.door, y + H - 0.6, z0 - 0.12, sign, { glow: 0.8 });
  for (const s of [-1, 1]) {
    K.box(0.14, 0.5, 0.14, GYM.door + s * 0.5, y + H - 0.6, z0 - 0.12, sign, { glow: 0.8 });
    K.box(0.12, 0.34, 0.12, GYM.door + s * 0.66, y + H - 0.6, z0 - 0.12, sign, { glow: 0.8 });
  }

  // Mirror wall and a big clock on the back wall.
  K.box(W - 1.0, 2.4, 0.03, cx, y + 1.55, z1 - 0.12, "#d9eef7", { glow: 0.15 });
  K.box(W - 0.9, 0.08, 0.05, cx, y + 2.78, z1 - 0.12, black);
  K.cyl(0.7, 0.7, 0.04, cx, y + 3.7, z1 - 0.12, "#f4f1ea", { rx: Math.PI / 2, tess: 20 });
  K.ring(0.72, 0.05, cx, y + 3.7, z1 - 0.14, black, { rx: Math.PI / 2 });
  K.box(0.03, 0.22, 0.02, cx, y + 3.78, z1 - 0.15, black);
  K.box(0.16, 0.03, 0.02, cx + 0.07, y + 3.7, z1 - 0.15, black);

  // Cardio on the left: a row of treadmills looking out at the pool, bikes and ellipticals behind.
  const rowX = [-24.3, -22.8, -21.3, -19.8, -18.3];
  for (const x of rowX) F.treadmill(spot(api, x, 29.4, 0, r));
  rowX.forEach((x, i) => (i % 2 ? bike : elliptical)(spot(api, x, 32.2, 0, r)));

  // Stretch corner at the back left: mats and big bouncy balls.
  ["#7dcea0", "#9b8cff", "#ff8fab", "#5bc0eb"].forEach((hex, i) => {
    const mx = -24.2 + i * 1.05;
    K.box(0.7, 0.012, 1.8, mx, y + 0.05, 36.6, hex);
    api.ctx.spot?.({ kind: "stretch", x: mx, y: y + 0.056, z: 36.6, heading: Math.PI, exitX: mx, exitY: y + 0.05, exitZ: 35.4, reach: 1.35, floorY: y + 0.05 });
  });
  for (const [x, z, hex] of [[-19.6, 35.4, "#ff6b6b"], [-18.6, 36.7, "#5bc0eb"], [-19.8, 37.9, "#ffd23f"]]) {
    K.ball(0.65, x, y + 0.37, z, hex, { seg: 12 });
    box(x, y + 0.37, z, 0.55, 0.65, 0.55);
    api.ctx.spot?.({ kind: "ball", x, y: y + 0.16, z, heading: Math.PI, exitX: x, exitY: y + 0.05, exitZ: z - 0.85, reach: 1.35, floorY: y + 0.05 });
  }

  // Weights on the right: rubber floor, dumbbell racks at the mirror, benches, a squat rack.
  K.box(7.4, 0.012, D - 0.4, -9.4, y + 0.046, cz, "#2b2d33");
  for (const x of [-11.9, -10.3, -8.7]) F.weights(spot(api, x, 38.5, 0, r));
  for (const x of [-11.9, -10.1]) bench(spot(api, x, 35.6, 0, r));
  bench(spot(api, -7.6, 35.4, 0, r), true);
  powerRack(spot(api, -11, 31.2, 0, r));
  const bag = spot(api, -7.2, 29.6, 0, r);
  bag.cyl(0.03, 0.03, H - 1.98, 0, (H + 1.98) / 2, 0, "#9aa0a8", { tess: 5 });
  bag.cyl(0.46, 0.46, 1.15, 0, 1.4, 0, "#c8102e", { tess: 14 });
  bag.cyl(0.48, 0.48, 0.06, 0, 1.97, 0, black, { tess: 14 });
  bag.solid(0.5, 1.2, 0.5, 0, 1.4, 0);
  bag.spot("bag", 0, 0.05, 0.78, { exit: [0, 1.15], reach: 1.55 });
  ["#ff6b6b", "#ffd23f", "#7dcea0", "#5bc0eb", "#9b8cff", "#2a2c31"].forEach((hex, i) => {
    const d = 0.2 + i * 0.025;
    const z = 31 + i * 0.5;
    K.ball(d, -6.1, y + 0.05 + d * 0.45, z, hex, { seg: 8 });
    K.ring(d * 0.6, 0.035, -6.1, y + 0.05 + d * 0.95, z, black, { rx: Math.PI / 2, ry: Math.PI / 2 });
  });
  box(-6.1, y + 0.2, 32.25, 0.4, 0.4, 3);
  const cool = spot(api, -6.1, 27.7, 0, r);
  cool.box(0.36, 1.0, 0.36, 0, 0.5, 0, "#f4f1ea");
  cool.cyl(0.3, 0.3, 0.42, 0, 1.22, 0, "#7fc8ff", { alpha: 0.6, tess: 12 });
  cool.box(0.1, 0.06, 0.04, 0, 0.8, -0.19, "#3a6bd6");
  cool.solid(0.4, 1.4, 0.4, 0, 0.7, 0);

  for (const [x, z, kind] of [[-24.9, 38.4, "palm"], [-6.1, 38.4, "palm"], [-17.4, 27.6, "fiddle"], [-12.6, 27.6, "fiddle"], [-24.9, 27.6, "bird"]]) {
    F.plantPot(spot(api, x, z, 0, r), 0, 0, kind);
  }
}

/**
 * Stepping stones along `pts`: flat grey rocks in a gravel bed, with boulders off to the sides.
 * Rock tops stay under 7 cm so nobody trips; the floor underneath does the walking.
 */
function rockPath(r, api, pts) {
  const { K, box, low } = api;
  const y = r.y;
  const rand = F.seeded(5150);
  const greys = ["#9a978f", "#8b8984", "#a9a59c", "#807e79", "#b3afa6"];
  const gravel = "#c2bdb2";
  const steps = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len;
    const uz = (bz - az) / len;
    K.box(1.8, 0.012, len, (ax + bx) / 2, y + 0.006, (az + bz) / 2, gravel, { ry: Math.atan2(ux, uz) });
    K.cyl(1.8, 1.8, 0.012, bx, y + 0.006, bz, gravel, { tess: 16 });
    r.occ.push([Math.min(ax, bx) - 1, Math.min(az, bz) - 1, Math.max(ax, bx) + 1, Math.max(az, bz) + 1]);
    steps.push({ ax, az, ux, uz, len, from: total });
    total += len;
  }
  const at = (s) => {
    const seg = steps.find((g) => s <= g.from + g.len) ?? steps[steps.length - 1];
    const t = s - seg.from;
    return { x: seg.ax + seg.ux * t, z: seg.az + seg.uz * t, ux: seg.ux, uz: seg.uz };
  };
  let k = 0;
  for (let s = 0.35; s < total; s += 0.5, k += 1) {
    const p = at(s);
    const side = (k % 2 ? 1 : -1) * (0.22 + rand() * 0.08);
    const d = 0.62 + rand() * 0.3;
    K.ball(d, p.x - p.uz * side, y, p.z + p.ux * side, greys[Math.floor(rand() * greys.length)], {
      sy: 0.13 / d, sz: 0.72 + rand() * 0.3, ry: rand() * Math.PI, seg: low ? 5 : 7,
    });
  }
  for (let i = 0; i < (low ? 24 : 70); i += 1) {
    const p = at(rand() * total);
    const off = (rand() - 0.5) * 1.6;
    const d = 0.06 + rand() * 0.08;
    K.ball(d, p.x - p.uz * off, y + 0.012, p.z + p.ux * off, i % 3 ? "#d6d1c6" : "#9a978f", { sy: 0.6, seg: 4 });
  }
  let flip = 1;
  for (let s = 2.2; s < total - 1.5; s += 2.6, flip = -flip) {
    const p = at(s);
    const off = flip * (1.35 + rand() * 0.3);
    const x = p.x - p.uz * off;
    const z = p.z + p.ux * off;
    const d = 0.6 + rand() * 0.4;
    K.ball(d, x, y + d * 0.18, z, greys[Math.floor(rand() * greys.length)], { sy: 0.6, sz: 0.85, ry: rand() * Math.PI, seg: 6 });
    K.ball(0.3, x + d * 0.45, y + 0.08, z + 0.1, "#4e9a52", { sy: 0.6, seg: 5 });
    box(x, y + d * 0.24, z, d * 0.75, d * 0.48, d * 0.75);
  }
}

function bike(p) {
  const steel = "#3a3d44";
  p.box(0.42, 0.08, 1.1, 0, 0.04, 0, "#2a2c31");
  p.cyl(0.5, 0.5, 0.1, 0, 0.36, -0.32, steel, { rz: Math.PI / 2, tess: 14 });
  p.box(0.08, 0.8, 0.08, 0, 0.45, 0.22, steel, { rx: -0.25 });
  p.box(0.3, 0.08, 0.36, 0, 0.88, 0.32, "#111216");
  p.box(0.08, 0.9, 0.08, 0, 0.55, -0.38, steel, { rx: 0.2 });
  p.box(0.5, 0.05, 0.08, 0, 1.0, -0.5, "#2a2c31");
  p.box(0.26, 0.16, 0.03, 0, 1.08, -0.44, "#59f3ff", { glow: 0.6, rx: -0.5 });
  p.solid(0.5, 1.1, 1.1, 0, 0.55, 0);
  p.spot("bike", 0, 0.45, 0.25, { exit: [0.75, 0.2], reach: 1.55 });
}

/** A flat bench; `press` adds the uprights and a loaded bar at the head end (-z). */
function bench(p, press = false) {
  p.box(0.32, 0.1, 1.25, 0, 0.45, 0, "#1d1f24");
  for (const z of [-0.5, 0.5]) p.box(0.36, 0.4, 0.06, 0, 0.2, z, "#9aa0a8");
  if (press) {
    for (const x of [-0.55, 0.55]) p.box(0.07, 1.25, 0.07, x, 0.62, -0.58, "#3a3d44");
    p.cyl(0.035, 0.035, 1.9, 0, 1.2, -0.58, "#c9ced4", { rz: Math.PI / 2, tess: 6 });
    for (const x of [-0.78, 0.78]) p.cyl(0.42, 0.42, 0.07, x, 1.2, -0.58, "#1d1f24", { rz: Math.PI / 2, tess: 14 });
  }
  p.solid(press ? 1.2 : 0.4, 0.5, 1.3, 0, 0.25, 0);
  if (press) p.spot("bench", 0, 0.5, 0.08, { dry: 0, exit: [0.9, 0.1], reach: 1.65 });
  else p.spot("sit", 0, 0.05, 0, { dry: Math.PI / 2, exit: [0.75, 0], reach: 1.4 });
}

function powerRack(p) {
  const steel = "#2a2c31";
  p.box(1.8, 0.02, 1.8, 0, 0.06, 0, "#a77a4e");
  for (const x of [-0.65, 0.65]) for (const z of [-0.6, 0.6]) p.box(0.08, 2.4, 0.08, x, 1.2, z, steel);
  for (const z of [-0.6, 0.6]) p.box(1.38, 0.08, 0.08, 0, 2.36, z, steel);
  for (const x of [-0.65, 0.65]) p.box(0.08, 0.08, 1.28, x, 2.36, 0, steel);
  p.cyl(0.035, 0.035, 2.1, 0, 1.35, -0.6, "#c9ced4", { rz: Math.PI / 2, tess: 6 });
  for (const x of [-0.85, 0.85]) p.cyl(0.45, 0.45, 0.08, x, 1.35, -0.6, "#1d1f24", { rz: Math.PI / 2, tess: 14 });
  p.solid(1.4, 2.4, 1.3, 0, 1.2, 0);
  p.spot("squat", 0, 0.07, 1.15, { exit: [0, 1.5], reach: 1.85 });
}

function elliptical(p) {
  p.box(0.55, 0.12, 1.35, 0, 0.16, 0, "#2a2c31");
  p.box(0.08, 1.25, 0.08, 0, 0.85, -0.5, "#3a3d44");
  p.box(0.55, 0.06, 0.1, 0, 1.45, -0.5, "#2a2c31");
  for (const x of [-0.18, 0.18]) {
    p.box(0.14, 0.05, 0.32, x, 0.28, 0.2, "#c9ced4");
    p.cyl(0.04, 0.04, 0.7, x, 1.05, -0.15, "#9aa0a8", { tess: 6 });
  }
  p.solid(0.6, 1.5, 1.4, 0, 0.75, 0);
  p.spot("elliptical", 0, 0.3, 0.18, { exit: [0.78, 0.2], reach: 1.55 });
}

/* ----------------------------------------------------- custom spa bathrooms */

/** Creates a procedural bathroom material & texture and disposes both when leaving the interior. */
function makeBathMat(scene, root, name, w, h, paint, o = {}) {
  const tex = new DynamicTexture(name, { width: w, height: h }, scene, true);
  if (o.hasAlpha) tex.hasAlpha = true;
  if (o.wrap) {
    tex.wrapU = 1;
    tex.wrapV = 1;
  }
  paint(tex.getContext(), w, h);
  tex.update();
  const mat = new StandardMaterial(`${name}-mat`, scene);
  if (o.unlit) {
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    const ec = o.emissive ?? [0.72, 0.65, 0.56];
    mat.emissiveColor = new Color3(ec[0], ec[1], ec[2]);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.disableLighting = true;
    if (o.hasAlpha) {
      mat.useAlphaFromDiffuseTexture = true;
      mat.transparencyMode = 2;
      mat.needDepthPrePass = false;
    }
  } else {
    mat.diffuseTexture = tex;
    if (o.emissive) {
      mat.emissiveTexture = tex;
      mat.emissiveColor = new Color3(o.emissive[0], o.emissive[1], o.emissive[2]);
    }
    const sp = o.spec ?? [0.12, 0.12, 0.12];
    mat.specularColor = new Color3(sp[0], sp[1], sp[2]);
    if (o.power) mat.specularPower = o.power;
    if (o.hasAlpha) {
      mat.useAlphaFromDiffuseTexture = true;
      mat.transparencyMode = 2;
    }
  }
  if (o.doubleSide || o.hasAlpha) mat.backFaceCulling = false;
  mat.fogEnabled = false;
  if (root?.onDisposeObservable) {
    root.onDisposeObservable.addOnce(() => {
      tex.dispose();
      mat.dispose();
    });
  }
  return mat;
}

/** Soft warm golden LED grazing wash gradient (alpha 1 at one edge, 0 at opposite edge). */
function bathWashMat(scene, root, name, dir, rgb = "255,214,154", peak = 0.42) {
  return makeBathMat(scene, root, name, 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const coords = {
      down: [0, 0, 0, h],
      up: [0, h, 0, 0],
      right: [0, 0, w, 0],
      left: [w, 0, 0, 0],
    }[dir];
    const grad = g.createLinearGradient(...coords);
    grad.addColorStop(0, `rgba(${rgb},${peak})`);
    grad.addColorStop(0.22, `rgba(${rgb},${(peak * 0.42).toFixed(3)})`);
    grad.addColorStop(0.54, `rgba(${rgb},${(peak * 0.11).toFixed(3)})`);
    grad.addColorStop(0.86, `rgba(${rgb},0)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, { hasAlpha: true, unlit: true, emissive: [0.68, 0.60, 0.50] });
}

/** Paints dark veined large-format slate stone tiles. */
function paintSlate(g, w, h, seed, { base, tiles = 2, veinAlpha = 0.22, warm = false, grout = "#121518" }) {
  const rand = F.seeded(seed);
  g.fillStyle = base[0];
  g.fillRect(0, 0, w, h);
  const step = w / tiles;
  for (let ty = 0; ty < tiles; ty += 1) {
    for (let tx = 0; tx < tiles; tx += 1) {
      g.fillStyle = base[(tx + ty + Math.floor(rand() * base.length)) % base.length];
      g.fillRect(tx * step, ty * step, step, step);
    }
  }
  // Soft smoky stone clouding.
  for (let i = 0; i < 42; i += 1) {
    const cx = rand() * w;
    const cy = rand() * h;
    const rad = 28 + rand() * 88;
    const gr = g.createRadialGradient(cx, cy, 4, cx, cy, rad);
    const col = rand() > 0.45
      ? (warm ? `rgba(176,158,136,${0.05 + rand() * 0.08})` : `rgba(130,136,142,${0.04 + rand() * 0.07})`)
      : `rgba(12,14,17,${0.08 + rand() * 0.12})`;
    gr.addColorStop(0, col);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // Delicate layered diagonal stone veining.
  for (let v = 0; v < 22; v += 1) {
    g.beginPath();
    let vx = rand() * w;
    let vy = rand() * h;
    g.moveTo(vx, vy);
    const segs = 7 + Math.floor(rand() * 7);
    const dx = (warm ? 28 : 24) + rand() * 24;
    const dy = 18 + rand() * 28;
    for (let s = 0; s < segs; s += 1) {
      vx += (rand() - 0.35) * dx;
      vy += (rand() - 0.25) * dy;
      g.lineTo(vx, vy);
    }
    const a = veinAlpha * (0.35 + rand() * 0.9);
    g.strokeStyle = warm ? `rgba(222,204,178,${a.toFixed(3)})` : `rgba(188,184,178,${a.toFixed(3)})`;
    g.lineWidth = 0.7 + rand() * 2.1;
    g.stroke();
  }
  // Fine large-format tile grout lines.
  g.strokeStyle = grout;
  g.lineWidth = 2.5;
  for (let i = 0; i <= tiles; i += 1) {
    const p = i * step;
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, h);
    g.moveTo(0, p);
    g.lineTo(w, p);
    g.stroke();
  }
}

/** Downstairs dark-slate luxury spa bathroom (x: 6..10, z: 4..12, lv: 0). */
function powderBath(r, api) {
  const { K, ctx, box } = api;
  ctx.ceil = r.h;
  const scene = K.parent.getScene();
  const root = K.parent.parent;
  const y = r.y;
  const ceilY = y + r.h - 0.08; // 3.32, cleanly covers default ceilingLights & cove
  const cx = (r.x0 + r.x1) / 2; // 8.0
  const cz = (r.z0 + r.z1) / 2; // 8.0
  const ix0 = r.x0 + 0.115; // 6.115
  const ix1 = r.x1 - 0.115; // 9.885
  const iz0 = r.z0 + 0.115; // 4.115
  const iz1 = r.z1 - 0.115; // 11.885
  const iw = ix1 - ix0; // 3.77
  const id = iz1 - iz0; // 7.77
  const wh = ceilY - y; // 3.32

  const slateWall = makeBathMat(scene, root, "terrace-powder-slate", 512, 512, (g, w, h) => {
    paintSlate(g, w, h, 31, { base: ["#1c2025", "#22262c", "#191c21", "#262a30"], tiles: 2, veinAlpha: 0.22 });
  }, { wrap: true, emissive: [0.18, 0.16, 0.14], spec: [0.16, 0.15, 0.14], power: 36 });

  const slatePillar = makeBathMat(scene, root, "terrace-powder-pillar", 512, 512, (g, w, h) => {
    paintSlate(g, w, h, 47, { base: ["#2e2923", "#363029", "#28241e", "#3b342c"], tiles: 2, veinAlpha: 0.36, warm: true, grout: "#151310" });
  }, { wrap: true, emissive: [0.36, 0.31, 0.25], spec: [0.22, 0.19, 0.16], power: 40 });

  const slateFloor = makeBathMat(scene, root, "terrace-powder-floor", 512, 512, (g, w, h) => {
    paintSlate(g, w, h, 59, { base: ["#1e2227", "#24282e", "#1b1e23"], tiles: 2, veinAlpha: 0.20 });
  }, { wrap: true, emissive: [0.16, 0.15, 0.14], spec: [0.22, 0.21, 0.20], power: 48 });

  const washLeft = bathWashMat(scene, root, "terrace-powder-wl", "left", "255,204,138", 0.56);
  const washRight = bathWashMat(scene, root, "terrace-powder-wr", "right", "255,204,138", 0.56);
  const washDown = bathWashMat(scene, root, "terrace-powder-wd", "down", "255,206,142", 0.40);

  const BLK = "#101215";
  const BLK_SOFT = "#191c20";
  const BLK_GLOSS = "#14171b";
  const OAK = "#b58e62";
  const OAK_ALT = "#a68055";
  const LED = "#ffdfae";
  const CEIL = "#b8a38b";
  const WHT = "#f0ece5";

  // Floor & warm matte taupe-beige ceiling.
  K.texBox(iw + 0.06, 0.016, id + 0.06, cx, y + 0.008, cz, slateFloor, 1.5);
  K.box(iw + 0.06, 0.03, id + 0.06, cx, ceilY + 0.015, cz, CEIL, { glow: 0.34 });

  // Perimeter dark-slate wall linings (skip doorway at x = 6, z = 7.52..8.48, y = 0..2.12).
  K.texBox(iw + 0.06, wh, 0.03, cx, y + wh / 2, iz1 + 0.015, slateWall, 1.8); // north (back)
  K.texBox(iw + 0.06, wh, 0.03, cx, y + wh / 2, iz0 - 0.015, slateWall, 1.8); // south
  K.texBox(0.03, wh, id + 0.06, ix1 + 0.015, y + wh / 2, cz, slateWall, 1.8); // east (right)
  K.texBox(0.03, wh, 7.52 - (iz0 - 0.03), ix0 - 0.015, y + wh / 2, (iz0 - 0.03 + 7.52) / 2, slateWall, 1.8); // west south of door
  K.texBox(0.03, wh - 2.12, 0.96, ix0 - 0.015, y + 2.12 + (wh - 2.12) / 2, 8.0, slateWall, 1.8); // west above door
  K.texBox(0.03, wh, iz1 + 0.03 - 8.48, ix0 - 0.015, y + wh / 2, (8.48 + iz1 + 0.03) / 2, slateWall, 1.8); // west north of door
  // Sleek dark-slate inner jamb trim around the 0.9 m doorway (keeps z = 7.55..8.45 clear).
  K.box(0.06, 2.14, 0.05, ix0 - 0.01, y + 1.07, 7.505, BLK_SOFT);
  K.box(0.06, 2.14, 0.05, ix0 - 0.01, y + 1.07, 8.495, BLK_SOFT);
  K.box(0.06, 0.06, 1.04, ix0 - 0.01, y + 2.14, 8.0, BLK_SOFT);

  // Continuous warm golden-amber ceiling cove LED strips + downward wall wash.
  K.box(iw - 0.04, 0.024, 0.036, cx, ceilY - 0.01, iz1 - 0.025, LED, { glow: 1 });
  K.box(0.036, 0.024, id - 0.04, ix1 - 0.025, ceilY - 0.01, cz, LED, { glow: 1 });
  K.box(0.03, 0.02, id - 0.04, ix0 + 0.022, ceilY - 0.01, cz, LED, { glow: 0.7 });
  K.box(iw - 0.04, 0.02, 0.03, cx, ceilY - 0.01, iz0 + 0.022, LED, { glow: 0.7 });
  K.box(iw - 0.02, 0.78, 0.004, cx, ceilY - 0.39, iz1 - 0.006, null, { material: washDown });
  K.box(id - 0.02, 0.74, 0.004, ix1 - 0.006, ceilY - 0.37, cz, null, { material: washDown, ry: Math.PI / 2 });

  // Twin-spot black recessed ceiling downlights.
  for (const dz of [10.65, 6.2]) {
    K.box(0.16, 0.02, 0.3, cx, ceilY - 0.008, dz, BLK);
    for (const oz of [-0.065, 0.065]) {
      K.cyl(0.07, 0.07, 0.012, cx, ceilY - 0.014, dz + oz, "#fffaf0", { glow: 1, tess: 12 });
    }
  }

  // ---- Back wall (z = 12): backlit vertical slate feature pillar + matte-black soaking tub ----
  const pw = 1.24;
  K.texBox(pw, wh - 0.58, 0.14, cx, y + 0.58 + (wh - 0.58) / 2, iz1 - 0.07, slatePillar, 1.45);
  // Bright vertical warm golden LED strips flanking BOTH edges of the pillar + soft glow washes.
  for (const side of [-1, 1]) {
    const lx = cx + side * (pw / 2 + 0.012);
    K.box(0.032, wh - 0.58, 0.036, lx, y + 0.58 + (wh - 0.58) / 2, iz1 - 0.055, LED, { glow: 1 });
    // Outer wall wash (fades away from pillar).
    K.box(0.72, wh - 0.58, 0.004, cx + side * (pw / 2 + 0.36), y + 0.58 + (wh - 0.58) / 2, iz1 - 0.01, null, {
      material: side > 0 ? washRight : washLeft,
    });
    // Subtle inner grazing wash across the pillar face edges.
    K.box(0.32, wh - 0.58, 0.004, cx + side * (pw / 2 - 0.16), y + 0.58 + (wh - 0.58) / 2, iz1 - 0.145, null, {
      material: side > 0 ? washLeft : washRight,
    });
  }
  // Extra soft top wash grazing down the pillar from the ceiling cove.
  K.box(pw, 0.58, 0.004, cx, ceilY - 0.29, iz1 - 0.146, null, { material: washDown });

  // Matte-black built-in soaking tub spanning the full back wall (z = 10.74..11.885, h = 0.58).
  const tubZ = 11.31;
  const tubD = 1.15;
  const tubH = 0.58;
  ctx.spot?.({ kind: "bath", x: cx, y: y - 0.04, z: tubZ, heading: Math.PI, exitX: cx, exitY: y, exitZ: tubZ - 1.05, reach: 1.85, floorY: y });
  K.box(iw, tubH, tubD, cx, y + tubH / 2, tubZ, BLK);
  // Subtle chamfered top rim + recessed dark glossy basin/water interior.
  K.box(iw - 0.58, 0.02, tubD - 0.28, cx, y + tubH + 0.004, tubZ - 0.02, BLK_GLOSS);
  K.box(iw - 0.66, 0.014, tubD - 0.36, cx, y + tubH + 0.012, tubZ - 0.02, "#0b0d10");
  // Slight shadow reveal strip along tub front base.
  K.box(iw - 0.02, 0.025, 0.02, cx, y + tubH - 0.02, tubZ - tubD / 2 - 0.002, "#23262b");
  // Matte-black tub filler faucet & hand wand centered against the pillar.
  K.cyl(0.032, 0.036, 0.24, cx, y + tubH + 0.12, iz1 - 0.2, BLK_SOFT, { tess: 10 });
  K.box(0.04, 0.028, 0.18, cx, y + tubH + 0.22, iz1 - 0.28, BLK_SOFT);
  K.cyl(0.02, 0.022, 0.22, cx + 0.16, y + tubH + 0.11, iz1 - 0.19, BLK_SOFT, { tess: 8 });
  // Two tiny matte-black & white-label pump bottles on the left tub ledge.
  for (const [bx, bh] of [[ix0 + 0.22, 0.14], [ix0 + 0.34, 0.12]]) {
    K.cyl(0.052, 0.052, bh, bx, y + tubH + bh / 2, tubZ - 0.34, BLK_SOFT, { tess: 10 });
    K.cyl(0.054, 0.054, bh * 0.42, bx, y + tubH + bh * 0.48, tubZ - 0.34, WHT, { glow: 0.22, tess: 10 });
    K.cyl(0.016, 0.016, 0.04, bx, y + tubH + bh + 0.02, tubZ - 0.34, BLK, { tess: 8 });
  }
  // Sculptural miniature green bonsai tree on the right tub ledge.
  const bX = ix1 - 0.38;
  const bZ = tubZ - 0.2;
  const bY = y + tubH;
  K.cyl(0.32, 0.26, 0.06, bX, bY + 0.03, bZ, "#181a1d", { tess: 14, sz: 0.72 });
  K.cyl(0.28, 0.28, 0.015, bX, bY + 0.06, bZ, "#2a241e", { tess: 12, sz: 0.68 });
  // Curved gnarled dark trunk leaning gracefully left over the tub.
  const trunk = [
    [0.02, 0.11, 0, 0.048, 0.062, 0.12, 0.35],
    [-0.03, 0.20, 0.01, 0.04, 0.048, 0.13, 0.55],
    [-0.10, 0.29, -0.01, 0.032, 0.04, 0.14, 0.75],
    [-0.06, 0.37, 0.0, 0.026, 0.032, 0.13, -0.45],
    [-0.02, 0.46, 0.01, 0.018, 0.024, 0.12, 0.25],
    [-0.16, 0.33, 0.01, 0.018, 0.026, 0.13, 1.05],
  ];
  for (const [tx, ty, tz, dt, db, th, rz] of trunk) {
    K.cyl(dt, db, th, bX + tx, bY + ty, bZ + tz, "#3b2f24", { rz, tess: 7 });
  }
  const pads = [
    [-0.25, 0.30, 0.02, 0.24, "#547632"],
    [-0.20, 0.39, -0.02, 0.22, "#63883c"],
    [-0.03, 0.53, 0.01, 0.28, "#5d8038"],
    [0.10, 0.45, -0.01, 0.21, "#4a692c"],
    [-0.09, 0.45, 0.05, 0.18, "#6f9646"],
  ];
  for (const [px, py, pz, d, col] of pads) {
    K.ball(d, bX + px, bY + py, bZ + pz, col, { sy: 0.38, sx: 1.18, seg: 7, glow: 0.12 });
  }

  // ---- Left wall (x = 6, north of doorway z = 8.48): recessed glowing niche + floating black toilet ----
  // Project a 0.12 m slate cladding around the niche opening (z = 8.95..10.45, y = 1.24..1.66) for true recess depth.
  K.texBox(0.12, 1.24, 1.98, ix0 + 0.06, y + 0.62, 9.65, slateWall, 1.6);
  K.texBox(0.12, wh - 1.66, 1.98, ix0 + 0.06, y + 1.66 + (wh - 1.66) / 2, 9.65, slateWall, 1.6);
  K.texBox(0.12, 0.42, 0.29, ix0 + 0.06, y + 1.45, 8.805, slateWall, 1.2);
  K.texBox(0.12, 0.42, 0.19, ix0 + 0.06, y + 1.45, 10.545, slateWall, 1.2);
  // Warm LED strip along the top of the recessed niche + downward wash inside.
  K.box(0.032, 0.02, 1.48, ix0 + 0.085, y + 1.648, 9.7, LED, { glow: 1 });
  K.box(1.48, 0.36, 0.004, ix0 + 0.008, y + 1.46, 9.7, null, { material: washDown, ry: -Math.PI / 2 });
  // Tiny pump bottles + folded white cloth inside the niche.
  K.cyl(0.044, 0.044, 0.14, ix0 + 0.065, y + 1.31, 9.95, BLK_SOFT, { tess: 9 });
  K.cyl(0.046, 0.046, 0.05, ix0 + 0.065, y + 1.31, 9.95, WHT, { glow: 0.2, tess: 9 });
  K.cyl(0.038, 0.038, 0.11, ix0 + 0.065, y + 1.295, 10.09, BLK_SOFT, { tess: 9 });
  K.box(0.08, 0.045, 0.18, ix0 + 0.065, y + 1.262, 9.72, WHT, { glow: 0.18 });
  K.box(0.075, 0.038, 0.16, ix0 + 0.065, y + 1.302, 9.72, "#e0dad0", { glow: 0.14 });

  // Matte-black wall-hung floating toilet (z = 9.45, clear of doorway z = 8.48 & tub z = 10.74).
  const tZ = 9.45;
  const tX = ix0 + 0.12;
  K.box(0.32, 0.26, 0.36, tX + 0.16, y + 0.30, tZ, BLK);
  K.cyl(0.36, 0.28, 0.26, tX + 0.34, y + 0.30, tZ, BLK, { tess: 14 });
  K.box(0.34, 0.035, 0.38, tX + 0.17, y + 0.445, tZ, BLK_SOFT);
  K.cyl(0.38, 0.38, 0.035, tX + 0.35, y + 0.445, tZ, BLK_SOFT, { tess: 14 });
  // Subtle matte-black rectangular flush plate above the toilet.
  K.box(0.016, 0.15, 0.23, tX + 0.008, y + 0.96, tZ, BLK_SOFT);
  ctx.spot?.({ kind: "toilet", x: tX + 0.28, y: y + 0.01, z: tZ, heading: Math.PI / 2, exitX: tX + 0.95, exitY: y, exitZ: tZ, reach: 1.45, floorY: y });
  ctx.pickup?.("candle", ix0 + 0.45, y + 0.58, tubZ - 0.34);
  for (const oz of [-0.045, 0.045]) K.box(0.018, 0.09, 0.07, tX + 0.01, y + 0.96, tZ + oz, "#23262c");
  // White toilet paper roll on a dark holder.
  K.box(0.09, 0.018, 0.024, tX + 0.045, y + 0.62, tZ + 0.42, BLK_SOFT);
  K.cyl(0.11, 0.11, 0.11, tX + 0.065, y + 0.62, tZ + 0.49, WHT, { rx: Math.PI / 2, tess: 12, glow: 0.16 });
  // Slim black toilet brush standing beside it on the floor.
  K.cyl(0.075, 0.085, 0.14, tX + 0.09, y + 0.07, tZ - 0.36, BLK_SOFT, { tess: 10 });
  K.cyl(0.018, 0.018, 0.34, tX + 0.09, y + 0.24, tZ - 0.36, BLK, { tess: 8 });

  // ---- Right wall (x = 10): two floating pale-oak vanity shelves + vessel sink + backlit mirror ----
  const vZ = 9.48;
  const vL = 2.15;
  const vD = 0.50;
  // Upper oak shelf (top at y = 0.82) & lower oak shelf (top at y = 0.42).
  K.box(vD, 0.09, vL, ix1 - vD / 2, y + 0.775, vZ, OAK);
  K.box(vD - 0.02, 0.075, vL - 0.06, ix1 - (vD - 0.02) / 2, y + 0.382, vZ, OAK_ALT);
  // Matte-black rectangular vessel sink on upper shelf.
  const sZ = 9.42;
  K.box(0.36, 0.14, 0.56, ix1 - 0.26, y + 0.89, sZ, BLK);
  K.box(0.30, 0.02, 0.50, ix1 - 0.26, y + 0.955, sZ, "#1e2228", { glow: 0.06 });
  K.cyl(0.026, 0.028, 0.22, ix1 - 0.08, y + 0.93, sZ, BLK_SOFT, { tess: 8 });
  K.box(0.14, 0.022, 0.026, ix1 - 0.14, y + 1.02, sZ, BLK_SOFT);
  K.cyl(0.044, 0.044, 0.13, ix1 - 0.18, y + 0.885, sZ + 0.44, BLK_SOFT, { tess: 9 });
  K.cyl(0.046, 0.046, 0.045, ix1 - 0.18, y + 0.885, sZ + 0.44, WHT, { glow: 0.18, tess: 9 });
  // Neatly folded grey-taupe towel stacks on lower oak shelf.
  for (const [tz, cols] of [[9.18, ["#6f6861", "#857d75", "#605a54"]], [9.72, ["#7c746c", "#666059"]]]) {
    cols.forEach((col, i) => {
      K.box(0.30, 0.052, 0.38, ix1 - 0.24, y + 0.446 + i * 0.054, tz, col, { glow: 0.08 });
    });
  }
  // Tall sleek backlit mirror above the vanity + full-height vertical warm golden LED strip.
  K.box(0.018, 1.96, 1.56, ix1 - 0.028, y + 2.02, vZ, "#2a3038", { glow: 0.16 });
  K.box(0.012, 2.0, 1.60, ix1 - 0.014, y + 2.02, vZ, LED, { glow: 0.95 });
  // Bright vertical warm LED strip running all the way up to the ceiling (just like the photo!).
  const vLedZ = vZ + vL / 2 + 0.08; // 10.635
  K.box(0.032, wh, 0.032, ix1 - 0.018, y + wh / 2, vLedZ, LED, { glow: 1 });
  K.box(0.68, wh, 0.004, ix1 - 0.008, y + wh / 2, vLedZ + 0.34, null, { material: washRight, ry: Math.PI / 2 });
  K.box(0.46, wh, 0.004, ix1 - 0.008, y + wh / 2, vLedZ - 0.23, null, { material: washLeft, ry: Math.PI / 2 });

  // ---- Two slatted natural pale-oak wood bath mats (<= 0.022 m high) ----
  const slatMat = (mx, mz, mw, md, alongX) => {
    const count = 13;
    if (alongX) {
      for (const rx of [-mw * 0.38, 0, mw * 0.38]) K.box(0.026, 0.008, md - 0.04, mx + rx, y + 0.02, mz, BLK_SOFT);
      const step = md / count;
      for (let i = 0; i < count; i += 1) {
        K.box(mw, 0.012, step * 0.68, mx, y + 0.028, mz - md / 2 + (i + 0.5) * step, i % 2 ? OAK : OAK_ALT);
      }
    } else {
      for (const rz of [-md * 0.38, 0, md * 0.38]) K.box(mw - 0.04, 0.008, 0.026, mx, y + 0.02, mz + rz, BLK_SOFT);
      const step = mw / count;
      for (let i = 0; i < count; i += 1) {
        K.box(step * 0.68, 0.012, md, mx - mw / 2 + (i + 0.5) * step, y + 0.028, mz, i % 2 ? OAK : OAK_ALT);
      }
    }
  };
  slatMat(cx, 10.16, 1.38, 0.78, true); // centered in front of soaking tub
  slatMat(ix1 - 0.90, 9.48, 0.68, 1.56, false); // along right wall in front of floating vanity

  // ---- Cohesive far south wall (z = 4.115): slim matte-black towel bar + low slatted oak bench ----
  K.box(1.1, 0.028, 0.028, cx, y + 1.48, iz0 + 0.09, BLK_SOFT);
  K.box(0.46, 0.52, 0.04, cx, y + 1.24, iz0 + 0.10, "#6d665f", { glow: 0.08 });
  K.box(1.26, 0.05, 0.38, cx, y + 0.40, iz0 + 0.28, OAK, { glow: 0.12 });
  for (const lx of [cx - 0.54, cx + 0.54]) K.box(0.05, 0.38, 0.34, lx, y + 0.19, iz0 + 0.28, BLK_SOFT);

  // Solid colliders (doorway x = 6, z = 7.55..8.45 and center walk path remain wide open).
  box(cx, y + tubH / 2, tubZ, iw, tubH, tubD);
  box(tX + 0.30, y + 0.32, tZ, 0.60, 0.58, 0.42);
  box(ix1 - vD / 2, y + 0.48, vZ, vD + 0.04, 0.92, vL + 0.04);
  box(cx, y + 0.21, iz0 + 0.28, 1.28, 0.42, 0.40);
  r.occ.push([r.x0, 10.5, r.x1, r.z1], [r.x0, 8.8, 7.0, 10.5], [9.1, 8.3, r.x1, 10.7]);
  return true;
}

/** Upstairs warm-beige & brushed-gold spa bathroom (x: 12..16, z: 0.5..6.5, lv: 1). */
function mainBathRoom(r, api) {
  const { K, ctx, box, flames } = api;
  ctx.ceil = r.h;
  const scene = K.parent.getScene();
  const root = K.parent.parent;
  const y = r.y;
  const ceilY = y + r.h - 0.08; // 3.02 above y, cleanly covers default ceilingLights & cove
  const cx = (r.x0 + r.x1) / 2; // 14.0
  const cz = (r.z0 + r.z1) / 2; // 3.5
  const ix0 = r.x0 + 0.115; // 12.115
  const ix1 = r.x1 - 0.115; // 15.885
  const iz0 = r.z0 + 0.115; // 0.615
  const iz1 = r.z1 - 0.115; // 6.385
  const iw = ix1 - ix0; // 3.77
  const id = iz1 - iz0; // 5.77
  const wh = ceilY - y; // 3.02

  // Warm sandy-beige limewash plaster/stone walls.
  const beigeWall = makeBathMat(scene, root, "terrace-mb-wall", 512, 512, (g, w, h) => {
    const rand = F.seeded(73);
    g.fillStyle = "#c8b295";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i += 1) {
      const px = rand() * w;
      const py = rand() * h;
      const rad = 26 + rand() * 84;
      const gr = g.createRadialGradient(px, py, 2, px, py, rad);
      const light = rand() > 0.48;
      gr.addColorStop(0, light ? `rgba(218,200,176,${0.05 + rand() * 0.06})` : `rgba(162,138,110,${0.04 + rand() * 0.06})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }, { wrap: true, emissive: [0.09, 0.075, 0.06], spec: [0.08, 0.07, 0.06], power: 24 });

  // Glossy light-cream veined tile floor.
  const creamFloor = makeBathMat(scene, root, "terrace-mb-floor", 512, 512, (g, w, h) => {
    const rand = F.seeded(89);
    g.fillStyle = "#d5c5b0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i += 1) {
      const px = rand() * w;
      const py = rand() * h;
      const rad = 30 + rand() * 80;
      const gr = g.createRadialGradient(px, py, 3, px, py, rad);
      gr.addColorStop(0, `rgba(190,174,152,${0.08 + rand() * 0.09})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    for (let v = 0; v < 22; v += 1) {
      g.beginPath();
      let vx = rand() * w;
      let vy = rand() * h;
      g.moveTo(vx, vy);
      for (let s = 0; s < 8; s += 1) {
        vx += (rand() - 0.35) * 42;
        vy += (rand() - 0.25) * 40;
        g.lineTo(vx, vy);
      }
      g.strokeStyle = `rgba(156,138,118,${0.16 + rand() * 0.18})`;
      g.lineWidth = 0.9 + rand() * 2.2;
      g.stroke();
    }
    g.strokeStyle = "#b5a38e";
    g.lineWidth = 2.5;
    for (const p of [0, w / 2, w]) {
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, h);
      g.moveTo(0, p);
      g.lineTo(w, p);
      g.stroke();
    }
  }, { wrap: true, emissive: [0.06, 0.05, 0.04], spec: [0.24, 0.22, 0.20], power: 64 });

  // Cream-white veined marble countertop.
  const marbleTop = makeBathMat(scene, root, "terrace-mb-marble", 512, 512, (g, w, h) => {
    const rand = F.seeded(101);
    g.fillStyle = "#dfd6c8";
    g.fillRect(0, 0, w, h);
    for (let v = 0; v < 18; v += 1) {
      g.beginPath();
      let vx = rand() * w;
      let vy = rand() * h;
      g.moveTo(vx, vy);
      for (let s = 0; s < 7; s += 1) {
        vx += (rand() - 0.3) * 48;
        vy += (rand() - 0.3) * 32;
        g.lineTo(vx, vy);
      }
      g.strokeStyle = `rgba(160,146,130,${0.20 + rand() * 0.22})`;
      g.lineWidth = 1 + rand() * 2.2;
      g.stroke();
    }
  }, { wrap: true, emissive: [0.06, 0.05, 0.045], spec: [0.22, 0.20, 0.18], power: 54 });

  const washDown = bathWashMat(scene, root, "terrace-mb-wd", "down", "255,226,176", 0.52);
  const washUp = bathWashMat(scene, root, "terrace-mb-wu", "up", "255,226,176", 0.44);

  const GOLD = "#b89056";
  const GOLD_G = { glow: 0.14 };
  const LED = "#ffe4b5";
  const LED_HI = "#fff2d6";
  const OAK = "#bfa280";
  const OAK_DK = "#9e8160";
  const OAK_GAP = "#6f583f";
  const CEIL = "#d8bfa0";
  const SOFFIT = "#ccb190";
  const TRIM = "#c8b398";
  const CERAMIC = "#f4f1ec";
  const FLUTE_A = "#cbb79e";
  const FLUTE_B = "#bfa98f";

  // Floor & walls (skip south doorway at z = 0.5, x = 13.52..14.48, y = 0..2.12).
  K.texBox(iw + 0.06, 0.016, id + 0.06, cx, y + 0.008, cz, creamFloor, 1.5);
  K.texBox(iw + 0.06, wh, 0.03, cx, y + wh / 2, iz1 + 0.015, beigeWall, 2.0); // north (back)
  K.texBox(0.03, wh, id + 0.06, ix0 - 0.015, y + wh / 2, cz, beigeWall, 2.0); // west (left)
  K.texBox(0.03, wh, id + 0.06, ix1 + 0.015, y + wh / 2, cz, beigeWall, 2.0); // east (right)
  K.texBox(13.52 - (ix0 - 0.03), wh, 0.03, (ix0 - 0.03 + 13.52) / 2, y + wh / 2, iz0 - 0.015, beigeWall, 2.0);
  K.texBox(0.96, wh - 2.12, 0.03, 14.0, y + 2.12 + (wh - 2.12) / 2, iz0 - 0.015, beigeWall, 2.0);
  K.texBox(ix1 + 0.03 - 14.48, wh, 0.03, (14.48 + ix1 + 0.03) / 2, y + wh / 2, iz0 - 0.015, beigeWall, 2.0);
  // Warm-beige matching inner doorway jamb trim (keeps x = 13.55..14.45 clear).
  K.box(0.05, 2.14, 0.06, 13.505, y + 1.07, iz0 - 0.01, TRIM);
  K.box(0.05, 2.14, 0.06, 14.495, y + 1.07, iz0 - 0.01, TRIM);
  K.box(1.04, 0.06, 0.06, 14.0, y + 2.14, iz0 - 0.01, TRIM);

  // ---- Recessed tray ceiling with continuous warm golden LED cove strip ----
  K.box(iw + 0.06, 0.03, id + 0.06, cx, ceilY + 0.015, cz, CEIL, { glow: 0.24 });
  const sofH = 0.16;
  const sofY = ceilY - sofH / 2;
  const sofW = 0.44;
  K.box(iw + 0.04, sofH, sofW, cx, sofY, iz1 - sofW / 2, SOFFIT, { glow: 0.20 });
  K.box(iw + 0.04, sofH, sofW, cx, sofY, iz0 + sofW / 2, SOFFIT, { glow: 0.20 });
  K.box(sofW, sofH, id - sofW * 2, ix0 + sofW / 2, sofY, cz, SOFFIT, { glow: 0.20 });
  K.box(sofW, sofH, id - sofW * 2, ix1 - sofW / 2, sofY, cz, SOFFIT, { glow: 0.20 });
  const tw = iw - sofW * 2;
  const td = id - sofW * 2;
  const coveY = ceilY - sofH + 0.04;
  K.box(tw, 0.024, 0.03, cx, coveY, iz1 - sofW - 0.012, LED, { glow: 1 });
  K.box(tw, 0.024, 0.03, cx, coveY, iz0 + sofW + 0.012, LED, { glow: 1 });
  K.box(0.03, 0.024, td, ix0 + sofW + 0.012, coveY, cz, LED, { glow: 1 });
  K.box(0.03, 0.024, td, ix1 - sofW - 0.012, coveY, cz, LED, { glow: 1 });
  // Tiny recessed downlight centered right above the arched mirror + center + shower.
  K.cyl(0.055, 0.055, 0.012, cx, ceilY - sofH - 0.004, iz1 - 0.26, LED_HI, { glow: 1, tess: 10 });
  K.cyl(0.075, 0.075, 0.012, cx, ceilY - 0.004, cz, LED_HI, { glow: 0.9, tess: 10 });
  K.cyl(0.06, 0.06, 0.012, 12.68, ceilY - sofH - 0.004, 5.85, LED_HI, { glow: 0.95, tess: 10 });

  // ---- Left zone (x: 12.115..13.28, z: 4.88..6.385): frameless glass walk-in shower ----
  const shX0 = ix0;
  const shX1 = 13.28;
  const shZ0 = 4.88;
  const shZ1 = iz1;
  const shW = shX1 - shX0;
  const shD = shZ1 - shZ0;
  // Slim cream shower tray + brushed-gold linear drain + low curb.
  K.box(shW, 0.032, shD, (shX0 + shX1) / 2, y + 0.032, (shZ0 + shZ1) / 2, "#ddd0be");
  ctx.spot?.({ kind: "shower", x: 12.68, y: y + 0.05, z: shZ1 - 0.55, heading: Math.PI, exitX: 12.82, exitY: y, exitZ: 4.35, reach: 1.6, floorY: y, headY: y + 2.26 });
  K.box(0.045, 0.008, 0.88, shX0 + 0.22, y + 0.05, (shZ0 + shZ1) / 2, GOLD, GOLD_G);
  K.box(0.04, 0.055, shD, shX1 - 0.01, y + 0.04, (shZ0 + shZ1) / 2, "#d4c5b0");
  K.box(shW, 0.055, 0.04, (shX0 + shX1) / 2, y + 0.04, shZ0, "#d4c5b0");
  // Project left shower wall slightly (0.12 m) to carve two stacked recessed LED niches (z = 5.18..6.12).
  K.texBox(0.12, 1.00, shD, shX0 + 0.06, y + 0.50, (shZ0 + shZ1) / 2, beigeWall, 1.8);
  K.texBox(0.12, 0.07, 0.94, shX0 + 0.06, y + 1.355, 5.65, beigeWall, 1.2);
  K.texBox(0.12, wh - 1.70, shD, shX0 + 0.06, y + 1.70 + (wh - 1.70) / 2, (shZ0 + shZ1) / 2, beigeWall, 1.8);
  K.texBox(0.12, 0.70, 0.30, shX0 + 0.06, y + 1.35, 5.03, beigeWall, 1.4);
  K.texBox(0.12, 0.70, 0.265, shX0 + 0.06, y + 1.35, 6.252, beigeWall, 1.4);
  for (const ny of [1.00, 1.39]) {
    K.box(0.028, 0.018, 0.92, shX0 + 0.085, y + ny + 0.305, 5.65, LED, { glow: 1 });
    K.box(0.92, 0.26, 0.004, shX0 + 0.008, y + ny + 0.17, 5.65, null, { material: washDown, ry: -Math.PI / 2 });
  }
  // Tiny cream & amber bottles + tiny green plant in the two shower niches.
  K.cyl(0.044, 0.044, 0.14, shX0 + 0.065, y + 1.46, 5.42, CERAMIC, { tess: 9, glow: 0.16 });
  K.cyl(0.036, 0.036, 0.11, shX0 + 0.065, y + 1.445, 5.56, "#6a4224", { tess: 9 });
  K.cyl(0.045, 0.035, 0.06, shX0 + 0.065, y + 1.42, 5.82, "#c8b49a", { tess: 8 });
  K.ball(0.08, shX0 + 0.065, y + 1.47, 5.82, "#557a36", { seg: 6, glow: 0.12 });
  K.cyl(0.042, 0.042, 0.12, shX0 + 0.065, y + 1.06, 5.52, "#734624", { tess: 9 });
  K.cyl(0.048, 0.048, 0.10, shX0 + 0.065, y + 1.05, 5.74, CERAMIC, { tess: 9, glow: 0.16 });

  // Overhead brushed-gold rainfall showerhead + handheld wand on slide bar + mixer dial.
  K.cyl(0.018, 0.018, 0.56, 12.68, y + 2.40, shZ1 - 0.28, GOLD, { rx: Math.PI / 2, tess: 8, ...GOLD_G });
  K.cyl(0.018, 0.018, 0.14, 12.68, y + 2.33, shZ1 - 0.55, GOLD, { tess: 8, ...GOLD_G });
  K.cyl(0.28, 0.28, 0.016, 12.68, y + 2.26, shZ1 - 0.55, GOLD, { tess: 16, ...GOLD_G });
  K.cyl(0.014, 0.014, 0.72, 12.96, y + 1.54, shZ1 - 0.06, GOLD, { tess: 8, ...GOLD_G });
  K.cyl(0.022, 0.016, 0.20, 12.96, y + 1.74, shZ1 - 0.11, GOLD, { rx: 0.28, tess: 8, ...GOLD_G });
  K.cyl(0.075, 0.075, 0.016, 12.96, y + 1.79, shZ1 - 0.15, GOLD, { rx: 0.9, tess: 12, ...GOLD_G });
  K.cyl(0.065, 0.065, 0.025, 12.96, y + 1.08, shZ1 - 0.02, GOLD, { rx: Math.PI / 2, tess: 12, ...GOLD_G });
  // Smooth curved hose from wand down to mixer.
  for (let i = 0; i < 10; i += 1) {
    const t0 = i / 10;
    const t1 = (i + 1) / 10;
    const pt = (t) => [12.96 - Math.sin(t * Math.PI) * 0.12, y + 1.07 + t * 0.60 - Math.sin(t * Math.PI) * 0.24];
    const [x0, y0] = pt(t0);
    const [x1, y1] = pt(t1);
    K.cyl(0.009, 0.009, Math.hypot(x1 - x0, y1 - y0) + 0.01, (x0 + x1) / 2, (y0 + y1) / 2, shZ1 - 0.08, "#9a7644", { rz: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2, tess: 6 });
  }

  // Frameless clear glass panels (leaves x = 12.50..13.26 = 0.76 m open walk-in entry!).
  const glH = 2.48;
  K.box(0.016, glH, shD, shX1 - 0.01, y + glH / 2 + 0.04, (shZ0 + shZ1) / 2, "#f2ece2", { alpha: 0.22 });
  K.box(0.38, glH, 0.016, shX0 + 0.19, y + glH / 2 + 0.04, shZ0, "#f2ece2", { alpha: 0.22 });
  // Slim brushed-gold edge clamps, hinges, and vertical handle.
  for (const hy of [0.36, 2.16, 2.48]) {
    K.box(0.036, 0.055, 0.036, shX1 - 0.01, y + hy, shZ1 - 0.02, GOLD, GOLD_G);
    K.box(0.036, 0.055, 0.036, shX0 + 0.02, y + hy, shZ0, GOLD, GOLD_G);
  }
  K.cyl(0.016, 0.016, 0.48, shX0 + 0.34, y + 1.08, shZ0 - 0.038, GOLD, { tess: 8, ...GOLD_G });
  for (const hy of [0.88, 1.28]) K.cyl(0.01, 0.01, 0.045, shX0 + 0.34, y + hy, shZ0 - 0.018, GOLD, { rx: Math.PI / 2, tess: 6, ...GOLD_G });

  // ---- Center zone (x: 13.28..14.72, z: 6.385): arched backlit mirror + floating oak vanity ----
  // Thin framing cheek pillar between shower and center alcove.
  K.texBox(0.06, wh, 0.12, shX1 + 0.01, y + wh / 2, iz1 - 0.06, beigeWall, 1.6);
  // Large arched backlit mirror: glowing warm LED halo arch behind crisp opaque tinted mirror arch.
  const mW = 0.96;
  const mR = mW / 2;
  const mBot = y + 1.18;
  const mRectH = 0.80;
  const mArcY = mBot + mRectH;
  const halo = 0.048;
  // Backlit LED halo arch (rectangle + semicircular top).
  K.box(mW + halo * 2, mRectH + halo, 0.008, cx, mBot + (mRectH - halo) / 2, iz1 - 0.008, LED_HI, { glow: 1 });
  K.cyl(mW + halo * 2, mW + halo * 2, 0.008, cx, mArcY, iz1 - 0.008, LED_HI, { rx: Math.PI / 2, tess: 32, glow: 1 });
  // Slim metallic warm-bronze edge bezel.
  K.box(mW + 0.014, mRectH + 0.007, 0.014, cx, mBot + mRectH / 2, iz1 - 0.018, "#6e5c48");
  K.cyl(mW + 0.014, mW + 0.014, 0.014, cx, mArcY, iz1 - 0.018, "#6e5c48", { rx: Math.PI / 2, tess: 32 });
  // Opaque reflective warm-tinted mirror glass arch.
  K.box(mW, mRectH, 0.010, cx, mBot + mRectH / 2, iz1 - 0.026, "#8c7a66", { glow: 0.08 });
  K.cyl(mW, mW, 0.010, cx, mArcY, iz1 - 0.026, "#8c7a66", { rx: Math.PI / 2, tess: 32, glow: 0.08 });
  // Subtle reflected doorway & diagonal glass highlight inside the mirror.
  K.box(0.46, 0.72, 0.004, cx, mBot + 0.36, iz1 - 0.032, "#786755");
  K.box(0.50, 0.03, 0.004, cx, mBot + 0.73, iz1 - 0.033, "#a89680");
  K.cyl(0.024, 0.024, 0.004, cx, mArcY - 0.06, iz1 - 0.033, "#fff6e2", { rx: Math.PI / 2, tess: 10, glow: 0.9 });

  // Floating light-oak vanity (x = 13.34..14.66, z = 5.88..6.38).
  const vW = 1.32;
  const vD = 0.50;
  const vZ = iz1 - vD / 2;
  // Thick cream-white veined marble countertop (y = 0.79..0.89).
  K.texBox(vW + 0.04, 0.10, vD + 0.02, cx, y + 0.84, vZ, marbleTop, 1.1);
  // Two sleek flat-front light-oak drawers (y = 0.51..0.78).
  K.box(vW / 2 - 0.008, 0.27, vD - 0.02, cx - vW / 4, y + 0.645, vZ, OAK, { glow: 0.14 });
  K.box(vW / 2 - 0.008, 0.27, vD - 0.02, cx + vW / 4, y + 0.645, vZ, OAK, { glow: 0.14 });
  K.box(0.012, 0.27, 0.012, cx, y + 0.645, vZ - vD / 2 + 0.008, OAK_GAP);
  K.box(vW, 0.012, 0.012, cx, y + 0.785, vZ - vD / 2 + 0.008, OAK_GAP);
  // Open glowing LED-lit lower shelf (y = 0.26..0.50).
  K.box(vW, 0.036, vD - 0.02, cx, y + 0.278, vZ, OAK_DK, { glow: 0.14 });
  for (const sx of [cx - vW / 2 + 0.018, cx + vW / 2 - 0.018]) {
    K.box(0.036, 0.22, vD - 0.02, sx, y + 0.40, vZ, OAK_DK, { glow: 0.12 });
  }
  K.box(vW - 0.06, 0.22, 0.016, cx, y + 0.40, iz1 - 0.02, "#d8c4a6", { glow: 0.28 });
  K.box(vW - 0.08, 0.018, 0.024, cx, y + 0.502, vZ - 0.04, LED, { glow: 1 });
  K.box(vW - 0.08, 0.20, 0.004, cx, y + 0.40, iz1 - 0.032, null, { material: washDown });
  // Under-vanity warm golden LED glow + soft pool on the glossy floor.
  K.box(vW - 0.08, 0.018, 0.03, cx, y + 0.252, vZ - 0.06, LED, { glow: 1 });
  K.box(vW + 0.16, 0.46, 0.004, cx, y + 0.02, vZ - 0.08, null, { material: washUp, rx: Math.PI / 2 });

  // Open shelf props: folded taupe/grey towels (left) + wooden tray with jars & succulent (right).
  ["#857c71", "#a39a8e", "#948a7e"].forEach((col, i) => {
    K.box(0.38, 0.042, 0.30, cx - 0.34, y + 0.317 + i * 0.044, vZ - 0.02, col, { glow: 0.1 });
  });
  K.box(0.32, 0.024, 0.22, cx + 0.34, y + 0.308, vZ - 0.02, "#b59672", { glow: 0.12 });
  K.cyl(0.055, 0.055, 0.075, cx + 0.27, y + 0.355, vZ - 0.02, CERAMIC, { tess: 9, glow: 0.16 });
  K.cyl(0.042, 0.042, 0.055, cx + 0.34, y + 0.345, vZ - 0.05, "#784c28", { tess: 9 });
  K.cyl(0.052, 0.04, 0.05, cx + 0.41, y + 0.342, vZ - 0.01, "#d8cfc2", { tess: 8 });
  K.ball(0.075, cx + 0.41, y + 0.385, vZ - 0.01, "#5c803b", { sy: 0.65, seg: 6, glow: 0.12 });

  // Countertop: rounded white ceramic vessel sink, brushed-gold faucet, vase & amber bottles.
  const sZ = vZ - 0.03;
  K.box(0.34, 0.13, 0.36, cx, y + 0.955, sZ, CERAMIC, { glow: 0.06 });
  for (const sx of [-0.17, 0.17]) K.cyl(0.36, 0.34, 0.13, cx + sx, y + 0.955, sZ, CERAMIC, { tess: 14, glow: 0.06 });
  K.box(0.42, 0.016, 0.28, cx, y + 1.015, sZ, "#d8d1c6");
  K.cyl(0.032, 0.032, 0.01, cx, y + 1.022, sZ, GOLD, { tess: 10, ...GOLD_G });
  K.cyl(0.026, 0.028, 0.24, cx, y + 1.01, iz1 - 0.08, GOLD, { tess: 9, ...GOLD_G });
  K.box(0.024, 0.02, 0.13, cx, y + 1.11, iz1 - 0.14, GOLD, GOLD_G);
  // Cream ceramic vase with natural airy green leafy sprigs (left).
  K.cyl(0.068, 0.095, 0.17, cx - 0.48, y + 0.975, sZ + 0.03, "#d8c7b0", { tess: 12 });
  for (const [ox, len, rz, sz] of [[-0.025, 0.30, 0.44, 0.01], [0.005, 0.34, 0.06, -0.01], [0.025, 0.26, -0.36, 0.015], [0.04, 0.22, -0.62, -0.01]]) {
    const sx = cx - 0.48 + ox;
    const sy = y + 1.05;
    K.cyl(0.005, 0.007, len, sx - Math.sin(rz) * len * 0.5, sy + Math.cos(rz) * len * 0.5, sZ + 0.03 + sz, "#4a6430", { rz, tess: 5 });
    for (const f of [0.48, 0.72, 0.92]) {
      K.ball(0.055 + (1 - f) * 0.03, sx - Math.sin(rz) * len * f, sy + Math.cos(rz) * len * f, sZ + 0.03 + sz, f > 0.7 ? "#5d803b" : "#4b6a2e", { sy: 0.55, sx: 1.35, rz: rz + (f > 0.6 ? 0.3 : -0.3), seg: 5 });
    }
  }
  // Two dark amber glass pump bottles on a tiny wooden tray (right).
  K.box(0.20, 0.016, 0.12, cx + 0.46, y + 0.898, sZ + 0.04, "#b89974", { glow: 0.1 });
  for (const [bx, bh] of [[cx + 0.41, 0.15], [cx + 0.50, 0.12]]) {
    K.cyl(0.044, 0.044, bh, bx, y + 0.906 + bh / 2, sZ + 0.04, "#59341a", { tess: 10 });
    K.cyl(0.046, 0.046, bh * 0.38, bx, y + 0.906 + bh * 0.46, sZ + 0.04, "#f0e8dc", { tess: 10, glow: 0.2 });
    K.cyl(0.014, 0.014, 0.032, bx, y + 0.906 + bh + 0.016, sZ + 0.04, "#23201d", { tess: 7 });
  }

  // ---- Right zone (x: 14.72..15.885): fluted accent wall + tall recessed niche + floating toilet ----
  const rzX0 = 14.72;
  const rzX1 = ix1;
  const rzW = rzX1 - rzX0;
  const rzC = (rzX0 + rzX1) / 2; // 15.30
  const projD = 0.18;
  const projFront = iz1 - projD; // 6.205
  // Niche bounds: x = 14.94..15.66, y = 1.24..2.38, recessed all the way back to iz1.
  const nX0 = 14.94;
  const nX1 = 15.66;
  const nY0 = 1.24;
  const nY1 = 2.38;
  K.texBox(rzW, nY0, projD, rzC, y + nY0 / 2, iz1 - projD / 2, beigeWall, 1.8);
  K.texBox(rzW, wh - nY1, projD, rzC, y + nY1 + (wh - nY1) / 2, iz1 - projD / 2, beigeWall, 1.8);
  K.texBox(nX0 - rzX0, nY1 - nY0, projD, (rzX0 + nX0) / 2, y + (nY0 + nY1) / 2, iz1 - projD / 2, beigeWall, 1.4);
  K.texBox(rzX1 - nX1, nY1 - nY0, projD, (nX1 + rzX1) / 2, y + (nY0 + nY1) / 2, iz1 - projD / 2, beigeWall, 1.4);

  // Fine vertical 3D fluted ribs on the projecting wall & inside the recessed niche.
  const ribCount = 24;
  const ribStep = rzW / ribCount;
  for (let i = 0; i < ribCount; i += 1) {
    const rx = rzX0 + (i + 0.5) * ribStep;
    const col = i % 2 ? FLUTE_A : FLUTE_B;
    if (rx > nX0 + 0.01 && rx < nX1 - 0.01) {
      K.box(ribStep * 0.54, nY0, 0.016, rx, y + nY0 / 2, projFront - 0.008, col, { glow: 0.1 });
      K.box(ribStep * 0.54, wh - nY1, 0.016, rx, y + nY1 + (wh - nY1) / 2, projFront - 0.008, col, { glow: 0.1 });
      K.box(ribStep * 0.50, nY1 - nY0, 0.014, rx, y + (nY0 + nY1) / 2, iz1 - 0.007, "#d4c0a4", { glow: 0.18 });
    } else {
      K.box(ribStep * 0.54, wh, 0.016, rx, y + wh / 2, projFront - 0.008, col, { glow: 0.1 });
    }
  }
  // Tall recessed niche: warm golden LED strips at BOTH top and bottom + soft gradient washes.
  K.box(nX1 - nX0 - 0.02, 0.018, 0.028, rzC, y + nY1 - 0.012, iz1 - 0.05, LED, { glow: 1 });
  K.box(nX1 - nX0 - 0.02, 0.018, 0.028, rzC, y + nY0 + 0.012, iz1 - 0.05, LED, { glow: 0.95 });
  K.box(nX1 - nX0 - 0.02, 0.42, 0.004, rzC, y + nY1 - 0.21, iz1 - 0.018, null, { material: washDown });
  K.box(nX1 - nX0 - 0.02, 0.26, 0.004, rzC, y + nY0 + 0.13, iz1 - 0.018, null, { material: washUp });
  // Inside niche: clear glass vase with leafy branches (right) + two glowing white pillar candles (left).
  const gvX = rzC + 0.14;
  K.cyl(0.068, 0.078, 0.22, gvX, y + nY0 + 0.11, iz1 - 0.09, "#f5f1ea", { alpha: 0.32, tess: 10 });
  for (const [ox, rz, len] of [[-0.03, 0.62, 0.36], [-0.01, 0.28, 0.44], [0.02, -0.14, 0.40], [0.035, -0.44, 0.30]]) {
    const sx = gvX + ox;
    const sy = y + nY0 + 0.20;
    K.cyl(0.005, 0.007, len, sx - Math.sin(rz) * len * 0.5, sy + Math.cos(rz) * len * 0.5, iz1 - 0.09, "#4e6832", { rz, tess: 5 });
    for (const f of [0.46, 0.70, 0.90]) {
      K.ball(0.062 + (1 - f) * 0.03, sx - Math.sin(rz) * len * f, sy + Math.cos(rz) * len * f, iz1 - 0.09, f > 0.7 ? "#60843d" : "#4b6a2e", { sy: 0.52, sx: 1.35, rz: rz - 0.25, seg: 5 });
    }
  }
  for (const [px, ph] of [[rzC - 0.21, 0.11], [rzC - 0.11, 0.075]]) {
    K.cyl(0.052, 0.052, ph, px, y + nY0 + ph / 2, iz1 - 0.09, "#fff9ef", { tess: 10, glow: 0.38 });
    const fl = ctx.a.cyl(0.004, 0.016, 0.032, px, y + nY0 + ph + 0.02, iz1 - 0.09, "#ffcf70", { glow: 1, tess: 6 });
    if (flames) flames.push(fl);
  }

  // Brushed-gold rectangular flush plate above the toilet.
  K.box(0.22, 0.14, 0.016, rzC, y + 0.96, projFront - 0.014, GOLD, GOLD_G);
  for (const ox of [-0.045, 0.045]) K.box(0.07, 0.085, 0.018, rzC + ox, y + 0.96, projFront - 0.016, "#a07a44");

  // White wall-hung floating toilet (rounded bowl + flat lid, floating ~0.18 m off the floor).
  const tZ = projFront - 0.28;
  K.box(0.36, 0.26, 0.30, rzC, y + 0.30, projFront - 0.15, CERAMIC, { glow: 0.04 });
  K.cyl(0.36, 0.28, 0.26, rzC, y + 0.30, tZ - 0.04, CERAMIC, { tess: 14, glow: 0.04 });
  K.box(0.38, 0.032, 0.32, rzC, y + 0.442, projFront - 0.16, "#fbf9f6", { glow: 0.05 });
  K.cyl(0.38, 0.38, 0.032, rzC, y + 0.442, tZ - 0.04, "#fbf9f6", { tess: 14, glow: 0.05 });
  ctx.spot?.({ kind: "toilet", x: rzC, y: y + 0.01, z: tZ - 0.04, heading: Math.PI, exitX: rzC, exitY: y, exitZ: tZ - 0.85, reach: 1.45, floorY: y });
  ctx.pickup?.("soap", cx - 0.38, y + 0.89, sZ + 0.04);

  // ---- Cohesive south-half details: brushed-gold towel bar on right wall (clear of walkway) ----
  K.cyl(0.014, 0.014, 0.62, ix1 - 0.08, y + 1.32, 3.25, GOLD, { rx: Math.PI / 2, tess: 8, ...GOLD_G });
  K.box(0.04, 0.46, 0.38, ix1 - 0.085, y + 1.10, 3.25, "#b3a99c", { glow: 0.14 });

  // Solid colliders (doorway x = 13.55..14.45, z = 0.5 and shower entry x = 12.50..13.26 stay open).
  box(cx, y + 0.48, vZ, vW + 0.04, 0.92, vD + 0.04);
  box(rzC, y + 0.32, projFront - 0.26, 0.42, 0.56, 0.54);
  box(shX1 - 0.01, y + glH / 2, (shZ0 + shZ1) / 2, 0.04, glH, shD);
  box(shX0 + 0.19, y + glH / 2, shZ0, 0.38, glH, 0.04);
  box(rzC, y + wh / 2, iz1 - projD / 2, rzW, wh, projD);
  r.occ.push([r.x0, 4.7, r.x1, r.z1]);
  return true;
}
