import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  Texture,
  TransformNode,
  Vector4,
} from "@babylonjs/core";
import { buildFleetCar, CAR_TYPES } from "./cityCars.js";
import { HOUSE_GARAGE } from "./cityGarageCarts.js";
import { treeMesh } from "./cityTrees.js";

/** One material per color, glow, and see-through amount, shared by every city prop. */
export function createMaterials(scene) {
  const cache = new Map();
  const windows = new Map();
  return {
    get(hex, glow = 0, alpha = 1) {
      const key = `${hex}|${glow}|${alpha}`;
      let material = cache.get(key);
      if (!material) {
        material = new StandardMaterial(`city-${key}`, scene);
        material.diffuseColor = Color3.FromHexString(hex);
        material.emissiveColor = material.diffuseColor.scale(glow);
        material.specularColor = new Color3(0.08, 0.08, 0.08);
        material.fogEnabled = false;
        if (alpha < 1) {
          material.alpha = alpha;
          material.backFaceCulling = false;
        }
        cache.set(key, material);
      }
      return material;
    },
    /** A wall with one window in each tile. Boxes repeat it with their face UVs. */
    windows(id, wall, trim, glass) {
      let material = windows.get(id);
      if (material) return material;
      const texture = new DynamicTexture(`city-win-${id}`, { width: 128, height: 128 }, scene, true);
      const ctx = texture.getContext();
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = trim;
      ctx.fillRect(22, 24, 84, 82);
      ctx.fillStyle = glass;
      ctx.fillRect(28, 30, 72, 70);
      ctx.fillStyle = "rgba(255,255,255,0.38)";
      ctx.fillRect(33, 35, 20, 60);
      ctx.fillStyle = trim;
      ctx.fillRect(62, 30, 4, 70);
      texture.update();
      texture.wrapU = Texture.WRAP_ADDRESSMODE;
      texture.wrapV = Texture.WRAP_ADDRESSMODE;
      material = new StandardMaterial(`city-win-mat-${id}`, scene);
      material.diffuseTexture = texture;
      material.emissiveColor = new Color3(0.14, 0.14, 0.14);
      material.specularColor = new Color3(0.06, 0.06, 0.06);
      material.fogEnabled = false;
      windows.set(id, material);
      return material;
    },
  };
}

/** Shape helpers that place meshes in a parent's frame. `y` is the center of the shape. */
export function createKit(scene, parent, mats) {
  const add = (mesh, x, y, z, hex, o = {}) => {
    mesh.parent = parent;
    mesh.position.set(x, y, z);
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rz) mesh.rotation.z = o.rz;
    if (o.sx) mesh.scaling.x = o.sx;
    if (o.sy) mesh.scaling.y = o.sy;
    if (o.sz) mesh.scaling.z = o.sz;
    mesh.material = o.material ?? mats.get(hex, o.glow ?? 0, o.alpha ?? 1);
    mesh.isPickable = false;
    return mesh;
  };
  const kit = {
    parent,
    mats,
    box: (w, h, d, x, y, z, hex, o) =>
      add(MeshBuilder.CreateBox("city-box", { width: w, height: h, depth: d }, scene), x, y, z, hex, o),
    cyl: (top, bottom, h, x, y, z, hex, o) =>
      add(
        MeshBuilder.CreateCylinder("city-cyl", { diameterTop: top, diameterBottom: bottom, height: h, tessellation: o?.tess ?? 14 }, scene),
        x, y, z, hex, o,
      ),
    ball: (diameter, x, y, z, hex, o) =>
      add(MeshBuilder.CreateSphere("city-ball", { diameter, segments: o?.seg ?? 10 }, scene), x, y, z, hex, o),
    ring: (diameter, thickness, x, y, z, hex, o) =>
      add(MeshBuilder.CreateTorus("city-ring", { diameter, thickness, tessellation: 24 }, scene), x, y, z, hex, o),
    /** A gable roof along x: `depth` wide at its base, `height` tall, sitting on `baseY`. */
    prism(width, depth, height, baseY, z, hex, o = {}) {
      const r = depth / Math.sqrt(3);
      const sx = height / (1.5 * r);
      const mesh = kit.cyl(r * 2, r * 2, width, o.x ?? 0, baseY + (r / 2) * sx, z, hex, { ...o, tess: 3, rz: Math.PI / 2 });
      mesh.scaling.x = sx;
      return mesh;
    },
    /** A wall of repeating windows, about one tile every `cell` meters. */
    windowBox(w, h, d, x, y, z, material, cell = 3.2) {
      const across = Math.max(1, Math.round(w / cell));
      const deep = Math.max(1, Math.round(d / cell));
      const rows = Math.max(1, Math.round(h / cell));
      const plain = new Vector4(0, 0, 0.04, 0.04);
      const faceUV = [
        new Vector4(0, 0, across, rows),
        new Vector4(0, 0, across, rows),
        new Vector4(0, 0, deep, rows),
        new Vector4(0, 0, deep, rows),
        plain,
        plain,
      ];
      const mesh = MeshBuilder.CreateBox("city-wall", { width: w, height: h, depth: d, faceUV, wrap: true }, scene);
      return add(mesh, x, y, z, null, { material });
    },
    /** A leafy tree. `crown` leans its leaves toward a color. Sizes match the old blob trees. */
    tree(x, z, size = 1, crown = null) {
      return grow("oak", x, z, size * 0.8, crown);
    },
    pine(x, z, size = 1) {
      return grow("pine", x, z, size * 0.65);
    },
    palm(x, z, size = 1) {
      return grow("palm", x, z, size * 0.88, null, 4);
    },
    cherry(x, z, size = 1) {
      return grow("cherry", x, z, size * 0.8);
    },
    plant(x, z, size = 1, leaf = null) {
      return grow("potted", x, z, size * 1.1, leaf, 1);
    },
  };
  const grow = (species, x, z, size, tint = null, variants = 3) => {
    const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const mesh = treeMesh(scene, species, { variant: Math.floor(h * variants), tint });
    mesh.parent = parent;
    mesh.position.set(x, 0, z);
    mesh.rotation.y = h * Math.PI * 14;
    mesh.scaling.setAll(size);
    return mesh;
  };
  return kit;
}

