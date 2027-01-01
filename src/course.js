import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  MorphTarget,
  MorphTargetManager,
  MultiMaterial,
  PhysicsBody,
  PhysicsMotionType,
  PhysicsShapeBox,
  PhysicsShapeConvexHull,
  PhysicsShapeCylinder,
  Quaternion,
  StandardMaterial,
  Vector3,
  VertexBuffer,
  VertexData,
} from "@babylonjs/core";
import { createButton } from "./checkpointButton.js";
import { buildFood, PAD_TOP, shared } from "./foods.js";
import { layKeys, sinkKeys } from "./keys.js";
import { createRoom } from "./room.js";
import { addWax, WAX_COLORS } from "./wax.js";

export const PAD_THICKNESS = PAD_TOP;
/** Sea level. The room's floor sits about 2 m above it. */
export const LAVA_Y = -1.3;
/**
 * Index slots per level. Each section is one level: its squishies take in-between slots, and the checkpoint
 * floor that closes it sits on the next level's first slot, so a pad's level is index / PADS_PER_LEVEL + 1.
 */
export const PADS_PER_LEVEL = 8;
/**
 * How a squishy squashes: `depth` how far down the morph goes, `stiffness` and `damping` its spring,
 * `rest` how far it stays squashed while you stand on it. A food can override any of these.
 */
const SPRING = { depth: 0.5, stiffness: 115, damping: 7.5, rest: 0.1 };

/** Half the inside width of the tall square room. Its floor is the start. */
const ROOM_HALF = 11;
/** How far along the first wall the first butter starts. */
const FIRST_STEP = 3;
/** How far the wall goes on above the last checkpoint floor. The top is open. */
const HEADROOM = 6;
/** Air between a squishy's back and the wall. */
const WALL_GAP = 0.25;
const BUTTER_WIDTH = 1.75;
const BUTTER_LENGTH = 4;
/** Air between butters along the wall, and how much higher each one sits. A single jump clears it. */
const BUTTER_GAP = 0.9;
const BUTTER_RISE = 0.75;
/** Dumpling body radius, and how far its steamer reaches. */
const DUMPLING_RADIUS = 1.9;
const DUMPLING_REACH = DUMPLING_RADIUS * 1.06;
/**
 * Air between a dumpling's steamer and the wall. The turn carries you round the dumpling at most
 * about 1.6 m from its middle, which stays well short of the wall.
 */
const SPIN_CLEARANCE = 0.6;
/** Air between dumplings, and how much higher each one sits. */
const HOP_GAP = 0.8;
const HOP_RISE = 0.6;
const DUMPLING_COLORS = ["#a6d8f2", "#d2b1f2", "#ffb8d2", "#ffd2a6", "#b8f0e4"];
/** How fast every dumpling spins, in full turns a second. Every other one spins the other way. */
const TWIRL_TURNS_PER_SECOND = 1.75;
/**
 * How fast a spinning dumpling drifts you round with it, in radians a second. Its top slips under your
 * feet, so you can stand, turn, and hop on instead of being flung.
 */
const TWIRL_DRIFT = 0.6;
/** NeeDoh gel cubes: their width, the air between them, and how much higher each one sits. */
const NEEDOH_SIZE = 2.4;
const GEL_GAP = 0.9;
const GEL_RISE = 0.65;
/** Checkpoint floors: how far they reach out from the wall, how long they run along it, and the button on them. */
const FLOOR_DEPTH = 4.4;
const FLOOR_WIDTH = 5;
const FLOOR_TINT = "#ffe08a";
const BUTTON_RADIUS = 1.85;
/**
 * Spots on a checkpoint floor (local x out into the room, z along the wall) clear of the button: the flag
 * pole, and two for holiday props.
 */
const FLOOR_PROPS = { pole: [1.8, 2.0], items: [[-1.45, -1.95], [1.75, -1.95]] };

/**
 * The climb up the room's wall, in order. Each entry is one level, built by the builder named in `kind`,
 * and ends on a checkpoint floor with a giant button. Add an entry to make the climb taller.
 */
export const SECTIONS = Array.from({ length: 30 }, (_, i) => {
  const cycle = i % 3;
  if (cycle === 0) return { kind: "butterRow", count: 10, wax: [3, 6, 9] };
  if (cycle === 1) return { kind: "twirlRun", count: 15 };
  return { kind: "gelRun", count: 12 };
});

