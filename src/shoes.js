import { Mesh, MeshBuilder, TransformNode, VertexBuffer, VertexData } from "@babylonjs/core";
import { roundedBox, smoothNormals, smoothstep } from "./geometry.js";
import { t } from "./i18n.js";

// Foot space: the ankle at 0 on the knee's shin, the ground FOOT_DROP below it, toes toward +z.
const ANKLE = -0.31;
export const FOOT_DROP = 0.06;
const GROUND = -FOOT_DROP;
const HEEL = -0.058;
const TOE = 0.138;
const MIDDLE = (HEEL + TOE) / 2;
const DARK_SOLE = "#2a2024";

/**
 * Shoe shapes an outfit picks with `shoe`. `sole` and `trim` (laces, strap, fur cuff) are a hex,
 * "upper" for the shoe's own color, or "dark" for a darker shade of it. `socks` styles show an
 * outfit's ankle socks; `low` ones show the top of the foot.
 */
export const SHOE_STYLES = [
  { id: "sneaker", label: t("shoe.sneaker"), sole: "#f7f4ee", trim: "#f7f4ee", socks: true },
  { id: "skate", label: t("shoe.skate"), sole: "#f7f4ee", trim: "#1d1a22", socks: true },
  { id: "chunky", label: t("shoe.chunky"), sole: "#1c1a1e", trim: "#3b3a40" },
  { id: "boot", label: t("shoe.boot"), sole: "dark", trim: "#f2e8d8" },
  { id: "maryjane", label: t("shoe.maryjane"), sole: "dark", trim: "upper", socks: true, low: true },
  { id: "loafer", label: t("shoe.loafer"), sole: "dark", trim: "dark", socks: true, low: true },
];

function darker(pattern) {
  if (typeof pattern !== "string" || !pattern.startsWith("#")) return DARK_SOLE;
  const value = Number.parseInt(pattern.slice(1), 16);
  return `#${[16, 8, 0].map((shift) => Math.round(((value >> shift) & 255) * 0.55).toString(16).padStart(2, "0")).join("")}`;
}

/** What `outfit` wears on its feet: the shape, the upper, sole, and trim fabrics, and ankle socks if any. */
export function shoeFor(outfit) {
  const style = SHOE_STYLES.find((entry) => entry.id === outfit.shoe) ?? SHOE_STYLES[0];
  const upper = outfit.shoes ?? DARK_SOLE;
  const tone = (value) => (value === "upper" ? upper : value === "dark" ? darker(upper) : value);
  return {
    style: style.id,
    upper,
    sole: outfit.sole ?? tone(style.sole),
    trim: outfit.trim ?? tone(style.trim),
    socks: style.socks ? (outfit.socks ?? null) : null,
    low: Boolean(style.low),
    leg: outfit.shin ?? "skin",
    mark: outfit.mark ?? null,
    markColor: outfit.markColor ?? "#e10600",
  };
}

/** A flat five-point star in the YZ plane, point up, for a side badge. */
function starGeometry() {
  const data = new VertexData();
  const positions = [0, 0, 0];
  const indices = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? 0.007 : 0.016;
    positions.push(0, Math.cos(angle) * radius, Math.sin(angle) * radius);
    indices.push(0, i + 1, (i + 1) % 10 + 1);
  }
  data.positions = positions;
  data.indices = indices;
  data.normals = new Array(positions.length / 3).fill(0).flatMap(() => [1, 0, 0]);
  data.uvs = new Array(positions.length / 3).fill(0).flatMap(() => [0.5, 0.5]);
  return data;
}

const bake = (mesh, x, y, z, tilt = 0, roll = 0) => {
  mesh.position.set(x, y, z);
  mesh.rotation.set(tilt, 0, roll);
  mesh.bakeCurrentTransformIntoVertices();
  return mesh;
};

/** Narrows the heel and toe like a foot and, above `floor`, slopes the top down to `toe` of its height at the tip. */
function shapeFoot(mesh, { floor = null, toe = 1, pinch = 0.12 } = {}) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  for (let i = 0; i < positions.length; i += 3) {
    const u = Math.min(1, Math.max(0, (positions[i + 2] - HEEL) / (TOE - HEEL)));
    positions[i] *= u < 0.62 ? 1 - 0.14 * (1 - u / 0.62) ** 2 : 1 - pinch * ((u - 0.62) / 0.38) ** 2;
    if (floor !== null && positions[i + 1] > floor) {
      positions[i + 1] = floor + (positions[i + 1] - floor) * (1 - (1 - toe) * smoothstep(0.3, 1, u));
    }
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, positions);
  smoothNormals(mesh);
  return mesh;
}

