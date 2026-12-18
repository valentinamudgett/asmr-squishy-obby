import { Color3, Curve3, Mesh, MeshBuilder, Quaternion, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { hexToColor3, mulberry32, smoothstep, weld } from "./geometry.js";

// The avatar head in head space: straight sides of HEAD_R up to SIDE_TOP, then a rounded crown DOME tall.
const HEAD_R = 0.19;
const SIDE_TOP = 0.105;
const DOME = 0.075;
// Hair stands this much taller than the head on top.
const PUFF = 0.028;
const TAU = Math.PI * 2;
// Highlighted strands (ombre ends, money pieces) blend toward this pale gold over the player's color.
const HIGHLIGHT = new Color3(0.99, 0.9, 0.72);

/**
 * A point over the head `az` radians round from the face (+x is the avatar's right) and `v` down
 * from the crown: 0 on top, 1 where the crown meets the straight sides, then 0.2 lower per unit.
 * `lift` is how far out from the head.
 */
function scalp(az, v, lift = 0.014) {
  const reach = HEAD_R + lift;
  let r = reach;
  let y;
  if (v < 1) {
    const a = (Math.max(0, v) * Math.PI) / 2;
    r = reach * Math.sin(a);
    y = SIDE_TOP + (DOME + lift + PUFF) * Math.cos(a);
  } else {
    y = SIDE_TOP - (v - 1) * 0.2;
  }
  // A little fuller over the back of the head.
  const back = 1 + 0.05 * Math.max(0, -Math.cos(az));
  return new Vector3(Math.sin(az) * r, y, Math.cos(az) * r * back);
}

/** Height of the straight sides at `v` (v ≥ 1). */
function vHeight(v) {
  return SIDE_TOP - (v - 1) * 0.2;
}

/** A point beside the face or round the sides at height `y`, between the jaw and the crown. */
function around(az, y, lift = 0.03) {
  const r = HEAD_R + lift;
  return new Vector3(Math.sin(az) * r, y, Math.cos(az) * r);
}

function dirOf(az, v) {
  const a = (Math.min(1, Math.max(0, v)) * Math.PI) / 2;
  return new Vector3(Math.sin(a) * Math.sin(az), Math.cos(a), Math.sin(a) * Math.cos(az));
}

/**
 * `n` + 1 points combed over the head from [az, v] `from` to `to`, rising from `lift` to `liftTo`.
 * Over the crown they follow a great circle, so locks never kink at the top of the head.
 */
function comb(from, to, n = 4, lift = 0.03, liftTo = lift) {
  const a = dirOf(from[0], from[1]);
  const b = dirOf(to[0], to[1]);
  const lowA = Math.max(0, from[1] - 1);
  const lowB = Math.max(0, to[1] - 1);
  const points = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const d = Vector3.Lerp(a, b, t);
    if (d.lengthSquared() < 1e-9) d.set(0, 1, 0);
    d.normalize();
    const v = (Math.acos(Math.min(1, d.y)) * 2) / Math.PI + lowA + (lowB - lowA) * t;
    points.push(scalp(Math.atan2(d.x, d.z), v, lift + (liftTo - lift) * t));
  }
  return points;
}

/** Pushes `p` out of the head (and off the middle of the back) by `margin`, for tails that fall past them. */
function clearHead(p, margin) {
  const flat = Math.hypot(p.x, p.z);
  if (p.y > SIDE_TOP) {
    const rx = HEAD_R + margin;
    const ry = DOME + margin + PUFF;
    const k = (flat / rx) ** 2 + ((p.y - SIDE_TOP) / ry) ** 2;
    if (k < 1) {
      const s = 1 / Math.sqrt(Math.max(k, 1e-6));
      p.x *= s;
      p.z *= s;
      p.y = SIDE_TOP + (p.y - SIDE_TOP) * s;
    }
  } else if (p.y > -0.3) {
    const r = HEAD_R + margin;
    if (flat < 1e-6) p.z = -r;
    else if (flat < r) {
      p.x *= r / flat;
      p.z *= r / flat;
    }
  } else if (p.z < 0 && Math.abs(p.x) < 0.22) {
    p.z = Math.min(p.z, -(0.2 + margin * 0.6));
  }
  return p;
}

/**
 * A grid over `point(i, j)`, its faces turned away from `ref(i, j)`. Vertex colors come from
 * `color(i, j)`: shade and highlight for hair, a real color for accessories.
 */
function surface(scene, name, cols, rows, point, { ref = () => [0, 0.02, 0], color = () => [0.75, 0, 0] } = {}) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const refs = [];
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= cols; i += 1) {
      const p = point(i, j);
      positions.push(p.x, p.y, p.z);
      uvs.push(i / cols, j / rows);
      colors.push(...color(i, j), 1);
      refs.push(...ref(i, j));
    }
  }
  const indices = [];
  const row = cols + 1;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const a = j * row + i;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  let score = 0;
  for (let i = 0; i < positions.length; i += 1) score += normals[i] * (positions[i] - refs[i]);
  if (score < 0) {
    for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
    VertexData.ComputeNormals(positions, indices, normals);
  }
  weld(positions, normals);
  const mesh = new Mesh(name, scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.uvs = uvs;
  data.colors = colors;
  data.applyToMesh(mesh);
  return mesh;
}

/**
 * A flat lock of hair along a smooth curve through `points`. It is thin outward from the head (or
 * from `from`) and wide along it, narrows toward the tip, and darkens a little toward the root.
 * `groove` darkens its edges, so neighboring locks read as separate strands. Vertex colors hold
 * the shade in red and how highlighted it is in green.
 */
function hairLock(scene, points, { width, thick, taper = 0.85, root = 0.7, shade = 1, light = 0, steps = 28, around = 8, closed = false, from = null, twist = 0, groove = 0.2 }) {
  const spans = Math.max(1, points.length - (closed ? 0 : 1));
  const per = Math.max(2, Math.round(steps / spans));
  const path = Curve3.CreateCatmullRomSpline(points, per, closed).getPoints();
  // A closed spline repeats its first point at the end. Drop it and weld the tube shut.
  if (closed) path.pop();
  const count = path.length;
  const spin = closed ? 0 : twist;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const tangent = new Vector3();
  const outward = new Vector3();
  const wide = new Vector3();
  const deep = new Vector3();
  for (let i = 0; i < count; i += 1) {
    const p = path[i];
    const iPrev = closed ? (i - 1 + count) % count : Math.max(0, i - 1);
    const iNext = closed ? (i + 1) % count : Math.min(count - 1, i + 1);
    path[iNext].subtractToRef(path[iPrev], tangent);
    tangent.normalize();
    if (from) outward.set(p.x - from.x, p.y - from.y, p.z - from.z);
    else outward.set(p.x, Math.max(0, p.y - 0.02), p.z);
    if (outward.lengthSquared() < 1e-8) outward.set(0, 0, 1);
    outward.normalize();
    Vector3.CrossToRef(tangent, outward, wide);
    if (wide.lengthSquared() < 1e-8) wide.set(1, 0, 0);
    wide.normalize();
    Vector3.CrossToRef(wide, tangent, deep);
    deep.normalize();
    if (spin) {
      const ang = spin * (i / (count - 1));
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const { x: wx, y: wy, z: wz } = wide;
      wide.set(wx * cs + deep.x * sn, wy * cs + deep.y * sn, wz * cs + deep.z * sn);
      deep.set(deep.x * cs - wx * sn, deep.y * cs - wy * sn, deep.z * cs - wz * sn);
    }
    const s = i / (count - 1);
    const halfWidth = (width / 2) * Math.min(1, root + s * 3) * (1 - taper * s ** 1.6);
    const halfThick = (thick / 2) * (closed ? 1 : 1 - 0.55 * s);
    const tone = shade * (closed ? 1 : 0.9 + 0.1 * Math.min(1, s * 2.5));
    for (let j = 0; j < around; j += 1) {
      const a = (j / around) * TAU;
      const ca = Math.cos(a) * halfWidth;
      const sa = Math.sin(a) * halfThick;
      positions.push(p.x + wide.x * ca + deep.x * sa, p.y + wide.y * ca + deep.y * sa, p.z + wide.z * ca + deep.z * sa);
      colors.push(tone * (1 - groove * Math.abs(Math.cos(a)) ** 3), light, 0, 1);
      uvs.push(j / around, s);
    }
  }
  const seams = closed ? count : count - 1;
  for (let i = 0; i < seams; i += 1) {
    const next = closed ? (i + 1) % count : i + 1;
    for (let j = 0; j < around; j += 1) {
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      const a2 = next * around + j;
      const b2 = next * around + ((j + 1) % around);
      indices.push(a, a2, b, b, a2, b2);
    }
  }
  if (!closed) {
    for (const [ring, end] of [
      [0, path[0]],
      [count - 1, path[count - 1]],
    ]) {
      const center = positions.length / 3;
      positions.push(end.x, end.y, end.z);
      colors.push(shade, light, 0, 1);
      uvs.push(0.5, ring / (count - 1));
      for (let j = 0; j < around; j += 1) {
        const a = ring * around + j;
        const b = ring * around + ((j + 1) % around);
        if (ring === 0) indices.push(center, b, a);
        else indices.push(center, a, b);
      }
    }
  }
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const mesh = new Mesh("hairLock", scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.colors = colors;
  data.uvs = uvs;
  data.applyToMesh(mesh);
  faceOut(mesh, around);
  return mesh;
}

/** Ribbons sometimes build inside out. Flips a lock whose faces point at its own middle. */
function faceOut(mesh, around) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  const normals = mesh.getVerticesData(VertexBuffer.NormalKind);
  const ring = Math.floor(positions.length / 3 / around / 2) * around * 3;
  const center = [0, 1, 2].map((axis) => {
    let sum = 0;
    for (let j = 0; j < around; j += 1) sum += positions[ring + j * 3 + axis];
    return sum / around;
  });
  let facing = 0;
  for (let j = ring; j < ring + around * 3; j += 3) {
    for (let axis = 0; axis < 3; axis += 1) facing += (positions[j + axis] - center[axis]) * normals[j + axis];
  }
  if (facing < 0) mesh.flipFaces(true);
}

/** Paints a hair piece's shade (red) and highlight (green). */
function tag(mesh, tone, light = 0) {
  const count = mesh.getTotalVertices();
  const colors = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    colors[i * 4] = tone;
    colors[i * 4 + 1] = light;
    colors[i * 4 + 3] = 1;
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  return mesh;
}

/** Paints an accessory `color`, or `color(x, y, z)` per vertex. */
function tint(mesh, color) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  const colors = new Float32Array((positions.length / 3) * 4);
  for (let i = 0, c = 0; i < positions.length; i += 3, c += 4) {
    const rgb = typeof color === "function" ? color(positions[i], positions[i + 1], positions[i + 2]) : color;
    colors[c] = rgb.r;
    colors[c + 1] = rgb.g;
    colors[c + 2] = rgb.b;
    colors[c + 3] = 1;
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  return mesh;
}

/** Collects one style's hair pieces (tinted later by the player's color) and accessories (fixed colors). */
function makeKit(scene, seed) {
  const random = mulberry32(seed);
  const hair = [];
  const extras = [];
  return {
    scene,
    hair,
    extras,
    r: (a = 0, b = 1) => a + (b - a) * random(),
    lock(points, options) {
      const mesh = hairLock(scene, points, options);
      hair.push(mesh);
      return mesh;
    },
    piece(mesh, tone = 0.75, light = 0) {
      hair.push(tag(mesh, tone, light));
      return mesh;
    },
    extra(mesh, color = null) {
      mesh.bakeCurrentTransformIntoVertices();
      if (color) tint(mesh, color);
      extras.push(mesh);
      return mesh;
    },
  };
}

/** How far down the base layer reaches, by `az`: the forehead hairline, the temples, over the ears, the nape. */
function hairline({ front = 0.86, temple = 1.1, side = 1.55, back = 2.25 } = {}) {
  return (az) => {
    const t = Math.abs(Math.atan2(Math.sin(az), Math.cos(az)));
    return front + (temple - front) * smoothstep(0.4, 1.0, t) + (side - temple) * smoothstep(1.0, 1.5, t) + (back - side) * smoothstep(1.6, 2.8, t);
  };
}