/**
 * How a pad takes up room on the climb: `shape` box or circle, `along` its half length along the wall,
 * `across` its half depth out from it, `clear` the air it keeps from any wall, and `gap` and `rise`, the
 * jump up onto it from the pad before.
 */
const butterRoom = (gap = BUTTER_GAP) => ({ shape: "box", along: BUTTER_LENGTH / 2, across: BUTTER_WIDTH / 2, clear: WALL_GAP, gap, rise: BUTTER_RISE });
const dumplingRoom = (gap = HOP_GAP) => ({ shape: "circle", along: DUMPLING_REACH, across: DUMPLING_REACH, clear: SPIN_CLEARANCE, gap, rise: HOP_RISE });
const floorRoom = (gap, rise) => ({ shape: "box", along: FLOOR_WIDTH / 2, across: FLOOR_DEPTH / 2, clear: 0.05, gap, rise });
const needohRoom = (gap = GEL_GAP) => ({ shape: "box", along: NEEDOH_SIZE / 2, across: NEEDOH_SIZE / 2, clear: WALL_GAP, gap, rise: GEL_RISE });

/**
 * Section builders. Each returns its squishies, each with a spec and the room it takes, plus `end`, the room
 * for the checkpoint floor after them.
 */
const BUILDERS = {
  /** Butter sticks lying along the wall, a jump apart, each a step higher. */
  butterRow(section) {
    const pads = [];
    for (let slot = 1; slot <= section.count; slot += 1) {
      const waxAt = section.wax?.indexOf(slot) ?? -1;
      pads.push({
        spec: { food: "butter", kind: "firm", role: "pad", row: slot, wax: WAX_COLORS[waxAt] ?? null },
        room: butterRoom(slot === 1 ? BUTTER_GAP + 0.1 : BUTTER_GAP),
      });
    }
    return { pads, end: floorRoom(BUTTER_GAP + 0.1, BUTTER_RISE) };
  },
  /** Dumplings that turn on the spot, a hop apart and a little higher each time, far enough off the walls to spin freely. */
  twirlRun(section) {
    const pads = [];
    for (let k = 1; k <= section.count; k += 1) {
      const rate = TWIRL_TURNS_PER_SECOND * Math.PI * 2 * (k % 2 ? 1 : -1);
      pads.push({
        spec: { food: "dumpling", kind: "firm", role: "pad", color: DUMPLING_COLORS[k % DUMPLING_COLORS.length], twirl: { rate, phase: k * 1.3 } },
        room: dumplingRoom(k === 1 ? HOP_GAP + 0.1 : HOP_GAP),
      });
    }
    return { pads, end: floorRoom(HOP_GAP + 0.1, HOP_RISE) };
  },
  /** Squishy blue NeeDoh gel cubes along the wall, a jump apart, each a step higher. */
  gelRun(section) {
    const pads = [];
    for (let k = 1; k <= section.count; k += 1) {
      pads.push({
        spec: { food: "needoh", kind: "firm", role: "pad", size: NEEDOH_SIZE },
        room: needohRoom(k === 1 ? GEL_GAP + 0.1 : GEL_GAP),
      });
    }
    return { pads, end: floorRoom(GEL_GAP + 0.1, GEL_RISE) };
  },
};

/**
 * Where a pad's outline sits seen from one wall: `t` along it from the corner where it starts, `w` out from
 * it into the room.
 */
function outline(room, t) {
  const w = room.clear + room.across;
  if (room.shape === "circle") return { circle: true, t, w, r: room.along };
  return { t, w, t0: t - room.along, t1: t + room.along, w0: w - room.across, w1: w + room.across };
}

/** The same outline seen from the next wall round. */
function turned(shape) {
  const span = ROOM_HALF * 2;
  if (shape.circle) return { ...shape, t: shape.w, w: span - shape.t };
  return { t: shape.w, w: span - shape.t, t0: shape.w0, t1: shape.w1, w0: span - shape.t1, w1: span - shape.t0 };
}

/** Air between two outlines. */
function apart(a, b) {
  if (a.circle && b.circle) return Math.hypot(a.t - b.t, a.w - b.w) - a.r - b.r;
  if (a.circle || b.circle) {
    const [c, box] = a.circle ? [a, b] : [b, a];
    const dt = Math.max(0, box.t0 - c.t, c.t - box.t1);
    const dw = Math.max(0, box.w0 - c.w, c.w - box.w1);
    return Math.hypot(dt, dw) - c.r;
  }
  const dt = Math.max(0, a.t0 - b.t1, b.t0 - a.t1);
  const dw = Math.max(0, a.w0 - b.w1, b.w0 - a.w1);
  return Math.hypot(dt, dw);
}