/** Height of a `shapeFoot` top at `u` of the way from heel to toe. */
const topAt = (floor, height, toe, u) => floor + height * (1 - (1 - toe) * smoothstep(0.3, 1, u));
const zAt = (u) => HEEL + u * (TOE - HEEL);

function block(scene, w, h, d, r, segments = 6) {
  return roundedBox(scene, "shoePiece", { width: w, height: h, depth: d, radius: Math.min(r, h / 2 - 0.0005, w / 2 - 0.0005), segments });
}

function sole(scene, h, { w = 0.096, d = 0.204, pinch = 0.1 } = {}) {
  return shapeFoot(bake(block(scene, w, h, d, 0.008), 0, GROUND + h / 2, MIDDLE), { pinch });
}

function heelBlock(scene, h) {
  return bake(block(scene, 0.066, h, 0.048, 0.006, 3), 0, GROUND + h / 2, HEEL + 0.03);
}

/** The shoe body over the foot, its bottom at `floor`, the toe end `tilt` lower than the heel end. */
function upperFoot(scene, { w, h, floor, toe, r, pinch = 0.12, tilt = 0 }) {
  const mesh = shapeFoot(bake(block(scene, w, h, TOE - HEEL - 0.012, r), 0, floor + h / 2, MIDDLE), { floor, toe, pinch });
  if (tilt) bake(mesh, 0, 0, 0, tilt);
  return mesh;
}

function tube(scene, top, bottom, h, y, z = -0.006) {
  return bake(MeshBuilder.CreateCylinder("shoeTube", { height: h, diameterTop: top, diameterBottom: bottom, tessellation: 24 }, scene), 0, y, z);
}

function ring(scene, diameter, thickness, y, z = -0.006) {
  return bake(MeshBuilder.CreateTorus("shoeRing", { diameter, thickness, tessellation: 24 }, scene), 0, y, z);
}

/** Bars across the instep at `us` of the way to the toe, lying on a `shapeFoot` top. */
function bars(scene, { floor, h, toe, us, w = 0.044, thick = 0.007, d = 0.011, lift = 0.0015 }) {
  return us.map((u) => {
    const y = topAt(floor, h, toe, u);
    const slope = (topAt(floor, h, toe, u + 0.02) - topAt(floor, h, toe, u - 0.02)) / (zAt(u + 0.02) - zAt(u - 0.02));
    return bake(block(scene, w, thick, d, 0.003, 2), 0, y + lift - thick * 0.3, zAt(u), Math.atan(-slope));
  });
}

const merge = (meshes) => {
  const mesh = Mesh.MergeMeshes(meshes, true, true);
  const data = VertexData.ExtractFromMesh(mesh);
  mesh.dispose();
  return data;
};

