import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PhysicsBody,
  PhysicsMotionType,
  PhysicsShapeMesh,
  StandardMaterial,
  TransformNode,
  VertexBuffer,
  VertexData,
} from "@babylonjs/core";
import { buildFleetCar } from "./cityCars.js";
import { createSign, mergeByMaterial, shopAwning, shopDoor, shopPane } from "./cityProps.js";
import { t } from "./i18n.js";

/** Gas stations placed around the expanded 6x6 city grid (city meters). */
export const GAS_STATIONS = [
  { id: "gas-sun", cx: -187.5, cz: -37.5, brandKey: "city.gasSun", primary: "#e03a3e", accent: "#ffd23f", price: ["2.99", "3.29", "3.59"] },
  { id: "gas-eco", cx: 187.5, cz: 37.5, brandKey: "city.gasEco", primary: "#1f9d55", accent: "#f6e05e", price: ["2.89", "3.19", "3.49"] },
  { id: "gas-star", cx: -112.5, cz: 187.5, brandKey: "city.gasStar", primary: "#2563eb", accent: "#38bdf8", price: ["3.05", "3.35", "3.65"] },
  { id: "gas-jet", cx: 112.5, cz: -112.5, brandKey: "city.gasJet", primary: "#ea580c", accent: "#14b8a6", price: ["2.95", "3.25", "3.55"] },
];

/**
 * Strip malls with 5 connected storefronts right beside each other, sharing a sidewalk and
 * front parking lot. Each fills one 61 x 61 m city block.
 */
export const PLAZAS = [
  {
    id: "plaza-north",
    cx: -37.5,
    cz: 187.5,
    stores: [
      { key: "city.shopBakery", wall: "#fde6c4", trim: "#c26d3a", awning: "#e07a5f", h: 5.4, ink: "#ffffff", facade: "brick", brick: "#d08962", mortar: "#f0e2d2", room: "#5a3424" },
      { key: "city.shopCoffee", wall: "#d7c3ae", trim: "#5c3d2e", awning: "#6f4e37", h: 5.9, ink: "#fff6ea", facade: "brick", brick: "#8d5a42", mortar: "#d9c8b6", room: "#3d281c" },
      { key: "city.shopBooks", wall: "#cfe0e8", trim: "#2d5a7b", awning: "#3b6e8c", h: 6.2, ink: "#ffffff", facade: "plaster", room: "#243848" },
      { key: "city.shopFlowers", wall: "#d8f3dc", trim: "#40916c", awning: "#52b788", h: 5.5, ink: "#ffffff", facade: "plaster", room: "#2a4a34" },
      { key: "city.shopIceCream", wall: "#ffd6e7", trim: "#e05780", awning: "#ff85a1", h: 5.8, ink: "#ffffff", facade: "wood", room: "#5a3040" },
    ],
  },
  {
    id: "plaza-park",
    cx: -112.5,
    cz: 112.5,
    stores: [
      { key: "city.shopCafe", wall: "#fff1d0", trim: "#b07d62", awning: "#c99778", h: 5.6, ink: "#ffffff", facade: "brick", brick: "#c4a07a", mortar: "#efe4d2", room: "#4a3424" },
      { key: "city.shopDonuts", wall: "#ffc8dd", trim: "#d63384", awning: "#ff70a6", h: 6.1, ink: "#ffffff", facade: "plaster", room: "#5a2840" },
      { key: "city.shopBoba", wall: "#e2d4f0", trim: "#7b2cbf", awning: "#9d4edd", h: 5.4, ink: "#ffffff", facade: "plaster", room: "#3a2850" },
      { key: "city.shopCandy", wall: "#caf0f8", trim: "#0096c7", awning: "#ff4d6d", h: 5.9, ink: "#ffffff", facade: "wood", room: "#244858" },
      { key: "city.shopGifts", wall: "#fef3c7", trim: "#d97706", awning: "#f59e0b", h: 5.3, ink: "#ffffff", facade: "brick", brick: "#d4a24a", mortar: "#f3e6c4", room: "#4a3818" },
    ],
  },
  {
    id: "plaza-west",
    cx: -187.5,
    cz: 37.5,
    stores: [
      { key: "city.shopFashion", wall: "#f8edeb", trim: "#3d405b", awning: "#2b2d42", h: 6.2, ink: "#ffffff", facade: "plaster", room: "#2a2c38" },
      { key: "city.shopMusic", wall: "#dbeafe", trim: "#1d4ed8", awning: "#2563eb", h: 5.6, ink: "#ffffff", facade: "brick", brick: "#6a8cb8", mortar: "#d5e2f0", room: "#1c3048" },
      { key: "city.shopSalon", wall: "#fce7f3", trim: "#be185d", awning: "#ec4899", h: 5.9, ink: "#ffffff", facade: "plaster", room: "#4a2840" },
      { key: "city.shopJuice", wall: "#dcfce7", trim: "#15803d", awning: "#84cc16", h: 5.2, ink: "#ffffff", facade: "wood", room: "#244830" },
      { key: "city.shopArcade", wall: "#ede9fe", trim: "#6d28d9", awning: "#f43f5e", h: 6.3, ink: "#ffffff", facade: "plaster", room: "#241838" },
    ],
  },
  {
    id: "plaza-east",
    cx: 187.5,
    cz: -37.5,
    stores: [
      { key: "city.shopBurgers", wall: "#fee2e2", trim: "#b91c1c", awning: "#dc2626", h: 5.7, ink: "#ffffff", facade: "brick", brick: "#c45a52", mortar: "#f0d8d4", room: "#4a2020" },
      { key: "city.shopSneakers", wall: "#e5e7eb", trim: "#1f2937", awning: "#111827", h: 6.2, ink: "#ffffff", facade: "plaster", room: "#1c222c" },
      { key: "city.shopComics", wall: "#fef9c3", trim: "#ca8a04", awning: "#ef4444", h: 5.5, ink: "#ffffff", facade: "wood", room: "#4a3c18" },
      { key: "city.shopTacos", wall: "#ffedd5", trim: "#c2410c", awning: "#16a34a", h: 5.4, ink: "#ffffff", facade: "brick", brick: "#d4844a", mortar: "#f3e2cc", room: "#4a2c18" },
      { key: "city.shopGelato", wall: "#e0f2fe", trim: "#0284c7", awning: "#38bdf8", h: 5.9, ink: "#ffffff", facade: "plaster", room: "#1c3c50" },
    ],
  },
  {
    id: "plaza-south",
    cx: 37.5,
    cz: -187.5,
    stores: [
      { key: "city.shopSushi", wall: "#f1f5f9", trim: "#991b1b", awning: "#b91c1c", h: 5.8, ink: "#ffffff", facade: "wood", room: "#3a2020" },
      { key: "city.shopTech", wall: "#e2e8f0", trim: "#0f172a", awning: "#0ea5e9", h: 6.3, ink: "#ffffff", facade: "plaster", room: "#141c28" },
      { key: "city.shopPharmacy", wall: "#ecfdf5", trim: "#047857", awning: "#10b981", h: 5.5, ink: "#ffffff", facade: "plaster", room: "#1c3c30" },
      { key: "city.shopSports", wall: "#eff6ff", trim: "#1e40af", awning: "#f97316", h: 6.0, ink: "#ffffff", facade: "brick", brick: "#6a82b0", mortar: "#dce4f0", room: "#1c2c48" },
      { key: "city.shopBagels", wall: "#fef3c7", trim: "#92400e", awning: "#d97706", h: 5.3, ink: "#ffffff", facade: "brick", brick: "#c4924a", mortar: "#f0e2c4", room: "#4a3018" },
    ],
  },
];