/** The nearest spot along the wall, past `after`'s middle, where `room` sits its jump gap from `after`. */
function nextSpot(room, after) {
  let t = Math.max(room.clear + room.along, after ? after.t : FIRST_STEP + room.along);
  if (after) while (apart(after, outline(room, t)) < room.gap) t += 0.01;
  return t;
}

/**
 * Lays `rooms` along the walls in order, rising with each jump. A run goes along one wall until the next pad
 * won't fit, then turns the corner onto the next wall. If the last pad on a wall stops short of the corner,
 * the gaps on that wall open up a little so the jump round the corner is no longer than the rest.
 */
function climb(rooms) {
  const span = ROOM_HALF * 2;
  const spots = [];
  let wall = 0;
  let last = null;
  let y = 0;
  let i = 0;
  while (i < rooms.length) {
    const run = [];
    let after = last;
    while (i + run.length < rooms.length) {
      const room = rooms[i + run.length];
      const t = nextSpot(room, after);
      if (run.length && t + room.along > span - room.clear) break;
      run.push({ room, t });
      after = outline(room, t);
    }
    const next = rooms[i + run.length];
    if (next && run.length > 1) {
      const end = run[run.length - 1];
      const room = end.room;
      const fits = () => {
        const turnedEnd = turned(outline(room, end.t));
        return apart(turnedEnd, outline(next, Math.max(next.clear + next.along, turnedEnd.t))) <= next.gap;
      };
      const base = run.map((entry) => entry.t);
      let stretch = 0;
      while (!fits() && end.t + room.along < span - room.clear - 0.02) {
        stretch += 0.02;
        run.forEach((entry, k) => {
          entry.t = base[k] + (stretch * k) / (run.length - 1);
        });
      }
    }
    const heading = Math.PI / 2 + ((wall % 4) * Math.PI) / 2;
    const ux = Math.sin(heading);
    const uz = Math.cos(heading);
    const inX = Math.cos(heading);
    const inZ = -Math.sin(heading);
    for (const { room, t } of run) {
      y += room.rise;
      const w = room.clear + room.across;
      spots.push({
        x: ux * (t - ROOM_HALF) + inX * (w - ROOM_HALF),
        y,
        z: uz * (t - ROOM_HALF) + inZ * (w - ROOM_HALF),
        heading,
        meshYaw: heading,
      });
    }
    const end = run[run.length - 1];
    last = turned(outline(end.room, end.t));
    i += run.length;
    wall += 1;
  }
  return spots;
}

/** Every pad of the course in order, with its index, spec, and spot. Fixed numbers, so everyone gets the same course. */
function layout() {
  const entries = [];
  const add = (index, spec, spot) => {
    const id = spec.row ? `butter-${spec.row}` : `pad-${Math.round(index * 100)}`;
    entries.push({ index, spec: { id, seed: Math.round(index * 7919) + 13, ...spec }, spot });
  };
  add(0, { food: "floor", kind: "firm", role: "start", size: ROOM_HALF * 2 - 0.1, give: 0.15 }, { x: 0, y: 0, z: 0, heading: 0, meshYaw: 0 });
  const planned = [];
  SECTIONS.forEach((section, s) => {
    const { pads, end } = BUILDERS[section.kind](section);
    pads.forEach(({ spec, room }, k) => {
      planned.push({ index: (s + (k + 1) / (pads.length + 1)) * PADS_PER_LEVEL, spec, room });
    });
    const checkpoint = {
      food: "balcony",
      kind: "firm",
      role: "checkpoint",
      depth: FLOOR_DEPTH,
      width: FLOOR_WIDTH,
      tint: FLOOR_TINT,
      give: 0.3,
      button: true,
      props: FLOOR_PROPS,
    };
    planned.push({ index: (s + 1) * PADS_PER_LEVEL, spec: checkpoint, room: end });
  });
  const spots = climb(planned.map((entry) => entry.room));
  planned.forEach((entry, k) => add(entry.index, entry.spec, spots[k]));
  return entries;
}

/**
 * Builds the room and the climb. `fromLevel` is the last checkpoint pressed; the run starts there, or on the
 * room's floor. Buttons up to it are already pressed.
 */
