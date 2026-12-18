import { Color3, Curve3, DynamicTexture, Mesh, MeshBuilder, Quaternion, StandardMaterial, Texture, TransformNode, Vector3, VertexData } from "@babylonjs/core";
import { hexToColor3 } from "./geometry.js";
import { t } from "./i18n.js";
import { CUSTOM_OUTFIT, drawOutfitPicture, OUTFITS, paintBow, paintPattern } from "./outfits.js";
import { fabricMaterial, metalMaterial } from "./surfaces.js";

const SNOW = "#f8f5ef";
const SAGE = "#a4ab9b";
const BERRY = "#661823";
const CREAM = "#efe6d6";
const INK = "#1d1a1f";
const BOW_PINK = "#ffa3c4";
const BERRY_RIB = { type: "rib", base: "#6e1b26", line: "#470e16", vertical: true };
const SAGE_CARGO = { type: "cargo", base: SAGE };
const LIGHT_DENIM = { type: "jeans" };
const DARK_DENIM = { type: "denim" };
const CLASSIC_DENIM = { type: "classicdenim" };
const CLASSIC_DENIM_CUFF = { type: "classicdenimcuff" };
const CLASSIC_SHORT_DROP = -0.155;
const TIERS = { type: "tiers", base: SNOW, line: "#ddd6cc" };
const STRIPY = { type: "sock", base: SNOW, stripe: BERRY };
const KNIT = { type: "rib", base: "#efe4d0", line: "#ddd0b8" };
// Where a bottom's waistband ends and a crop top's bare midriff begins, up from the hip joint.
const WAIST_TOP = 0.075;

/** The mix-and-match slots, in the order they're shown. Each holds one piece or nothing. */
export const CLOTHES_SLOTS = [
  { id: "hat", titleKey: "clothes.slotHat" },
  { id: "top", titleKey: "clothes.slotTop" },
  { id: "bottom", titleKey: "clothes.slotBottom" },
  { id: "socks", titleKey: "clothes.slotSocks" },
  { id: "neck", titleKey: "clothes.slotNeck" },
];

/**
 * Pieces worn over the chosen outfit, one per slot. Tops replace the torso, decoration, and sleeves
 * (`crop` bares the midriff, `puff` adds puffed sleeves, `long` hangs over the bottoms). Bottoms replace
 * the skirt and legs (`long` pants keep socks hidden, `chain` and `hem` add trims). Socks cover bare
 * shins (`tall` ones the thighs too) and bring their own shoes. Hats and necklaces are meshes, by id.
 */
export const CLOTHES = [
  { id: "sagecap", slot: "hat", label: t("clothes.sagecap"), color: SAGE },
  { id: "bowband", slot: "hat", label: t("clothes.bowband"), color: SNOW },
  { id: "berryband", slot: "hat", label: t("clothes.berryband"), color: BERRY },
  { id: "ribbon", slot: "hat", label: t("clothes.ribbon"), color: SNOW },
  { id: "maidband", slot: "hat", label: t("clothes.maidband"), color: INK },
  { id: "sagetank", slot: "top", label: t("clothes.sagetank"), torso: "#aeb4a2", overlay: "sageTie", sleeve: "skin", forearm: "skin", crop: true, cropTo: 0.145, cropFrom: 0.078 },
  { id: "pinkcami", slot: "top", label: t("clothes.pinkcami"), torso: "#f3ced9", overlay: "laceCami", sleeve: "skin", forearm: "skin" },
  { id: "berrycrop", slot: "top", label: t("clothes.berrycrop"), torso: BERRY_RIB, overlay: "berrySweetheart", sleeve: "skin", forearm: "skin", crop: true, cropTo: 0.105, cropFrom: 0.068 },
  { id: "ruffletop", slot: "top", label: t("clothes.ruffletop"), torso: SNOW, overlay: "corset", sleeve: SNOW, forearm: "skin", puff: SNOW },
  { id: "comfysweater", slot: "top", label: t("clothes.comfysweater"), torso: CREAM, overlay: "offShoulder", sleeve: CREAM, forearm: CREAM, long: true },
  {
    id: "classicjeanshorts",
    slot: "bottom",
    label: t("clothes.classicjeanshorts"),
    waist: CLASSIC_DENIM,
    shorts: CLASSIC_DENIM,
    shortCuff: CLASSIC_DENIM_CUFF,
    shortDrop: CLASSIC_SHORT_DROP,
    jeanShorts: true,
    thigh: "skin",
    shin: "skin",
  },
  { id: "sagecargo", slot: "bottom", label: t("clothes.sagecargo"), waist: SAGE, thigh: SAGE_CARGO, shin: SAGE_CARGO, long: true, baggy: true, chain: true, shoe: "sneaker", shoes: "#d2d4cc", sole: "#ecece8" },
  { id: "lacepants", slot: "bottom", label: t("clothes.lacepants"), waist: LIGHT_DENIM, shorts: LIGHT_DENIM, thigh: "skin", shin: "skin" },
  { id: "jeanshorts", slot: "bottom", label: t("clothes.jeanshorts"), waist: DARK_DENIM, shorts: DARK_DENIM, thigh: "skin", shin: "skin" },
  { id: "ruffleskirt", slot: "bottom", label: t("clothes.ruffleskirt"), skirt: TIERS, thigh: "skin", shin: "skin" },
  { id: "brownshorts", slot: "bottom", label: t("clothes.brownshorts"), thigh: "#7a5136", shin: "skin" },
  { id: "pinksocks", slot: "socks", label: t("clothes.pinksocks"), shin: "skin", crewSock: "#ffffff", socks: "#ffffff", shoes: "#f2b8c9", shoe: "sneaker", sole: "#ffffff", trim: "#ffffff" },
  { id: "brownsocks", slot: "socks", label: t("clothes.brownsocks"), shin: "skin", crewSock: "#f7f5f0", socks: "#f7f5f0", shoes: "#7c5c43", shoe: "loafer", sole: "#4e3828", trim: "#634834" },
  { id: "stripesocks", slot: "socks", label: t("clothes.stripesocks"), shin: STRIPY, shoes: SNOW, shoe: "sneaker" },
  { id: "stockings", slot: "socks", label: t("clothes.stockings"), shin: "#f1e9dc", tall: true, shoes: "#f4efe6", shoe: "maryjane" },
  { id: "legwarmers", slot: "socks", label: t("clothes.legwarmers"), shin: KNIT, shoes: "#5b3a26", slouch: true, shoe: "boot" },
  { id: "locket", slot: "neck", label: t("clothes.locket"), color: "#e8d2db" },
  { id: "goldpendant", slot: "neck", label: t("clothes.goldpendant"), color: "#e8c266" },
  { id: "pearls", slot: "neck", label: t("clothes.pearls"), color: "#fbf6ee" },
];

