import { Mesh, MeshBuilder, TransformNode, Vector3 } from "@babylonjs/core";
import { createKit, createSign } from "./cityProps.js";
import { FOOT_OFFSET } from "./player.js";

/** How far your feet sit below a seat cushion (same as the car). */
const SEAT_RISE = 0.45;

const templates = new WeakMap();

/**
 * A cartoon airliner, nose toward +z, wheels on y = 0, about 36 m long and 31 m across the wings.
 * Built once per scene and merged into a few meshes; every plane is instances of those.
 */
function planeTemplate(scene, mats) {
  let template = templates.get(scene);
  if (template) return template;
  const node = new TransformNode("air-plane-src", scene);
  const k = createKit(scene, node, mats);
  const white = "#f7f8fb";
  const belly = "#d9dee6";
  const pink = "#ff6fa5";
  const navy = "#2b3550";
  const gray = "#8b93a1";
  const Y = 3.3;
  k.cyl(3.6, 3.6, 26, 0, Y, 0, white, { rx: Math.PI / 2, tess: 16 });
  k.ball(3.6, 0, Y, 13, white, { sz: 2.1, seg: 12 });
  k.cyl(3.6, 1.1, 8, 0, Y + 0.35, -17, white, { rx: Math.PI / 2, tess: 16 });
  k.box(3.2, 0.9, 25, 0, Y - 1.25, 0.5, belly);
  for (const side of [-1, 1]) {
    k.box(0.06, 0.32, 21, side * 1.79, Y + 0.45, 0.5, navy);
    k.box(0.06, 0.34, 27, side * 1.8, Y - 0.25, -0.5, pink);
    k.box(0.06, 0.5, 1.2, side * 1.3, Y + 0.55, 15.4, navy, { ry: side * 0.55 });
    k.box(15, 0.36, 4.4, side * 8.6, Y - 0.85, 0.5, white, { ry: side * 0.32 });
    k.cyl(1.7, 1.5, 3.4, side * 6.3, Y - 1.9, 3.2, gray, { rx: Math.PI / 2, tess: 12 });
    k.cyl(1.2, 1.2, 0.2, side * 6.3, Y - 1.9, 4.95, navy, { rx: Math.PI / 2, tess: 12 });
    k.box(5.2, 0.24, 2.4, side * 3.1, Y + 0.7, -19.3, white, { ry: side * 0.3 });
    k.box(0.4, 1.6, 0.4, side * 2.3, 1.1, 0.4, gray);
    k.cyl(0.95, 0.95, 0.55, side * 2.3, 0.48, 0.4, "#2a2d33", { rz: Math.PI / 2, tess: 10 });
  }
  k.box(0.36, 5.6, 4.6, 0, Y + 3.6, -18.4, pink, { rx: -0.42 });
  k.box(0.38, 1.2, 2.4, 0, Y + 5.8, -20.2, white, { rx: -0.42 });
  k.box(0.3, 1.5, 0.3, 0, 1.0, 11, gray);
  k.cyl(0.7, 0.7, 0.4, 0, 0.36, 11, "#2a2d33", { rz: Math.PI / 2, tess: 10 });
  const groups = new Map();
  for (const mesh of node.getChildMeshes(false)) {
    const list = groups.get(mesh.material) ?? [];
    list.push(mesh);
    groups.set(mesh.material, list);
  }
  node.computeWorldMatrix(true);
  const meshes = [];
  for (const list of groups.values()) {
    for (const mesh of list) mesh.computeWorldMatrix(true);
    const mesh = Mesh.MergeMeshes(list, true, true, undefined, false, false);
    if (!mesh) continue;
    mesh.name = "air-plane-part";
    mesh.parent = null;
    mesh.isPickable = false;
    mesh.isVisible = false;
    meshes.push(mesh);
  }
  node.dispose();
  template = { meshes };
  templates.set(scene, template);
  return template;
}

/** One plane: instances of the shared airliner under a node you can move. World units. */
export function addPlane(scene, mats, parent, name = "air-plane") {
  const template = planeTemplate(scene, mats);
  const root = new TransformNode(name, scene);
  root.parent = parent;
  for (const mesh of template.meshes) {
    const instance = mesh.createInstance(`${name}-part`);
    instance.parent = root;
    instance.isPickable = false;
  }
  return root;
}