/** The base layer hugging the scalp, so gaps between locks show hair, not skin. It covers the ears. */
function cap(k, { edge = hairline(), lift = 0.014, tone = 0.72, light = 0 } = {}) {
  const cols = 56;
  const rows = 16;
  const mesh = surface(
    k.scene,
    "hairCap",
    cols,
    rows,
    (i, j) => {
      const az = -Math.PI + (i / cols) * TAU;
      const v = edge(az) * (j / rows);
      const ear = (1 - smoothstep(0.2, 0.5, Math.abs(Math.abs(az) - 1.68))) * smoothstep(1.2, 1.4, v);
      return scalp(az, v, lift + 0.014 * ear);
    },
    { color: () => [tone, light, 0] },
  );
  return k.piece(mesh, tone, light);
}

/** Hair round the sides and back under long locks, open over the face. */
function under(k, { top = 0.06, bottom = -0.22, gap = 2.1, r = 0.214, tone = 0.6 } = {}) {
  const mesh = MeshBuilder.CreateCylinder(
    "hairUnder",
    { height: top - bottom, diameterTop: r * 2, diameterBottom: (r + 0.012) * 2, tessellation: 40, arc: 1 - gap / TAU, cap: 0 },
    k.scene,
  );
  mesh.position.y = (top + bottom) / 2;
  mesh.rotation.y = -(Math.PI / 2 - gap / 2);
  return k.piece(mesh, tone);
}

/** A wide sheet down the back under long hair. */
function backPanel(k, { top = -0.02, bottom = -0.6, width = 0.34, z = -0.205, tone = 0.6 } = {}) {
  return k.lock([new Vector3(0, top, z), new Vector3(0, (top + bottom) / 2, z - 0.006), new Vector3(0, bottom, z + 0.004)], {
    width,
    thick: 0.02,
    taper: 0.7,
    root: 0.45,
    shade: tone,
    groove: 0,
  });
}

/**
 * Points of a long lock at `az` falling from height `from` to `to`: down the side of the head, then
 * over the front of the shoulder (`front`) or down the back, spreading over the shoulders, waving
 * sideways `waves` times, and curling out at the tip.
 */
function drop(az, { from, to, lift = 0.03, front, flare = 0.025, wave = 0, waves = 3, phase = 0, curl = 0.015, inward = 0.3 }) {
  const s0 = Math.sin(az);
  const c0 = Math.cos(az);
  const forward = front ?? Math.abs(Math.atan2(s0, c0)) < 1.3;
  const side = Math.sign(s0) || 1;
  const r0 = HEAD_R + lift;
  const x0 = s0 * r0;
  const z0 = c0 * r0 * (1 + 0.05 * Math.max(0, -c0));
  const xT = s0 * (forward ? 0.205 : 0.235);
  // In front of the shoulders, or behind them, clear of the arms either way.
  const zT = forward ? 0.15 + 0.025 * Math.max(0, c0) : Math.min(z0, -0.185 - 0.02 * Math.abs(c0));
  const span = from - to;
  const step = Math.min(0.04, wave > 0 ? span / waves / 6 : 0.04);
  const n = Math.max(3, Math.ceil(span / step));
  const points = [];
  for (let i = 1; i <= n; i += 1) {
    const s = i / n;
    const y = from - span * s;
    const m = smoothstep(-0.05, -0.3, y);
    let x = x0 + (xT - x0) * m + side * flare * smoothstep(-0.26, -0.46, y);
    let z = z0 + (zT - z0) * m;
    x *= 1 - (forward ? 0.15 : 1) * inward * smoothstep(-0.42, to, y);
    const amp = wave * smoothstep(from, from - 0.15, y);
    const ph = s * waves * TAU + phase;
    x += amp * Math.sin(ph);
    z += Math.sign(z || -1) * amp * 0.4 * Math.cos(ph);
    const flick = smoothstep(0.8, 1, s);
    x += side * curl * flick;
    points.push(new Vector3(x, y + curl * 0.5 * flick, z));
  }
  return points;
}

/**
 * A long lock from `root` [az, v] over the head to its side at `az` (`v` ≥ 1 down), then falling to `to`.
 * The rest of the options shape the fall (see `drop`).
 */
function longLock(k, { root, az, v = 1.15, to = -0.6, lift = 0.032, rootLift = lift, width = 0.085, thick = 0.016, shade, light = 0, taper = 0.85, twist = 0, ...fall }) {
  const top = comb(root, [az, v], 5, rootLift, lift);
  const below = drop(az, { from: vHeight(v) - 0.03, to, lift, ...fall });
  return k.lock([...top, ...below], {
    width,
    thick,
    shade: shade ?? k.r(0.86, 1.04),
    light,
    taper,
    root: 0.45,
    steps: 30 + below.length * 3,
    twist,
  });
}

/**
 * Long hair parted at `part`: locks combed from the part down past the shoulders (the front ones
 * framing the face and falling over the chest), a fuller layer down the back, and `frame` extra
 * face-framing pieces per side. `light(kind, t)` highlights some of them.
 */
function longHair(k, options = {}) {
  const {
    to = -0.62,
    frontTo = to + 0.1,
    frameTo = frontTo,
    wave = 0.02,
    waves = 3,
    part = 0,
    lift = 0.032,
    width = 0.1,
    thick = 0.018,
    crown = 9,
    back = 9,
    frame = 2,
    curl = 0.015,
    flare = 0.025,
    inward = 0.3,
    frontV = 0.86,
    taper = 0.62,
    light = () => 0,
  } = options;
  cap(k, { edge: hairline({ front: frontV }) });
  under(k, { top: 0.02, bottom: -0.24, gap: 2.4, r: 0.207, tone: 0.74 });
  backPanel(k, { top: -0.06, bottom: to + 0.1, width: 0.32, tone: 0.72 });
  const wavy = () => ({ wave: wave * k.r(0.75, 1.2), waves: waves * k.r(0.85, 1.15), phase: k.r(0, TAU) });
  const shared = { thick, curl, flare, inward, taper };
  for (let i = 0; i < back; i += 1) {
    const u = back === 1 ? 0 : (i / (back - 1)) * 2 - 1;
    const middle = 1 - Math.abs(u);
    longLock(k, {
      root: [Math.PI - u * 0.3, 0.32],
      az: Math.PI - u * 1.05,
      v: 1.3,
      to: to - 0.06 * middle + k.r(-0.03, 0.03),
      lift: lift - 0.009,
      width: width * 1.3,
      light: light("back", u),
      ...shared,
      ...wavy(),
    });
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < crown; i += 1) {
      const t = i / (crown - 1);
      const az = side * (1.0 + 1.85 * t);
      const forward = Math.abs(az) < 1.3;
      longLock(k, {
        root: [part + side * 0.025, frontV * (1 - t)],
        az,
        v: 1.12 + 0.2 * t,
        to: forward ? frontTo + k.r(-0.04, 0.03) : to - 0.06 * smoothstep(2.2, 2.9, Math.abs(az)) + k.r(-0.03, 0.03),
        lift,
        width,
        light: light("crown", t),
        ...shared,
        ...wavy(),
      });
    }
    for (let i = 0; i < frame; i += 1) {
      longLock(k, {
        root: [part + side * (0.1 + i * 0.12), frontV - 0.04],
        az: side * (0.95 + i * 0.1),
        v: 1.04,
        to: frameTo - i * 0.03 + k.r(-0.05, 0.03),
        lift: lift + 0.007,
        rootLift: lift + 0.004,
        width: width * 0.8,
        light: light("frame", i),
        front: true,
        ...shared,
        curl: curl * 1.5,
        ...wavy(),
      });
    }
  }
}

/**
 * Bangs combed forward from `rootV` over the hairline and down the forehead to `hem(u)`, `count`
 * locks across `span` radians (u runs -1 … 1). `sweep(u)` swings a lock's tip sideways.
 */
function bangs(k, { span = 0.85, count = 13, rootV = 0.45, hem = () => 0.05, sweep = () => 0, lift = 0.03, width = 0.055, thick = 0.012, taper = 0.5, light = 0, bulge = 0.012 } = {}) {
  for (let i = 0; i < count; i += 1) {
    const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const az = u * span;
    const s = sweep(u);
    const tip = hem(u);
    const top = comb([az * 0.55, rootV], [az + s * 0.25, 0.94], 4, lift, lift + 0.004);
    const yTop = top[top.length - 1].y;
    const below = [];
    for (let j = 1; j <= 4; j += 1) {
      const f = j / 4;
      const a = az + s * (0.25 + 0.75 * f);
      const r = HEAD_R + lift + 0.004 + bulge * Math.sin(f * Math.PI);
      below.push(new Vector3(Math.sin(a) * r, yTop + (tip - yTop) * f, Math.cos(a) * r));
    }
    k.lock([...top, ...below], { width, thick, taper, root: 0.4, shade: k.r(0.92, 1.06), light, steps: 30 });
  }
}

/**
 * A three-strand braid along `path`. The strands cross over and under each other `pitch` apart.
 * `up(p)` says which way is out from whatever the braid lies on (the head, by default).
 */
function braid(k, path, { width = 0.036, pitch = 0.05, taper = 0.3, shade = 0.98, light = 0, up = null, tuft = true } = {}) {
  const curve = Curve3.CreateCatmullRomSpline(path, 20, false).getPoints();
  const lengths = [0];
  for (let i = 1; i < curve.length; i += 1) lengths.push(lengths[i - 1] + Vector3.Distance(curve[i], curve[i - 1]));
  const total = lengths[lengths.length - 1];
  const at = (d) => {
    let i = 1;
    while (i < curve.length - 1 && lengths[i] < d) i += 1;
    const span = lengths[i] - lengths[i - 1] || 1;
    return Vector3.Lerp(curve[i - 1], curve[i], Math.min(1, Math.max(0, (d - lengths[i - 1]) / span)));
  };
  const samples = Math.max(12, Math.ceil((total / pitch) * 12));
  const strands = [[], [], []];
  let end = null;
  let endTangent = null;
  for (let i = 0; i <= samples; i += 1) {
    const d = (i / samples) * total;
    const p = at(d);
    const tangent = at(Math.min(total, d + 0.004)).subtract(at(Math.max(0, d - 0.004))).normalize();
    const out = up ? up(p) : new Vector3(p.x, Math.max(0, p.y - 0.02), p.z);
    out.subtractInPlace(tangent.scale(Vector3.Dot(out, tangent)));
    if (out.lengthSquared() < 1e-8) out.set(0, 0, 1);
    out.normalize();
    const across = Vector3.Cross(tangent, out);
    const w = (width / 2) * (1 - taper * (d / total));
    for (let j = 0; j < 3; j += 1) {
      const ph = (d / pitch) * TAU + (j * TAU) / 3;
      strands[j].push(p.add(across.scale(w * 0.62 * Math.sin(ph))).addInPlace(out.scale(w * 0.32 * Math.sin(2 * ph))));
    }
    end = p;
    endTangent = tangent;
  }
  for (const points of strands) {
    k.lock(points, { width: width * 0.56, thick: width * 0.4, taper: taper * 0.6, root: 1, shade: shade * k.r(0.94, 1.04), light, steps: points.length, groove: 0.3 });
  }
  if (tuft) {
    k.lock([end.subtract(endTangent.scale(0.008)), end.add(endTangent.scale(0.02)), end.add(endTangent.scale(0.045))], {
      width: width * 0.95,
      thick: width * 0.3,
      taper: 0.9,
      root: 0.5,
      shade,
      light,
      steps: 10,
    });
  }
}