/** Upper, sole, and trim pieces for one style, in foot space. */
const STYLE_BUILDERS = {
  sneaker(scene) {
    const floor = GROUND + 0.018;
    const shape = { w: 0.088, h: 0.06, floor, toe: 0.5, r: 0.028 };
    const tongue = bake(block(scene, 0.042, 0.032, 0.012, 0.005, 2), 0, 0.018, 0.032, -0.45);
    const tab = bake(block(scene, 0.03, 0.034, 0.012, 0.005, 2), 0, 0.006, HEEL + 0.002);
    return {
      upper: [upperFoot(scene, shape), tube(scene, 0.07, 0.074, 0.03, 0.012, -0.012), tongue],
      sole: [sole(scene, 0.026, { w: 0.098 })],
      trim: [...bars(scene, { ...shape, us: [0.38, 0.47, 0.56] }), tab],
    };
  },
  skate(scene) {
    const floor = GROUND + 0.016;
    return {
      upper: [upperFoot(scene, { w: 0.088, h: 0.052, floor, toe: 0.55, r: 0.026 }), tube(scene, 0.068, 0.072, 0.02, 0.002, -0.012)],
      sole: [sole(scene, 0.022)],
      trim: [shapeFoot(bake(block(scene, 0.0995, 0.0045, 0.2075, 0.002, 3), 0, GROUND + 0.016, MIDDLE), { pinch: 0.1 })],
    };
  },
  chunky(scene) {
    const floor = GROUND + 0.028;
    const laces = [0.018, 0.036, 0.054, 0.072].map((y, i) => bake(block(scene, 0.03, 0.006, 0.007, 0.002, 2), 0, y, 0.039, 0, i % 2 ? 0.45 : -0.45));
    return {
      upper: [upperFoot(scene, { w: 0.092, h: 0.06, floor, toe: 0.6, r: 0.028 }), tube(scene, 0.084, 0.088, 0.1, 0.05)],
      sole: [sole(scene, 0.034, { w: 0.102, d: 0.212, pinch: 0.08 })],
      trim: [ring(scene, 0.086, 0.012, 0.098), ...laces],
    };
  },
  boot(scene) {
    const floor = GROUND + 0.01;
    return {
      upper: [upperFoot(scene, { w: 0.096, h: 0.07, floor, toe: 0.62, r: 0.034, pinch: 0.06 }), tube(scene, 0.094, 0.098, 0.09, 0.035)],
      sole: [sole(scene, 0.014, { w: 0.1, d: 0.206, pinch: 0.06 })],
      trim: [ring(scene, 0.096, 0.026, 0.082), shapeFoot(bake(block(scene, 0.1, 0.006, 0.208, 0.003, 3), 0, GROUND + 0.014, MIDDLE), { pinch: 0.06 })],
    };
  },
  maryjane(scene) {
    const floor = GROUND + 0.017;
    const shape = { w: 0.084, h: 0.036, floor, toe: 0.8, r: 0.017, tilt: 0.08 };
    const strap = bars(scene, { ...shape, us: [0.36], w: 0.09, thick: 0.008, d: 0.016, lift: 0.004 });
    const button = bake(MeshBuilder.CreateSphere("shoeButton", { diameter: 0.012, segments: 6 }, scene), 0.045, topAt(floor, shape.h, shape.toe, 0.36) - 0.004, zAt(0.36));
    return {
      upper: [upperFoot(scene, shape)],
      sole: [sole(scene, 0.012, { w: 0.09, d: 0.196 }), heelBlock(scene, 0.024)],
      trim: [...strap, button],
    };
  },
  loafer(scene) {
    const floor = GROUND + 0.019;
    const shape = { w: 0.086, h: 0.042, floor, toe: 0.72, r: 0.019, pinch: 0.16, tilt: 0.09 };
    return {
      upper: [upperFoot(scene, shape)],
      sole: [sole(scene, 0.012, { w: 0.09, d: 0.198, pinch: 0.14 }), heelBlock(scene, 0.027)],
      trim: bars(scene, { ...shape, us: [0.5], w: 0.062, thick: 0.009, d: 0.022, lift: 0.003 }),
    };
  },
};

const styleData = new Map();
let footData = null;

function dataFor(scene, style) {
  if (!styleData.has(style)) {
    const pieces = STYLE_BUILDERS[style](scene);
    styleData.set(style, { upper: merge(pieces.upper), sole: merge(pieces.sole), trim: merge(pieces.trim) });
  }
  return styleData.get(style);
}

/** The top of the foot that shows in low shoes, and an ankle sock with a rolled cuff. */
function footPieces(scene) {
  if (!footData) {
    const instep = shapeFoot(bake(block(scene, 0.07, 0.05, 0.14, 0.022), 0, -0.02, 0.03), { floor: -0.045, toe: 0.35 });
    footData = {
      instep: merge([instep]),
      sock: merge([tube(scene, 0.064, 0.068, 0.05, 0.012, -0.004), ring(scene, 0.066, 0.014, 0.036, -0.004)]),
    };
  }
  return footData;
}

/**
 * One foot hung off a knee (`parent`) at the ankle. `meshes[0]` is the shoe's upper; `wear` swaps the
 * shape and fabrics for `shoeFor(outfit)`; `fit(k)` keeps the shoe's proportions on a build whose legs
 * are stretched `k` times less across than along, with the sole still on the ground.
 */
export function buildFoot(scene, name, parent) {
  const node = new TransformNode(`${name}Foot`, scene);
  node.parent = parent;
  node.position.y = ANKLE;
  const make = (suffix) => {
    const mesh = new Mesh(`${name}${suffix}`, scene);
    mesh.parent = node;
    mesh.isPickable = false;
    return mesh;
  };
  const upper = make("");
  const soleMesh = make("Sole");
  const trim = make("Trim");
  const instep = make("Instep");
  const sock = make("Sock");
  const shared = footPieces(scene);
  shared.instep.applyToMesh(instep, true);
  shared.sock.applyToMesh(sock, true);
  instep.setEnabled(false);
  sock.setEnabled(false);
  const star = make("Star");
  star.setEnabled(false);
  starGeometry().applyToMesh(star, true);
  const outward = name.includes("leg-1") ? -1 : 1;
  star.scaling.x = outward;
  star.position.set(outward * 0.05, 0.02, 0.03);
  let worn = null;
  const shape = (style) => {
    if (style === worn) return;
    worn = style;
    const data = dataFor(scene, style);
    data.upper.applyToMesh(upper, true);
    data.sole.applyToMesh(soleMesh, true);
    data.trim.applyToMesh(trim, true);
  };
  shape(SHOE_STYLES[0].id);
  return {
    node,
    meshes: [upper, soleMesh, trim, instep, sock],
    wear(shoe, materialFor) {
      shape(shoe.style);
      upper.material = materialFor(shoe.upper, 1, "shoe");
      soleMesh.material = materialFor(shoe.sole, 1, "shoe");
      trim.material = materialFor(shoe.trim, 1, shoe.style === "boot" ? "cloth" : "shoe");
      instep.setEnabled(shoe.low);
      if (shoe.low) instep.material = materialFor(shoe.socks ?? shoe.leg);
      sock.setEnabled(Boolean(shoe.socks));
      if (shoe.socks) sock.material = materialFor(shoe.socks);
      star.setEnabled(shoe.mark === "star");
      if (shoe.mark === "star") star.material = materialFor(shoe.markColor);
    },
    fit(k) {
      node.scaling.y = k;
      node.position.y = ANKLE - FOOT_DROP * (1 - k);
    },
  };
}