/** A painted board, readable from both sides. Returns its meshes and what to dispose with it. */
export function createSign(scene, parent, text, width, height, background, ink, glow = 0.6) {
  const texture = new DynamicTexture("city-sign", { width: 512, height: 128 }, scene, true);
  const ctx = texture.getContext();
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 76;
  do {
    ctx.font = `900 ${size}px Arial Black, Arial, sans-serif`;
    size -= 4;
  } while (ctx.measureText(text).width > 470 && size > 20);
  ctx.fillText(text, 256, 68);
  texture.update();
  const material = new StandardMaterial("city-sign-mat", scene);
  material.diffuseTexture = texture;
  material.emissiveTexture = texture;
  material.emissiveColor = new Color3(glow, glow, glow);
  material.specularColor = Color3.Black();
  material.fogEnabled = false;
  const meshes = [0, Math.PI].map((flip) => {
    const board = MeshBuilder.CreatePlane("city-sign-board", { width, height }, scene);
    board.parent = parent;
    board.rotation.y = flip;
    board.material = material;
    board.isPickable = false;
    board.metadata = { keep: true };
    return board;
  });
  return {
    meshes,
    place(x, y, z, yaw = 0) {
      for (const [index, mesh] of meshes.entries()) {
        mesh.position.set(x, y, z);
        mesh.rotation.y = yaw + index * Math.PI;
      }
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/**
 * Bakes every plain mesh under `node` into one mesh per material, under `holder`. A city block
 * or a home is then a handful of draw calls. Sign boards and anything animated stay out of it.
 */
export function mergeByMaterial(node, holder) {
  node.computeWorldMatrix(true);
  const groups = new Map();
  for (const mesh of node.getChildMeshes(false)) {
    if (mesh.metadata?.keep || !(mesh instanceof Mesh) || !mesh.material) continue;
    const list = groups.get(mesh.material) ?? [];
    list.push(mesh);
    groups.set(mesh.material, list);
  }
  const merged = [];
  for (const list of groups.values()) {
    for (const mesh of list) mesh.computeWorldMatrix(true);
    const mesh = Mesh.MergeMeshes(list, true, true, undefined, false, false);
    if (!mesh) continue;
    mesh.parent = holder;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    merged.push(mesh);
  }
  return merged;
}

/**
 * Outside props, in a home lot's frame: the building fills x across ±w/2 and z from 0 to d,
 * with the front yard at negative z. `a` is a kit for props that move.
 */
export const OUTSIDE = {
  planters(k, a, L, s) {
    for (const x of [-L.w * 0.32, -L.w * 0.16, L.w * 0.16, L.w * 0.32]) {
      k.box(1.6, 0.5, 0.7, x, 0.25, -0.6, s.trim);
      k.ball(0.9, x - 0.4, 0.7, -0.6, "#5fbf6a");
      k.ball(0.8, x + 0.4, 0.7, -0.6, "#e98aa0");
    }
  },
  awnings(k, a, L, s) {
    const floors = Math.floor(L.h / 3.2);
    for (let row = 1; row < floors; row += 1) {
      for (const x of [-L.w * 0.3, 0, L.w * 0.3]) {
        k.box(3, 0.08, 1.1, x, row * 3.2 + 0.4, -0.5, row % 2 ? s.accent : s.trim, { rx: -0.35 });
      }
    }
  },
  neon(k, a, L, s) {
    for (let y = 3.2; y < L.h; y += 6.4) k.box(L.w + 0.1, 0.16, 0.12, 0, y, -0.08, y % 12 < 6 ? s.trim : s.window, { glow: 1 });
    for (const x of [-L.w / 2, L.w / 2]) k.box(0.16, L.h, 0.16, x, L.h / 2, -0.06, s.trim, { glow: 1 });
  },
  roofPatio(k, a, L, s) {
    const y = L.h + 0.55;
    k.box(L.w * 0.6, 0.1, L.d * 0.6, 0, y, L.d / 2, "#c9a27a");
    k.cyl(0.08, 0.08, 2.2, -2, y + 1.1, L.d / 2, "#ffffff");
    k.cyl(0, 3.4, 0.8, -2, y + 2.3, L.d / 2, s.accent);
    k.box(1.6, 0.4, 0.8, 2, y + 0.25, L.d / 2, "#ffffff");
    k.plant(4, L.d / 2 + 2, 1.2);
    k.plant(-4.5, L.d / 2 - 2, 1.2);
    for (const x of [-L.w * 0.3, L.w * 0.3]) k.box(0.1, 1, L.d * 0.6, x, y + 0.5, L.d / 2, s.trim);
  },
  carpet(k, a, L) {
    k.box(2.4, 0.04, L.setback - 0.4, 0, 0.06, -L.setback / 2, "#c8102e");
    for (const side of [-1, 1]) {
      for (let z = -1.5; z > -L.setback + 1; z -= 2.2) {
        k.cyl(0.14, 0.14, 0.9, side * 1.6, 0.45, z, "#d4a017", { glow: 0.2 });
        k.ball(0.26, side * 1.6, 0.95, z, "#ffd23f", { glow: 0.4 });
      }
    }
  },
  goldTrim(k, a, L, s) {
    k.box(L.w + 0.8, 0.4, 0.3, 0, L.h - 0.2, -0.2, s.trim, { glow: 0.25 });
    for (const x of [-L.w / 2, L.w / 2]) k.box(0.4, L.h, 0.4, x, L.h / 2, -0.1, s.trim, { glow: 0.2 });
  },
  dome(k, a, L, s) {
    k.ball(Math.min(L.w, L.d) * 0.7, 0, L.h + 0.5, L.d / 2, s.window, { alpha: 0.6, glow: 0.35, sy: 0.6 });
    k.ring(Math.min(L.w, L.d) * 0.72, 0.3, 0, L.h + 0.6, L.d / 2, s.trim, { glow: 0.8 });
  },
  rings(k, a, L, s) {
    const ring = a.ring(Math.max(L.w, L.d) * 1.35, 0.5, 0, L.h * 0.55, L.d / 2, s.trim, { glow: 0.9 });
    ring.rotation.x = 0.25;
    L.animators.push((time) => {
      ring.rotation.y = time * 0.5;
    });
  },
  palms(k, a, L) {
    k.palm(-L.w / 2 - 2.5, -2.5, 1.1);
    k.palm(L.w / 2 + 2.5, -3, 1);
    k.palm(-L.w / 2 + 1, -L.setback + 2.5, 0.9);
    // A row along the street (clear of the path and the parking spot) and a pair beside the house.
    for (const [x, size] of [[-L.w / 2 - 6, 1.05], [L.w * 0.3, 1.1]]) k.palm(x, -L.setback + 1.2, size);
    k.palm(L.w / 2 + 2.2, L.d * 0.5, 1.15);
    k.palm(-L.w / 2 - 2.2, L.d * 0.4, 1);
  },
  waterfall(k, a, L) {
    const x = L.w * 0.35;
    k.box(2.4, L.h * 0.8, 0.12, x, L.h * 0.4, -0.08, "#6fd3ff", { glow: 0.6, alpha: 0.85 });
    k.box(5, 0.1, 2.6, x, 0.06, -1.5, "#3ec6ff", { glow: 0.4 });
    k.box(5.4, 0.3, 0.3, x, 0.15, -2.8, "#8d7f6c");
  },
  stripes(k, a, L, s) {
    for (let x = -L.w / 2 + 1.5; x < L.w / 2; x += 3) {
      if (Math.abs(x) < 2.5) continue;
      k.box(0.9, L.h, 0.1, x, L.h / 2, -0.07, s.accent);
    }
  },
  lollipops(k, a, L) {
    const colors = ["#ff4d8d", "#ffd23f", "#7ee0c3", "#9b8cff"];
    [-L.w * 0.35, -L.w * 0.2, L.w * 0.2, L.w * 0.35].forEach((x, index) => {
      k.cyl(0.14, 0.14, 2.6, x, 1.3, -2.5, "#ffffff");
      k.cyl(1.5, 1.5, 0.22, x, 3.1, -2.5, colors[index], { rx: Math.PI / 2, glow: 0.2 });
      k.ring(1.1, 0.16, x, 3.1, -2.65, "#ffffff", { rx: Math.PI / 2 });
    });
  },
  icicles(k, a, L) {
    k.box(L.w + 0.8, 0.5, L.d + 0.8, 0, L.h + 0.75, L.d / 2, "#ffffff");
    for (let x = -L.w / 2; x <= L.w / 2; x += 1.4) {
      k.cyl(0.32, 0, 1 + ((x * 7) % 3 + 3) % 3 * 0.4, x, L.h - 0.4, -0.25, "#bfe9ff", { alpha: 0.85, glow: 0.3 });
    }
  },
  fence(k, a, L) {
    const z = -L.setback + 0.6;
    for (let x = -L.w / 2 - 3; x <= L.w / 2 + 3; x += 0.6) {
      if (Math.abs(x) < 1.4) continue;
      k.box(0.12, 1, 0.08, x, 0.5, z, "#ffffff");
    }
    for (const side of [-1, 1]) k.box(L.w / 2 + 1.6, 0.1, 0.06, side * (L.w / 4 + 2.2), 0.7, z, "#ffffff");
  },
  flowers(k, a, L) {
    const colors = ["#ff6fa5", "#ffd23f", "#9b8cff", "#ff8a5a"];
    for (const side of [-1, 1]) {
      k.box(L.w * 0.35, 0.12, 1.6, side * L.w * 0.25, 0.08, -2, "#6b4a2e");
      for (let i = 0; i < 8; i += 1) k.ball(0.42, side * (L.w * 0.1 + i * L.w * 0.04), 0.3, -2 + (i % 2) * 0.5 - 0.25, colors[i % 4]);
    }
  },
  barn(k, a, L) {
    const x = L.w / 2 + 6;
    k.box(7, 4.5, 8, x, 2.25, L.d / 2, "#b8382f");
    k.prism(8.4, 7.4, 2.6, 4.5, L.d / 2, "#ffffff", { x, ry: Math.PI / 2 });
    k.box(3, 3, 0.1, x, 1.5, L.d / 2 - 4.05, "#ffffff");
    k.box(0.15, 3.6, 0.12, x, 1.5, L.d / 2 - 4.1, "#b8382f", { rz: 0.78 });
    k.box(0.15, 3.6, 0.12, x, 1.5, L.d / 2 - 4.1, "#b8382f", { rz: -0.78 });
  },
  trampoline(k, a, L) {
    const x = -L.w / 2 - 3.5;
    const z = -L.setback / 2;
    k.cyl(3.2, 3.2, 0.08, x, 0.85, z, "#1b2c3c");
    k.ring(3.3, 0.22, x, 0.88, z, "#3ec6ff");
    for (let i = 0; i < 4; i += 1) {
      const yaw = (i / 4) * Math.PI * 2 + 0.4;
      k.cyl(0.1, 0.1, 0.85, x + Math.sin(yaw) * 1.5, 0.42, z + Math.cos(yaw) * 1.5, "#3a4252");
    }
  },
  hoop(k, a, L) {
    const x = L.w / 2 + 3.5;
    k.cyl(0.18, 0.2, 3.4, x, 1.7, -1, "#3a4252");
    k.box(1.8, 1.2, 0.08, x, 3.6, -1.2, "#ffffff");
    k.ring(0.55, 0.06, x, 3.15, -1.55, "#ff6a2a");
    k.ball(0.32, x - 0.8, 0.16, -2.6, "#ff8a1f");
  },
  sand(k, a, L) {
    k.box(L.w + 8, 0.05, L.setback - 0.8, 0, 0.05, -L.setback / 2, "#f4e2b8");
  },
  surf(k, a, L) {
    ["#ff8a5a", "#3ec6ff", "#ffd23f"].forEach((hex, index) => {
      k.box(0.6, 2.4, 0.1, -L.w * 0.3 + index * 0.75, 1.15, -0.35, hex, { rx: -0.2 });
    });
  },
  ghosts(k, a, L) {
    for (const [x, y, z, phase] of [[-L.w * 0.3, 3, -3, 0], [L.w * 0.35, 4.2, -2, 1.7], [0, L.h + 2, L.d / 2, 3.1]]) {
      const ghost = new TransformNode("city-ghost", a.parent.getScene());
      ghost.parent = a.parent;
      ghost.position.set(x, y, z);
      const ga = createKit(a.parent.getScene(), ghost, a.mats);
      ga.ball(1.1, 0, 0, 0, "#f6f3ff", { glow: 0.45, alpha: 0.9 });
      ga.cyl(1.1, 0.2, 0.9, 0, -0.6, 0, "#f6f3ff", { glow: 0.45, alpha: 0.9 });
      ga.ball(0.16, -0.2, 0.1, -0.5, "#241a33");
      ga.ball(0.16, 0.2, 0.1, -0.5, "#241a33");
      L.animators.push((time) => {
        ghost.position.y = y + Math.sin(time * 1.3 + phase) * 0.35;
        ghost.rotation.y = Math.sin(time * 0.6 + phase) * 0.5;
      });
    }
  },
  pumpkins(k, a, L) {
    for (const x of [-2.2, 2.2, -L.w * 0.35]) {
      k.ball(0.9, x, 0.38, -1.2, "#ff8a1f", { sy: 0.75, glow: 0.15 });
      k.cyl(0.1, 0.12, 0.25, x, 0.8, -1.2, "#3f7a3a");
    }
  },
  glass(k, a, L, s) {
    k.box(L.w * 0.8, L.h * 0.7, 0.1, 0, L.h * 0.45, -0.1, s.window, { alpha: 0.55, glow: 0.25 });
  },
  balcony(k, a, L, s) {
    const y = L.h - 4;
    k.box(L.w + 3, 0.3, 3, 0, y, -1.4, s.trim);
    k.box(L.w + 3, 1, 0.08, 0, y + 0.65, -2.85, s.window, { alpha: 0.5, glow: 0.2 });
    k.box(1.6, 0.5, 0.8, -3, y + 0.4, -1.4, "#ffffff");
    k.plant(4, -1.2, 1);
  },
  roofGarden(k, a, L) {
    k.box(L.w - 1, 0.3, L.d - 1, 0, L.h + 0.65, L.d / 2, "#6cc070");
    k.tree(-L.w * 0.25, L.d * 0.3, 1.1);
    k.tree(L.w * 0.25, L.d * 0.7, 1.2);
    k.tree(L.w * 0.2, L.d * 0.25, 0.9, "#7dcea0");
    k.plant(-L.w * 0.3, L.d * 0.75, 1.3);
  },
  invader(k, a, L, s) {
    const rows = ["00100000100", "00010001000", "00111111100", "01101110110", "11111111111", "10111111101", "10100000101", "00011011000"];
    const node = new TransformNode("city-invader", a.parent.getScene());
    node.parent = a.parent;
    node.position.set(0, L.h + 2, L.d / 2);
    const ia = createKit(a.parent.getScene(), node, a.mats);
    rows.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "1") ia.box(0.7, 0.7, 0.7, (x - 5) * 0.72, (7 - y) * 0.72, 0, s.accent, { glow: 0.9 });
      });
    });
    L.animators.push((time) => {
      node.rotation.y = Math.sin(time * 0.7) * 0.6;
    });
  },
  telescope(k, a, L) {
    k.cyl(0.5, 0.7, 3.2, 3, L.h + 2.6, L.d / 2 + 2, "#ffffff", { rx: -0.7 });
    k.box(0.2, 1.6, 0.2, 3, L.h + 1.1, L.d / 2 + 2.6, "#3a4252");
  },
  pool(k, a, L) {
    const w = Math.min(L.w * 0.7, 18);
    const d = Math.min(L.setback * 0.45, 9);
    const z = -L.setback * 0.42;
    k.box(w + 1.2, 0.2, d + 1.2, 0, 0.1, z, "#ffffff");
    k.box(w, 0.05, d, 0, 0.22, z, "#3ec6ff", { glow: 0.45 });
    k.box(0.8, 0.12, 2.4, w / 2 - 1, 0.45, z + d / 2 + 0.6, "#ffffff");
    for (const x of [-w / 2 - 2, w / 2 + 2]) {
      k.box(0.9, 0.2, 2, x, 0.3, z, "#ffffff");
      k.cyl(0.06, 0.06, 2, x, 1.1, z + 1.4, "#ffffff");
      k.cyl(0, 2.6, 0.6, x, 2.2, z + 1.4, "#ff8a5a");
    }
    k.palm(-w / 2 - 4.5, z - d / 2 + 0.5, 1.05);
    k.palm(w / 2 + 4.5, z + d / 2 - 0.5, 0.95);
  },
  towers(k, a, L, s) {
    for (const [x, z] of [[-L.w / 2, 0], [L.w / 2, 0], [-L.w / 2, L.d], [L.w / 2, L.d]]) {
      k.cyl(5, 5, L.h + 5, x, (L.h + 5) / 2, z, s.wall);
      k.cyl(0, 6, 4.5, x, L.h + 7.25, z, s.roof);
      k.cyl(0.1, 0.1, 2.4, x, L.h + 10.5, z, "#3a4252");
      k.box(1.4, 0.8, 0.05, x + 0.7, L.h + 11.2, z, "#ffd23f");
    }
    for (let x = -L.w / 2 + 1; x < L.w / 2; x += 2) k.box(1, 1, 1, x, L.h + 0.5, -0.1, s.trim);
  },
  moat(k, a, L) {
    k.box(L.w + 10, 0.06, 4, 0, 0.05, -3, "#3a8fd6", { glow: 0.3 });
    k.box(3.2, 0.25, 4.6, 0, 0.18, -3, "#7a4e2d");
    for (const side of [-1, 1]) k.cyl(0.08, 0.08, 4.4, side * 1.5, 2, -1.6, "#3a4252", { rx: 0.7 });
  },
  chimneys(k, a, L) {
    for (const x of [-L.w * 0.3, L.w * 0.3]) {
      k.box(1.8, 4, 1.8, x, L.h + 2, L.d * 0.6, "#8d7f6c");
      const puffs = [0, 1, 2].map((i) => a.ball(1, x, L.h + 4.5 + i, L.d * 0.6, "#eeeeee", { alpha: 0.7 }));
      L.animators.push((time) => {
        puffs.forEach((puff, i) => {
          const p = (time * 0.35 + i / 3) % 1;
          puff.position.y = L.h + 4.4 + p * 4;
          puff.scaling.setAll(0.6 + p * 1.2);
          puff.visibility = 1 - p;
        });
      });
    }
  },
  hottub(k, a, L) {
    const x = L.w * 0.3;
    const z = -L.setback * 0.45;
    k.cyl(4.2, 4.2, 0.9, x, 0.45, z, "#7a4e2d", { tess: 20 });
    k.cyl(3.6, 3.6, 0.1, x, 0.92, z, "#6fd3ff", { glow: 0.45, tess: 20 });
    const bubbles = [0, 1, 2, 3, 4].map((i) => a.ball(0.3, x, 1, z, "#ffffff", { alpha: 0.8 }));
    L.animators.push((time) => {
      bubbles.forEach((bubble, i) => {
        const p = (time * 0.8 + i / 5) % 1;
        bubble.position.set(x + Math.sin(i * 2.1) * 1.2, 0.95 + p * 0.5, z + Math.cos(i * 2.1) * 1.2);
        bubble.visibility = 1 - p;
      });
    });
  },
  pines(k, a, L) {
    for (const [x, z] of [[-L.w / 2 - 4, -2], [L.w / 2 + 4, -3], [-L.w / 2 - 5, L.d * 0.6], [L.w / 2 + 5, L.d * 0.5], [-L.w * 0.3, -L.setback + 3]]) {
      k.pine(x, z, 1.3);
    }
  },
  gates(k, a, L, s) {
    const z = -L.setback + 1;
    for (const side of [-1, 1]) {
      k.box(1.2, 4, 1.2, side * 4, 2, z, s.trim, { glow: 0.2 });
      k.ball(1.1, side * 4, 4.5, z, "#ffd23f", { glow: 0.5 });
      for (let i = 0; i < 6; i += 1) k.cyl(0.1, 0.1, 3, side * (5 + i * 0.55), 1.5, z, s.trim, { glow: 0.2 });
      k.box(3.4, 0.14, 0.14, side * 6.4, 2.9, z, s.trim, { glow: 0.2 });
    }
  },
  star(k, a, L, s) {
    const star = a.cyl(6, 6, 0.4, 0, L.h + 4, L.d * 0.3, s.trim, { tess: 5, rx: Math.PI / 2, glow: 0.7 });
    L.animators.push((time) => {
      star.rotation.y = time * 0.6;
    });
  },
  bigTrees(k, a, L) {
    for (const [x, z, size] of [[-L.w / 2 - 3, L.d * 0.3, 3], [L.w / 2 + 3, L.d * 0.5, 2.6], [0, L.d + 4, 3.3]]) {
      k.tree(x, z, size, "#5d9e57");
      k.cyl(5, 5, 0.3, x, size * 2.1, z, "#a77a4e");
    }
  },
  bridges(k, a, L) {
    k.box(1.4, 0.12, 6, -L.w / 2 - 1.5, L.h * 0.55, L.d * 0.3, "#c9a27a", { ry: Math.PI / 2 });
    k.box(1.4, 0.12, 6, L.w / 2 + 1.5, L.h * 0.55, L.d * 0.5, "#c9a27a", { ry: Math.PI / 2 });
  },
  /**
   * Terrace mansion front, like the photo: a wide stone stair between stepped planter terraces, three
   * lit cube fountains, a tall round glass entry, flat concrete roofs, and an empty carport. No pool, no car.
   */
  terraceFront(k, a, L) {
    const stone = "#a59e93";
    const cap = "#bdb6ab";
    const riser = "#7f786e";
    const hedge = "#264f2c";
    const leaves = ["#2f6f3a", "#3d7f44", "#28603a", "#4a8c4c"];
    const grass = "#1f3f26";
    const frame = "#1c1e22";
    const slab = "#e9e5de";
    const glass = "#c5dbe6";
    const warm = "#ffd9a0";
    /** A wall of glass on the front face with a warm room glowing behind it. */
    const glassWall = (x0, x1, y0, y1, glow = 0.4) => {
      const w = x1 - x0;
      const h = y1 - y0;
      const x = (x0 + x1) / 2;
      const y = (y0 + y1) / 2;
      k.box(w, h, 0.04, x, y, -0.1, "#d79a58", { glow });
      k.box(w, h, 0.03, x, y, -0.2, glass, { alpha: 0.2, glow: 0.05 });
      const panes = Math.max(1, Math.round(w / 2.4));
      for (let i = 0; i <= panes; i += 1) k.box(0.09, h, 0.1, x0 + (w * i) / panes, y, -0.2, frame);
      k.box(w, 0.1, 0.12, x, y0 + 0.05, -0.2, frame);
      k.box(w, 0.1, 0.12, x, y1 - 0.05, -0.2, frame);
    };
    const leafy = (x, z, y, s = 1) => {
      k.ball(1.3 * s, x, y + 0.45 * s, z, leaves[0], { seg: 7, sy: 0.7 });
      k.ball(0.95 * s, x + 0.45 * s, y + 0.75 * s, z - 0.2 * s, leaves[1], { seg: 6, sy: 0.75 });
      k.ball(0.8 * s, x - 0.4 * s, y + 0.7 * s, z + 0.25 * s, leaves[3], { seg: 6, sy: 0.75 });
    };

    // The tall round glass entry round the front door, open on the street side so you walk straight in.
    const cz = -1.6;
    const R = 2.6;
    const TH = 9.2;
    const n = 24;
    const drawn = (i) => {
      const c = Math.cos(((i + 0.5) / n) * Math.PI * 2);
      return c >= -0.6 && c <= 0.62;
    };
    for (let i = 0; i < n; i += 1) {
      if (!drawn(i)) continue;
      const ang = ((i + 0.5) / n) * Math.PI * 2;
      const pane = 2 * R * Math.sin(Math.PI / n) + 0.02;
      k.box(pane, TH, 0.04, Math.sin(ang) * R, TH / 2, cz + Math.cos(ang) * R, glass, { alpha: 0.22, glow: 0.1, ry: ang });
    }
    for (let i = 0; i < n; i += 1) {
      if (!drawn(i) && !drawn((i + n - 1) % n)) continue;
      const ang = (i / n) * Math.PI * 2;
      k.box(0.08, TH, 0.1, Math.sin(ang) * R, TH / 2, cz + Math.cos(ang) * R, frame, { ry: ang });
    }
    k.ring(2 * R, 0.12, 0, 4.6, cz, frame);
    k.cyl(2 * R + 0.6, 2 * R + 0.6, 0.4, 0, TH + 0.2, cz, frame, { tess: 32 });
    k.cyl(2 * R + 0.5, 2 * R + 0.5, 0.1, 0, 0.05, cz, cap, { tess: 32 });
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      k.cyl(0.18, 0.18, 0.02, Math.sin(ang) * 1.9, TH - 0.01, cz + Math.cos(ang) * 1.9, warm, { glow: 1, tess: 10 });
    }
    // Warm wood behind the glass, beside and above the door porch.
    for (const side of [-1, 1]) k.box(R - 1.4, TH, 0.04, side * (1.4 + (R - 1.4) / 2), TH / 2, -0.03, "#b4875c", { glow: 0.2 });
    k.box(2.8, TH - 3.7, 0.04, 0, 3.7 + (TH - 3.7) / 2, -0.03, "#b4875c", { glow: 0.2 });
    // Two hanging ring lights, one above the other.
    for (const [d, y] of [[2.0, 6.9], [1.4, 5.7]]) {
      k.ring(d, 0.09, 0, y, cz, "#2a2c31");
      k.ring(d - 0.05, 0.04, 0, y - 0.06, cz, warm, { glow: 0.9 });
      for (let i = 0; i < 3; i += 1) {
        const ang = (i / 3) * Math.PI * 2 + (d > 1.8 ? 0 : 1);
        k.box(0.02, TH - y, 0.02, Math.sin(ang) * (d / 2), (TH + y) / 2, cz + Math.cos(ang) * (d / 2), "#2a2c31");
      }
    }
    // A smooth front instead of rows of little windows: big warm glass downstairs and up, a strip on top.
    for (const side of [-1, 1]) {
      k.box(L.w / 2 - 2.9, L.h, 0.1, side * (2.9 + (L.w / 2 - 2.9) / 2), L.h / 2, -0.03, slab);
      k.box(8.1, L.h * 0.7, 0.1, side * (L.w / 2 + 4), L.h * 0.35, L.d * 0.05 - 0.05, stone);
      k.box(6, 2.6, 0.04, side * (L.w / 2 + 4), L.h * 0.42, L.d * 0.05 - 0.12, "#d79a58", { glow: 0.35 });
      k.box(6.1, 2.7, 0.06, side * (L.w / 2 + 4), L.h * 0.42, L.d * 0.05 - 0.15, glass, { alpha: 0.2 });
    }
    k.box(5.8, L.h - TH - 0.4, 0.1, 0, (L.h + TH + 0.4) / 2, -0.03, slab);
    // Smooth sides too, with long warm windows.
    const wingH = L.h * 0.7;
    for (const side of [-1, 1]) {
      const wx = side * (L.w / 2 + 4);
      k.box(0.1, L.h, L.d, side * (L.w / 2 + 0.03), L.h / 2, L.d / 2, slab);
      k.box(0.1, wingH, L.d * 0.8, side * (L.w / 2 + 8.03), wingH / 2, L.d * 0.45, slab);
      k.box(8.1, wingH, 0.1, wx, wingH / 2, L.d * 0.85 + 0.03, slab);
      for (const [x, y, len, h] of [[side * (L.w / 2 + 8.1), 4.4, 10, 2.6], [side * (L.w / 2 + 0.1), 10.3, 14, 1.6]]) {
        k.box(0.04, h, len, x, y, L.d / 2, "#d79a58", { glow: 0.35 });
        k.box(0.03, h + 0.1, len + 0.1, x + side * 0.05, y, L.d / 2, glass, { alpha: 0.2 });
      }
    }
    glassWall(-16.6, -4.6, 0.1, 3.8);
    glassWall(-16.6, -4.6, 4.0, 7.1);
    glassWall(4.6, 16.6, 4.9, 8.2, 0.35);
    glassWall(-16.4, -4.6, 9.4, 11.2, 0.25);
    glassWall(4.6, 16.4, 9.4, 11.2, 0.25);
    k.box(12, 3.7, 0.06, 10.6, 2.0, -0.1, "#4a4540");
    k.box(4.6, 0.3, 0.08, 10.6, 2.6, -0.15, "#fff1d0", { glow: 0.8 });
    k.box(12.4, 0.35, 1.4, 10.6, 8.45, -0.7, slab);
    // Stone walls either side of the glass, and the flat concrete roofs.
    for (const side of [-1, 1]) k.box(1.4, L.h, 1.0, side * (R + 1.0), L.h / 2, -0.5, stone);
    k.box(L.w + 1.2, 0.5, 2.2, 0, L.h + 0.2, -0.8, slab);
    k.box(13, 0.45, 4.5, -10.6, 7.4, -2.0, slab);
    k.box(13, 0.08, 0.08, -10.6, 7.15, -4.2, frame);
    for (let x = -16; x <= -5.5; x += 2.1) k.cyl(0.16, 0.16, 0.02, x, 7.17, -2.4, warm, { glow: 1, tess: 10 });

    // The carport on the right: a flat roof on two thin posts, a concrete pad, and a driveway. No car.
    // It stops at the garage's left wall (terraceGarage, x 16.2).
    k.box(8.85, 0.4, 8.6, 11.775, 4.5, -4.2, slab);
    k.box(8.85, 0.1, 0.1, 11.775, 4.27, -8.45, frame);
    for (const x of [7.8, 15.9]) k.box(0.25, 4.3, 0.25, x, 2.15, -8.1, frame);
    for (const x of [10.2, 14.4]) for (const z of [-6, -2.4]) k.cyl(0.2, 0.2, 0.02, x, 4.29, z, warm, { glow: 1, tess: 10 });
    k.box(8.85, 0.04, 8.6, 11.775, 0.095, -4.2, "#b9b3a8");
    k.box(9, 0.035, 15.4, 12.6, 0.09, -16.2, "#c3bdb2");
    for (let z = -22.5; z < -9; z += 2.5) k.box(9, 0.04, 0.05, 12.6, 0.095, z, "#a9a398");

    // Stone planter terraces stepping up toward the house on both sides of the stair.
    const tiers = [[-19.4, -14.6, 0.4], [-14.6, -9.8, 0.8], [-9.8, -4.4, 1.2]];
    const bed = (x0, x1, z0, z1, h) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const x = (x0 + x1) / 2;
      const z = (z0 + z1) / 2;
      k.box(w, h, d, x, h / 2, z, stone);
      k.box(w + 0.06, 0.06, d + 0.06, x, h + 0.03, z, cap);
      k.box(w - 0.4, 0.06, d - 0.4, x, h + 0.05, z, "#2c5a33");
      k.box(w - 0.5, 0.5, 0.7, x, h + 0.3, z0 + 0.6, hedge);
      for (let px = x0 + 1; px < x1 - 0.6; px += 1.9) leafy(px, z0 + 2.3 + ((px * 7) % 1) * 0.8, h, 0.8 + ((px * 3) % 1) * 0.4);
    };
    for (const [z0, z1, h] of tiers) {
      bed(-16.5, -2.4, z0, z1, h);
      bed(2.4, 7.2, z0, z1, h);
    }

    // The wide stair up the middle, nearly flat so you never trip, with dark risers so it reads as steps.
    const top = -3.3;
    const bottom = -19.4;
    const steps = 12;
    const run = (top - bottom) / steps;
    for (let i = 0; i < steps; i += 1) {
      const z = bottom + (i + 0.5) * run;
      const h = 0.1 + (i / (steps - 1)) * 0.06;
      k.box(4.8, h, run, 0, h / 2, z, cap);
      k.box(4.8, 0.03, 0.08, 0, h + 0.005, z - run / 2 + 0.04, riser);
    }
    k.box(6.4, 0.1, 1.6, 0, 0.05, -20.2, stone);

    // Three lit cube fountains on the left side of the stair, one on each terrace.
    for (const z of [-17.2, -12.2, -7.2]) {
      k.box(1.25, 0.03, 1.25, -1.85, 0.135, z, "#2a2c31");
      k.box(0.95, 0.85, 0.95, -1.85, 0.575, z, "#8f8a82");
      k.box(0.8, 0.04, 0.8, -1.85, 1.0, z, "#f7f4ef", { glow: 0.9 });
      k.box(0.12, 0.22, 0.12, -1.85, 1.12, z, "#eef6f8", { alpha: 0.6, glow: 0.5 });
      k.box(0.82, 0.62, 0.02, -1.85, 0.66, z - 0.485, "#eef6f8", { alpha: 0.35, glow: 0.3 });
    }

    // Dark green grass bands along the street, set in stone.
    k.box(13.8, 0.04, 4.6, -9.9, 0.04, -21.7, stone);
    for (let j = 0; j < 4; j += 1) k.box(3.1, 0.05, 4.2, -4.85 - j * 3.35, 0.06, -21.7, grass);
    k.box(4.6, 0.04, 4.6, 5.3, 0.04, -21.7, stone);
    k.box(4.2, 0.05, 4.2, 5.3, 0.06, -21.7, grass);
    for (const [x, z, s] of [[-16, -23.2, 0.7], [-3.6, -23.4, 0.55], [7, -23.3, 0.6]]) leafy(x, z, 0.06, s);

    // Palms either side of the glass entry, and one by the left wing.
    k.palm(-5.6, -2.6, 1.05);
    k.palm(5.4, -2.6, 0.95);
    k.palm(-19.5, -4.5, 1.0);
  },
  /**
   * Terrace backyard, like the photo: a glowing pool on a dark stone deck, two white daybeds, glass
   * walls downstairs, a long glass balcony with plants spilling over, a wood-slat pergola lounge with
   * warm lights, palms, and a big glass gym in the corner up a stepping-stone path. No vehicles.
   */
  terraceCourt(kit, a, L) {
    // Laid out as you see it standing in the yard looking at the house, like the photo: +x is to your right.
    const flip = (o) => (o && (o.ry || o.rz) ? { ...o, ry: o.ry && -o.ry, rz: o.rz && -o.rz } : o);
    const k = {
      box: (w, h, d, x, y, z, hex, o) => kit.box(w, h, d, -x, y, z, hex, flip(o)),
      cyl: (top, bottom, h, x, y, z, hex, o) => kit.cyl(top, bottom, h, -x, y, z, hex, flip(o)),
      ball: (dm, x, y, z, hex, o) => kit.ball(dm, -x, y, z, hex, flip(o)),
      palm: (x, z, size) => kit.palm(-x, z, size),
      plant: (x, z, size, leaf) => kit.plant(-x, z, size, leaf),
    };
    const z0 = L.d;
    const f = z0 + 0.06;
    const darkStone = "#3e3b38";
    const deck = "#3a3836";
    const coping = "#2c2a29";
    const white = "#eeeae3";
    const black = "#1a1c20";
    const glass = "#d8ecf4";
    const warm = "#d79a58";
    const lamp = "#ffd9a0";
    const wood = "#8a5a32";
    const woodLight = "#b98a5a";
    const leaves = ["#3f8a4a", "#4e9a52", "#5fae5a", "#2f7a3e"];
    const hash = (v) => Math.abs(Math.sin(v * 12.9898) * 43758.5453) % 1;

    // The back wall: dark stone downstairs and white upstairs, so the street-side window grid doesn't show.
    k.box(L.w + 0.1, 4.3, 0.1, 0, 2.15, z0 + 0.03, darkStone);
    k.box(L.w + 0.1, L.h - 4.3, 0.1, 0, 4.3 + (L.h - 4.3) / 2, z0 + 0.03, white);
    /** A wall of glass with a warm room glowing behind it. */
    const glassWall = (x0, x1, y0, y1, glow) => {
      const w = x1 - x0;
      const h = y1 - y0;
      const x = (x0 + x1) / 2;
      const y = (y0 + y1) / 2;
      k.box(w, h, 0.04, x, y, f + 0.04, warm, { glow });
      k.box(w, h, 0.03, x, y, f + 0.14, glass, { alpha: 0.2, glow: 0.05 });
      const panes = Math.max(1, Math.round(w / 2.4));
      for (let i = 0; i <= panes; i += 1) k.box(0.09, h, 0.1, x0 + (w * i) / panes, y, f + 0.14, black);
      k.box(w, 0.1, 0.12, x, y0 + 0.05, f + 0.14, black);
      k.box(w, 0.1, 0.12, x, y1 - 0.05, f + 0.14, black);
    };

    // Downstairs: big sliding glass walls, a white sofa and hanging lamps glowing inside.
    glassWall(-5.2, 16.6, 0.1, 3.9, 0.45);
    k.box(3.4, 0.55, 0.02, 9.6, 0.45, f + 0.09, "#f3efe6");
    k.box(3.4, 0.4, 0.02, 9.6, 0.9, f + 0.08, "#e7dccb");
    k.box(1.2, 0.4, 0.02, 1.2, 0.35, f + 0.09, "#2a2c31");
    for (const x of [-1.2, 12.8]) k.ball(0.7, x, 0.75, f + 0.09, "#2f6a38", { seg: 6, sz: 0.05 });
    for (const x of [7.4, 9.6, 11.8]) {
      k.box(0.015, 0.8, 0.015, x, 3.4, f + 0.09, black);
      k.ball(0.3, x, 2.95, f + 0.09, "#fff1d0", { glow: 1, seg: 8, sz: 0.2 });
    }
    // The yard door, lined up with the yard door spot in city.js: a framed slider, a brass pull, and a mat.
    for (const x of [-5.05, -3.35]) k.box(0.08, 2.6, 0.06, x, 1.4, f + 0.2, black);
    k.box(1.78, 0.08, 0.06, -4.2, 2.7, f + 0.2, black);
    k.box(0.04, 0.7, 0.05, -3.5, 1.2, f + 0.24, "#c9a46a");
    k.box(1.6, 0.012, 0.9, -4.2, 0.11, z0 + 0.9, "#3a332c");

    // The long balcony upstairs: white slab, downlights, glass rail.
    const by = 4.3;
    k.box(L.w + 0.4, 0.4, 2.8, 0, by, z0 + 1.4, white);
    for (let x = -15; x <= 15; x += 2.5) k.cyl(0.16, 0.16, 0.02, x, by - 0.21, z0 + 2.0, "#fff1d0", { glow: 1, tess: 10 });
    k.box(L.w + 0.2, 1.0, 0.04, 0, by + 0.7, z0 + 2.72, glass, { alpha: 0.28, glow: 0.08 });
    k.box(L.w + 0.3, 0.05, 0.08, 0, by + 1.22, z0 + 2.72, "#c9ced4");
    for (const side of [-1, 1]) k.box(0.04, 1.0, 2.7, side * (L.w / 2 + 0.15), by + 0.7, z0 + 1.4, glass, { alpha: 0.28, glow: 0.08 });
    for (const x of [-8.2, -6.8]) {
      k.box(0.75, 0.25, 1.7, x, by + 0.33, z0 + 1.5, "#f4f1ea");
      k.box(0.75, 0.5, 0.2, x, by + 0.55, z0 + 0.75, "#f4f1ea", { rx: -0.35 });
    }
    k.cyl(0.5, 0.5, 0.45, -7.5, by + 0.42, z0 + 2.0, black, { tess: 12 });
    // Upstairs: warm windows on the right, dark wood slats on the left.
    glassWall(-2, 16.6, by + 0.2, 8.2, 0.35);
    k.box(15, 3.7, 0.05, -9.5, 6.35, f + 0.04, "#4a3324");
    for (let x = -16.8; x < -2.1; x += 0.3) k.box(0.1, 3.6, 0.05, x, 6.35, f + 0.09, "#6b4a32");
    // Plants spilling over the right side of the balcony.
    k.box(13.4, 0.4, 0.4, 9.9, by + 0.4, z0 + 2.45, "#3a3d44");
    for (let x = 3.4; x < 16.6; x += 0.42) {
      const drop = 3 + Math.floor(hash(x) * 4);
      k.ball(0.5, x, by + 0.7, z0 + 2.45, leaves[Math.floor(hash(x + 1) * 4)], { seg: 6 });
      for (let j = 0; j < drop; j += 1) {
        const d = 0.42 - j * 0.04;
        k.ball(d, x + (hash(x + j) - 0.5) * 0.2, by + 0.1 - j * 0.36, z0 + 2.9, leaves[(j + Math.floor(hash(x) * 4)) % 4], { seg: 5 });
      }
    }
    // The flat roof over the upper floor, a strip of windows on top, and more plants over the right edge.
    k.box(L.w + 0.6, 0.35, 1.6, 0, 8.55, z0 + 0.8, white);
    for (let x = -15; x <= 15; x += 3) k.cyl(0.14, 0.14, 0.02, x, 8.37, z0 + 1.1, "#fff1d0", { glow: 1, tess: 10 });
    glassWall(-6, 14, 9.6, 11.2, 0.25);
    for (let x = 7; x < 16.6; x += 0.5) {
      k.ball(0.45, x, 8.85, z0 + 1.4, leaves[Math.floor(hash(x + 3) * 4)], { seg: 5 });
      for (let j = 0; j < 1 + Math.floor(hash(x + 5) * 3); j += 1) k.ball(0.36 - j * 0.05, x, 8.4 - j * 0.32, z0 + 1.68, leaves[j % 4], { seg: 5 });
    }
    // A roof terrace on the left: glass rail, a wood shade, and a palm in a planter.
    k.box(16, 1.0, 0.04, -9, L.h + 1.0, z0 + 0.1, glass, { alpha: 0.28, glow: 0.08 });
    k.box(16, 0.05, 0.08, -9, L.h + 1.52, z0 + 0.1, "#c9ced4");
    for (const [x, z] of [[-8.4, z0 - 0.6], [-3.6, z0 - 0.6], [-8.4, z0 - 4.2], [-3.6, z0 - 4.2]]) k.box(0.14, 2.6, 0.14, x, L.h + 1.8, z, wood);
    k.box(5.4, 0.18, 4.2, -6, L.h + 3.15, z0 - 2.4, wood);
    k.box(1.6, 0.6, 1.6, -13, L.h + 0.8, z0 - 2.4, "#3a3d44");
    const roofPalm = k.palm(-13, z0 - 2.4, 0.85);
    roofPalm.position.y = L.h + 1.05;

    // The pergola lounge on the left: wood-slat wall and roof, warm lights, a white sofa, and a table.
    const px0 = -16.6;
    const px1 = -5.2;
    const pz1 = z0 + 5.6;
    const ph = 3.7;
    const pmid = (px0 + px1) / 2;
    k.box(px1 - px0, 3.8, 0.05, pmid, 2.0, f + 0.04, "#6b4a32");
    for (let x = px0 + 0.3; x < px1; x += 0.36) k.box(0.12, 3.6, 0.06, x, 1.95, f + 0.08, woodLight);
    for (const x of [-14.6, -10.9, -7.2]) k.box(0.14, 0.5, 0.08, x, 2.4, f + 0.14, lamp, { glow: 1 });
    for (const x of [px0 + 0.15, pmid, px1 - 0.15]) k.box(0.22, ph, 0.22, x, ph / 2 + 0.1, pz1 - 0.15, wood);
    for (const z of [z0 + 0.2, pz1 - 0.15]) k.box(px1 - px0, 0.25, 0.22, pmid, ph + 0.1, z, wood);
    for (let x = px0 + 0.2; x < px1; x += 0.4) k.box(0.1, 0.12, pz1 - z0, x, ph + 0.3, (z0 + pz1) / 2, woodLight);
    for (let x = px0 + 1; x < px1 - 0.5; x += 1.4) {
      for (const z of [z0 + 1.8, z0 + 3.9]) {
        k.box(0.015, 0.4, 0.015, x, ph - 0.12, z, black);
        k.ball(0.2, x, ph - 0.36, z, lamp, { glow: 1, seg: 6 });
      }
    }
    k.box(5, 0.4, 0.95, -12.6, 0.3, z0 + 1.0, "#2a2c31");
    k.box(4.9, 0.18, 0.85, -12.6, 0.59, z0 + 1.0, "#f4f1ea");
    k.box(5, 0.5, 0.25, -12.6, 0.75, z0 + 0.55, "#f4f1ea");
    k.box(0.95, 0.4, 2.2, -15.6, 0.3, z0 + 2.55, "#2a2c31");
    k.box(0.85, 0.18, 2.1, -15.6, 0.59, z0 + 2.55, "#f4f1ea");
    k.box(0.25, 0.5, 2.2, -16.05, 0.75, z0 + 2.55, "#f4f1ea");
    for (const [x, hex] of [[-13.8, "#e7d3c4"], [-11.4, "#b7c9dc"]]) k.box(0.5, 0.4, 0.15, x, 0.85, z0 + 0.75, hex);
    k.box(1.8, 0.35, 0.9, -12.6, 0.28, z0 + 2.6, "#c9c3b8");
    k.box(2.2, 0.06, 1.0, -7.6, 0.85, z0 + 2.8, woodLight);
    for (const [x, z] of [[-8.55, 2.4], [-6.65, 2.4], [-8.55, 3.2], [-6.65, 3.2]]) k.box(0.06, 0.75, 0.06, x, 0.45, z0 + z, black);
    for (const x of [-8.2, -7.0]) {
      for (const side of [-1, 1]) {
        const z = z0 + 2.8 + side * 0.8;
        k.box(0.5, 0.06, 0.5, x, 0.5, z, "#f4f1ea");
        k.box(0.5, 0.45, 0.06, x, 0.75, z + side * 0.22, "#f4f1ea");
        k.box(0.04, 0.48, 0.04, x, 0.25, z, black);
      }
    }
    k.cyl(0.6, 0.45, 0.6, -2.6, 0.4, z0 + 5.6, "#2a2c31", { tess: 12 });
    k.ball(0.9, -2.6, 1.05, z0 + 5.6, leaves[1], { seg: 7, sy: 1.3 });

    // The dark stone deck round a big glowing pool.
    const P = { x0: -9, x1: 11, z0: z0 + 6.5, z1: z0 + 14 };
    const X0 = -24;
    const X1 = 24;
    const D1 = z0 + 16.5;
    const pave = (x0, x1, a0, a1) => k.box(x1 - x0, 0.1, a1 - a0, (x0 + x1) / 2, 0.05, (a0 + a1) / 2, deck);
    pave(X0, X1, z0, P.z0);
    pave(X0, X1, P.z1, D1);
    pave(X0, P.x0, P.z0, P.z1);
    pave(P.x1, X1, P.z0, P.z1);
    for (let x = X0 + 2.4; x < X1; x += 2.4) {
      k.box(0.03, 0.012, P.z0 - z0, x, 0.105, (z0 + P.z0) / 2, "#5c5956");
      k.box(0.03, 0.012, D1 - P.z1, x, 0.105, (P.z1 + D1) / 2, "#5c5956");
    }
    const pw = P.x1 - P.x0;
    const pd = P.z1 - P.z0;
    const pcx = (P.x0 + P.x1) / 2;
    const pcz = (P.z0 + P.z1) / 2;
    k.box(pw, 0.06, pd, pcx, 0.06, pcz, "#1f86d0", { glow: 0.5 });
    for (let i = 0; i < 6; i += 1) {
      k.box(pw * (0.5 + hash(i) * 0.4), 0.005, 0.12, pcx + (hash(i + 9) - 0.5) * 4, 0.093, P.z0 + 0.8 + i * 1.15, "#8fe0ff", { alpha: 0.45, glow: 0.6, ry: (hash(i + 4) - 0.5) * 0.3 });
    }
    for (let x = P.x0 + 1.5; x < P.x1; x += 3) {
      k.box(0.3, 0.02, 0.06, x, 0.092, P.z0 + 0.08, "#e8fbff", { glow: 1 });
      k.box(0.3, 0.02, 0.06, x, 0.092, P.z1 - 0.08, "#e8fbff", { glow: 1 });
    }
    k.box(pw + 1, 0.06, 0.5, pcx, 0.12, P.z0 - 0.25, coping);
    k.box(pw + 1, 0.06, 0.5, pcx, 0.12, P.z1 + 0.25, coping);
    k.box(0.5, 0.06, pd, P.x0 - 0.25, 0.12, pcz, coping);
    k.box(0.5, 0.06, pd, P.x1 + 0.25, 0.12, pcz, coping);

    // A tall clipped hedge round the back and sides, so the pool stays private from the streets.
    k.box(49.2, 1.8, 0.8, 0, 0.9, D1 + 0.4, "#2a5a32");
    for (const side of [-1, 1]) k.box(0.8, 1.8, D1 - z0 - 3, side * 24.6, 0.9, (z0 + 3 + D1) / 2, "#2a5a32");

    // Two white daybeds on the right, by the pool.
    for (const x of [13.2, 16.0]) {
      k.box(2.2, 0.32, 2.0, x, 0.26, z0 + 4.4, "#2a2c31");
      k.box(2.1, 0.22, 1.9, x, 0.52, z0 + 4.4, "#f7f4ef");
      k.box(2.1, 0.45, 0.35, x, 0.8, z0 + 3.55, "#f3efe6");
      for (const side of [-1, 1]) k.box(0.55, 0.35, 0.18, x + side * 0.55, 0.78, z0 + 3.8, "#e7d3c4");
    }

    // Palms and big leafy plants round the edges.
    k.palm(-21, z0 + 3.5, 1.3);
    k.palm(-20.5, z0 + 13, 1.15);
    k.palm(22.5, z0 + 5, 1.2);
    k.palm(-12.5, z0 + 15.6, 1.0);
    for (const [x, z, s] of [[-23, z0 + 8, 1], [-11.5, z0 + 15.8, 0.8], [12.6, z0 + 15.8, 0.9], [23, z0 + 15.5, 0.8], [-17.4, z0 + 7.2, 0.7]]) {
      k.ball(1.4 * s, x, 0.55 * s, z, leaves[0], { seg: 7, sy: 0.7 });
      k.ball(1.0 * s, x + 0.5 * s, 0.9 * s, z - 0.2, leaves[1], { seg: 6, sy: 0.75 });
      k.ball(0.85 * s, x - 0.45 * s, 0.85 * s, z + 0.25, leaves[2], { seg: 6, sy: 0.75 });
    }

    // A big glass gym in the back right corner, behind the daybeds, its doorway facing the house.
    const g = { x0: 15.4, x1: 21.8, z0: z0 + 5.7, z1: z0 + 16.3, h: 4.2 };
    g.door = g.x0 + 3.2;
    g.doorW = 2.4;
    // Stepping stones from the back door, along the glass walls and in front of the daybeds, up to the gym.
    const rocks = ["#9a978f", "#8b8984", "#a9a59c", "#807e79"];
    const route = [[-4.2, z0 + 2.3], [2, z0 + 2.8], [9, z0 + 2.8], [14.5, z0 + 2.7], [g.door - 0.4, z0 + 2.9], [g.door, g.z0 - 0.3]];
    let n = 0;
    for (let i = 0; i < route.length - 1; i += 1) {
      const [ax, az] = route[i];
      const [bx, bz] = route[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0.3; s < len; s += 0.55, n += 1) {
        const side = n % 2 ? 0.2 : -0.2;
        const x = ax + ((bx - ax) * s) / len - ((bz - az) / len) * side;
        const z = az + ((bz - az) * s) / len + ((bx - ax) / len) * side;
        const d = 0.6 + ((n * 37) % 10) * 0.03;
        k.ball(d, x, 0.1, z, rocks[n % rocks.length], { sy: 0.14 / d, sz: 0.75 + ((n * 53) % 10) * 0.025, ry: n * 1.3, seg: 6 });
      }
    }
    const gw = g.x1 - g.x0;
    const gd = g.z1 - g.z0;
    const gcx = (g.x0 + g.x1) / 2;
    const gcz = (g.z0 + g.z1) / 2;
    const gymGlass = "#d5e6ee";
    const steel = "#1a1c20";
    const gy = 0.1;
    k.box(gw, 0.04, gd, gcx, gy + 0.02, gcz, "#c4a574");
    for (const [a0, a1] of [[g.x0, g.door - g.doorW / 2], [g.door + g.doorW / 2, g.x1]]) {
      k.box(a1 - a0, g.h, 0.04, (a0 + a1) / 2, gy + g.h / 2, g.z0, gymGlass, { alpha: 0.3 });
    }
    k.box(g.doorW, g.h - 3, 0.04, g.door, gy + (g.h + 3) / 2, g.z0, gymGlass, { alpha: 0.3 });
    k.box(g.doorW, 0.1, 0.1, g.door, gy + 3, g.z0, steel);
    for (const x of [g.x0, g.x1]) k.box(0.04, g.h, gd, x, gy + g.h / 2, gcz, gymGlass, { alpha: 0.3 });
    k.box(gw, g.h, 0.2, gcx, gy + g.h / 2, g.z1, "#f7f4ef");
    k.box(gw - 0.8, 2.2, 0.03, gcx, gy + 1.5, g.z1 - 0.12, "#d9eef7", { glow: 0.15 });
    for (let i = 0; i <= 3; i += 1) k.box(0.1, g.h, 0.1, g.x0 + (gw * i) / 3, gy + g.h / 2, g.z0, steel);
    for (let i = 0; i <= 5; i += 1) {
      for (const x of [g.x0, g.x1]) k.box(0.1, g.h, 0.1, x, gy + g.h / 2, g.z0 + (gd * i) / 5, steel);
    }
    k.box(gw + 0.7, 0.3, gd + 0.7, gcx, gy + g.h + 0.15, gcz, "#f3f0ea");
    k.box(gw + 0.74, 0.12, gd + 0.74, gcx, gy + g.h + 0.04, gcz, steel);
    for (const x of [g.x0 + gw * 0.25, g.x0 + gw * 0.75]) {
      for (let j = 0; j < 3; j += 1) k.box(1.6, 0.06, 0.4, x, gy + g.h - 0.08, g.z0 + (gd * (j + 0.5)) / 3, "#fff6e0", { glow: 1 });
    }
    // Treadmills down one side, bikes and a bench on the other, a dumbbell rack and mats by the mirror.
    for (const z of [2, 3.6, 5.2, 6.8]) {
      k.box(1.7, 0.16, 0.75, g.x0 + 1.2, gy + 0.1, g.z0 + z, "#2a2c31");
      k.box(0.1, 1.1, 0.7, g.x0 + 0.4, gy + 0.6, g.z0 + z, "#3a3d44");
      k.box(0.03, 0.22, 0.4, g.x0 + 0.46, gy + 1.2, g.z0 + z, "#59f3ff", { glow: 0.7 });
    }
    for (const z of [2, 3.6]) {
      k.box(1.0, 0.08, 0.4, g.x0 + 5.4, gy + 0.05, g.z0 + z, "#2a2c31");
      k.cyl(0.45, 0.45, 0.08, g.x0 + 5.75, gy + 0.35, g.z0 + z, "#3a3d44", { rx: Math.PI / 2, tess: 12 });
      k.box(0.08, 0.8, 0.08, g.x0 + 5.2, gy + 0.45, g.z0 + z, "#3a3d44");
      k.box(0.32, 0.08, 0.28, g.x0 + 5.2, gy + 0.88, g.z0 + z, "#111216");
    }
    k.box(0.32, 0.45, 1.2, g.x0 + 5.4, gy + 0.25, g.z0 + 5.6, "#1d1f24");
    k.box(2.8, 0.9, 0.4, g.x0 + 4.7, gy + 0.45, g.z1 - 0.4, "#3a3d44");
    for (let i = 0; i < 8; i += 1) k.cyl(0.14, 0.14, 0.3, g.x0 + 3.5 + i * 0.34, gy + 0.95, g.z1 - 0.4, "#1d1f24", { rx: Math.PI / 2, tess: 8 });
    ["#7dcea0", "#9b8cff", "#ff8fab"].forEach((hex, i) => k.box(0.7, 0.012, 1.8, g.x0 + 0.8 + i * 0.95, gy + 0.05, g.z1 - 1.6, hex));
    k.ball(0.65, g.x0 + 3, gy + 0.35, g.z1 - 2.8, "#ffd23f", { seg: 10 });
    k.plant(g.x1 - 0.5, g.z0 + 0.6, 0.65, "#3f8a4a");
    k.plant(g.x0 + 0.5, g.z1 - 0.6, 0.7, "#3f8a4a");
  },
  /**
   * Terrace mansion garage, just right of the carport, with a driveway from the street. Its
   * roll-up door opens as you come near and shuts once you're gone. `hooks.solid` makes the
   * walls something your car and feet bump into; the doorway has no collider.
   */
  terraceGarage(k, a, L, s, hooks) {
    const slab = "#f3f0ea";
    const frame = "#1c1e22";
    const x0 = 16.2;
    const x1 = 25.5;
    const front = -8.1;
    const back = 0.9;
    const top = 5.32;
    const t = 0.4;
    const cx = (x0 + x1) / 2;
    const inW = x1 - x0 - t * 2;
    const inD = back - front - t * 2;
    const inZ = (front + back) / 2;
    const doorW = 6.5;
    const doorH = 3.4;
    const pier = (x1 - x0 - doorW) / 2;
    const wall = (w, h, d, x, y, z) => {
      k.box(w, h, d, x, y, z, s.wall);
      hooks?.solid?.(w, h, d, x, y, z);
    };
    wall(t, top, back - front, x0 + t / 2, top / 2, inZ);
    wall(t, top, back - front, x1 - t / 2, top / 2, inZ);
    wall(inW, top, t, cx, top / 2, back - t / 2);
    for (const side of [-1, 1]) wall(pier, top, t, cx + side * (doorW / 2 + pier / 2), top / 2, front + t / 2);
    // The header over the door is only a look: a collider there would block cars at any height.
    k.box(doorW, top - doorH, t, cx, (top + doorH) / 2, front + t / 2, s.wall);
    k.box(doorW + 0.3, 0.18, 0.06, cx, doorH + 0.09, front - 0.03, frame);
    for (const side of [-1, 1]) k.box(0.15, doorH, 0.06, cx + side * (doorW / 2 + 0.075), doorH / 2, front - 0.03, frame);
    // The flat roof sits a step above the carport's slab, which stops at the garage's left wall.
    k.box(x1 - x0 + 0.2, 0.36, back - front, cx + 0.1, 5.5, inZ, slab);
    k.box(inW, 0.04, inD, cx, top - 0.02, inZ, "#ece8e1");
    k.box(inW, 0.04, inD, cx, 0.08, inZ, "#b9b4ab");
    for (const side of [-1, 1]) k.box(0.12, 0.012, inD - 2.4, cx + side * 2.5, 0.105, inZ + 0.8, "#f3d24a");
    for (const z of [inZ - 2.2, inZ + 2.2]) k.box(3, 0.06, 0.36, cx, top - 0.07, z, "#fff6d8", { glow: 1 });
    k.box(3.4, 1.5, 0.05, cx + 1.9, 2, back - t - 0.03, "#c4a574");
    k.box(1.6, 0.05, 0.05, cx - 2.4, 1.2, back - t - 0.03, frame);
    k.box(doorW + 0.6, 0.04, front + L.setback, cx, 0.08, (front - L.setback) / 2, "#a9a49b");
    for (const side of [-1, 1]) k.box(0.18, 0.05, front + L.setback, cx + side * 3.6, 0.09, (front - L.setback) / 2, "#d9d4cc");

    // The door is slats hung from the top of the doorway that roll up into a drum behind the header.
    const scene = a.parent.getScene();
    const door = new TransformNode("city-garage-door", scene);
    door.parent = a.parent;
    door.position.set(cx, doorH, front + t + 0.06);
    const dk = createKit(scene, door, a.mats);
    const slats = 7;
    for (let i = 0; i < slats; i += 1) {
      dk.box(doorW - 0.08, doorH / slats - 0.03, 0.07, 0, -(i + 0.5) * (doorH / slats), 0, i % 2 ? "#e9e6e0" : "#dcd8d0");
    }
    dk.box(0.8, 0.07, 0.05, 0, -doorH + 0.35, -0.06, frame);
    a.cyl(0.62, 0.62, doorW, cx, doorH + 0.32, front + t + 0.36, frame, { rz: Math.PI / 2 });

    const doorX = L.cx - L.fz * cx;
    const doorZ = L.zf - L.fz * front;
    let amount = 0;
    let last = 0;
    L.animators.push((time, local) => {
      const dt = Math.min(0.1, Math.max(0, time - last));
      last = time;
      // Far enough out that a fast car finds it open by the time it gets there.
      const near = local ? Math.hypot(local.x - doorX, local.z - doorZ) < 18 : false;
      const goal = near ? 1 : 0;
      amount += Math.sign(goal - amount) * Math.min(Math.abs(goal - amount), dt * 2.2);
      const ease = amount * amount * (3 - 2 * amount);
      door.scaling.y = Math.max(0.03, 1 - ease);
    });
  },
  /**
   * A garage on the right of every house. The door faces the street and rolls up as you come
   * near. Carts park on the stalls, back from the door, so the door never closes through them.
   */
  houseGarage(k, a, L, s, hooks) {
    const g = HOUSE_GARAGE;
    const frame = "#1c1e22";
    const x0 = g.x0;
    const x1 = g.x1;
    const front = g.z0;
    const back = g.z1;
    const t = g.t;
    const top = g.doorH + 0.5;
    const cx = (x0 + x1) / 2;
    const doorW = g.doorW;
    const doorH = g.doorH;
    const pier = (x1 - x0 - doorW) / 2;
    const midZ = (front + back) / 2;
    const wall = (w, h, d, x, y, z) => {
      k.box(w, h, d, x, y, z, s.wall);
      hooks?.solid?.(w, h, d, x, y, z);
    };
    wall(t, top, back - front, x0 + t / 2, top / 2, midZ);
    wall(t, top, back - front, x1 - t / 2, top / 2, midZ);
    wall(x1 - x0 - t * 2, top, t, cx, top / 2, back - t / 2);
    for (const side of [-1, 1]) wall(pier, top, t, cx + side * (doorW / 2 + pier / 2), top / 2, front + t / 2);
    k.box(doorW, top - doorH, t, cx, (top + doorH) / 2, front + t / 2, s.wall);
    k.box(doorW + 0.2, 0.14, 0.05, cx, doorH + 0.07, front - 0.02, frame);
    for (const side of [-1, 1]) k.box(0.1, doorH, 0.05, cx + side * (doorW / 2 + 0.05), doorH / 2, front - 0.02, frame);
    k.box(x1 - x0 + 0.24, 0.2, back - front + 0.16, cx, top + 0.1, midZ, s.roof);
    const inW = x1 - x0 - t * 2;
    const inD = back - front - t * 2;
    k.box(inW, 0.04, inD, cx, 0.02, midZ + t * 0.1, "#b7b2a8");
    for (const stall of g.stalls) {
      k.box(0.06, 0.012, 3.4, stall.x - 0.7, 0.05, stall.z, "#f3d24a");
      k.box(0.06, 0.012, 3.4, stall.x + 0.7, 0.05, stall.z, "#f3d24a");
    }
    k.box(doorW * 0.7, 0.04, front + L.setback, cx, 0.02, (front - L.setback) / 2, "#b7b2a8");

    const scene = a.parent.getScene();
    const door = new TransformNode("city-house-garage-door", scene);
    door.parent = a.parent;
    door.position.set(cx, doorH, front + t + 0.05);
    const dk = createKit(scene, door, a.mats);
    const slats = 6;
    for (let i = 0; i < slats; i += 1) {
      dk.box(doorW - 0.08, doorH / slats - 0.02, 0.06, 0, -(i + 0.5) * (doorH / slats), 0, i % 2 ? "#e7e4de" : "#d4d0c8");
    }
    dk.box(0.65, 0.055, 0.04, 0, -doorH + 0.3, -0.045, frame);
    a.cyl(0.26, 0.26, doorW, cx, doorH + 0.18, front + t + 0.26, frame, { rz: Math.PI / 2 });

    const doorX = L.cx - L.fz * cx;
    const doorZ = L.zf - L.fz * front;
    let amount = 0;
    let last = 0;
    L.animators.push((time, local) => {
      const dt = Math.min(0.1, Math.max(0, time - last));
      last = time;
      const near = local ? Math.hypot(local.x - doorX, local.z - doorZ) < 16 : false;
      const goal = near ? 1 : 0;
      amount += Math.sign(goal - amount) * Math.min(Math.abs(goal - amount), dt * 2.2);
      const ease = amount * amount * (3 - 2 * amount);
      door.scaling.y = Math.max(0.03, 1 - ease);
    });
  },
};