/** A bun wound from ribbons round a core, with loose loops and flyaways, or spikes for a messy bun. */
function bun(k, center, radius, { side = 1, shade = 1, light = 0, loops = 4, wisps = 3, spikes = 0, spikeLength = 0.09 } = {}) {
  const s = radius / 0.075;
  const core = MeshBuilder.CreateSphere("hairBunCore", { diameter: radius * 1.7, segments: 12 }, k.scene);
  core.position.copyFrom(center);
  k.piece(core, 0.7 * shade, light);
  const winds = [
    { axis: [0.3, 1, -0.2], radius: 0.067, turns: 1.4, spin: 0, shade: 0.9 },
    { axis: [1, 0.4, 0.3], radius: 0.07, turns: 1.2, spin: 1.7, shade: 1.0 },
    { axis: [-0.4, 0.7, 0.8], radius: 0.074, turns: 1.1, spin: 3.1, shade: 0.94 },
    { axis: [0.6, 0.5, -0.9], radius: 0.077, turns: 1.0, spin: 4.4, shade: 1.06 },
    { axis: [-0.2, 0.3, 1], radius: 0.079, turns: 0.8, spin: 5.5, shade: 1.0 },
  ];
  for (const wind of winds) {
    const n = new Vector3(wind.axis[0] * side, wind.axis[1], wind.axis[2]).normalize();
    const u = Vector3.Cross(Math.abs(n.y) < 0.9 ? Vector3.Up() : Vector3.Right(), n).normalize();
    const v = Vector3.Cross(n, u);
    const count = Math.round(wind.turns * 10);
    const points = [];
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const angle = wind.spin + side * t * wind.turns * TAU;
      const lat = -1.05 + t * 2;
      const r = wind.radius * s * (i === count ? 0.75 : 1);
      points.push(
        center
          .add(u.scale(Math.cos(angle) * Math.cos(lat) * r))
          .addInPlace(v.scale(Math.sin(angle) * Math.cos(lat) * r))
          .addInPlace(n.scale(Math.sin(lat) * r)),
      );
    }
    k.lock(points, { width: 0.05 * s, thick: 0.014 * s, taper: 0.55, root: 1, shade: wind.shade * shade, light, steps: count * 3, from: center, groove: 0.35 });
  }
  const loopShapes = [
    { dir: [0.2, 1, 0.1], bend: [1, 0, 0.3], size: 0.04 },
    { dir: [0.9, 0.5, -0.2], bend: [0, 1, 0.5], size: 0.034 },
    { dir: [-0.5, 0.8, -0.4], bend: [0.3, 0.2, -1], size: 0.032 },
    { dir: [0.5, 0.2, 0.9], bend: [0.2, 1, 0], size: 0.028 },
    { dir: [1, -0.1, 0.3], bend: [0, 1, -0.4], size: 0.03 },
    { dir: [-0.6, -0.3, 0.7], bend: [0, 1, 0.2], size: 0.03 },
  ];
  for (const loop of loopShapes.slice(0, loops)) {
    const d = new Vector3(loop.dir[0] * side, loop.dir[1], loop.dir[2]).normalize();
    const bend = new Vector3(loop.bend[0] * side, loop.bend[1], loop.bend[2]);
    const e = bend.subtract(d.scale(Vector3.Dot(bend, d))).normalize();
    const size = loop.size * s;
    const middle = center.add(d.scale(0.07 * s + size));
    const points = [];
    for (let i = 0; i <= 9; i += 1) {
      const angle = (i / 9) * Math.PI * 1.65;
      points.push(middle.add(d.scale(-Math.cos(angle) * size)).addInPlace(e.scale(Math.sin(angle) * size)));
    }
    k.lock(points, { width: 0.026 * s, thick: 0.007 * s, taper: 0.7, root: 1, shade: 1.04 * shade, light, steps: 18, around: 6, from: middle });
  }
  for (const [dx, dz, lean] of [
    [0.2, 0.3, 0.6],
    [-0.3, -0.2, -0.4],
    [0.6, -0.4, 0.9],
  ].slice(0, wisps)) {
    const d = new Vector3(dx * side, 1, dz).normalize();
    const a = center.add(d.scale(0.07 * s));
    const b = center.add(d.scale(0.12 * s));
    k.lock([a, b, b.add(new Vector3(side * lean * 0.04, 0.012, dz * 0.03)), b.add(new Vector3(side * lean * 0.07, -0.01, dz * 0.05))], {
      width: 0.009,
      thick: 0.003,
      taper: 0.9,
      root: 0.8,
      shade: 1.05 * shade,
      light,
      steps: 12,
      around: 6,
    });
  }
  for (let i = 0; i < spikes; i += 1) {
    const a = (i / spikes) * TAU + k.r(-0.3, 0.3);
    const up = k.r(-0.1, 0.95);
    const flat = Math.sqrt(1 - up * up);
    const d = new Vector3(Math.cos(a) * flat, up, Math.sin(a) * flat);
    const len = spikeLength * k.r(0.6, 1.25);
    const bend = new Vector3(k.r(-1, 1), k.r(-0.7, 0.2), k.r(-1, 1)).scale(len * 0.35);
    const base = center.add(d.scale(radius * 0.6));
    k.lock([base, base.add(d.scale(len * 0.55)).addInPlace(bend.scale(0.3)), base.add(d.scale(len)).addInPlace(bend)], {
      width: 0.034 * s,
      thick: 0.009,
      taper: 0.95,
      root: 1,
      shade: shade * k.r(0.9, 1.08),
      light,
      steps: 12,
      from: center,
    });
  }
}

/** A braid coiled `turns` times into a bun sitting on the head at `center`, facing `normal`. */
function braidBun(k, center, normal, radius, { turns = 2.2, shade = 1, light = 0 } = {}) {
  const n = normal.normalizeToNew();
  const u = Vector3.Cross(Math.abs(n.y) < 0.9 ? Vector3.Up() : Vector3.Right(), n).normalize();
  const v = Vector3.Cross(n, u);
  const dome = MeshBuilder.CreateSphere("hairBraidBunCore", { diameter: radius * 1.7, segments: 12 }, k.scene);
  dome.position.copyFrom(center.subtract(n.scale(radius * 0.1)));
  k.piece(dome, 0.66 * shade, light);
  const count = Math.ceil(turns * 16);
  const path = [];
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const angle = t * turns * TAU;
    const r = radius * (1 - 0.72 * t);
    path.push(center.add(u.scale(Math.cos(angle) * r)).addInPlace(v.scale(Math.sin(angle) * r)).addInPlace(n.scale(radius * (0.05 + 0.55 * Math.sin((t * Math.PI) / 2)))));
  }
  const below = center.subtract(n.scale(radius));
  braid(k, path, { width: radius * 0.62, pitch: radius * 0.75, taper: 0.4, shade, light, up: (p) => p.subtract(below), tuft: false });
}

/**
 * Hair gathered from the hairline into a tie at [az, v]: `count` locks combed over the head
 * from roots spread between `from` and `to` (radians round from the face).
 */
function gather(k, tie, { edge = hairline(), count = 26, lift = 0.026, from = -Math.PI, to = Math.PI, width = 0.075, thick = 0.014, skip = () => false, light = 0 } = {}) {
  for (let i = 0; i < count; i += 1) {
    const az = from + ((i + 0.5) / count) * (to - from);
    if (skip(az)) continue;
    k.lock(comb([az, edge(az) - 0.03], tie, 7, lift, lift + 0.012), {
      width,
      thick,
      taper: 0.55,
      root: 1,
      shade: k.r(0.84, 1.02),
      light,
      steps: 36,
      groove: 0.25,
    });
  }
}

/**
 * A tail of `count` locks from a tie at `tieP`: out along `dir`, then falling toward `down` after
 * `bend` of its length. It fans out wider (sideways) than deep, waves, and stays off the head.
 * Returns its middle line, for pinning accessories on it.
 */
function tail(k, tieP, dir, { length = 0.5, count = 12, spread = 0.032, fan = 0.05, width = 0.075, thick = 0.017, wave = 0.008, waves = 2, curl = 0.015, down = new Vector3(0, -1, -0.12), bend = 0.3, margin = 0.06, light = 0, taper = 0.7 } = {}) {
  const d0 = dir.normalizeToNew();
  const fall = down.normalizeToNew();
  const steps = Math.max(10, Math.ceil(length / 0.025));
  const centre = [tieP.clone()];
  const headings = [d0.clone()];
  let p = tieP.clone();
  for (let j = 1; j <= steps; j += 1) {
    const h = Vector3.Lerp(d0, fall, smoothstep(0, bend, j / steps)).normalize();
    p = clearHead(p.add(h.scale(length / steps)), margin);
    centre.push(p.clone());
    headings.push(h);
  }
  // A solid core under the strands, so the tail reads as one thick bunch of hair.
  k.lock(centre, { width: spread * 2.2 + fan, thick: spread * 1.7, taper: 0.75, root: 1, shade: 0.78, light, steps: centre.length * 2, groove: 0 });
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + k.r(-0.2, 0.2);
    const rad = spread * k.r(0.35, 1);
    const last = Math.max(4, Math.round(steps * k.r(0.82, 1.04)));
    const phase = k.r(0, TAU);
    const amp = wave * k.r(0.7, 1.3);
    const points = [];
    for (let j = 0; j <= Math.min(last, steps); j += 1) {
      const s = j / steps;
      const h = headings[j];
      const across = Vector3.Right().subtract(h.scale(h.x));
      if (across.lengthSquared() < 1e-6) across.set(0, 0, 1);
      across.normalize();
      const deep = Vector3.Cross(h, across);
      const grow = Math.min(1, s * 5);
      const sway = amp * Math.sin(s * waves * TAU + phase) * smoothstep(0, 0.2, s) + Math.sign(Math.cos(a)) * curl * smoothstep(0.8, 1, s);
      const offset = across
        .scale(Math.cos(a) * (rad * (0.4 + 0.6 * grow) + fan * s) + sway)
        .addInPlace(deep.scale(Math.sin(a) * (rad * 0.7 * (0.4 + 0.6 * grow) + fan * 0.3 * s)));
      points.push(clearHead(centre[j].add(offset), margin * 0.8));
    }
    k.lock(points, { width, thick, taper, root: 1, shade: k.r(0.86, 1.04), light, steps: points.length * 2 });
  }
  return centre;
}

/** A plain hair tie round a tail. */
function band(k, at, dir, radius, tone = 0.5) {
  const ring = MeshBuilder.CreateTorus("hairTie", { diameter: radius * 2, thickness: 0.016, tessellation: 20 }, k.scene);
  ring.position.copyFrom(at);
  ring.rotationQuaternion = new Quaternion();
  Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir.normalizeToNew(), ring.rotationQuaternion);
  return k.piece(ring, tone);
}

/** A springy ringlet hanging from `top`. */
function curlLock(k, top, { length = 0.22, radius = 0.018, turns = 3.5, width = 0.034, thick = 0.012, light = 0 } = {}) {
  const n = Math.ceil(turns * 10);
  const points = [];
  for (let i = 0; i <= n; i += 1) {
    const s = i / n;
    const a = s * turns * TAU;
    const r = radius * (0.5 + 0.5 * Math.min(1, s * 3));
    points.push(new Vector3(top.x + Math.cos(a) * r, top.y - length * s, top.z + Math.sin(a) * r));
  }
  k.lock(points, { width, thick, taper: 0.7, root: 0.8, shade: k.r(0.95, 1.08), light, steps: n * 2, around: 6 });
}

/** Builds orthonormal axes with `z` along `forward` and `y` as close to `up` as it can be. */
function frame(forward, up) {
  const z = forward.normalizeToNew();
  const y = up.subtract(z.scale(Vector3.Dot(up, z))).normalize();
  return { x: Vector3.Cross(y, z).normalize(), y, z };
}

/** A puffy ribbon bow facing `forward`. */
function bow(k, center, forward, up, { size = 1, color = "#ffffff" } = {}) {
  const axes = frame(forward, up);
  const at = (x, y, z) => center.add(axes.x.scale(x * size)).addInPlace(axes.y.scale(y * size)).addInPlace(axes.z.scale(z * size));
  const white = hexToColor3(color);
  for (const side of [-1, 1]) {
    const tilt = side * 0.28;
    const loop = MeshBuilder.CreateSphere("bowLoop", { diameter: 1, segments: 12 }, k.scene);
    loop.scaling.set(0.085 * size, 0.06 * size, 0.032 * size);
    loop.position.copyFrom(at(side * 0.045, 0.006, -0.004));
    const x = axes.x.scale(Math.cos(tilt)).addInPlace(axes.y.scale(Math.sin(tilt)));
    const y = axes.y.scale(Math.cos(tilt)).subtractInPlace(axes.x.scale(Math.sin(tilt)));
    loop.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(x, y, axes.z);
    k.extra(loop, white);
    k.extra(
      hairLock(k.scene, [at(side * 0.006, -0.004, 0.002), at(side * 0.022, -0.032, -0.004), at(side * 0.034, -0.06, -0.01)], {
        width: 0.024 * size,
        thick: 0.007 * size,
        taper: 0.15,
        root: 1,
        from: center.subtract(axes.z.scale(0.3)),
        steps: 10,
      }),
      white,
    );
  }
  const knot = MeshBuilder.CreateSphere("bowKnot", { diameter: 0.03 * size, segments: 10 }, k.scene);
  knot.position.copyFrom(at(0, 0.003, 0.008));
  k.extra(knot, white.scale(0.94));
}