/** A side view of a shoe style for picker tiles, toes to the right. */
export function drawShoePicture(ctx, w, h, shoe, fill) {
  const X = (value) => value * w;
  const Y = (value) => value * h;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.strokeStyle = "rgba(40, 25, 30, 0.35)";
  const paint = (pattern) => {
    ctx.fillStyle = fill(pattern);
    ctx.fill();
    ctx.stroke();
  };
  const low = shoe.low;
  const shaft = shoe.style === "boot" || shoe.style === "chunky";
  const soleH = { sneaker: 0.11, skate: 0.09, chunky: 0.14, boot: 0.06, maryjane: 0.05, loafer: 0.05 }[shoe.style];
  const ground = 0.86;
  const top = ground - soleH;
  if (shoe.socks || low) {
    ctx.beginPath();
    ctx.roundRect(X(0.2), Y(low ? 0.3 : 0.18), X(0.22), Y(low ? 0.4 : 0.5), X(0.04));
    paint(shoe.socks ?? shoe.leg);
  }
  ctx.beginPath();
  if (shaft) {
    ctx.moveTo(X(0.16), Y(top));
    ctx.lineTo(X(0.16), Y(shoe.style === "boot" ? 0.22 : 0.16));
    ctx.lineTo(X(0.46), Y(shoe.style === "boot" ? 0.22 : 0.16));
    ctx.lineTo(X(0.48), Y(0.5));
    ctx.quadraticCurveTo(X(0.9), Y(0.5), X(0.9), Y(top));
  } else {
    const collar = low ? 0.58 : shoe.style === "sneaker" ? 0.34 : 0.42;
    ctx.moveTo(X(0.12), Y(top));
    ctx.lineTo(X(0.13), Y(collar));
    ctx.quadraticCurveTo(X(0.3), Y(collar + 0.06), X(0.46), Y(low ? 0.62 : collar + 0.04));
    ctx.quadraticCurveTo(X(0.9), Y(low ? 0.6 : 0.5), X(0.9), Y(top));
  }
  ctx.closePath();
  paint(shoe.upper);
  ctx.beginPath();
  ctx.roundRect(X(0.1), Y(top), X(0.82), Y(soleH), X(0.03));
  paint(shoe.sole);
  if (low) {
    ctx.beginPath();
    ctx.roundRect(X(0.12), Y(ground - 0.01), X(0.16), Y(0.07), X(0.01));
    paint(shoe.sole);
  }
  ctx.fillStyle = fill(shoe.trim);
  if (shoe.style === "sneaker") {
    for (const x of [0.5, 0.58, 0.66]) ctx.fillRect(X(x), Y(0.46 + (x - 0.5) * 0.25), X(0.04), Y(0.05));
  } else if (shoe.style === "skate") {
    ctx.fillRect(X(0.1), Y(top + soleH * 0.35), X(0.82), Y(0.022));
  } else if (shoe.style === "chunky") {
    for (const y of [0.22, 0.3, 0.38]) ctx.fillRect(X(0.4), Y(y), X(0.08), Y(0.035));
  } else if (shoe.style === "boot") {
    ctx.beginPath();
    ctx.roundRect(X(0.12), Y(0.15), X(0.38), Y(0.12), X(0.05));
    ctx.fill();
  } else if (shoe.style === "maryjane") {
    ctx.fillRect(X(0.36), Y(0.58), X(0.08), Y(0.06));
  } else if (shoe.style === "loafer") {
    ctx.fillRect(X(0.5), Y(0.6), X(0.14), Y(0.045));
  }
  ctx.restore();
}