/**
 * Two-level parking garage on the empty block south of the penthouse. Cars drive in on the
 * ground floor; the upper deck is a look-only parking level, since the city car stays flat.
 */
export const PARKING_GARAGE = { id: "parking-garage", cx: 37.5, cz: -112.5 };

/** Walkable and driveable grassy hill parks inside the city. Height fades to 0 before the sidewalk. */
export const HILL_PARKS = [
  {
    id: "hill-nw",
    cx: -187.5,
    cz: 187.5,
    theme: "cherry",
    peaks: [
      { ox: -5, oz: 4, r: 21, h: 6.8 },
      { ox: 10, oz: -8, r: 16, h: 4.2 },
    ],
    gazebo: { ox: -5, oz: 4 },
  },
  {
    id: "hill-ne",
    cx: 187.5,
    cz: 187.5,
    theme: "oak",
    peaks: [
      { ox: 4, oz: 5, r: 22, h: 7.4 },
      { ox: -11, oz: -7, r: 15, h: 3.9 },
    ],
    gazebo: { ox: 4, oz: 5 },
  },
  {
    id: "hill-sw-mid",
    cx: -187.5,
    cz: -112.5,
    theme: "meadow",
    peaks: [
      { ox: -7, oz: -5, r: 19, h: 5.6 },
      { ox: 9, oz: 7, r: 18, h: 5.2 },
    ],
    gazebo: null,
  },
  {
    id: "hill-sw",
    cx: -187.5,
    cz: -187.5,
    theme: "pine",
    peaks: [
      { ox: 0, oz: 2, r: 23, h: 7.8 },
      { ox: -12, oz: 12, r: 13, h: 3.4 },
      { ox: 12, oz: -10, r: 14, h: 3.8 },
    ],
    gazebo: { ox: 0, oz: 2 },
  },
];

const HILL_HALF = 26.5;
const PARKED_PAINTS = ["#c9ccd1", "#26406e", "#f2f2f0", "#8a1f24", "#3b5d48", "#7ec8ff", "#e6c229", "#c45a2a", "#5d6670"];
const PARKED_TYPES = ["sedan", "suv", "hatch"];

/**
 * One north-rim street that climbs and comes back down, between the crossings at x = 75 and x = 150.
 * Other streets, homes, the parking garage, pizza shop, and store doors stay flat.
 */
export const HILL_ROAD = {
  id: "hill-road",
  x0: 82,
  x1: 143,
  cz: 225,
  z0: 212.5,
  z1: 238,
  halfRoad: 7,
  fade: 5.5,
  peak: 6.2,
};

const smooth = (u) => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};

