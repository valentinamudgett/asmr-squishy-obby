/**
 * Rooms that belong only to the Terrace mansion (man-terrace). Other home styles never call these.
 * Placement uses the interior frame: x across, z back, y up from that room's floor.
 */
import { Quaternion } from "@babylonjs/core";
import * as F from "./cityFurniture.js";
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
    room("entrance", "entrance", "foyer", 0, -5, -10, 5, -2, { tall: true }),
    room("living", "living", "living", 0, -5, -2, 6, 12, { tall: true, shift: [11, 2] }),
    room("kitchen", "kitchen", "kitchen", 0, -16, 0, -5, 12, { shift: [-10.5, 2] }),
    room("dining", "dining", "dining", 0, -27, 6, -16, 12, { shift: [-11, 16], floor: ["wood", "#e6d3b4", "#000"] }),
    room("hall0", "hall", "hallway", 0, -24, -9, -5, -7),
    room("bedC", "bedroom", "bedroom", 0, -16, -16, -5, -9, { terrace: "c", shift: [-21, -6] }),
    room("garage", "garage", "garage", 0, -24, -18, -16, -9, { shift: [-40, -15] }),
    room("movie", "movie", "movieRoom", 0, -13.6, -7, -5, 0, { terrace: "theater", shift: [-18.6, -4], noWindows: true, floor: ["carpet", "#e4d8c8", "#000"] }),
    room("stairwell", "hall", "basement", 0, -16, -7, -13.6, 0, { noWindows: true }),
    room("stairHall", "hall", "hallway", 0, 5, -10, 12, -2, { tall: true }),
    room("laundry", "laundry", "laundry", 0, 6, -2, 10, 4, { shift: [1, -6] }),
    room("powder", "bath", "bathroom", 0, 6, 4, 10, 12),
    room("game", "game", "gameRoom", 0, 12, -12, 23, -2),
    room("sitting", "sitting", "sitting", 0, 10, -2, 23, 12),
    room("deck", "poolDeck", "poolDeck", 0, -27, 12, 23, 41, { out: true }),
    room("hall1", "hall", "hallway", 1, 6, -2, 23, 0.5),
    room("bed2", "bedroom", "bedroom", 1, 12, -12, 23, -2, { terrace: "a", shift: [7, -2] }),
    room("bed3", "bedroom", "bedroom", 1, 6, 0.5, 12, 8, { terrace: "b", shift: [1, -2] }),
    room("mainBath", "bath", "bathroom", 1, 12, 0.5, 16, 6.5),
    room("main", "bedroom", "mainBedroom", 1, 16, 0.5, 23, 6.5, { main: true, terrace: "d", shift: [21, -3.5] }),
    room("balcony", "balcony", "balcony", 1, 16, 6.5, 23, 8.5, { out: true }),
    room("basement", "basement", "basement", 2, -16, -8, 18, 12, { noWindows: true }),
  ];
  layout.doors = [
    door(0, "x", -10, 0, 1.8, { exit: true, double: true }),
    door(0, "x", -2, -0.6, 4, { kind: "open", h: 3.4 }),
    door(0, "z", -5, -8, 2, { kind: "open", h: 3.2 }),
    door(0, "z", 5, -8, 2, { kind: "open", h: 3.4 }),
    door(0, "x", -9, -10, 1.0),
    door(0, "x", -9, -20, 1.4),
    door(0, "x", -7, -6.2, 1.2),
    door(0, "x", -7, -14.8, 1.2),
    door(0, "z", -5, 8.5, 2.6, { kind: "open", h: 3.4 }),
    door(0, "x", 12, -7.1, 1.6, { double: true }),
    door(0, "z", -16, 9, 2.4, { kind: "open", h: 3.2 }),
    door(0, "z", 6, 1, 0.9),
    door(0, "z", 6, 8, 0.9),
    door(0, "z", 12, -3, 1.2),
    door(0, "x", -2, 17, 1.4),
    door(0, "x", 12, 16, 1.6, { kind: "glass" }),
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
  layout.roof = null;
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
  if (kind === "garage") return garage(r, api);
  if (kind === "bedroom" && r.terrace) return bedroom(r, api);
  if (kind === "laundry") return laundry(r, api);
  if (kind === "basement") return basement(r, api);
  if (kind === "dining") return diningRoom(r, api);
  if (kind === "entrance") return foyer(r, api);
  if (kind === "movie" && r.terrace === "theater") return theater(r, api);
  return false;
}

function spot(api, x, z, ry, r, lift = 0) {
  return F.frame(api.ctx, x + (api.dx ?? 0), z + (api.dz ?? 0), ry, r.y + lift);
}

