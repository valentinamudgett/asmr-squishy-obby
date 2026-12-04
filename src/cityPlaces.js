import { MeshBuilder, PhysicsBody, PhysicsMotionType, PhysicsShapeBox, Quaternion, TransformNode, Vector3 } from "@babylonjs/core";
import { buildFleetCar } from "./cityCars.js";
import { addPlane, createAirTraffic } from "./cityFlight.js";
import { createKit, createSign, mergeByMaterial } from "./cityProps.js";
import { t } from "./i18n.js";
import { FOOT_OFFSET } from "./player.js";

/** Places you can fly to from the city airport. The ticket covers the flight home too. */
export const TRIPS = [
  { id: "paris", flag: "🇫🇷", stamp: "🗼", food: "🥐", price: 300, foodPrice: 12, hotelPrice: 60, nameKey: "trip.paris", hintKey: "trip.parisHint" },
  { id: "tokyo", flag: "🇯🇵", stamp: "🌸", food: "🍣", price: 400, foodPrice: 18, hotelPrice: 70, nameKey: "trip.tokyo", hintKey: "trip.tokyoHint" },
  { id: "newyork", flag: "🇺🇸", stamp: "🗽", food: "🌭", price: 350, foodPrice: 10, hotelPrice: 80, nameKey: "trip.newyork", hintKey: "trip.newyorkHint" },
];

export function tripById(id) {
  return TRIPS.find((trip) => trip.id === id) ?? null;
}

export function foodName(id) {
  if (id === "paris") return t("trip.foodParis");
  if (id === "tokyo") return t("trip.foodTokyo");
  return t("trip.foodNewyork");
}

/**
 * Each map sits on its own, far from the city and from each other (the tower places do the same).
 * 0 is the terminal, 1 the plane, then the trips in TRIPS order.
 */
export function mapOrigin(index) {
  return new Vector3(-9000 + index * 1600, 160, 9000);
}

/** Shop signs in Tokyo stay in Japanese in every language: they're scenery, not words to read. */
const TOKYO_SIGNS = ["ラーメン", "カラオケ", "ゲーム", "カフェ", "東京", "すし"];

/** Builds a map by id ("terminal", "paris", "tokyo", "newyork"). See `createWorld` for what it returns. */
export function buildPlace(id, scene, mats, { low = false } = {}) {
  if (id === "terminal") return buildTerminal(scene, mats, mapOrigin(0), low);
  const index = TRIPS.findIndex((trip) => trip.id === id);
  const origin = mapOrigin(2 + Math.max(0, index));
  if (id === "tokyo") return buildTokyo(scene, mats, origin, low);
  if (id === "newyork") return buildNewYork(scene, mats, origin, low);
  return buildParis(scene, mats, origin, low);
}

/**
 * A map's parts: `k` builds static shapes (merged at `finish`), `a` builds shapes that move,
 * `solid` adds a collider, `spot` marks a place to press the action key. Local meters, y up from the floor.
 */
function createWorld(scene, mats, origin, name) {
  const node = new TransformNode(name, scene);
  node.position.copyFrom(origin);
  const anim = new TransformNode(`${name}-anim`, scene);
  anim.position.copyFrom(origin);
  const holder = new TransformNode(`${name}-merged`, scene);
  const k = createKit(scene, node, mats);
  const a = createKit(scene, anim, mats);
  const solids = [];
  const signs = [];
  const updates = [];
  const disposers = [];
  const spots = [];
  const walls = [];
  const world = {
    node,
    anim,
    k,
    a,
    origin,
    spots,
    /** What a car bumps into, local meters `{ x0, x1, z0, z1 }`. */
    walls,
    spawn: null,
    arrive: null,
    /** Where your car waits when you land, local meters and heading. Null where there's no driving. */
    parking: null,
    /** A static collider. With `camera`, the follow camera also stops at it. */
    solid(w, h, d, x, y, z, camera = true) {
      const mesh = MeshBuilder.CreateBox(`${name}-solid`, { width: w, height: h, depth: d }, scene);
      mesh.position.set(origin.x + x, origin.y + y, origin.z + z);
      mesh.isVisible = false;
      mesh.isPickable = false;
      if (camera) mesh.metadata = { blocksCamera: true };
      const shape = new PhysicsShapeBox(Vector3.Zero(), Quaternion.Identity(), new Vector3(w, h, d), scene);
      shape.material = { friction: 0.9, restitution: 0 };
      const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, scene);
      body.shape = shape;
      body.setMassProperties({ mass: 0 });
      body.disablePreStep = true;
      solids.push({ mesh, body, shape });
      if (y + h / 2 > 0.3 && y - h / 2 < 2.2) walls.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    },
    /** A painted parking bay (2.8 by 5.6 m) with a P sign, its long side along `yaw`. */
    bay(x, z, yaw = 0) {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
      for (const lx of [-1.4, 1.4]) {
        const [px, pz] = at(lx, 0);
        k.box(0.14, 0.01, 5.6, px, 0.07, pz, "#ffffff", { ry: yaw });
      }
      const [ex, ez] = at(0, -2.8);
      k.box(2.9, 0.01, 0.14, ex, 0.07, ez, "#ffffff", { ry: yaw });
      const [sx, sz] = at(1.9, -2.6);
      k.cyl(0.08, 0.08, 2.2, sx, 1.1, sz, "#c9d3df");
      world.sign("🅿️", 1.6, 0.4, "#ffffff", "#2f6fd6", 0.6, sx, 2.4, sz, yaw);
    },
    sign(text, w, h, bg, ink, glow, x, y, z, yaw = 0) {
      const sign = createSign(scene, node, text, w, h, bg, ink, glow);
      sign.place(x, y, z, yaw);
      signs.push(sign);
      return sign;
    },
    spot(kind, x, z, extra = {}) {
      spots.push({ kind, x: origin.x + x, y: origin.y, z: origin.z + z, ...extra });
    },
    at(x, z, heading) {
      return { position: new Vector3(origin.x + x, origin.y + FOOT_OFFSET + 0.08, origin.z + z), heading };
    },
    onUpdate(fn) {
      updates.push(fn);
    },
    onDispose(fn) {
      disposers.push(fn);
    },
    /** A loop of streets `w` wide whose middles run along x0, x1 (north-south) and z0, z1 (east-west). */
    ring(x0, x1, z0, z1, w = 9) {
      const asphalt = "#4a4f5c";
      for (const z of [z0, z1]) {
        k.box(x1 - x0 + w, 0.1, w, (x0 + x1) / 2, -0.03, z, asphalt);
        for (let x = x0 + w / 2 + 3; x < x1 - w / 2 - 2; x += 6) k.box(2.6, 0.01, 0.22, x, 0.025, z, "#fff6d2");
      }
      for (const x of [x0, x1]) {
        k.box(w, 0.1, z1 - z0 + w, x, -0.031, (z0 + z1) / 2, asphalt);
        for (let z = z0 + w / 2 + 3; z < z1 - w / 2 - 2; z += 6) k.box(0.22, 0.01, 2.6, x, 0.026, z, "#fff6d2");
      }
    },
    /** A square walkable floor with invisible walls round it. */
    bounds(w, d, cx = 0, cz = 0) {
      world.solid(w + 60, 1, d + 60, cx, -0.5, cz, false);
      world.solid(1, 10, d + 2, cx - w / 2 - 0.5, 5, cz, false);
      world.solid(1, 10, d + 2, cx + w / 2 + 0.5, 5, cz, false);
      world.solid(w + 2, 10, 1, cx, 5, cz - d / 2 - 0.5, false);
      world.solid(w + 2, 10, 1, cx, 5, cz + d / 2 + 0.5, false);
    },
    finish() {
      mergeByMaterial(node, holder);
      return world;
    },
    update(dt, time) {
      for (const fn of updates) fn(dt, time);
    },
    dispose() {
      for (const fn of disposers) fn();
      for (const { mesh, body, shape } of solids) {
        body.dispose();
        shape.dispose();
        mesh.dispose();
      }
      for (const sign of signs) sign.dispose();
      holder.dispose();
      anim.dispose();
      node.dispose();
    },
  };
  return world;
}