const asphaltCache = new WeakMap();
function matteAsphalt(scene, hex) {
  let map = asphaltCache.get(scene);
  if (!map) {
    map = new Map();
    asphaltCache.set(scene, map);
  }
  let mat = map.get(hex);
  if (!mat) {
    mat = new StandardMaterial(`city-asphalt-${hex}`, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor = new Color3(0.005, 0.005, 0.005);
    mat.fogEnabled = false;
    map.set(hex, mat);
  }
  return mat;
}

/** Brick, plaster, or painted wood for one plaza shop, still tinted in that shop's colors. */
function plazaFacade(mats, store) {
  if (store.facade === "brick") return mats.brick(`plaza-${store.key}`, store.brick ?? store.trim, store.mortar ?? "#e8dfd4");
  if (store.facade === "wood") return mats.wood(`plaza-${store.key}`, store.wall);
  return mats.stone(`plaza-${store.key}`, store.wall, { grain: 0.06, blotch: 0.05, speck: 0.04, streaks: 0.03, seed: store.key.length * 17 });
}

/** Local (x, z) inside a block facing the center of town (`fz`) -> city meters. */
function toCity(cx, cz, fz, lx, lz) {
  return { x: cx - fz * lx, z: cz - fz * lz };
}

/** Height of the single hill road, including a short fade onto its sidewalks. */
function hillRoadHeight(x, z) {
  const { x0, x1, cz, halfRoad, fade, peak } = HILL_ROAD;
  if (x <= x0 || x >= x1) return 0;
  const across = Math.abs(z - cz);
  const reach = halfRoad + fade;
  if (across >= reach) return 0;
  const along = (x - x0) / (x1 - x0);
  const hump = Math.sin(Math.PI * along) ** 2;
  const side = across <= halfRoad ? 1 : smooth(1 - (across - halfRoad) / fade);
  return peak * hump * side;
}

/**
 * Elevation above the flat city ground (in meters) at city coordinates `(x, z)`.
 * 0 on every street except the one hill road, and 0 outside `HILL_PARKS`.
 */
export function hillHeight(x, z) {
  const road = hillRoadHeight(x, z);
  if (road > 0) return road;
  for (const park of HILL_PARKS) {
    const dx = x - park.cx;
    const dz = z - park.cz;
    if (Math.abs(dx) >= HILL_HALF || Math.abs(dz) >= HILL_HALF) continue;
    const ex = smooth(((HILL_HALF - Math.abs(dx)) / HILL_HALF) * 3.6);
    const ez = smooth(((HILL_HALF - Math.abs(dz)) / HILL_HALF) * 3.6);
    let sum = 0;
    for (const p of park.peaks) {
      const d2 = (dx - p.ox) ** 2 + (dz - p.oz) ** 2;
      const r2 = p.r * p.r;
      if (d2 >= r2) continue;
      const u = 1 - d2 / r2;
      sum += p.h * u * u;
    }
    return sum * ex * ez;
  }
  return 0;
}

/** True if `(cx, cz)` is claimed by a gas station, shopping plaza, hill park, or the parking garage. */
export function specialBlockAt(cx, cz) {
  return (
    GAS_STATIONS.some((b) => b.cx === cx && b.cz === cz) ||
    PLAZAS.some((b) => b.cx === cx && b.cz === cz) ||
    HILL_PARKS.some((b) => b.cx === cx && b.cz === cz) ||
    (PARKING_GARAGE.cx === cx && PARKING_GARAGE.cz === cz)
  );
}

/** Map badges and teleport doors for every gas station, plaza, hill park, and the parking garage. */
export function expansionPlaces() {
  const list = [];
  for (const g of GAS_STATIONS) {
    const fz = g.cz > 0 ? -1 : 1;
    const door = toCity(g.cx, g.cz, fz, -8, -16);
    list.push({
      id: g.id,
      nameKey: "cityMap.gas",
      icon: "⛽",
      color: "#ffe4cc",
      x: g.cx,
      z: g.cz,
      door: { x: door.x, z: door.z, heading: fz > 0 ? Math.PI : 0 },
    });
  }
  for (const p of PLAZAS) {
    const fz = p.cz > 0 ? -1 : 1;
    const door = toCity(p.cx, p.cz, fz, 0, 5.5);
    list.push({
      id: p.id,
      nameKey: "cityMap.plaza",
      icon: "🛍️",
      color: "#ffe0f0",
      x: p.cx,
      z: p.cz,
      door: { x: door.x, z: door.z, heading: fz > 0 ? Math.PI : 0 },
    });
  }
  for (const h of HILL_PARKS) {
    list.push({
      id: h.id,
      nameKey: "cityMap.hills",
      icon: "⛰️",
      color: "#c6f0b4",
      x: h.cx,
      z: h.cz,
      door: { x: h.cx, z: h.cz - 21, heading: 0 },
    });
  }
  {
    const road = HILL_ROAD;
    list.push({
      id: road.id,
      nameKey: "cityMap.hillRoad",
      icon: "⛰️",
      color: "#d7e8b8",
      x: (road.x0 + road.x1) / 2,
      z: road.cz,
      door: { x: road.x0, z: road.cz, heading: Math.PI / 2 },
    });
  }
  {
    const g = PARKING_GARAGE;
    const fz = g.cz > 0 ? -1 : 1;
    const door = toCity(g.cx, g.cz, fz, 0, -24);
    list.push({
      id: g.id,
      nameKey: "cityMap.parking",
      icon: "🅿️",
      color: "#c9d8f0",
      x: g.cx,
      z: g.cz,
      door: { x: door.x, z: door.z, heading: fz > 0 ? Math.PI : 0 },
    });
  }
  return list;
}

/** Builds a drive-through gas station with canopy, pump islands, mini-mart, car wash, and pylon. */
export function buildGasStation(station, ctx, holder) {
  const { scene, root, ox, oy, oz, mats, createKit, solid, carOnly, targets, low } = ctx;
  const { cx, cz, primary, accent, brandKey, price } = station;
  const fz = cz > 0 ? -1 : 1;
  const yaw = fz < 0 ? 0 : Math.PI;
  const node = new TransformNode(`city-${station.id}`, scene);
  node.parent = root;
  node.position.set(ox + cx, oy, oz + cz);
  node.rotation.y = yaw;
  const k = createKit(scene, node, mats);
  const putSolid = (w, h, d, lx, ly, lz, opts) => {
    const p = toCity(cx, cz, fz, lx, lz);
    solid(w, h, d, p.x, ly, p.z, opts);
  };
  const putCarOnly = (lx, lz, half) => {
    const p = toCity(cx, cz, fz, lx, lz);
    carOnly(p.x, p.z, half);
  };
  const addSign = (text, w, h, bg, ink, lx, ly, lz, extraYaw = 0, glow = 0.65) => {
    const s = createSign(scene, root, text, w, h, bg, ink, glow);
    const p = toCity(cx, cz, fz, lx, lz);
    s.place(ox + p.x, oy + ly, oz + p.z, yaw + extraYaw);
  };

  // Asphalt forecourt and curb apron.
  const asphalt = matteAsphalt(scene, "#4a505d");
  k.box(56, 0.03, 56, 0, 0.088, 0, "#4f5562", { material: asphalt });
  k.box(56, 0.02, 0.4, 0, 0.108, -27.5, "#f5f5f0");
  // Subtle green planter strips along back and corners.
  k.box(54, 0.14, 2.2, 0, 0.14, 26.8, "#6ab363");
  k.box(2.2, 0.14, 16, -26.8, 0.14, 18, "#6ab363");

  // Mini-Mart building (back-left).
  const mw = 25;
  const md = 11;
  const mh = 4.9;
  const mx = -9;
  const mz = 19;
  const martFront = mz - md / 2;
  k.texBox(mw, mh, md, mx, mh / 2, mz, mats.stone(`mart-${station.id}`, "#f3efe8", { grain: 0.05, blotch: 0.04, speck: 0.04, streaks: 0.02, seed: 41 }), 2.6, { hex: "#f6f3ee" });
  k.box(mw + 0.6, 0.95, md + 0.6, mx, mh + 0.15, mz, primary, { glow: 0.12 });
  k.box(mw + 0.75, 0.24, md + 0.75, mx, mh - 0.35, mz, accent, { glow: 0.25 });
  k.box(mw + 0.8, 0.2, md + 0.8, mx, mh + 0.7, mz, "#363c48");
  k.box(mw + 0.2, 0.18, 0.42, mx, mh + 0.08, martFront - 0.08, "#d5d0c8");
  // Front sidewalk, windows, glass double door, awning.
  k.box(mw + 3, 0.12, 2.8, mx, 0.12, martFront - 1.4, "#dcd6cc");
  k.box(7.2, 0.52, 0.16, mx - 7.5, 0.3, martFront - 0.04, "#8b939c");
  k.box(7.2, 0.52, 0.16, mx + 7.5, 0.3, martFront - 0.04, "#8b939c");
  for (const wx of [mx - 7.5, mx + 7.5]) {
    shopPane(k, wx, 1.75, martFront - 0.08, 7.0, 2.28, {
      frame: "#2d3440",
      glass: "#c5e6f6",
      room: "#2a333c",
      glow: low ? 0.06 : 0.16,
      goods: low ? null : [
        { x: -2.1, y: -0.35, w: 0.7, h: 0.85, hex: "#f4efe4" },
        { x: -0.6, y: -0.45, w: 0.85, h: 0.55, hex: accent },
        { x: 1.1, y: -0.3, w: 0.6, h: 0.9, hex: primary },
        { x: 2.3, y: -0.5, w: 0.7, h: 0.45, hex: "#ffe08a" },
      ],
    });
  }
  shopDoor(k, mx, martFront - 0.08, { frame: "#2d3440", glass: "#d9f2ff", w: 2.2, h: 2.38, glow: low ? 0.05 : 0.16 });
  shopAwning(k, mx, martFront, mw - 1.4, primary, { y: 3.32, depth: 1.7, stripes: 8 });
  // Ice chest & vending machines outside the mart.
  k.box(2.2, 1.25, 0.9, mx - 10.6, 0.72, mz - md / 2 - 0.55, "#e8f4fc");
  k.box(2.25, 0.22, 0.92, mx - 10.6, 1.38, mz - md / 2 - 0.55, "#2563eb");
  k.box(1.1, 1.85, 0.85, mx + 10.8, 1.0, mz - md / 2 - 0.52, "#e03a3e");
  k.box(0.75, 1.05, 0.06, mx + 10.8, 1.15, mz - md / 2 - 0.95, "#fff3c4", { glow: 0.35 });
  addSign(`${t(brandKey)} · ${t("city.mart")}`, 10.5, 1.45, "#ffffff", primary, mx, 4.35, mz - md / 2 - 0.36);
  putSolid(mw, mh + 0.8, md, mx, (mh + 0.8) / 2, mz);

  // Parking spaces in front of the mini-mart.
  for (let i = 0; i < 6; i += 1) {
    const px = mx - 10 + i * 3.8;
    k.box(0.12, 0.015, 4.6, px, 0.11, 8.6, "#ffffff");
  }
  if (!low) {
    parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, mx - 4.3, 8.8, 0, `${station.id}-c1`, 0, putCarOnly);
    parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, mx + 3.3, 8.8, 0, `${station.id}-c2`, 4, putCarOnly);
  }

  // Drive-through Car Wash bay (back-right).
  const wx = 17.5;
  const wz = 18;
  const ww = 9.2;
  const wd = 13.5;
  const wh = 4.6;
  k.box(0.8, wh, wd, wx - ww / 2 + 0.4, wh / 2, wz, "#e8eef4");
  k.box(0.8, wh, wd, wx + ww / 2 - 0.4, wh / 2, wz, "#e8eef4");
  k.box(ww, 0.9, wd, wx, wh - 0.35, wz, "#0284c7", { glow: 0.12 });
  k.box(ww + 0.3, 0.22, wd + 0.3, wx, wh - 0.78, wz, accent, { glow: 0.25 });
  k.box(ww - 1.6, 0.02, wd + 6, wx, 0.106, wz, "#3a404c");
  // Foam roller brushes inside the tunnel.
  for (const bz of [wz - 3.2, wz + 2.6]) {
    for (const side of [-1, 1]) {
      k.cyl(1.15, 1.15, 3.0, wx + side * 2.55, 1.65, bz, side < 0 ? "#38bdf8" : "#60a5fa", { tess: 10 });
    }
  }
  addSign(t("city.carWash"), 6.6, 1.2, "#0284c7", "#ffffff", wx, 4.25, wz - wd / 2 - 0.16);
  putSolid(0.9, wh, wd, wx - ww / 2 + 0.4, wh / 2, wz);
  putSolid(0.9, wh, wd, wx + ww / 2 - 0.4, wh / 2, wz);

  // Big glowing canopy over the 3 fuel pump islands.
  const canX = -4;
  const canZ = -5.5;
  const canW = 31;
  const canD = 15;
  k.box(canW, 0.95, canD, canX, 5.45, canZ, primary, { glow: 0.14 });
  k.box(canW + 0.25, 0.22, canD + 0.25, canX, 5.12, canZ, accent, { glow: 0.3 });
  k.box(canW - 0.6, 0.14, canD - 0.6, canX, 4.92, canZ, "#f8fafc", { glow: 0.2 });
  for (const lx of [-13, -4, 5]) {
    k.box(0.55, 0.06, canD - 2.6, lx, 4.82, canZ, "#fffbe6", { glow: 0.9 });
  }
  addSign(t(brandKey), 8.5, 1.15, primary, "#ffffff", canX, 5.52, canZ - canD / 2 - 0.12, 0, 0.75);
  addSign(t(brandKey), 8.5, 1.15, primary, "#ffffff", canX, 5.52, canZ + canD / 2 + 0.12, Math.PI, 0.75);

  // 3 parallel pump islands (wide drive-through lanes between them!).
  for (const ix of [-13, -4, 5]) {
    k.box(1.9, 0.22, 8.2, ix, 0.18, canZ, "#cbd2d9");
    k.box(0.72, 4.75, 0.72, ix, 2.6, canZ, "#f8fafc");
    k.box(0.8, 0.8, 0.8, ix, 4.2, canZ, primary, { glow: 0.15 });
    k.box(0.82, 0.18, 0.82, ix, 3.72, canZ, accent, { glow: 0.25 });
    for (const pz of [canZ - 2.2, canZ + 2.2]) {
      // Fuel dispenser body, hood, screen, nozzles.
      k.box(0.95, 1.75, 0.62, ix, 1.12, pz, "#ffffff");
      k.box(1.02, 0.36, 0.68, ix, 2.02, pz, primary);
      k.box(0.7, 0.42, 0.66, ix, 1.5, pz, "#1f2937");
      k.box(0.54, 0.16, 0.68, ix, 1.56, pz, "#34d399", { glow: 0.75 });
      for (const side of [-1, 1]) k.box(0.1, 0.75, 0.1, ix + side * 0.52, 1.15, pz, "#1f2937");
    }
    for (const bz of [canZ - 3.65, canZ + 3.65]) {
      k.cyl(0.2, 0.22, 1.05, ix, 0.78, bz, "#facc15", { tess: 8 });
    }
    putSolid(2.0, 2.3, 8.2, ix, 1.15, canZ);
  }
  // Lane arrows painted on the asphalt.
  for (const ax of [-18.5, -8.5, 0.5, 10]) {
    k.box(0.28, 0.015, 2.4, ax, 0.109, canZ - 9.5, "#e2e8f0");
    k.box(0.28, 0.015, 2.4, ax, 0.109, canZ + 9.5, "#e2e8f0");
  }

  // Tall roadside price pylon (front-right corner).
  const pyX = 21.5;
  const pyZ = -21;
  for (const s of [-1, 1]) k.cyl(0.26, 0.3, 10.6, pyX + s * 1.45, 5.3, pyZ, "#475569", { tess: 8 });
  k.box(4.2, 4.9, 0.85, pyX, 8.2, pyZ, "#1e293b");
  const pylonTex = makePylonTexture(scene, station.id, t(brandKey), primary, accent, price);
  const pylonMat = new StandardMaterial(`pylon-mat-${station.id}`, scene);
  pylonMat.diffuseTexture = pylonTex;
  pylonMat.emissiveTexture = pylonTex;
  pylonMat.emissiveColor = new Color3(0.82, 0.82, 0.82);
  pylonMat.specularColor = Color3.Black();
  pylonMat.fogEnabled = false;
  for (const side of [-1, 1]) {
    const face = MeshBuilder.CreatePlane(`pylon-face-${station.id}-${side}`, { width: 3.9, height: 4.6 }, scene);
    face.parent = root;
    const fp = toCity(cx, cz, fz, pyX, pyZ + side * 0.45);
    face.position.set(ox + fp.x, oy + 8.2, oz + fp.z);
    face.rotation.y = yaw + (side < 0 ? 0 : Math.PI);
    face.material = pylonMat;
    face.isPickable = false;
  }
  putSolid(4.3, 10.8, 1.0, pyX, 5.4, pyZ);

  // Air & Water / Vacuum station (front-left).
  k.box(1.1, 1.4, 0.8, -24, 0.78, -14, "#0ea5e9");
  k.box(1.1, 1.4, 0.8, -24, 0.78, -11.5, "#f59e0b");
  putCarOnly(-24, -12.7, 1.4);

  const drop = toCity(cx, cz, fz, mx, 11.2);
  targets.push({ x: drop.x, z: drop.z, fz, door: drop.z - fz * 1.4 });

  mergeByMaterial(node, holder);
  node.dispose();
}