export function clothesById(id) {
  return CLOTHES.find((item) => item.id === id) ?? null;
}

export function defaultClothes() {
  return Object.fromEntries(CLOTHES_SLOTS.map((slot) => [slot.id, "none"]));
}

/** Keeps only known pieces, each in its own slot, from saved or received clothes. */
export function cleanClothes(data) {
  const clothes = defaultClothes();
  if (!data || typeof data !== "object") return clothes;
  for (const { id: slot } of CLOTHES_SLOTS) {
    if (CLOTHES.some((item) => item.slot === slot && item.id === data[slot])) clothes[slot] = data[slot];
  }
  return clothes;
}

function wornIn(clothes, slot) {
  const item = clothesById(clothes?.[slot]);
  return item?.slot === slot ? item : null;
}

function dress(outfit, clothes) {
  const top = wornIn(clothes, "top");
  const bottom = wornIn(clothes, "bottom");
  const socks = wornIn(clothes, "socks");
  if (!top && !bottom && !socks) return outfit;
  const dressed = { ...outfit, mixed: Boolean(top || bottom) };
  if (top) {
    Object.assign(dressed, {
      torso: top.torso,
      overlay: top.overlay,
      sleeve: top.sleeve,
      forearm: top.forearm,
      hood: null,
      crop: Boolean(top.crop),
      cropTo: top.cropTo,
      cropFrom: top.cropFrom,
      puff: top.puff ?? null,
    });
  }
  if (bottom) {
    Object.assign(dressed, {
      skirt: bottom.skirt ?? null,
      thigh: bottom.thigh,
      shin: bottom.shin,
      shorts: bottom.shorts ?? null,
      shortCuff: bottom.shortCuff ?? null,
      shortDrop: bottom.shortDrop ?? null,
      jeanShorts: Boolean(bottom.jeanShorts),
      baggy: Boolean(bottom.baggy),
      waist: bottom.waist ?? null,
      belt: null,
      hipCloth: null,
      chain: Boolean(bottom.chain),
      hem: Boolean(bottom.hem),
    });
    if (bottom.shoe) {
      Object.assign(dressed, { shoe: bottom.shoe, shoes: bottom.shoes, sole: bottom.sole, trim: bottom.trim, socks: null, crewSock: null });
    }
  }
  if (socks) {
    if (!bottom?.long) {
      if (socks.shin !== "skin") dressed.shin = socks.shin;
      dressed.slouch = Boolean(socks.slouch);
      dressed.crewSock = socks.crewSock ?? null;
    }
    if (socks.tall && dressed.thigh === "skin") dressed.thigh = socks.shin;
    Object.assign(dressed, { shoes: socks.shoes, shoe: socks.shoe, sole: socks.sole, trim: socks.trim, socks: socks.socks ?? null });
  }
  if (dressed.crop || bottom) {
    dressed.waist = bottom?.waist ?? bottom?.shorts ?? dressed.skirt ?? (dressed.thigh !== "skin" ? dressed.thigh : dressed.torso);
    dressed.waistTop = top?.long ? -0.03 : WAIST_TOP;
  }
  return dressed;
}

/**
 * `outfit` with the mix-and-match top, bottoms, and socks from `clothes` put on over it. Uniforms
 * (prisoner, police, shopkeepers) stay as they are.
 */
export function wearClothes(outfit, clothes) {
  const own = outfit.id === CUSTOM_OUTFIT || OUTFITS.some((entry) => entry.id === outfit.id);
  return own ? dress(outfit, clothes) : outfit;
}

const MANNEQUIN = {
  torso: "#e7e2ea",
  overlay: null,
  sleeve: "#e7e2ea",
  forearm: "skin",
  skirt: null,
  thigh: "#dcd6df",
  shin: "#dcd6df",
  shoes: "#cfc8d3",
};