/** A simple standing person: shirt, head, and a hat when given. Local meters, facing `yaw`. */
function figure(k, x, z, { shirt = "#5d7fd6", skin = "#f2c7a5", hat = null, hatHex = "#222222", yaw = 0 } = {}) {
  k.box(0.42, 0.75, 0.3, x, 0.38, z, "#3a4050", { ry: yaw });
  k.box(0.56, 0.65, 0.36, x, 1.08, z, shirt, { ry: yaw });
  k.ball(0.46, x, 1.65, z, skin);
  if (hat === "beret") k.cyl(0.5, 0.5, 0.12, x, 1.88, z, hatHex, { tess: 12 });
  else if (hat === "chef") k.cyl(0.42, 0.34, 0.42, x, 2.02, z, "#ffffff", { tess: 12 });
  else if (hat === "cap") k.cyl(0.46, 0.46, 0.14, x, 1.86, z, hatHex, { tess: 12 });
}

/** A floor ring and a spinning board that says where to stamp your passport. */
function stampPost(world, x, z, emoji, color) {
  const { k } = world;
  k.cyl(1.2, 1.5, 1.0, x, 0.5, z, "#d9d2c3");
  k.cyl(1.0, 1.0, 0.12, x, 1.05, z, color, { glow: 0.4 });
  k.ring(3.2, 0.14, x, 0.05, z, color, { glow: 0.9 });
  const board = world.sign(`${emoji} ${t("air.signStamp")}`, 2.8, 0.7, "#fff6d6", "#e23b78", 0.6, x, 2.3, z);
  world.onUpdate((dt, time) => board.place(x, 2.3 + Math.sin(time * 2) * 0.12, z, time * 0.9));
  world.solid(1.4, 1.1, 1.4, x, 0.55, z, false);
  world.spot("stamp", x, z, { reach: 2.4 });
}

/** The little airport stop in each place: a shelter, a sign, and where you fly home from. */
function flightKiosk(world, x, z, yaw = 0) {
  const { k } = world;
  k.box(4.6, 0.12, 2.2, x, 2.6, z, "#5d7fd6");
  for (const sx of [-2.1, 2.1]) k.cyl(0.12, 0.12, 2.6, x + sx, 1.3, z + 0.9, "#c9d3df");
  k.box(4.4, 1.6, 0.08, x, 1.4, z + 0.95, "#bfe6ff", { alpha: 0.5 });
  k.box(1.4, 0.5, 0.6, x - 1.2, 0.25, z + 0.4, "#ffffff");
  k.ring(3, 0.14, x, 0.05, z - 1.4, "#5d7fd6", { glow: 0.9 });
  world.sign(t("air.signShuttle"), 4.2, 1.05, "#2f6fd6", "#ffffff", 0.7, x, 3.4, z, yaw);
  world.solid(4.6, 2.6, 0.5, x, 1.3, z + 0.95, false);
  world.spot("flyHome", x, z - 1.4, { reach: 2.4 });
}

/** Lines of windows on a box building (city window texture). */
function tower(world, mats, x, z, w, d, h, look, cell = 3) {
  const material = mats.windows(look.id, look.wall, look.trim, look.glass);
  world.k.windowBox(w, h, d, x, h / 2, z, material, cell);
}

// ---------------------------------------------------------------------------------------------
// The terminal: the check-in hall, a ticket desk, a departures board, and planes out the window.