/** A hibiscus tucked in the hair: five cupped petals that deepen to `throat`, and a long stamen. */
function hibiscus(k, center, normal, { size = 1, petal = "#f0507a", throat = "#ffad33", stamen = "#ff8c1a", spin = 0.3 } = {}) {
  const n = normal.normalizeToNew();
  const u = Vector3.Cross(Math.abs(n.y) < 0.9 ? Vector3.Up() : Vector3.Right(), n).normalize();
  const v = Vector3.Cross(n, u);
  const outer = hexToColor3(petal);
  const inner = hexToColor3(throat);
  const reach = 0.08 * size;
  for (let p = 0; p < 5; p += 1) {
    const a = spin + (p / 5) * TAU;
    const dir = u.scale(Math.cos(a)).addInPlace(v.scale(Math.sin(a)));
    const z = n.add(dir.scale(-0.45)).normalize();
    const x = dir.subtract(z.scale(Vector3.Dot(dir, z))).normalize();
    const leaf = MeshBuilder.CreateSphere("hibiscusPetal", { diameter: 1, segments: 12 }, k.scene);
    leaf.scaling.set(0.075 * size, 0.068 * size, 0.012 * size);
    leaf.position.copyFrom(center.add(dir.scale(0.036 * size)).addInPlace(n.scale(0.004 * size * p)));
    leaf.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(x, Vector3.Cross(z, x), z);
    k.extra(leaf, (px, py, pz) => {
      const t = smoothstep(0.1, 0.65, Math.hypot(px - center.x, py - center.y, pz - center.z) / reach);
      return Color3.Lerp(inner, outer, t);
    });
  }
  const axis = n.add(u.scale(0.35)).normalize();
  const stem = MeshBuilder.CreateCylinder("hibiscusStamen", { height: 0.07 * size, diameter: 0.008 * size, tessellation: 8 }, k.scene);
  stem.position.copyFrom(center.add(axis.scale(0.035 * size)));
  stem.rotationQuaternion = new Quaternion();
  Quaternion.FromUnitVectorsToRef(Vector3.Up(), axis, stem.rotationQuaternion);
  k.extra(stem, inner);
  const tipColor = hexToColor3(stamen);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    const dot = MeshBuilder.CreateSphere("hibiscusPollen", { diameter: 0.012 * size, segments: 6 }, k.scene);
    dot.position.copyFrom(center.add(axis.scale(0.07 * size)).addInPlace(u.scale(Math.cos(a) * 0.009 * size)).addInPlace(v.scale(Math.sin(a) * 0.009 * size)));
    k.extra(dot, tipColor);
  }
}

/** A chunky ribbed knit beanie sitting back on the head, its front edge at `front` and back edge at `back`. */
function beanie(k, { front = 0.68, back = 1.22, lift = 0.075, color = "#f2efe8" } = {}) {
  const base = hexToColor3(color);
  const edge = (az) => front + (back - front) * ((1 - Math.cos(az)) / 2);
  const cols = 80;
  const knit = (az) => 0.5 + 0.5 * Math.cos(az * 30);
  const shade = (g) => [base.r * g, base.g * g, base.b * g];
  const azOf = (i) => -Math.PI + (i / cols) * TAU;
  k.extra(
    surface(
      k.scene,
      "beanie",
      cols,
      16,
      (i, j) => {
        const t = j / 16;
        return scalp(azOf(i), (edge(azOf(i)) - 0.05) * t, lift + 0.03 * (1 - t) ** 2 + 0.009 * knit(azOf(i)) * smoothstep(0.05, 0.35, t));
      },
      { color: (i, j) => shade(0.84 + 0.16 * knit(azOf(i)) * smoothstep(0.05, 0.35, j / 16) + 0.16 * (1 - smoothstep(0.05, 0.35, j / 16))) },
    ),
  );
  // The folded cuff: a thick rounded band round the bottom, ribbed on the outside.
  const rows = 14;
  const cuffAt = (i, a) => {
    const az = azOf(i);
    return scalp(az, edge(az) - 0.08 + 0.1 * Math.sin(a), lift + 0.02 + 0.022 * Math.cos(a) + 0.007 * knit(az * 1.15) * Math.max(0, Math.cos(a)));
  };
  k.extra(
    surface(k.scene, "beanieCuff", cols, rows, (i, j) => cuffAt(i, (j / rows) * TAU), {
      ref: (i) => {
        const az = azOf(i);
        const p = scalp(az, edge(az) - 0.08, lift + 0.02);
        return [p.x, p.y, p.z];
      },
      color: (i, j) => shade(0.8 + 0.2 * knit(azOf(i) * 1.15) * Math.max(0, Math.cos((j / rows) * TAU))),
    }),
  );
}

/** A six-panel baseball cap pulled down to `front` over the brow, its brim curving forward over the face. */
function baseballCap(k, { front = 0.74, back = 1.12, lift = 0.066, color = "#9ba58b" } = {}) {
  const base = hexToColor3(color);
  const edge = (az) => front + (back - front) * ((1 - Math.cos(az)) / 2);
  const cols = 72;
  const rows = 14;
  const azOf = (i) => -Math.PI + (i / cols) * TAU;
  const seam = (az) => {
    const d = (az + TAU) % (Math.PI / 3);
    return 1 - smoothstep(0, 0.05, Math.min(d, Math.PI / 3 - d));
  };
  k.extra(
    surface(k.scene, "capCrown", cols, rows, (i, j) => scalp(azOf(i), edge(azOf(i)) * (j / rows), lift + 0.012 * (1 - (j / rows) ** 2)), {
      color: (i, j) => {
        const g = 0.92 - 0.14 * seam(azOf(i)) * smoothstep(0.1, 0.3, j / rows) - 0.1 * smoothstep(0.85, 1, j / rows);
        return [base.r * g, base.g * g, base.b * g];
      },
    }),
  );
  const brimCols = 30;
  const reach = 0.17;
  const brimAt = (i, j) => {
    const az = -1.15 + (i / brimCols) * 2.3;
    const t = j / 6;
    const root = scalp(az, front + 0.02, lift - 0.004);
    const out = new Vector3(Math.sin(az) * 0.55, -0.12, Math.cos(az)).normalize();
    const length = reach * Math.cos((az / 1.15) * (Math.PI / 2)) ** 0.6;
    return root.add(out.scale(length * t)).addInPlace(new Vector3(0, -0.02 * t * t, 0));
  };
  for (const [drop, g] of [
    [0, 0.9],
    [-0.007, 0.72],
  ]) {
    k.extra(
      surface(k.scene, "capBrim", brimCols, 6, (i, j) => brimAt(i, j).addInPlace(new Vector3(0, drop, 0)), {
        ref: () => [0, -1, 0.2],
        color: () => [base.r * g, base.g * g, base.b * g],
      }),
    );
  }
  const button = MeshBuilder.CreateSphere("capButton", { diameter: 0.034, segments: 8 }, k.scene);
  button.scaling.y = 0.55;
  button.position.copyFrom(scalp(0, 0, lift + 0.014));
  k.extra(button, base.scale(0.85));
}

/** A slim Alice band from ear to ear just behind the hairline, at `v` over the crown. */
function headband(k, { v = 0.55, lift = 0.058, width = 0.05, thick = 0.02, color = "#ffffff" } = {}) {
  const end = 1.45;
  const points = [];
  for (let i = 0; i <= 18; i += 1) {
    const az = -end + (i / 18) * end * 2;
    const dive = smoothstep(0.8, end, Math.abs(az));
    points.push(scalp(az, v + 0.55 * dive, lift - 0.012 * dive));
  }
  k.extra(hairLock(k.scene, points, { width, thick, taper: 0, root: 1, steps: 54, around: 12 }), hexToColor3(color));
}

/** A soft felt beret slouched toward one `side`, with a little stalk on top. */
function beret(k, { side = -1, color = "#7c2131" } = {}) {
  const base = hexToColor3(color);
  const tilt = side * 0.2;
  const felt = MeshBuilder.CreateSphere("beret", { diameter: 1, segments: 20 }, k.scene);
  felt.scaling.set(0.5, 0.15, 0.47);
  felt.rotation.set(-0.12, 0, tilt);
  felt.position.set(side * 0.035, 0.2, -0.015);
  k.extra(felt, (x, y, z) => base.scale(0.82 + 0.2 * smoothstep(0.12, 0.27, y)));
  const rim = MeshBuilder.CreateTorus("beretBand", { diameter: 0.4, thickness: 0.03, tessellation: 40 }, k.scene);
  rim.rotation.set(-0.12, 0, tilt * 0.7);
  rim.position.set(side * 0.01, 0.145, -0.012);
  k.extra(rim, base.scale(0.78));
  const stalk = MeshBuilder.CreateCylinder("beretStalk", { height: 0.03, diameterTop: 0.006, diameterBottom: 0.014, tessellation: 8 }, k.scene);
  stalk.rotation.set(-0.12, 0, tilt);
  stalk.position.set(side * 0.01, 0.285, -0.025);
  k.extra(stalk, base.scale(0.8));
}

/** A ruffled fabric scrunchie round a tail at `center`, its hole along `axis`. */
function scrunchie(k, center, axis, { radius = 0.044, tube = 0.024, color = "#f6f3ee" } = {}) {
  const n = axis.normalizeToNew();
  const u = Vector3.Cross(Math.abs(n.y) < 0.9 ? Vector3.Up() : Vector3.Right(), n).normalize();
  const v = Vector3.Cross(n, u);
  const base = hexToColor3(color);
  const cols = 72;
  const rows = 12;
  const ruffle = (i, j) => 1 + 0.32 * Math.abs(Math.sin(((i / cols) * TAU * 7))) ** 0.7 * (0.75 + 0.25 * Math.cos((j / rows) * TAU * 2));
  const ringAt = (i) => {
    const th = (i / cols) * TAU;
    return u.scale(Math.cos(th)).addInPlace(v.scale(Math.sin(th)));
  };
  k.extra(
    surface(
      k.scene,
      "scrunchie",
      cols,
      rows,
      (i, j) => {
        const ph = (j / rows) * TAU;
        const rt = tube * ruffle(i, j);
        return center.add(ringAt(i).scale(radius + rt * Math.cos(ph))).addInPlace(n.scale(rt * Math.sin(ph) * 0.9));
      },
      {
        ref: (i) => {
          const p = center.add(ringAt(i).scale(radius));
          return [p.x, p.y, p.z];
        },
        color: (i, j) => {
          const g = 0.8 + 0.2 * Math.min(1, (ruffle(i, j) - 1) / 0.3);
          return [base.r * g, base.g * g, base.b * g];
        },
      },
    ),
  );
}

/** A slim bobby pin lying along `along` on a surface facing `normal`. */
function pin(k, center, along, normal, { length = 0.075, color = "#ffffff" } = {}) {
  const axes = frame(normal, along);
  const bar = MeshBuilder.CreateBox("hairPin", { width: 0.011, height: length, depth: 0.007 }, k.scene);
  bar.position.copyFrom(center);
  bar.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(axes.x, axes.y, axes.z);
  k.extra(bar, hexToColor3(color));
}

/** Ends lighter than the roots, by height. */
function ombre(positions, colors) {
  for (let i = 0, c = 0; i < positions.length; i += 3, c += 4) {
    const y = positions[i + 1];
    colors[c] *= 1 - 0.14 * smoothstep(0.04, 0.2, y);
    colors[c + 1] = Math.max(colors[c + 1], smoothstep(0.1, -0.4, y));
  }
}

/**
 * Every hair style: how it's built, which way to turn it for its picture (`yaw`), and an optional
 * `finish` over the merged vertex positions and colors.
 */
