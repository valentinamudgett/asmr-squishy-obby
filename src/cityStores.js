import { Axis, Color3, DynamicTexture, MeshBuilder, PointLight, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { spendCoins } from "./coins.js";
import { recordKit } from "./cityMap.js";
import { createPeople } from "./cityPeople.js";
import { createSign, mergeByMaterial, shopAwning, shopEntry, shopPane } from "./cityProps.js";
import { CAT_LOOKS, DOG_LOOKS, drawPetPreview, lookFromShopId, petLook, shopPetId } from "./cityPets.js";
import { makeButton, makeSheet } from "./cityShared.js";
import { t } from "./i18n.js";
import { FOOT_OFFSET } from "./player.js";

const SAVE_KEY = "asmr-squishy-obby:city-stores";
/** Same block size as city.js. The airport keeps 112.5, -112.5. */
const BLOCK_HALF = 30.5;
const REACH = 1.75;
/** Glass doors sit left of the GROCERY letters on the strip-mall front. */
const GROCERY_DOOR_X = -4.2;

const FOODS = [
  { id: "milk", nameKey: "store.itemMilk", price: 8, color: "#f4fbff" },
  { id: "bread", nameKey: "store.itemBread", price: 6, color: "#e6c07b" },
  { id: "apple", nameKey: "store.itemApple", price: 5, color: "#e23b4a" },
  { id: "juice", nameKey: "store.itemJuice", price: 9, color: "#ff9e2c" },
];
const LOOKS = [
  { id: "lips", nameKey: "store.lookLips", price: 40, face: "glam", color: "#c45b6a" },
  { id: "cheeks", nameKey: "store.lookCheeks", price: 30, face: "glam", color: "#ff8fa3" },
  { id: "eyes", nameKey: "store.lookEyes", price: 30, face: "glam", color: "#7eb6ff" },
];
const TOYS = [
  { id: "bear", nameKey: "store.toyBear", price: 25, held: "blob", color: "#c47a4a" },
  { id: "car", nameKey: "store.toyCar", price: 25, held: "jelly", color: "#e23b4a" },
  { id: "blocks", nameKey: "store.toyBlocks", price: 20, held: "cheese", color: "#ffd23f" },
];
/** Plush pups sold at the pet shop. Buying one saves it and it follows you. */
const PETS = [
  { ...DOG_LOOKS[0], price: 80 },
  { ...DOG_LOOKS[1], price: 65 },
  { ...DOG_LOOKS[3], price: 95 },
  { ...DOG_LOOKS[2], price: 40 },
];
/** Fluffy kittens sold beside the pups. Prices stay in the same range as the dogs. */
const CATS = [
  { ...CAT_LOOKS[0], id: "catGrey", price: 50 },
  { ...CAT_LOOKS[1], id: "catTabby", price: 55 },
  { ...CAT_LOOKS[2], id: "catWhite", price: 50 },
];
const SHOP_PETS = [...PETS, ...CATS];
/** Pets the shop used to sell. Saved ones still follow; they are not on the counter anymore. */
const LEGACY_PETS = [
  { id: "dog", simple: true, body: "#d4a05c", belly: "#f6e4c8", ear: "#c48948", accent: "#e8c49a", look: "poodle", earStyle: "curl", tail: "puff" },
  { id: "cat", simple: true, cat: true, body: "#b7c2cc", belly: "#f3f6f8", ear: "#9aa6b2", accent: "#e8eef2" },
  { id: "capybara", simple: true, body: "#c4a574", belly: "#b8865c" },
];
const SUPPLIES = [
  { id: "petFood", nameKey: "store.petFood", price: 10, color: "#d98a3a" },
  { id: "petToy", nameKey: "store.petToy", price: 12, color: "#5b8def" },
  { id: "petBed", nameKey: "store.petBed", price: 28, color: "#f2d2e4" },
];

function petById(id) {
  return SHOP_PETS.find((pet) => pet.id === id) ?? LEGACY_PETS.find((pet) => pet.id === id) ?? null;
}

function isCatSpec(spec) {
  return Boolean(spec?.cat) || spec?.id === "cat" || String(spec?.id ?? "").startsWith("cat");
}

const PUP_EYE = "#1a1412";
const PUP_NOSE = "#1c1614";
const PUP_SHINE = "#ffffff";

/** Soft fluff puffs around a core, same coat color so the body stays unmarked. */
function fluffCoat(kit, x, y, z, s, hex, extra = 0) {
  kit.ball(0.22 * s, x - 0.16 * s, y + 0.02 * s, z + 0.02 * s, hex, { sy: 0.88, sz: 1.05, seg: 7 });
  kit.ball(0.22 * s, x + 0.16 * s, y + 0.02 * s, z + 0.02 * s, hex, { sy: 0.88, sz: 1.05, seg: 7 });
  kit.ball(0.24 * s, x, y + 0.04 * s, z - 0.16 * s, hex, { seg: 7 });
  kit.ball(0.16 * s, x, y + 0.1 * s, z + 0.08 * s, hex, { sy: 0.7, seg: 7 });
  if (extra) {
    kit.ball(0.14 * s, x - 0.12 * s, y + 0.1 * s, z - 0.08 * s, hex, { seg: 6 });
    kit.ball(0.14 * s, x + 0.12 * s, y + 0.1 * s, z - 0.08 * s, hex, { seg: 6 });
    kit.ball(0.13 * s, x, y - 0.02 * s, z + 0.16 * s, hex, { sy: 0.75, seg: 6 });
  }
}

/** A fluffy plush pup facing +z. `y` is the floor under its paws. */
function plushPup(kit, spec, x, y, z, scale = 1) {
  const s = scale;
  const curly = spec.look === "poodle" || spec.look === "fluff";
  const bodyY = y + (spec.short ? 0.18 : 0.24) * s;
  kit.ball(0.42 * s, x, bodyY, z, spec.body, { sx: spec.short ? 1.16 : 1.02, sy: spec.short ? 0.78 : 0.88, sz: spec.short ? 1.22 : 1.36 });
  kit.ball(0.28 * s, x, bodyY - 0.03 * s, z + 0.1 * s, spec.belly, { sx: 0.86, sy: 0.68, sz: 0.92 });
  fluffCoat(kit, x, bodyY, z, s, spec.body, curly ? 1 : 0);
  if (spec.look === "corgi") kit.ball(0.2 * s, x, bodyY - 0.02 * s, z + 0.16 * s, spec.belly, { sx: 0.7, sy: 0.62, sz: 0.7 });
  const paw = spec.look === "corgi" ? spec.belly : spec.body;
  for (const [lx, lz] of [[-0.11, 0.13], [0.11, 0.13], [-0.1, -0.14], [0.1, -0.14]]) {
    kit.ball((spec.short ? 0.1 : 0.12) * s, x + lx * s, y + 0.055 * s, z + lz * s, paw, { sy: 1.12, seg: 7 });
  }
  const hy = bodyY + (spec.short ? 0.16 : 0.2) * s;
  const hz = z + 0.28 * s;
  kit.ball((spec.short ? 0.34 : 0.32) * s, x, hy, hz, spec.body);
  for (const side of [-1, 1]) kit.ball(0.16 * s, x + side * 0.12 * s, hy - 0.02 * s, hz + 0.02 * s, spec.body, { seg: 7 });
  if (curly) {
    kit.ball(0.18 * s, x, hy + 0.12 * s, hz - 0.02 * s, spec.body, { seg: 7 });
    kit.ball(0.12 * s, x - 0.09 * s, hy + 0.1 * s, hz + 0.03 * s, spec.body, { seg: 6 });
    kit.ball(0.12 * s, x + 0.09 * s, hy + 0.1 * s, hz + 0.03 * s, spec.body, { seg: 6 });
  }
  kit.ball(0.16 * s, x, hy - 0.04 * s, hz + 0.13 * s, spec.belly, { sx: 0.95, sy: 0.74, sz: 1.16 });
  kit.ball(0.05 * s, x, hy - 0.03 * s, hz + 0.2 * s, PUP_NOSE, { seg: 7 });
  for (const side of [-1, 1]) {
    kit.ball(0.052 * s, x + side * 0.07 * s, hy + 0.03 * s, hz + 0.12 * s, PUP_EYE, { seg: 7 });
    kit.ball(0.016 * s, x + side * 0.078 * s, hy + 0.04 * s, hz + 0.138 * s, PUP_SHINE, { seg: 6 });
    if (spec.earStyle === "flop") kit.ball(0.12 * s, x + side * 0.16 * s, hy - 0.04 * s, hz - 0.02 * s, spec.ear, { sx: 0.55, sy: 1.32, sz: 0.46, seg: 7 });
    else if (spec.earStyle === "curl") {
      kit.ball(0.14 * s, x + side * 0.17 * s, hy - 0.02 * s, hz - 0.02 * s, spec.ear, { sx: 0.72, sy: 1.18, sz: 0.55, seg: 7 });
      kit.ball(0.1 * s, x + side * 0.18 * s, hy - 0.1 * s, hz + 0.01 * s, spec.body, { sy: 0.92, seg: 6 });
    } else if (spec.earStyle === "soft") kit.ball(0.1 * s, x + side * 0.1 * s, hy + 0.14 * s, hz - 0.02 * s, spec.ear, { sx: 0.72, sy: 1.05, sz: 0.46, seg: 7 });
    else kit.ball(0.09 * s, x + side * 0.1 * s, hy + 0.14 * s, hz - 0.02 * s, spec.ear, { sx: 0.7, sy: 1.28, sz: 0.42, rz: side * -0.28, seg: 7 });
  }
  if (spec.tail === "puff") {
    kit.ball(0.12 * s, x, bodyY + 0.08 * s, z - 0.28 * s, spec.body, { seg: 7 });
    kit.ball(0.08 * s, x + 0.04 * s, bodyY + 0.14 * s, z - 0.22 * s, spec.accent, { seg: 6 });
  } else if (spec.tail === "curl") {
    kit.ball(0.11 * s, x + 0.08 * s, bodyY + 0.1 * s, z - 0.26 * s, spec.body);
    kit.ball(0.07 * s, x, bodyY + 0.18 * s, z - 0.2 * s, spec.accent);
  } else if (spec.tail === "bush") kit.ball(0.18 * s, x, bodyY + 0.06 * s, z - 0.32 * s, spec.accent, { sz: 1.3, sy: 0.72, seg: 7 });
  else if (spec.tail === "nub") kit.ball(0.07 * s, x, bodyY + 0.05 * s, z - 0.26 * s, spec.accent, { seg: 7 });
  else kit.ball(0.08 * s, x, bodyY + 0.05 * s, z - 0.26 * s, spec.accent, { sz: 1.15, seg: 7 });
}

/** A round-faced fluffy kitten. Even coat, small ears, dark eyes and nose, no extra marks. */
function plushKitten(kit, spec, x, y, z, scale = 1) {
  const s = scale;
  const bodyY = y + 0.2 * s;
  kit.ball(0.36 * s, x, bodyY, z, spec.body, { sx: 0.95, sy: 0.86, sz: 1.28 });
  kit.ball(0.24 * s, x, bodyY - 0.03 * s, z + 0.06 * s, spec.belly, { sx: 0.78, sy: 0.62, sz: 0.95 });
  fluffCoat(kit, x, bodyY, z, s * 0.92, spec.body, 1);
  for (const [lx, lz] of [[-0.1, 0.12], [0.1, 0.12], [-0.09, -0.12], [0.09, -0.12]]) {
    kit.ball(0.1 * s, x + lx * s, y + 0.05 * s, z + lz * s, spec.body, { sy: 1.08, seg: 7 });
  }
  const hy = bodyY + 0.18 * s;
  const hz = z + 0.24 * s;
  kit.ball(0.3 * s, x, hy, hz, spec.body);
  for (const side of [-1, 1]) kit.ball(0.14 * s, x + side * 0.11 * s, hy - 0.02 * s, hz + 0.02 * s, spec.body, { seg: 7 });
  kit.ball(0.16 * s, x, hy + 0.1 * s, hz - 0.02 * s, spec.body, { seg: 7 });
  kit.ball(0.13 * s, x, hy - 0.04 * s, hz + 0.12 * s, spec.belly, { sx: 0.95, sy: 0.7, sz: 1.1 });
  kit.ball(0.04 * s, x, hy - 0.03 * s, hz + 0.18 * s, PUP_NOSE, { seg: 7 });
  for (const side of [-1, 1]) {
    kit.ball(0.05 * s, x + side * 0.065 * s, hy + 0.03 * s, hz + 0.11 * s, PUP_EYE, { seg: 7 });
    kit.ball(0.015 * s, x + side * 0.072 * s, hy + 0.038 * s, hz + 0.126 * s, PUP_SHINE, { seg: 6 });
    kit.cyl(0, 0.09 * s, 0.1 * s, x + side * 0.08 * s, hy + 0.14 * s, hz - 0.02 * s, spec.ear, { tess: 5, rz: side * -0.22 });
  }
  if (spec.tabby) {
    kit.ball(0.05 * s, x - 0.12 * s, bodyY + 0.08 * s, z + 0.02 * s, spec.ear, { sx: 0.4, sy: 0.28, sz: 1.05, seg: 6 });
    kit.ball(0.05 * s, x + 0.12 * s, bodyY + 0.08 * s, z + 0.02 * s, spec.ear, { sx: 0.4, sy: 0.28, sz: 1.05, seg: 6 });
    kit.ball(0.04 * s, x, hy + 0.08 * s, hz - 0.04 * s, spec.ear, { sx: 0.7, sy: 0.22, sz: 0.4, seg: 6 });
  }
  kit.ball(0.07 * s, x, bodyY + 0.08 * s, z - 0.28 * s, spec.body, { sz: 1.8, sy: 0.7, seg: 7 });
}

/** A little capybara follower: barrel body, blunt snout, small round ears. */
function plushCapy(kit, spec, x, y, z, scale = 1) {
  const s = scale;
  kit.ball(0.5 * s, x, y + 0.22 * s, z, spec.body, { sx: 1.15, sy: 0.72, sz: 1.45 });
  kit.ball(0.28 * s, x, y + 0.18 * s, z + 0.08 * s, spec.belly, { sx: 0.9, sy: 0.55, sz: 1.1 });
  kit.ball(0.28 * s, x, y + 0.36 * s, z + 0.28 * s, spec.body, { sx: 0.95, sy: 0.82, sz: 1.18 });
  kit.ball(0.16 * s, x, y + 0.32 * s, z + 0.42 * s, "#5a3b2a", { sx: 1.05, sy: 0.7, sz: 0.55 });
  for (const side of [-1, 1]) {
    kit.ball(0.045 * s, x + side * 0.08 * s, y + 0.4 * s, z + 0.38 * s, PUP_EYE, { seg: 7 });
    kit.ball(0.055 * s, x + side * 0.1 * s, y + 0.48 * s, z + 0.18 * s, "#6e4630", { seg: 7 });
    kit.ball(0.08 * s, x + side * 0.14 * s, y + 0.08 * s, z + 0.16 * s, spec.body, { sy: 0.7, seg: 6 });
    kit.ball(0.08 * s, x + side * 0.14 * s, y + 0.08 * s, z - 0.16 * s, spec.body, { sy: 0.7, seg: 6 });
  }
}

function metalShelf(kit, x, z, w, d, levels) {
  const h = 0.32 + levels * 0.48;
  const frame = "#1a1c1f";
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) kit.box(0.06, h, 0.06, x + sx * (w / 2 - 0.04), h / 2, z + sz * (d / 2 - 0.04), frame);
  }
  for (let i = 0; i < levels; i += 1) kit.box(w, 0.04, d, x, 0.28 + i * 0.48, z, "#2c3138");
}