function buildTerminal(scene, mats, origin, low) {
  const world = createWorld(scene, mats, origin, "trip-terminal");
  const { k } = world;
  const W = 44;
  const D = 28;
  const H = 9;
  world.bounds(W, D);
  // Out the window: the apron, a plane at the gate, the runway, and planes coming and going.
  k.box(1400, 0.2, 1400, 0, -0.45, 300, "#86c97a");
  k.box(260, 0.06, 150, 0, -0.33, 90, "#9aa1ab");
  k.box(900, 0.06, 40, 0, -0.32, 190, "#4a4f5c");
  for (let x = -420; x <= 420; x += 30) k.box(12, 0.02, 0.7, x, -0.28, 190, "#ffffff");
  k.box(3.2, 3, 22, -6, 4.2, 25, "#c9ced6");
  const parked = addPlane(scene, mats, world.anim, "trip-terminal-plane");
  parked.position.set(-6, -0.3, 44);
  parked.rotation.y = -Math.PI / 2;
  const routes = [
    {
      start: 0.1,
      points: [
        { x: -360, y: -0.3, z: 190, v: 6, r: 0 },
        { x: 0, y: -0.3, z: 190, v: 60, r: 0 },
        { x: 260, y: 30, z: 190, v: 75, r: 0 },
        { x: 700, y: 140, z: 260, v: 85, r: 240 },
        { x: 700, y: 160, z: 900, v: 85, r: 300 },
        { x: -800, y: 160, z: 900, v: 85, r: 300 },
        { x: -900, y: 90, z: 190, v: 75, r: 240 },
        { x: -420, y: -0.3, z: 190, v: 30, r: 0, hold: 2 },
      ],
    },
  ];
  if (!low) routes.push({ ...routes[0], start: 0.6 });
  const traffic = createAirTraffic(scene, mats, world.anim, routes);
  world.onUpdate((dt) => traffic.update(dt));
  world.onDispose(() => traffic.dispose());

  // The hall.
  k.box(W, 0.1, D, 0, -0.05, 0, "#e9edf2");
  for (let x = -W / 2 + 2; x < W / 2; x += 4) k.box(0.08, 0.01, D, x, 0.005, 0, "#d3d9e2");
  k.box(4, 0.012, D, 0, 0.008, 0, "#ffd0e0");
  k.box(W, 0.3, D, 0, H + 0.15, 0, "#ffffff");
  for (let x = -16; x <= 16; x += 8) for (const z of [-8, 0, 8]) k.box(4, 0.06, 1.2, x, H - 0.05, z, "#fffbe8", { glow: 0.9 });
  for (const side of [-1, 1]) k.box(0.4, H, D, side * (W / 2 + 0.2), H / 2, 0, "#cfe0f2");
  // South wall with the doors out to the city.
  k.box((W - 8) / 2, H, 0.4, -(W / 2 + 4) / 2, H / 2, -D / 2 - 0.2, "#cfe0f2");
  k.box((W - 8) / 2, H, 0.4, (W / 2 + 4) / 2, H / 2, -D / 2 - 0.2, "#cfe0f2");
  k.box(8, H - 3.4, 0.4, 0, 3.4 + (H - 3.4) / 2, -D / 2 - 0.2, "#cfe0f2");
  k.box(7.6, 3.4, 0.2, 0, 1.7, -D / 2 - 0.1, "#9fd4ff", { alpha: 0.55 });
  k.box(0.2, 3.4, 0.3, 0, 1.7, -D / 2 - 0.1, "#8a96a8");
  k.ring(3.2, 0.14, 0, 0.05, -D / 2 + 1.6, "#3ecf8e", { glow: 0.9 });
  world.sign(t("air.signExit"), 5, 1.25, "#3ecf8e", "#ffffff", 0.7, 0, 4.2, -D / 2 + 0.05);
  world.sign(`✈️ ${t("air.terminalSign")}`, 12, 3, "#ffffff", "#ff5fa2", 0.6, 0, 6.8, -D / 2 + 0.05);
  // North: floor-to-ceiling windows.
  k.box(W, H, 0.12, 0, H / 2, D / 2 + 0.1, "#bfe6ff", { alpha: 0.28 });
  for (let x = -W / 2; x <= W / 2; x += 4) k.box(0.3, H, 0.4, x, H / 2, D / 2 + 0.1, "#8a96a8");
  k.box(W, 0.4, 0.5, 0, 0.2, D / 2 + 0.1, "#8a96a8");
  world.solid(W + 2, H + 2, 1, 0, H / 2, D / 2 + 0.6, false);
  world.solid(W + 2, 1, D + 2, 0, H + 0.8, 0, true);
  for (const side of [-1, 1]) world.solid(1, H + 2, D + 2, side * (W / 2 + 0.6), H / 2, 0, true);
  world.solid(W + 2, H + 2, 1, 0, H / 2, -D / 2 - 0.6, true);

  // The ticket desk.
  const desk = { x: -10, z: 6 };
  k.box(9, 1.1, 1.4, desk.x, 0.55, desk.z, "#ff8fb8");
  k.box(9.3, 0.12, 1.7, desk.x, 1.16, desk.z, "#ffffff");
  k.box(9, 2.4, 0.3, desk.x, 1.2, desk.z + 3.2, "#5d7fd6");
  for (const x of [-3, 0, 3]) {
    figure(k, desk.x + x, desk.z + 1.6, { shirt: "#2f6fd6", hat: "cap", hatHex: "#2f3f6e", yaw: Math.PI });
    k.box(0.5, 0.36, 0.06, desk.x + x, 1.42, desk.z + 0.4, "#2a2d33", { rx: -0.3 });
  }
  for (const x of [-4.2, 4.2]) k.cyl(0.14, 0.14, 3.8, desk.x + x, 1.9, desk.z + 0.4, "#8a96a8");
  world.sign(`🎫 ${t("air.signTicket")}`, 8.6, 2.15, "#ff5fa2", "#ffffff", 0.7, desk.x, 4.4, desk.z + 0.4);
  world.solid(9.3, 1.2, 1.8, desk.x, 0.6, desk.z, false);
  world.solid(9, 2.4, 1.2, desk.x, 1.2, desk.z + 2.4, false);
  k.ring(3, 0.14, desk.x, 0.05, desk.z - 2, "#ff5fa2", { glow: 0.9 });
  world.spot("ticket", desk.x, desk.z - 2, { reach: 3.4 });

  // The departures board.
  const bx = 9;
  const bz = 8;
  k.box(11, 5.8, 0.3, bx, 4.6, bz + 0.2, "#1d2340");
  for (const sx of [-5, 5]) k.cyl(0.16, 0.16, 1.8, bx + sx, 8.3, bz + 0.2, "#8a96a8");
  world.sign(`🛫 ${t("air.signDepartures")}`, 10, 1.3, "#1d2340", "#ffd23f", 0.9, bx, 6.7, bz);
  TRIPS.forEach((trip, row) => {
    const text = t("air.boardRow").replace("{flag}", trip.flag).replace("{place}", t(trip.nameKey).toUpperCase());
    world.sign(text, 10, 1.1, "#1d2340", "#7ef0ff", 0.9, bx, 5.4 - row * 1.25, bz);
  });

  // Seats, plants, and a gate.
  for (const z of [-6, -2.5]) {
    for (const side of [-1, 1]) {
      const x0 = side * 12;
      for (let i = 0; i < 6; i += 1) {
        const x = x0 - 3.75 + i * 1.5;
        k.box(1.2, 0.12, 0.6, x, 0.5, z, "#5d7fd6");
        k.box(1.2, 0.7, 0.12, x, 0.85, z + 0.3, "#5d7fd6");
      }
      k.box(9, 0.45, 0.3, x0, 0.22, z, "#8a96a8");
      world.solid(9, 1, 1, x0, 0.5, z + 0.1, false);
    }
  }
  if (!low) for (const [x, z] of [[-20, -12], [20, -12], [-20, 12], [20, 12]]) k.plant(x, z, 1.4);
  k.box(5, 3.4, 0.3, 16, 1.7, D / 2 - 0.3, "#ff8fb8");
  world.sign(`${t("air.signGate")} ✈️`, 4.6, 1.15, "#ffffff", "#ff5fa2", 0.6, 16, 4.1, D / 2 - 0.5);

  world.spawn = world.at(0, -D / 2 + 3, 0);
  world.arrive = world.at(16, D / 2 - 3, Math.PI);
  world.spot("exit", 0, -D / 2 + 1.6, { reach: 2.6 });
  return world.finish();
}