export function createCourse(scene, hooks = {}, fromLevel = 1) {
  const pads = layout().map((entry) => buildPad(scene, entry));
  // On the floor you face the first squishy.
  pads[0].heading = Math.atan2(pads[1].homeX, pads[1].homeZ);
  const top = Math.max(...pads.map((pad) => pad.homeY));
  const room = createRoom(scene, { half: ROOM_HALF, bottom: -0.6, height: top + PAD_TOP + HEADROOM + 0.6 });
  const lastLevel = pads[pads.length - 1].level;
  const resumeLevel = Math.min(lastLevel, Math.max(1, Math.floor(fromLevel) || 1));
  const start = pads.find((pad) => pad.role !== "pad" && pad.level === resumeLevel) ?? pads[0];
  for (const pad of pads) {
    if (pad.button && pad.level <= resumeLevel) pad.button.light();
    hooks.onAdd?.(pad);
  }
  // The sea. The room's floor catches every fall well above it.
  const lava = { y: LAVA_Y };

  return {
    pads,
    /** The old course's rainbow stairs. Bots still ask for them. */
    flights: [],
    start,
    lava,
    lastLevel,
    room,
    restoreStairs() {},
    setDifficulty() {},
    hazardHit() {
      return null;
    },
    lavaBurn() {
      return false;
    },
    /** `time` is the wall clock, so online players see the dumplings turned the same way. */
    update(time, dt, { standing }) {
      for (const pad of pads) {
        if (pad.twirl) {
          pad.twirl.angle = time * pad.twirl.rate + pad.twirl.phase;
          pad.twirl.drift = time * TWIRL_DRIFT * Math.sign(pad.twirl.rate);
          Quaternion.RotationYawPitchRollToRef(pad.meshYaw + pad.twirl.angle, 0, 0, pad.mesh.rotationQuaternion);
        }
        pad.loaded = pad === standing;
        stepSquish(pad, dt);
        if (pad.ring) pad.ring.rotation.y += dt * 0.35;
        pad.button?.update(dt);
      }
    },
    findPad(foot, tolerance = 1.05) {
      let best = null;
      let bestDy = tolerance;
      for (const pad of pads) {
        if (!contains(pad, foot.x - pad.mesh.position.x, foot.z - pad.mesh.position.z)) continue;
        const dy = Math.abs(foot.y - (pad.mesh.position.y + pad.thickness));
        if (dy <= bestDy) {
          best = pad;
          bestDy = dy;
        }
      }
      return best;
    },
    standOn(pad, footOffset) {
      return new Vector3(
        pad.mesh.position.x,
        pad.mesh.position.y + pad.thickness + footOffset + 0.06,
        pad.mesh.position.z,
      );
    },
  };
}

function buildPad(scene, { index, spec, spot }) {
  const pad = createPad(scene, spec);
  pad.index = index;
  pad.level = Math.floor(index / PADS_PER_LEVEL) + 1;
  pad.homeX = spot.x;
  pad.homeY = spot.y;
  pad.homeZ = spot.z;
  pad.heading = spot.heading;
  pad.meshYaw = spot.meshYaw;
  pad.mesh.position.set(spot.x, spot.y, spot.z);
  pad.mesh.rotationQuaternion = Quaternion.RotationYawPitchRoll(spot.meshYaw, 0, 0);
  if (spec.twirl) pad.twirl = { ...spec.twirl, angle: spec.twirl.phase, drift: 0 };
  if (spec.props) pad.props = spec.props;
  addMarker(scene, pad);
  addBody(scene, pad);
  if (spec.button) pad.button = createButton(scene, pad, { radius: BUTTON_RADIUS });
  return pad;
}

export function discardPad(pad) {
  pad.removed = true;
  pad.body.shape?.dispose();
  pad.body.dispose();
  const manager = pad.mesh.morphTargetManager;
  pad.mesh.morphTargetManager = null;
  manager?.dispose?.();
  if (pad.mesh.material instanceof MultiMaterial) pad.mesh.material.dispose();
  pad.mesh.dispose();
  for (const item of pad.owned) item.dispose();
}

/**
 * A squishy on its own, off the course, like the big ones stuck to the prison wall. It squishes
 * and crunches like a course pad; call `stepSquish` on it every frame and `discardPad` when done.
 */
export function createSquishy(scene, spec, x, y, z, yaw = 0) {
  const pad = createPad(scene, spec);
  pad.mesh.position.set(x, y, z);
  pad.mesh.rotationQuaternion = Quaternion.RotationYawPitchRoll(yaw, 0, 0);
  pad.meshYaw = yaw;
  addBody(scene, pad);
  return pad;
}

