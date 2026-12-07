import { Color3, Mesh, MeshBuilder, PBRMaterial, StandardMaterial, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { shared } from "./foods.js";
import { hexToColor3, mulberry32, paint, roundedBox, smoothstep } from "./geometry.js";

/** Warm golden wax, a touch richer than the butter so the coat shows. */
export const WAX_COLORS = ["#ffbf1f", "#ffb514", "#ffc72e"];
const COAT = 0.07;
/** How see-through the clear coat is, a cracked plate, and the pale broken edges. */
const COAT_ALPHA = 0.46;
const CRACKED_ALPHA = 0.55;
const EDGE_ALPHA = 0.92;
const EDGE = new Color3(1, 0.98, 0.93);
/** Spacing between plate centers, so one plate is about a quarter of the butter's width. */
const PLATE_SPACING = 0.42;
/** The coat breaks on the crown and shoulders; further down the sides it stays whole. */
const BAND = 0.55;
/** How deep a lifted plate's broken edge shows. */
const RIM_DEPTH = 0.045;
/** A step cracks plates this close to the foot, and knocks loose cracked ones closer still. */
const CRACK_REACH = 0.4;
const POP_REACH = 0.4;
const POP_CHANCE = 0.55;
/** However much you stomp, at least this share of the plates clings on. */
const CLING = 0.38;
const LIFT_SECONDS = 0.2;
const CHIP_COUNT = 24;
const CHIP_SECONDS = 0.9;
const SHARD_COUNT = 18;
const SHARD_SECONDS = 1.1;

const INTACT = 0;
const CRACKED = 1;
const POPPED = 2;
/** Vertex kinds: plate face, plate face on a broken edge, rim along that edge, and the rim's sunk lower lip. */
const FACE = 0;
const FACE_EDGE = 1;
const RIM = 2;
const RIM_LIP = 3;

/**
 * A thick, glossy, see-through golden wax shell over a butter squishy, like candy glass. Its crown and
 * shoulders are cut into flat plates that crack where you step: they lift and peel at the edges, their
 * broken edges catch the light, and with more steps some snap off and fly, leaving bare butter. It is a
 * child of the pad mesh, so it moves with the pad, but it is not part of the collider. `shell` is the
 * butter's size. The coat stays broken for the rest of the run; a fresh load builds it whole again.
 */
export function addWax(scene, pad, shell, { color, seed }) {
  const { width, height, depth, bottom } = shell;
  const tall = height + COAT;
  const radius = 0.34;
  const random = mulberry32(seed);
  const half = [width / 2 + COAT, tall / 2, depth / 2 + COAT];
  const box = roundedBox(scene, `${pad.id}-waxShape`, {
    width: half[0] * 2,
    height: tall,
    depth: half[2] * 2,
    radius,
    segments: 24,
  });
  const source = box.getVerticesData(VertexBuffer.PositionKind);
  const triangles = box.getIndices();
  box.dispose();
  const coat = shatter(source, triangles, { half, radius, cutY: tall - BAND, random });
  const { base, baseNormals, kind, plates } = coat;
  const positions = Float32Array.from(base);
  const normals = Float32Array.from(baseNormals);
  const count = base.length / 3;
  const colors = new Float32Array(count * 4);

  const tint = hexToColor3(color);
  const deep = Color3.Lerp(tint, new Color3(0.75, 0.42, 0), 0.25);
  const paintVertex = (v, whiten, alpha) => {
    const up = smoothstep(0, tall, base[v * 3 + 1]);
    const r = deep.r + (tint.r - deep.r) * up;
    const g = deep.g + (tint.g - deep.g) * up;
    const b = deep.b + (tint.b - deep.b) * up;
    colors[v * 4] = (r + (EDGE.r - r) * whiten) ** 2.2;
    colors[v * 4 + 1] = (g + (EDGE.g - g) * whiten) ** 2.2;
    colors[v * 4 + 2] = (b + (EDGE.b - b) * whiten) ** 2.2;
    colors[v * 4 + 3] = alpha;
  };
  for (let v = 0; v < count; v += 1) {
    if (kind[v] >= RIM) paintVertex(v, 0.85, EDGE_ALPHA);
    else paintVertex(v, 0, COAT_ALPHA);
  }

  const mesh = new Mesh(`${pad.id}-wax`, scene);
  const data = new VertexData();
  data.positions = positions;
  data.normals = normals;
  data.colors = colors;
  data.indices = coat.indices;
  data.applyToMesh(mesh, true);
  mesh.parent = pad.mesh;
  mesh.position.y = bottom - 0.01;
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  mesh.hasVertexAlpha = true;
  mesh.material = waxMaterial(scene);
  // The butter's label is see-through too. Draw it first, then the coat over it, from every angle.
  pad.mesh.alphaIndex = 1;
  mesh.alphaIndex = 2;

  /** Lays one plate's vertices out for its state: flush, lifted and tilted up away from its hinge, or gone. */
  const writePlate = (plate) => {
    if (plate.state === POPPED) {
      for (let v = plate.start; v < plate.end; v += 1) {
        positions[v * 3] = plate.cx;
        positions[v * 3 + 1] = plate.cy;
        positions[v * 3 + 2] = plate.cz;
      }
      return;
    }
    const { lift, nx, ny, nz, tx, ty, tz } = plate;
    const sink = Math.min(1, lift) * RIM_DEPTH;
    for (let v = plate.start; v < plate.end; v += 1) {
      const i = v * 3;
      const bx = base[i];
      const by = base[i + 1];
      const bz = base[i + 2];
      const d = Math.max(0, (bx - plate.cx) * tx + (by - plate.cy) * ty + (bz - plate.cz) * tz - plate.hinge);
      const h = lift * (plate.rise + plate.tilt * d + plate.curl * d * d);
      const lip = kind[v] === RIM_LIP ? sink : 0;
      positions[i] = bx + nx * (h - lip);
      positions[i + 1] = by + ny * (h - lip);
      positions[i + 2] = bz + nz * (h - lip);
      if (kind[v] >= RIM) continue;
      const slope = lift * (plate.tilt + 2 * plate.curl * d);
      const ox = baseNormals[i] - tx * slope;
      const oy = baseNormals[i + 1] - ty * slope;
      const oz = baseNormals[i + 2] - tz * slope;
      const length = Math.hypot(ox, oy, oz) || 1;
      normals[i] = ox / length;
      normals[i + 1] = oy / length;
      normals[i + 2] = oz / length;
    }
  };

  const animating = [];
  let moved = false;
  let recolored = false;
  const observer = scene.onBeforeRenderObservable.add(() => {
    if (animating.length) {
      const dt = Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
      for (let k = animating.length - 1; k >= 0; k -= 1) {
        const plate = animating[k];
        plate.age += dt;
        const u = Math.min(1, plate.age / LIFT_SECONDS);
        plate.lift = easeOutBack(u);
        writePlate(plate);
        if (u >= 1) {
          animating[k] = animating[animating.length - 1];
          animating.pop();
        }
      }
      moved = true;
    }
    if (moved) {
      mesh.updateVerticesData(VertexBuffer.PositionKind, positions);
      mesh.updateVerticesData(VertexBuffer.NormalKind, normals);
      moved = false;
    }
    if (recolored) {
      mesh.updateVerticesData(VertexBuffer.ColorKind, colors);
      recolored = false;
    }
  });
  mesh.onDisposeObservable.addOnce(() => scene.onBeforeRenderObservable.remove(observer));

  let crunches = 0;
  let cracked = 0;
  let popped = 0;
  const crack = (plate, ax, az) => {
    // Tilt up away from the foot, give or take, so the far edge peels.
    const turn = (random() - 0.5) * 1.6;
    let vx = ax * Math.cos(turn) - az * Math.sin(turn);
    let vz = ax * Math.sin(turn) + az * Math.cos(turn);
    if (Math.hypot(vx, vz) < 1e-3) {
      vx = Math.cos(turn * 4);
      vz = Math.sin(turn * 4);
    }
    const along = vx * plate.nx + vz * plate.nz;
    let tx = vx - plate.nx * along;
    let ty = -plate.ny * along;
    let tz = vz - plate.nz * along;
    const length = Math.hypot(tx, ty, tz) || 1;
    tx /= length;
    ty /= length;
    tz /= length;
    let hinge = Infinity;
    for (let v = plate.start; v < plate.faceEnd; v += 1) {
      const i = v * 3;
      hinge = Math.min(hinge, (base[i] - plate.cx) * tx + (base[i + 1] - plate.cy) * ty + (base[i + 2] - plate.cz) * tz);
    }
    Object.assign(plate, {
      state: CRACKED,
      tx,
      ty,
      tz,
      hinge,
      rise: 0.006 + random() * 0.01,
      tilt: 0.05 + random() * 0.09,
      curl: random() * 0.25,
      lift: 0,
      age: 0,
      crackedAt: crunches,
    });
    animating.push(plate);
    for (let v = plate.start; v < plate.faceEnd; v += 1) {
      if (kind[v] === FACE_EDGE) paintVertex(v, 0.85, EDGE_ALPHA);
      else paintVertex(v, 0.18, CRACKED_ALPHA);
    }
    cracked += 1;
    recolored = true;
  };
  const shards = shardPool(scene);
  const spot = new Vector3();
  const facing = new Vector3();
  const pop = (plate, foot) => {
    const k = animating.indexOf(plate);
    if (k >= 0) {
      animating[k] = animating[animating.length - 1];
      animating.pop();
    }
    plate.state = POPPED;
    writePlate(plate);
    moved = true;
    popped += 1;
    const world = mesh.getWorldMatrix();
    Vector3.TransformCoordinatesFromFloatsToRef(plate.cx, plate.cy, plate.cz, world, spot);
    Vector3.TransformNormalFromFloatsToRef(plate.nx, plate.ny, plate.nz, world, facing);
    shards.fling(spot, facing.normalize(), foot, plate.size);
  };

  const chips = chipPool(scene);
  return {
    mesh,
    get crunches() {
      return crunches;
    },
    /** How many plates are cracked (popped ones included) and how many have snapped off, out of `plates`. */
    get cracked() {
      return cracked;
    },
    get popped() {
      return popped;
    },
    plates: plates.length,
    /** Matches the butter's squish morph: down toward the base and out along its width. */
    squash(amount) {
      mesh.scaling.set(1 + 0.22 * amount, 1 - amount, 1 + 0.05 * amount);
    },
    /** A crunch under `foot` (world space). Cracks the plates there and knocks loose some already cracked. */
    crunch(foot) {
      crunches += 1;
      const yaw = pad.meshYaw ?? 0;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const dx = foot.x - pad.mesh.position.x;
      const dz = foot.z - pad.mesh.position.z;
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const keep = Math.ceil(plates.length * CLING);
      for (const plate of plates) {
        if (plate.state === POPPED) continue;
        const ax = plate.cx - lx;
        const az = plate.cz - lz;
        const d = Math.hypot(ax, az);
        if (plate.state === INTACT) {
          if (d < CRACK_REACH + plate.size * 0.5) crack(plate, ax, az);
        } else if (
          d < POP_REACH + plate.size * 0.3 &&
          plate.crackedAt < crunches &&
          plates.length - popped > keep &&
          random() < POP_CHANCE
        ) {
          pop(plate, foot);
        }
      }
      chips.burst(foot, pad.mesh.position.y + shell.top + COAT, 4);
    },
  };
}

function easeOutBack(u) {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * (u - 1) ** 3 + c1 * (u - 1) ** 2;
}

function waxMaterial(scene) {
  return shared(scene, "waxCoat", () => {
    const material = new PBRMaterial("waxCoat", scene);
    material.albedoColor = Color3.White();
    material.metallic = 0;
    material.roughness = 0.07;
    material.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    // Keep the shine bright where the coat is see-through.
    material.useSpecularOverAlpha = true;
    material.useRadianceOverAlpha = true;
    material.clearCoat.isEnabled = true;
    material.clearCoat.intensity = 1;
    material.clearCoat.roughness = 0.03;
    return material;
  });
}

/** Keeps the part of `poly` where p·n <= limit. */
function clip(poly, nx, ny, nz, limit) {
  const out = [];
  for (let k = 0; k < poly.length; k += 1) {
    const a = poly[k];
    const b = poly[(k + 1) % poly.length];
    const da = a[0] * nx + a[1] * ny + a[2] * nz - limit;
    const db = b[0] * nx + b[1] * ny + b[2] * nz - limit;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return out;
}

/**
 * Cuts the rounded coat into a whole lower band and Voronoi plates over the crown and shoulders. Each plate
 * gets its own vertices, so it can move alone, plus a rim strip along its broken edge that stays folded flat
 * until the plate cracks. Built once per waxed butter.
 */
function shatter(source, triangles, { half, radius, cutY, random }) {
  const point = (v) => [source[v * 3], source[v * 3 + 1] + half[1], source[v * 3 + 2]];
  const inner = half.map((value) => value - radius);
  const normalAt = (p) => {
    const x = p[0] - Math.max(-inner[0], Math.min(inner[0], p[0]));
    const y = p[1] - half[1] - Math.max(-inner[1], Math.min(inner[1], p[1] - half[1]));
    const z = p[2] - Math.max(-inner[2], Math.min(inner[2], p[2]));
    const length = Math.hypot(x, y, z) || 1;
    return [x / length, y / length, z / length];
  };

  const order = Array.from({ length: triangles.length / 3 }, (_, t) => t);
  for (let k = order.length - 1; k > 0; k -= 1) {
    const j = Math.floor(random() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }
  const seeds = [];
  for (const t of order) {
    const a = point(triangles[t * 3]);
    const b = point(triangles[t * 3 + 1]);
    const c = point(triangles[t * 3 + 2]);
    const s = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (s[1] < cutY + PLATE_SPACING * 0.3) continue;
    if (seeds.every((q) => Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]) >= PLATE_SPACING)) seeds.push(s);
  }
  const weight = seeds.map((q) => (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) / 2);

  const band = [];
  const cells = seeds.map(() => []);
  const near = [];
  for (let t = 0; t < triangles.length; t += 3) {
    const triangle = [point(triangles[t]), point(triangles[t + 1]), point(triangles[t + 2])];
    const below = clip(triangle, 0, 1, 0, cutY);
    if (below.length >= 3) band.push(below);
    const above = clip(triangle, 0, -1, 0, -cutY);
    if (above.length < 3) continue;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of above) {
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    cx /= above.length;
    cy /= above.length;
    cz /= above.length;
    let reach = 0;
    for (const p of above) reach = Math.max(reach, Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz));
    let closest = Infinity;
    const gaps = seeds.map((q) => Math.hypot(q[0] - cx, q[1] - cy, q[2] - cz));
    for (const gap of gaps) closest = Math.min(closest, gap);
    near.length = 0;
    gaps.forEach((gap, k) => {
      if (gap <= closest + reach * 2 + 1e-6) near.push(k);
    });
    for (const i of near) {
      let poly = above;
      for (const j of near) {
        if (j === i || poly.length < 3) continue;
        const q = seeds[j];
        const s = seeds[i];
        poly = clip(poly, q[0] - s[0], q[1] - s[1], q[2] - s[2], weight[j] - weight[i]);
      }
      if (poly.length >= 3) cells[i].push(poly);
    }
  }

  const positions = [];
  const normals = [];
  const kind = [];
  const indices = [];
  const addVertex = (p, n, type) => {
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    kind.push(type);
    return kind.length - 1;
  };
  /** Welds a group's polygons into one piece and fans them into triangles. */
  const addPiece = (polys) => {
    const seen = new Map();
    const own = [];
    const vertex = (p) => {
      const key = `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
      let v = seen.get(key);
      if (v === undefined) {
        v = addVertex(p, normalAt(p), FACE);
        seen.set(key, v);
      }
      return v;
    };
    for (const poly of polys) {
      const ring = poly.map(vertex);
      for (let k = 1; k + 1 < ring.length; k += 1) {
        const a = ring[0];
        const b = ring[k];
        const c = ring[k + 1];
        if (a === b || b === c || a === c) continue;
        indices.push(a, b, c);
        own.push(a, b, c);
      }
    }
    return own;
  };
  const at = (v) => [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Babylon's face normal for a, b, c. Flips the winding if it points away from `out`. */
  const addTriangle = (a, b, c, out) => {
    const normal = cross(sub(at(a), at(b)), sub(at(c), at(b)));
    if (dot(normal, out) >= 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  };

  addPiece(band);
  const plates = [];
  for (const polys of cells) {
    if (!polys.length) continue;
    const start = kind.length;
    const own = addPiece(polys);
    const faceEnd = kind.length;
    if (faceEnd - start < 3) continue;
    const center = [0, 0, 0];
    const up = [0, 0, 0];
    for (let v = start; v < faceEnd; v += 1) {
      for (let k = 0; k < 3; k += 1) {
        center[k] += positions[v * 3 + k] / (faceEnd - start);
        up[k] += normals[v * 3 + k];
      }
    }
    const length = Math.hypot(...up) || 1;
    const n = up.map((value) => value / length);
    let size = 0;
    for (let v = start; v < faceEnd; v += 1) size = Math.max(size, Math.hypot(...sub(at(v), center)));

    const edges = new Map();
    for (let k = 0; k < own.length; k += 3) {
      for (let e = 0; e < 3; e += 1) {
        const a = own[k + e];
        const b = own[k + ((e + 1) % 3)];
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        const edge = edges.get(key);
        if (edge) edge.count += 1;
        else edges.set(key, { a, b, count: 1 });
      }
    }
    for (const { a, b, count } of edges.values()) {
      if (count !== 1) continue;
      kind[a] = FACE_EDGE;
      kind[b] = FACE_EDGE;
      const pa = at(a);
      const pb = at(b);
      const middle = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2];
      let out = cross(sub(pb, pa), n);
      if (dot(out, sub(middle, center)) < 0) out = out.map((value) => -value);
      const outLength = Math.hypot(...out) || 1;
      const rimNormal = out.map((value, k) => value / outLength + n[k] * 0.45);
      const rimLength = Math.hypot(...rimNormal);
      const facing = rimNormal.map((value) => value / rimLength);
      const topA = addVertex(pa, facing, RIM);
      const topB = addVertex(pb, facing, RIM);
      const lipA = addVertex(pa, facing, RIM_LIP);
      const lipB = addVertex(pb, facing, RIM_LIP);
      // Laid out from the sunk lip so the winding check sees a real face, then left folded flat.
      const sunk = (v) => {
        for (let k = 0; k < 3; k += 1) positions[v * 3 + k] -= n[k] * RIM_DEPTH;
      };
      sunk(lipA);
      sunk(lipB);
      addTriangle(topA, topB, lipB, out);
      addTriangle(topA, lipB, lipA, out);
      for (let k = 0; k < 3; k += 1) {
        positions[lipA * 3 + k] = pa[k];
        positions[lipB * 3 + k] = pb[k];
      }
    }
    plates.push({
      start,
      faceEnd,
      end: kind.length,
      cx: center[0],
      cy: center[1],
      cz: center[2],
      nx: n[0],
      ny: n[1],
      nz: n[2],
      size,
      state: INTACT,
      lift: 0,
    });
  }
  return {
    base: new Float32Array(positions),
    baseNormals: new Float32Array(normals),
    kind: Uint8Array.from(kind),
    indices: kind.length > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
    plates,
  };
}

/** A flat, glassy polygon of wax about one unit across, with pale broken sides. */
function shardMesh(scene, name, random) {
  const sides = 5 + Math.floor(random() * 3);
  const ring = Array.from({ length: sides }, (_, k) => {
    const angle = ((k + 0.2 + random() * 0.6) / sides) * Math.PI * 2;
    const reach = 0.6 + random() * 0.4;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  });
  const thick = 0.07;
  const positions = [];
  const colors = [];
  const indices = [];
  const gold = hexToColor3(WAX_COLORS[0]);
  const glass = Color3.Lerp(gold, Color3.White(), 0.3);
  const add = (x, y, z, color, alpha) => {
    positions.push(x, y, z);
    colors.push(color.r ** 2.2, color.g ** 2.2, color.b ** 2.2, alpha);
    return positions.length / 3 - 1;
  };
  for (const y of [thick, -thick]) {
    const middle = add(0, y, 0, glass, 0.62);
    const rim = ring.map(([x, z]) => add(x, y, z, glass, 0.62));
    for (let k = 0; k < sides; k += 1) indices.push(middle, rim[k], rim[(k + 1) % sides]);
  }
  for (let k = 0; k < sides; k += 1) {
    const [ax, az] = ring[k];
    const [bx, bz] = ring[(k + 1) % sides];
    const a = add(ax, thick, az, EDGE, EDGE_ALPHA);
    const b = add(bx, thick, bz, EDGE, EDGE_ALPHA);
    const c = add(bx, -thick, bz, EDGE, EDGE_ALPHA);
    const d = add(ax, -thick, az, EDGE, EDGE_ALPHA);
    indices.push(a, b, c, a, c, d);
  }
  const mesh = new Mesh(name, scene);
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  data.applyToMesh(mesh);
  // Each face is wound on its own, so turn the strays out one triangle at a time.
  const flipped = indices.slice();
  for (let t = 0; t < flipped.length; t += 3) {
    const p = (v) => [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]];
    const [a, b, c] = [p(flipped[t]), p(flipped[t + 1]), p(flipped[t + 2])];
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const w = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const out = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2] < 0) {
      [flipped[t + 1], flipped[t + 2]] = [flipped[t + 2], flipped[t + 1]];
    }
  }
  mesh.setIndices(flipped);
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, flipped, normals);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals);
  return mesh;
}

/** One shared set of flying wax plates per scene, reused whenever a plate snaps off. */
function shardPool(scene) {
  return shared(scene, "waxShards", () => {
    const material = waxMaterial(scene);
    const random = mulberry32(731);
    const shards = Array.from({ length: SHARD_COUNT }, (_, index) => {
      const mesh = shardMesh(scene, `waxShard${index}`, random);
      mesh.material = material;
      mesh.hasVertexAlpha = true;
      mesh.isPickable = false;
      mesh.alphaIndex = 3;
      mesh.setEnabled(false);
      return { mesh, life: 0, size: 1, velocity: new Vector3(), spin: new Vector3() };
    });
    let next = 0;
    scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
      for (const shard of shards) {
        if (shard.life <= 0) continue;
        shard.life -= dt;
        if (shard.life <= 0) {
          shard.mesh.setEnabled(false);
          continue;
        }
        shard.velocity.y -= 14 * dt;
        const { velocity, spin } = shard;
        shard.mesh.position.addInPlaceFromFloats(velocity.x * dt, velocity.y * dt, velocity.z * dt);
        shard.mesh.rotation.addInPlaceFromFloats(spin.x * dt, spin.y * dt, spin.z * dt);
        shard.mesh.scaling.setAll(shard.size * Math.min(1, (shard.life / SHARD_SECONDS) * 3));
      }
    });
    return {
      /** Sends a plate of about `size` flying off from `spot`, out along `normal` and away from `foot`. */
      fling(spot, normal, foot, size) {
        const shard = shards[next];
        next = (next + 1) % shards.length;
        let ax = spot.x - foot.x;
        let az = spot.z - foot.z;
        const away = Math.hypot(ax, az) || 1;
        ax /= away;
        az /= away;
        const push = 0.6 + Math.random() * 0.8;
        shard.mesh.position.copyFrom(spot);
        shard.mesh.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.5);
        shard.velocity.set(
          normal.x * 1.2 + ax * push,
          normal.y * 1.2 + 1.8 + Math.random() * 1.4,
          normal.z * 1.2 + az * push,
        );
        shard.spin.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10);
        shard.size = size;
        shard.life = SHARD_SECONDS * (0.75 + Math.random() * 0.25);
        shard.mesh.scaling.setAll(size);
        shard.mesh.setEnabled(true);
      },
    };
  });
}

/** One shared set of little wax crumbs per scene, reused for every crunch. */
function chipPool(scene) {
  return shared(scene, "waxChips", () => {
    const material = new StandardMaterial("waxChip", scene);
    material.diffuseColor = Color3.White();
    material.specularColor = new Color3(0.5, 0.5, 0.5);
    material.specularPower = 48;
    const crumb = Color3.Lerp(hexToColor3(WAX_COLORS[0]), Color3.White(), 0.25);
    const chips = Array.from({ length: CHIP_COUNT }, (_, index) => {
      const mesh = MeshBuilder.CreateBox(`waxChip${index}`, { width: 0.08, height: 0.02, depth: 0.06 }, scene);
      mesh.material = material;
      mesh.isPickable = false;
      mesh.setEnabled(false);
      paint(mesh, crumb);
      return { mesh, life: 0, velocity: new Vector3(), spin: new Vector3() };
    });
    let next = 0;
    scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(0.05, scene.getEngine().getDeltaTime() / 1000);
      for (const chip of chips) {
        if (chip.life <= 0) continue;
        chip.life -= dt;
        if (chip.life <= 0) {
          chip.mesh.setEnabled(false);
          continue;
        }
        chip.velocity.y -= 16 * dt;
        const { velocity, spin } = chip;
        chip.mesh.position.addInPlaceFromFloats(velocity.x * dt, velocity.y * dt, velocity.z * dt);
        chip.mesh.rotation.addInPlaceFromFloats(spin.x * dt, spin.y * dt, spin.z * dt);
        chip.mesh.scaling.setAll(Math.min(1, (chip.life / CHIP_SECONDS) * 2.5));
      }
    });
    return {
      burst(foot, topY, count) {
        for (let k = 0; k < count; k += 1) {
          const chip = chips[next];
          next = (next + 1) % chips.length;
          const angle = Math.random() * Math.PI * 2;
          const out = 0.8 + Math.random() * 1.6;
          chip.mesh.position.set(foot.x + Math.cos(angle) * 0.18, topY, foot.z + Math.sin(angle) * 0.18);
          chip.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          chip.velocity.set(Math.cos(angle) * out, 2.2 + Math.random() * 2.2, Math.sin(angle) * out);
          chip.spin.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18);
          chip.life = CHIP_SECONDS * (0.7 + Math.random() * 0.3);
          chip.mesh.scaling.setAll(1);
          chip.mesh.setEnabled(true);
        }
      },
    };
  });
}