/**
 * Planes that taxi, take off, fly a loop, land, and park on their own. `routes` are closed loops of
 * points { x, y, z, v (m/s), r (corner radius), hold (seconds parked) } in `parent`'s frame.
 */
export function createAirTraffic(scene, mats, parent, routes) {
  const planes = routes.map((route, index) => {
    const track = buildTrack(route.points);
    const root = addPlane(scene, mats, parent, `air-traffic-${index}`);
    const plane = { track, root, s: (route.start ?? 0) * track.total, idx: 0, hold: 0, heading: 0, pitch: 0, roll: 0, ready: false };
    plane.idx = indexAt(track, plane.s);
    return plane;
  });
  const update = (dt) => {
    for (const plane of planes) step(plane, Math.min(dt, 0.1));
  };
  update(0);
  return {
    update,
    dispose() {
      for (const plane of planes) plane.root.dispose();
    },
  };
}

function step(plane, dt) {
  const { track } = plane;
  const { pts, cum, total } = track;
  if (plane.hold > 0) plane.hold = Math.max(0, plane.hold - dt);
  else {
    const a = pts[plane.idx];
    const b = pts[(plane.idx + 1) % pts.length];
    const span = cum[plane.idx + 1] - cum[plane.idx] || 1;
    const f = (plane.s - cum[plane.idx]) / span;
    const v = Math.max(2.5, a.v + (b.v - a.v) * f);
    plane.s += v * dt;
    while (plane.s >= cum[plane.idx + 1]) {
      plane.idx += 1;
      if (plane.idx >= pts.length) {
        plane.idx = 0;
        plane.s -= total;
      }
      if (pts[plane.idx].hold) {
        plane.hold = pts[plane.idx].hold;
        plane.s = cum[plane.idx];
        break;
      }
    }
  }
  const a = pts[plane.idx];
  const b = pts[(plane.idx + 1) % pts.length];
  const span = cum[plane.idx + 1] - cum[plane.idx] || 1;
  const f = Math.min(1, Math.max(0, (plane.s - cum[plane.idx]) / span));
  const x = a.x + (b.x - a.x) * f;
  const y = a.y + (b.y - a.y) * f;
  const z = a.z + (b.z - a.z) * f;
  const flat = Math.hypot(b.x - a.x, b.z - a.z);
  const heading = flat > 0.01 ? Math.atan2(b.x - a.x, b.z - a.z) : plane.heading;
  const ease = plane.ready ? 1 - Math.exp(-3 * dt) : 1;
  let turn = heading - plane.heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  plane.heading += turn * ease;
  const climb = flat > 0.01 ? -Math.atan2(b.y - a.y, flat) : 0;
  plane.pitch += (climb - plane.pitch) * ease;
  const airborne = y > 3;
  const bank = airborne && dt > 0 ? Math.max(-0.5, Math.min(0.5, (-turn / dt) * 0.35)) : 0;
  plane.roll += (bank - plane.roll) * (plane.ready ? 1 - Math.exp(-2 * dt) : 1);
  plane.root.position.set(x, y, z);
  plane.root.rotation.set(plane.pitch, plane.heading, plane.roll);
  plane.ready = true;
}

function indexAt(track, s) {
  for (let i = 0; i < track.pts.length; i += 1) if (s < track.cum[i + 1]) return i;
  return 0;
}

/** Samples a closed loop, rounding each corner with its `r` (a quadratic curve through the corner). */
function buildTrack(points) {
  const pts = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const a = points[(i - 1 + n) % n];
    const p = points[i];
    const b = points[(i + 1) % n];
    const la = Math.hypot(p.x - a.x, p.z - a.z) || 1;
    const lb = Math.hypot(b.x - p.x, b.z - p.z) || 1;
    const r = Math.min(p.r ?? 0, la / 2, lb / 2);
    if (r < 1) {
      pts.push({ x: p.x, y: p.y, z: p.z, v: p.v, hold: p.hold ?? 0 });
      continue;
    }
    const sx = p.x + ((a.x - p.x) / la) * r;
    const sz = p.z + ((a.z - p.z) / la) * r;
    const ex = p.x + ((b.x - p.x) / lb) * r;
    const ez = p.z + ((b.z - p.z) / lb) * r;
    const steps = Math.max(4, Math.ceil(r / 8));
    for (let k = 0; k <= steps; k += 1) {
      const u = k / steps;
      const w0 = (1 - u) * (1 - u);
      const w1 = 2 * u * (1 - u);
      const w2 = u * u;
      pts.push({ x: w0 * sx + w1 * p.x + w2 * ex, y: p.y, z: w0 * sz + w1 * p.z + w2 * ez, v: p.v, hold: k === steps >> 1 ? p.hold ?? 0 : 0 });
    }
  }
  const cum = [0];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    cum.push(cum[i] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
  return { pts, cum, total: cum[pts.length] };
}