/** A little picture of one piece for picker tiles and shop cards: worn on a plain mannequin, or on a head and shoulders. */
export function drawClothesPicture(ctx, w, h, item, skin = "#eab892") {
  if (item.slot === "top" || item.slot === "bottom" || item.slot === "socks") {
    drawOutfitPicture(ctx, w, h, dress(MANNEQUIN, { [item.slot]: item.id }), skin);
    return;
  }
  const X = (value) => value * w;
  const Y = (value) => value * h;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const outline = "rgba(40, 25, 30, 0.3)";
  const fillAndLine = (color) => {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.stroke();
  };
  ctx.beginPath();
  ctx.moveTo(X(0.14), Y(1));
  ctx.quadraticCurveTo(X(0.16), Y(0.78), X(0.42), Y(0.75));
  ctx.lineTo(X(0.58), Y(0.75));
  ctx.quadraticCurveTo(X(0.84), Y(0.78), X(0.86), Y(1));
  ctx.closePath();
  fillAndLine(skin);
  ctx.beginPath();
  ctx.rect(X(0.43), Y(0.6), X(0.14), Y(0.18));
  fillAndLine(skin);
  ctx.beginPath();
  ctx.ellipse(X(0.5), Y(0.42), X(0.28), Y(0.25), 0, 0, Math.PI * 2);
  fillAndLine(skin);

  const band = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = X(width);
    ctx.beginPath();
    ctx.ellipse(X(0.5), Y(0.42), X(0.285), Y(0.255), 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
  };
  if (item.id === "sagecap") {
    ctx.beginPath();
    ctx.ellipse(X(0.5), Y(0.36), X(0.31), Y(0.24), 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    fillAndLine(SAGE);
    ctx.beginPath();
    ctx.ellipse(X(0.5), Y(0.365), X(0.36), Y(0.05), 0, 0, Math.PI * 2);
    fillAndLine("#7f8875");
    ctx.fillStyle = "#1b1d22";
    for (const x of [0.39, 0.61]) {
      ctx.beginPath();
      ctx.ellipse(X(x), Y(0.27), X(0.085), Y(0.055), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#1b1d22";
    ctx.lineWidth = X(0.025);
    ctx.beginPath();
    ctx.moveTo(X(0.46), Y(0.26));
    ctx.lineTo(X(0.54), Y(0.26));
    ctx.stroke();
  } else if (item.id === "bowband") {
    band(SNOW, 0.06);
    paintBow(ctx, X(0.3), Y(0.24), X(0.08), SNOW);
  } else if (item.id === "berryband") {
    band(BERRY, 0.08);
  } else if (item.id === "ribbon") {
    paintBow(ctx, X(0.5), Y(0.16), X(0.2), SNOW);
  } else if (item.id === "maidband") {
    band(INK, 0.06);
    ctx.fillStyle = SNOW;
    for (let a = Math.PI * 1.1; a <= Math.PI * 1.9; a += Math.PI * 0.08) {
      ctx.beginPath();
      ctx.arc(X(0.5) + Math.cos(a) * X(0.33), Y(0.42) + Math.sin(a) * Y(0.3), X(0.035), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const x of [0.26, 0.74]) paintBow(ctx, X(x), Y(0.25), X(0.06), BOW_PINK);
  } else if (item.id === "locket" || item.id === "goldpendant" || item.id === "pearls") {
    const pearls = item.id === "pearls";
    const gold = item.id === "goldpendant";
    const point = (u) => [X(0.38 + 0.24 * u), Y(0.74 + 4 * u * (1 - u) * 0.1)];
    if (pearls) {
      ctx.fillStyle = "#fbf6ee";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1;
      for (let u = 0; u <= 1.001; u += 1 / 9) {
        const [x, y] = point(u);
        ctx.beginPath();
        ctx.arc(x, y, X(0.022), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(X(0.5), Y(0.9), X(0.035), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = gold ? "#e8c266" : "#c3c6ce";
      ctx.lineWidth = X(0.015);
      ctx.beginPath();
      for (let u = 0; u <= 1.001; u += 0.1) ctx.lineTo(...point(u));
      ctx.stroke();
      ctx.fillStyle = item.color;
      if (gold) {
        ctx.beginPath();
        ctx.arc(X(0.5), Y(0.9), X(0.038), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        heartPath(ctx, X(0.5), Y(0.9), X(0.055));
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.closePath();
}

const BAND_TILT = 0.32;
const CAP_ORIGIN = new Vector3(0, 0.07, 0);
const BANDS = {
  bowband: { color: SNOW, radius: 0.019, frill: true, bows: [[4, 0.36, SNOW]] },
  berryband: { color: "#4d141c", radius: 0.025, bows: [] },
  maidband: { color: INK, radius: 0.012, frill: true, bows: [[3, 0.3, BOW_PINK], [11, 0.3, BOW_PINK]] },
};

function signPow(value, power) {
  return Math.sign(value) * Math.abs(value) ** power;
}

/** A ribbon bow facing -z, about 0.23 across. */
function bowMesh(scene, name, tails = false) {
  const pieces = [-1, 1].map((side) => {
    const loop = MeshBuilder.CreateTorus(`${name}Loop`, { diameter: 0.13, thickness: 0.045, tessellation: 16 }, scene);
    loop.scaling.set(0.75, 1, 0.5);
    loop.rotation.set(Math.PI / 2, 0, side * 0.5);
    loop.position.x = side * 0.065;
    return loop;
  });
  pieces.push(MeshBuilder.CreateSphere(`${name}Knot`, { diameter: 0.06, segments: 10 }, scene));
  if (tails) {
    for (const side of [-1, 1]) {
      const tail = MeshBuilder.CreateBox(`${name}Tail`, { width: 0.045, height: 0.16, depth: 0.012 }, scene);
      tail.position.set(side * 0.04, -0.085, 0.01);
      tail.rotation.z = side * 0.35;
      pieces.push(tail);
    }
  }
  const bow = Mesh.MergeMeshes(pieces, true, true);
  bow.name = name;
  return bow;
}

/** Swaps `target`'s geometry for a tube along `points`, rounded through a spline. */
function tubeInto(scene, target, points, radiusFunction) {
  const path = Curve3.CreateCatmullRomSpline(points, 6, false).getPoints();
  const made = MeshBuilder.CreateTube("clothesTube", { path, radius: 0.01, radiusFunction, tessellation: 10, cap: Mesh.CAP_ALL }, scene);
  VertexData.ExtractFromMesh(made).applyToMesh(target, true);
  made.dispose();
  target.refreshBoundingInfo();
}

/**
 * Every mix-and-match mesh for one avatar, hidden until worn. Hats sit on the head and are fitted
 * to whichever hair is on (`depth(mesh, origin, direction, reach)` measures how far a mesh reaches);
 * necklaces and the pants chain hang from `body`; puffed sleeves ride the arm pivots and trims the knees.
 */
export function buildClothes(scene, { headNode, head, body, arms, legs, depth }) {
  const meshes = [];
  const keep = [];
  const materials = new Map();
  const cloth = (hex) => {
    if (!materials.has(hex)) {
      const made = fabricMaterial(scene, `clothes-${hex}`);
      made.diffuseColor = hexToColor3(hex);
      made.backFaceCulling = false;
      made.twoSidedLighting = true;
      materials.set(hex, made);
    }
    return materials.get(hex);
  };
  const glossy = (name, hex, shine = 0.8) => {
    const made = new StandardMaterial(name, scene);
    made.diffuseColor = hexToColor3(hex);
    made.specularColor = new Color3(shine, shine, shine);
    made.specularPower = 70;
    return made;
  };
  const add = (mesh, parent, material) => {
    mesh.parent = parent;
    mesh.material = material;
    mesh.isPickable = false;
    mesh.setEnabled(false);
    meshes.push(mesh);
    return mesh;
  };

  // Sunglasses cap: a soft dome and curved peak, sized to the hair, with sleek Y2K shades resting on the front.
  const cap = new TransformNode("clothesCap", scene);
  cap.parent = headNode;
  cap.setEnabled(false);
  const capDome = add(MeshBuilder.CreateSphere("clothesCapDome", { diameter: 1, segments: 24, slice: 0.5 }, scene), cap, cloth(SAGE));
  const capBrim = add(MeshBuilder.CreateCylinder("clothesCapBrim", { height: 0.014, diameter: 1, tessellation: 36 }, scene), cap, cloth("#8f9786"));
  capBrim.rotation.x = 0.26;
  const capButton = add(MeshBuilder.CreateSphere("clothesCapButton", { diameter: 0.036, segments: 10 }, scene), cap, cloth("#8f9786"));
  capButton.scaling.y = 0.52;
  const shades = [];
  for (const side of [-1, 1]) {
    const lens = MeshBuilder.CreateCylinder("clothesShadesLens", { height: 0.01, diameter: 0.068, tessellation: 24 }, scene);
    lens.scaling.set(1.42, 1, 0.78);
    lens.position.set(side * 0.058, 0, -0.008);
    lens.rotation.y = side * 0.24;
    const rim = MeshBuilder.CreateTorus("clothesShadesRim", { diameter: 0.072, thickness: 0.009, tessellation: 24 }, scene);
    rim.scaling.set(1.42, 0.78, 1);
    rim.position.set(side * 0.058, 0.004, -0.008);
    rim.rotation.y = side * 0.24;
    shades.push(lens, rim);
  }
  const bridge = MeshBuilder.CreateCylinder("clothesShadesBridge", { height: 0.036, diameter: 0.009, tessellation: 8 }, scene);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.006, 0.004);
  shades.push(bridge);
  const capShades = add(Mesh.MergeMeshes(shades, true, true), cap, glossy("clothesShadesMat", "#181a1f", 0.92));
  capShades.rotation.x = Math.PI / 2 - 0.55;
  const capFits = new Map();
  /** The cap dome's middle and radii for a hair style: wide enough for the hair round the brim and over the crown. */
  const fitCap = (style, hair, hairTop) => {
    if (capFits.has(style)) return capFits.get(style);
    const reach = (dir) => Math.max(hair ? depth(hair, CAP_ORIGIN, dir, 0.05) : 0, depth(head, CAP_ORIGIN, dir, 0.05), 0.19);
    const side = Math.max(reach(new Vector3(1, 0, 0)), reach(new Vector3(-1, 0, 0)));
    const front = reach(new Vector3(0, 0, 1));
    const back = reach(new Vector3(0, 0, -1));
    const center = new Vector3(0, CAP_ORIGIN.y, (front - back) / 2);
    const radii = new Vector3(side, Math.max(0.13, hairTop - CAP_ORIGIN.y), (front + back) / 2);
    let grow = 1;
    for (const elevation of [0.3, 0.6, 0.9, 1.2]) {
      for (let k = 0; k < 8; k += 1) {
        const azimuth = (k * Math.PI) / 4;
        const dir = new Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
        const p = dir.scale(reach(dir)).addInPlace(CAP_ORIGIN).subtractInPlace(center);
        grow = Math.max(grow, Math.hypot(p.x / radii.x, p.y / radii.y, p.z / radii.z));
      }
    }
    radii.scaleInPlace(Math.min(grow, 1.18)).addInPlaceFromFloats(0.012, 0.012, 0.012);
    const fit = { center, radii };
    capFits.set(style, fit);
    return fit;
  };
  const showCap = (style, hair, hairTop) => {
    const { center, radii } = fitCap(style, hair, hairTop);
    cap.position.copyFrom(center);
    cap.rotation.x = -0.18;
    capDome.scaling.set(radii.x * 2, radii.y * 2, radii.z * 2);
    capBrim.position.set(0, 0.004, radii.z * 0.9);
    capBrim.scaling.set(radii.x * 1.5, 1, radii.z * 1.3);
    capButton.position.set(0, radii.y, 0);
    const lift = 0.06;
    const across = 0.052;
    const z = radii.z * Math.sqrt(Math.max(0, 1 - (lift / radii.y) ** 2 - (across / radii.x) ** 2));
    capShades.position.set(0, lift, z + 0.008);
  };

  // Alice bands: an arch from ear to ear just outside the hair, with bows and a frill for some.
  const bandNode = new TransformNode("clothesBand", scene);
  bandNode.parent = headNode;
  bandNode.setEnabled(false);
  const band = add(new Mesh("clothesBandArch", scene), bandNode, cloth(SNOW));
  const frill = add(new Mesh("clothesBandFrill", scene), bandNode, cloth(SNOW));
  const bandBows = [0, 1].map((i) => {
    const bow = add(bowMesh(scene, `clothesBandBow${i}`), bandNode, cloth(SNOW));
    bow.rotationQuaternion = new Quaternion();
    return bow;
  });
  const arches = new Map();
  /** Points over the crown, `tilt` forward of straight up and `lift` clear of the hair, smoothed so stray locks don't dent it. */
  const arch = (style, hair, tilt, lift) => {
    const key = `${style}|${tilt}|${lift}`;
    if (arches.has(key)) return arches.get(key);
    const origin = new Vector3(0, 0.02, 0);
    const count = 15;
    const dirs = [];
    const reach = [];
    for (let i = 0; i < count; i += 1) {
      const theta = -1.3 + (2.6 * i) / (count - 1);
      const dir = new Vector3(Math.sin(theta), Math.cos(theta) * Math.cos(tilt), Math.cos(theta) * Math.sin(tilt)).normalize();
      dirs.push(dir);
      reach.push(Math.max(hair ? depth(hair, origin, dir, 0.035) : 0, depth(head, origin, dir, 0.035)));
    }
    const at = (list, i) => list[Math.max(0, Math.min(count - 1, i))];
    const peak = reach.map((_, i) => Math.max(at(reach, i - 1), reach[i], at(reach, i + 1)));
    const points = dirs.map((dir, i) => {
      const r = (at(peak, i - 1) + 2 * peak[i] + at(peak, i + 1)) / 4;
      return { point: origin.add(dir.scale(r + lift)), dir };
    });
    arches.set(key, points);
    return points;
  };
  let bandKey = "";
  const showBand = (id, style, hair) => {
    const look = BANDS[id];
    const key = `${id}|${style}`;
    if (key === bandKey) return;
    bandKey = key;
    const points = arch(style, hair, BAND_TILT, 0.012);
    tubeInto(scene, band, points.map((entry) => entry.point), () => look.radius);
    band.material = cloth(look.color);
    band.setEnabled(true);
    frill.setEnabled(Boolean(look.frill));
    if (look.frill) {
      const edge = arch(style, hair, BAND_TILT + 0.14, 0.018);
      tubeInto(scene, frill, edge.map((entry) => entry.point), (i) => 0.006 + 0.012 * Math.abs(Math.sin(i * 0.55)));
    }
    bandBows.forEach((bow, i) => {
      const spec = look.bows[i];
      bow.setEnabled(Boolean(spec));
      if (!spec) return;
      const [index, scale, color] = spec;
      const { point, dir } = points[index];
      bow.position.copyFrom(point).addInPlace(dir.scale(0.012));
      Quaternion.FromUnitVectorsToRef(new Vector3(0, 0, -1), dir, bow.rotationQuaternion);
      bow.scaling.setAll(scale);
      bow.material = cloth(color);
    });
  };

  // Big ribbon bow: where the hair bow goes, larger, white, with tails.
  const ribbon = add(bowMesh(scene, "clothesRibbon", true), headNode, cloth(SNOW));
  ribbon.rotationQuaternion = new Quaternion();
  ribbon.scaling.setAll(1.45);

  // Necklaces ring the base of the neck and dip in front to a pendant on the chest.
  const necklace = (name, strand, strandMat, pendant, pendantMat, dropMat) => {
    const root = new TransformNode(name, scene);
    root.parent = body;
    root.setEnabled(false);
    const ring = add(strand, root, strandMat);
    ring.rotation.x = 0.5;
    const drop = add(MeshBuilder.CreateCylinder(`${name}Drop`, { height: 1, diameter: 0.006, tessellation: 6 }, scene), root, dropMat);
    const charm = add(pendant, root, pendantMat);
    return {
      root,
      parts: [ring, drop, charm],
      fit(y, neckRadius, pendantY, front) {
        root.position.set(0, y, 0);
        const r = neckRadius + 0.01;
        ring.scaling.set(r * 2, r * 2, r * 2.5);
        const lowY = -Math.sin(0.5) * r * 1.25;
        const lowZ = Math.cos(0.5) * r * 1.25;
        charm.position.set(0, pendantY - y, front + 0.01);
        drop.position.set(0, (lowY + charm.position.y) / 2, (lowZ + charm.position.z) / 2);
        drop.scaling.y = Math.max(0.005, Math.hypot(lowY - charm.position.y, charm.position.z - lowZ));
        drop.rotation.x = -Math.atan2(charm.position.z - lowZ, lowY - charm.position.y);
      },
    };
  };
  const silver = metalMaterial(scene, "clothesSilver", "#d7d9df");
  const heartPieces = [-1, 1].map((side) => {
    const lobe = MeshBuilder.CreateSphere("clothesHeartLobe", { diameter: 0.018, segments: 10 }, scene);
    lobe.position.set(side * 0.0065, 0.004, 0);
    return lobe;
  });
  const heartTip = MeshBuilder.CreateCylinder("clothesHeartTip", { height: 0.02, diameterTop: 0.026, diameterBottom: 0.001, tessellation: 12 }, scene);
  heartTip.position.y = -0.007;
  const heart = Mesh.MergeMeshes([...heartPieces, heartTip], true, true);
  heart.scaling.z = 0.5;
  const gold = metalMaterial(scene, "clothesGold", "#e8c266");
  const locket = necklace(
    "clothesLocket",
    MeshBuilder.CreateTorus("clothesLocketChain", { diameter: 1, thickness: 0.04, tessellation: 32 }, scene),
    silver,
    heart,
    glossy("clothesHeartMat", "#f2dce4", 0.85),
    silver,
  );
  const coin = MeshBuilder.CreateCylinder("clothesGoldCoin", { height: 0.006, diameter: 0.018, tessellation: 16 }, scene);
  coin.rotation.x = Math.PI / 2;
  const goldpendant = necklace(
    "clothesGoldPendant",
    MeshBuilder.CreateTorus("clothesGoldChain", { diameter: 1, thickness: 0.038, tessellation: 32 }, scene),
    gold,
    coin,
    gold,
    gold,
  );
  const pearlPath = [];
  for (let i = 0; i <= 96; i += 1) {
    const a = (i / 96) * Math.PI * 2;
    pearlPath.push(new Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5));
  }
  const pearlMat = glossy("clothesPearlMat", "#fbf6ee", 0.75);
  pearlMat.emissiveColor = new Color3(0.12, 0.11, 0.1);
  const pearls = necklace(
    "clothesPearls",
    MeshBuilder.CreateTube("clothesPearlStrand", { path: pearlPath, radiusFunction: (i) => 0.03 + 0.06 * Math.sin((Math.PI * (i % 4)) / 4), tessellation: 8 }, scene),
    pearlMat,
    MeshBuilder.CreateSphere("clothesPearlDrop", { diameter: 0.022, segments: 12 }, scene),
    pearlMat,
    silver,
  );
  const necklaces = { locket, goldpendant, pearls };

  // Silver wallet chain looping from a front belt loop round to the side of the cargo pants, with a tiny dark heart charm.
  const chain = add(new Mesh("clothesChain", scene), body, silver);
  const chainInner = add(new Mesh("clothesChainInner", scene), body, silver);
  const charmHeart = heart.clone("clothesChainHeart");
  charmHeart.scaling.set(0.95, 0.95, 0.45);
  add(charmHeart, body, glossy("clothesChainHeartMat", "#1f2024", 0.85));

  // Puffed shoulders and a little flared cuff on each arm.
  const puffs = arms.map((arm) => {
    const puff = MeshBuilder.CreateSphere("clothesPuff", { diameter: 1, segments: 16 }, scene);
    puff.scaling.set(0.12, 0.2, 0.12);
    puff.position.y = -0.07;
    const flare = MeshBuilder.CreateCylinder("clothesFlare", { height: 0.1, diameterTop: 0.08, diameterBottom: 0.13, tessellation: 24, cap: Mesh.NO_CAP }, scene);
    flare.position.y = -0.22;
    const edge = MeshBuilder.CreateTorus("clothesFlareEdge", { diameter: 0.13, thickness: 0.012, tessellation: 24 }, scene);
    edge.position.y = -0.27;
    const sleeve = Mesh.MergeMeshes([puff, flare, edge], true, true);
    sleeve.scaling.x = 0.8;
    sleeve.position.x = arm.side * 0.006;
    return add(sleeve, arm.pivot, cloth(SNOW));
  });

  // Lace pants: a white ruffle round each ankle under a pink band.
  const hems = legs.flatMap((leg) => {
    const ruffle = add(
      MeshBuilder.CreateCylinder("clothesHemRuffle", { height: 0.045, diameterTop: 0.072, diameterBottom: 0.112, tessellation: 24, cap: Mesh.NO_CAP }, scene),
      leg.bend,
      cloth(SNOW),
    );
    ruffle.position.y = -0.27;
    const trim = add(MeshBuilder.CreateTorus("clothesHemBand", { diameter: 0.072, thickness: 0.014, tessellation: 24 }, scene), leg.bend, cloth("#f4a7c0"));
    trim.position.y = -0.248;
    return [ruffle, trim];
  });

  // Leg warmers bunch up round the lower shin.
  const knit = cloth("#efe4d0");
  const snow = cloth("#fffdfb");
  const pinkRing = cloth("#f3b6cc");
  const warmerRings = [];
  const slouches = legs.map((leg) => {
    const tube = MeshBuilder.CreateCylinder("clothesSlouch", { height: 0.1, diameterTop: 0.094, diameterBottom: 0.1, tessellation: 20, cap: Mesh.NO_CAP }, scene);
    const rolls = [-0.035, 0.03].map((y) => {
      const roll = MeshBuilder.CreateTorus("clothesSlouchRoll", { diameter: 0.098, thickness: 0.016, tessellation: 20 }, scene);
      roll.position.y = y;
      return roll;
    });
    const slouch = add(Mesh.MergeMeshes([tube, ...rolls], true, true), leg.bend, knit);
    slouch.position.y = -0.225;
    warmerRings.push(
      [-0.04, -0.012, 0.016, 0.042].map((y) => {
        const ring = add(MeshBuilder.CreateTorus("clothesWarmerStripe", { diameter: 0.102, thickness: 0.007, tessellation: 20 }, scene), leg.bend, pinkRing);
        ring.position.y = -0.225 + y;
        ring.setEnabled(false);
        return ring;
      }),
    );
    return slouch;
  });

  // Classic jean shorts details: wrap-around waistband/pockets/fly overlay, brass button, belt loops,
  // and smooth-body mid-thigh cuffed sleeves (blocky and doll legs use blockyBody's shortBand/shortCuff).
  const jeanWaistTex = new DynamicTexture("clothesJeanWaistTex", { width: 512, height: 256 }, scene, true);
  jeanWaistTex.hasAlpha = true;
  paintJeanWaist(jeanWaistTex.getContext(), 512, 256);
  jeanWaistTex.update();
  const jeanWaistMat = fabricMaterial(scene, "clothesJeanWaistMat", "denim");
  jeanWaistMat.diffuseTexture = jeanWaistTex;
  jeanWaistMat.useAlphaFromDiffuseTexture = true;
  jeanWaistMat.diffuseColor = Color3.White();
  jeanWaistMat.backFaceCulling = false;
  jeanWaistMat.twoSidedLighting = true;
  jeanWaistMat.zOffset = -2;
  const jeanWaist = add(new Mesh("clothesJeanWaist", scene), body, jeanWaistMat);
  const jeanButton = add(MeshBuilder.CreateCylinder("clothesJeanButton", { height: 0.008, diameter: 0.024, tessellation: 16 }, scene), body, gold);
  jeanButton.rotation.x = Math.PI / 2;
  const loopMat = cloth("#3c6496");
  const JEAN_LOOP_ANGLES = [0.42, -0.42, 1.38, -1.38, Math.PI];
  const jeanLoops = JEAN_LOOP_ANGLES.map((_, i) => {
    const loop = add(MeshBuilder.CreateBox(`clothesJeanLoop${i}`, { width: 0.011, height: 0.032, depth: 0.008 }, scene), body, loopMat);
    loop.rotationQuaternion = new Quaternion();
    return loop;
  });
  const patternDenim = (name, pattern, uScale, vScale) => {
    const tex = new DynamicTexture(`${name}Tex`, { width: 256, height: 256 }, scene, true);
    paintPattern(tex.getContext(), 256, pattern);
    tex.update();
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.WRAP_ADDRESSMODE;
    tex.uScale = uScale;
    tex.vScale = vScale;
    const mat = fabricMaterial(scene, name, "denim");
    mat.diffuseTexture = tex;
    mat.diffuseColor = Color3.White();
    mat.backFaceCulling = false;
    mat.twoSidedLighting = true;
    return mat;
  };
  const classicDenimMat = patternDenim("clothesClassicDenim", CLASSIC_DENIM, 2, 2);
  const classicCuffMat = patternDenim("clothesClassicDenimCuff", CLASSIC_DENIM_CUFF, 2, 1);
  const smoothShorts = legs.flatMap((leg, i) => {
    const legShape = [
      new Vector3(0.068, 0.02, 0),
      new Vector3(0.0705, 0, 0),
      new Vector3(0.0685, -0.08, 0),
      new Vector3(0.063, CLASSIC_SHORT_DROP, 0),
    ];
    const cuffShape = [
      new Vector3(0.064, CLASSIC_SHORT_DROP + 0.032, 0),
      new Vector3(0.0685, CLASSIC_SHORT_DROP + 0.026, 0),
      new Vector3(0.068, CLASSIC_SHORT_DROP - 0.004, 0),
      new Vector3(0.065, CLASSIC_SHORT_DROP - 0.009, 0),
    ];
    const sleeve = add(MeshBuilder.CreateLathe(`clothesJeanLeg${i}`, { shape: legShape, tessellation: 24, sideOrientation: Mesh.DOUBLESIDE }, scene), leg.pivot, classicDenimMat);
    const cuff = add(MeshBuilder.CreateLathe(`clothesJeanCuff${i}`, { shape: cuffShape, tessellation: 24, sideOrientation: Mesh.DOUBLESIDE }, scene), leg.pivot, classicCuffMat);
    keep.push(sleeve, cuff);
    return [sleeve, cuff];
  });
  let jeanWaistKey = "";
  const fitJeanWaist = (hip, torso, pantsTop, section, power, hipHalfWidth, hipDepth) => {
    const yTop = hip + (pantsTop + 0.004) * torso;
    const yBottom = hip + (pantsTop - 0.142) * torso;
    const key = `${hip.toFixed(3)}|${torso.toFixed(3)}|${pantsTop.toFixed(3)}|${power}|${(hipHalfWidth ?? 0).toFixed(3)}|${(hipDepth ?? 0).toFixed(3)}`;
    const sample = (y, angle) => {
      const at = section(y);
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      let hw = at.halfWidth;
      let reach = c >= 0 ? at.front : at.back;
      if (hipDepth && hipHalfWidth) {
        const below = Math.max(0, Math.min(1, (hip + 0.055 * torso - y) / (0.045 * torso)));
        hw = Math.max(hw, at.halfWidth + (hipHalfWidth * 1.03 - at.halfWidth) * below);
        reach = Math.max(reach, reach + (hipDepth * 1.04 - reach) * below);
      }
      const exp = 2 / power;
      const out = 0.0055;
      const x = (hw + out) * signPow(s, exp);
      const z = (reach + out) * signPow(c, exp);
      return { x, z, nx: x / Math.max(1e-4, hw + out), nz: z / Math.max(1e-4, reach + out) };
    };
    if (key !== jeanWaistKey) {
      jeanWaistKey = key;
      const rows = 6;
      const cols = 44;
      const positions = [];
      const uvs = [];
      const indices = [];
      for (let j = 0; j <= rows; j += 1) {
        const v = j / rows;
        const y = yBottom + (yTop - yBottom) * v;
        for (let i = 0; i <= cols; i += 1) {
          const share = i / cols;
          const angle = Math.PI - 2 * Math.PI * share;
          const p = sample(y, angle);
          positions.push(p.x, y, p.z);
          uvs.push(share, v);
        }
      }
      const stride = cols + 1;
      for (let j = 0; j < rows; j += 1) {
        for (let i = 0; i < cols; i += 1) {
          const a = j * stride + i;
          indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
        }
      }
      const normals = new Float32Array(positions.length);
      VertexData.ComputeNormals(positions, indices, normals);
      const data = new VertexData();
      data.positions = positions;
      data.normals = normals;
      data.uvs = uvs;
      data.indices = indices;
      data.applyToMesh(jeanWaist, true);
      jeanWaist.refreshBoundingInfo();
    }
    const bandY = yTop - 0.017 * torso;
    const front = sample(bandY, 0);
    jeanButton.position.set(0, bandY, front.z + 0.003);
    jeanLoops.forEach((loop, i) => {
      const p = sample(bandY, JEAN_LOOP_ANGLES[i]);
      const dir = new Vector3(p.nx, 0, p.nz).normalize();
      loop.position.set(p.x + dir.x * 0.0025, bandY, p.z + dir.z * 0.0025);
      loop.scaling.set(1, Math.max(0.85, torso), 1);
      Quaternion.FromUnitVectorsToRef(new Vector3(0, 0, 1), dir, loop.rotationQuaternion);
    });
  };

  const hats = { sagecap: [cap, capDome, capBrim, capButton, capShades], ribbon: [ribbon] };

  return {
    meshes,
    keep,
    /**
     * Shows the pieces in `clothes` on top of `outfit` (already dressed by wearClothes). `hair` is the
     * hair mesh on now (style `hairStyle`), `headFree` false while a costume hat or a hood covers the head,
     * and `bowAt`/`bowTurn` where the hair bow sits. Returns whether the hair bow and headband should hide.
     */
    apply(clothes, outfit, { hairStyle, hair, hairTop, headFree, bowAt, bowTurn, top, hip, neck, neckRadius, section, hipHalfWidth, hipDepth, power = 2.6, pantsTop = 0.07, blockyLegs = false }) {
      const hat = headFree ? wornIn(clothes, "hat")?.id : null;
      for (const [id, parts] of Object.entries(hats)) for (const part of parts) part.setEnabled(id === hat);
      if (hat === "sagecap") showCap(hairStyle, hair, hairTop);
      if (hat === "ribbon") {
        ribbon.position.copyFrom(bowAt);
        ribbon.rotationQuaternion.copyFrom(bowTurn);
      }
      bandNode.setEnabled(Boolean(BANDS[hat]));
      if (BANDS[hat]) showBand(hat, hairStyle, hair);

      const torso = (top - hip) / 0.4;
      const neckId = wornIn(clothes, "neck")?.id;
      for (const [id, entry] of Object.entries(necklaces)) {
        const on = id === neckId;
        entry.root.setEnabled(on);
        for (const part of entry.parts) part.setEnabled(on);
        if (on) {
          const pendantY = neck - 0.08 * torso;
          entry.fit(neck + 0.004 * torso, neckRadius, pendantY, section(pendantY).front);
        }
      }

      const hasChain = Boolean(outfit.chain);
      chain.setEnabled(hasChain);
      chainInner.setEnabled(hasChain);
      charmHeart.setEnabled(hasChain);
      if (hasChain) {
        const baggy = outfit.baggy ? 1.1 : 1;
        const makeLoop = (drop, outExtra) => {
          const points = [];
          for (let i = 0; i <= 14; i += 1) {
            const u = i / 14;
            const angle = 0.42 + u * 1.25;
            const y = hip + (0.045 - drop * Math.sin(Math.PI * u)) * torso;
            const at = section(Math.max(y, hip + 0.02 * torso));
            const hw = Math.max(at.halfWidth, (hipHalfWidth ?? 0) * baggy);
            const hd = Math.max(at.front, (hipDepth ?? 0) * baggy);
            const out = 0.016 + outExtra * Math.sin(Math.PI * u);
            const c = Math.cos(angle);
            const reach = c >= 0 ? hd : Math.max(at.back, hd);
            // Left hip in viewer space (-x is viewer's right / avatar's left in this rig).
            points.push(new Vector3(-(hw + out) * signPow(Math.sin(angle), 2 / 2.6), y, (reach + out) * signPow(c, 2 / 2.6)));
          }
          return points;
        };
        const outer = makeLoop(0.2, 0.04);
        const inner = makeLoop(0.125, 0.026);
        tubeInto(scene, chain, outer, (i) => (i % 2 === 0 ? 0.0026 : 0.0044));
        tubeInto(scene, chainInner, inner, (i) => (i % 2 === 0 ? 0.0022 : 0.0036));
        const anchor = outer[1];
        charmHeart.position.set(anchor.x - 0.004, anchor.y - 0.022 * torso, anchor.z + 0.008);
      }
      for (const sleeve of puffs) {
        sleeve.setEnabled(Boolean(outfit.puff));
        if (outfit.puff) sleeve.material = cloth(outfit.puff);
      }
      for (const part of hems) part.setEnabled(Boolean(outfit.hem));
      const striped = Boolean(outfit.warmer);
      for (const slouch of slouches) {
        slouch.setEnabled(Boolean(outfit.slouch));
        slouch.position.y = striped ? -0.32 : -0.225;
        if (outfit.slouch) slouch.material = striped ? snow : knit;
      }
      warmerRings.flat().forEach((ring, i) => {
        ring.setEnabled(Boolean(outfit.slouch) && striped);
        if (striped) ring.position.y = -0.32 + [-0.04, -0.012, 0.016, 0.042][i % 4];
      });
      const hasJeans = Boolean(outfit.jeanShorts) && !outfit.skirt;
      jeanWaist.setEnabled(hasJeans);
      jeanButton.setEnabled(hasJeans);
      for (const loop of jeanLoops) loop.setEnabled(hasJeans);
      if (hasJeans) fitJeanWaist(hip, torso, pantsTop, section, power, hipHalfWidth, hipDepth);
      const showSmoothShorts = hasJeans && !blockyLegs;
      for (const part of smoothShorts) part.setEnabled(showSmoothShorts);
      return { hidesBow: hat === "sagecap" || hat === "ribbon", hidesBand: hat === "sagecap" };
    },
  };
}

/** Paints transparent waistband, fly, front scoop pockets, rivets, and back patch pockets for classic jean shorts. */
function paintJeanWaist(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const X = (v) => v * w;
  const Y = (v) => v * h;
  const stitch = "rgba(242, 192, 92, 0.94)";
  const seam = "rgba(22, 42, 72, 0.52)";
  const dash = [8, 5];

  // Slightly richer indigo waistband at the top with a crisp bottom seam shadow.
  ctx.fillStyle = "rgba(26, 48, 82, 0.24)";
  ctx.fillRect(0, 0, w, Y(0.24));
  ctx.fillStyle = "rgba(18, 34, 60, 0.34)";
  ctx.fillRect(0, Y(0.235), w, Y(0.022));

  // Double amber topstitching along the waistband.
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2.6;
  ctx.setLineDash(dash);
  for (const vy of [0.055, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(0, Y(vy));
    ctx.lineTo(w, Y(vy));
    ctx.stroke();
  }

  // Side seams (u = 0.25 and u = 0.75).
  ctx.setLineDash([]);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 3;
  for (const vx of [0.25, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(X(vx), Y(0.24));
    ctx.lineTo(X(vx), h);
    ctx.stroke();
  }
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  for (const vx of [0.242, 0.758]) {
    ctx.beginPath();
    ctx.moveTo(X(vx), Y(0.24));
    ctx.lineTo(X(vx), h);
    ctx.stroke();
  }

  // Front fly seam and classic J-stitch (center front u = 0.5).
  ctx.setLineDash([]);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(X(0.5), Y(0.24));
  ctx.lineTo(X(0.5), Y(0.8));
  ctx.stroke();
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2.4;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(X(0.472), Y(0.24));
  ctx.lineTo(X(0.472), Y(0.68));
  ctx.quadraticCurveTo(X(0.472), Y(0.79), X(0.5), Y(0.79));
  ctx.stroke();

  // Front scoop pockets, coin pocket, and tiny copper-brass rivets.
  for (const side of [-1, 1]) {
    const inner = 0.5 + side * 0.085;
    const outer = 0.5 + side * 0.235;
    const mid = 0.5 + side * 0.135;
    ctx.setLineDash([]);
    ctx.strokeStyle = seam;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(X(inner), Y(0.245));
    ctx.quadraticCurveTo(X(mid), Y(0.5), X(outer), Y(0.47));
    ctx.stroke();
    ctx.strokeStyle = stitch;
    ctx.lineWidth = 2.2;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(X(inner - side * 0.008), Y(0.245));
    ctx.quadraticCurveTo(X(mid - side * 0.006), Y(0.545), X(outer), Y(0.515));
    ctx.stroke();
    // Tiny rivets at pocket corners.
    ctx.setLineDash([]);
    ctx.fillStyle = "#d9a24c";
    for (const [rx, ry] of [
      [inner, 0.275],
      [outer - side * 0.01, 0.47],
    ]) {
      ctx.beginPath();
      ctx.arc(X(rx), Y(ry), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Right-side coin pocket.
  ctx.strokeStyle = seam;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(X(0.32), Y(0.355));
  ctx.lineTo(X(0.378), Y(0.345));
  ctx.stroke();
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(X(0.322), Y(0.348), X(0.054), Y(0.1));

  // Back V-yoke seam (center back wraps u = 0 / u = 1).
  ctx.setLineDash([]);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, Y(0.39));
  ctx.lineTo(X(0.25), Y(0.29));
  ctx.moveTo(w, Y(0.39));
  ctx.lineTo(X(0.75), Y(0.29));
  ctx.stroke();
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(0, Y(0.365));
  ctx.lineTo(X(0.25), Y(0.268));
  ctx.moveTo(w, Y(0.365));
  ctx.lineTo(X(0.75), Y(0.268));
  ctx.stroke();

  // Two classic 5-sided back patch pockets with arched decorative stitching.
  for (const [left, right] of [
    [0.045, 0.195],
    [0.805, 0.955],
  ]) {
    const mid = (left + right) / 2;
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(28, 52, 88, 0.16)";
    ctx.beginPath();
    ctx.moveTo(X(left), Y(0.41));
    ctx.lineTo(X(right), Y(0.41));
    ctx.lineTo(X(right - 0.008), Y(0.76));
    ctx.lineTo(X(mid), Y(0.86));
    ctx.lineTo(X(left + 0.008), Y(0.76));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = seam;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = stitch;
    ctx.lineWidth = 2;
    ctx.setLineDash(dash);
    ctx.stroke();
    // Classic arched stitch across the back pocket.
    ctx.beginPath();
    ctx.moveTo(X(left + 0.01), Y(0.56));
    ctx.quadraticCurveTo(X((left + mid) / 2), Y(0.49), X(mid), Y(0.59));
    ctx.quadraticCurveTo(X((mid + right) / 2), Y(0.49), X(right - 0.01), Y(0.56));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