function glassCase(kit, x, y, z, w, h, d, wood, frame, glass) {
  kit.box(w, 0.06, d, x, y, z, wood);
  kit.box(0.05, h, 0.05, x - w / 2, y + h / 2, z - d / 2, frame);
  kit.box(0.05, h, 0.05, x + w / 2, y + h / 2, z - d / 2, frame);
  kit.box(0.05, h, 0.05, x - w / 2, y + h / 2, z + d / 2, frame);
  kit.box(0.05, h, 0.05, x + w / 2, y + h / 2, z + d / 2, frame);
  kit.box(w, 0.045, 0.045, x, y + h, z - d / 2, frame);
  kit.box(w, 0.045, 0.045, x, y + h, z + d / 2, frame);
  kit.box(0.045, 0.045, d, x - w / 2, y + h, z, frame);
  kit.box(0.045, 0.045, d, x + w / 2, y + h, z, frame);
  kit.box(w - 0.08, h - 0.08, 0.02, x, y + h / 2, z + d / 2 - 0.02, glass, { alpha: 0.38, glow: 0.06 });
  kit.box(w - 0.08, h - 0.08, 0.02, x, y + h / 2, z - d / 2 + 0.02, glass, { alpha: 0.38, glow: 0.06 });
}

function woodCounter(kit, x, z, w, d, h, wood, woodDark, black) {
  kit.box(w - 0.08, h - 0.1, d - 0.08, x, (h - 0.1) / 2, z, black);
  kit.box(w, 0.08, d, x, h - 0.04, z, wood);
  kit.box(0.045, h * 0.55, d - 0.16, x - w / 2 + 0.02, h * 0.38, z, woodDark);
}

function hangingPlant(kit, x, z) {
  kit.cyl(0.025, 0.025, 0.7, x, 4.55, z, "#2a2a2a", { tess: 6 });
  kit.ball(0.38, x, 4.05, z, "#3d8f4a");
  kit.ball(0.28, x + 0.12, 3.92, z + 0.06, "#2f6e38");
  kit.ball(0.24, x - 0.1, 3.9, z - 0.05, "#57a862");
}

/**
 * Walk-in shops on the blocks city.js leaves empty, plus the inside of the pizza shop.
 * Grocery is the peach strip mall east of town, just south of the pizza shop. Makeup and toys are on the north street.
 * Pets are on the west side. The airport block is not used.
 */