// ---------------------------------------------------------------------------------------------
// Paris: the Eiffel Tower over a lawn, a café, a croissant cart, and a grand hotel.

function buildParis(scene, mats, origin, low) {
  const world = createWorld(scene, mats, origin, "trip-paris");
  const { k } = world;
  world.bounds(104, 104);
  k.box(1400, 0.2, 1400, 0, -0.45, 0, "#9cc983");
  k.box(104, 0.1, 104, 0, -0.07, 0, "#cfc3aa");
  k.box(76, 0.1, 76, 0, -0.05, 0, "#dccfb6");
  for (const x of [-10, 10]) {
    k.box(12, 0.12, 40, x, 0, -6, "#8fcf7a");
    k.box(12.6, 0.1, 40.6, x, -0.01, -6, "#c9b28c");
  }
  // A loop of streets round the plaza, for driving past the tower.
  world.ring(-44, 44, -44, 44);
  // The Seine and its stone quay, south of the streets.
  k.box(300, 0.1, 22, 0, -1.2, -66, "#4f97c9", { glow: 0.12 });
  k.box(300, 1.4, 1.2, 0, -0.6, -53.2, "#cbbd9f");
  for (let x = -52; x <= 52; x += 4) k.cyl(0.18, 0.18, 1, x, 0.5, -52.2, "#3c3f46");
  k.box(104, 0.12, 0.12, 0, 1, -52.2, "#3c3f46");

  // The Eiffel Tower.
  const ex = 0;
  const ez = 22;
  const iron = "#8b6b4e";
  const dark = "#6e5440";
  const lean = (dx, dy) => Math.atan2(dx, dy);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const len = Math.hypot(5.5 * Math.SQRT2, 13);
      k.box(2.4, len, 2.4, ex + sx * 6.25, 6.5, ez + sz * 6.25, iron, { rz: sx * lean(5.5, 13), rx: -sz * lean(5.5, 13) });
      const top = Math.hypot(3 * Math.SQRT2, 16);
      k.box(1.4, top, 1.4, ex + sx * 3.5, 22, ez + sz * 3.5, iron, { rz: sx * lean(3, 16), rx: -sz * lean(3, 16) });
      world.solid(2.6, 6, 2.6, ex + sx * 8.4, 3, ez + sz * 8.4, false);
    }
  }
  for (const [rx, ry] of [[Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2]]) {
    for (const s of [-1, 1]) {
      const along = ry ? { x: ex + s * 8, z: ez } : { x: ex, z: ez + s * 8 };
      k.ring(13, 0.8, along.x, 1.2, along.z, dark, { rx, ry });
    }
  }
  k.box(13.5, 1.3, 13.5, ex, 13.6, ez, dark);
  k.box(14, 0.5, 14, ex, 14.5, ez, iron);
  k.box(6.6, 1, 6.6, ex, 30.4, ez, dark);
  k.cyl(0.9, 4.4, 20, ex, 41, ez, iron, { tess: 4, ry: Math.PI / 4 });
  k.box(1.8, 1.6, 1.8, ex, 51.6, ez, dark);
  k.cyl(0.12, 0.24, 5, ex, 54.8, ez, "#c9d3df");
  k.ball(0.7, ex, 57.4, ez, "#ffe27a", { glow: 0.9 });
  stampPost(world, ex, ez, "🗼", "#ffb703");

  // The café, west side, facing the lawn.
  const cx = -31;
  const cz = 2;
  k.box(12, 7, 11, cx, 3.5, cz, "#f3e6cf");
  k.box(12.6, 2.2, 11.6, cx, 8.1, cz, "#5f6b7a");
  k.box(1.2, 1.6, 1.2, cx - 2, 9.8, cz + 3, "#a8503c");
  for (const z of [-3.2, 0, 3.2]) k.box(0.1, 2, 2, cx + 6.02, 4.4, cz + z, "#3a5a7a");
  k.box(0.1, 2.4, 1.6, cx + 6.02, 1.2, cz, "#7a4e2d");
  for (let i = 0; i < 8; i += 1) k.box(1.8, 0.1, 1.4, cx + 6.9, 3.1, cz - 4.9 + i * 1.4, i % 2 ? "#ffffff" : "#d62839", { rz: -0.35 });
  world.sign(`☕ ${t("air.signCafe")}`, 6, 1.5, "#2b3550", "#ffe8a0", 0.6, cx + 6.1, 5.9, cz, Math.PI / 2);
  for (const z of [-4, 1, 6]) {
    const tx = cx + 10;
    k.cyl(1.1, 1.1, 0.06, tx, 0.76, cz + z, "#ffffff");
    k.cyl(0.1, 0.1, 0.74, tx, 0.37, cz + z, "#3c3f46");
    for (const s of [-1, 1]) k.box(0.5, 0.5, 0.5, tx + s * 0.95, 0.25, cz + z, "#a8503c");
    if (!low) k.cyl(0.1, 2.8, 0.7, tx, 2.5, cz + z, z === 1 ? "#ffffff" : "#d62839", { tess: 10 });
  }
  world.solid(12, 7, 11, cx, 3.5, cz);

  // The croissant cart, east side.
  const fx = 24;
  const fz = -8;
  k.box(4, 1.1, 2, fx, 0.75, fz, "#c98f5a");
  k.box(4.2, 0.1, 2.2, fx, 1.35, fz, "#fff6e8");
  for (const s of [-1, 1]) k.cyl(0.9, 0.9, 0.16, fx + s * 1.3, 0.45, fz + 1.05, "#3c3f46", { rx: Math.PI / 2 });
  for (const s of [-1, 1]) for (const r of [-1, 1]) k.cyl(0.08, 0.08, 1.6, fx + s * 1.9, 2.1, fz + r * 0.9, "#c9d3df");
  for (let i = 0; i < 6; i += 1) k.box(0.75, 0.1, 2.4, fx - 1.9 + i * 0.76, 2.95, fz, i % 2 ? "#ffffff" : "#2f6fd6");
  for (let i = 0; i < 5; i += 1) k.ring(0.45, 0.16, fx - 1.4 + i * 0.7, 1.48, fz - 0.4, "#d99a3b", { sx: 1.2 });
  figure(k, fx + 1.6, fz, { shirt: "#ffffff", hat: "beret", hatHex: "#2a2d33", yaw: -Math.PI / 2 });
  world.sign(`🥐 ${t("air.signCroissant")}`, 4.2, 1.05, "#fff6e8", "#a8503c", 0.6, fx, 3.7, fz, -Math.PI / 2);
  world.solid(4.2, 1.3, 2.4, fx, 0.65, fz, false);
  k.ring(3, 0.14, fx - 2.8, 0.05, fz, "#ff8a1f", { glow: 0.9 });
  world.spot("food", fx - 2.8, fz, { reach: 2.4 });

  // The grand hotel, north-east, its doors facing the plaza.
  const hx = 28;
  const hz = 24;
  const hotel = { id: "paris-hotel", wall: "#efe2c8", trim: "#8a7a66", glass: "#7fa6c9" };
  tower(world, mats, hx, hz, 12, 14, 15, hotel);
  k.box(12.4, 3, 14.4, hx, 16.5, hz, "#5f6b7a");
  k.box(12.8, 0.4, 14.8, hx, 15.1, hz, "#e8dcc6");
  k.box(0.2, 3, 2.4, hx - 6.05, 1.5, hz, "#3a2a22");
  k.box(1.6, 0.2, 3.4, hx - 6.8, 3.3, hz, "#c9a227");
  world.sign(`🛏️ ${t("air.signHotel")}`, 5, 1.25, "#2b3550", "#ffd27a", 0.7, hx - 6.2, 5, hz, Math.PI / 2);
  world.solid(12, 15, 14, hx, 7.5, hz);
  k.ring(3, 0.14, hx - 8, 0.05, hz, "#c79bff", { glow: 0.9 });
  world.spot("hotel", hx - 8, hz, { reach: 2.4 });

  // Rows of creamy Paris buildings round the edge.
  const looks = [
    { id: "paris-a", wall: "#efe2c8", trim: "#8a7a66", glass: "#7fa6c9" },
    { id: "paris-b", wall: "#f5ead6", trim: "#7a6a58", glass: "#8fb6d9" },
  ];
  let n = 0;
  const edge = (x, z, w, d) => {
    const h = 13 + (n % 3) * 2;
    tower(world, mats, x, z, w, d, h, looks[n % 2]);
    k.box(w + 0.3, 2.6, d + 0.3, x, h + 1.2, z, "#5f6b7a");
    n += 1;
  };
  for (let x = -48; x <= 48; x += 16) edge(x, 62, 15, 14);
  for (const z of low ? [-30, 0, 30] : [-36, -18, 0, 18, 36]) {
    edge(-62, z, 14, 15);
    edge(62, z, 14, 15);
  }
  if (!low) for (const z of [-20, -12, -4, 4]) for (const x of [-17.5, 17.5]) k.tree(x, z, 0.9);
  for (const [x, z] of [[-6, -30], [6, -30], [-20, 14], [20, 14]]) {
    k.cyl(0.14, 0.18, 4, x, 2, z, "#2a2d33");
    k.ball(0.55, x, 4.2, z, "#fff1c4", { glow: 0.8 });
  }

  flightKiosk(world, -12, -33);
  world.bay(-24, -34, Math.PI / 2);
  world.bay(14, 24);
  world.bay(32, -8);
  world.parking = { x: -24, z: -34, heading: Math.PI / 2 };
  world.spawn = world.at(0, -30, 0);
  world.arrive = world.spawn;
  world.hotelOut = world.at(hx - 9, hz, -Math.PI / 2);
  return world.finish();
}