export function contains(pad, dx, dz) {
  const footprint = pad.solid ?? pad.footprint;
  const yaw = pad.meshYaw ?? 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (footprint.type === "circle") {
    const x = lx - (footprint.cx ?? 0);
    const z = lz - (footprint.cz ?? 0);
    return x * x + z * z <= footprint.r * footprint.r;
  }
  const x = lx - (footprint.cx ?? 0);
  const z = lz - (footprint.cz ?? 0);
  return Math.abs(x) <= footprint.hx && Math.abs(z) <= footprint.hz;
}

function createPad(scene, spec) {
  const food = buildFood(scene, spec);
  const { mesh } = food;
  mesh.receiveShadows = true;
  mesh.isPickable = true;
  mesh.metadata = { blocksCamera: true };
  const target = addSquishMorph(scene, mesh, food);
  food.rigid?.(mesh);
  const walkRadius =
    food.footprint.type === "circle" ? food.footprint.r : Math.min(food.footprint.hx, food.footprint.hz);
  // Under 1 for the platforms, so a landing only nudges them.
  const give = spec.give ?? food.squish?.give ?? 1;
  const pad = {
    id: spec.id,
    kind: spec.kind,
    role: spec.role,
    food: spec.food,
    row: spec.row ?? 0,
    wax: null,
    mesh,
    target,
    colliderDepth: PAD_THICKNESS * 0.82,
    owned: [],
    hazards: [],
    thickness: PAD_THICKNESS,
    footprint: food.footprint,
    solid: food.solid,
    hull: food.hull,
    walkRadius,
    radius: spec.radius ?? DUMPLING_RADIUS,
    height: food.top - food.bottom,
    squish: 0,
    squishV: 0,
    loaded: false,
    spring: { ...SPRING, ...food.squish },
    gel: Boolean(food.squish),
    get sink() {
      return this.height * this.spring.depth * this.squish;
    },
    kick(amount) {
      const amp = Math.max(0.12, Math.min(0.9, amount));
      this.squishV += amp * 9.5 * give;
    },
  };
  if (spec.wax && food.shell) pad.wax = addWax(scene, pad, food.shell, { color: spec.wax, seed: spec.seed });
  if (spec.food === "floor") layKeys(scene, pad, spec, food);
  return pad;
}

/**
 * The morph squashes toward the base and bulges sideways. Every merged part
 * (face, leaves, label) goes through the same function, so it stays stuck on.
 */
function addSquishMorph(scene, mesh, food) {
  const rest = mesh.getVerticesData(VertexBuffer.PositionKind);
  const { bottom, top } = food;
  const height = top - bottom;
  const { bx, bz, from } = food.deform;
  const depth = food.squish?.depth ?? SPRING.depth;
  const squished = new Float32Array(rest.length);
  for (let i = 0; i < rest.length; i += 3) {
    const y = rest[i + 1];
    const t = Math.min(1, Math.max(0, (y - bottom) / height));
    const above = Math.min(1, Math.max(0, (t - from) / (1 - from)));
    const bulge = Math.sin(Math.PI * (0.18 + 0.64 * above)) * (from > 0 ? Math.min(1, above * 3) : 1);
    squished[i] = rest[i] * (1 + bx * bulge);
    squished[i + 1] = bottom + (y - bottom) * (1 - depth);
    squished[i + 2] = rest[i + 2] * (1 + bz * bulge);
  }
  const normals = new Float32Array(squished.length);
  VertexData.ComputeNormals(squished, mesh.getIndices(), normals);
  const target = new MorphTarget("squish", 0, scene);
  target.setPositions(squished);
  target.setNormals(normals);
  const manager = new MorphTargetManager(scene);
  manager.addTarget(target);
  manager.numMaxInfluencers = 1;
  mesh.morphTargetManager = manager;
  mesh.refreshBoundingInfo();
  return target;
}

function hullShape(scene, name, points) {
  const mesh = new Mesh(name, scene);
  mesh.isVisible = false;
  mesh.isPickable = false;
  const data = new VertexData();
  data.positions = points;
  data.indices = [0, 1, 2];
  data.applyToMesh(mesh);
  const shape = new PhysicsShapeConvexHull(mesh, scene);
  mesh.dispose();
  return shape;
}

