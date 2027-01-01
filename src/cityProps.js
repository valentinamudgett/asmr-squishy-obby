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
  const textures = new Map();
  const rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  const hexRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const cachedTex = (id, size, paint, { glow = 0, spec = 0.05, alpha = 1, emissiveScale = 0 } = {}) => {
    let material = textures.get(id);
    if (material) return material;
    const texture = new DynamicTexture(`city-tex-${id}`, { width: size, height: size }, scene, true);
    paint(texture.getContext(), size);
    texture.update();
    texture.wrapU = Texture.WRAP_ADDRESSMODE;
    texture.wrapV = Texture.WRAP_ADDRESSMODE;
    material = new StandardMaterial(`city-tmat-${id}`, scene);
    material.diffuseTexture = texture;
    if (emissiveScale > 0) {
      material.emissiveTexture = texture;
      material.emissiveColor = new Color3(emissiveScale, emissiveScale, emissiveScale);
    } else if (glow > 0) {
      material.emissiveColor = new Color3(glow, glow, glow);
    }
    material.specularColor = new Color3(spec, spec, spec);
    material.fogEnabled = false;
    if (alpha < 1) {
      material.alpha = alpha;
      material.backFaceCulling = false;
    }
    textures.set(id, material);
    return material;
  };
  const wrapDot = (ctx, size, x, y, r, color) => {
    ctx.fillStyle = color;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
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
    /** Tileable mottled rough stone / concrete texture so facades look natural, not flat plastic. */
    stone(id, baseHex, { grain = 0.09, blotch = 0.08, speck = 0.07, streaks = 0.04, seed = 101, spec = 0.05 } = {}) {
      return cachedTex(`stone-${id}`, 256, (ctx, size) => {
        const [r, g, b] = hexRgb(baseHex);
        const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
        const rand = rng(seed);
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, size, size);
        // Large soft mottled concrete patches.
        for (let i = 0; i < 95; i += 1) {
          const d = (rand() - 0.5) * 255 * blotch * 2;
          wrapDot(ctx, size, rand() * size, rand() * size, 12 + rand() * 34, `rgba(${clamp(r + d)},${clamp(g + d * 0.96)},${clamp(b + d * 0.9)},0.16)`);
        }
        // Medium mineral variation.
        for (let i = 0; i < 240; i += 1) {
          const d = (rand() - 0.5) * 255 * grain * 2;
          wrapDot(ctx, size, rand() * size, rand() * size, 3 + rand() * 11, `rgba(${clamp(r + d)},${clamp(g + d)},${clamp(b + d * 0.94)},0.18)`);
        }
        // Subtle travertine/cast-concrete directional streaks.
        for (let i = 0; i < 48; i += 1) {
          const d = (rand() - 0.5) * 255 * streaks * 2;
          const horiz = rand() > 0.35;
          const x = rand() * size;
          const y = rand() * size;
          const w = horiz ? 24 + rand() * 70 : 1 + rand() * 3;
          const h = horiz ? 1 + rand() * 3 : 20 + rand() * 60;
          ctx.fillStyle = `rgba(${clamp(r + d)},${clamp(g + d)},${clamp(b + d)},0.14)`;
          ctx.fillRect(x, y, w, h);
          if (x + w > size) ctx.fillRect(x - size, y, w, h);
          if (y + h > size) ctx.fillRect(x, y - size, w, h);
        }
        // Fine mineral specks.
        for (let i = 0; i < 1400; i += 1) {
          const d = (rand() - 0.5) * 255 * speck * 2.2;
          ctx.fillStyle = `rgba(${clamp(r + d)},${clamp(g + d)},${clamp(b + d)},0.28)`;
          ctx.fillRect(rand() * size, rand() * size, 1 + (rand() > 0.7 ? 1 : 0), 1 + (rand() > 0.7 ? 1 : 0));
        }
      }, { spec });
    },
    /** Warm mottled amber/gold backlit marble interior seen through tall glass windows. */
    amberGlow(id = "terrace-amber", { seed = 307, emissive = 0.52 } = {}) {
      return cachedTex(`amber-${id}`, 256, (ctx, size) => {
        const rand = rng(seed);
        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0, "#7c522c");
        grad.addColorStop(0.45, "#a9723d");
        grad.addColorStop(1, "#6b4524");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 110; i += 1) {
          const warm = rand() > 0.4;
          wrapDot(
            ctx,
            size,
            rand() * size,
            rand() * size,
            8 + rand() * 28,
            warm ? "rgba(232,178,108,0.18)" : "rgba(68,42,20,0.2)",
          );
        }
        // Delicate sparkling gold flecks / chandelier shimmer.
        for (let i = 0; i < 420; i += 1) {
          const bright = rand() > 0.72;
          ctx.fillStyle = bright ? "rgba(255,232,178,0.65)" : "rgba(240,196,128,0.3)";
          const s = bright ? 2 : 1 + (rand() > 0.6 ? 1 : 0);
          ctx.fillRect(rand() * size, rand() * size, s, s);
        }
      }, { emissiveScale: emissive, spec: 0.08 });
    },
    /** Dark textured moss/grass turf for foreground lawn paver bands. */
    turf(id = "terrace-turf", baseHex = "#2e462b", { seed = 509 } = {}) {
      return cachedTex(`turf-${id}`, 256, (ctx, size) => {
        const [r, g, b] = hexRgb(baseHex);
        const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
        const rand = rng(seed);
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 140; i += 1) {
          const d = (rand() - 0.5) * 34;
          wrapDot(ctx, size, rand() * size, rand() * size, 5 + rand() * 16, `rgba(${clamp(r + d * 0.7)},${clamp(g + d)},${clamp(b + d * 0.6)},0.22)`);
        }
        for (let i = 0; i < 2200; i += 1) {
          const d = (rand() - 0.48) * 48;
          ctx.fillStyle = `rgba(${clamp(r + d * 0.65)},${clamp(g + d)},${clamp(b + d * 0.55)},0.34)`;
          ctx.fillRect(rand() * size, rand() * size, 1.5, 2 + rand() * 2);
        }
      }, { spec: 0.02 });
    },
    /** Running-bond brick with mortar, so store walls read as masonry instead of flat paint. */
    brick(id, brickHex, mortarHex = "#d8cfc3", { seed = 19, spec = 0.04 } = {}) {
      return cachedTex(`brick-${id}`, 256, (ctx, size) => {
        const [r, g, b] = hexRgb(brickHex);
        const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
        const rand = rng(seed);
        ctx.fillStyle = mortarHex;
        ctx.fillRect(0, 0, size, size);
        const bw = 32;
        const bh = 14;
        const gap = 3;
        for (let row = 0, y = 0; y < size + bh; row += 1, y += bh + gap) {
          const ox = row % 2 ? bw / 2 : 0;
          for (let x = -bw; x < size + bw; x += bw + gap) {
            const d = (rand() - 0.5) * 28;
            ctx.fillStyle = `rgb(${clamp(r + d)},${clamp(g + d * 0.82)},${clamp(b + d * 0.7)})`;
            ctx.fillRect(x + ox, y, bw, bh);
            ctx.fillStyle = `rgba(255,255,255,${0.04 + rand() * 0.06})`;
            ctx.fillRect(x + ox, y, bw, 2);
          }
        }
      }, { spec });
    },
    /** Painted clapboard with plank seams, for wood storefronts. */
    wood(id, hex, { seed = 23, spec = 0.06 } = {}) {
      return cachedTex(`wood-${id}`, 256, (ctx, size) => {
        const [r, g, b] = hexRgb(hex);
        const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
        const rand = rng(seed);
        ctx.fillStyle = hex;
        ctx.fillRect(0, 0, size, size);
        const plank = 18;
        for (let y = 0; y < size; y += plank) {
          const d = (rand() - 0.5) * 18;
          ctx.fillStyle = `rgb(${clamp(r + d)},${clamp(g + d * 0.9)},${clamp(b + d * 0.75)})`;
          ctx.fillRect(0, y, size, plank - 2);
          ctx.fillStyle = "rgba(40,28,18,0.22)";
          ctx.fillRect(0, y + plank - 2, size, 2);
          for (let i = 0; i < 10; i += 1) {
            ctx.fillStyle = `rgba(${clamp(r - 18)},${clamp(g - 14)},${clamp(b - 10)},0.12)`;
            ctx.fillRect(rand() * size, y + 3 + rand() * 10, 18 + rand() * 40, 1);
          }
        }
      }, { spec });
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
    /** A box whose UVs repeat cleanly in world meters so stone/turf textures never stretch. */
    texBox(w, h, d, x, y, z, material, tile = 3.2, o = {}) {
      const uW = Math.max(0.15, w / tile);
      const uH = Math.max(0.15, h / tile);
      const uD = Math.max(0.15, d / tile);
      const faceUV = [
        new Vector4(0, 0, uW, uH),
        new Vector4(0, 0, uW, uH),
        new Vector4(0, 0, uD, uH),
        new Vector4(0, 0, uD, uH),
        new Vector4(0, 0, uW, uD),
        new Vector4(0, 0, uW, uD),
      ];
      const mesh = MeshBuilder.CreateBox("city-tbox", { width: w, height: h, depth: d, faceUV, wrap: true }, scene);
      return add(mesh, x, y, z, null, { ...o, material });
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

/**
 * Framed shop window facing -z. Interior color, a shelf, and simple goods sit behind the glass.
 * `z` is the street face of the frame.
 */
export function shopPane(k, x, y, z, w, h, look = {}) {
  const frame = look.frame ?? "#2a3138";
  const glass = look.glass ?? "#cfe8f4";
  const room = look.room ?? "#3b2c28";
  const glow = look.glow ?? 0.12;
  k.box(w + 0.18, h + 0.18, 0.1, x, y, z, frame);
  if (look.inside !== false) {
    k.box(w - 0.04, h - 0.04, 0.04, x, y, z + 0.05, room);
    if (look.shelf !== false) k.box(w - 0.28, 0.06, 0.12, x, y - h * 0.18, z + 0.03, look.sill ?? "#c4a574");
    if (look.goods) {
      for (const g of look.goods) k.box(g.w, g.h, 0.1, x + g.x, y + g.y, z + 0.02, g.hex);
    }
  }
  k.box(w - 0.1, h - 0.1, 0.035, x, y, z - 0.04, glass, { alpha: look.alpha ?? 0.4, glow });
  k.box(0.055, h - 0.12, 0.05, x, y, z - 0.055, frame);
  k.box(w - 0.12, 0.05, 0.05, x, y, z - 0.055, frame);
  k.box(w + 0.32, 0.1, 0.22, x, y - h / 2 - 0.1, z - 0.02, look.sill ?? "#d5cdc0");
}

/** Closed glass shop door facing -z, with a metal pull and a sidewalk threshold. */
export function shopDoor(k, x, z, look = {}) {
  const frame = look.frame ?? "#2a3138";
  const glass = look.glass ?? "#cdeeff";
  const w = look.w ?? 1.7;
  const h = look.h ?? 2.42;
  k.box(w + 0.22, h + 0.16, 0.12, x, h / 2 + 0.04, z, frame);
  k.box(w - 0.08, h - 0.1, 0.04, x, h / 2, z + 0.04, look.room ?? "#2c2420");
  k.box(w - 0.16, h - 0.18, 0.035, x, h / 2, z - 0.04, glass, { alpha: 0.38, glow: look.glow ?? 0.14 });
  k.box(0.06, h - 0.16, 0.05, x, h / 2, z - 0.055, frame);
  k.box(0.07, 0.42, 0.07, x - w * 0.28, 1.18, z - 0.09, "#dfe6ec");
  k.box(w + 0.55, 0.08, 0.46, x, 0.05, z - 0.22, look.step ?? "#cfc6b8");
}

/** Open walk-in doorway: jambs, header, threshold, and a door leaf parked inside. */
export function shopEntry(k, x, z, look = {}) {
  const frame = look.frame ?? "#5a3b2a";
  const w = look.w ?? 1.7;
  const h = look.h ?? 2.45;
  k.box(0.12, h, 0.16, x - w / 2, h / 2, z, frame);
  k.box(0.12, h, 0.16, x + w / 2, h / 2, z, frame);
  k.box(w + 0.12, 0.14, 0.16, x, h + 0.02, z, frame);
  k.box(w - 0.08, 0.08, 0.06, x, h - 0.18, z - 0.02, look.glass ?? "#cfe8f4", { alpha: 0.42, glow: 0.1 });
  k.box(0.08, h - 0.2, 0.62, x + w / 2 + 0.28, h / 2 - 0.04, z + 0.28, look.leaf ?? frame);
  k.box(0.06, 0.28, 0.06, x + w / 2 + 0.22, 1.15, z + 0.08, "#dfe6ec");
  k.box(w + 0.7, 0.08, 0.5, x, 0.05, z - 0.24, look.step ?? "#cfc6b8");
}

/** Striped canvas awning with a hanging valance and two metal arms. Faces -z. */
export function shopAwning(k, x, z, w, color, look = {}) {
  const stripes = look.stripes ?? 6;
  const y = look.y ?? 3.18;
  const depth = look.depth ?? 1.55;
  const stripeW = w / stripes;
  for (let s = 0; s < stripes; s += 1) {
    const ax = x - w / 2 + (s + 0.5) * stripeW;
    k.box(stripeW + 0.02, 0.1, depth, ax, y, z - depth / 2, s % 2 ? "#ffffff" : color, { rx: look.tilt ?? -0.32 });
  }
  k.box(w + 0.08, 0.26, 0.08, x, y - 0.4, z - depth + 0.06, color);
  k.box(0.06, 0.06, depth - 0.15, x - w / 2 + 0.18, y - 0.16, z - depth / 2, "#5a6168");
  k.box(0.06, 0.06, depth - 0.15, x + w / 2 - 0.18, y - 0.16, z - depth / 2, "#5a6168");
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
   * Terrace mansion front, matched closely to the attached photo: textured grey stone/concrete,
   * a projecting 10-sided (octagonal-look) glass tower with thick stone ribs, black mullions,
   * a thick dark-charcoal crown, warm mottled amber interior & double ring chandelier, two tall
   * flanking stone piers, a left recessed dark entry porch with upper-left amber window, wide
   * stepped stone stairs with 3 cube fountains & tiny step lights, tiered lush bush planters,
   * two curved palms, foreground moss paver bands, and a modern angled-pillar carport with an
   * open upper concrete frame (no pool in front, no fake car).
   */
  terraceFront(k, a, L, s, hooks) {
    const mats = k.mats;
    const mStone = mats.stone("t-stone", "#a59f97", { blotch: 0.1, grain: 0.1, speck: 0.08, streaks: 0.05, seed: 101 });
    const mStoneL = mats.stone("t-stone-l", "#b6b0a8", { blotch: 0.08, grain: 0.09, speck: 0.06, streaks: 0.04, seed: 202 });
    const mStoneD = mats.stone("t-stone-d", "#868079", { blotch: 0.11, grain: 0.11, speck: 0.09, streaks: 0.05, seed: 303 });
    const mFount = mats.stone("t-fount", "#69645d", { blotch: 0.12, grain: 0.12, speck: 0.1, seed: 404 });
    const mPave = mats.stone("t-pave", "#9e9890", { blotch: 0.07, grain: 0.08, speck: 0.07, streaks: 0.03, seed: 505 });
    const mCrown = mats.stone("t-crown", "#4a433d", { blotch: 0.05, grain: 0.06, speck: 0.04, seed: 606, spec: 0.1 });
    const mAmber = mats.amberGlow("t-amber", { seed: 707, emissive: 0.58 });
    const mTurf = mats.turf("t-turf", "#2f472d", { seed: 808 });

    const metal = "#211f1d";
    const carportCol = "#2f2b28";
    const carportTrim = "#1b1917";
    const glass = "#483b2e";
    const railGlass = "#222629";
    const warm = "#ffe4b5";
    const mLeaves = [
      mats.stone("t-leaf-0", "#22361f", { blotch: 0.14, grain: 0.14, speck: 0.1, seed: 901, spec: 0.01 }),
      mats.stone("t-leaf-1", "#2b4326", { blotch: 0.14, grain: 0.14, speck: 0.1, seed: 902, spec: 0.01 }),
      mats.stone("t-leaf-2", "#35502e", { blotch: 0.14, grain: 0.14, speck: 0.1, seed: 903, spec: 0.01 }),
      mats.stone("t-leaf-3", "#263c22", { blotch: 0.14, grain: 0.14, speck: 0.1, seed: 904, spec: 0.01 }),
    ];
    const soil = "#1b2b18";

    const st = (w, h, d, x, y, z, mat = mStone, tile = 3.4, o) => k.texBox(w, h, d, x, y, z, mat, tile, o);
    const hash = (v) => Math.abs(Math.sin(v * 12.9898 + 4.1414) * 43758.5453) % 1;

    /** Lush rounded layered tropical bush cluster with matte textured foliage (no plastic shine). */
    const bush = (x, z, y, sc = 1, seed = 0) => {
      const h0 = hash(x * 3.1 + z * 5.7 + seed);
      const h1 = hash(x * 7.3 - z * 2.9 + seed);
      const h2 = hash(x * 1.9 + z * 8.3 + seed);
      const c0 = mLeaves[Math.floor(h0 * mLeaves.length)];
      const c1 = mLeaves[Math.floor(h1 * mLeaves.length)];
      const c2 = mLeaves[Math.floor(h2 * mLeaves.length)];
      k.ball(1.65 * sc, x, y + 0.36 * sc, z, null, { seg: 6, sx: 1.2, sy: 0.5, sz: 1.1, material: c0 });
      k.ball(1.25 * sc, x + 0.52 * sc, y + 0.52 * sc, z - 0.2 * sc, null, { seg: 6, sy: 0.58, material: c1 });
      k.ball(1.2 * sc, x - 0.48 * sc, y + 0.48 * sc, z + 0.24 * sc, null, { seg: 6, sy: 0.56, material: c2 });
      k.ball(0.95 * sc, x + (h0 - 0.5) * 0.45 * sc, y + 0.7 * sc, z + (h1 - 0.5) * 0.4 * sc, null, { seg: 5, sy: 0.52, material: mLeaves[2] });
    };

    // -------------------------------------------------------------------------
    // 1. CENTER: TALL 10-SIDED (OCTAGONAL-LOOK) GLASS ENTRY TOWER + CROWN
    // -------------------------------------------------------------------------
    const cz = -0.25;
    const R = 4.85;
    const sides = 10;
    const step = (Math.PI * 2) / sides;
    const apothem = (r) => r * Math.cos(Math.PI / sides);
    const facetW = (r) => 2 * r * Math.sin(Math.PI / sides);
    const plinthH = 2.15;
    const towerTop = 11.35;
    const glassH = towerTop - plinthH;
    const glassMidY = (plinthH + towerTop) / 2;

    // Raised octagonal/decagonal stone base plinth + crisp coping lip.
    const plinthR = R + 1.05;
    const plinthTop = plinthH + 0.14;
    k.cyl(plinthR * 2, plinthR * 2, plinthH, 0, plinthH / 2, cz, null, { tess: sides, material: mStone });
    k.cyl((plinthR + 0.12) * 2, (plinthR + 0.12) * 2, 0.14, 0, plinthH + 0.07, cz, null, { tess: sides, material: mStoneL });
    // Solid colliders for the raised plinth and tower core behind the glass.
    hooks?.solid?.(plinthR * 1.85, plinthTop, plinthR * 1.12, 0, plinthTop / 2, cz - plinthR * 0.45, { car: true, camera: false });
    hooks?.solid?.(R * 1.85, plinthH + 2.2, 4.8, 0, (plinthH + 2.2) / 2, -2.4, { car: true, camera: false });

    // Inner warm amber backlit marble wall behind the chandelier (set back so full rings read clearly).
    const rIn = 1.9;
    const aIn = apothem(rIn);
    const wIn = facetW(rIn) + 0.08;
    for (const f of [-2, -1, 0, 1, 2]) {
      const ang = Math.PI + f * step;
      k.texBox(wIn, glassH, 0.08, Math.sin(ang) * aIn, glassMidY, cz + Math.cos(ang) * aIn, mAmber, 4.2, { ry: ang });
    }
    k.texBox(9.4, glassH, 0.1, 0, glassMidY, 0.02, mAmber, 4.5);
    // Warm ceiling glow disc inside the tower crown.
    k.cyl((R - 0.15) * 2, (R - 0.15) * 2, 0.12, 0, towerTop - 0.06, cz, "#5c3f24", { tess: sides, glow: 0.35 });

    // Double hanging dark-bronze circular ring chandeliers with warm glowing undersides & shimmer strands.
    const chanZ = -3.0;
    for (const [d, thick, y] of [[2.35, 0.22, 10.05], [3.1, 0.25, 8.15]]) {
      k.ring(d, thick, 0, y, chanZ, "#1c1612");
      k.ring(d - 0.06, 0.065, 0, y - thick * 0.48, chanZ, warm, { glow: 1.0 });
      for (let i = 0; i < 4; i += 1) {
        const ang = (i / 4) * Math.PI * 2 + (d > 2.8 ? Math.PI / 4 : 0);
        k.box(0.035, towerTop - y, 0.035, Math.sin(ang) * (d / 2), (towerTop + y) / 2, chanZ + Math.cos(ang) * (d / 2), "#181310");
      }
    }
    // Delicate central sparkling crystal/gold hanging strands.
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const rad = i === 0 ? 0 : 0.36 + (i % 2) * 0.24;
      const len = 3.4 + hash(i * 9.1) * 2.4;
      k.box(0.045, len, 0.045, Math.sin(ang) * rad, towerTop - len / 2 - 0.15, chanZ + Math.cos(ang) * rad, "#ffe0a8", { glow: 0.9, alpha: 0.82 });
    }
    // Two subtle smaller side ring chandeliers visible through flanking facets (like the photo).
    for (const sx of [-2.45, 2.45]) {
      k.ring(1.25, 0.09, sx, 9.55, -1.65, "#2b241e");
      k.ring(1.2, 0.04, sx, 9.48, -1.65, warm, { glow: 0.9 });
      k.box(0.025, towerTop - 9.55, 0.025, sx, (towerTop + 9.55) / 2, -1.65, "#1f1a16");
    }

    // Outer 5 front glass facets with center thin black vertical mullion & horizontal mullions.
    // The lower center bay is the glass double-door, drawn in the same glass-wall language.
    const aGlass = apothem(R);
    const wGlass = facetW(R);
    const doorZ = cz - aGlass;
    const doorTopY = 6.85;
    const doorH = doorTopY - plinthTop;
    for (const f of [-2, -1, 0, 1, 2]) {
      const ang = Math.PI + f * step;
      const fx = Math.sin(ang) * aGlass;
      const fz = cz + Math.cos(ang) * aGlass;
      k.box(wGlass - 0.12, glassH, 0.06, fx, glassMidY, fz, glass, { alpha: 0.28, ry: ang });
      // Center vertical black mullion.
      k.box(0.11, glassH, 0.16, fx, glassMidY, fz, metal, { ry: ang });
      // Horizontal black mullions (bottom, mid, top).
      for (const my of [plinthH + 0.12, 6.85, towerTop - 0.1]) {
        k.box(wGlass, 0.12, 0.16, fx, my, fz, metal, { ry: ang });
      }
    }
    // Glass double front doors in the lower center bay: same glass tone, metal, and mullion thickness.
    const doorW = Math.min(2.72, wGlass - 0.22);
    const doorY = plinthTop + doorH / 2;
    const leafGap = 0.055;
    const leafW = (doorW - leafGap * 2) / 2;
    for (const side of [-1, 1]) {
      const lx = side * (leafGap + leafW / 2);
      k.box(leafW, doorH - 0.18, 0.05, lx, doorY, doorZ - 0.02, glass, { alpha: 0.36 });
      k.box(0.11, doorH - 0.08, 0.16, side * (doorW / 2), doorY, doorZ - 0.01, metal);
      k.box(leafW, 0.12, 0.16, lx, plinthTop + 0.08, doorZ - 0.01, metal);
      k.box(leafW, 0.12, 0.16, lx, doorTopY - 0.08, doorZ - 0.01, metal);
    }
    // Center meeting stile matching the facet mullion.
    k.box(0.11, doorH - 0.08, 0.16, 0, doorY, doorZ - 0.01, metal);
    // Slim brass pulls so the glass leaves still read as doors.
    const handleY = plinthTop + 1.72;
    const handleH = 1.28;
    for (const side of [-1, 1]) {
      const hx = side * 0.22;
      k.box(0.07, handleH, 0.07, hx, handleY, doorZ - 0.16, "#e6c57a");
      for (const dy of [-handleH * 0.38, handleH * 0.38]) {
        k.box(0.05, 0.05, 0.12, hx, handleY + dy, doorZ - 0.1, "#c4a15a");
      }
    }
    // Warm recessed downlights on the door header, flush with the glass wall.
    for (const lx of [-0.72, 0.72]) {
      k.cyl(0.16, 0.16, 0.03, lx, doorTopY - 0.14, doorZ - 0.08, warm, { glow: 1.0, tess: 10 });
    }
    // Thin dark doormat on the plinth porch right outside the double doors.
    k.box(2.0, 0.025, 0.78, 0, plinthTop + 0.015, doorZ - 0.68, "#332c26");
    // Thick vertical textured grey stone ribs at the 6 front vertices.
    for (let v = -3; v <= 2; v += 1) {
      const ang = Math.PI + (v + 0.5) * step;
      const vx = Math.sin(ang) * R;
      const vz = cz + Math.cos(ang) * R;
      st(0.46, glassH + 0.08, 0.54, vx, glassMidY, vz, mStoneL, 2.8, { ry: ang });
    }
    // Thick dark brown-charcoal overhanging octagonal/decagonal roof crown.
    const crownH = 1.45;
    k.cyl((R + 0.58) * 2, (R + 0.52) * 2, crownH, 0, towerTop + crownH / 2 - 0.04, cz, null, { tess: sides, material: mCrown });
    k.cyl((R + 0.44) * 2, (R + 0.44) * 2, 0.16, 0, towerTop + 0.02, cz, metal, { tess: sides });

    // Low dark-tinted glass railing wrapping continuously around the front of the plinth.
    const rRail = plinthR - 0.14;
    const aRail = apothem(rRail);
    const wRail = facetW(rRail);
    const railH = 0.96;
    const railBase = plinthH + 0.14;
    for (const f of [-2, -1, 1, 2]) {
      const ang = Math.PI + f * step;
      const rx = Math.sin(ang) * aRail;
      const rz = cz + Math.cos(ang) * aRail;
      k.box(wRail - 0.04, railH, 0.05, rx, railBase + railH / 2, rz, railGlass, { alpha: 0.44, ry: ang });
      k.box(wRail + 0.02, 0.07, 0.1, rx, railBase + railH + 0.02, rz, metal, { ry: ang });
      k.box(wRail + 0.02, 0.06, 0.09, rx, railBase + 0.03, rz, metal, { ry: ang });
      k.box(0.06, railH, 0.08, rx, railBase + railH / 2, rz, metal, { ry: ang });
    }
    for (let v = -3; v <= 2; v += 1) {
      const ang = Math.PI + (v + 0.5) * step;
      k.box(0.08, railH + 0.04, 0.08, Math.sin(ang) * rRail, railBase + railH / 2, cz + Math.cos(ang) * rRail, metal, { ry: ang });
    }

    // Two tall solid grey stone rectangular wall piers tightly flanking the glass tower.
    for (const side of [-1, 1]) {
      st(2.15, 12.65, 2.8, side * 5.65, 6.325, -0.95, mStone, 3.6);
      // Thin dark vertical shadow reveal right beside the glass drum.
      k.box(0.08, 12.65, 0.22, side * 4.56, 6.325, -2.28, metal);
      // Thin crisp stone coping cap on top of each pier.
      st(2.26, 0.16, 2.92, side * 5.65, 12.73, -0.95, mStoneL, 3.2);
    }

    // -------------------------------------------------------------------------
    // 2. LEFT BAY: LOWER & UPPER WARM AMBER WINDOWS + STONE FRAME + ROOF SLAB
    // -------------------------------------------------------------------------
    const landY = plinthTop;
    // Left facade stone wall backing (`x: -16.8..-6.7`).
    st(10.1, 10.2, 0.6, -11.75, 5.1, -0.1, mStone, 3.6);
    // Mid-level horizontal stone band dividing lower and upper windows.
    st(10.2, 0.85, 1.8, -11.75, 6.42, -0.85, mStoneL, 3.4);
    // Stone trim frame left of the lower window (`x: -16.8..-14.8`) and solid base plinth.
    st(2.0, 5.95, 1.3, -15.8, 2.975, -0.6, mStone, 3.2);
    st(8.0, 2.1, 1.1, -10.8, 1.05, -0.5, mStone, 3.2);
    // Ground-storey warm amber glass window matching the upper window.
    const lwW = 7.8;
    const lwH = 3.65;
    const lwX = -10.9;
    const lwY = 2.2 + lwH / 2;
    k.texBox(lwW, lwH, 0.06, lwX, lwY, -0.42, mAmber, 3.8);
    k.box(lwW, lwH, 0.05, lwX, lwY, -0.52, glass, { alpha: 0.3 });
    for (let i = 0; i <= 3; i += 1) {
      k.box(0.11, lwH + 0.06, 0.14, -14.8 + (lwW * i) / 3, lwY, -0.56, metal);
    }
    for (const my of [2.2, 2.2 + lwH * 0.52, 2.2 + lwH]) {
      k.box(lwW + 0.08, 0.11, 0.14, lwX, my, -0.56, metal);
    }

    // Second-storey warm amber glass window (`x: -14.8..-7.0`, `y: 6.85..10.15`).
    const uwX0 = -14.8;
    const uwX1 = -7.0;
    const uwW = uwX1 - uwX0;
    const uwY0 = 6.85;
    const uwY1 = 10.15;
    const uwH = uwY1 - uwY0;
    const uwX = (uwX0 + uwX1) / 2;
    const uwY = (uwY0 + uwY1) / 2;
    k.texBox(uwW, uwH, 0.06, uwX, uwY, -0.42, mAmber, 3.8);
    k.box(uwW, uwH, 0.05, uwX, uwY, -0.52, glass, { alpha: 0.3 });
    for (let i = 0; i <= 3; i += 1) {
      k.box(0.11, uwH + 0.06, 0.14, uwX0 + (uwW * i) / 3, uwY, -0.56, metal);
    }
    for (const my of [uwY0, uwY0 + uwH * 0.56, uwY1]) {
      k.box(uwW + 0.08, 0.11, 0.14, uwX, my, -0.56, metal);
    }
    // Stone trim frame left of the upper window.
    st(2.0, uwH, 1.3, -15.8, uwY, -0.6, mStone, 3.2);
    // Thick flat concrete roof overhang above the left bay (lower than the 12.65m flanking piers!).
    st(11.4, 1.05, 3.1, -12.3, 10.7, -1.15, mStoneL, 3.6);
    st(11.5, 0.14, 3.2, -12.3, 11.28, -1.15, mStoneD, 3.4);

    // -------------------------------------------------------------------------
    // 3. TOP LANDING + WIDE STEPPED STONE STAIRS + 3 CUBE FOUNTAINS (CENTERED)
    // -------------------------------------------------------------------------
    // Top landing porch floor connecting the centered stairs straight into the glass tower plinth.
    st(5.2, landY, 2.2, 0, landY / 2, -6.5, mPave, 3.4);
    hooks?.solid?.(5.2, landY, 2.2, 0, landY / 2, -6.5, { car: false, camera: false });

    // Wide stepped stone staircase centered right in front of the glass tower (`x: -2.3..+2.3`, width 4.6).
    // Includes 3 deeper flat landing steps aligned with the 3 cube fountains, rising smoothly (`<= 0.19m`) to `plinthTop`.
    const stairX = 0;
    const stairW = 4.6;
    const stepDefs = [
      // [zFront, zBack, topY, light, fountain]
      [-20.8, -19.5, 0.20, false, false],
      [-19.5, -17.7, 0.39, true, true],   // Fountain 1 landing
      [-17.7, -16.5, 0.58, false, false],
      [-16.5, -15.3, 0.77, true, false],
      [-15.3, -13.5, 0.96, false, true],  // Fountain 2 landing
      [-13.5, -12.3, 1.15, true, false],
      [-12.3, -11.1, 1.34, false, false],
      [-11.1, -9.4, 1.53, true, true],    // Fountain 3 landing
      [-9.4, -8.3, 1.72, false, false],
      [-8.3, -7.4, 1.91, true, false],
      [-7.4, -6.5, 2.10, false, false],
    ];
    for (const [z0, z1, topY, hasLight, hasFountain] of stepDefs) {
      const d = z1 - z0;
      const mz = (z0 + z1) / 2;
      st(stairW, topY, d, stairX, topY / 2, mz, mStoneL, 3.2);
      // Darker crisp riser strip on the front face of each step.
      st(stairW + 0.02, 0.07, 0.06, stairX, topY - 0.035, z0 - 0.01, mStoneD, 2.4);
      // Walkable low-rise collider (`<= 0.18m` rise, smoothly climbable by PhysicsCharacterController).
      hooks?.solid?.(stairW, topY, d, stairX, topY / 2, mz, { car: false, camera: false });

      // Stepped retaining cheek wall along the right edge of the stairs.
      const rwH = topY + 0.62;
      st(0.55, rwH, d + 0.04, stairX + stairW / 2 + 0.275, rwH / 2, mz, mStone, 2.8);

      // Tiny round warm-white glowing step light flush on the right edge of every other step.
      if (hasLight) {
        k.cyl(0.24, 0.26, 0.04, stairX + stairW / 2 - 0.42, topY + 0.02, z0 + 0.45, warm, { glow: 1.0, tess: 10 });
      }

      // Stepped retaining wall on the left edge of the stairs + 3 cube fountains on pedestals.
      const lwX = stairX - stairW / 2 - 0.72;
      if (hasFountain) {
        const pedH = topY + 0.48;
        st(1.55, pedH, 1.65, lwX, pedH / 2, mz, mStone, 2.6);
        // Thin dark charcoal square base pad.
        k.box(1.48, 0.1, 1.48, lwX, pedH + 0.05, mz, metal);
        // Dark textured grey stone cube fountain body.
        const cubeH = 0.96;
        const cubeY = pedH + 0.1 + cubeH / 2;
        st(1.12, cubeH, 1.12, lwX, cubeY, mz, mFount, 1.8);
        // Recessed pale-blue/white glowing top basin (crisp, not bright neon pool blue).
        const topF = pedH + 0.1 + cubeH;
        k.box(0.92, 0.04, 0.92, lwX, topF + 0.01, mz, "#dce5e9", { glow: 0.45 });
        k.box(0.68, 0.04, 0.68, lwX, topF + 0.02, mz, "#eef4f7", { glow: 0.6 });
        // Small bubbly white water spout jet in the center (animated gently).
        const spout = a.cyl(0.1, 0.22, 0.34, lwX, topF + 0.19, mz, "#f6fbfd", { alpha: 0.85, glow: 0.75, tess: 8 });
        a.ball(0.24, lwX, topF + 0.1, mz, "#ffffff", { alpha: 0.82, glow: 0.75, seg: 6, sy: 0.55 });
        const phase = mz * 0.7;
        L.animators.push((time) => {
          spout.scaling.y = 0.85 + Math.sin(time * 7.5 + phase) * 0.2;
        });
      } else {
        const lwH = topY + 0.52;
        st(0.62, lwH, d + 0.04, stairX - stairW / 2 - 0.31, lwH / 2, mz, mStone, 2.8);
      }
    }
    // Foreground flat stone paving apron at the bottom of the centered stairs + accent floor lights.
    st(7.6, 0.08, 4.6, 0, 0.06, -21.9, mPave, 3.4);
    for (const lx of [-2.4, 2.4]) k.cyl(0.24, 0.26, 0.04, lx, 0.11, -21.2, warm, { glow: 1.0, tess: 10 });

    // -------------------------------------------------------------------------
    // 4. STEPPED STONE PLANTER TERRACES & LUSH LEAFY BUSHES
    // -------------------------------------------------------------------------
    const planter = (x0, x1, z0, z1, h, seed = 0, ry = 0) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const x = (x0 + x1) / 2;
      const z = (z0 + z1) / 2;
      st(w, h, d, x, h / 2, z, mStone, 3.0, { ry });
      st(w + 0.08, 0.1, d + 0.08, x, h + 0.05, z, mStoneL, 3.0, { ry });
      k.box(w - 0.45, 0.06, d - 0.45, x, h + 0.07, z, soil, { ry });
      // Dense overlapping lush rounded bushes packed full across the bed so it reads as a planter, not steps.
      const cols = Math.max(1, Math.round((w - 0.6) / 1.45));
      const rows = Math.max(1, Math.round((d - 0.6) / 1.45));
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const lx = -w / 2 + 0.7 + ((c + 0.5) / cols) * Math.max(0.2, w - 1.4);
          const lz = -d / 2 + 0.7 + ((r + 0.5) / rows) * Math.max(0.2, d - 1.4);
          const jx = (hash(c * 13 + r * 7 + seed) - 0.5) * 0.45;
          const jz = (hash(c * 5 + r * 17 + seed) - 0.5) * 0.45;
          const px = x + (lx + jx) * Math.cos(ry) + (lz + jz) * Math.sin(ry);
          const pz = z - (lx + jx) * Math.sin(ry) + (lz + jz) * Math.cos(ry);
          bush(px, pz, h + 0.04, 0.85 + hash(c * 3 + r * 11 + seed) * 0.42, seed + c + r * 5);
        }
      }
    };

    // Left of the centered stairs: 3 wide continuous tiered rough-stone planter walls.
    planter(-20.4, -3.7, -20.2, -15.4, 0.85, 11);
    planter(-20.4, -3.7, -15.4, -10.2, 1.45, 22);
    planter(-20.4, -6.2, -10.2, -4.2, 2.05, 33);
    planter(-6.2, -3.7, -10.2, -5.8, 1.85, 44);

    // Right of the centered stairs (between stairs and driveway): 3 neat stepped planter terraces.
    planter(3.0, 6.05, -10.4, -5.8, 1.5, 55);
    planter(3.0, 6.05, -15.0, -10.4, 0.98, 66);
    planter(3.0, 6.05, -19.2, -15.0, 0.48, 77);

    // Low foreground leafy accent clusters flanking the bottom of the stairs.
    bush(-3.9, -21.2, 0.08, 0.62, 88);
    bush(3.9, -20.8, 0.08, 0.58, 99);

    // Dark-green textured grass/moss paver bands along the bottom foreground.
    const turfBand = (x0, x1, z0, z1) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const x = (x0 + x1) / 2;
      const z = (z0 + z1) / 2;
      st(w, 0.06, d, x, 0.05, z, mPave, 3.0);
      k.texBox(w - 0.5, 0.06, d - 0.5, x, 0.065, z, mTurf, 2.6);
    };
    turfBand(-20.4, -3.85, -24.2, -20.2);
    turfBand(3.85, 6.1, -24.2, -19.2);
    // Crisp stone divider lines cutting the foreground turf into large paver squares.
    st(0.28, 0.07, 4.0, -14.8, 0.072, -22.2, mPave, 2.4);
    st(0.28, 0.07, 4.0, -9.3, 0.072, -22.2, mPave, 2.4);

    // Two curved palm trees flanking the centered glass tower.
    const leftPalm = k.palm(-13.8, -7.2, 1.12);
    if (leftPalm) leftPalm.position.y = 2.02;
    const rightPalm = k.palm(5.05, -7.4, 0.82);
    if (rightPalm) rightPalm.position.y = 1.48;

    // -------------------------------------------------------------------------
    // 5. RIGHT SIDE: CONCRETE DRIVEWAY + MODERN ANGLED-PILLAR CARPORT (NO CAR!)
    //    Stops cleanly at terraceGarage's left wall (x = 16.2).
    // -------------------------------------------------------------------------
    const cpX0 = 6.35;
    const cpX1 = 16.05;
    const cpW = cpX1 - cpX0;
    const cpX = (cpX0 + cpX1) / 2;
    // Clean concrete driveway running from the street into the carport.
    st(cpW, 0.08, 24.0, cpX, 0.06, -12.0, mPave, 3.6);
    for (let z = -22.0; z <= -2.0; z += 3.2) {
      k.box(cpW - 0.4, 0.015, 0.05, cpX, 0.102, z, "#7d7770");
    }
    // Crisp black curb lines along both edges of the driveway (like the photo).
    for (const cx of [cpX0 + 0.12, cpX1 - 0.12]) {
      k.box(0.24, 0.16, 23.8, cx, 0.14, -12.0, metal);
    }

    // Open modern flat dark-charcoal carport roof (`x: 6.4..16.15`, `z: -8.2..0.2`).
    const cpRoofY = 5.35;
    k.box(cpW + 0.25, 0.72, 8.5, cpX, cpRoofY, -4.0, carportCol);
    k.box(cpW + 0.36, 0.14, 8.62, cpX, cpRoofY + 0.34, -4.0, carportTrim);
    k.box(cpW + 0.36, 0.14, 8.62, cpX, cpRoofY - 0.34, -4.0, carportTrim);
    // Warm recessed downlights under the carport roof soffit.
    for (const lx of [9.0, 13.4]) {
      for (const lz of [-6.0, -2.4]) {
        k.cyl(0.22, 0.22, 0.03, lx, cpRoofY - 0.38, lz, warm, { glow: 0.95, tess: 10 });
      }
    }
    // Bold angled/slanted dark-charcoal diagonal pillars on left and right front corners.
    const tilt = 0.28; // Bottom forward toward street (-z), top meeting the roof header.
    const pilLen = 5.35;
    for (const px of [7.25, 15.15]) {
      k.box(0.82, pilLen, 0.95, px, pilLen / 2 - 0.08, -7.45, carportCol, { rx: tilt });
      // Subtle dark rear support post framing the carport back.
      k.box(0.5, 5.05, 0.55, px, 2.52, -0.35, carportCol);
    }
    // Light collider on the left front carport pillar so cars steer cleanly through the wide bay.
    hooks?.solid?.(0.95, 4.8, 1.3, 7.25, 2.4, -7.45, { car: true, camera: false });

    // Dark-stone recessed back & inner-right cladding of the carport bay (NO fake car!).
    st(cpW - 0.2, 5.0, 0.2, cpX, 2.5, 0.02, mStoneD, 3.2);
    st(0.14, 5.0, 8.2, cpX1 + 0.02, 2.5, -4.0, mStoneD, 3.2);
    k.box(cpW - 1.2, 3.9, 0.12, cpX, 2.05, -0.06, "#3a3531");
    k.box(3.8, 0.22, 0.14, cpX, 3.35, -0.1, warm, { glow: 0.65 });

    // Tall grey concrete architectural frame ABOVE the carport with an open sky cutout window.
    st(cpW + 0.15, 1.65, 2.1, cpX, 11.15, -4.6, mStone, 3.6);
    st(1.65, 5.0, 2.1, cpX1 - 0.6, 8.1, -4.6, mStone, 3.4);
    st(1.45, 5.0, 2.1, cpX0 + 0.85, 8.1, -4.6, mStone, 3.4);
    st(cpW + 0.25, 0.16, 2.22, cpX, 12.04, -4.6, mStoneL, 3.2);
    // Side concrete return tying the carport frame back to the main right wall.
    st(1.4, 6.2, 5.2, cpX1 - 0.55, 8.8, -1.6, mStone, 3.6);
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
    const mats = k.mats;
    // Reuse Cozy Mansion's exact textured grey stone & paver materials from terraceFront.
    const mStone = mats.stone("t-stone", "#a59f97", { blotch: 0.1, grain: 0.1, speck: 0.08, streaks: 0.05, seed: 101 });
    const mPave = mats.stone("t-pave", "#9e9890", { blotch: 0.07, grain: 0.08, speck: 0.07, streaks: 0.03, seed: 505 });
    const st = (w, h, d, x, y, z, mat = mStone, tile = 3.4) => k.texBox(w, h, d, x, y, z, mat, tile);

    // Exterior shell colors matching terraceFront's modern dark-charcoal carport.
    const roofCol = "#2f2b28";
    const roofTrim = "#1b1917";
    const frame = "#1b1917";
    // Interior palette matching Cozy Mansion's indoor garage (cityTerrace.js & cityRooms.js).
    const wood = "#c4a574";
    const woodDark = "#8a5a32";
    const wallIn = "#6e5340";
    const ceilCol = "#1a1614";
    const floorCol = "#a8a298";
    const padCol = "#4a4642";
    const ledCol = "#f4f1ea";
    const cubeCol = "#f7f4ef";
    const warm = "#ffe4b5";

    const x0 = 16.2;
    const x1 = 25.5;
    const front = -8.1;
    const back = 0.9;
    const top = 5.32;
    const t = 0.4;
    const cx = (x0 + x1) / 2;
    const inX0 = x0 + t;
    const inX1 = x1 - t;
    const inZ0 = front + t;
    const inZ1 = back - t;
    const inW = x1 - x0 - t * 2;
    const inD = back - front - t * 2;
    const inZ = (front + back) / 2;
    const doorW = 6.5;
    const doorH = 3.4;
    const pier = (x1 - x0 - doorW) / 2;

    // Exterior textured grey stone shell (exact same dimensions & colliders as before).
    const wall = (w, h, d, x, y, z) => {
      st(w, h, d, x, y, z, mStone, 3.4);
      hooks?.solid?.(w, h, d, x, y, z);
    };
    wall(t, top, back - front, x0 + t / 2, top / 2, inZ);
    wall(t, top, back - front, x1 - t / 2, top / 2, inZ);
    wall(inW, top, t, cx, top / 2, back - t / 2);
    for (const side of [-1, 1]) wall(pier, top, t, cx + side * (doorW / 2 + pier / 2), top / 2, front + t / 2);
    // The header over the door is only a look: a collider there would block cars at any height.
    st(doorW, top - doorH, t, cx, (top + doorH) / 2, front + t / 2, mStone, 3.4);

    // Crisp dark-charcoal doorway surround + interior soffit/jamb liner (no colliders).
    k.box(doorW + 0.36, 0.2, 0.08, cx, doorH + 0.1, front - 0.04, frame);
    for (const side of [-1, 1]) {
      k.box(0.18, doorH, 0.08, cx + side * (doorW / 2 + 0.09), doorH / 2, front - 0.04, frame);
      k.box(0.03, doorH, t + 0.02, cx + side * (doorW / 2 - 0.015), doorH / 2, front + t / 2, frame);
      // Warm modern wall-sconce cube lights on the front stone piers.
      const sx = cx + side * (doorW / 2 + pier / 2);
      k.box(0.28, 0.42, 0.14, sx, 2.55, front - 0.07, roofCol);
      k.box(0.2, 0.28, 0.04, sx, 2.55, front - 0.145, warm, { glow: 0.85 });
    }
    k.box(doorW, 0.03, t + 0.02, cx, doorH + 0.015, front + t / 2, frame);

    // Flat dark-charcoal roof fascia matching the adjacent carport slab (starts cleanly at x = 16.2).
    k.box(x1 - x0 + 0.2, 0.36, back - front + 0.12, cx + 0.1, 5.5, inZ, roofCol);
    k.box(x1 - x0 + 0.3, 0.1, back - front + 0.22, cx + 0.1, 5.69, inZ, roofTrim);
    k.box(x1 - x0 + 0.3, 0.09, back - front + 0.22, cx + 0.1, 5.31, inZ, roofTrim);

    // --- INTERIOR (matches Cozy Mansion's indoor garage: dark walnut + wood slats + glowing cubes) ---
    // Dark espresso ceiling panel + soft warm LED cove border strip.
    k.box(inW - 0.04, 0.06, inD - 0.04, cx, top - 0.04, inZ, ceilCol);
    const coveY = top - 0.11;
    k.box(inW - 0.3, 0.04, 0.05, cx, coveY, inZ1 - 0.12, ledCol, { glow: 0.7 });
    k.box(inW - 0.3, 0.04, 0.05, cx, coveY, inZ0 + 0.12, ledCol, { glow: 0.7 });
    k.box(0.05, 0.04, inD - 0.3, inX0 + 0.12, coveY, inZ, ledCol, { glow: 0.7 });
    k.box(0.05, 0.04, inD - 0.3, inX1 - 0.12, coveY, inZ, ledCol, { glow: 0.7 });
    // Two rows of glowing cream cube ceiling lights (echoing the indoor garage's cube lights).
    for (const lx of [cx - 2.2, cx + 2.2]) {
      for (const lz of [inZ - 1.9, inZ + 1.9]) {
        k.box(0.76, 0.05, 0.76, lx, top - 0.09, lz, roofTrim);
        k.box(0.62, 0.14, 0.62, lx, top - 0.17, lz, cubeCol, { glow: 0.9 });
      }
    }

    // Thin dark-walnut backing panels inset slightly from the stone walls (prevents z-fighting).
    k.box(0.02, top - 0.14, inD - 0.04, inX0 + 0.015, (top + 0.1) / 2, inZ, wallIn);
    k.box(0.02, top - 0.14, inD - 0.04, inX1 - 0.015, (top + 0.1) / 2, inZ, wallIn);
    k.box(inW - 0.04, top - 0.14, 0.02, cx, (top + 0.1) / 2, inZ1 - 0.015, wallIn);
    const inPierW = pier - t;
    for (const side of [-1, 1]) {
      k.box(inPierW - 0.02, top - 0.14, 0.02, cx + side * (doorW / 2 + inPierW / 2), (top + 0.1) / 2, inZ0 + 0.015, wallIn);
    }
    k.box(doorW - 0.02, top - doorH - 0.08, 0.02, cx, (top + doorH) / 2 - 0.02, inZ0 + 0.015, wallIn);

    // Clean dark baseboard along interior walls.
    k.box(0.04, 0.1, inD - 0.06, inX0 + 0.04, 0.15, inZ, ceilCol);
    k.box(0.04, 0.1, inD - 0.06, inX1 - 0.04, 0.15, inZ, ceilCol);
    k.box(inW - 0.06, 0.1, 0.04, cx, 0.15, inZ1 - 0.04, ceilCol);

    // Vertical warm-wood slats along all interior walls (no colliders).
    const slatH = top - 0.36;
    const slatY = 0.1 + slatH / 2;
    const slatStep = 0.34;
    for (let z = inZ0 + 0.24; z < inZ1 - 0.18; z += slatStep) {
      k.box(0.05, slatH, 0.1, inX0 + 0.055, slatY, z, wood);
      k.box(0.05, slatH, 0.1, inX1 - 0.055, slatY, z, wood);
    }
    for (let x = inX0 + 0.24; x < inX1 - 0.18; x += slatStep) {
      k.box(0.1, slatH, 0.05, x, slatY, inZ1 - 0.055, wood);
      if (x < cx - doorW / 2 - 0.12 || x > cx + doorW / 2 + 0.12) {
        k.box(0.1, slatH, 0.05, x, slatY, inZ0 + 0.055, wood);
      }
    }

    // Flush-mounted fluted dark-wood pilasters topped with glowing cream cube lights (no colliders,
    // kept tucked against the walls so cars and golf carts have full clearance).
    const postH = 2.35;
    const postY = 0.1 + postH / 2;
    const cubeY = 0.1 + postH + 0.32;
    for (const px of [cx - 2.9, cx, cx + 2.9]) {
      for (let i = -2; i <= 2; i += 1) {
        k.box(0.08, postH, 0.14, px + i * 0.1, postY, inZ1 - 0.15, woodDark);
      }
      k.box(0.62, 0.55, 0.32, px, cubeY, inZ1 - 0.2, cubeCol, { glow: 0.85 });
    }
    for (const pz of [inZ - 1.8, inZ + 1.8]) {
      for (let i = -2; i <= 2; i += 1) {
        k.box(0.14, postH, 0.08, inX0 + 0.15, postY, pz + i * 0.1, woodDark);
        k.box(0.14, postH, 0.08, inX1 - 0.15, postY, pz + i * 0.1, woodDark);
      }
      k.box(0.32, 0.55, 0.62, inX0 + 0.2, cubeY, pz, cubeCol, { glow: 0.85 });
      k.box(0.32, 0.55, 0.62, inX1 - 0.2, cubeY, pz, cubeCol, { glow: 0.85 });
    }

    // Warm stone floor (#d9d4cc) + twin dark-grey parking pads framed by glowing LED strips
    // (aligned with TERRACE_GARAGE stalls at x = 18.7 and 23.05, leaving center cx = 20.85 clear).
    k.box(inW, 0.04, inD, cx, 0.08, inZ, floorCol);
    for (const sx of [18.7, 23.05]) {
      const pw = 2.25;
      const pd = 4.7;
      k.box(pw, 0.016, pd, sx, 0.108, -3.5, padCol);
      k.box(pw - 0.12, 0.014, 0.04, sx, 0.118, -3.5 - pd / 2 + 0.08, ledCol, { glow: 1 });
      k.box(pw - 0.12, 0.014, 0.04, sx, 0.118, -3.5 + pd / 2 - 0.08, ledCol, { glow: 1 });
      k.box(0.04, 0.014, pd - 0.12, sx - pw / 2 + 0.08, 0.118, -3.5, ledCol, { glow: 1 });
      k.box(0.04, 0.014, pd - 0.12, sx + pw / 2 - 0.08, 0.118, -3.5, ledCol, { glow: 1 });
    }

    // Textured concrete driveway & dark curbs matching terraceFront's carport driveway.
    const driveLen = front + L.setback;
    const driveZ = (front - L.setback) / 2;
    st(doorW + 0.6, 0.04, driveLen, cx, 0.08, driveZ, mPave, 3.6);
    for (let z = -L.setback + 2.0; z < front - 0.8; z += 3.2) {
      k.box(doorW + 0.2, 0.012, 0.05, cx, 0.102, z, "#7d7770");
    }
    for (const side of [-1, 1]) k.box(0.22, 0.12, driveLen, cx + side * 3.6, 0.12, driveZ, frame);

    // Sleek modern dark-charcoal slatted roll-up door with a top row of warm frosted windows.
    // Hung from the top of the doorway so it rolls up smoothly into the drum behind the header.
    const scene = a.parent.getScene();
    const door = new TransformNode("city-garage-door", scene);
    door.parent = a.parent;
    door.position.set(cx, doorH, front + t + 0.06);
    const dk = createKit(scene, door, a.mats);
    const slats = 7;
    const slatPitch = doorH / slats;
    // Thin matte-black backing behind the slats so interior lights don't bleed through the seams.
    dk.box(doorW - 0.08, doorH, 0.02, 0, -doorH / 2, 0.03, "#141210");
    for (let i = 0; i < slats; i += 1) {
      const py = -(i + 0.5) * slatPitch;
      dk.box(doorW - 0.08, slatPitch - 0.018, 0.07, 0, py, 0, i % 2 ? "#2c2926" : "#24211f");
      // Top panel: four sleek frosted warm-glowing glass inserts (opaque so there's no alpha-sort artifact).
      if (i === 0) {
        for (let w = 0; w < 4; w += 1) {
          const wx = -2.25 + w * 1.5;
          dk.box(1.12, slatPitch - 0.16, 0.04, wx, py, -0.045, frame);
          dk.box(1.02, slatPitch - 0.22, 0.04, wx, py, -0.07, "#ebd1a2", { glow: 0.48 });
        }
      }
    }
    // Subtle warm-wood horizontal accent bar on the lower panel (hints at the wood-slat interior).
    dk.box(0.95, 0.07, 0.05, 0, -doorH + 0.35, -0.06, wood);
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