/** A tiny pink heart clip sitting on the hair at `center`. */
function heartClip(k, center, normal) {
  const lobes = [-1, 1].map((side) => {
    const lobe = MeshBuilder.CreateSphere("heartLobe", { diameter: 0.04, segments: 8 }, k.scene);
    lobe.position.set(side * 0.013, 0.011, 0);
    return lobe;
  });
  const tip = MeshBuilder.CreateSphere("heartTip", { diameter: 0.036, segments: 8 }, k.scene);
  tip.position.set(0, -0.014, 0);
  tip.scaling.set(0.9, 1.15, 0.7);
  const mesh = Mesh.MergeMeshes([...lobes, tip], true, true);
  mesh.position.copyFrom(center);
  mesh.position.addInPlace(normal.normalizeToNew().scale(0.012));
  k.extra(mesh, hexToColor3("#ff4f86"));
}

const STYLES = {
  softwaves: {
    build(k) {
      longHair(k, { to: -0.62, wave: 0.018, waves: 2.6 });
    },
  },
  straight: {
    build(k) {
      longHair(k, { to: -0.68, wave: 0, curl: 0, flare: 0.015, inward: 0.2, taper: 0.5, lift: 0.028, width: 0.095 });
    },
  },
  wolfcut: {
    build(k) {
      const edge = hairline({ front: 0.8, side: 1.6, back: 2.3 });
      cap(k, { edge, lift: 0.016 });
      under(k, { bottom: -0.26, gap: 2.2 });
      backPanel(k, { bottom: -0.44, width: 0.3 });
      const shaggy = { thick: 0.017, wave: 0.008, waves: 1.5, taper: 0.78, curl: 0.035, flare: 0.03, inward: 0.15 };
      // Long layers to the chest, then shorter ones over them that end at the neck.
      for (const [count, to, lift, rootV, width] of [
        [14, -0.46, 0.03, 0.25, 0.095],
        [14, -0.28, 0.042, 0.15, 0.09],
      ]) {
        for (let i = 0; i < count; i += 1) {
          const u = (i / (count - 1)) * 2 - 1;
          longLock(k, { root: [Math.PI - u * 0.6, rootV], az: Math.PI - u * 2.2, v: 1.2, to: to + k.r(-0.05, 0.03), lift, width, ...shaggy, phase: k.r(0, TAU) });
        }
      }
      // Short choppy layers round the crown, flicking out at the ends.
      for (let i = 0; i < 18; i += 1) {
        const az = -Math.PI + ((i + 0.5) / 18) * TAU;
        if (Math.abs(az) < 0.7) continue;
        const end = 1.1 + k.r(-0.08, 0.12);
        const points = comb([az * 0.2, 0.04], [az, end], 5, 0.052, 0.058);
        points.push(scalp(az + k.r(-0.1, 0.1), end + 0.16, 0.085));
        k.lock(points, { width: 0.09, thick: 0.016, taper: 0.85, root: 0.6, shade: k.r(0.95, 1.1), steps: 26 });
      }
      bangs(k, {
        count: 9,
        span: 0.72,
        rootV: 0.2,
        hem: (u) => 0.0 + 0.05 * Math.abs(u + 0.2) + k.r(-0.015, 0.015),
        sweep: (u) => -0.12 - 0.08 * u,
        taper: 0.95,
        width: 0.065,
        lift: 0.062,
        bulge: 0.02,
      });
      // The ahoge: one strand springing up off the crown.
      k.lock([scalp(0.3, 0.12, 0.05), new Vector3(0.03, 0.3, 0.04), new Vector3(0.07, 0.35, 0.08), new Vector3(0.11, 0.34, 0.11), new Vector3(0.125, 0.3, 0.12)], {
        width: 0.022,
        thick: 0.007,
        taper: 0.8,
        root: 1,
        shade: 1.05,
        steps: 20,
      });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i += 1) {
          k.lock([scalp(side * (1.35 + i * 0.3), 1.0, 0.05), new Vector3(side * 0.27, -0.04 - i * 0.05, 0.02 - i * 0.08), new Vector3(side * 0.31, -0.1 - i * 0.05, -i * 0.08)], {
            width: 0.016,
            thick: 0.005,
            taper: 0.9,
            root: 0.8,
            shade: 1.02,
            steps: 12,
          });
        }
      }
    },
  },
  braidwaves: {
    build(k) {
      longHair(k, { to: -0.66, wave: 0.022, waves: 3.4 });
      for (const side of [-1, 1]) {
        braid(
          k,
          [
            ...comb([side * 0.1, 0.8], [side * 0.62, 0.98], 4, 0.05),
            scalp(side * 0.92, 1.25, 0.05),
            new Vector3(side * 0.205, -0.12, 0.13),
            new Vector3(side * 0.2, -0.28, 0.17),
            new Vector3(side * 0.19, -0.5, 0.18),
          ],
          { width: 0.034, pitch: 0.042, taper: 0.25 },
        );
      }
    },
  },
  braidbuns: {
    build(k) {
      longHair(k, { to: -0.8, frontTo: -0.66, wave: 0.011, waves: 9, flare: 0.045, frame: 3, width: 0.08, inward: 0.25 });
      for (const side of [-1, 1]) {
        const center = scalp(side * 1.0, 0.42, 0.075);
        braidBun(k, center, center.subtract(new Vector3(0, 0.03, 0)), 0.07, { turns: 2.3 });
      }
    },
  },
  beanie: {
    build(k) {
      longHair(k, { to: -0.66, wave: 0.022, waves: 3 });
      bangs(k, { count: 17, span: 0.92, rootV: 0.5, hem: (u) => 0.045 + 0.012 * u * u + k.r(-0.004, 0.004), taper: 0.18, width: 0.05, lift: 0.042 });
      beanie(k, { front: 0.68, back: 1.22, lift: 0.075 });
    },
  },
  capcurls: {
    build(k) {
      longHair(k, { to: -0.6, frontTo: -0.52, wave: 0.03, waves: 5.5, curl: 0.03, flare: 0.045, inward: 0.15, frame: 1, width: 0.105 });
      // Two loose braids from under the cap, over the shoulders, ending in curly tufts.
      for (const side of [-1, 1]) {
        const path = [
          scalp(side * 0.95, 1.0, 0.05),
          new Vector3(side * 0.2, -0.06, 0.12),
          new Vector3(side * 0.205, -0.2, 0.16),
          new Vector3(side * 0.2, -0.36, 0.18),
          new Vector3(side * 0.19, -0.48, 0.185),
        ];
        braid(k, path, { width: 0.05, pitch: 0.05, taper: 0.2, tuft: false });
        const end = path[path.length - 1];
        for (let i = 0; i < 3; i += 1) {
          curlLock(k, end.add(new Vector3(side * (i - 1) * 0.014, 0.0, 0.01 * i)), { length: 0.11 + i * 0.02, radius: 0.016, turns: 2.4 });
        }
        band(k, end.add(new Vector3(0, 0.01, 0)), new Vector3(0, 1, 0.1), 0.022);
      }
      baseballCap(k, { front: 0.74, back: 1.12, lift: 0.066 });
    },
  },
  fluffycurls: {
    build(k) {
      // A full head of corkscrews, with the forehead left clear for a thin white band.
      cap(k, { edge: hairline({ front: 0.5, temple: 0.78, side: 1.25, back: 1.9 }), lift: 0.022 });
      under(k, { top: 0.04, bottom: -0.34, gap: 2.15, r: 0.22, tone: 0.7 });
      for (let i = 0; i < 11; i += 1) {
        const az = -2.6 + (i / 10) * 5.2;
        if (Math.abs(az) < 0.42) continue;
        curlLock(k, scalp(az, 0.22 + (i % 3) * 0.08, 0.04), { length: 0.16 + (i % 2) * 0.04, radius: 0.016, turns: 2.2, width: 0.04, thick: 0.015 });
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i += 1) {
          const top = around(side * (0.62 + i * 0.2), 0.1 - i * 0.03, 0.055);
          curlLock(k, top, { length: 0.46 - i * 0.04, radius: 0.02, turns: 4.6, width: 0.05, thick: 0.017 });
        }
        curlLock(k, around(side * 1.15, 0.02, 0.06), { length: 0.4, radius: 0.02, turns: 4.2, width: 0.046, thick: 0.016 });
      }
      for (let i = 0; i < 8; i += 1) {
        const az = Math.PI - 1.15 + (i / 7) * 2.3;
        curlLock(k, around(az, -0.02 + (i % 3) * 0.03, 0.06), { length: 0.34, radius: 0.02, turns: 3.6, width: 0.044, thick: 0.015 });
      }
      headband(k, { v: 0.4, lift: 0.05, width: 0.018, thick: 0.007 });
    },
  },
  beretbraid: {
    build(k) {
      longHair(k, { to: -0.64, frontTo: -0.5, wave: 0.008, waves: 2, frame: 1, width: 0.1 });
      // One fat braid from behind the ear over the right shoulder.
      const path = [
        scalp(1.55, 0.75, 0.05),
        scalp(1.7, 1.25, 0.06),
        new Vector3(0.23, -0.06, 0.04),
        new Vector3(0.215, -0.2, 0.15),
        new Vector3(0.2, -0.38, 0.18),
        new Vector3(0.19, -0.58, 0.185),
      ];
      braid(k, path, { width: 0.066, pitch: 0.056, taper: 0.3 });
      band(k, path[path.length - 1].add(new Vector3(0, 0.012, 0)), new Vector3(0, 1, 0.05), 0.022, 0.35);
      beret(k, { side: -1 });
    },
  },
  ponywaves: {
    yaw: 0.9,
    build(k) {
      const tie = [Math.PI, 0.32];
      cap(k, { edge: hairline({ back: 2.15 }) });
      gather(k, tie, { count: 26 });
      const tieP = scalp(tie[0], tie[1], 0.06);
      const dir = new Vector3(0, 0.55, -1);
      tail(k, tieP, dir, { length: 0.62, count: 15, spread: 0.04, fan: 0.07, width: 0.08, wave: 0.022, waves: 2.6, curl: 0.03, down: new Vector3(0, -1, -0.15), bend: 0.32, margin: 0.07 });
      band(k, tieP, dir, 0.04);
      // A big bang swept across the forehead from a part on one side, then down past the cheek.
      for (let i = 0; i < 3; i += 1) {
        const lift = 0.042 + i * 0.006;
        k.lock(
          [
            ...comb([0.55 + i * 0.05, 0.42 + i * 0.06], [0.05, 0.88], 4, lift),
            around(-0.35, 0.07 - i * 0.015, lift),
            around(-0.75, 0.02 - i * 0.02, lift),
            around(-1.0, -0.06 - i * 0.02, lift + 0.005),
            ...drop(-1.05, { from: -0.08, to: -0.45 - i * 0.05, lift: lift + 0.005, front: true, wave: 0.022, waves: 2.2, phase: i }),
          ],
          { width: 0.07, thick: 0.015, taper: 0.85, root: 0.5, shade: k.r(0.95, 1.06), steps: 60 },
        );
      }
      longLock(k, { root: [0.7, 0.75], az: 1.0, v: 1.05, to: -0.5, lift: 0.04, front: true, wave: 0.022, waves: 2.5, width: 0.05 });
      longLock(k, { root: [0.85, 0.8], az: 1.15, v: 1.05, to: -0.44, lift: 0.04, front: true, wave: 0.02, waves: 2.2, width: 0.045 });
      longLock(k, { root: [-0.6, 0.8], az: -1.12, v: 1.05, to: -0.52, lift: 0.038, front: true, wave: 0.022, waves: 2.4, width: 0.05 });
    },
  },
  bowwaves: {
    build(k) {
      longHair(k, { to: -0.8, frontTo: -0.6, wave: 0.024, waves: 3.6, flare: 0.04, frame: 2 });
      bangs(k, { count: 15, span: 0.85, rootV: 0.5, hem: (u) => 0.035 + 0.03 * u * u + k.r(-0.008, 0.008), taper: 0.7, lift: 0.042, width: 0.05 });
      for (const side of [-1, 1]) {
        const center = scalp(side * 0.85, 0.45, 0.07);
        bow(k, center, center.normalizeToNew().add(new Vector3(0, 0, 0.7)), new Vector3(-side * 0.25, 1, 0), { size: 1.25 });
      }
    },
  },
  pinkflower: {
    build(k) {
      longHair(k, { to: -0.66, wave: 0.026, waves: 3 });
      const center = scalp(1.0, 0.82, 0.058);
      hibiscus(k, center, center.normalizeToNew().add(new Vector3(0, 0.1, 0.5)), { size: 1.2, petal: "#ee4d7c", throat: "#ffb238", stamen: "#ff7a1a" });
    },
  },
  orangeflower: {
    build(k) {
      longHair(k, { to: -0.62, wave: 0.02, waves: 2.6, inward: 0.4 });
      const center = scalp(-1.0, 0.8, 0.058);
      hibiscus(k, center, center.normalizeToNew().add(new Vector3(0, 0.1, 0.5)), { size: 1.1, petal: "#ffa531", throat: "#ff7b12", stamen: "#fff0a0", spin: 1.1 });
    },
  },
  ombrepony: {
    yaw: 0.9,
    finish: ombre,
    build(k) {
      const tie = [Math.PI, 0.28];
      cap(k, { edge: hairline({ back: 2.15 }) });
      gather(k, tie, { count: 28, width: 0.07 });
      const tieP = scalp(tie[0], tie[1], 0.055);
      const dir = new Vector3(0, 0.45, -1);
      tail(k, tieP, dir, { length: 0.75, count: 16, spread: 0.038, fan: 0.045, width: 0.078, wave: 0.004, down: new Vector3(0, -1, -0.1), bend: 0.25, margin: 0.06, taper: 0.75 });
      band(k, tieP, dir, 0.04);
      // One loose strand by the face.
      k.lock(
        [...comb([0.35, 0.8], [0.85, 1.0], 3, 0.036), new Vector3(0.205, 0.0, 0.12), new Vector3(0.215, -0.12, 0.12), new Vector3(0.2, -0.24, 0.14), new Vector3(0.215, -0.33, 0.15)],
        { width: 0.03, thick: 0.008, taper: 0.9, root: 0.5, shade: 1, steps: 30 },
      );
    },
  },
  pigtails: {
    build(k) {
      const edge = hairline({ back: 2.2 });
      cap(k, { edge });
      for (const side of [-1, 1]) {
        const tie = [side * 1.25, 0.42];
        gather(k, tie, { edge, count: 15, from: side > 0 ? 0.02 : -Math.PI + 0.02, to: side > 0 ? Math.PI - 0.02 : -0.02 });
        const tieP = scalp(tie[0], tie[1], 0.055);
        const dir = new Vector3(side, 0.55, -0.1);
        tail(k, tieP, dir, { length: 0.68, count: 13, spread: 0.038, fan: 0.035, width: 0.076, wave: 0.004, curl: 0.01, down: new Vector3(side * 0.12, -1, -0.3), bend: 0.3, margin: 0.05 });
        band(k, tieP, dir, 0.038);
      }
    },
  },
  messybun: {
    build(k) {
      const edge = hairline({ back: 2.1 });
      const tie = [Math.PI, 0.2];
      cap(k, { edge });
      gather(k, tie, { edge, count: 22, skip: (az) => Math.abs(az) < 0.95 });
      bangs(k, { count: 15, span: 0.9, rootV: 0.32, hem: (u) => 0.05 + 0.025 * u * u + k.r(-0.01, 0.01), taper: 0.45, width: 0.058, lift: 0.032 });
      bun(k, scalp(tie[0], tie[1], 0.1), 0.08, { spikes: 14, spikeLength: 0.1, loops: 2, wisps: 2 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          longLock(k, { root: [side * (0.35 + i * 0.15), 0.4], az: side * (1.0 + i * 0.15), v: 1.05, to: -0.34 - i * 0.06, lift: 0.036, width: 0.08, wave: 0.004, front: true, curl: 0.01, taper: 0.72 });
        }
        for (let i = 0; i < 2; i += 1) {
          longLock(k, { root: [side * (1.4 + i * 0.3), 0.6], az: side * (1.6 + i * 0.3), v: 1.15, to: -0.38, lift: 0.034, width: 0.085, front: false, curl: 0.01, taper: 0.72 });
        }
      }
    },
  },
  curlybuns: {
    build(k) {
      const edge = hairline({ side: 1.45, back: 2.0 });
      cap(k, { edge });
      for (const side of [-1, 1]) {
        const tie = [side * 1.75, 1.15];
        gather(k, tie, { edge, count: 13, from: side > 0 ? 0.3 : -Math.PI + 0.02, to: side > 0 ? Math.PI - 0.02 : -0.3, lift: 0.03 });
        const center = scalp(tie[0], tie[1], 0.08);
        bun(k, center, 0.066, { side, loops: 6, wisps: 2 });
        curlLock(k, center.add(new Vector3(side * 0.02, -0.055, 0.02)), { length: 0.2, radius: 0.016, turns: 3.2 });
        curlLock(k, center.add(new Vector3(side * 0.035, -0.04, -0.03)), { length: 0.16, radius: 0.014, turns: 2.6 });
        curlLock(k, around(side * 0.98, 0.0, 0.04), { length: 0.2, radius: 0.014, turns: 3 });
      }
      // Side-swept bangs from a part on one side, over the forehead to the other cheek.
      for (let i = 0; i < 6; i += 1) {
        const lift = 0.036 + i * 0.003;
        const tipAz = -(0.5 + i * 0.1);
        k.lock(
          [
            ...comb([0.5 - i * 0.02, 0.38 + i * 0.06], [0.25 - i * 0.05, 0.9], 4, lift),
            around(-0.05 - i * 0.05, 0.075 - i * 0.012, lift),
            around(tipAz * 0.7, 0.035 - i * 0.02, lift),
            around(tipAz, -0.01 - i * 0.025, lift - 0.004),
          ],
          { width: 0.065, thick: 0.014, taper: 0.8, root: 0.5, shade: k.r(0.94, 1.06), steps: 30 },
        );
      }
    },
  },
  lowbun: {
    yaw: 0.95,
    build(k) {
      const edge = hairline({ back: 2.0 });
      const tie = [Math.PI, 1.6];
      cap(k, { edge });
      gather(k, tie, { edge, count: 30, lift: 0.026 });
      const center = scalp(tie[0], tie[1], 0.085);
      bun(k, center, 0.072, { loops: 3, wisps: 1 });
      for (const side of [-1, 1]) {
        k.lock(
          [...comb([side * 0.75, 0.86], [side * 1.0, 1.05], 3, 0.032), around(side * 1.05, -0.02, 0.034), around(side * 1.02, -0.1, 0.03), new Vector3(side * 0.2, -0.2, 0.08)],
          { width: 0.025, thick: 0.007, taper: 0.9, root: 0.5, shade: 1, steps: 24 },
        );
        k.lock(
          [center.add(new Vector3(side * 0.03, -0.05, 0.01)), center.add(new Vector3(side * 0.04, -0.1, 0.02)), center.add(new Vector3(side * 0.03, -0.16, 0.035)), center.add(new Vector3(side * 0.045, -0.21, 0.04))],
          { width: 0.03, thick: 0.008, taper: 0.9, root: 0.6, shade: 0.98, steps: 20 },
        );
      }
    },
  },
  bowpigtails: {
    build(k) {
      const edge = hairline({ back: 2.15 });
      cap(k, { edge });
      for (const side of [-1, 1]) {
        const tie = [side * 1.9, 1.35];
        gather(k, tie, { edge, count: 15, from: side > 0 ? 0.02 : -Math.PI + 0.02, to: side > 0 ? Math.PI - 0.02 : -0.02 });
        const tieP = scalp(tie[0], tie[1], 0.05);
        const out = new Vector3(Math.sin(tie[0]), 0, Math.cos(tie[0]));
        const dir = new Vector3(side * 0.7, -0.35, -0.2);
        const centre = tail(k, tieP, dir, { length: 0.62, count: 13, spread: 0.04, fan: 0.06, width: 0.078, wave: 0.022, waves: 3, curl: 0.03, down: new Vector3(side * 0.08, -1, -0.25), bend: 0.25, margin: 0.05 });
        band(k, tieP, dir, 0.038);
        bow(k, tieP.add(out.scale(0.03)).addInPlace(new Vector3(0, 0.014, 0.02)), out.add(new Vector3(0, 0.1, 0.9)), Vector3.Up(), { size: 0.75 });
        const pinOut = new Vector3(side, 0, 0.6).normalize();
        const pinAt = centre[Math.round(centre.length * 0.32)].add(pinOut.scale(0.05));
        pin(k, pinAt, new Vector3(0.6 * side, 1, 0), pinOut);
        pin(k, pinAt, new Vector3(-0.6 * side, 1, 0), pinOut);
      }
      bangs(k, { count: 13, span: 0.8, rootV: 0.45, hem: (u) => 0.055 + 0.025 * u * u + k.r(-0.008, 0.008), taper: 0.5, width: 0.056, lift: 0.034 });
    },
  },
  scrunchie: {
    yaw: 0.95,
    build(k) {
      const edge = hairline({ back: 2.1 });
      const tie = [Math.PI, 0.95];
      cap(k, { edge });
      gather(k, tie, { edge, count: 26, lift: 0.03 });
      // Volume swept over the top from a part on one side, round to the tie.
      for (let i = 0; i < 5; i += 1) {
        const lift = 0.05 + i * 0.004;
        const front = [-0.35 - i * 0.12, 0.88 + i * 0.05];
        const side = [-(1.6 + i * 0.12), 1.0 + i * 0.05];
        k.lock([...comb([0.55, 0.3 + i * 0.12], front, 4, lift), ...comb(front, side, 3, lift).slice(1), ...comb(side, tie, 3, lift, 0.04).slice(1)], {
          width: 0.08,
          thick: 0.016,
          taper: 0.5,
          root: 0.6,
          shade: k.r(0.95, 1.08),
          steps: 50,
        });
      }
      const tieP = scalp(tie[0], tie[1], 0.06);
      const dir = new Vector3(0, 0.2, -1);
      tail(k, tieP, dir, { length: 0.42, count: 14, spread: 0.044, fan: 0.08, width: 0.082, wave: 0.014, waves: 1.6, curl: 0.045, down: new Vector3(0, -1, -0.4), bend: 0.45, margin: 0.06 });
      scrunchie(k, tieP.add(dir.normalizeToNew().scale(0.01)), dir);
    },
  },
  moneypiece: {
    build(k) {
      longHair(k, { to: -0.64, wave: 0.024, waves: 3, light: (kind, t) => (kind === "frame" || (kind === "crown" && t < 0.15) ? 1 : 0) });
    },
  },
  layers: {
    build(k) {
      longHair(k, { to: -0.74, frontTo: -0.62, frameTo: -0.3, wave: 0.004, waves: 2, width: 0.062, crown: 12, back: 12, frame: 3, curl: 0.03, taper: 0.92, flare: 0.02, inward: 0.25 });
    },
  },
  curtain: {
    build(k) {
      longHair(k, { to: -0.64, wave: 0.012, waves: 2.2, frame: 2, frameTo: -0.36, curl: 0.025 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          const lift = 0.044 + i * 0.004;
          k.lock(
            [
              ...comb([side * 0.03, 0.55 + i * 0.05], [side * (0.12 + i * 0.08), 0.92], 3, lift),
              around(side * (0.22 + i * 0.12), 0.07, lift + 0.002),
              around(side * (0.5 + i * 0.12), 0.0, lift + 0.006),
              around(side * (0.78 + i * 0.1), -0.06, lift + 0.01),
              around(side * (0.95 + i * 0.08), -0.12, lift + 0.01),
            ],
            { width: 0.06, thick: 0.013, taper: 0.85, root: 0.5, shade: k.r(0.95, 1.06), steps: 30 },
          );
        }
      }
    },
  },
  highbun: {
    build(k) {
      const edge = hairline({ front: 0.7, back: 1.85 });
      cap(k, { edge });
      bangs(k, { count: 16, span: 1.15, rootV: 0.22, hem: (u) => 0.015 + 0.05 * u * u, taper: 0.35, width: 0.048, lift: 0.028 });
      // High on the crown and a little forward, so a front view shows the bun, not only the bangs.
      const center = scalp(0.15, 0.12, 0.12);
      bun(k, center, 0.13, { spikes: 16, spikeLength: 0.11, loops: 4, wisps: 5 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          longLock(k, {
            root: [side * (0.45 + i * 0.16), 0.32],
            az: side * (0.65 + i * 0.14),
            v: 0.95,
            to: -0.18 - i * 0.06,
            lift: 0.032,
            width: 0.05,
            wave: 0.008,
            front: true,
            curl: 0.014,
            taper: 0.65,
          });
        }
      }
    },
  },
  trackwaves: {
    build(k) {
      longHair(k, {
        to: -0.98,
        frontTo: -0.78,
        frameTo: -0.62,
        wave: 0.042,
        waves: 3.6,
        frame: 4,
        width: 0.092,
        flare: 0.045,
        curl: 0.03,
        inward: 0.1,
        part: 0,
      });
    },
  },
  dolltails: {
    build(k) {
      const edge = hairline({ back: 2.05 });
      cap(k, { edge });
      bangs(k, { count: 14, span: 0.8, rootV: 0.48, hem: (u) => 0.06 + 0.02 * u * u, taper: 0.35, width: 0.05, lift: 0.036 });
      for (const side of [-1, 1]) {
        const tie = [side * 1.55, 1.85];
        gather(k, tie, { edge, count: 12, from: side > 0 ? 0.4 : -Math.PI + 0.05, to: side > 0 ? Math.PI - 0.05 : -0.4 });
        const tieP = scalp(tie[0], tie[1], 0.06);
        const dir = new Vector3(side * 0.7, -0.85, 0.2);
        tail(k, tieP, dir, { length: 0.85, count: 10, spread: 0.03, fan: 0.04, width: 0.07, wave: 0.012, waves: 2, curl: 0.02, down: new Vector3(side * 0.15, -1, 0.2), bend: 0.35 });
        bow(k, tieP.add(new Vector3(side * 0.04, 0.02, 0.05)), new Vector3(side * 0.3, 0.15, 1), Vector3.Up(), { size: 2.1, color: "#fff6fb" });
      }
    },
  },
  shortbob: {
    build(k) {
      longHair(k, { to: -0.06, frontTo: -0.02, frameTo: -0.04, wave: 0.006, waves: 1.2, width: 0.09, crown: 7, back: 6, frame: 2, flare: 0.01, inward: 0.25, taper: 0.35 });
    },
  },
  halfbow: {
    build(k) {
      const edge = hairline();
      cap(k, { edge });
      under(k, { top: 0.02, bottom: -0.2, gap: 2.4 });
      const tie = [0.15, 0.4];
      gather(k, tie, { edge, count: 12, from: -0.9, to: 0.9 });
      const tieP = scalp(tie[0], tie[1], 0.06);
      bow(k, tieP, new Vector3(0.1, 0.35, 1), Vector3.Up(), { size: 0.85 });
      for (let i = 0; i < 10; i += 1) {
        const side = i < 5 ? -1 : 1;
        const t = (i % 5) / 4;
        longLock(k, { root: [side * (0.35 + t * 0.4), 0.75], az: side * (1.05 + t * 0.7), v: 1.1, to: -0.66, wave: 0.03, waves: 3.2, width: 0.08, curl: 0.025, front: t < 0.45 });
      }
    },
  },
  cloudcurls: {
    build(k) {
      longHair(k, { to: -0.52, frontTo: -0.4, frameTo: -0.32, wave: 0.04, waves: 4.4, curl: 0.05, flare: 0.08, width: 0.12, thick: 0.024, crown: 10, back: 10, frame: 2, taper: 0.45 });
      for (let i = 0; i < 16; i += 1) {
        const az = (i / 15) * 2 - 1;
        const a = Math.sign(az || 1) * (1.1 + Math.abs(az) * 1.8);
        curlLock(k, around(a, -0.04, 0.09), { length: 0.36, radius: 0.028, turns: 3.4, width: 0.05 });
      }
    },
  },
  flowercrown: {
    build(k) {
      longHair(k, { to: -0.74, wave: 0.02, waves: 2.4, frame: 2, frameTo: -0.42 });
      for (let i = 0; i < 7; i += 1) {
        const az = -1.3 + (i / 6) * 2.6;
        const center = scalp(az, 0.7, 0.05);
        hibiscus(k, center, center.normalizeToNew(), { size: 0.55, petal: "#f4b4c8", throat: "#ffe0ec", stamen: "#fff6ea", spin: i });
      }
    },
  },
  bowbangs: {
    build(k) {
      longHair(k, { to: -0.72, wave: 0.01, waves: 1.6, frame: 1, frameTo: -0.48, curl: 0.008 });
      bangs(k, { count: 16, span: 0.92, rootV: 0.42, hem: () => 0.075, taper: 0.15, width: 0.055, lift: 0.04 });
      const center = scalp(-0.75, 0.52, 0.06);
      bow(k, center, center.normalizeToNew(), Vector3.Up(), { size: 0.7 });
    },
  },
  clipstraight: {
    build(k) {
      longHair(k, { to: -0.8, wave: 0.003, waves: 1, curl: 0, flare: 0.008, frame: 2, frameTo: -0.52, width: 0.078, taper: 0.75, inward: 0.15 });
      for (const side of [-1, 1]) {
        const at = scalp(side * 0.9, 0.68, 0.04);
        pin(k, at, new Vector3(0, 1, 0), at.normalizeToNew(), { length: 0.05, color: "#f7f4ef" });
      }
    },
  },
  bandlong: {
    build(k) {
      longHair(k, { to: -0.72, wave: 0.016, waves: 2.2, frame: 2, frameTo: -0.42, curl: 0.012 });
      headband(k, { v: 0.62, lift: 0.058, width: 0.042, color: "#f7f4ef" });
    },
  },
  heartside: {
    build(k) {
      longHair(k, { to: -0.74, part: 0.4, wave: 0.016, waves: 2.2, frame: 2, frameTo: -0.5 });
      const at = scalp(1.05, 0.62, 0.05);
      heartClip(k, at, at.normalizeToNew());
    },
  },
  capbraids: {
    build(k) {
      longHair(k, { to: -0.28, frontTo: -0.12, wave: 0.008, waves: 1.5, frame: 1, width: 0.07 });
      for (const side of [-1, 1]) {
        const path = [
          scalp(side * 0.95, 1.05, 0.05),
          new Vector3(side * 0.2, -0.04, 0.12),
          new Vector3(side * 0.2, -0.22, 0.16),
          new Vector3(side * 0.18, -0.42, 0.17),
          new Vector3(side * 0.16, -0.6, 0.15),
        ];
        braid(k, path, { width: 0.042, pitch: 0.046, taper: 0.22 });
        band(k, path[path.length - 1], new Vector3(0, 1, 0.1), 0.018);
      }
      baseballCap(k, { color: "#9aa38f" });
    },
  },
  clipbows: {
    build(k) {
      longHair(k, { to: -0.76, wave: 0.02, waves: 2.6, frame: 2, frameTo: -0.46 });
      for (const side of [-1, 1]) {
        const center = scalp(side * 0.95, 0.55, 0.055);
        bow(k, center, center.normalizeToNew(), Vector3.Up(), { size: 1.05 });
      }
    },
  },
  beretbrown: {
    build(k) {
      longHair(k, { to: -0.64, frontTo: -0.5, wave: 0.008, waves: 2, frame: 1, width: 0.1 });
      const path = [
        scalp(1.55, 0.75, 0.05),
        scalp(1.7, 1.25, 0.06),
        new Vector3(0.23, -0.06, 0.04),
        new Vector3(0.215, -0.2, 0.15),
        new Vector3(0.2, -0.38, 0.18),
        new Vector3(0.19, -0.62, 0.18),
      ];
      braid(k, path, { width: 0.06, pitch: 0.052, taper: 0.28 });
      band(k, path[path.length - 1].add(new Vector3(0, 0.012, 0)), new Vector3(0, 1, 0.05), 0.02, 0.35);
      beret(k, { side: -1, color: "#6b3a2a" });
    },
  },
  bubblebraids: {
    build(k) {
      // Plush crown and fluffy side framing pieces (pairs with the sage sunglasses cap or worn bare).
      const edge = hairline({ front: 0.88, temple: 1.15, side: 1.65, back: 2.3 });
      cap(k, { edge, lift: 0.018, tone: 0.72 });
      under(k, { top: 0.05, bottom: -0.18, gap: 2.25, r: 0.218, tone: 0.68 });
      // Soft back/side volume so hair peeks richly under a baseball cap.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i += 1) {
          const t = i / 5;
          longLock(k, {
            root: [side * (0.08 + t * 0.4), 0.15 + t * 0.4],
            az: side * (0.98 + t * 1.45),
            v: 1.1,
            to: -0.22 - t * 0.08,
            lift: 0.036,
            width: 0.095,
            thick: 0.022,
            wave: 0.014,
            waves: 1.6,
            curl: 0.032,
            flare: 0.045,
            front: t < 0.35,
            taper: 0.65,
            light: i % 2 === 0 ? 0.18 : 0,
          });
        }
        // Fluffy middle-part curtain bangs sweeping outward above/beside the eyes.
        for (let i = 0; i < 4; i += 1) {
          const f = i / 3;
          const start = [side * (0.08 + f * 0.14), 0.56 + f * 0.14];
          const mid = [side * (0.52 + f * 0.22), 0.96 + f * 0.08];
          const top = comb(start, mid, 5, 0.038, 0.044);
          const az0 = side * (0.72 + f * 0.18);
          const az1 = side * (1.08 + f * 0.2);
          const below = [
            around(az0, 0.01 - f * 0.04, 0.048),
            around((az0 + az1) * 0.5, -0.09 - f * 0.05, 0.054),
            around(az1, -0.21 - f * 0.06, 0.068),
          ];
          k.lock([...top, ...below], {
            width: 0.068 - f * 0.008,
            thick: 0.018,
            taper: 0.72,
            root: 0.45,
            shade: k.r(0.94, 1.08),
            light: i === 0 ? 0.26 : 0.12,
            steps: 26,
            groove: 0.28,
          });
        }
        // Two thick sculpted bubble-braid pigtails hanging in front of the shoulders.
        const centers = [
          new Vector3(side * 0.225, -0.13, 0.125),
          new Vector3(side * 0.245, -0.255, 0.165),
          new Vector3(side * 0.26, -0.38, 0.19),
          new Vector3(side * 0.27, -0.505, 0.2),
          new Vector3(side * 0.278, -0.625, 0.195),
          new Vector3(side * 0.285, -0.74, 0.182),
          new Vector3(side * 0.292, -0.845, 0.168),
        ];
        const radii = [
          [0.092, 0.082, 0.078],
          [0.09, 0.082, 0.076],
          [0.086, 0.08, 0.072],
          [0.08, 0.076, 0.068],
          [0.074, 0.072, 0.062],
          [0.064, 0.066, 0.056],
          [0.052, 0.058, 0.048],
        ];
        // Connecting thick root gather into the first bubble.
        const topTie = centers[0].add(new Vector3(-side * 0.02, 0.085, -0.025));
        k.lock([scalp(side * 1.15, 1.25, 0.04), topTie, centers[0]], {
          width: 0.11,
          thick: 0.065,
          taper: 0.2,
          root: 0.9,
          shade: 0.9,
          steps: 14,
          groove: 0.25,
        });
        band(k, topTie, new Vector3(side * 0.2, 1, 0.15), 0.042, 0.35);
        for (let b = 0; b < centers.length; b += 1) {
          const c = centers[b];
          const [rx, ry, rz] = radii[b];
          const puff = MeshBuilder.CreateSphere(`bubblePuff${side}_${b}`, { diameter: 2, segments: 14 }, k.scene);
          puff.scaling.set(rx, ry, rz);
          puff.position.copyFrom(c);
          puff.rotation.z = side * (b % 2 === 0 ? -0.14 : 0.1);
          puff.bakeCurrentTransformIntoVertices();
          k.piece(puff, b % 2 === 0 ? 0.96 : 0.9, b % 2 === 0 ? 0.14 : 0.06);
          // Overlapping pulled-apart strand ribbons so each bubble reads as soft sculpted hair.
          for (let s = 0; s < 4; s += 1) {
            const ang = (s / 4) * TAU + b * 0.7;
            const ox = Math.cos(ang) * rx * 0.7;
            const oz = Math.sin(ang) * rz * 0.7;
            k.lock(
              [
                c.add(new Vector3(ox * 0.26, ry * 0.94, oz * 0.26)),
                c.add(new Vector3(ox * 1.18, 0, oz * 1.18)),
                c.add(new Vector3(ox * 0.26, -ry * 0.94, oz * 0.26)),
              ],
              {
                width: rx * 0.95,
                thick: rx * 0.34,
                taper: 0.3,
                root: 0.72,
                shade: k.r(0.92, 1.06),
                light: s === 0 ? 0.24 : 0.1,
                steps: 12,
                around: 6,
                from: c,
                groove: 0.28,
              },
            );
          }
          if (b < centers.length - 1) {
            const mid = Vector3.Lerp(c, centers[b + 1], 0.5);
            const dir = c.subtract(centers[b + 1]);
            band(k, mid, dir, rx * 0.44, 0.32);
          }
        }
        // Bottom hair tie + cute flared/curled wispy tip.
        const last = centers[centers.length - 1];
        const tipTie = last.add(new Vector3(side * 0.01, -0.06, -0.01));
        band(k, tipTie, new Vector3(-side * 0.15, 1, 0.1), 0.028, 0.3);
        for (let t = 0; t < 3; t += 1) {
          const spread = (t - 1) * 0.022;
          k.lock(
            [
              tipTie,
              tipTie.add(new Vector3(side * 0.025 + spread, -0.075, 0.01)),
              tipTie.add(new Vector3(side * 0.068 + spread * 1.4, -0.145, 0.02)),
            ],
            {
              width: 0.065,
              thick: 0.026,
              taper: 0.92,
              root: 0.65,
              shade: k.r(0.95, 1.08),
              light: t === 1 ? 0.24 : 0.1,
              steps: 14,
              groove: 0.25,
            },
          );
        }
      }
    },
  },
  coquettecurls: {
    build(k) {
      // Voluminous middle-part creamy blonde hair with big bouncy ringlet curls cascading down both sides.
      longHair(k, {
        to: -0.78,
        frontTo: -0.68,
        frameTo: -0.58,
        wave: 0.044,
        waves: 3.4,
        curl: 0.055,
        flare: 0.085,
        width: 0.135,
        thick: 0.026,
        crown: 11,
        back: 11,
        frame: 3,
        lift: 0.044,
        inward: 0.08,
        taper: 0.42,
        light: (kind, t) => (kind === "frame" ? 0.34 : kind === "crown" && t < 0.45 ? 0.24 : 0.1),
      });
      // Soft middle-part curtain bangs framing the cheekbones (keeps the eyes/face open).
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i += 1) {
          const f = i / 3;
          const top = comb([side * (0.06 + f * 0.12), 0.48 + f * 0.16], [side * (0.56 + f * 0.2), 0.98 + f * 0.08], 5, 0.044, 0.052);
          const below = [
            around(side * (0.8 + f * 0.16), -0.01 - f * 0.04, 0.058),
            around(side * (1.02 + f * 0.16), -0.14 - f * 0.05, 0.072),
            around(side * (1.14 + f * 0.14), -0.3 - f * 0.06, 0.082),
          ];
          k.lock([...top, ...below], {
            width: 0.078 - f * 0.008,
            thick: 0.02,
            taper: 0.65,
            root: 0.5,
            shade: k.r(0.96, 1.08),
            light: 0.3 - f * 0.05,
            steps: 26,
            groove: 0.22,
          });
        }
        // Big bouncy ringlet curls cascading down each side in front of the torso.
        const ringlets = [
          { x: 0.24, y: -0.06, z: 0.13, len: 0.52, r: 0.042, turns: 3.2, w: 0.082, light: 0.34 },
          { x: 0.295, y: -0.04, z: 0.07, len: 0.62, r: 0.048, turns: 3.4, w: 0.088, light: 0.26 },
          { x: 0.225, y: -0.18, z: 0.175, len: 0.5, r: 0.038, turns: 3.0, w: 0.076, light: 0.38 },
          { x: 0.31, y: -0.16, z: 0.14, len: 0.58, r: 0.046, turns: 3.2, w: 0.084, light: 0.22 },
          { x: 0.265, y: -0.1, z: 0.01, len: 0.66, r: 0.046, turns: 3.5, w: 0.086, light: 0.18 },
          { x: 0.325, y: -0.28, z: 0.08, len: 0.54, r: 0.044, turns: 2.9, w: 0.08, light: 0.3 },
          { x: 0.24, y: -0.32, z: 0.18, len: 0.48, r: 0.04, turns: 2.8, w: 0.074, light: 0.34 },
          { x: 0.28, y: -0.36, z: 0.12, len: 0.5, r: 0.046, turns: 2.7, w: 0.082, light: 0.26 },
        ];
        for (const c of ringlets) {
          curlLock(k, new Vector3(side * c.x, c.y, c.z), {
            length: c.len,
            radius: c.r,
            turns: c.turns,
            width: c.w,
            thick: 0.024,
            light: c.light,
          });
        }
      }
    },
  },
  chunkybraids: {
    build(k) {
      // Rich full crown and soft framing waves with two long, chunky textured braids over the shoulders.
      const edge = hairline({ front: 0.86, temple: 1.12, side: 1.62, back: 2.3 });
      cap(k, { edge, lift: 0.02, tone: 0.72 });
      under(k, { top: 0.05, bottom: -0.2, gap: 2.25, r: 0.22, tone: 0.66 });
      backPanel(k, { top: -0.02, bottom: -0.42, width: 0.38, tone: 0.68 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i += 1) {
          const t = i / 7;
          longLock(k, {
            root: [side * (0.06 + t * 0.35), 0.14 + t * 0.44],
            az: side * (0.98 + t * 1.75),
            v: 1.12,
            to: -0.26 - t * 0.18,
            lift: 0.04,
            width: 0.105,
            thick: 0.022,
            wave: 0.016,
            waves: 1.8,
            curl: 0.02,
            flare: 0.042,
            front: t < 0.28,
            taper: 0.62,
            light: i % 3 === 0 ? 0.16 : 0,
          });
        }
        // Soft lush curtain/side-swept bangs framing the face.
        for (let i = 0; i < 4; i += 1) {
          const f = i / 3;
          const top = comb([side * (0.05 + f * 0.14), 0.5 + f * 0.16], [side * (0.54 + f * 0.22), 0.96 + f * 0.08], 5, 0.042, 0.048);
          const below = [
            around(side * (0.76 + f * 0.16), 0.0 - f * 0.04, 0.052),
            around(side * (0.98 + f * 0.18), -0.12 - f * 0.05, 0.06),
            around(side * (1.1 + f * 0.18), -0.26 - f * 0.06, 0.066),
          ];
          k.lock([...top, ...below], {
            width: 0.072 - f * 0.008,
            thick: 0.018,
            taper: 0.72,
            root: 0.45,
            shade: k.r(0.92, 1.06),
            light: i === 0 ? 0.22 : 0.08,
            steps: 26,
            groove: 0.28,
          });
        }
        // Two long, chunky, textured three-strand braids hanging down over the front of the shoulders.
        const path = [
          scalp(side * 1.2, 1.18, 0.055),
          new Vector3(side * 0.225, -0.08, 0.135),
          new Vector3(side * 0.24, -0.28, 0.185),
          new Vector3(side * 0.245, -0.5, 0.205),
          new Vector3(side * 0.24, -0.72, 0.205),
          new Vector3(side * 0.26, -0.92, 0.185),
        ];
        braid(k, path, { width: 0.15, pitch: 0.09, taper: 0.24, shade: 1.02, light: 0.22, tuft: true });
        // Second slightly softer inner braid weave for extra plush fullness.
        braid(
          k,
          path.map((p) => p.add(new Vector3(0, 0, -0.022))),
          { width: 0.125, pitch: 0.09, taper: 0.26, shade: 0.86, light: 0.08, tuft: false },
        );
        band(k, path[path.length - 1].add(new Vector3(-side * 0.004, 0.014, 0.004)), new Vector3(-side * 0.1, 1, 0.1), 0.042, 0.28);
      }
    },
  },
};