// ---------------------------------------------------------------------------------------------
// Tokyo: a neon street with a scramble crossing, a sushi bar, a hotel, and cherry blossoms.

function buildTokyo(scene, mats, origin, low) {
  const world = createWorld(scene, mats, origin, "trip-tokyo");
  const { k, a } = world;
  world.bounds(80, 104, 0, -5);
  k.box(1400, 0.2, 1400, 0, -0.45, 0, "#59606e");
  k.box(80, 0.1, 104, 0, -0.07, -5, "#9aa0ab");
  k.box(14, 0.1, 82, 0, -0.05, -15, "#3d4250");
  for (const s of [-1, 1]) k.box(7, 0.14, 62, s * 10.5, -0.03, -15, "#b8bcc6");
  // Back streets and cross streets make a loop round both rows of buildings.
  world.ring(-34, 34, -51, 21, 10);
  for (let z = -40; z <= 24; z += 6) k.box(0.25, 0.01, 2.6, 0, 0.005, z, "#ffd23f");
  for (const cz of [-6, 6]) for (let x = -6; x <= 6; x += 1.3) k.box(0.65, 0.01, 3.2, x, 0.006, cz, "#ffffff");
  for (const d of [-1, 1]) {
    for (let i = -4; i <= 4; i += 1) k.box(0.6, 0.01, 2.6, i * 1.25 * d, 0.007, i * 1.0, "#ffffff", { ry: d * 0.9 });
  }

  // Buildings both sides, with neon.
  const looks = [
    { id: "tokyo-a", wall: "#2b2f3c", trim: "#1a1d26", glass: "#ffe8a0" },
    { id: "tokyo-b", wall: "#3b3f52", trim: "#22252f", glass: "#a8e6ff" },
    { id: "tokyo-c", wall: "#e8e4dc", trim: "#8a8f99", glass: "#5d7fa8" },
  ];
  const neon = ["#ff3fa4", "#2fe6ff", "#ffe23f", "#7dff6a", "#c46bff", "#ff7a2f"];
  let n = 0;
  const signs = low ? 3 : TOKYO_SIGNS.length;
  for (const side of [-1, 1]) {
    for (let z = -40; z <= 18; z += 12) {
      if (side < 0 && z === 8) continue;
      const h = 16 + ((n * 7) % 5) * 5;
      const x = side * 20;
      tower(world, mats, x, z, 12, 11, h, looks[n % 3]);
      world.solid(12, h, 11, x, h / 2, z);
      const face = x - side * 6.05;
      for (let i = 0; i < 3; i += 1) k.box(0.12, 0.35, 8, face, 3.5 + i * 3.6, z, neon[(n + i) % neon.length], { glow: 0.95 });
      k.box(0.5, 7, 1.4, face - side * 0.4, 9, z + 4, neon[(n + 3) % neon.length], { glow: 0.9 });
      if (n < signs) world.sign(TOKYO_SIGNS[n], 5.2, 1.3, "#14121c", neon[n % neon.length], 1, face - side * 0.2, 14, z, side * -Math.PI / 2);
      n += 1;
    }
  }
  // Paper lanterns strung over the street.
  if (!low) {
    for (let z = -36; z <= 20; z += 8) {
      k.box(14, 0.04, 0.04, 0, 6, z, "#2a2d33");
      for (const x of [-4.5, 0, 4.5]) k.ball(0.7, x, 5.5, z, "#ff4b3e", { glow: 0.7, sy: 1.3 });
    }
  }

  // The sushi bar, east side.
  const fx = 10.5;
  const fz = -14;
  k.box(2, 1.1, 5, fx, 0.55, fz, "#c98f5a");
  k.box(2.4, 0.1, 5.4, fx, 1.15, fz, "#f4e6c8");
  k.box(2.6, 0.2, 5.8, fx, 3.1, fz, "#3a2a22");
  for (let i = 0; i < 5; i += 1) k.box(0.05, 0.9, 1, fx - 1.25, 2.5, fz - 2 + i, i % 2 ? "#ffffff" : "#2f3f6e");
  for (let i = 0; i < 4; i += 1) {
    k.cyl(0.5, 0.5, 0.05, fx - 0.6, 1.23, fz - 1.5 + i, "#ffffff");
    k.box(0.32, 0.12, 0.16, fx - 0.6, 1.3, fz - 1.5 + i, i % 2 ? "#ff7a5c" : "#ffd23f");
  }
  for (const z of [-2.4, 2.4]) k.cyl(0.1, 0.1, 2, fx + 1.1, 2, fz + z, "#3a2a22");
  figure(k, fx + 0.6, fz, { shirt: "#ffffff", hat: "chef", yaw: -Math.PI / 2 });
  world.sign(`🍣 ${t("air.signSushi")}`, 4.6, 1.15, "#ffffff", "#d62839", 0.6, fx - 1.3, 3.9, fz, Math.PI / 2);
  world.solid(2.4, 1.2, 5.4, fx, 0.6, fz, false);
  k.ring(3, 0.14, fx - 3, 0.05, fz, "#ff8a1f", { glow: 0.9 });
  world.spot("food", fx - 3, fz, { reach: 2.4 });

  // The hotel, west side.
  const hx = -20;
  const hz = 8;
  tower(world, mats, hx, hz, 12, 11, 34, { id: "tokyo-hotel", wall: "#f2efe8", trim: "#a8503c", glass: "#9fd4ff" });
  world.solid(12, 34, 11, hx, 17, hz);
  k.box(0.2, 3, 3, hx + 6.05, 1.5, hz, "#5d4a3a");
  k.box(1.8, 0.2, 4, hx + 6.9, 3.4, hz, "#d62839");
  world.sign(`🛏️ ${t("air.signHotel")}`, 5, 1.25, "#d62839", "#ffffff", 0.8, hx + 6.2, 5, hz, -Math.PI / 2);
  k.ring(3, 0.14, hx + 8, 0.05, hz, "#c79bff", { glow: 0.9 });
  world.spot("hotel", hx + 8, hz, { reach: 2.4 });

  // Cherry blossom park and a torii gate at the north end.
  k.box(80, 0.12, 20, 0, 0, 37, "#a8d98f");
  // Taller towers past the back streets.
  for (const side of [-1, 1]) {
    for (const z of low ? [-36, 4] : [-44, -24, -4, 14]) tower(world, mats, side * 52, z, 14, 16, 26 + ((z + 60) % 3) * 8, looks[(z + 60) % 3]);
  }
  const trees = low ? [[-9, 32], [9, 32], [-9, 42]] : [[-9, 30], [9, 30], [-10, 38], [10, 38], [-6, 44], [6, 44], [-12, 44], [12, 44]];
  for (const [x, z] of trees) k.cherry(x, z, 1.05);
  for (const s of [-1, 1]) k.cyl(0.7, 0.8, 6.2, s * 3.2, 3.1, 33, "#d62839");
  k.box(9.6, 0.6, 0.9, 0, 6.5, 33, "#2a2d33");
  k.box(9, 0.5, 0.8, 0, 6.05, 33, "#d62839");
  k.box(7.4, 0.4, 0.5, 0, 5, 33, "#d62839");
  for (const s of [-1, 1]) world.solid(1, 6, 1, s * 3.2, 3, 33, false);
  stampPost(world, 0, 38, "🌸", "#ff8fb8");
  if (!low) {
    const petals = [];
    for (let i = 0; i < 40; i += 1) {
      const petal = a.box(0.16, 0.02, 0.12, 0, 0, 0, "#ffc4dd", { glow: 0.3 });
      petals.push({ mesh: petal, x: -12 + Math.random() * 24, z: 28 + Math.random() * 18, y: Math.random() * 7, fall: 0.5 + Math.random() * 0.6, spin: Math.random() * 6 });
    }
    world.onUpdate((dt, time) => {
      for (const p of petals) {
        p.y -= p.fall * dt;
        if (p.y < 0.05) p.y = 6 + Math.random() * 2;
        p.mesh.position.set(p.x + Math.sin(time * 0.9 + p.spin) * 0.8, p.y, p.z + Math.cos(time * 0.7 + p.spin) * 0.5);
        p.mesh.rotation.set(time * 1.3 + p.spin, time + p.spin, 0);
      }
    });
  }

  flightKiosk(world, -9, -43);
  world.bay(-20, -51, Math.PI / 2);
  world.bay(-4.5, hz);
  world.bay(4.5, fz);
  world.parking = { x: -20, z: -51, heading: Math.PI / 2 };
  world.spawn = world.at(0, -40, 0);
  world.arrive = world.spawn;
  world.hotelOut = world.at(hx + 9, hz, Math.PI / 2);
  return world.finish();
}