export function createCityStores(host, { household = null, shapes = null, player = null, onCoins = null } = {}) {
  const { scene } = host;
  const low = host.quality() === "low";
  const save = loadSave();
  const basket = [];
  /** Food ids in the bags the player is carrying, before they reach the trunk. */
  const carried = [];
  let makeupNear = false;
  let slice = false;
  let tried = null;
  let pending = null;
  let action = null;
  let homeKey = "";
  let homeNode = null;
  const lookDir = new Vector3();
  const last = { x: 0, z: 0, ready: false };

  const clerks = createPeople(scene, host.origin, { max: 6 });
  for (const mesh of clerks.sources) host.graphics?.shadow?.addShadowCaster(mesh, false);

  const grocery = placeLot({ id: "grocery", cx: 112.5, cz: -37.5, w: 28, d: 12, h: 4.9, setback: 15 });
  const makeup = placeLot({ id: "makeup", cx: -37.5, cz: 112.5, w: 16, d: 12, h: 5.2, setback: 10 });
  const toys = placeLot({ id: "toys", cx: 37.5, cz: 112.5, w: 16, d: 12, h: 5.2, setback: 10 });
  const pets = placeLot({ id: "pets", cx: -112.5, cz: -37.5, w: 16, d: 12, h: 5.2, setback: 10 });
  const pizza = placeLot({ id: "pizza", cx: 112.5, cz: 37.5, w: 16, d: 12, h: 6, setback: 8 });

  const built = [
    buildShop(grocery, { wall: "#f4fbf6", trim: "#1f8a4c", floor: "#f7f3ea", glass: "#d9ffe8", signKey: "store.grocerySign" }, (kit) => groceryInside(kit, grocery)),
    buildShop(makeup, { wall: "#fff0f6", trim: "#d23b78", floor: "#fff7fb", glass: "#ffd0e4", signKey: "store.makeupSign" }, (kit) => makeupInside(kit)),
    buildShop(toys, { wall: "#fff8e8", trim: "#e07a14", floor: "#fffaf0", glass: "#ffe7a8", signKey: "store.toySign" }, (kit) => toyInside(kit)),
    buildShop(pets, { wall: "#f4f1ec", trim: "#1a1c1f", floor: "#d5d5d2", glass: "#d7e6f0", signKey: "store.petSign" }, (kit) => petInside(kit)),
  ];
  const pizzaIn = buildPizza();
  const cart = built[0].cart;
  const followers = save.followers.map((id, index) => spawnFollower(id, index));
  petLights(pets);
  let previewNode = null;
  let previewId = null;
  const petUi = bindPetPicker();

  const places = [grocery, makeup, toys, pets].map((lot) => {
    const center = toCity(lot, 0, lot.d / 2);
    const door = toCity(lot, lot.id === "grocery" ? GROCERY_DOOR_X : 0, -1.8);
    return {
      id: lot.id,
      nameKey: lot.id === "toys" ? "cityMap.toys" : `cityMap.${lot.id}`,
      icon: lot.id === "grocery" ? "🛒" : lot.id === "makeup" ? "💄" : lot.id === "toys" ? "🧸" : "🐾",
      color: lot.id === "grocery" ? "#f4c2a6" : lot.id === "makeup" ? "#ffd0e4" : lot.id === "toys" ? "#ffe7a8" : "#d5e6ff",
      x: center.x,
      z: center.z,
      door: { x: door.x, z: door.z, heading: faceYaw(lot, true), area: { x: center.x, z: center.z, w: lot.w, d: lot.d } },
    };
  });

  function buildShop(lot, colors, fill) {
    const node = new TransformNode(`store-${lot.id}`, scene);
    node.parent = host.root;
    node.position.set(host.at.x + lot.cx, host.at.y, host.at.z + lot.zf);
    node.rotation.y = lot.fz < 0 ? 0 : Math.PI;
    const holder = new TransformNode(`store-${lot.id}-mesh`, scene);
    holder.parent = host.root;
    const raw = host.makeKit(node);
    const kit = shapes ? recordKit(raw, shapes, host.at) : raw;
    const strip = lot.id === "grocery";
    if (strip) groceryOutside(kit, lot);
    else {
      shell(kit, lot, colors);
      parking(kit, colors.trim);
    }
    const merged = mergeByMaterial(node, holder);
    if (strip) {
      for (const mesh of merged) {
        if ((mesh.material?.alpha ?? 1) > 0.9) host.graphics?.shadow?.addShadowCaster(mesh, false);
      }
      groceryLight(lot);
    }

    const inn = new TransformNode(`store-${lot.id}-in`, scene);
    inn.parent = host.root;
    inn.position.copyFrom(node.position);
    inn.rotation.y = node.rotation.y;
    const innHold = new TransformNode(`store-${lot.id}-in-mesh`, scene);
    innHold.parent = host.root;
    const inside = host.makeKit(inn);
    const extra = fill(inside) ?? {};
    if (strip) grocerySigns(lot);
    else {
      const sign = createSign(scene, host.root, t(colors.signKey), 6.4, 1.3, colors.trim, "#ffffff", low ? 0.15 : 0.65);
      const at = toCity(lot, 0, -0.2);
      sign.place(host.at.x + at.x, host.at.y + lot.h + 0.85, host.at.z + at.z, faceYaw(lot, false));
    }
    mergeByMaterial(inn, innHold);
    node.dispose();
    let cartNode = null;
    if (lot.id === "grocery") cartNode = makeCart(inn);
    inn.setEnabled(false);
    innHold.setEnabled(false);
    const spot = toCity(lot, extra.clerk?.x ?? 0, extra.clerk?.z ?? 3);
    const clerk = clerks.add(4000 + Math.round(lot.cx + lot.cz), {
      mode: "idle",
      x: spot.x,
      z: spot.z,
      yaw: faceYaw(lot, false),
      visible: false,
    });
    return { lot, inn, innHold, clerk, spots: extra.spots ?? [], cart: cartNode };
  }

  function shell(kit, lot, colors) {
    const { w, d, h } = lot;
    const door = 1.7;
    const thick = 0.36;
    const wing = (w - door) / 2;
    const mats = kit.mats;
    const facade = lot.id === "toys" ? "wood" : lot.id === "makeup" ? "brick" : "plaster";
    const mat = facade === "wood"
      ? mats.wood(`store-${lot.id}`, colors.wall)
      : facade === "brick"
        ? mats.brick(`store-${lot.id}`, "#e39bb4", "#f8e6ee")
        : mats.stone(`store-${lot.id}`, colors.wall, { grain: 0.05, blotch: 0.04, speck: 0.04, streaks: 0.02, seed: lot.id.length * 29 });
    const wall = (bw, bh, bd, x, y, z) => kit.texBox(bw, bh, bd, x, y, z, mat, facade === "wood" ? 1.6 : 2.2, { hex: colors.wall });
    kit.box(w - 0.7, 0.05, d - 0.4, 0, 0.07, d / 2, colors.floor);
    wall(thick, h, d, -w / 2, h / 2, d / 2);
    wall(thick, h, d, w / 2, h / 2, d / 2);
    wall(w, h, thick, 0, h / 2, d - thick / 2);
    wall(wing, h, thick, -(door / 2 + wing / 2), h / 2, thick / 2);
    wall(wing, h, thick, door / 2 + wing / 2, h / 2, thick / 2);
    wall(door + 0.08, h - 2.5, thick, 0, 2.5 + (h - 2.5) / 2, thick / 2);
    kit.box(wing - 0.08, 0.4, 0.16, -(door / 2 + wing / 2), 0.24, -0.02, colors.trim);
    kit.box(wing - 0.08, 0.4, 0.16, door / 2 + wing / 2, 0.24, -0.02, colors.trim);
    kit.box(w + 0.5, 0.28, d + 0.4, 0, h + 0.12, d / 2, colors.trim);
    kit.box(w + 0.62, 0.12, d + 0.52, 0, h + 0.3, d / 2, "#ddd6cc");
    shopEntry(kit, 0, -0.04, { frame: lot.id === "pets" ? "#1a1c1f" : "#5a3b2a", w: door, h: 2.45, leaf: colors.trim, glass: colors.glass, step: "#d5cdc0" });
    shopAwning(kit, 0, 0, Math.min(w - 1.2, 6.4), colors.trim, { y: 2.72, depth: 1.2, stripes: 5 });
    for (const x of [-w * 0.28, w * 0.28]) {
      shopPane(kit, x, 1.68, -0.08, 2.35, 1.85, { frame: lot.id === "pets" ? "#1a1c1f" : "#3a3330", glass: colors.glass, inside: false, glow: low ? 0 : 0.12, sill: "#e4ddd2" });
    }
    const put = (bw, bh, bd, lx, ly, lz) => {
      const p = toCity(lot, lx, lz);
      host.solid(bw, bh, bd, p.x, ly, p.z);
    };
    put(thick, h, d, -w / 2, h / 2, d / 2);
    put(thick, h, d, w / 2, h / 2, d / 2);
    put(w, h, thick, 0, h / 2, d - thick / 2);
    put(wing, h, thick, -(door / 2 + wing / 2), h / 2, 0);
    put(wing, h, thick, door / 2 + wing / 2, h / 2, 0);
    put(door, h - 2.5, thick, 0, 2.5 + (h - 2.5) / 2, 0);
  }

  function parking(kit, trim) {
    kit.box(12.2, 0.025, 4.2, 0, 0.09, -3.5, "#585e69");
    for (let i = 0; i < 4; i += 1) {
      const x = -4.6 + i * 3.05;
      kit.box(0.1, 0.012, 3.5, x - 1.45, 0.11, -3.5, "#f7f4ee");
      kit.box(0.1, 0.012, 3.5, x + 1.45, 0.11, -3.5, "#f7f4ee");
      if (!low) kit.box(0.7, 0.012, 0.35, x, 0.115, -4.7, trim);
    }
  }

  /**
   * Peach one-story strip mall: flat roof, dark window band, glass doors,
   * palms, a cart corral, lamps, and a planted rock. Local z is into the shop.
   */
  function groceryOutside(kit, lot) {
    const { w, d, h } = lot;
    const wall = "#f4c2a6";
    const salmon = "#e9b09a";
    const trim = "#c47d68";
    const roof = "#e7b39c";
    const base = "#d9a48e";
    const frame = "#2b3138";
    const glass = "#d4ebf6";
    const thick = 0.34;
    const doorX = GROCERY_DOOR_X;
    const doorGap = 2.3;
    const doorL = doorX - doorGap / 2;
    const doorR = doorX + doorGap / 2;
    const leftW = doorL + w / 2;
    const rightW = w / 2 - doorR;
    const leftX = -w / 2 + leftW / 2;
    const rightX = w / 2 - rightW / 2;
    const fascia = h - 2.95;

    const plaster = kit.mats.stone("grocery-plaster", wall, { grain: 0.05, blotch: 0.05, speck: 0.04, streaks: 0.03, seed: 63 });
    const plasterSide = kit.mats.stone("grocery-salmon", salmon, { grain: 0.05, blotch: 0.05, speck: 0.04, streaks: 0.03, seed: 64 });
    kit.box(w - 0.8, 0.05, d - 0.45, 0, 0.08, d / 2, "#f7f1e6");
    kit.texBox(thick, h, d, -w / 2, h / 2, d / 2, plaster, 2.3, { hex: wall });
    kit.texBox(thick, h, d, w / 2, h / 2, d / 2, plasterSide, 2.3, { hex: salmon });
    kit.texBox(w, h, thick, 0, h / 2, d - thick / 2, plaster, 2.3, { hex: wall });
    kit.texBox(w, fascia, thick, 0, 2.95 + fascia / 2, thick / 2, plaster, 2.3, { hex: wall });
    kit.box(leftW, 0.42, thick, leftX, 0.21, thick / 2, base);
    kit.box(rightW, 0.42, thick, rightX, 0.21, thick / 2, base);
    kit.box(doorGap, 0.42, thick, doorX, 2.74, thick / 2, wall, { glow: 0.06 });
    kit.box(w + 0.55, 0.16, d + 0.5, 0, h + 0.1, d / 2, roof);
    kit.box(w + 0.7, 0.12, d + 0.62, 0, h + 0.22, d / 2, "#dcc0b0");
    kit.box(w + 0.25, 0.34, 0.48, 0, h - 0.02, -0.05, trim);
    kit.box(0.26, h, 0.4, -w / 2, h / 2, -0.02, trim);
    kit.box(0.26, h, 0.4, w / 2, h / 2, -0.02, trim);
    kit.box(leftW - 0.2, 2.35, 0.06, leftX, 1.58, 0.48, "#f6ecdf");
    kit.box(rightW - 0.2, 2.35, 0.06, rightX, 1.58, 0.48, "#fff3e4", { glow: 0.1 });

    windowRun(kit, -w / 2 + 0.42, doorL - 0.08, frame, glass);
    windowRun(kit, doorR + 0.08, w / 2 - 0.42, frame, glass);
    groceryDoor(kit, doorX, frame, glass);

    kit.box(w + 6, 0.03, 3.2, 0, 0.055, -1.75, "#e6e0d4");
    kit.box(24, 0.025, 8.6, -1, 0.062, -9.1, "#8e979f");
    for (let i = 0; i < 8; i += 1) {
      const x = -11.4 + i * 2.65;
      kit.box(0.1, 0.012, 4.5, x, 0.082, -9.5, "#f7f4ee");
    }
    kit.box(18.6, 0.012, 0.1, -2.1, 0.084, -11.75, "#f7f4ee");
    kit.box(18.6, 0.012, 0.1, -2.1, 0.084, -7.25, "#f7f4ee");

    cartCorral(kit, -1.4, -5.35);
    for (const [x, z] of [[-11.4, -3.05], [1.6, -3.25], [11.8, -2.85], [-8.2, -12.3], [9.4, -12.15]]) streetLamp(kit, x, z);
    for (const [x, z, size] of [
      [-12.6, -1.7, 1.3],
      [-8.2, -2.65, 0.76],
      [-0.4, -1.5, 1.08],
      [5.4, -2.4, 1.4],
      [10.4, -1.6, 0.72],
      [13.5, -2.85, 1.16],
      [-13.2, -6.6, 0.98],
      [12.6, -6.2, 1.34],
      [-11.2, -12.4, 1.2],
      [4.2, -12.7, 0.68],
      [13.4, -11.7, 1.42],
      [-13.5, -12.5, 1.02],
    ]) {
      kit.palm(x, z, size);
      const at = toCity(lot, x, z);
      host.carOnly(at.x, at.z, 0.38);
    }
    plantBed(kit, -9.4, -13.15);
    rockBed(kit, 2.4, -13.25);

    const put = (bw, bh, bd, lx, ly, lz) => {
      const p = toCity(lot, lx, lz);
      host.solid(bw, bh, bd, p.x, ly, p.z);
    };
    put(thick, h, d, -w / 2, h / 2, d / 2);
    put(thick, h, d, w / 2, h / 2, d / 2);
    put(w, h, thick, 0, h / 2, d - thick / 2);
    put(leftW, h, thick, leftX, h / 2, 0);
    put(rightW, h, thick, rightX, h / 2, 0);
    put(doorGap, fascia + 0.4, thick, doorX, 2.55 + (fascia + 0.4) / 2, 0);
  }

  function windowRun(kit, x0, x1, frame, glass) {
    const span = x1 - x0;
    const count = Math.max(1, Math.round(span / 2.05));
    const cell = span / count;
    const hh = 2.42;
    const y = 1.62;
    for (let i = 0; i < count; i += 1) {
      const x = x0 + cell * (i + 0.5);
      const ww = cell - 0.2;
      kit.box(0.16, hh + 0.08, 0.16, x0 + cell * i, y, -0.02, frame);
      kit.box(ww + 0.1, 0.1, 0.1, x, y + hh / 2, -0.03, frame);
      kit.box(ww + 0.1, 0.1, 0.1, x, y - hh / 2, -0.03, frame);
      kit.box(0.08, hh - 0.08, 0.08, x, y, -0.06, frame);
      kit.box(ww - 0.16, 0.07, 0.07, x, y + 0.05, -0.06, frame);
      kit.box(ww - 0.14, hh - 0.16, 0.04, x, y, -0.05, "#7f9aaf");
      kit.box(ww - 0.22, hh - 0.28, 0.03, x, y, -0.08, glass, { alpha: 0.46, glow: 0.24 });
      if (i % 2 === 0) kit.box(0.28, 0.34, 0.16, x - 0.15, 1.15, 0.32, i % 4 === 0 ? "#f4fbff" : "#e23b4a");
    }
    kit.box(0.16, hh + 0.08, 0.16, x1, y, -0.02, frame);
  }

  function groceryDoor(kit, x, frame, glass) {
    const h = 2.52;
    const y = h / 2;
    kit.box(0.14, h, 0.14, x - 1.15, y, -0.03, frame);
    kit.box(0.14, h, 0.14, x + 1.15, y, -0.03, frame);
    kit.box(2.44, 0.12, 0.14, x, h - 0.02, -0.03, frame);
    kit.box(0.62, h - 0.22, 0.04, x - 0.78, y, -0.06, glass, { alpha: 0.42, glow: 0.22 });
    kit.box(0.62, h - 0.22, 0.04, x + 0.78, y, -0.06, glass, { alpha: 0.42, glow: 0.22 });
    kit.box(0.08, h - 0.16, 0.1, x - 0.46, y, -0.05, frame);
    kit.box(0.08, h - 0.16, 0.1, x + 0.46, y, -0.05, frame);
    kit.box(0.7, 0.05, 0.06, x - 0.78, 1.05, -0.09, "#dfe6ec");
    kit.box(0.7, 0.05, 0.06, x + 0.78, 1.05, -0.09, "#dfe6ec");
    kit.box(2.7, 0.08, 0.48, x, 0.05, -0.28, "#d5cdc0");
  }

  function cartCorral(kit, x, z) {
    const rail = "#f7f8f6";
    const post = "#d5dde3";
    kit.box(3.5, 0.07, 0.07, x, 0.86, z - 1.15, rail);
    kit.box(0.07, 0.07, 2.3, x - 1.75, 0.86, z, rail);
    kit.box(0.07, 0.07, 2.3, x + 1.75, 0.86, z, rail);
    kit.box(3.5, 0.07, 0.07, x, 0.46, z - 1.15, rail);
    kit.box(0.07, 0.07, 2.3, x - 1.75, 0.46, z, rail);
    kit.box(0.07, 0.07, 2.3, x + 1.75, 0.46, z, rail);
    for (const [px, pz] of [[-1.75, -1.15], [1.75, -1.15], [-1.75, 1.15], [1.75, 1.15]]) {
      kit.cyl(0.08, 0.08, 1.05, x + px, 0.52, z + pz, post, { tess: 8 });
    }
    propCart(kit, x - 0.38, z + 0.1, 0.12);
    propCart(kit, x + 0.32, z - 0.2, -0.08);
    propCart(kit, x + 0.05, z + 0.55, 0.35);
  }

  function propCart(kit, x, z, yaw) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const put = (w, h, d, lx, ly, lz, hex, o = {}) => {
      kit.box(w, h, d, x + lx * c + lz * s, ly, z - lx * s + lz * c, hex, { ...o, ry: yaw });
    };
    put(0.62, 0.05, 0.88, 0, 0.42, 0, "#e8eef2");
    put(0.05, 0.48, 0.84, -0.3, 0.64, 0, "#f4f7fa");
    put(0.05, 0.48, 0.84, 0.3, 0.64, 0, "#f4f7fa");
    put(0.62, 0.42, 0.05, 0, 0.6, -0.42, "#f4f7fa");
    put(0.62, 0.06, 0.05, 0, 0.8, 0.4, "#c5ced6");
    put(0.06, 0.55, 0.06, 0, 1.05, 0.5, "#c5ced6");
    put(0.48, 0.05, 0.05, 0, 1.3, 0.36, "#8b949e");
    for (const [wx, wz] of [[-0.24, -0.28], [0.24, -0.28], [-0.24, 0.28], [0.24, 0.28]]) {
      kit.cyl(0.14, 0.14, 0.06, x + wx * c + wz * s, 0.12, z - wx * s + wz * c, "#2c3138", { tess: 8, rz: Math.PI / 2, ry: yaw });
    }
  }

  function streetLamp(kit, x, z) {
    kit.cyl(0.24, 0.3, 0.08, x, 0.04, z, "#3e434a", { tess: 8 });
    kit.cyl(0.07, 0.09, 5.5, x, 2.8, z, "#5a6168", { tess: 8 });
    kit.box(0.95, 0.06, 0.1, x + 0.34, 5.52, z, "#454b53");
    kit.box(0.48, 0.12, 0.24, x + 0.72, 5.4, z, "#f4f0e6");
    kit.box(0.36, 0.05, 0.16, x + 0.72, 5.3, z, "#ffe0a0", { glow: 0.9 });
  }

  function spikePlant(kit, x, z, scale) {
    const leaves = low ? 5 : 8;
    for (let i = 0; i < leaves; i += 1) {
      const a = (i / leaves) * Math.PI * 2 + 0.3;
      kit.box(0.1 * scale, 0.07 * scale, 0.86 * scale, x + Math.sin(a) * 0.1 * scale, 0.2 * scale, z + Math.cos(a) * 0.1 * scale, i % 2 ? "#2d7634" : "#3f9a46", { rx: 0.65 + (i % 3) * 0.16, ry: a });
    }
  }

  function plantBed(kit, x, z) {
    kit.cyl(2.5, 2.7, 0.08, x, 0.06, z, "#6b9a4c", { tess: 12 });
    spikePlant(kit, x - 0.3, z + 0.05, 1.15);
    spikePlant(kit, x + 0.55, z - 0.2, 0.72);
  }

  function rockBed(kit, x, z) {
    kit.cyl(3.1, 3.3, 0.08, x, 0.055, z, "#cbb89a", { tess: 12 });
    kit.box(1.5, 0.05, 1.05, x - 0.1, 0.09, z, "#7da86a");
    kit.ball(1.45, x + 0.05, 0.46, z, "#9c948a", { sx: 1.28, sy: 0.7, sz: 1.08 });
    kit.ball(0.72, x + 0.48, 0.5, z - 0.16, "#b3aaa0", { sx: 1.1, sy: 0.58, sz: 0.92 });
    kit.ball(0.42, x - 0.42, 0.28, z + 0.22, "#7c756d", { sy: 0.62 });
    spikePlant(kit, x - 0.95, z + 0.1, 0.7);
    spikePlant(kit, x + 0.85, z + 0.28, 0.52);
  }

  function grocerySigns(lot) {
    const big = facadeText(t("store.grocerySign"), "#2f9a42", 10.6, 0.98);
    const sub = facadeText(t("store.groceryMarket"), "#1c5c30", 7.2, 0.38);
    const put = (sign, y) => {
      const at = toCity(lot, 3.6, -0.1);
      sign.place(host.at.x + at.x, host.at.y + y, host.at.z + at.z, faceYaw(lot, false));
    };
    put(big, 4.02);
    put(sub, 3.24);
  }

  function facadeText(text, ink, width, height) {
    const texture = new DynamicTexture(`grocery-words-${text}`, { width: 1024, height: 256 }, scene, true);
    texture.hasAlpha = true;
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, 1024, 256);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = text.length > 10 ? 112 : 186;
    do {
      ctx.font = `900 ${size}px Arial Black, Arial, sans-serif`;
      size -= 4;
    } while (ctx.measureText(text).width > 980 && size > 28);
    ctx.fillText(text, 512, 136);
    texture.update();
    const material = new StandardMaterial(`grocery-words-mat-${text}`, scene);
    material.diffuseTexture = texture;
    material.emissiveTexture = texture;
    material.emissiveColor = new Color3(0.72, 0.72, 0.72);
    material.specularColor = Color3.Black();
    material.useAlphaFromDiffuseTexture = true;
    material.transparencyMode = 2;
    material.backFaceCulling = false;
    material.disableLighting = true;
    material.fogEnabled = false;
    material.zOffset = -2;
    const meshes = [0, Math.PI].map((flip) => {
      const board = MeshBuilder.CreatePlane("grocery-words", { width, height }, scene);
      board.parent = host.root;
      board.rotation.y = flip;
      board.material = material;
      board.isPickable = false;
      board.metadata = { keep: true };
      return board;
    });
    return {
      place(x, y, z, yaw = 0) {
        for (const [index, mesh] of meshes.entries()) {
          mesh.position.set(x, y, z);
          mesh.rotation.y = yaw + index * Math.PI;
        }
      },
    };
  }

  function groceryLight(lot) {
    const at = toCity(lot, -7, -9);
    const light = new PointLight("grocery-sun", new Vector3(host.at.x + at.x, host.at.y + 11, host.at.z + at.z), scene);
    light.diffuse = new Color3(1, 0.73, 0.48);
    light.specular = new Color3(0.4, 0.24, 0.14);
    light.intensity = 7;
    light.range = 30;
  }

  function makeCart(parent) {
    const node = new TransformNode("store-cart", scene);
    node.parent = parent;
    node.position.set(-2.2, 0, 1.3);
    const kit = host.makeKit(node);
    kit.box(0.7, 0.08, 0.95, 0, 0.42, 0, "#c5c9d1");
    kit.box(0.06, 0.55, 0.9, -0.34, 0.7, 0, "#d5d8e0");
    kit.box(0.06, 0.55, 0.9, 0.34, 0.7, 0, "#d5d8e0");
    kit.box(0.7, 0.45, 0.06, 0, 0.66, -0.44, "#d5d8e0");
    kit.box(0.7, 0.08, 0.06, 0, 0.86, 0.44, "#9aa3b2");
    kit.box(0.08, 0.7, 0.08, 0, 1.15, 0.55, "#9aa3b2");
    kit.box(0.55, 0.08, 0.08, 0, 1.45, 0.4, "#6d7684");
    for (const [x, z] of [[-0.28, -0.32], [0.28, -0.32], [-0.28, 0.32], [0.28, 0.32]]) {
      kit.cyl(0.16, 0.16, 0.08, x, 0.16, z, "#2a2f38", { tess: low ? 6 : 10, rz: Math.PI / 2 });
    }
    return { node, lx: -2.2, lz: 1.3, grab: false, kit };
  }

  function groceryInside(kit, lot) {
    const spots = [];
    const rows = low ? 2 : 3;
    for (let row = 0; row < rows; row += 1) {
      const x = -5 + row * 2.6;
      kit.box(0.7, 1.45, 6.2, x, 0.78, 6.2, "#f7f1e4");
      kit.box(0.74, 0.06, 6.2, x, 0.55, 6.2, "#d7c4a4");
      kit.box(0.74, 0.06, 6.2, x, 1.05, 6.2, "#d7c4a4");
      kit.box(0.74, 0.06, 6.2, x, 1.45, 6.2, "#d7c4a4");
      const p = toCity(lot, x, 6.2);
      host.solid(0.7, 1.45, 6.2, p.x, 0.78, p.z);
      const count = low ? 3 : 5;
      for (let n = 0; n < count; n += 1) {
        const food = FOODS[(row + n) % FOODS.length];
        const z = 4 + n * (low ? 1.5 : 1.05);
        kit.box(0.28, 0.32, 0.28, x, 1.25, z, food.color);
        if (!low) kit.box(0.24, 0.22, 0.24, x + 0.12, 0.7, z, food.color);
      }
    }
    for (const [index, food] of FOODS.entries()) {
      const x = -5 + (index % 3) * 2.6;
      const z = 3.6 + Math.floor(index / 3) * 2.4;
      spots.push({ kind: "pick", item: food, lx: x + 0.9, lz: z });
    }
    kit.box(2.4, 1.05, 0.8, 5.3, 0.58, 2.3, "#ece7dc");
    kit.box(2.5, 0.12, 0.9, 5.3, 1.12, 2.3, "#bfc6d1");
    kit.box(0.4, 0.35, 0.35, 4.6, 1.28, 2.3, "#222");
    const till = toCity(lot, 5.3, 2.3);
    host.solid(2.4, 1.05, 0.8, till.x, 0.58, till.z);
    spots.push({ kind: "pay", lx: 5.3, lz: 1.35 });
    return { spots, clerk: { x: 5.3, z: 3.5 } };
  }

  function makeupInside(kit) {
    const spots = [];
    kit.box(6.2, 1.05, 0.7, 0, 0.58, 2.4, "#fff");
    kit.box(6.3, 0.08, 0.8, 0, 1.12, 2.4, "#f7c2d8");
    const till = toCity(makeup, 0, 2.4);
    host.solid(6.2, 1.05, 0.7, till.x, 0.58, till.z);
    for (const [index, look] of LOOKS.entries()) {
      const x = -3.2 + index * 3.2;
      kit.box(1.3, 1.15, 0.55, x, 0.62, 7.6, "#fffafc");
      kit.box(0.9, 1.15, 0.06, x, 1.7, 8.15, "#f7f7fb", { glow: low ? 0 : 0.25 });
      kit.box(1.05, 0.08, 0.08, x, 2.3, 8.12, "#d7d8e0");
      kit.cyl(0.22, 0.16, 0.28, x, 1.3, 7.55, look.color, { tess: low ? 6 : 10 });
      kit.box(0.7, 0.45, 0.45, x, 0.28, 6.5, "#f3e4ec");
      spots.push({ kind: "try", item: look, lx: x, lz: 6.3 });
    }
    spots.push({ kind: "buyLook", lx: 0, lz: 1.5 });
    if (!low) {
      for (const x of [-6.2, 6.2]) kit.box(0.08, 1.6, 2.2, x, 1.7, 8, "#fff", { glow: 0.2 });
    }
    return { spots, clerk: { x: 0, z: 3.6 } };
  }

  function toyInside(kit) {
    const spots = [];
    for (const x of [-4.6, 4.6]) {
      kit.box(0.7, 1.6, 6, x, 0.85, 6.4, "#fff");
      kit.box(0.78, 0.08, 6, x, 0.7, 6.4, "#ffd23f");
      kit.box(0.78, 0.08, 6, x, 1.25, 6.4, "#7ec8ff");
      const p = toCity(toys, x, 6.4);
      host.solid(0.7, 1.6, 6, p.x, 0.85, p.z);
    }
    const show = [
      (x, z) => {
        kit.ball(0.42, x, 1.45, z, "#c47a4a");
        kit.ball(0.16, x - 0.16, 1.68, z, "#c47a4a");
        kit.ball(0.16, x + 0.16, 1.68, z, "#c47a4a");
      },
      (x, z) => {
        kit.box(0.5, 0.22, 0.28, x, 1.2, z, "#e23b4a");
        kit.box(0.22, 0.16, 0.24, x, 1.38, z, "#7ec8ff");
        kit.cyl(0.12, 0.12, 0.06, x - 0.16, 1.08, z, "#222", { tess: 8, rz: Math.PI / 2 });
        kit.cyl(0.12, 0.12, 0.06, x + 0.16, 1.08, z, "#222", { tess: 8, rz: Math.PI / 2 });
      },
      (x, z) => {
        kit.box(0.28, 0.28, 0.28, x - 0.1, 1.2, z, "#ffd23f");
        kit.box(0.28, 0.28, 0.28, x + 0.16, 1.2, z, "#5b8def");
        kit.box(0.28, 0.28, 0.28, x, 1.48, z, "#e23b4a");
      },
    ];
    const toySpots = [
      { x: -4.6, z: 4.4 },
      { x: 4.6, z: 4.8 },
      { x: -4.6, z: 7.4 },
    ];
    TOYS.forEach((toy, index) => {
      const { x, z } = toySpots[index];
      show[index](x, z);
      spots.push({ kind: "buyToy", item: toy, lx: x + (x < 0 ? 1 : -1) * 0.9, lz: z });
    });
    kit.box(2.2, 1.05, 0.7, 0, 0.58, 2.3, "#fff6ea");
    const till = toCity(toys, 0, 2.3);
    host.solid(2.2, 1.05, 0.7, till.x, 0.58, till.z);
    return { spots, clerk: { x: 0, z: 3.5 } };
  }

  function petInside(kit) {
    const spots = [];
    const block = (w, h, d, x, y, z) => {
      const p = toCity(pets, x, z);
      host.solid(w, h, d, p.x, y, p.z);
    };
    const wood = "#c9a36b";
    const woodDark = "#a67c48";
    const black = "#1a1c1f";
    const glass = "#d7e6f0";

    // Pale tile with dark grout. No collision: it sits on the shell floor.
    for (let x = -6; x <= 6; x += 1.5) kit.box(0.035, 0.012, 10.4, x, 0.11, 6.2, "#b7b7b4");
    for (let z = 1.6; z <= 10.6; z += 1.5) kit.box(14.2, 0.012, 0.035, 0, 0.11, z, "#b7b7b4");
    kit.box(0.1, 0.16, 10.6, -7.55, 0.16, 6.3, black);
    kit.box(0.1, 0.16, 10.6, 7.55, 0.16, 6.3, black);
    kit.box(14.6, 0.16, 0.1, 0, 0.16, 11.5, black);
    kit.box(15.1, 0.08, 10.4, 0, 4.92, 6.3, "#141414");

    // Black track lights down the aisle.
    for (const x of [-1.6, 1.6]) {
      kit.box(0.08, 0.05, 7.2, x, 4.78, 6.2, black);
      for (let z = 3.2; z <= 9.2; z += 2) {
        kit.cyl(0.04, 0.04, 0.18, x, 4.64, z, "#111111", { tess: 6 });
        kit.box(0.18, 0.05, 0.28, x, 4.52, z, "#2a2a2a");
        kit.box(0.1, 0.03, 0.16, x, 4.48, z, "#fff1c9", { glow: low ? 0.25 : 0.8 });
      }
    }
    for (const [x, z] of low ? [[-5.4, 4], [5.6, 7.5]] : [[-5.6, 3.4], [-5.2, 8.2], [4.6, 3.6], [6.4, 8.6]]) hangingPlant(kit, x, z);

    // Left: black metal shelves of small plush pups, plus a glass case.
    metalShelf(kit, -6.15, 6.4, 2.15, 5.2, 3);
    block(2.15, 1.7, 5.2, -6.15, 0.85, 6.4);
    const shelfPups = low ? [0, 2] : [0, 1, 2];
    for (const level of shelfPups) {
      const y = 0.32 + level * 0.48;
      for (const side of [-0.45, 0.45]) {
        const pet = PETS[(level + (side < 0 ? 0 : 2)) % PETS.length];
        plushPup(kit, pet, -6.15 + side, y, 5.2 + level * 0.7, 0.42);
      }
    }
    glassCase(kit, -4.85, 0.14, 2.35, 1.9, 0.95, 1.05, wood, black, glass);
    block(1.9, 1.15, 1.05, -4.85, 0.58, 2.35);
    plushPup(kit, PETS[0], -5.15, 0.08, 1.2, 1.55);
    block(1.15, 0.75, 0.95, -5.15, 0.4, 1.2);
    spots.push({ kind: "buyPet", item: PETS[0], lx: -2.5, lz: 1.7 });

    // Right: wood-and-black counter with a glass case of pups, shelves behind it.
    woodCounter(kit, 5.2, 5.1, 2.45, 5.4, 1.02, wood, woodDark, black);
    block(2.45, 1.02, 5.4, 5.2, 0.51, 5.1);
    glassCase(kit, 5.2, 1.05, 4.2, 2.05, 0.62, 1.35, wood, black, glass);
    plushPup(kit, PETS[1], 4.85, 1.08, 4.15, 0.62);
    plushPup(kit, PETS[3], 5.55, 1.08, 4.45, 0.42);
    spots.push({ kind: "buyPet", item: PETS[1], lx: 2.55, lz: 4.15 });
    spots.push({ kind: "buyPet", item: PETS[3], lx: 2.7, lz: 6.35 });
    metalShelf(kit, 6.45, 9.55, 1.7, 2.15, 3);
    block(1.7, 1.7, 2.15, 6.45, 0.85, 9.55);
    plushPup(kit, PETS[2], 6.45, 1.28, 9.4, 0.62);
    if (!low) {
      plushPup(kit, PETS[0], 6.1, 0.32, 9.35, 0.38);
      plushPup(kit, PETS[3], 6.8, 0.8, 9.75, 0.36);
    }
    spots.push({ kind: "buyPet", item: PETS[2], lx: 2.6, lz: 8.7 });

    // Left aisle: fluffy kittens on a low bench, one of each type.
    kit.box(2.4, 0.42, 0.7, -4.7, 0.28, 8.15, black);
    kit.box(2.5, 0.05, 0.78, -4.7, 0.51, 8.15, wood);
    block(2.4, 0.56, 0.7, -4.7, 0.28, 8.15);
    plushKitten(kit, CATS[0], -5.4, 0.52, 8.15, 0.52);
    plushKitten(kit, CATS[1], -4.7, 0.52, 8.15, 0.52);
    plushKitten(kit, CATS[2], -4.0, 0.52, 8.15, 0.52);
    spots.push({ kind: "buyPet", item: CATS[0], lx: -2.55, lz: 7.55 });
    spots.push({ kind: "buyPet", item: CATS[1], lx: -2.55, lz: 8.15 });
    spots.push({ kind: "buyPet", item: CATS[2], lx: -2.55, lz: 8.75 });

    // Supplies stay on a low bench at the back, off the aisle.
    kit.box(3.1, 0.7, 0.7, -4.7, 0.4, 10.55, black);
    kit.box(3.2, 0.06, 0.78, -4.7, 0.78, 10.55, wood);
    block(3.1, 0.78, 0.7, -4.7, 0.4, 10.55);
    SUPPLIES.forEach((item, index) => {
      const x = -5.7 + index * 1;
      if (item.id === "petBed") kit.box(0.55, 0.14, 0.4, x, 0.9, 10.55, item.color);
      else if (item.id === "petToy") kit.ball(0.22, x, 0.98, 10.55, item.color);
      else kit.box(0.26, 0.32, 0.2, x, 0.98, 10.55, item.color);
      spots.push({ kind: "buySupply", item, lx: x + 1.6, lz: 9.55 });
    });

    const board = createSign(scene, kit.parent, t("store.petMenu"), 1.7, 1.05, "#1c2420", "#f4f1e4", low ? 0.05 : 0.28);
    board.place(-0.2, 2.55, 11.42, Math.PI);
    spots.push({ kind: "choosePet", lx: -0.2, lz: 10.15 });
    return { spots, clerk: { x: 6.85, z: 5.2 } };
  }

  function petLights(lot) {
    const spots = low ? [[0, 6]] : [[-1.2, 3.4], [1.4, 6.6], [0, 9.4]];
    for (const [lx, lz] of spots) {
      const at = toCity(lot, lx, lz);
      const light = new PointLight(`pet-track-${lx}-${lz}`, new Vector3(host.at.x + at.x, host.at.y + 4.15, host.at.z + at.z), scene);
      light.diffuse = new Color3(1, 0.95, 0.86);
      light.specular = new Color3(0.2, 0.18, 0.14);
      light.intensity = low ? 10 : 16;
      light.range = 8;
    }
  }

  function buildPizza() {
    const node = new TransformNode("store-pizza-park", scene);
    node.parent = host.root;
    node.position.set(host.at.x + pizza.cx, host.at.y, host.at.z + pizza.zf);
    node.rotation.y = pizza.fz < 0 ? 0 : Math.PI;
    const hold = new TransformNode("store-pizza-park-mesh", scene);
    hold.parent = host.root;
    const raw = host.makeKit(node);
    const kit = shapes ? recordKit(raw, shapes, host.at) : raw;
    parking(kit, "#e23b4a");
    mergeByMaterial(node, hold);
    node.dispose();

    const inn = new TransformNode("store-pizza-in", scene);
    inn.parent = host.root;
    inn.position.set(host.at.x + pizza.cx, host.at.y, host.at.z + pizza.zf);
    inn.rotation.y = pizza.fz < 0 ? 0 : Math.PI;
    const innHold = new TransformNode("store-pizza-in-mesh", scene);
    innHold.parent = host.root;
    const k = host.makeKit(inn);
    k.box(4.4, 1.05, 0.8, -1.2, 0.58, 2.2, "#fff6ea");
    k.box(1.4, 1.3, 1.1, 4.8, 0.7, 2.4, "#5a3b2a");
    k.box(1.1, 0.7, 0.7, 4.8, 1.15, 2.4, "#2a2f38");
    k.box(0.7, 0.35, 0.5, 4.8, 1.45, 2.4, "#ffb020", { glow: low ? 0.2 : 0.85 });
    const counter = toCity(pizza, -1.2, 2.2);
    host.solid(4.4, 1.05, 0.8, counter.x, 0.58, counter.z);
    host.solid(1.4, 1.5, 1.1, toCity(pizza, 4.8, 2.4).x, 0.75, toCity(pizza, 4.8, 2.4).z);
    const spots = [{ kind: "slice", lx: -1.2, lz: 1.2 }];
    for (const x of [-3.3, 2.4]) {
      k.box(1.35, 0.75, 1.35, x, 0.4, 7.6, "#f0e2d2");
      k.cyl(0.12, 0.12, 0.75, x, 0.4, 7.6, "#d8c2ae", { tess: low ? 6 : 10 });
      host.solid(1.2, 0.75, 1.2, toCity(pizza, x, 7.6).x, 0.4, toCity(pizza, x, 7.6).z);
      for (const z of [6.5, 8.7]) {
        k.box(0.45, 0.5, 0.45, x, 0.28, z, "#c45a3a");
        k.box(0.48, 0.08, 0.48, x, 0.54, z, "#e7d3c0");
        spots.push({ kind: "sit", lx: x, lz: z < 7.6 ? z - 0.7 : z + 0.7, heading: faceYaw(pizza, z < 7.6) });
      }
    }
    const board = createSign(scene, inn, t("store.pizzaMenu"), 2.4, 1.15, "#5a2a24", "#fff6ea", low ? 0.1 : 0.4);
    board.place(-5.4, 2.3, 1.6, Math.PI);
    mergeByMaterial(inn, innHold);
    inn.setEnabled(false);
    innHold.setEnabled(false);
    const clerkAt = toCity(pizza, -1.2, 3.4);
    const clerk = clerks.add(8801, { mode: "idle", x: clerkAt.x, z: clerkAt.z, yaw: faceYaw(pizza, false), visible: false });
    return { lot: pizza, inn, innHold, clerk, spots };
  }

  function spawnFollower(id, index) {
    const spec = petById(id) ?? PETS[0];
    const node = new TransformNode(`store-follow-${id}-${index}`, scene);
    node.parent = host.root;
    const kit = host.makeKit(node);
    if (isCatSpec(spec)) plushKitten(kit, spec, 0, 0.07, 0, 0.88);
    else if (spec.id === "capybara") plushCapy(kit, spec, 0, 0.07, 0, 0.92);
    else if (spec.simple) plushPup(kit, spec, 0, 0.07, 0, 0.88);
    else plushPup(kit, spec, 0, 0.07, 0, spec.id === "puppy" ? 0.72 : 0.95);
    return { id, node, x: pets.cx + index * 0.4, z: pets.cz };
  }

  const bagsNode = new TransformNode("store-bags", scene);
  bagsNode.parent = host.root;
  bagsNode.setEnabled(false);
  const bagKit = host.makeKit(bagsNode);
  bagKit.box(0.28, 0.32, 0.2, -0.16, 0.7, 0, "#f4e2c4");
  bagKit.box(0.28, 0.32, 0.2, 0.16, 0.7, 0, "#e7c892");
  const sliceNode = new TransformNode("store-slice", scene);
  sliceNode.parent = host.root;
  sliceNode.setEnabled(false);
  const sliceKit = host.makeKit(sliceNode);
  sliceKit.cyl(0.28, 0.28, 0.06, 0.35, 0.9, 0.2, "#f0b429", { tess: low ? 6 : 10 });
  sliceKit.box(0.02, 0.07, 0.26, 0.35, 0.94, 0.2, "#e23b4a");

  function nearLot(lot, x, z, extra = 22) {
    const c = toCity(lot, 0, lot.d / 2);
    return Math.hypot(x - c.x, z - c.z) < Math.max(lot.w, lot.d) * 0.5 + extra || insideLot(lot, x, z);
  }

  function choose(x, z) {
    const rooms = [...built, pizzaIn];
    let best = null;
    let bestD = REACH;
    for (const room of rooms) {
      if (!room.inn.isEnabled()) continue;
      for (const spot of room.spots) {
        if (spot.kind === "sit" && !slice) continue;
        const at = toCity(room.lot, spot.lx, spot.lz);
        const dist = Math.hypot(x - at.x, z - at.z);
        if (dist < bestD) {
          best = { ...spot, lot: room.lot, x: at.x, z: at.z };
          bestD = dist;
        }
      }
    }
    if (cart && groceryInnOn()) {
      const at = toCity(grocery, cart.lx, cart.lz);
      const dist = Math.hypot(x - at.x, z - at.z);
      if (!cart.grab && dist < 1.5 && dist < bestD) return { kind: "cart", x: at.x, z: at.z };
      if (cart.grab && dist < 2.4 && best?.kind !== "pay") return { kind: "cartDrop", x: at.x, z: at.z };
    }
    return best;
  }

  function groceryInnOn() {
    return built[0].inn.isEnabled();
  }

  function update(dt, time, frame) {
    action = null;
    pending = null;
    if (frame.away) {
      bagsNode.setEnabled(false);
      sliceNode.setEnabled(false);
      return [];
    }
    const me = frame.me;
    const x = me?.x ?? frame.local.x;
    const z = me?.z ?? frame.local.z;
    for (const room of [...built, pizzaIn]) {
      const on = nearLot(room.lot, x, z);
      room.inn.setEnabled(on || Boolean(room.cart?.grab));
      room.innHold.setEnabled(on || Boolean(room.cart?.grab));
      room.clerk.visible = on;
      if (on && me && Math.hypot(me.x - room.clerk.x, me.z - room.clerk.z) < 6) room.clerk.mode = "wave";
      else room.clerk.mode = "idle";
      if (room.lot.id === "makeup") {
        if (makeupNear && !on) player?.clearFace();
        makeupNear = on;
      }
    }
    const cam = scene.activeCamera;
    if (cam) cam.getDirectionToRef(Axis.Z, lookDir);
    if (cart?.grab && !nearLot(grocery, x, z, 6)) cart.grab = false;
    if (cart && me && !host.driving) moveCart(me, x, z);
    if (me && last.ready && cart && !cart.grab) pushCart(me);
    if (me) {
      last.x = me.x;
      last.z = me.z;
      last.ready = true;
    }
    bagsNode.setEnabled(carried.length > 0 && Boolean(me) && !host.driving);
    if (carried.length > 0 && me) bagsNode.position.set(host.at.x + me.x + 0.55, host.at.y, host.at.z + me.z);
    sliceNode.setEnabled(slice && Boolean(me) && !host.driving);
    if (slice && me) sliceNode.position.set(host.at.x + me.x, host.at.y, host.at.z + me.z);
    for (const [index, pet] of followers.entries()) {
      const goalX = x - 0.7 - index * 0.45;
      const goalZ = z - 0.9;
      pet.x += (goalX - pet.x) * Math.min(1, dt * 2.4);
      pet.z += (goalZ - pet.z) * Math.min(1, dt * 2.4);
      pet.node.position.set(host.at.x + pet.x, host.at.y + Math.sin(time * 8 + index) * 0.03, host.at.z + pet.z);
      pet.node.rotation.y = Math.atan2(goalX - pet.x, goalZ - pet.z);
    }
    if (previewNode) previewNode.setEnabled(nearLot(pets, x, z) && Boolean(previewId));
    if (cam) {
      const flat = Math.hypot(lookDir.x, lookDir.z) || 1;
      clerks.update(dt, time, {
        x: cam.globalPosition.x - host.at.x,
        z: cam.globalPosition.z - host.at.z,
        fx: lookDir.x / flat,
        fz: lookDir.z / flat,
        far: 150,
        ox: host.at.x,
        oy: host.at.y,
        oz: host.at.z,
      });
    }
    syncHome();
    if (host.driving || !me) {
      if (!me && host.room()) offerHome();
      return [];
    }
    const trunk = trunkSpot();
    const atTrunk = Math.hypot(x - trunk.x, z - trunk.z) < 1.9;
    if (atTrunk && carried.length > 0) {
      setPrompt("prompt.storeTrunk", "hud.storeBag");
      pending = { kind: "trunk" };
      action = "storeUse";
      return [];
    }
    if (atTrunk && save.trunk.length > 0 && carAtHome()) {
      setPrompt("prompt.storeUnpack", "hud.storeUnpack");
      pending = { kind: "unpack" };
      action = "storeUse";
      return [];
    }
    const spot = choose(x, z);
    if (!spot) return [];
    pending = spot;
    action = "storeUse";
    if (spot.kind === "pick") setPrompt(t("prompt.storePick").replace("{item}", t(spot.item.nameKey)), "hud.grab", true);
    else if (spot.kind === "pay") setPrompt(t("prompt.storePay").replace("{n}", String(basketTotal())), "hud.buy", true);
    else if (spot.kind === "cart") setPrompt("prompt.storeCart", "hud.grab");
    else if (spot.kind === "cartDrop") setPrompt("prompt.storeCartDrop", "hud.storeLetGo");
    else if (spot.kind === "try") setPrompt(t("prompt.storeTry").replace("{item}", t(spot.item.nameKey)), "hud.storeTry", true);
    else if (spot.kind === "buyLook") {
      const look = tried ?? LOOKS[0];
      setPrompt(t("prompt.storeBuy").replace("{item}", t(look.nameKey)).replace("{n}", String(look.price)), "hud.buy", true);
    } else if (spot.kind === "choosePet") {
      setPrompt("prompt.storePets", "hud.buy");
    } else if (spot.kind === "buyPet" && ownsShopPet(spot.item.id)) {
      setPrompt(t("store.petOwned").replace("{item}", t(spot.item.nameKey)), "hud.buy", true);
    } else if (spot.kind === "buyToy" || spot.kind === "buyPet" || spot.kind === "buySupply") {
      setPrompt(t("prompt.storeBuy").replace("{item}", t(spot.item.nameKey)).replace("{n}", String(spot.item.price)), "hud.buy", true);
    } else if (spot.kind === "slice") setPrompt(t("prompt.storeSlice").replace("{n}", "12"), "hud.buy", true);
    else if (spot.kind === "sit") setPrompt("prompt.storeSit", "hud.storeEat");
    return [];
  }

  function offerHome() {
    if (save.trunk.length > 0) {
      setPrompt("prompt.storeUnpack", "hud.storeUnpack");
      pending = { kind: "unpack" };
      action = "storeUse";
      return;
    }
    if (save.toy) {
      setPrompt(t("prompt.storePlace").replace("{item}", t(toyById(save.toy).nameKey)), "hud.storePlace", true);
      pending = { kind: "place" };
      action = "storeUse";
    }
  }

  function moveCart(me) {
    if (!cart.grab) return;
    const flat = Math.hypot(lookDir.x, lookDir.z) || 1;
    const fx = lookDir.x / flat;
    const fz = lookDir.z / flat;
    const local = cityToLocal(grocery, me.x + fx * 1.15, me.z + fz * 1.15);
    const span = grocery.w / 2 - 1.4;
    cart.lx = clamp(local.x, -span, span);
    cart.lz = clamp(local.z, -3.2, grocery.d - 1.2);
    cart.node.position.set(cart.lx, 0, cart.lz);
  }

  function pushCart(me) {
    const at = toCity(grocery, cart.lx, cart.lz);
    const dist = Math.hypot(me.x - at.x, me.z - at.z);
    const dx = me.x - last.x;
    const dz = me.z - last.z;
    if (dist > 1.05 || (dx === 0 && dz === 0)) return;
    const local = cityToLocal(grocery, at.x + dx, at.z + dz);
    const span = grocery.w / 2 - 1.4;
    cart.lx = clamp(local.x, -span, span);
    cart.lz = clamp(local.z, -3.2, grocery.d - 1.2);
    cart.node.position.set(cart.lx, 0, cart.lz);
  }

  function act() {
    const job = pending;
    if (!job) return null;
    if (job.kind === "pick") {
      if (basket.some((item) => item.id === job.item.id)) return { toast: t("store.haveIt").replace("{item}", t(job.item.nameKey)) };
      basket.push(job.item);
      dropInCart(job.item, basket.length - 1);
      return { toast: t("store.picked").replace("{item}", t(job.item.nameKey)) };
    }
    if (job.kind === "pay") {
      if (basket.length === 0) return { toast: t("store.cartEmpty") };
      const total = basketTotal();
      if (!spendCoins(host.coins, total)) return { toast: t("store.broke") };
      onCoins?.();
      carried.push(...basket.map((item) => item.id));
      basket.length = 0;
      clearCartGoods();
      writeSave(save);
      return { toast: t("store.paid").replace("{n}", String(total)) };
    }
    if (job.kind === "cart") {
      cart.grab = true;
      return { toast: t("store.cart") };
    }
    if (job.kind === "cartDrop") {
      cart.grab = false;
      return { toast: t("store.cartDrop") };
    }
    if (job.kind === "trunk") {
      save.trunk.push(...carried);
      carried.length = 0;
      writeSave(save);
      return { toast: t("store.trunk") };
    }
    if (job.kind === "unpack") {
      save.pantry.push(...save.trunk);
      save.trunk = [];
      writeSave(save);
      homeKey = "";
      return { toast: t("store.unpacked") };
    }
    if (job.kind === "try") {
      tried = job.item;
      player?.tryFace(job.item.face);
      return { toast: t("store.tried").replace("{item}", t(job.item.nameKey)) };
    }
    if (job.kind === "buyLook") {
      const look = tried ?? LOOKS[0];
      if (!spendCoins(host.coins, look.price)) return { toast: t("store.broke") };
      onCoins?.();
      player?.saveFace(look.face);
      tried = look;
      return { toast: t("store.boughtMakeup").replace("{item}", t(look.nameKey)) };
    }
    if (job.kind === "buyToy") {
      if (!spendCoins(host.coins, job.item.price)) return { toast: t("store.broke") };
      onCoins?.();
      save.toy = job.item.id;
      writeSave(save);
      player?.setHeld(job.item.held);
      return { toast: t("store.boughtToy").replace("{item}", t(job.item.nameKey)) };
    }
    if (job.kind === "place") {
      const toy = toyById(save.toy);
      save.placed.push(toy.id);
      save.toy = null;
      writeSave(save);
      player?.setHeld("none");
      homeKey = "";
      return { toast: t("store.placed").replace("{item}", t(toy.nameKey)) };
    }
    if (job.kind === "choosePet") {
      petUi.show();
      return { toast: t("store.petPickNote") };
    }
    if (job.kind === "buyPet") {
      const name = t(job.item.nameKey);
      if (ownsShopPet(job.item.id)) return { toast: t("store.petOwned").replace("{item}", name) };
      if (!spendCoins(host.coins, job.item.price)) return { toast: t("store.broke") };
      onCoins?.();
      const joined = adopt(job.item.id);
      const key = joined === "home" ? "store.boughtPet" : joined === "full" ? "store.petFull" : "store.petFollows";
      return { toast: t(key).replace("{item}", name) };
    }
    if (job.kind === "buySupply") {
      if (!spendCoins(host.coins, job.item.price)) return { toast: t("store.broke") };
      onCoins?.();
      save.supplies.push(job.item.id);
      writeSave(save);
      homeKey = "";
      return { toast: t("store.boughtSupply").replace("{item}", t(job.item.nameKey)) };
    }
    if (job.kind === "slice") {
      if (!spendCoins(host.coins, 12)) return { toast: t("store.broke") };
      onCoins?.();
      slice = true;
      return { toast: t("store.slice") };
    }
    if (job.kind === "sit") {
      if (!slice) return { toast: t("store.needSlice") };
      slice = false;
      return { toast: t("store.ate"), spot: stand(job.x, job.z, job.heading) };
    }
    return null;
  }

  const cartGoods = [];
  function dropInCart(item, index) {
    const mesh = cart.kit.box(0.2, 0.16, 0.2, -0.16 + (index % 3) * 0.16, 0.55, -0.12 + Math.floor(index / 3) * 0.18, item.color);
    cartGoods.push(mesh);
  }
  function clearCartGoods() {
    for (const mesh of cartGoods) mesh.dispose();
    cartGoods.length = 0;
  }

  function ownsShopPet(id) {
    if (save.followers.includes(id)) return true;
    const mapped = lookFromShopId(id);
    if (!mapped || !Array.isArray(household?.members)) return false;
    return household.members.some((member) => member.kind === mapped.kind && (member.petLook ?? mapped.look) === mapped.look);
  }

  function showShopPreview(id) {
    if (previewId === id && previewNode) {
      previewNode.setEnabled(true);
      return;
    }
    previewNode?.dispose();
    previewId = id;
    const spec = petById(id) ?? PETS[0];
    previewNode = new TransformNode("store-pet-preview", scene);
    previewNode.parent = host.root;
    const at = toCity(pets, 0.15, 3.15);
    previewNode.position.set(host.at.x + at.x, host.at.y, host.at.z + at.z);
    previewNode.rotation.y = faceYaw(pets, false);
    const kit = host.makeKit(previewNode);
    if (isCatSpec(spec)) plushKitten(kit, spec, 0, 0.07, 0, 1.15);
    else plushPup(kit, spec, 0, 0.07, 0, spec.id === "puppy" ? 0.95 : 1.2);
  }

  function bindPetPicker() {
    let open = false;
    let kind = "dog";
    let lookId = "shiba";
    const close = () => {
      open = false;
      sheet.root.hidden = true;
    };
    const sheet = makeSheet("city-pet-shop", { kickerKey: "store.petSign", titleKey: "store.petPick", t, onClose: close });
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = t("store.petPickNote");
    const view = document.createElement("canvas");
    view.className = "city-pet-pick-view";
    view.width = 280;
    view.height = 168;
    view.setAttribute("role", "img");
    const kinds = document.createElement("div");
    kinds.className = "city-pet-pick-types";
    const types = document.createElement("div");
    types.className = "city-pet-pick-types";
    const actions = document.createElement("div");
    actions.className = "city-pet-pick-actions";
    const status = document.createElement("p");
    status.className = "note";
    status.setAttribute("aria-live", "polite");
    sheet.body.append(note, view, kinds, types, actions, status);
    const paint = () => {
      const shopId = shopPetId(kind, lookId);
      const item = petById(shopId);
      const spec = petLook(kind, lookId);
      view.setAttribute("aria-label", t(spec.nameKey));
      drawPetPreview(view, kind, lookId);
      showShopPreview(shopId);
      kinds.replaceChildren(
        makeButton(t("store.petDogs"), kind === "dog" ? "is-use" : "", () => {
          kind = "dog";
          lookId = "shiba";
          paint();
        }),
        makeButton(t("store.petCats"), kind === "cat" ? "is-use" : "", () => {
          kind = "cat";
          lookId = "grey";
          paint();
        }),
      );
      types.replaceChildren();
      for (const look of kind === "dog" ? DOG_LOOKS : CAT_LOOKS) {
        types.append(
          makeButton(t(look.nameKey), lookId === look.id ? "is-use" : "", () => {
            lookId = look.id;
            paint();
          }),
        );
      }
      const owned = ownsShopPet(shopId);
      actions.replaceChildren(
        makeButton(t("store.petBuy").replace("{item}", t(item.nameKey)).replace("{n}", String(item.price)), "is-use", () => {
          if (ownsShopPet(shopId)) {
            status.textContent = t("store.petOwned").replace("{item}", t(item.nameKey));
            return;
          }
          if (!spendCoins(host.coins, item.price)) {
            status.textContent = t("store.broke");
            return;
          }
          onCoins?.();
          const joined = adopt(shopId);
          status.textContent = t(joined === "home" ? "store.boughtPet" : joined === "full" ? "store.petFull" : "store.petFollows").replace("{item}", t(item.nameKey));
          paint();
        }, owned),
      );
    };
    return {
      get open() {
        return open;
      },
      close,
      show() {
        open = true;
        sheet.root.hidden = false;
        status.textContent = "";
        paint();
        sheet.close.focus();
      },
      tick(showHud) {
        if (!showHud && open) close();
      },
    };
  }

  function adopt(kind) {
    if (ownsShopPet(kind)) return "owned";
    const mapped = lookFromShopId(kind);
    try {
      if (mapped && typeof household?.canAdd === "function" && household.canAdd(mapped.kind) && typeof household.add === "function") {
        if (household.add(mapped.kind, mapped.look) === "ok") return "home";
      } else if (typeof household?.canAdd === "function" && household.canAdd(kind) && typeof household.add === "function") {
        if (household.add(kind) === "ok") return "home";
      }
    } catch {
      // Household is mid-edit: the pet still follows and is saved here.
    }
    save.followers.push(kind);
    followers.push(spawnFollower(kind, followers.length));
    writeSave(save);
    return household?.members?.length >= 6 ? "full" : "follow";
  }

  function trunkSpot() {
    const heading = host.car.heading;
    return { x: host.car.x - Math.sin(heading) * 2.35, z: host.car.z - Math.cos(heading) * 2.35 };
  }

  function carAtHome() {
    try {
      const park = host.lotSpots(host.mainId).parking;
      return Math.hypot(host.car.x - park.x, host.car.z - park.z) < 14;
    } catch {
      return false;
    }
  }

  function stand(x, z, heading) {
    return {
      position: new Vector3(host.at.x + x, host.at.y + host.ground + FOOT_OFFSET + 0.08, host.at.z + z),
      heading,
    };
  }

  function syncHome() {
    const info = host.room?.() ?? null;
    if (!info) {
      if (homeNode) {
        homeNode.dispose();
        homeNode = null;
        homeKey = "";
      }
      return;
    }
    const key = `${info.key}|${save.pantry.length}|${save.placed.join()}|${save.supplies.join()}`;
    if (key === homeKey && homeNode) return;
    const anchor = [...scene.transformNodes].reverse().find((node) => node.name === "city-interior" || node.name === "city-room-mesh");
    if (!anchor) return;
    if (homeNode) homeNode.dispose();
    homeNode = new TransformNode("store-home-goods", scene);
    homeNode.parent = anchor;
    const kit = host.makeKit(homeNode);
    save.pantry.forEach((id, index) => {
      const food = FOODS.find((item) => item.id === id) ?? FOODS[index % FOODS.length];
      kit.box(0.22, 0.2, 0.18, -1.2 + (index % 6) * 0.28, 0.85, 0.4, food?.color ?? "#f4e2c4");
    });
    save.placed.forEach((id, index) => {
      const toy = toyById(id);
      kit.ball(0.28, 1.2 + index * 0.4, 0.2, 0.6, toy.color);
    });
    if (save.supplies.includes("petBed")) kit.box(0.7, 0.16, 0.5, -1.4, 0.12, 1.4, "#f2d2e4");
    if (save.supplies.includes("petFood")) kit.box(0.22, 0.28, 0.18, -0.8, 0.16, 1.4, "#d98a3a");
    if (save.supplies.includes("petToy")) kit.ball(0.16, -0.4, 0.12, 1.4, "#5b8def");
    homeKey = key;
  }

  function basketTotal() {
    return basket.reduce((sum, item) => sum + item.price, 0);
  }

  return {
    update,
    get action() {
      return action;
    },
    act,
    mapPlaces() {
      return places;
    },
    petUi,
  };
}