/** Whether `id` is a hair style the avatar can wear. */
export function hasHairStyle(id) {
  return Object.hasOwn(STYLES, id);
}

/** How far to turn a style for its picture, so ponytails and low buns show from the side. */
export function hairPictureYaw(id) {
  return STYLES[id]?.yaw ?? 0.3;
}

function seedOf(id) {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function takeData(mesh) {
  return {
    positions: Float32Array.from(mesh.getVerticesData(VertexBuffer.PositionKind)),
    normals: Float32Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)),
    uvs: Float32Array.from(mesh.getVerticesData(VertexBuffer.UVKind)),
    colors: Float32Array.from(mesh.getVerticesData(VertexBuffer.ColorKind)),
    indices: Uint32Array.from(mesh.getIndices()),
  };
}

// Each style is built once, the first time anyone wears it, and copied for every avatar after that.
const built = new Map();

function geometryFor(scene, id) {
  if (built.has(id)) return built.get(id);
  const style = STYLES[id];
  const k = makeKit(scene, seedOf(id));
  style.build(k);
  const hairMesh = Mesh.MergeMeshes(k.hair, true, true);
  const hair = takeData(hairMesh);
  hairMesh.dispose();
  let extras = null;
  if (k.extras.length > 0) {
    const extrasMesh = Mesh.MergeMeshes(k.extras, true, true);
    extras = takeData(extrasMesh);
    extrasMesh.dispose();
  }
  style.finish?.(hair.positions, hair.colors);
  const count = hair.positions.length / 3;
  let top = -Infinity;
  let bottom = Infinity;
  for (let i = 1; i < hair.positions.length; i += 3) {
    top = Math.max(top, hair.positions[i]);
    bottom = Math.min(bottom, hair.positions[i]);
  }
  let reach = top;
  if (extras) for (let i = 1; i < extras.positions.length; i += 3) reach = Math.max(reach, extras.positions[i]);
  const entry = {
    hair,
    extras,
    top,
    bottom,
    reach,
    shade: Float32Array.from({ length: count }, (_, i) => hair.colors[i * 4]),
    light: Float32Array.from({ length: count }, (_, i) => hair.colors[i * 4 + 1]),
  };
  built.set(id, entry);
  return entry;
}