function makePylonTexture(scene, id, brand, primary, accent, prices) {
  const tex = new DynamicTexture(`pylon-${id}`, { width: 256, height: 300 }, scene, true);
  const g = tex.getContext();
  g.fillStyle = "#111827";
  g.fillRect(0, 0, 256, 300);
  g.fillStyle = primary;
  g.fillRect(0, 0, 256, 78);
  g.fillStyle = accent;
  g.fillRect(0, 78, 256, 10);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 32px Arial Black, Arial, sans-serif";
  g.fillText(brand, 128, 40);
  const labels = ["REG", "MID", "PREM"];
  const colors = ["#4ade80", "#facc15", "#f87171"];
  prices.forEach((val, i) => {
    const y = 128 + i * 62;
    g.fillStyle = "#1f2937";
    g.fillRect(16, y - 24, 224, 48);
    g.fillStyle = "#cbd5e1";
    g.textAlign = "left";
    g.font = "800 22px Arial, sans-serif";
    g.fillText(labels[i], 28, y + 2);
    g.fillStyle = colors[i];
    g.textAlign = "right";
    g.font = "900 34px monospace";
    g.fillText(`$${val}`, 228, y + 2);
  });
  tex.update();
  return tex;
}

/** Builds a strip mall with 5 connected storefronts right beside each other + shared parking. */
export function buildPlaza(plaza, ctx, holder) {
  const { scene, root, ox, oy, oz, mats, createKit, solid, carOnly, targets, low } = ctx;
  const { cx, cz, stores } = plaza;
  const fz = cz > 0 ? -1 : 1;
  const yaw = fz < 0 ? 0 : Math.PI;
  const node = new TransformNode(`city-${plaza.id}`, scene);
  node.parent = root;
  node.position.set(ox + cx, oy, oz + cz);
  node.rotation.y = yaw;
  const k = createKit(scene, node, mats);
  const putSolid = (w, h, d, lx, ly, lz) => {
    const p = toCity(cx, cz, fz, lx, lz);
    solid(w, h, d, p.x, ly, p.z);
  };
  const putCarOnly = (lx, lz, half) => {
    const p = toCity(cx, cz, fz, lx, lz);
    carOnly(p.x, p.z, half);
  };

  // Shared parking lot and front sidewalk.
  const asphalt = matteAsphalt(scene, "#4c5260");
  k.box(56, 0.03, 38, 0, 0.088, -9, "#525866", { material: asphalt });
  k.box(56, 0.14, 5.2, 0, 0.13, 10.0, "#e5dfd5");
  k.box(56, 0.03, 14, 0, 0.078, 20.5, "#d8d1c5");
  // Painted parking stalls (two facing rows + front curb row).
  for (let i = 0; i < 15; i += 1) {
    const px = -24 + i * 3.4;
    k.box(0.12, 0.015, 5.0, px, 0.11, -20.5, "#ffffff");
    k.box(0.12, 0.015, 5.0, px, 0.11, -11.5, "#ffffff");
  }
  k.box(47.8, 0.015, 0.16, -0.2, 0.11, -16, "#facc15");
  // Crosswalk from parking lot to the center store.
  for (let i = -2; i <= 2; i += 1) {
    k.box(0.9, 0.015, 3.6, i * 1.6, 0.112, 4.2, "#ffffff");
  }

  // Sidewalk planters, benches, and lamp posts.
  for (const lx of [-20.8, -10.4, 0, 10.4, 20.8]) {
    k.box(1.8, 0.52, 0.95, lx, 0.44, 8.2, "#b5afa5");
    k.box(1.5, 0.2, 0.65, lx, 0.72, 8.2, "#5c4033");
    k.ball(0.85, lx - 0.35, 1.05, 8.2, "#3f9142");
    k.ball(0.75, lx + 0.35, 1.0, 8.2, "#52b755");
    putCarOnly(lx, 8.2, 0.9);
  }
  for (const lx of [-15.6, 15.6]) {
    k.box(2.1, 0.1, 0.55, lx, 0.56, 8.25, "#9c6644");
    k.box(2.1, 0.48, 0.1, lx, 0.82, 8.48, "#9c6644");
    for (const s of [-1, 1]) k.box(0.1, 0.42, 0.45, lx + s * 0.9, 0.35, 8.25, "#334155");
  }
  for (const lx of [-21, -7, 7, 21]) {
    k.cyl(0.12, 0.16, 4.6, lx, 2.35, -16, "#334155", { tess: 6 });
    k.ball(0.42, lx, 4.75, -16, "#fff3c4", { glow: 0.75 });
    putCarOnly(lx, -16, 0.45);
  }

  // 5 stores directly beside each other (wall-to-wall, zero gaps!).
  const count = stores.length;
  const sw = 10.4;
  const totalW = sw * count;
  const sd = 13.5;
  const frontZ = 12.6;
  const midZ = frontZ + sd / 2;
  const startX = -totalW / 2 + sw / 2;

  stores.forEach((store, i) => {
    const sx = startX + i * sw;
    const sh = store.h;
    const mat = plazaFacade(mats, store);
    const tile = store.facade === "brick" ? 1.55 : store.facade === "wood" ? 1.7 : 2.3;
    k.texBox(sw, sh, sd, sx, sh / 2, midZ, mat, tile, { hex: store.wall });
    // Cornice, parapet drip, and pilasters so neighboring shops read as separate buildings.
    k.box(sw + 0.08, 0.34, sd + 0.3, sx, sh + 0.17, midZ, store.trim);
    k.box(sw + 0.16, 0.14, 0.48, sx, sh + 0.38, frontZ - 0.02, "#d8d2c8");
    k.box(sw + 0.1, 0.22, 0.42, sx, sh - 0.55, frontZ - 0.1, store.trim);
    for (const side of [-1, 1]) {
      k.box(0.32, sh + 0.1, 0.36, sx + side * (sw / 2 - 0.08), sh / 2, frontZ - 0.04, store.trim);
    }
    // Bulkhead, display window, glass door, and a sidewalk threshold.
    const winX = sx - 1.35;
    k.box(6.05, 0.58, 0.16, winX, 0.34, frontZ - 0.04, store.trim);
    k.box(6.05, 0.08, 0.2, winX, 0.66, frontZ - 0.06, "#cfc6b8");
    shopPane(k, winX, 1.78, frontZ - 0.1, 5.85, 2.18, {
      frame: "#2b3138",
      glass: "#cfe8f5",
      room: store.room ?? "#3a2a24",
      glow: low ? 0.05 : 0.14,
      goods: low ? null : [
        { x: -1.7, y: -0.38, w: 0.85, h: 0.72, hex: store.awning },
        { x: -0.15, y: -0.48, w: 1.05, h: 0.48, hex: store.trim },
        { x: 1.45, y: -0.28, w: 0.55, h: 0.88, hex: "#f4efe4" },
      ],
    });
    shopDoor(k, sx + 3.25, frontZ - 0.1, { frame: "#2b3138", glass: "#cdeeff", w: 1.7, h: 2.38, glow: low ? 0.05 : 0.14 });
    shopAwning(k, sx, frontZ, sw - 0.5, store.awning, { y: 3.18 });
    // Storefront sign above the awning.
    const sign = createSign(scene, root, t(store.key), 7.8, 1.12, store.trim, store.ink, 0.65);
    const sp = toCity(cx, cz, fz, sx, frontZ - 0.18);
    sign.place(ox + sp.x, oy + sh - 1.25, oz + sp.z, yaw);
  });

  putSolid(totalW, 6.4, sd, 0, 3.2, midZ);

  // Parked cars in the plaza lot.
  const carSpots = low ? [[-13.8, -11.5, 0], [10, -20.5, Math.PI]] : [[-17.2, -11.5, 0], [-3.6, -11.5, 0], [13.4, -11.5, 0], [-10.4, -20.5, Math.PI], [6.6, -20.5, Math.PI]];
  carSpots.forEach(([lx, lz, rot], idx) => {
    parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, lx, lz, rot, `${plaza.id}-c${idx}`, idx * 2 + 1, putCarOnly);
  });

  const drop = toCity(cx, cz, fz, 0, 9.2);
  targets.push({ x: drop.x, z: drop.z, fz, door: drop.z - fz * 2 });

  mergeByMaterial(node, holder);
  node.dispose();
}

function parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, lx, lz, localRot, name, seed, putCarOnly, y = 0.08) {
  const paint = PARKED_PAINTS[seed % PARKED_PAINTS.length];
  const type = PARKED_TYPES[seed % PARKED_TYPES.length];
  const model = buildFleetCar(scene, name, { paint, type });
  model.root.parent = root;
  const p = toCity(cx, cz, fz, lx, lz);
  model.root.position.set(ox + p.x, oy + y, oz + p.z);
  model.root.rotation.y = yaw + localRot;
  putCarOnly?.(lx, lz, 1.5);
}

/**
 * A two-level parking garage. The ground floor is open through a wide street entrance so you
 * can drive in and park; the upper deck sits above with its own stalls and parked cars.
 * The deck and roof stay visual only, so walking, driving, the camera, and map teleport all
 * stay on the ground floor.
 */
export function buildParkingGarage(garage, ctx, holder) {
  const { scene, root, ox, oy, oz, mats, createKit, solid, carOnly, low } = ctx;
  const { cx, cz } = garage;
  const fz = cz > 0 ? -1 : 1;
  const yaw = fz < 0 ? 0 : Math.PI;
  const node = new TransformNode(`city-${garage.id}`, scene);
  node.parent = root;
  node.position.set(ox + cx, oy, oz + cz);
  node.rotation.y = yaw;
  const k = createKit(scene, node, mats);
  const putSolid = (w, h, d, lx, ly, lz, opts) => {
    const p = toCity(cx, cz, fz, lx, lz);
    solid(w, h, d, p.x, ly, p.z, opts);
  };
  const putCarOnly = (lx, lz, half) => {
    const p = toCity(cx, cz, fz, lx, lz);
    carOnly(p.x, p.z, half);
  };
  const addSign = (text, w, h, bg, ink, lx, ly, lz, extraYaw = 0, glow = 0.65) => {
    const s = createSign(scene, root, text, w, h, bg, ink, glow);
    const p = toCity(cx, cz, fz, lx, lz);
    s.place(ox + p.x, oy + ly, oz + p.z, yaw + extraYaw);
  };

  const wall = "#c5ced8";
  const trim = "#3d4a5c";
  const accent = "#2f6fed";
  const asphalt = matteAsphalt(scene, "#4a505c");
  const deckPaint = "#5a6270";
  const line = "#f4f1e6";
  const stall = "#f5d24a";

  const halfW = 21;
  const front = -17.4;
  const back = 16.2;
  const thick = 0.55;
  const doorW = 14.2;
  const doorH = 4.85;
  const deckY = 6.15;
  const deckT = 0.38;
  const upperH = 3.15;
  const roofY = deckY + deckT + upperH;
  const midZ = (front + back) / 2;
  const depth = back - front;
  const innerW = halfW * 2 - thick * 2;
  const pier = (halfW * 2 - doorW) / 2;

  // Lot paving, driveway, and sidewalk edges.
  k.box(56, 0.03, 54, 0, 0.086, -1, "#525866", { material: asphalt });
  k.box(doorW + 4, 0.035, 12.4, 0, 0.09, front - 6.4, "#4a505c", { material: asphalt });
  k.box(56, 0.14, 3.4, 0, 0.13, -27.2, "#ddd6ca");
  k.box(3.2, 0.14, 50, -27.2, 0.13, -1, "#ddd6ca");
  k.box(3.2, 0.14, 50, 27.2, 0.13, -1, "#ddd6ca");
  k.box(50, 0.14, 3.2, 0, 0.13, 26.6, "#6aaf62");

  // Ground-floor shell. The doorway header is only a look: a collider there would stop cars.
  const wallBox = (w, h, d, x, y, z, hex = wall) => {
    k.box(w, h, d, x, y, z, hex);
    putSolid(w, h, d, x, y, z);
  };
  wallBox(thick, deckY, depth, -halfW + thick / 2, deckY / 2, midZ);
  wallBox(thick, deckY, depth, halfW - thick / 2, deckY / 2, midZ);
  wallBox(innerW, deckY, thick, 0, deckY / 2, back - thick / 2);
  for (const side of [-1, 1]) {
    wallBox(pier, deckY, thick, side * (doorW / 2 + pier / 2), deckY / 2, front + thick / 2);
  }
  k.box(doorW, deckY - doorH, thick, 0, (deckY + doorH) / 2, front + thick / 2, wall);
  k.box(doorW + 0.5, 0.22, 0.18, 0, doorH + 0.12, front - 0.04, trim);
  for (const side of [-1, 1]) k.box(0.22, doorH, 0.18, side * (doorW / 2 + 0.08), doorH / 2, front - 0.04, trim);
  k.box(halfW * 2 + 0.4, 0.28, 0.7, 0, deckY + 0.02, front - 0.1, accent, { glow: 0.18 });

  // Interior floor, ceiling lights, and marked stalls.
  k.box(innerW, 0.04, depth - thick * 2, 0, 0.09, midZ, "#4e5562", { material: asphalt });
  for (const lx of [-12, -4, 4, 12]) {
    for (const lz of [-10, -2, 6, 13]) {
      k.box(1.5, 0.08, 0.45, lx, deckY - 0.12, lz, "#fff4c8", { glow: 0.55 });
    }
  }

  const stallW = 2.75;
  const stallD = 5.4;
  const stallZs = [];
  for (let z = front + 4.4; z <= back - 4.2; z += stallW) stallZs.push(z);
  const paintStall = (sx, sz, y, alongX) => {
    if (alongX) {
      k.box(stallD, 0.014, 0.1, sx, y, sz - stallW / 2, line);
      k.box(stallD, 0.014, 0.1, sx, y, sz + stallW / 2, line);
      k.box(0.1, 0.014, stallW, sx + (sx < 0 ? stallD / 2 : -stallD / 2), y, sz, stall);
    }
  };
  for (const sz of stallZs) {
    paintStall(-halfW + thick + stallD / 2, sz, 0.108, true);
    paintStall(halfW - thick - stallD / 2, sz, 0.108, true);
  }
  k.box(0.16, 0.014, depth - 8, 0, 0.11, midZ, stall);
  for (let z = front + 3; z < back - 2; z += 3.4) k.box(1.8, 0.014, 0.18, 0, 0.112, z, line);

  // Columns hold up the deck. Keep them off the center aisle so cars can turn and park.
  const columns = [];
  for (const lx of [-11.2, 11.2]) {
    for (const lz of [-11.6, -4.2, 3.2, 10.6]) columns.push([lx, lz]);
  }
  for (const [lx, lz] of columns) {
    k.box(0.7, deckY, 0.7, lx, deckY / 2, lz, trim);
    putSolid(0.7, deckY, 0.7, lx, deckY / 2, lz);
    k.box(0.7, upperH, 0.7, lx, deckY + deckT + upperH / 2, lz, trim);
  }

  // Upper parking deck, visible from the street, with railings and more stalls.
  k.box(halfW * 2 + 0.5, deckT, depth + 0.5, 0, deckY + deckT / 2, midZ, deckPaint);
  const railY = deckY + deckT + 0.55;
  k.box(halfW * 2 + 0.4, 1.05, 0.16, 0, railY, front - 0.12, wall);
  k.box(halfW * 2 + 0.4, 1.05, 0.16, 0, railY, back + 0.12, wall);
  k.box(0.16, 1.05, depth + 0.3, -halfW - 0.12, railY, midZ, wall);
  k.box(0.16, 1.05, depth + 0.3, halfW + 0.12, railY, midZ, wall);
  k.box(halfW * 2 + 0.55, 0.12, 0.22, 0, deckY + deckT + 1.12, front - 0.12, accent);
  k.box(halfW * 2 + 0.55, 0.12, 0.22, 0, deckY + deckT + 1.12, back + 0.12, accent);
  for (const sz of stallZs) {
    paintStall(-halfW + thick + stallD / 2, sz, deckY + deckT + 0.02, true);
    paintStall(halfW - thick - stallD / 2, sz, deckY + deckT + 0.02, true);
  }

  // Roof slab and parapet so the garage reads as a building from the street.
  k.box(halfW * 2 + 0.7, 0.32, depth + 0.7, 0, roofY + 0.16, midZ, "#8b95a3");
  k.box(halfW * 2 + 0.9, 0.55, 0.22, 0, roofY + 0.55, front - 0.18, wall);
  k.box(halfW * 2 + 0.9, 0.55, 0.22, 0, roofY + 0.55, back + 0.18, wall);
  k.box(0.22, 0.55, depth + 0.7, -halfW - 0.22, roofY + 0.55, midZ, wall);
  k.box(0.22, 0.55, depth + 0.7, halfW + 0.22, roofY + 0.55, midZ, wall);

  // Street sign, glowing P, and a small pay booth beside the driveway.
  addSign(t("city.parkingSign"), 8.4, 1.35, accent, "#ffffff", 0, deckY - 0.35, front - 0.55);
  k.box(1.5, 1.5, 0.22, -doorW / 2 - 2.4, deckY - 1.15, front - 0.28, accent, { glow: 0.45 });
  k.box(1.05, 1.05, 0.08, -doorW / 2 - 2.4, deckY - 1.15, front - 0.42, "#ffffff", { glow: 0.35 });
  k.box(2.4, 2.6, 2.2, -18.4, 1.3, front - 5.6, "#eef3f8");
  k.box(2.6, 0.22, 2.4, -18.4, 2.7, front - 5.6, accent);
  k.box(1.3, 1.1, 0.08, -18.4, 1.55, front - 6.72, "#b9dcff", { glow: 0.25 });
  putSolid(2.4, 2.6, 2.2, -18.4, 1.3, front - 5.6);
  k.cyl(0.12, 0.16, 4.4, 18.6, 2.2, front - 6.2, trim, { tess: 6 });
  k.ball(0.4, 18.6, 4.5, front - 6.2, "#fff3c4", { glow: 0.75 });
  putCarOnly(18.6, front - 6.2, 0.45);

  // A few cars already parked; empty stalls stay open for the player.
  const groundCars = low
    ? [[-16.6, stallZs[1], -Math.PI / 2], [16.6, stallZs[stallZs.length - 2], Math.PI / 2]]
    : [
        [-16.6, stallZs[0], -Math.PI / 2],
        [-16.6, stallZs[2], -Math.PI / 2],
        [16.6, stallZs[1], Math.PI / 2],
        [16.6, stallZs[stallZs.length - 1], Math.PI / 2],
      ];
  groundCars.forEach(([lx, lz, rot], idx) => {
    parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, lx, lz, rot, `${garage.id}-g${idx}`, idx * 2 + 3, putCarOnly);
  });
  const deckCars = low
    ? [[-16.6, stallZs[3] ?? stallZs[0], -Math.PI / 2], [16.6, stallZs[0], Math.PI / 2]]
    : stallZs.filter((_, i) => i % 2 === 0).flatMap((sz, idx) => [
        [-16.6, sz, -Math.PI / 2, idx],
        [16.6, sz, Math.PI / 2, idx + 4],
      ]);
  deckCars.forEach((spot, idx) => {
    const [lx, lz, rot, seed] = spot.length === 4 ? spot : [...spot, idx + 2];
    parkCar(scene, root, ox, oy, oz, cx, cz, fz, yaw, lx, lz, rot, `${garage.id}-u${idx}`, seed, null, deckY + deckT + 0.08);
  });

  mergeByMaterial(node, holder);
  node.dispose();
}