// ---------------------------------------------------------------------------------------------
// New York: a harbor-side park, yellow taxis on the avenue, skyscrapers, and Lady Liberty.

function buildNewYork(scene, mats, origin, low) {
  const world = createWorld(scene, mats, origin, "trip-newyork");
  const { k, a } = world;
  world.bounds(104, 56, 0, -7);
  k.box(1400, 0.2, 1400, 0, -0.45, 300, "#7d8590");
  k.box(1400, 0.1, 700, 0, -1.3, -386, "#3f86c6", { glow: 0.15 });
  k.box(104, 0.1, 56, 0, -0.07, -7, "#b9b4a8");
  k.box(80, 0.1, 36, 0, -0.05, -17, "#cfc8bb");
  for (const x of [-22, 22]) k.box(18, 0.12, 14, x, 0, -17, "#7cc46e");
  k.box(108, 1.6, 1.4, 0, -0.5, -36, "#b9b2a5");
  for (let x = -52; x <= 52; x += 3) k.cyl(0.12, 0.12, 1.1, x, 0.55, -35, "#2a2d33");
  k.box(104, 0.1, 0.1, 0, 1.1, -35, "#2a2d33");
  // Harbor drive along the water and side streets up to the avenue: a loop for driving.
  const asphalt = "#4a4f5c";
  k.box(103, 0.1, 8, 0, -0.03, -29, asphalt);
  for (let x = -40; x <= 40; x += 6) k.box(2.6, 0.01, 0.22, x, 0.025, -29, "#fff6d2");
  for (const x of [-47, 47]) {
    k.box(9, 0.1, 34, x, -0.031, -16, asphalt);
    for (let z = -22; z <= -4; z += 6) k.box(0.22, 0.01, 2.6, x, 0.026, z, "#fff6d2");
  }
  // The avenue and the north sidewalk.
  k.box(200, 0.1, 10, 0, -0.04, 6, "#3d4250");
  for (let x = -96; x <= 96; x += 6) k.box(2.6, 0.01, 0.22, x, 0.02, 6, "#ffd23f");
  k.box(200, 0.14, 10, 0, -0.03, 16, "#b8bcc6");

  // Skyscrapers north of the avenue.
  const looks = [
    { id: "ny-a", wall: "#c9ccd1", trim: "#5d6670", glass: "#9fd4ff" },
    { id: "ny-b", wall: "#a8503c", trim: "#5a2a22", glass: "#ffe8a0" },
    { id: "ny-c", wall: "#e8e4dc", trim: "#8a8f99", glass: "#7fa6c9" },
    { id: "ny-d", wall: "#5d6670", trim: "#2a2d33", glass: "#bfe6ff" },
  ];
  const heights = [60, 95, 45, 120, 70, 55, 85];
  const hotelLook = { id: "ny-hotel", wall: "#a8503c", trim: "#5a2a22", glass: "#ffe8a0" };
  heights.forEach((h, i) => {
    const x = -54 + i * 18;
    tower(world, mats, x, 32, 15, 15, h, i === 2 ? hotelLook : looks[i % looks.length], 3.4);
    if (i === 3) {
      tower(world, mats, x, 32, 10, 10, 22, looks[2], 3.4);
      k.box(10, 22, 10, x, h + 11, 32, "#e8e4dc");
      k.box(6, 10, 6, x, h + 27, 32, "#e8e4dc");
      k.cyl(0.4, 2, 16, x, h + 40, 32, "#c9d3df");
    } else if (i === 1) {
      for (let j = 0; j < 4; j += 1) k.cyl(9 - j * 2.2, 11 - j * 2.2, 4, x, h + 2 + j * 4, 32, "#d9dde3", { tess: 12 });
      k.cyl(0.1, 1.2, 12, x, h + 22, 32, "#d9dde3");
    }
  });

  // Yellow taxis up and down the avenue.
  const taxis = [];
  const lanes = [
    { z: 3.6, dir: 1 },
    { z: 8.4, dir: -1 },
  ];
  const count = low ? 2 : 5;
  for (let i = 0; i < count; i += 1) {
    const car = buildFleetCar(scene, `trip-taxi-${i}`, { paint: "#f7c20e", type: i % 2 ? "sedan" : "hatch" });
    car.root.parent = world.anim;
    const top = createKit(scene, car.body, world.k.mats);
    top.box(0.9, 0.3, 0.4, 0, 1.75, -0.2, "#fff6c4", { glow: 0.8 });
    const lane = lanes[i % 2];
    taxis.push({ car, lane, x: -90 + i * 41, speed: 9 + (i % 3) * 2.5 });
  }
  world.onUpdate((dt) => {
    for (const taxi of taxis) {
      taxi.x += taxi.lane.dir * taxi.speed * dt;
      if (taxi.x > 100) taxi.x -= 200;
      if (taxi.x < -100) taxi.x += 200;
      taxi.car.root.position.set(taxi.x, 0, taxi.lane.z);
      taxi.car.root.rotation.y = taxi.lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const wheel of taxi.car.wheels) wheel.spin.rotation.x += (taxi.speed * dt) / taxi.car.wheelR;
    }
  });
  world.onDispose(() => {
    for (const taxi of taxis) taxi.car.root.dispose();
  });

  // The Statue of Liberty on her island, facing the park.
  const lady = new TransformNode("trip-liberty", scene);
  lady.parent = world.node;
  lady.position.set(36, 0, -150);
  lady.rotation.y = -0.25;
  const L = createKit(scene, lady, world.k.mats);
  const copper = "#7fc4ad";
  L.cyl(46, 52, 2.4, 0, -0.4, 0, "#8fbf7a");
  L.cyl(26, 30, 5, 0, 2.5, 0, "#c9bfae", { tess: 8 });
  L.box(10, 14, 10, 0, 12, 0, "#d9cfbe");
  L.box(11, 1.2, 11, 0, 19.4, 0, "#c9bfae");
  L.cyl(4, 7, 15, 0, 27.5, 0, copper);
  L.ball(5.2, 0, 35.4, 0, copper, { sy: 0.8 });
  L.ball(3, 0, 38.6, 0.2, copper);
  for (let i = 0; i < 7; i += 1) {
    const ang = -Math.PI / 2 + (i / 6) * Math.PI;
    L.cyl(0, 0.4, 2.2, Math.cos(ang) * 1.5, 40.4, 0.2 + Math.sin(ang) * 0.6, copper, { rz: -Math.cos(ang) * 0.9, rx: Math.sin(ang) * 0.5 });
  }
  L.cyl(1.1, 1.4, 9, 2.6, 41.5, 0, copper, { rz: -0.22 });
  L.cyl(1.6, 0.8, 1.4, 3.6, 46.4, 0, "#c9a227");
  L.ball(1.6, 3.6, 47.7, 0, "#ffb347", { glow: 1, sy: 1.4 });
  L.box(1.8, 2.8, 0.6, -2.6, 31, 1.6, copper, { rz: 0.15 });

  // The stamp at the railing with a coin telescope looking at the statue.
  k.cyl(0.18, 0.18, 1.2, -6, 0.6, -23.6, "#2a2d33");
  k.box(0.8, 0.45, 0.9, -6, 1.4, -23.6, "#3ecf8e", { rx: 0.2 });
  stampPost(world, -10, -21, "🗽", "#3ecf8e");

  // The hot dog cart.
  const fx = 12;
  const fz = -12;
  k.box(3.4, 1.1, 1.8, fx, 0.75, fz, "#c9d3df");
  k.box(3.6, 0.1, 2, fx, 1.35, fz, "#e8ecf2");
  for (const s of [-1, 1]) k.cyl(0.8, 0.8, 0.16, fx + s * 1.1, 0.4, fz - 0.95, "#3c3f46", { rx: Math.PI / 2 });
  k.cyl(0.08, 0.08, 2.4, fx, 2.4, fz, "#c9d3df");
  k.cyl(0.2, 3.6, 0.8, fx, 3.6, fz, "#2f6fd6", { tess: 8 });
  k.cyl(0.2, 3.62, 0.8, fx, 3.61, fz, "#ffd23f", { tess: 4 });
  for (let i = 0; i < 3; i += 1) k.cyl(0.18, 0.18, 0.7, fx - 0.8 + i * 0.8, 1.5, fz, "#c0583a", { rz: Math.PI / 2 });
  figure(k, fx, fz + 1.5, { shirt: "#d62839", hat: "cap", hatHex: "#2f6fd6", yaw: Math.PI });
  world.sign(`🌭 ${t("air.signHotdog")}`, 4, 1, "#ffd23f", "#d62839", 0.6, fx, 2.2, fz - 1.02);
  world.solid(3.6, 1.3, 2, fx, 0.65, fz, false);
  k.ring(3, 0.14, fx, 0.05, fz - 2.6, "#ff8a1f", { glow: 0.9 });
  world.spot("food", fx, fz - 2.6, { reach: 2.4 });

  // The hotel is the red-brick tower across the avenue; its door is on the north sidewalk.
  const hx = -18;
  const hz = 24.5;
  k.box(3, 3, 0.2, hx, 1.5, hz - 0.05, "#3a2a22");
  k.box(4.4, 0.2, 3.6, hx, 3.4, hz - 1.8, "#2b3550");
  for (const s of [-1, 1]) k.cyl(0.1, 0.1, 3.4, hx + s * 2, 1.7, hz - 3.5, "#c9a227");
  world.sign(`🛏️ ${t("air.signHotel")}`, 5, 1.25, "#2b3550", "#ffd27a", 0.7, hx, 5.4, hz - 0.2);
  k.ring(3, 0.14, hx, 0.05, hz - 5, "#c79bff", { glow: 0.9 });
  world.spot("hotel", hx, hz - 5, { reach: 2.4 });

  if (!low) for (const [x, z] of [[-26, -20], [-18, -14], [18, -20], [26, -14], [-22, -22], [24, -22]]) k.tree(x, z, 0.9);
  for (const x of [-30, -10, 30]) {
    k.box(2.4, 0.1, 0.7, x, 0.5, -3, "#7a4e2d");
    k.box(2.4, 0.6, 0.1, x, 0.85, -2.7, "#7a4e2d");
  }
  for (const [x, z] of [[-14, -23], [14, -23], [-30, 0], [30, 0]]) {
    k.cyl(0.14, 0.18, 4, x, 2, z, "#2a2d33");
    k.ball(0.55, x, 4.2, z, "#fff1c4", { glow: 0.8 });
  }

  flightKiosk(world, 4, -19, Math.PI);
  world.bay(-30, -29, Math.PI / 2);
  world.bay(-30, 16, Math.PI / 2);
  world.bay(20, -4, Math.PI / 2);
  world.parking = { x: -30, z: -29, heading: Math.PI / 2 };
  world.spawn = world.at(0, -16, Math.PI);
  world.arrive = world.spawn;
  world.hotelOut = world.at(hx, hz - 6, Math.PI);
  return world.finish();
}