function addBody(scene, pad) {
  // The collider is a fixed shape. Neither the morph nor a dumpling's turning changes it.
  const top = pad.thickness;
  const height = pad.colliderDepth;
  const print = pad.solid ?? pad.footprint;
  let shape;
  if (pad.hull?.length) {
    shape = hullShape(scene, `${pad.id}-hull`, pad.hull);
  } else if (print.type === "circle") {
    shape = new PhysicsShapeCylinder(new Vector3(0, top - height, 0), new Vector3(0, top, 0), print.r, scene);
  } else {
    shape = new PhysicsShapeBox(
      new Vector3(print.cx ?? 0, top - height / 2, print.cz ?? 0),
      Quaternion.Identity(),
      new Vector3(print.hx * 2, height, print.hz * 2),
      scene,
    );
  }
  shape.material = { friction: 0.85, restitution: 0 };
  pad.mesh.computeWorldMatrix(true);
  const body = new PhysicsBody(pad.mesh, PhysicsMotionType.STATIC, false, scene);
  body.shape = shape;
  body.setMassProperties({ mass: 0 });
  body.disablePreStep = true;
  pad.body = body;
}

function addMarker(scene, pad) {
  if (pad.role !== "checkpoint" && pad.role !== "start") return;
  const gold = shared(scene, "marker", () => {
    const material = new StandardMaterial("marker", scene);
    material.emissiveColor = new Color3(1, 0.78, 0.28);
    material.diffuseColor = new Color3(1, 0.82, 0.4);
    material.specularColor = Color3.Black();
    return material;
  });
  // A checkpoint with a giant button doesn't need the ring as well.
  if (pad.role === "checkpoint" && !pad.button && !pad.props) {
    const ring = MeshBuilder.CreateTorus(
      `${pad.id}-ring`,
      { diameter: pad.walkRadius * 2.15, thickness: 0.05, tessellation: 28 },
      scene,
    );
    ring.parent = pad.mesh;
    ring.position.y = pad.thickness + 0.12;
    ring.rotation.x = Math.PI / 2;
    ring.material = gold;
    ring.isPickable = false;
    pad.ring = ring;
  }
  const pole = MeshBuilder.CreateCylinder(`${pad.id}-pole`, { height: 1.5, diameter: 0.055 }, scene);
  pole.parent = pad.mesh;
  const [poleX, poleZ] = pad.props?.pole ?? [pad.walkRadius * 0.75, 0.5];
  pole.position.set(poleX, pad.thickness + 0.65, poleZ);
  pole.material = gold;
  pole.isPickable = false;

  const label = new DynamicTexture(`${pad.id}-flagTex`, { width: 256, height: 128 }, scene, true);
  const ctx = label.getContext();
  ctx.fillStyle = "#ffcf4a";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#5a2a10";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 84px Arial Black, Arial, sans-serif";
  ctx.fillText(String(pad.level), 128, 70);
  label.update();
  const flagMat = new StandardMaterial(`${pad.id}-flagMat`, scene);
  flagMat.diffuseTexture = label;
  flagMat.emissiveColor = new Color3(0.45, 0.35, 0.15);
  flagMat.specularColor = Color3.Black();
  flagMat.backFaceCulling = false;
  const flag = MeshBuilder.CreatePlane(`${pad.id}-flag`, { width: 0.62, height: 0.31 }, scene);
  flag.parent = pad.mesh;
  flag.position.set(poleX + 0.34, pad.thickness + 1.22, poleZ);
  flag.material = flagMat;
  flag.isPickable = false;
  pad.owned.push(flagMat, label);
}

export function stepSquish(pad, dt) {
  const { stiffness, damping, depth } = pad.spring ?? SPRING;
  const rest = pad.loaded ? (pad.spring?.rest ?? SPRING.rest) : 0;
  if (Math.abs(pad.squish - rest) < 0.002 && Math.abs(pad.squishV) < 0.01) {
    pad.squish = rest;
    pad.squishV = 0;
    if (pad.target.influence !== rest) pad.target.influence = rest;
    pad.wax?.squash(rest * depth);
    sinkKeys(pad);
    return;
  }
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    pad.squishV += (-stiffness * (pad.squish - rest) - damping * pad.squishV) * h;
    pad.squish += pad.squishV * h;
  }
  if (pad.squish > 0.92) {
    pad.squish = 0.92;
    pad.squishV = Math.min(0, pad.squishV);
  }
  if (pad.squish < -0.32) {
    pad.squish = -0.32;
    pad.squishV = Math.max(0, pad.squishV);
  }
  pad.target.influence = pad.squish;
  pad.wax?.squash(pad.squish * depth);
  sinkKeys(pad);
}