/** Builds the one hill road: a raised asphalt hump with sidewalk fades and a walk collider. */
export function buildHillRoad(ctx) {
  const { scene, root, ox, oy, oz, ground } = ctx;
  const { x0, x1, cz, z0, z1, halfRoad } = HILL_ROAD;
  const width = x1 - x0;
  const depth = z1 - z0;
  const cx = (x0 + x1) / 2;
  const midZ = (z0 + z1) / 2;
  const mesh = MeshBuilder.CreateGround(
    "city-hill-road",
    { width, height: depth, subdivisions: 32, updatable: false },
    scene,
  );
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const colors = new Float32Array((pos.length / 3) * 4);
  const asphalt = Color3.FromHexString("#4a4f5c");
  const walk = Color3.FromHexString("#dcd6cc");
  const grass = Color3.FromHexString("#86c97a");
  const stripe = Color3.FromHexString("#fff6d2");
  for (let i = 0, c = 0; i < pos.length; i += 3, c += 4) {
    const x = cx + pos[i];
    const z = midZ + pos[i + 2];
    const h = hillHeight(x, z);
    pos[i + 1] = h;
    const across = Math.abs(z - cz);
    let col = grass;
    if (across <= halfRoad) col = asphalt;
    else if (z < cz) col = walk;
    if (across < 0.22 && ((x - x0) % 6) < 2.6 && x > x0 + 3 && x < x1 - 3) col = stripe;
    colors[c] = col.r;
    colors[c + 1] = col.g;
    colors[c + 2] = col.b;
    colors[c + 3] = 1;
  }
  const normals = [];
  VertexData.ComputeNormals(pos, mesh.getIndices(), normals);
  mesh.setVerticesData(VertexBuffer.PositionKind, pos);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals);
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  mesh.parent = root;
  mesh.position.set(ox + cx, oy + ground + 0.025, oz + midZ);
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  const mat = new StandardMaterial("city-hill-road-mat", scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.08, 0.08, 0.09);
  mat.specularColor = new Color3(0.02, 0.02, 0.02);
  mat.fogEnabled = false;
  mesh.material = mat;
  mesh.computeWorldMatrix(true);
  const shape = new PhysicsShapeMesh(mesh, scene);
  shape.material = { friction: 0.9, restitution: 0 };
  const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, scene);
  body.shape = shape;
  body.setMassProperties({ mass: 0 });
  body.disablePreStep = true;
}