function meshFrom(scene, name, data) {
  const mesh = new Mesh(name, scene);
  const vertexData = new VertexData();
  vertexData.positions = data.positions.slice();
  vertexData.normals = data.normals.slice();
  vertexData.uvs = data.uvs.slice();
  vertexData.colors = data.colors.slice();
  vertexData.indices = data.indices.slice();
  vertexData.applyToMesh(mesh, true);
  return mesh;
}

/**
 * A fresh copy of hair style `id`: the hair mesh, painted in grays for `colorHair` to tint, and its
 * accessories in their own colors. `metadata` holds the rest pose, shading, and how high it reaches.
 */
export function buildHairStyle(scene, id) {
  const data = geometryFor(scene, id);
  const mesh = meshFrom(scene, `hair-${id}`, data.hair);
  mesh.metadata = {
    rest: Float32Array.from(data.hair.positions),
    shade: data.shade,
    light: data.light,
    top: data.top,
    bottom: data.bottom,
    reach: data.reach,
  };
  const extras = data.extras ? [meshFrom(scene, `hairAccessory-${id}`, data.extras)] : [];
  return { mesh, extras };
}

/** Tints hair built by `buildHairStyle` with `hairColor` (a hex color or "rainbow"), keeping its shading and highlights. */
export function colorHair(mesh, hairColor) {
  const { rest, shade, light, top, bottom } = mesh.metadata;
  const count = rest.length / 3;
  const colors = new Float32Array(count * 4);
  const solid = hairColor === "rainbow" ? null : hexToColor3(hairColor);
  const scratch = new Color3();
  for (let i = 0; i < count; i += 1) {
    let color = solid;
    if (!color) {
      Color3.HSVtoRGBToRef(((top - rest[i * 3 + 1]) / (top - bottom)) * 300, 0.62, 1, scratch);
      color = scratch;
    }
    const lit = light[i] * 0.8;
    const tone = shade[i];
    colors[i * 4] = Math.min(1, (color.r + (HIGHLIGHT.r - color.r) * lit) * tone);
    colors[i * 4 + 1] = Math.min(1, (color.g + (HIGHLIGHT.g - color.g) * lit) * tone);
    colors[i * 4 + 2] = Math.min(1, (color.b + (HIGHLIGHT.b - color.b) * lit) * tone);
    colors[i * 4 + 3] = 1;
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
}