/**
 * The plane you fly in: an open-top cabin (so the camera looks down the rows) with window gaps,
 * a wing out the left side, and clouds streaming past. `origin` is world. Nose toward +z.
 */
export function createCabin(scene, mats, origin, { low = false, label = "" } = {}) {
  const node = new TransformNode("air-cabin", scene);
  node.position.copyFrom(origin);
  const k = createKit(scene, node, mats);
  const W = 4.4;
  const L = 20;
  const H = 2.4;
  const wall = "#f4f1ea";
  const trim = "#cfd6e2";
  k.box(W, 0.2, L, 0, -0.1, 0, "#7d8ca8");
  k.box(0.9, 0.02, L - 1, 0, 0.01, 0, "#ff8fb8");
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.1);
    k.box(0.2, 0.95, L, x, 0.475, 0, wall);
    k.box(0.2, 0.7, L, x, H - 0.35, 0, wall);
    k.box(0.24, 0.08, L, x, 0.97, 0, trim);
    for (let z = -L / 2 + 0.55; z <= L / 2; z += 1.1) k.box(0.22, 0.65, 0.4, x, 1.37, z, wall);
    k.box(0.5, 0.35, L, side * (W / 2 - 0.15), H + 0.05, 0, "#e6e2da");
  }
  k.box(W + 0.4, H, 0.2, 0, H / 2, L / 2 + 0.1, "#e6e2da");
  k.box(W + 0.4, H, 0.2, 0, H / 2, -L / 2 - 0.1, "#e6e2da");
  const seatColors = ["#5d7fd6", "#ff8fb8"];
  const rows = [];
  for (let row = 0; row < 14; row += 1) rows.push(-L / 2 + 1.6 + row * 1.15);
  for (const [r, z] of rows.entries()) {
    for (const x of [-1.6, -0.95, 0.95, 1.6]) {
      const hex = seatColors[r % 2];
      k.box(0.58, 0.14, 0.55, x, 0.5, z, hex);
      k.box(0.58, 0.85, 0.14, x, 0.9, z - 0.3, hex);
      k.box(0.12, 0.2, 0.5, x - 0.31, 0.68, z, "#3a4050");
    }
  }
  const people = low ? 4 : 9;
  const skins = ["#f2c7a5", "#c98f6b", "#8a5a3c", "#ffd9c0"];
  const shirts = ["#ffd23f", "#3ecf8e", "#7ec8ff", "#c79bff", "#ff8a5c"];
  for (let i = 0; i < people; i += 1) {
    const r = (i * 5 + 3) % rows.length;
    const x = [-1.6, -0.95, 0.95, 1.6][(i * 3 + 1) % 4];
    if (r === 6 && x === -1.6) continue;
    k.box(0.42, 0.5, 0.3, x, 0.82, rows[r] - 0.05, shirts[i % shirts.length]);
    k.ball(0.36, x, 1.27, rows[r] - 0.05, skins[i % skins.length]);
  }
  // The wing out the left windows, an engine under it, and a tail light.
  k.box(14, 0.32, 4.2, -W / 2 - 7.2, -0.4, -1, "#f7f8fb", { ry: -0.3 });
  k.cyl(1.6, 1.4, 3.2, -W / 2 - 4.2, -1.4, 1.2, "#8b93a1", { rx: Math.PI / 2, tess: 12 });
  k.box(W + 0.6, 1.3, L + 0.4, 0, -0.85, 0, "#f7f8fb");
  const screen = label ? createSign(scene, node, label, 2.6, 0.65, "#1d2340", "#7ef0ff", 0.9) : null;
  screen?.place(0, 1.85, L / 2 - 0.05, Math.PI);

  // Clouds: a few soft puffs, instanced, rushing past from the nose to the tail.
  const puff = new TransformNode("air-cloud-src", scene);
  const pk = createKit(scene, puff, mats);
  pk.ball(8, 0, 0, 0, "#ffffff", { glow: 0.55, seg: 8 });
  pk.ball(6, 3.6, -0.8, 0.6, "#ffffff", { glow: 0.55, seg: 8 });
  pk.ball(5.5, -3.4, -1, -0.4, "#ffffff", { glow: 0.55, seg: 8 });
  pk.ball(5, 0.6, 1.6, -1.6, "#ffffff", { glow: 0.55, seg: 8 });
  const source = Mesh.MergeMeshes(puff.getChildMeshes(false), true, true, undefined, false, false);
  puff.dispose();
  source.isVisible = false;
  source.isPickable = false;
  const clouds = [];
  const count = low ? 14 : 30;
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i += 1) {
    const cloud = source.createInstance("air-cloud");
    cloud.isPickable = false;
    const side = rand() < 0.5 ? -1 : 1;
    const x = origin.x + side * (8 + rand() * 70);
    const y = origin.y - 26 + rand() * 40;
    const z = origin.z - 260 + rand() * 520;
    const size = 0.8 + rand() * 1.6;
    cloud.position.set(x, y, z);
    cloud.scaling.set(size, size * 0.6, size);
    clouds.push({ mesh: cloud, speed: 0.8 + rand() * 0.5 });
  }
  const floor = [];
  for (let i = 0; i < (low ? 6 : 12); i += 1) {
    const cloud = source.createInstance("air-cloud-floor");
    cloud.isPickable = false;
    cloud.position.set(origin.x + (rand() - 0.5) * 220, origin.y - 48, origin.z - 260 + rand() * 520);
    cloud.scaling.set(6, 1.2, 6);
    floor.push({ mesh: cloud, speed: 0.35 });
  }
  // A sea of cloud to the horizon, so nothing from far below shows through.
  const sea = MeshBuilder.CreateGround("air-cloud-sea", { width: 3000, height: 3000 }, scene);
  sea.position.set(origin.x, origin.y - 56, origin.z);
  sea.material = mats.get("#eef3ff", 0.45);
  sea.isPickable = false;

  const holder = new TransformNode("air-cabin-merged", scene);
  holder.position.copyFrom(origin);
  holder.computeWorldMatrix(true);
  const keep = node.getChildMeshes(false).filter((mesh) => mesh.metadata?.keep);
  const parts = node.getChildMeshes(false).filter((mesh) => !mesh.metadata?.keep && mesh.material);
  const groups = new Map();
  for (const mesh of parts) {
    const list = groups.get(mesh.material) ?? [];
    list.push(mesh);
    groups.set(mesh.material, list);
  }
  node.computeWorldMatrix(true);
  for (const list of groups.values()) {
    for (const mesh of list) mesh.computeWorldMatrix(true);
    const mesh = Mesh.MergeMeshes(list, true, true, undefined, false, false);
    if (!mesh) continue;
    mesh.isPickable = false;
    mesh.setParent(holder);
  }
  for (const mesh of keep) mesh.setParent(holder);

  const seatZ = rows[6];
  const seatX = -1.6;
  let bob = 0;
  return {
    /** Where you sit: a left window seat. World position for player.carry, facing the nose. */
    seat() {
      return {
        position: new Vector3(origin.x + seatX, origin.y + 0.57 - SEAT_RISE + FOOT_OFFSET + bob, origin.z + seatZ),
        heading: 0,
        sitting: true,
        camera: { lift: 0.9, back: -1.6 },
      };
    },
    update(dt, time, speed = 1) {
      bob = Math.sin(time * 1.7) * 0.05 + Math.sin(time * 0.6) * 0.04;
      holder.position.y = origin.y + bob;
      holder.rotation.z = Math.sin(time * 0.8) * 0.012;
      for (const list of [clouds, floor]) {
        for (const cloud of list) {
          cloud.mesh.position.z -= 120 * cloud.speed * speed * dt;
          if (cloud.mesh.position.z < origin.z - 260) cloud.mesh.position.z += 520;
        }
      }
    },
    dispose() {
      for (const cloud of [...clouds, ...floor]) cloud.mesh.dispose();
      sea.dispose();
      source.dispose();
      screen?.dispose();
      holder.dispose();
      node.dispose();
    },
  };
}