let promptText = "";
let promptButton = "hud.buy";
let promptReady = false;

function setPrompt(text, button, ready = false) {
  promptText = ready ? text : t(text);
  promptButton = button;
  promptReady = true;
}

/** Prompt words for the shop action, or null for every other action. */
export function storeActionText(action) {
  if (action !== "storeUse" || !promptReady) return null;
  return [promptText, t(promptButton)];
}

function placeLot(spec) {
  const fz = spec.cz > 0 ? -1 : 1;
  const zf = spec.cz + fz * BLOCK_HALF - fz * spec.setback;
  return { ...spec, fz, zf };
}

function toCity(lot, lx, lz) {
  return { x: lot.cx - lot.fz * lx, z: lot.zf - lot.fz * lz };
}

function cityToLocal(lot, x, z) {
  return { x: (lot.cx - x) / lot.fz, z: (lot.zf - z) / lot.fz };
}

function insideLot(lot, x, z) {
  const local = cityToLocal(lot, x, z);
  return Math.abs(local.x) < lot.w / 2 - 0.3 && local.z > -0.2 && local.z < lot.d - 0.3;
}

/** `inward` faces into the shop (local +z). Otherwise the sign faces the street. */
function faceYaw(lot, inward) {
  const out = lot.fz > 0 ? 0 : Math.PI;
  return inward ? wrap(out + Math.PI) : out;
}

function wrap(angle) {
  let value = angle;
  while (value > Math.PI) value -= Math.PI * 2;
  while (value < -Math.PI) value += Math.PI * 2;
  return value;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toyById(id) {
  return TOYS.find((toy) => toy.id === id) ?? TOYS[0];
}

function blankSave() {
  return { trunk: [], pantry: [], supplies: [], placed: [], followers: [], toy: null };
}

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    if (!data || typeof data !== "object") return blankSave();
    const ids = (list, allowed) => (Array.isArray(list) ? list.filter((id) => allowed.has(id)) : []);
    return {
      trunk: ids(data.trunk, new Set(FOODS.map((item) => item.id))),
      pantry: ids(data.pantry, new Set(FOODS.map((item) => item.id))),
      supplies: ids(data.supplies, new Set(SUPPLIES.map((item) => item.id))),
      placed: ids(data.placed, new Set(TOYS.map((item) => item.id))),
      followers: ids(data.followers, new Set([...SHOP_PETS, ...LEGACY_PETS].map((item) => item.id))),
      toy: TOYS.some((item) => item.id === data.toy) ? data.toy : null,
    };
  } catch {
    return blankSave();
  }
}

function writeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Private mode: the bags and pets just won't persist.
  }
}