/** Builds a smooth walkable & driveable hill park inside the city with trees and a hilltop gazebo. */
export function buildHillPark(park, ctx, holder, look) {
  const { scene, root, ox, oy, oz, mats, ground, createKit, plant, forest, carOnly, leafTint } = ctx;
  const { cx, cz, gazebo, theme } = park;

  // Displaced ground mesh + Havok mesh collider for smooth walking.
  const mesh = MeshBuilder.CreateGround(
    `city-${park.id}`,
    { width: HILL_HALF * 2, height: HILL_HALF * 2, subdivisions: 22, updatable: false },
    scene,
  );
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const colors = new Float32Array((pos.length / 3) * 4);
  const baseCol = Color3.FromHexString("#7cc972");
  const topCol = Color3.FromHexString(theme === "pine" ? "#6eb86a" : "#9fe07b");
  const tmp = new Color3();
  for (let i = 0, c = 0; i < pos.length; i += 3, c += 4) {
    const h = hillHeight(cx + pos[i], cz + pos[i + 2]);
    pos[i + 1] = h;
    const blend = Math.min(1, h / 7);
    Color3.LerpToRef(baseCol, topCol, blend, tmp);
    colors[c] = tmp.r;
    colors[c + 1] = tmp.g;
    colors[c + 2] = tmp.b;
    colors[c + 3] = 1;
  }
  const normals = [];
  VertexData.ComputeNormals(pos, mesh.getIndices(), normals);
  mesh.setVerticesData(VertexBuffer.PositionKind, pos);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals);
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  mesh.parent = root;
  mesh.position.set(ox + cx, oy + ground + 0.025, oz + cz);
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  const mat = new StandardMaterial(`city-${park.id}-mat`, scene);
  mat.diffuseColor = Color3.White();
  mat.emissiveColor = new Color3(0.14, 0.16, 0.12);
  mat.specularColor = new Color3(0.03, 0.03, 0.03);
  mat.fogEnabled = false;
  mesh.material = mat;
  mesh.computeWorldMatrix(true);
  const shape = new PhysicsShapeMesh(mesh, scene);
  shape.material = { friction: 0.9, restitution: 0 };
  const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, scene);
  body.shape = shape;
  body.setMassProperties({ mass: 0 });
  body.disablePreStep = true;

  // Trees & bushes placed directly onto the hill surface.
  const speciesPool =
    theme === "pine"
      ? ["pine", "pine", "oak"]
      : theme === "cherry"
        ? ["cherry", "cherry", "birch"]
        : theme === "oak"
          ? ["oak", "birch", "palm"]
          : ["oak", "cherry", "birch", "pine"];
  const treeOffsets = [
    [-19, -18], [-10, -21], [8, -20], [19, -17],
    [-21, -4], [-18, 14], [-8, 20], [11, 19],
    [20, 8], [21, -6], [-13, 8], [13, 12],
    [-2, -13], [14, -2],
  ];
  for (const [tx, tz] of treeOffsets) {
    if (gazebo && Math.hypot(tx - gazebo.ox, tz - gazebo.oz) < 6.5) continue;
    const sp = speciesPool[Math.floor(look() * speciesPool.length)];
    const y = hillHeight(cx + tx, cz + tz) + ground - 0.12;
    plant(sp, cx + tx, cz + tz, (sp === "pine" ? 0.72 : 0.88) + look() * 0.25, look, y);
    carOnly(cx + tx, cz + tz, 0.55);
  }
  for (let i = 0; i < 10; i += 1) {
    const bx = (look() - 0.5) * 44;
    const bz = (look() - 0.5) * 44;
    if (gazebo && Math.hypot(bx - gazebo.ox, bz - gazebo.oz) < 5) continue;
    const y = hillHeight(cx + bx, cz + bz) + ground - 0.06;
    forest.add("bush", cx + bx, cz + bz, { size: 0.75 + look() * 0.55, yaw: look() * 6.3, tint: leafTint(look), y });
  }

  // Hilltop gazebo on parks that have one.
  if (gazebo) {
    const gy = hillHeight(cx + gazebo.ox, cz + gazebo.oz) + ground;
    const gNode = new TransformNode(`city-${park.id}-gazebo`, scene);
    gNode.parent = root;
    gNode.position.set(ox + cx + gazebo.ox, oy + gy, oz + cz + gazebo.oz);
    const gk = createKit(scene, gNode, mats);
    gk.cyl(6.2, 6.6, 0.36, 0, 0.14, 0, "#d9cfc1", { tess: 8 });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 2.65;
      const pz = Math.sin(a) * 2.65;
      gk.cyl(0.18, 0.2, 2.9, px, 1.65, pz, "#ffffff", { tess: 8 });
      carOnly(cx + gazebo.ox + px, cz + gazebo.oz + pz, 0.35);
    }
    gk.cyl(0.4, 7.6, 2.1, 0, 4.15, 0, theme === "cherry" ? "#d9778b" : "#5c7a67", { tess: 8 });
    gk.ball(0.42, 0, 5.25, 0, "#ffd23f", { glow: 0.45 });
    mergeByMaterial(gNode, holder);
    gNode.dispose();
  }

  // Colorful flower dots scattered across the slope.
  const fNode = new TransformNode(`city-${park.id}-flowers`, scene);
  fNode.parent = root;
  fNode.position.set(ox + cx, oy + ground, oz + cz);
  const fk = createKit(scene, fNode, mats);
  const palette = ["#ff6fa5", "#ffd23f", "#a78bfa", "#ff8a5a", "#ffffff"];
  for (let i = 0; i < 20; i += 1) {
    const fx = (look() - 0.5) * 42;
    const fz = (look() - 0.5) * 42;
    if (gazebo && Math.hypot(fx - gazebo.ox, fz - gazebo.oz) < 4) continue;
    const fy = hillHeight(cx + fx, cz + fz);
    fk.ball(0.45, fx, fy + 0.16, fz, palette[i % palette.length]);
  }
  mergeByMaterial(fNode, holder);
  fNode.dispose();
}