/**
 * Inside props, in a room's frame: floor at y 0, x across ±w/2, z across ±d/2, the door in the
 * wall at -z. `spot` is a free patch of floor for a prop that stands on its own.
 */
export const INSIDE = {
  plants(k, a, R) {
    k.plant(R.w / 2 - 0.7, -R.d / 2 + 0.7, 1.1);
    k.plant(-R.w / 2 + 0.7, -R.d / 2 + 0.7, 0.9, "#7dcea0");
  },
  easel(k, a, R, s, spot) {
    k.box(0.08, 1.8, 0.08, spot.x - 0.4, 0.9, spot.z, "#7a4e2d", { rz: 0.15 });
    k.box(0.08, 1.8, 0.08, spot.x + 0.4, 0.9, spot.z, "#7a4e2d", { rz: -0.15 });
    k.box(1.2, 0.9, 0.05, spot.x, 1.35, spot.z - 0.05, "#ffffff");
    k.ball(0.35, spot.x - 0.2, 1.4, spot.z - 0.09, s.accent, { sz: 0.1 });
    k.ball(0.25, spot.x + 0.25, 1.2, spot.z - 0.09, "#5b8bd6", { sz: 0.1 });
  },
  neon(k, a, R, s) {
    const y = R.h - 0.25;
    k.box(R.w - 0.3, 0.08, 0.06, 0, y, R.d / 2 - 0.15, s.trim, { glow: 1 });
    k.box(R.w - 0.3, 0.08, 0.06, 0, y, -R.d / 2 + 0.15, s.window, { glow: 1 });
    k.box(0.06, 0.08, R.d - 0.3, R.w / 2 - 0.15, y, 0, s.window, { glow: 1 });
    k.box(0.06, 0.08, R.d - 0.3, -R.w / 2 + 0.15, y, 0, s.trim, { glow: 1 });
  },
  gaming(k, a, R, s, spot) {
    k.box(1.8, 0.08, 0.8, spot.x, 0.75, spot.z, "#1b1630");
    k.box(0.1, 0.72, 0.6, spot.x - 0.8, 0.36, spot.z, "#1b1630");
    k.box(0.1, 0.72, 0.6, spot.x + 0.8, 0.36, spot.z, "#1b1630");
    for (const x of [-0.45, 0.45]) {
      k.box(0.8, 0.5, 0.05, spot.x + x, 1.15, spot.z + 0.25, "#59f3ff", { glow: 0.9, ry: x * -0.4 });
    }
    k.box(0.7, 0.1, 0.7, spot.x, 0.5, spot.z - 0.8, s.trim);
    k.box(0.7, 0.9, 0.1, spot.x, 0.95, spot.z - 1.15, s.trim);
  },
  reading(k, a, R, s) {
    const x = R.w / 2 - 0.35;
    const z = -R.d / 2 + 2.2;
    k.box(0.5, 2, 1.6, x, 1, z, "#7a4e2d");
    ["#e23b4a", "#5b8bd6", "#ffd23f", "#3ecf8e", "#9b8cff"].forEach((hex, i) => {
      k.box(0.3, 0.42, 0.18, x - 0.1, 0.5 + Math.floor(i / 3) * 0.6, z - 0.5 + (i % 3) * 0.35, hex);
    });
  },
  chandelier(k, a, R) {
    const y = R.h - 0.9;
    k.ring(1.6, 0.08, 0, y, 0, "#d4a017", { glow: 0.3 });
    for (let i = 0; i < 8; i += 1) {
      const yaw = (i / 8) * Math.PI * 2;
      k.ball(0.22, Math.sin(yaw) * 0.8, y - 0.1, Math.cos(yaw) * 0.8, "#fff6d2", { glow: 1 });
    }
    k.cyl(0.04, 0.04, 0.8, 0, R.h - 0.45, 0, "#d4a017");
  },
  spa(k, a, R, s, spot) {
    k.cyl(2.2, 2.2, 0.6, spot.x, 0.3, spot.z, "#ffffff", { tess: 20 });
    k.cyl(1.9, 1.9, 0.05, spot.x, 0.6, spot.z, "#6fd3ff", { glow: 0.4, tess: 20 });
  },
  stars(k, a, R) {
    for (let i = 0; i < 46; i += 1) {
      const x = (((i * 37) % 100) / 100 - 0.5) * (R.w - 0.6);
      const z = (((i * 61) % 100) / 100 - 0.5) * (R.d - 0.6);
      k.ball(0.09 + (i % 3) * 0.04, x, R.h - 0.06, z, i % 4 ? "#fff6d2" : "#9fd4ff", { glow: 1, seg: 4 });
    }
  },
  pods(k, a, R, s, spot) {
    for (const dx of [-0.8, 0.8]) {
      k.cyl(1.1, 1.1, 2.3, spot.x + dx, 0.6, spot.z, "#e8eef5", { rx: Math.PI / 2 });
      k.box(0.7, 0.06, 1.8, spot.x + dx, 1.05, spot.z, s.window, { glow: 0.6, alpha: 0.7 });
    }
  },
  parrot(k, a, R, s, spot) {
    k.cyl(0.06, 0.06, 1.6, spot.x, 0.8, spot.z, "#7a4e2d");
    k.box(0.7, 0.06, 0.06, spot.x, 1.6, spot.z, "#7a4e2d");
    const bird = a.ball(0.36, spot.x, 1.85, spot.z, "#e23b4a", { sy: 1.4 });
    const beak = a.ball(0.14, 0, 0.12, -0.17, "#ffd23f");
    beak.parent = bird;
    R.animators.push((time) => {
      bird.rotation.y = Math.sin(time * 1.4) * 0.7;
    });
  },
  candy(k, a, R) {
    const colors = ["#ff4d8d", "#7ee0c3", "#ffd23f"];
    colors.forEach((hex, i) => {
      const x = -R.w / 2 + 1 + i * 1.2;
      const z = -R.d / 2 + 0.8;
      k.cyl(0.08, 0.08, 1.6, x, 0.8, z, "#ffffff");
      k.cyl(0.9, 0.9, 0.12, x, 1.75, z, hex, { rx: Math.PI / 2, glow: 0.25 });
    });
  },
  fountain(k, a, R, s, spot) {
    k.cyl(1.4, 1.6, 0.4, spot.x, 0.2, spot.z, "#7a4e2d");
    k.cyl(0.8, 1, 0.4, spot.x, 0.6, spot.z, "#8a5a3b");
    k.cyl(0.3, 0.5, 0.4, spot.x, 1, spot.z, "#a0673f");
    k.ball(0.4, spot.x, 1.3, spot.z, "#5a3a22");
  },
  igloo(k, a, R, s, spot) {
    k.ball(2.4, spot.x, 0, spot.z, "#ffffff", { glow: 0.1 });
    k.box(0.8, 0.9, 0.6, spot.x, 0.45, spot.z - 1.05, "#1d5f8a");
  },
  fireplace(k, a, R) {
    const z = R.d / 2 - 0.4;
    const x = R.w * 0.12;
    k.box(2.2, 1.8, 0.6, x, 0.9, z, "#8d7f6c");
    k.box(1.2, 0.8, 0.2, x, 0.5, z - 0.25, "#241a33");
    const fire = a.cyl(0, 0.7, 0.6, x, 0.45, z - 0.3, "#ff8a1f", { glow: 1 });
    R.animators.push((time) => {
      fire.scaling.y = 0.8 + Math.sin(time * 9) * 0.15 + Math.sin(time * 13) * 0.1;
    });
  },
  surf(k, a, R) {
    ["#ff8a5a", "#3ec6ff"].forEach((hex, i) => {
      k.box(0.55, 2.2, 0.08, -R.w / 2 + 0.25, 1.1, -R.d / 2 + 1.6 + i * 0.7, hex, { ry: Math.PI / 2, rx: 0.12 });
    });
  },
  ghosts(k, a, R) {
    const ghost = a.ball(0.9, 0, 2, 0, "#f6f3ff", { glow: 0.45, alpha: 0.85 });
    R.animators.push((time) => {
      ghost.position.set(Math.sin(time * 0.5) * R.w * 0.3, 2 + Math.sin(time * 1.7) * 0.25, Math.cos(time * 0.5) * R.d * 0.25);
    });
  },
  smart(k, a, R, s) {
    for (const z of [-R.d / 4, 0, R.d / 4]) k.box(R.w - 1, 0.03, 0.12, 0, 0.02, z, s.accent, { glow: 0.9 });
  },
  skyline(k, a, R) {
    const z = R.d / 2 - 0.12;
    k.box(R.w - 1, R.h - 0.6, 0.05, 0, R.h / 2, z, "#7fb8ff", { glow: 0.6 });
    for (let x = -R.w / 2 + 1; x < R.w / 2 - 1; x += 1.1) {
      const h = 0.8 + (((x * 13) % 7) + 7) % 7 * 0.25;
      k.box(0.9, h, 0.04, x, 0.4 + h / 2, z - 0.04, "#2a3a5a", { glow: 0.2 });
    }
  },
  pond(k, a, R, s, spot) {
    k.cyl(2.6, 2.6, 0.06, spot.x, 0.03, spot.z, "#3ec6ff", { glow: 0.4, tess: 20 });
    k.cyl(0.5, 0.5, 0.04, spot.x + 0.5, 0.07, spot.z, "#5fbf6a");
    k.cyl(0.4, 0.4, 0.04, spot.x - 0.6, 0.07, spot.z + 0.4, "#5fbf6a");
  },
  arcade(k, a, R, s) {
    ["#ff4dd8", "#59f3ff", "#ffd23f"].forEach((hex, i) => {
      const x = -R.w / 2 + 1.2 + i * 1.3;
      const z = R.d / 2 - 0.6;
      k.box(1, 2, 0.8, x, 1, z, "#1b1630");
      k.box(0.8, 0.6, 0.05, x, 1.45, z - 0.43, hex, { glow: 0.9 });
      k.box(1, 0.3, 0.3, x, 0.95, z - 0.5, s.trim);
    });
  },
  bowling(k, a, R) {
    const x = R.w / 2 - 1.2;
    k.box(1.2, 0.04, R.d - 2.5, x, 0.03, 0.4, "#d9b48a");
    for (let i = 0; i < 6; i += 1) {
      const row = i < 3 ? 0 : i < 5 ? 1 : 2;
      const col = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0;
      k.cyl(0.12, 0.16, 0.45, x + col * 0.28, 0.25, R.d / 2 - 1.2 - row * 0.3, "#ffffff");
    }
    k.ball(0.32, x, 0.17, -R.d / 2 + 2.2, "#5b4dff");
  },
  fish(k, a, R) {
    const z = R.d / 2 - 0.6;
    k.box(R.w * 0.7, R.h * 0.7, 0.8, 0, R.h * 0.4, z, "#3ec6ff", { alpha: 0.45, glow: 0.5 });
    const fish = [0, 1, 2, 3, 4].map((i) => a.ball(0.32, 0, 1 + i * 0.3, z, i % 2 ? "#ff8a3d" : "#ffd23f", { glow: 0.3, sz: 0.5 }));
    R.animators.push((time) => {
      fish.forEach((one, i) => {
        one.position.x = Math.sin(time * (0.4 + i * 0.07) + i) * R.w * 0.3;
        one.rotation.y = Math.cos(time * (0.4 + i * 0.07) + i) > 0 ? Math.PI / 2 : -Math.PI / 2;
      });
    });
  },
  telescope(k, a, R, s, spot) {
    k.cyl(0.3, 0.42, 1.8, spot.x, 1.5, spot.z, "#ffffff", { rx: -0.7 });
    for (let i = 0; i < 3; i += 1) {
      const yaw = (i / 3) * Math.PI * 2;
      k.box(0.06, 1.3, 0.06, spot.x + Math.sin(yaw) * 0.3, 0.6, spot.z + Math.cos(yaw) * 0.3, "#3a4252", { rx: Math.cos(yaw) * 0.25, rz: -Math.sin(yaw) * 0.25 });
    }
  },
  pool(k, a, R, s, spot) {
    const w = Math.min(6, R.w * 0.3);
    const d = Math.min(3.6, R.d * 0.25);
    k.box(w + 0.6, 0.1, d + 0.6, spot.x, 0.05, spot.z, "#ffffff");
    k.box(w, 0.04, d, spot.x, 0.11, spot.z, "#3ec6ff", { glow: 0.45 });
  },
  throne(k, a, R, s) {
    const z = R.d / 2 - 1;
    k.box(2, 0.04, R.d * 0.6, 0, 0.03, z - R.d * 0.3, s.accent);
    k.box(1.4, 0.6, 1, 0, 0.6, z, "#d4a017", { glow: 0.2 });
    k.box(1.4, 2.2, 0.2, 0, 1.4, z + 0.45, "#d4a017", { glow: 0.2 });
    k.box(1.1, 0.15, 0.8, 0, 0.95, z - 0.05, s.accent);
  },
  hottub(k, a, R, s, spot) {
    k.cyl(2.4, 2.4, 0.7, spot.x, 0.35, spot.z, "#7a4e2d", { tess: 20 });
    k.cyl(2, 2, 0.05, spot.x, 0.7, spot.z, "#6fd3ff", { glow: 0.45, tess: 20 });
  },
  cinema(k, a, R) {
    const z = R.d / 2 - 0.15;
    k.box(R.w * 0.55, R.h * 0.5, 0.05, 0, R.h * 0.55, z, "#e8f7ff", { glow: 0.85 });
    for (let row = 0; row < 2; row += 1) {
      for (let i = -2; i <= 2; i += 1) k.box(0.8, 0.9, 0.8, i * 1, 0.45, z - 3 - row * 1.4, "#c8102e");
    }
  },
  slide(k, a, R, s, spot) {
    k.box(1.4, 2, 1.4, spot.x + 1.2, 1, spot.z, s.trim);
    k.box(0.9, 0.08, 3.2, spot.x - 0.2, 1.05, spot.z, "#ffd23f", { rz: 0.6, ry: Math.PI / 2 });
  },
};