function living(r, api) {
  const { K, ctx, flames } = api;
  ctx.ceil = r.h;
  const y = r.y;
  // White crown and a band where the upper floor would have been.
  for (const hy of [r.h - 0.18, 3.62]) {
    K.box(r.x1 - r.x0 - 0.3, 0.1, 0.08, (r.x0 + r.x1) / 2, y + hy, r.z0 + 0.12, CREAM);
    K.box(r.x1 - r.x0 - 0.3, 0.1, 0.08, (r.x0 + r.x1) / 2, y + hy, r.z1 - 0.12, CREAM);
    K.box(0.08, 0.1, r.z1 - r.z0 - 0.3, r.x0 + 0.12, y + hy, (r.z0 + r.z1) / 2, CREAM);
    K.box(0.08, 0.1, r.z1 - r.z0 - 0.3, r.x1 - 0.12, y + hy, (r.z0 + r.z1) / 2, CREAM);
  }
  for (const [px, pz] of [[-14.6, 0], [-14.6, 6], [-7.2, 0], [-7.2, 6]]) {
    K.box(0.28, r.h - 0.3, 0.28, px, y + r.h / 2, pz, CREAM);
  }
  const fire = spot(api, -7.4, -3.55, Math.PI, r);
  flames.push(...F.fireplace(fire, { kind: "classic", w: 1.7, ceil: 2.35 }));
  fire.box(0.9, 1.15, 0.04, 0, 2.35, 0.12, "#c9a46a");
  fire.box(0.74, 0.98, 0.02, 0, 2.35, 0.09, "#e09040");
  fire.ball(0.16, 0, 2.62, 0.07, "#f0d2b0", { seg: 8 });
  fire.box(0.28, 0.38, 0.02, 0, 2.22, 0.07, "#8a4030");
  for (const x of [-1.7, 1.7]) {
    const pot = spot(api, -7.4 + x, -3.15, 0, r);
    pot.cyl(0.42, 0.36, 0.4, 0, 0.2, 0, CREAM, { tess: 12 });
    pot.ball(0.55, 0, 0.7, 0, "#3f8a4a", { seg: 8 });
    pot.ball(0.38, 0, 1.05, 0, "#4e9a52", { seg: 7 });
    pot.solid(0.45, 0.4, 0.45, 0, 0.2, 0);
  }
  F.piano(spot(api, -14.2, 2.2, -Math.PI / 2, r));
  F.rug(spot(api, -11, 3.6, 0, r), { w: 6.2, d: 4.2, hex: "#f3eee4" });
  F.sofa(spot(api, -11.6, 4.8, 0, r), { w: 3.2, fabric: CREAM, pillows: ["#e7d3c4", CREAM] });
  F.sofa(spot(api, -8.4, 3.2, Math.PI / 2, r), { w: 2.6, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  F.coffeeTable(spot(api, -10.6, 3.3, 0, r), { w: 1.15, round: true, top: CREAM });
  F.ringChandelier(spot(api, -11, 3.2, 0, r), 0, 0, r.h - 1.7, 1.7, { crystal: true });
  return true;
}

/**
 * Lounge on the right, reading nook on the left. The strip between them (x 14.6..18.4) is the
 * walk from the game-room door (x ≈ 17, z = -2) to the glass deck door (x ≈ 16, z = 12).
 */
function sittingRoom(r, api) {
  const { ctx } = api;
  ctx.ceil = r.h;
  r.occ.push([14.6, r.z0, 18.4, r.z1]);
  F.rug(spot(api, 20.7, 4.7, 0, r), { w: 3.6, d: 4.6, hex: "#f3eee4" });
  F.sofa(spot(api, 20.7, 2.95, Math.PI, r), { w: 2.5, fabric: CREAM, pillows: ["#b7c9dc", CREAM] });
  F.sofa(spot(api, 20.7, 6.45, 0, r), { w: 2.5, fabric: CREAM, pillows: [BLUSH, CREAM] });
  F.coffeeTable(spot(api, 20.7, 4.7, 0, r), { w: 1.1, round: true, top: CREAM });
  F.armchair(spot(api, 22.25, 4.7, Math.PI / 2, r), { fabric: BLUSH });
  F.floorLamp(spot(api, 22.45, 2.95, 0, r), 0, 0);
  F.plantPot(spot(api, 22.4, 6.45, 0, r), 0, 0, "fiddle");
  F.ringChandelier(spot(api, 20.7, 4.7, 0, r), 0, 0, r.h - 0.75, 1.1, { crystal: true });
  F.bookshelf(spot(api, 20.4, -1.72, Math.PI, r), { w: 2.4, h: 2.2 });
  F.plantPot(spot(api, 22.45, -1.45, 0, r), 0, 0, "palm");
  barCart(spot(api, 21.2, 11.67, 0, r));
  F.plantPot(spot(api, 22.45, 11.45, 0, r), 0, 0, "bird");
  r.occ.push([18.9, r.z0, r.x1, 7.0], [20.6, 11.2, r.x1, r.z1]);
  F.bookshelf(spot(api, 10.28, 0.8, -Math.PI / 2, r), { w: 2.4, h: 2.2 });
  F.rug(spot(api, 12.4, 3.3, 0, r), { w: 2.8, round: true, hex: "#efe3d6" });
  F.armchair(spot(api, 11.3, 3.3, -Math.PI / 2, r), { fabric: CREAM });
  F.armchair(spot(api, 13.5, 3.3, Math.PI / 2, r), { fabric: CREAM });
  const side = spot(api, 12.4, 3.3, 0, r);
  side.cyl(0.6, 0.6, 0.04, 0, 0.55, 0, WOOD, { tess: 18 });
  side.cyl(0.08, 0.08, 0.53, 0, 0.27, 0, WOOD_DARK, { tess: 8 });
  side.cyl(0.36, 0.36, 0.03, 0, 0.015, 0, WOOD_DARK, { tess: 14 });
  F.tableLamp(side, 0.1, 0.57, 0);
  F.books(side, -0.14, 0.57, 0.06, 2);
  side.solid(0.5, 0.58, 0.5, 0, 0.29, 0);
  F.floorLamp(spot(api, 10.5, 4.25, 0, r), 0, 0);
  F.wallArt(spot(api, 10.1, 6.2, -Math.PI / 2, r), { w: 1.3, h: 0.85, y: 1.6, motif: "palm" });
  F.desk(spot(api, 10.41, 9.0, -Math.PI / 2, r), { w: 1.3 });
  F.plantPot(spot(api, 10.45, -1.45, 0, r), 0, 0, "snake");
  F.plantPot(spot(api, 10.45, 11.45, 0, r), 0, 0, "small");
  r.occ.push([r.x0, r.z0, 14.2, 4.8], [r.x0, 5.6, 11.5, r.z1]);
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

function kitchen(r, api) {
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  K.box(r.x1 - r.x0 - 0.4, 0.06, r.z1 - r.z0 - 0.4, 0, y + r.h - 0.1, (r.z0 + r.z1) / 2, "#ecd9b8");
  for (const z of [2.2, 4.2, 6.4, 8.4]) K.box(r.x1 - r.x0 - 0.5, 0.16, 0.12, 0, y + r.h - 0.22, z, WOOD_DARK);
  const back = spot(api, 0, 9.68, 0, r);
  // Fridge under a soft arch, then the run, then a double oven. The yard door sits further right.
  back.box(0.86, 1.9, 0.66, -3.7, 0.95, 0, "#c4b5a4");
  back.cyl(0.42, 0.42, 0.04, -3.7, 1.35, -0.34, "#dfe6ea", { rx: Math.PI / 2, tess: 16 });
  back.box(0.7, 0.55, 0.36, -3.7, 2.25, 0.05, CREAM);
  back.cyl(0.95, 0.95, 0.16, -3.7, 2.15, 0.05, CREAM, { rx: Math.PI / 2, arc: 0.5, tess: 16 });
  back.box(2.5, 0.86, 0.6, -1.15, 0.48, 0, CREAM);
  back.fbox(2.55, 0.05, 0.66, -1.15, 0.94, 0, "marble", "#f4f0e8", "#d5cdc2");
  back.box(2.5, 0.7, 0.04, -1.15, 1.35, 0.28, "#d9d3c8");
  back.box(1.6, 0.7, 0.34, -1.5, 1.9, 0.12, CREAM);
  back.box(0.7, 0.16, 0.5, 0.55, 1.7, 0.05, "#cfc8be");
  back.box(0.9, 0.06, 0.28, -2.3, 1.55, 0.16, WOOD);
  back.box(0.9, 0.06, 0.28, -2.3, 1.85, 0.16, WOOD);
  for (const [dx, dy] of [[-0.25, 1.58], [0.05, 1.58], [-0.1, 1.88]]) back.cyl(0.1, 0.1, 0.16, -2.3 + dx, dy, 0.02, CREAM, { tess: 8 });
  back.ball(0.16, -2.05, 1.78, 0.02, "#3f8a4a", { seg: 6 });
  back.box(0.7, 0.55, 0.62, 1.55, 0.32, 0, "#2a2c31");
  back.box(0.7, 0.55, 0.62, 1.55, 0.9, 0, "#2a2c31");
  for (const hy of [0.32, 0.9]) back.cyl(0.28, 0.28, 0.04, 1.55, hy, -0.32, "#1a1c20", { rx: Math.PI / 2, tess: 14 });
  back.box(0.72, 0.7, 0.34, 1.55, 1.85, 0.1, CREAM);
  back.solid(2.5, 0.95, 0.62, -1.15, 0.48, 0);
  back.solid(0.86, 2.1, 0.66, -3.7, 1.05, 0);
  back.solid(0.75, 1.7, 0.64, 1.55, 0.85, 0);
  const isle = spot(api, -0.4, 5.3, 0, r);
  isle.box(3.3, 0.85, 1.05, 0, 0.42, 0, WOOD);
  for (let i = 0; i < 12; i += 1) isle.box(0.06, 0.78, 0.04, -1.45 + i * 0.26, 0.42, -0.52, WOOD_DARK);
  isle.fbox(3.45, 0.06, 1.2, 0, 0.88, 0, "marble", "#f6f2ea", "#ddd4c8");
  isle.solid(3.4, 0.95, 1.15, 0, 0.48, 0);
  for (const x of [-0.95, 0, 0.95]) stool(spot(api, -0.4 + x, 4.35, 0, r));
  return true;
}

function stool(p) {
  p.box(0.42, 0.05, 0.42, 0, 0.46, 0, WOOD);
  p.box(0.06, 0.46, 0.4, -0.2, 0.23, 0.05, WOOD, { rz: 0.15 });
  p.box(0.06, 0.46, 0.4, 0.2, 0.23, 0.05, WOOD, { rz: -0.15 });
  p.box(0.4, 0.42, 0.04, 0, 0.72, 0.16, "#e6d7b8");
  for (let i = 0; i < 4; i += 1) p.box(0.36, 0.015, 0.012, 0, 0.58 + i * 0.08, 0.145, WOOD_DARK);
  p.solid(0.46, 0.7, 0.46, 0, 0.35, 0);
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
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const deck = spot(api, 10.4, -6.6, 0, r);
  deck.box(8.2, 0.55, 4.6, 0, 0.275, 0, WOOD);
  deck.box(8.2, 0.04, 4.6, 0, 0.56, 0, "#e8d3ae");
  deck.solid(8.2, 0.55, 4.6, 0, 0.275, 0);
  for (const [z, h] of [[-4.05, 0.42], [-3.55, 0.28], [-3.05, 0.14]]) {
    const step = spot(api, 10.4, z, 0, r);
    step.box(1.35, h, 0.48, 0, h / 2, 0, WOOD);
    step.solid(1.35, h, 0.48, 0, h / 2, 0);
  }
  K.box(0.08, 0.7, 4.4, 6.35, y + 0.9, -6.6, CREAM);
  K.box(0.08, 0.7, 4.4, 14.45, y + 0.9, -6.6, CREAM);
  const up = spot(api, 10.2, -7.2, Math.PI, r, 0.58);
  F.bed(up, { w: 1.9, duvet: CREAM, nightstands: false });
  const shelf = spot(api, 10.2, -9.55, Math.PI, r, 0.58);
  for (const hy of [0.45, 0.95, 1.45]) {
    shelf.box(3.2, 0.06, 0.28, 0, hy, 0, WOOD);
    shelf.box(2.4, 0.22, 0.06, 0, hy + 0.16, -0.08, CREAM);
  }
  shelf.solid(3.2, 1.6, 0.3, 0, 0.8, 0);
  const lamp = spot(api, 7.2, -8.4, 0, r, 0.58);
  lamp.cyl(0.04, 0.04, 1.35, 0, 0.7, 0, WOOD, { tess: 6 });
  lamp.cyl(0.28, 0.42, 0.22, 0, 1.45, 0, "#f0d050", { glow: 0.7, tess: 10 });
  const guitar = spot(api, 7.4, -6.2, 0.4, r, 0.58);
  guitar.ball(0.28, 0, 0.35, 0, WOOD_DARK, { seg: 8, sy: 1.3 });
  guitar.box(0.06, 0.7, 0.04, 0, 0.85, 0, WOOD);
  F.plantPot(spot(api, 13.2, -8.2, 0, r, 0.58), 0, 0, "fiddle");
  F.dresser(spot(api, 13.6, -2.2, Math.PI / 2, r), { w: 1.3 });
  F.rug(spot(api, 8.2, -2.4, 0, r), { w: 2.4, d: 1.8, hex: CREAM });
  const pouf = spot(api, 8.2, -2.2, 0, r);
  pouf.cyl(0.7, 0.7, 0.4, 0, 0.22, 0, CREAM, { tess: 16 });
  pouf.solid(0.7, 0.4, 0.7, 0, 0.2, 0);
  return true;
}

function bedB(r, api) {
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  for (const z of [4, 6.2, 8.4]) K.box(r.x1 - r.x0 - 0.4, 0.1, 0.1, (r.x0 + r.x1) / 2, y + r.h - 0.16, z, "#e7d7b8");
  const bed = spot(api, 8.6, 8.6, 0, r);
  F.bed(bed, { w: 1.7, duvet: CREAM });
  for (const [x, z] of [[-0.95, 1.05], [0.95, 1.05], [-0.95, -1.15], [0.95, -1.15]]) {
    bed.box(0.08, 2.15, 0.08, x, 1.15, z, CREAM);
    bed.box(0.35, 1.5, 0.02, x, 1.3, z - 0.15, BLUSH, { alpha: 0.45 });
  }
  bed.box(2.1, 0.08, 0.08, 0, 2.15, 1.05, CREAM);
  bed.box(0.08, 0.08, 2.3, -0.95, 2.15, -0.05, CREAM);
  bed.box(0.08, 0.08, 2.3, 0.95, 2.15, -0.05, CREAM);
  bed.box(1.5, 0.04, 1.6, 0, 2.2, 0, CREAM);
  F.sofa(spot(api, 8.2, 6.3, Math.PI, r), { w: 2.2, fabric: CREAM, pillows: [BLUSH, CREAM] });
  const bear = spot(api, 8.2, 6.05, 0, r);
  bear.ball(0.22, 0, 0.55, 0, "#f3e6d4", { seg: 8 });
  bear.ball(0.1, 0, 0.72, 0, "#f7efe4", { seg: 6 });
  F.rug(spot(api, 8, 6.6, 0, r), { w: 3.4, d: 2.6, hex: "#f6f1e6" });
  for (let i = -3; i <= 3; i += 1) {
    const rug = spot(api, 8, 6.6, 0, r);
    rug.box(3.1, 0.012, 0.12, 0, 0.02, i * 0.28, i % 2 ? "#efe6d8" : "#f7f3ea");
  }
  const otto = spot(api, 6.6, 4.3, 0, r);
  otto.cyl(0.85, 0.85, 0.38, 0, 0.2, 0, CREAM, { tess: 18 });
  if (!api.low) for (let i = 0; i < 6; i += 1) otto.ball(0.06, Math.sin(i) * 0.18, 0.4, Math.cos(i) * 0.18, "#f3efe6", { seg: 4 });
  otto.solid(0.85, 0.4, 0.85, 0, 0.2, 0);
  const side = spot(api, 7.8, 4.15, 0, r);
  side.cyl(0.38, 0.38, 0.4, 0, 0.22, 0, CREAM, { tess: 12 });
  side.solid(0.4, 0.4, 0.4, 0, 0.2, 0);
  const vanity = spot(api, 5.45, 6.4, -Math.PI / 2, r);
  vanity.box(1.1, 0.75, 0.45, 0, 0.4, 0, CREAM);
  vanity.box(1.0, 0.7, 0.28, 0, 1.35, 0.08, CREAM);
  vanity.box(0.45, 0.7, 0.02, 0, 1.4, -0.08, "#f8f4ee");
  vanity.cyl(0.55, 0.7, 0.03, 0.15, 1.55, -0.12, "#e6c56a", { rx: Math.PI / 2, tess: 18 });
  vanity.solid(1.1, 0.8, 0.48, 0, 0.4, 0);
  const stool = spot(api, 5.9, 6.4, 0, r);
  stool.cyl(0.32, 0.32, 0.08, 0, 0.42, 0, BLUSH, { tess: 10 });
  stool.cyl(0.04, 0.04, 0.4, 0, 0.2, 0, "#e6c56a", { tess: 6 });
  F.dresser(spot(api, 5.5, 8.2, -Math.PI / 2, r), { w: 0.9, mirror: false });
  const ch = spot(api, 7.2, 6.2, 0, r);
  ch.cyl(0.02, 0.02, 0.4, 0, r.h - 0.25, 0, "#d4af37", { tess: 4 });
  ch.ring(0.7, 0.035, 0, r.h - 0.5, 0, "#d4af37");
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ch.cyl(0.035, 0.035, 0.14, Math.sin(a) * 0.26, r.h - 0.68, Math.cos(a) * 0.26, "#f6efe2", { tess: 6 });
    ch.ball(0.035, Math.sin(a) * 0.26, r.h - 0.58, Math.cos(a) * 0.26, "#ffe0a0", { glow: 0.8, seg: 4 });
  }
  if (!api.low) {
    for (let i = 0; i < 12; i += 1) {
      const z = 4.2 + (i % 4) * 1.2;
      const hy = 1.1 + Math.floor(i / 4) * 0.7;
      K.ball(0.08, 5.18, y + hy, z, i % 2 ? "#e7a0b4" : "#f2c9d2", { seg: 5 });
      K.ball(0.06, 5.22, y + hy - 0.12, z + 0.1, "#7dba78", { seg: 4 });
    }
  }
  return true;
}

function bedC(r, api) {
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  F.bed(spot(api, 8.2, -8.4, Math.PI, r), { w: 1.45, duvet: "#f4f4f4" });
  const wave = spot(api, 8.2, -8.2, 0, r);
  for (let i = 0; i < 4; i += 1) wave.box(1.3, 0.04, 0.35, 0, 0.7, -0.2 + i * 0.28, i % 2 ? "#ffffff" : "#e6e6e6");
  for (const x of [6.3, 10.1]) {
    const c = spot(api, x, -9.7, 0, r);
    c.box(0.12, 2.2, 0.06, 0, 1.3, 0, CREAM);
    c.box(0.35, 1.8, 0.04, 0.2, 1.3, 0, CREAM);
    c.box(0.28, 1.5, 0.02, 0.15, 1.35, -0.02, "#f7f7f7");
  }
  if (!api.low) {
    for (let i = 0; i < 10; i += 1) {
      const x = 6.2 + i * 0.85;
      K.ball(0.05, x, y + r.h - 0.18 - Math.sin(i * 0.7) * 0.08, -6.2, "#fff6d2", { glow: 1, seg: 4 });
    }
  }
  const desk = spot(api, 13.4, -9.45, Math.PI, r);
  desk.box(2.2, 0.06, 0.55, 0, 0.78, 0, WOOD);
  desk.box(2.2, 0.7, 0.5, 0, 0.4, 0.04, CREAM);
  desk.box(1.4, 0.45, 0.32, -0.3, 1.55, 0.1, CREAM);
  desk.box(0.7, 0.4, 0.04, 0.55, 1.15, -0.2, "#1c2430");
  desk.box(0.62, 0.32, 0.02, 0.55, 1.15, -0.23, "#243044", { glow: 0.35 });
  desk.box(0.45, 0.45, 0.4, 0, 0.48, -0.7, CREAM);
  desk.solid(2.2, 0.8, 0.55, 0, 0.4, 0);
  F.plantPot(spot(api, 12.2, -8.6, 0, r), 0, 0, "small");
  return true;
}

function bedD(r, api) {
  const { ctx } = api;
  ctx.ceil = r.h;
  // Balcony door is at z = 10, x ≈ -1.5. Furniture stays clear of that opening.
  F.bed(spot(api, -3.5, 6.4, -Math.PI / 2, r), { w: 1.7, duvet: CREAM });
  const bench = spot(api, -2.1, 6.4, -Math.PI / 2, r);
  bench.box(1.3, 0.08, 0.4, 0, 0.42, 0, WOOD);
  bench.box(1.2, 0.06, 0.32, 0, 0.48, 0, "#e7d3c4");
  for (const x of [-0.5, 0.5]) bench.box(0.06, 0.4, 0.32, x, 0.2, 0, WOOD);
  bench.solid(1.3, 0.5, 0.42, 0, 0.25, 0);
  F.wallArt(spot(api, -4.7, 6.4, -Math.PI / 2, r), { w: 1.3, h: 0.8, y: 1.7, motif: "skyline" });
  for (const x of [-3.9, -3.5, -3.1]) F.pendant(spot(api, x, 6.4, 0, r), 0, 0, r.h, r.h - 0.7, { kind: "globe" });
  F.lounger(spot(api, 0.6, 6.2, Math.PI / 2, r));
  F.plantPot(spot(api, 0.4, 8.2, 0, r), 0, 0, "snake");
  return true;
}

function laundry(r, api) {
  const { ctx } = api;
  ctx.ceil = r.h;
  // One run along the back wall, facing into the room. The door is on the left wall, so the floor in front of it stays clear.
  const machines = spot(api, 6.15, 9.35, 0, r);
  for (const [hy, doorY] of [[0.45, 0.5], [1.4, 1.45]]) {
    machines.box(0.75, 0.85, 0.62, 0, hy, 0, "#c4b5a4");
    machines.cyl(0.32, 0.32, 0.05, 0, doorY, -0.32, "#e7eef2", { rx: Math.PI / 2, tess: 16 });
    machines.cyl(0.18, 0.18, 0.02, 0, doorY, -0.35, "#d5dee6", { rx: Math.PI / 2, tess: 12 });
    machines.box(0.28, 0.1, 0.02, 0.16, hy + 0.28, -0.33, CREAM);
  }
  machines.box(0.8, 0.38, 0.34, 0, 2.12, 0.06, CREAM);
  machines.solid(0.78, 2.2, 0.62, 0, 1.12, 0.04);
  const art = spot(api, 5.22, 8.7, -Math.PI / 2, r);
  for (const hy of [1.15, 1.9]) {
    art.box(0.5, 0.42, 0.03, 0, hy, 0, WOOD);
    art.box(0.38, 0.3, 0.01, 0, hy, -0.02, "#f3e6d4");
    art.ball(0.08, -0.06, hy + 0.04, -0.03, "#e07a3a", { seg: 5 });
    art.ball(0.06, 0.08, hy - 0.04, -0.03, "#c45a28", { seg: 5 });
  }
  const sink = spot(api, 7.75, 9.35, 0, r);
  sink.box(1.7, 0.78, 0.52, 0, 0.42, 0, CREAM);
  sink.box(1.6, 0.05, 0.54, 0, 0.84, 0, STONE);
  sink.box(0.42, 0.08, 0.3, 0, 0.86, -0.02, "#e4e8ea");
  sink.cyl(0.03, 0.03, 0.26, 0.12, 1.05, -0.02, "#c5ccd2", { tess: 6 });
  sink.cyl(0.03, 0.03, 0.14, 0.12, 1.16, -0.08, "#c5ccd2", { rx: Math.PI / 2, tess: 6 });
  sink.cyl(0.08, 0.1, 0.14, -0.4, 0.94, -0.02, CREAM, { tess: 8 });
  sink.cyl(0.015, 0.015, 0.28, -0.4, 1.16, -0.02, "#8a6a42", { tess: 4, rx: 0.18 });
  sink.cyl(0.012, 0.012, 0.22, -0.32, 1.12, 0.02, "#a08050", { tess: 4, rx: -0.22 });
  sink.box(1.45, 0.04, 0.2, 0, 1.4, -0.02, WOOD);
  sink.box(1.45, 0.04, 0.2, 0, 1.7, -0.02, WOOD);
  for (const [x, hy] of [[-0.35, 1.44], [0.12, 1.44], [0.42, 1.44], [-0.15, 1.74]]) {
    sink.cyl(0.09, 0.09, 0.14, x, hy, -0.02, CREAM, { tess: 8 });
  }
  sink.cyl(0.07, 0.07, 0.2, 0.5, 1.82, -0.02, CREAM, { rx: Math.PI / 2, tess: 8 });
  sink.ball(0.12, -0.12, 1.66, -0.02, "#6fa86a", { seg: 6 });
  sink.solid(1.7, 0.9, 0.52, 0, 0.45, 0.02);
  const basket = spot(api, 7.3, 6.3, 0, r);
  basket.box(0.55, 0.28, 0.4, 0, 0.16, 0, CREAM);
  basket.box(0.48, 0.06, 0.32, 0, 0.28, 0, "#7eb8b0");
  basket.ball(0.12, -0.08, 0.32, 0, "#3d8fbf", { seg: 5 });
  basket.ball(0.1, 0.1, 0.3, 0.05, "#8fd0c4", { seg: 5 });
  basket.solid(0.5, 0.28, 0.36, 0, 0.14, 0);
  return true;
}

function basement(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  const pane = "#d7eaf3";
  const trim = "#f7f4ef";
  const wall = "#f4f1ea";
  // Side walls are windows onto the pool, not blank glass sheets.
  for (const [x, face] of [[-4, 1], [9, -1]]) {
    K.box(0.14, 2.7, 8, x, y + 1.4, 6.2, wall);
    K.box(0.05, 1.35, 4.8, x + face * 0.04, y + 1.55, 6.2, pane, { alpha: 0.4 });
    K.box(0.08, 0.08, 5, x + face * 0.06, y + 0.84, 6.2, trim);
    K.box(0.08, 0.08, 5, x + face * 0.06, y + 2.26, 6.2, trim);
    K.box(0.08, 1.42, 0.08, x + face * 0.06, y + 1.55, 3.8, trim);
    K.box(0.08, 1.42, 0.08, x + face * 0.06, y + 1.55, 8.6, trim);
    K.box(0.06, 1.42, 0.06, x + face * 0.07, y + 1.55, 6.2, "#e7e2d8");
  }
  K.box(0.35, 0.06, 8.8, -1.35, y + 0.04, 5.8, "#d8cfc2");
  K.box(0.35, 0.06, 8.8, 7.35, y + 0.04, 5.8, "#d8cfc2");
  K.box(8.6, 0.06, 0.3, 3, y + 0.04, 1.35, "#d8cfc2");
  K.box(8.6, 0.06, 0.3, 3, y + 0.04, 10.35, "#d8cfc2");
  // The wall at the end of the pool is a window.
  K.box(8.6, 2.7, 0.16, 3, y + 1.4, 10.72, wall);
  K.box(5.6, 1.4, 0.05, 3, y + 1.55, 10.6, pane, { alpha: 0.4 });
  K.box(5.8, 0.08, 0.1, 3, y + 0.82, 10.58, trim);
  K.box(5.8, 0.08, 0.1, 3, y + 2.28, 10.58, trim);
  K.box(0.08, 1.46, 0.1, 0.2, y + 1.55, 10.58, trim);
  K.box(0.08, 1.46, 0.1, 5.8, y + 1.55, 10.58, trim);
  K.box(0.06, 1.46, 0.08, 2.1, y + 1.55, 10.56, "#e7e2d8");
  K.box(0.06, 1.46, 0.08, 3.9, y + 1.55, 10.56, "#e7e2d8");
  F.plantPot(spot(api, -8.2, 7.4, 0, r), 0, 0, "fiddle");
  if (!low) {
    F.lounger(spot(api, 8.15, 4.2, Math.PI / 2, r));
    F.lounger(spot(api, 8.15, 7.2, Math.PI / 2, r));
    for (const z of [3.2, 5.4, 8.2]) F.plantPot(spot(api, 8.3, z, 0, r), 0, 0, z === 5.4 ? "palm" : "fiddle");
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
  F.plantPot(spot(api, -12.3, 11.3, 0, r), 0, 0, "palm");
  return true;
}

function diningRoom(r, api) {
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  for (const x of [-14.2, -11.2, -8.2]) K.box(0.12, 0.14, r.z1 - r.z0 - 0.5, x, y + r.h - 0.16, (r.z0 + r.z1) / 2, WOOD);
  for (const x of [-14.4, -7.2]) {
    const z = -4.22;
    K.box(1.4, 1.6, 0.03, x, y + 1.6, z, "#f3f0ea");
    K.box(1.52, 0.04, 0.04, x, y + 0.82, z, CREAM);
    K.box(1.52, 0.04, 0.04, x, y + 2.38, z, CREAM);
    K.box(0.04, 1.58, 0.04, x - 0.74, y + 1.6, z, CREAM);
    K.box(0.04, 1.58, 0.04, x + 0.74, y + 1.6, z, CREAM);
  }
  for (let i = 0; i < 6; i += 1) K.box(0.06, 2.6, 0.08, -15.2 + i * 1.5, y + 1.6, -9.85, "#1a1c20");
  const cab = spot(api, -15.55, -7, Math.PI / 2, r);
  cab.box(2.2, 2.3, 0.08, 0, 1.35, 0, "#1a1c20");
  cab.box(2.0, 2.05, 0.03, 0, 1.35, -0.04, "#d5e6ee", { alpha: 0.35 });
  for (const hy of [0.7, 1.25, 1.8]) cab.box(1.9, 0.04, 0.28, 0, hy, 0.08, "#3a3d44");
  cab.solid(2.2, 2.3, 0.35, 0, 1.2, 0.05);
  const table = spot(api, -11, -7.1, 0, r);
  table.box(3.3, 0.06, 1.02, 0, 0.74, 0, "#2a241c");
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
  const light = spot(api, -11, -7.1, 0, r);
  light.box(2.6, 0.05, 0.05, 0, 2.35, 0, "#1a1c20");
  for (let i = 0; i < 5; i += 1) {
    const x = -1.0 + i * 0.5;
    light.cyl(0.012, 0.012, 0.28, x, 2.15, 0, "#1a1c20", { tess: 4 });
    light.ball(0.14, x, 1.95, 0, "#e8c56a", { glow: 0.7, seg: 6 });
  }
  const board = spot(api, -7.3, -4.42, Math.PI, r);
  board.box(2.3, 0.75, 0.45, 0, 0.5, 0, "#2a241c");
  board.solid(2.3, 0.8, 0.48, 0, 0.4, 0);
  F.wallArt(board, { w: 0.7, h: 0.55, y: 1.55, motif: "abstract" });
  F.wallArt(board.sub(0.9, 0), { w: 0.55, h: 0.7, y: 1.55, motif: "palm" });
  board.box(0.06, 0.55, 0.04, -1.15, 1.45, -0.02, "#e8c56a", { glow: 0.35 });
  F.plantPot(spot(api, -5.7, -4.7, 0, r), 0, 0, "fiddle");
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

/** Terracotta courtyard fountain: quatrefoil basin, scalloped middle bowl, small upper bowl, finial. */
function tieredFountain(p) {
  const clay = "#c47858";
  const clayDark = "#a85a3c";
  const water = "#8fd4ee";
  p.cyl(1.35, 1.15, 0.26, 0, 0.15, 0, clay, { tess: 20 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    p.cyl(0.62, 0.52, 0.2, Math.sin(a) * 0.48, 0.16, Math.cos(a) * 0.48, clay, { tess: 14 });
  }
  p.cyl(0.95, 1.15, 0.05, 0, 0.3, 0, clayDark, { tess: 18 });
  p.cyl(1.05, 1.05, 0.035, 0, 0.28, 0, water, { alpha: 0.55, glow: 0.3, tess: 16 });
  p.cyl(0.26, 0.32, 0.48, 0, 0.52, 0, clay, { tess: 10 });
  p.cyl(0.78, 0.36, 0.26, 0, 0.86, 0, clay, { tess: 16 });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    p.ball(0.11, Math.sin(a) * 0.36, 0.98, Math.cos(a) * 0.36, clay, { seg: 5 });
  }
  p.cyl(0.58, 0.58, 0.03, 0, 0.98, 0, water, { alpha: 0.5, glow: 0.35, tess: 12 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    p.box(0.045, 0.32, 0.07, Math.sin(a) * 0.38, 0.7, Math.cos(a) * 0.38, water, { alpha: 0.45, glow: 0.4 });
  }
  p.cyl(0.14, 0.18, 0.26, 0, 1.16, 0, clay, { tess: 8 });
  p.cyl(0.42, 0.18, 0.16, 0, 1.34, 0, clay, { tess: 12 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    p.ball(0.065, Math.sin(a) * 0.2, 1.41, Math.cos(a) * 0.2, clayDark, { seg: 4 });
  }
  p.cyl(0.3, 0.3, 0.02, 0, 1.41, 0, water, { alpha: 0.5, glow: 0.4, tess: 10 });
  p.cyl(0.05, 0.09, 0.2, 0, 1.22, 0, water, { alpha: 0.4, glow: 0.45, tess: 6 });
  p.cyl(0.07, 0.09, 0.14, 0, 1.5, 0, clayDark, { tess: 8 });
  p.ball(0.1, 0, 1.6, 0, clay, { seg: 7 });
  p.ball(0.05, 0, 1.68, 0, clayDark, { seg: 5 });
  p.solid(1.55, 0.9, 1.55, 0, 0.45, 0);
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

function foyer(r, api) {
  const { K, ctx } = api;
  ctx.ceil = r.h;
  const y = r.y;
  // Back-left corner: clear of the front door, the hallway opening and the way into the living room.
  const fountain = spot(api, -4.05, -3.0, 0, r);
  tieredFountain(fountain);
  fountainDrips(fountain, api);
  r.occ.push([-4.95, -3.85, -3.2, -2.1]);
  const sun = spot(api, -4.9, -5, -Math.PI / 2, r);
  sun.ring(0.85, 0.035, 0, 1.85, 0, "#d4af37");
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    sun.box(0.42, 0.025, 0.025, Math.cos(a) * 0.62, 1.85 + Math.sin(a) * 0.62, 0, "#d4af37", { rz: a });
  }
  const pier = spot(api, 3.55, -4.6, 0, r);
  pier.box(0.7, 4.6, 0.7, 0, 2.3, 0, "#d9d3c8");
  for (let i = 0; i < 6; i += 1) pier.box(0.74, 0.08, 0.74, 0, 0.5 + i * 0.7, 0, i % 2 ? "#cfc6ba" : "#e4ded4");
  pier.solid(0.75, 4.6, 0.75, 0, 2.3, 0);
  F.plantPot(spot(api, 3.55, -3.6, 0, r), 0, 0, "palm");
  K.box(2.2, 2.4, 0.06, 0, y + 1.6, -9.55, "#f7f4ef");
  K.box(1.7, 1.9, 0.04, 0, y + 1.6, -9.5, "#d5e6ee", { alpha: 0.35 });
  return true;
}

function theater(r, api) {
  const { K, ctx, low } = api;
  ctx.ceil = r.h;
  const y = r.y;
  K.box(r.x1 - r.x0 - 0.4, 0.06, r.z1 - r.z0 - 0.4, (r.x0 + r.x1) / 2, y + r.h - 0.12, (r.z0 + r.z1) / 2, "#1a1612");
  const n = low ? 16 : 36;
  for (let i = 0; i < n; i += 1) {
    const x = 6.1 + ((i * 53) % 70) / 70 * 6.4;
    const z = -2.2 + ((i * 37) % 55) / 55 * 5.4;
    K.ball(i % 5 === 0 ? 0.06 : 0.035, x, y + r.h - 0.2, z, "#fff1d0", { glow: 1, seg: 4 });
  }
  K.box(r.x1 - r.x0 - 0.8, 0.03, 0.04, (r.x0 + r.x1) / 2, y + r.h - 0.22, r.z0 + 0.35, "#e8c56a", { glow: 0.7 });
  K.box(r.x1 - r.x0 - 0.8, 0.03, 0.04, (r.x0 + r.x1) / 2, y + r.h - 0.22, r.z1 - 0.35, "#e8c56a", { glow: 0.7 });
  K.box(0.04, 0.03, r.z1 - r.z0 - 0.8, r.x0 + 0.4, y + r.h - 0.22, (r.z0 + r.z1) / 2, "#e8c56a", { glow: 0.7 });
  K.box(0.04, 0.03, r.z1 - r.z0 - 0.8, r.x1 - 0.4, y + r.h - 0.22, (r.z0 + r.z1) / 2, "#e8c56a", { glow: 0.7 });
  for (const [x, z] of [[6.4, 0.6], [6.4, 2.4], [12.4, 0.6], [12.4, 2.4]]) {
    K.box(0.08, 0.28, 0.1, x, y + 1.7, z, "#e8c56a", { glow: 0.45 });
  }
  const step = spot(api, 9.3, 3.05, 0, r);
  step.box(5.4, 0.22, 1.5, 0, 0.11, 0, "#e4d8c8");
  step.solid(5.4, 0.22, 1.5, 0, 0.11, 0);
  for (let i = 0; i < 6; i += 1) step.box(0.12, 0.04, 0.04, -2.2 + i * 0.9, 0.24, -0.72, "#fff1d0", { glow: 0.9 });
  const screen = spot(api, 9.3, 3.72, Math.PI, r);
  screen.box(4.6, 2.15, 0.08, 0, 1.55, 0, "#1a1c20");
  screen.box(4.2, 1.85, 0.03, 0, 1.55, -0.04, "#f4f1ea");
  F.sofa(spot(api, 8.6, 0.15, Math.PI, r), { w: 3.4, fabric: CREAM, pillows: [CREAM, "#e7d3c4"] });
  const chaise = spot(api, 11.1, 0.35, Math.PI, r);
  chaise.box(1.15, 0.4, 0.9, 0, 0.28, 0, CREAM);
  chaise.solid(1.15, 0.45, 0.9, 0, 0.22, 0);
  const throwRug = spot(api, 8.2, -0.15, Math.PI, r);
  throwRug.box(1.3, 0.06, 0.7, 0, 0.85, 0.15, "#d9cbb8");
  const otto = spot(api, 9.2, 1.25, 0, r);
  otto.box(1.1, 0.32, 0.7, 0, 0.2, 0, CREAM);
  otto.solid(1.1, 0.34, 0.7, 0, 0.17, 0);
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
    K.box(0.7, 0.012, 1.8, -24.2 + i * 1.05, y + 0.05, 36.6, hex);
  });
  for (const [x, z, hex] of [[-19.6, 35.4, "#ff6b6b"], [-18.6, 36.7, "#5bc0eb"], [-19.8, 37.9, "#ffd23f"]]) {
    K.ball(0.65, x, y + 0.37, z, hex, { seg: 12 });
    box(x, y + 0.37, z, 0.55, 0.65, 0.55);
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
}