/**
 * Scenic rolling green hills encircling the city past the hedge.
 * Built without `recordKit` so they don't stretch the playable City map bounds, and kept
 * well clear of the airport runway corridor on the south side and `ROOM_X = 900` on the east.
 */
export function buildOuterHills(ctx, holder, rand, look) {
  const { scene, root, ox, oy, oz, mats, plant } = ctx;
  const node = new TransformNode("city-outer-hills", scene);
  node.parent = root;
  node.position.set(ox, oy - 0.45, oz);
  const tones = ["#6fb865", "#63ac5d", "#5b9e62", "#78be6a", "#528f66"];

  const inRunwayCorridor = (x, z, r) => z - r < -255 && x + r > -480 && x - r < 560;
  const addHill = (x, z, rx, h, rz, tone, withTrees) => {
    if (inRunwayCorridor(x, z, Math.max(rx, rz))) return;
    if (x + rx > 740) return;
    const dome = MeshBuilder.CreateSphere("city-outer-hill", { diameter: 2, segments: 12, slice: 0.54 }, scene);
    dome.parent = node;
    dome.position.set(x, -h * 0.08, z);
    dome.scaling.set(rx, h, rz);
    dome.material = mats.get(tone);
    dome.isPickable = false;
    if (withTrees) {
      const count = 4 + Math.floor(rand() * 5);
      for (let i = 0; i < count; i += 1) {
        const a = rand() * Math.PI * 2;
        const dist = 0.18 + rand() * 0.48;
        const tx = x + Math.cos(a) * rx * dist;
        const tz = z + Math.sin(a) * rz * dist;
        const ty = Math.sqrt(Math.max(0, 1 - dist * dist)) * h - h * 0.08 - 0.6;
        plant(rand() < 0.6 ? "pine" : "oak", tx, tz, 1.05 + rand() * 0.55, look, ty);
      }
    }
  };

  // Inner ring of medium rolling hills just outside the hedge (EDGE = 259).
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const dist = 335 + rand() * 65;
    const rx = 48 + rand() * 44;
    const rz = 46 + rand() * 42;
    const h = 15 + rand() * 19;
    addHill(Math.cos(angle) * dist, Math.sin(angle) * dist, rx, h, rz, tones[i % tones.length], true);
  }

  // Outer ridge of taller scenic hills in softer greens for depth.
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + 0.2 + (rand() - 0.5) * 0.14;
    const dist = 485 + rand() * 85;
    const rx = 95 + rand() * 75;
    const rz = 85 + rand() * 70;
    const h = 38 + rand() * 42;
    addHill(Math.cos(angle) * dist, Math.sin(angle) * dist, rx, h, rz, i % 2 ? "#528f66" : "#4b8563", false);
  }

  mergeByMaterial(node, holder);
  node.dispose();
}