/** The bed, couch, TV, kitchen, table, rug, and lamps every home has, in the room's colors. */
export function furnish(k, R, s) {
  const hw = R.w / 2;
  const hd = R.d / 2;
  k.box(R.w * 0.4, 0.02, R.d * 0.32, 0, 0.012, -R.d * 0.05, s.accent);
  const bx = -hw + 1.25;
  const bz = hd - 1.35;
  k.box(1.9, 0.35, 2.3, bx, 0.25, bz, s.trim);
  k.box(1.8, 0.22, 2.2, bx, 0.53, bz, "#fffaf2");
  k.box(1.82, 0.12, 1.4, bx, 0.66, bz - 0.4, s.accent);
  k.box(1.3, 0.16, 0.45, bx, 0.72, bz + 0.8, "#ffffff");
  k.box(1.9, 1.1, 0.14, bx, 0.6, hd - 0.12, s.trim);
  k.box(0.5, 0.55, 0.5, bx + 1.35, 0.275, hd - 0.45, s.trim);
  k.cyl(0.05, 0.05, 0.35, bx + 1.35, 0.72, hd - 0.45, "#c9d3df");
  k.cyl(0.25, 0.4, 0.3, bx + 1.35, 1, hd - 0.45, "#fff2c4", { glow: 0.7 });
  const kx = hw - 0.45;
  const run = Math.min(3.4, R.d * 0.45);
  k.box(0.85, 0.95, run, kx, 0.475, hd * 0.25, "#ffffff");
  k.box(0.92, 0.06, run + 0.06, kx, 0.98, hd * 0.25, s.trim);
  k.box(0.5, 0.04, 0.6, kx - 0.05, 1.02, hd * 0.25 - run * 0.25, "#c9d3df");
  k.box(0.8, 1.9, 0.8, kx, 0.95, hd - 0.5, "#e8eef5");
  const cx = -hw + 3.3;
  const cz = -hd * 0.4;
  k.box(0.9, 0.42, 2.2, cx, 0.3, cz, s.accent);
  k.box(0.28, 0.75, 2.2, cx + 0.45, 0.6, cz, s.accent);
  for (const side of [-1, 1]) k.box(0.9, 0.55, 0.22, cx + 0.05, 0.4, cz + side * 1.1, s.accent);
  k.box(0.45, 0.5, 1.6, -hw + 0.32, 0.25, cz, s.trim);
  k.box(0.08, 0.95, 1.7, -hw + 0.24, 1.05, cz, "#1b2c3c");
  k.box(0.02, 0.82, 1.56, -hw + 0.29, 1.05, cz, "#7ec8ff", { glow: 0.85 });
  const tx = hw * 0.45;
  const tz = -hd * 0.45;
  k.cyl(1.2, 1.2, 0.06, tx, 0.75, tz, s.trim);
  k.cyl(0.12, 0.12, 0.72, tx, 0.36, tz, "#7a4e2d");
  for (const side of [-1, 1]) k.box(0.45, 0.45, 0.45, tx + side * 0.95, 0.22, tz, s.accent);
  k.cyl(0.7, 0.7, 0.06, 0, R.h - 0.04, 0, "#fff6d2", { glow: 1 });
  for (const x of [-hw * 0.5, hw * 0.5]) k.box(R.w * 0.18, 1, 0.04, x, R.h * 0.55, hd - 0.1, "#bfe6ff", { glow: 0.55 });
  k.box(0.04, 1, R.d * 0.25, -hw + 0.1, R.h * 0.55, hd * 0.1, "#bfe6ff", { glow: 0.55 });
}

/**
 * A car with a real body, glass, lights, plates, and spinning wheels. Forward is +z and the
 * driver sits on the left. `colors.type` picks the body: the player's "city-car" is an open
 * roadster, other names get a closed sedan, hatchback, or SUV. Cars of one body type share
 * meshes, so a street full of traffic is a handful of draws. `mats` is kept for callers.
 */
export function buildCar(scene, mats, name, colors) {
  let type = colors.type;
  if (!type) {
    const closed = CAR_TYPES.filter((id) => id !== "roadster");
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    type = name === "city-car" ? "roadster" : closed[hash % closed.length];
  }
  return buildFleetCar(scene, name, { paint: colors.paint, type });
}
