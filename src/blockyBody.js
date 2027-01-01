import { Mesh, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import { smoothstep } from "./geometry.js";

// The box torso round the hip joint, before a build stretches it: half width and depth, bottom and top.
const TORSO_HW = 0.148;
const TORSO_HD = 0.084;
const TORSO_BOTTOM = -0.108;
const TORSO_TOP = 0.428;
const TORSO_R = 0.02;
const TORSO_BEVEL = 0.014;
// Arm and leg boxes across, as wide as the torso makes them whatever the build's limb thickness.
const ARM_HW = 0.07;
const ARM_HD = 0.072;
const LEG_HW = 0.074;
const LEG_HD = 0.076;
const DOLL_LEG_HW = 0.079;
const DOLL_LEG_HD = 0.082;
const LIMB_R = 0.018;
// The arm box starts this far above its shoulder pivot, level with the top of the torso.
const ARM_TOP = 0.058;
// Negative so the arm tucks into the torso and the shoulder stays closed.
const ARM_GAP = -0.008;
const JOINT = 0.014;
const NECK_HW = 0.05;
const NECK_HD = 0.046;
const NECK_TOP = 0.078;
// Down the arm from the shoulder pivot: end of the sleeve, the wrist, and the bottom of the hand.
const SLEEVE_END = -0.25;
const WRIST = -0.43;
const FIST = -0.535;
const SHOE_H = 0.08;
const SOLE_H = 0.022;
const SOCK_H = 0.092;
const SHORT_DROP = -0.042;
const BLOCKY_SHORT_DROP = -0.128;
const WAIST_BOTTOM = -0.104;
const CORNER_STEPS = 4;
const BEVEL_STEPS = 4;
// Hair lies on a box instead of a rounded chest.
const BOX_POWER = 12;

/**
 * Classic blocky body: a box torso and box arms and legs with softly rounded edges, worn on the
 * same pivots and knees as the smooth body so every animation still works. The torso pieces hang
 * from the smooth body's own torso meshes, so they show and hide with the outfit; `fit` swaps the
 * body in or out and returns where worn things go, and `dress` copies the outfit's materials.
 */
export function buildBlockyBody(scene, { frame, arms, legs, torso, overlay, skirt, waist, midriff, beltStrap, buckle, necklace, hipCloth, held, neck: neckMesh, keep, hipY, beltY, neckRadius }) {
  const own = [];
  const block = (name, parent, rows, options) => {
    const mesh = new Mesh(name, scene);
    mesh.parent = parent;
    shell(mesh, rows, options);
    mesh.setEnabled(false);
    own.push(mesh);
    return mesh;
  };
  const box = boxRows;
  const open = { top: "open", bottom: "open" };

  const torsoBox = block("blockyTorso", frame, box(TORSO_TOP, TORSO_BOTTOM, TORSO_HW, TORSO_HD, TORSO_R), {
    top: "round",
    bottom: "round",
    bevel: TORSO_BEVEL,
    u: 1.5,
    v: 0.48,
  });
  const panel = new Mesh("blockyOverlay", scene);
  panel.parent = frame;
  frontPanel(panel, TORSO_HW, TORSO_HD, TORSO_R, -0.03, TORSO_TOP - TORSO_BEVEL, 0.0015);
  panel.setEnabled(false);
  own.push(panel);
  const neckBox = block("blockyNeck", frame, box(TORSO_TOP + NECK_TOP, TORSO_TOP - 0.012, NECK_HW, NECK_HD, 0.012), {
    top: "round",
    bottom: "flat",
    bevel: 0.01,
  });

  // Flares out over the thighs like the smooth skirt, rounder at the hem.
  const skirtRows = [];
  for (let j = 0; j <= 14; j += 1) {
    const y = 0.13 - (0.4 * j) / 14;
    const grow = 0.008 + 0.12 * smoothstep(0.04, -0.27, y) ** 1.2;
    skirtRows.push({ y, hw: TORSO_HW + grow, hd: TORSO_HD + grow, r: TORSO_R + grow * 0.8 });
  }
  const skirtBox = block("blockySkirt", skirt, skirtRows, { ...open, u: 1, v: 0.48, doubleSided: true });
  const waistBox = block("blockyWaist", waist, bandRows(WAIST_BOTTOM, 0.1, 0.004), open);
  let cutKey = "";
  const midriffBox = block("blockyMidriff", midriff, bandRows(0.07, 0.155, 0.0032), { ...open, u: 1, v: 1 });
  const beltBox = block("blockyBelt", beltStrap, bandRows(beltY - 0.022, beltY + 0.022, 0.005), { ...open, u: 6, v: 1 });
  const buckleBox = buckle.clone("blockyBuckle", beltBox);
  buckleBox.position.set(0, beltY, TORSO_HD + 0.009);
  buckleBox.setEnabled(false);
  own.push(buckleBox, ...buckleBox.getChildMeshes());

  const armBoxes = arms.map((arm) => [
    block(`${arm.pivot.name}Block0`, arm.pivot, box(ARM_TOP, SLEEVE_END, ARM_HW, ARM_HD, LIMB_R), { top: "round", bevel: 0.016 }),
    block(`${arm.pivot.name}Block1`, arm.pivot, box(SLEEVE_END + JOINT, WRIST, ARM_HW, ARM_HD, LIMB_R), {}),
    block(`${arm.pivot.name}Block2`, arm.pivot, box(WRIST + JOINT, FIST, ARM_HW * 0.98, ARM_HD * 0.98, LIMB_R), { bottom: "round", bevel: 0.014 }),
  ]);
  // The thigh reaches up into the pelvis and the shin starts inside the thigh, so sitting and walking keep the joints closed.
  const knee = -legs[0].bend.position.y;
  const sole = hipY - knee;
  const legBoxes = legs.map((leg) => {
    const shoe = block(`${leg.pivot.name}Block2`, leg.bend, box(SHOE_H - sole, SOLE_H - sole, LEG_HW * 1.04, LEG_HD * 1.08, LIMB_R), { top: "flat", bottom: "flat" });
    shoe.position.z = 0.014;
    const shoeSole = block(`${leg.pivot.name}BlockSole`, leg.bend, box(SOLE_H - sole, -sole, LEG_HW * 1.055, LEG_HD * 1.1, LIMB_R), { bottom: "round", bevel: 0.01 });
    shoeSole.position.z = 0.014;
    const sock = block(`${leg.pivot.name}BlockSock`, leg.bend, box(SHOE_H + SOCK_H - sole, SHOE_H - sole - 0.006, LEG_HW * 1.03, LEG_HD * 1.03, LIMB_R), { top: "flat", bottom: "open" });
    const shortBand = block(`${leg.pivot.name}BlockShort`, leg.pivot, box(0.05, BLOCKY_SHORT_DROP, LEG_HW * 1.04, LEG_HD * 1.04, LIMB_R), { top: "round", bottom: "flat", bevel: 0.008 });
    const shortCuff = block(`${leg.pivot.name}BlockShortCuff`, leg.pivot, box(BLOCKY_SHORT_DROP + 0.032, BLOCKY_SHORT_DROP - 0.008, LEG_HW * 1.08, LEG_HD * 1.08, LIMB_R), { top: "round", bottom: "flat", bevel: 0.005 });
    return {
      thigh: block(`${leg.pivot.name}Block0`, leg.pivot, box(0.1, -knee, LEG_HW, LEG_HD, LIMB_R), { top: "flat", bevel: 0.012 }),
      shin: block(`${leg.pivot.name}Block1`, leg.bend, box(0.048, SHOE_H - sole - 0.004, LEG_HW * 0.994, LEG_HD * 0.994, LIMB_R), {}),
      shoe,
      shoeSole,
      sock,
      shortBand,
      shortCuff,
    };
  });
  const armMeshes = armBoxes.flat();
  const legMeshes = legBoxes.flatMap((entry) => [entry.thigh, entry.shin, entry.shoe, entry.shoeSole, entry.sock, entry.shortBand, entry.shortCuff]);
  const torsoMeshes = own.filter((mesh) => !armMeshes.includes(mesh) && !legMeshes.includes(mesh));

  const owned = new Set(own);
  const expand = (meshes) => meshes.flatMap((mesh) => [mesh, ...mesh.getChildMeshes()]).filter((mesh) => !owned.has(mesh));
  const smoothTorso = () => expand([torso, overlay, skirt, waist, midriff, beltStrap, buckle, ...arms.flatMap((arm) => arm.parts)]);
  const smoothLegs = () => expand(legs.flatMap((leg) => leg.parts));
  const smooth = () => [...smoothTorso(), ...smoothLegs()];

  // Bands, cuffs, and mitts round an arm or leg are widened to wrap its box, and charms on them moved out.
  const homes = new Map();
  const spread = new Set();
  const limbsOf = () => [
    ...arms.map((arm) => ({ node: arm.pivot, hw: ARM_HW, hd: ARM_HD })),
    ...legs.flatMap((leg) => [
      { node: leg.pivot, hw: LEG_HW, hd: LEG_HD },
      { node: leg.bend, hw: LEG_HW, hd: LEG_HD },
    ]),
  ];
  const wrapExtras = (sx, sz) => {
    const skip = new Set([...own, ...smooth(), ...legs.map((leg) => leg.bend), ...keep]);
    for (const limb of limbsOf()) {
      // The box's rounded corners, and an oval through them that clears the whole box.
      const cornerX = limb.hw * sx - LIMB_R * (1 - Math.SQRT1_2);
      const cornerZ = limb.hd * sz - LIMB_R * (1 - Math.SQRT1_2);
      const reach = Math.hypot(cornerX, cornerZ);
      for (const child of limb.node.getChildren()) {
        if (skip.has(child)) continue;
        const meshes = child instanceof Mesh ? [child, ...child.getChildMeshes()] : child.getChildMeshes();
        for (const mesh of meshes) {
          if (skip.has(mesh) || meshes.includes(mesh.parent)) continue;
          let home = homes.get(mesh);
          if (!home) {
            home = { position: mesh.position.clone(), scaling: mesh.scaling.clone(), ...measure(mesh, limb.node) };
            homes.set(mesh, home);
          }
          spread.add(mesh);
          if (home.ring) {
            const kx = Math.max(1, (cornerX * Math.SQRT2 + 0.008) / home.halfX);
            const kz = Math.max(1, (cornerZ * Math.SQRT2 + 0.008) / home.halfZ);
            mesh.position.set(home.position.x * kx, home.position.y, home.position.z * kz);
            mesh.scaling.set(home.scaling.x * kx, home.scaling.y, home.scaling.z * kz);
          } else {
            const k = home.center > 0.001 ? Math.max(1, (reach + 0.004) / home.center) : 1;
            mesh.position.set(home.position.x * k, home.position.y, home.position.z * k);
          }
        }
      }
    }
  };
  const unwrapExtras = () => {
    for (const mesh of spread) {
      const home = homes.get(mesh);
      mesh.position.copyFrom(home.position);
      mesh.scaling.copyFrom(home.scaling);
    }
    spread.clear();
  };
  const hipClothHome = hipCloth.position.clone();
  const heldHome = held.position.clone();
  let mode = "none";
  let lastShortDrop = SHORT_DROP;
  let lastSx = 1;
  let lastSz = 1;
  let lastLegMulX = 1;
  let lastLegMulZ = 1;

  return {
    meshes: own,
    get on() {
      return mode !== "none";
    },
    get mode() {
      return mode;
    },
    /**
     * Wears the classic blocky body (`"blocky"`), the Roblox-style slim-torso + chunky-blocky-legs
     * body (`"doll"`), or puts the smooth body back (`"none"` / falsy) and returns `human` unchanged.
     */
    fit(next, build, human) {
      mode = next === true || next === "blocky" ? "blocky" : next === "doll" ? "doll" : "none";
      const full = mode === "blocky";
      const legsOn = mode === "blocky" || mode === "doll";
      for (const mesh of torsoMeshes) mesh.setEnabled(full);
      for (const mesh of armMeshes) mesh.setEnabled(full);
      for (const entry of legBoxes) {
        entry.thigh.setEnabled(legsOn);
        entry.shin.setEnabled(legsOn);
        entry.shoe.setEnabled(legsOn);
        entry.shoeSole.setEnabled(legsOn);
        entry.sock.setEnabled(false);
        entry.shortBand.setEnabled(false);
        entry.shortCuff.setEnabled(false);
      }
      for (const mesh of smoothTorso()) mesh.isVisible = !full;
      for (const mesh of smoothLegs()) mesh.isVisible = !legsOn;
      if (neckMesh) neckMesh.isVisible = !full;
      if (!legsOn) {
        unwrapExtras();
        hipCloth.position.copyFrom(hipClothHome);
        held.position.copyFrom(heldHome);
        return human;
      }
      const sx = build.width / build.limb;
      const sz = build.depth / build.limb;
      lastSx = sx;
      lastSz = sz;
      lastLegMulX = mode === "doll" ? DOLL_LEG_HW / LEG_HW : 1;
      lastLegMulZ = mode === "doll" ? DOLL_LEG_HD / LEG_HD : 1;
      for (const mesh of armMeshes) mesh.scaling.set(sx, 1, sz);
      for (const mesh of legMeshes) mesh.scaling.set(sx * lastLegMulX, 1, sz * lastLegMulZ);
      if (mode === "doll") {
        for (const leg of legs) {
          leg.pivot.position.x = leg.side * 0.082 * build.width;
        }
        unwrapExtras();
        // Wrap only leg extras so smooth arms keep their normal sleeves/bracelets.
        const skip = new Set([...own, ...smooth(), ...legs.map((leg) => leg.bend), ...keep]);
        const lhw = DOLL_LEG_HW * sx;
        const lhd = DOLL_LEG_HD * sz;
        for (const leg of legs) {
          for (const node of [leg.pivot, leg.bend]) {
            const cornerX = lhw - LIMB_R * (1 - Math.SQRT1_2);
            const cornerZ = lhd - LIMB_R * (1 - Math.SQRT1_2);
            const reach = Math.hypot(cornerX, cornerZ);
            for (const child of node.getChildren()) {
              if (skip.has(child)) continue;
              const meshes = child instanceof Mesh ? [child, ...child.getChildMeshes()] : child.getChildMeshes();
              for (const mesh of meshes) {
                if (skip.has(mesh) || meshes.includes(mesh.parent)) continue;
                let home = homes.get(mesh);
                if (!home) {
                  home = { position: mesh.position.clone(), scaling: mesh.scaling.clone(), ...measure(mesh, node) };
                  homes.set(mesh, home);
                }
                spread.add(mesh);
                if (home.ring) {
                  const kx = Math.max(1, (cornerX * Math.SQRT2 + 0.008) / home.halfX);
                  const kz = Math.max(1, (cornerZ * Math.SQRT2 + 0.008) / home.halfZ);
                  mesh.position.set(home.position.x * kx, home.position.y, home.position.z * kz);
                  mesh.scaling.set(home.scaling.x * kx, home.scaling.y, home.scaling.z * kz);
                } else {
                  const k = home.center > 0.001 ? Math.max(1, (reach + 0.004) / home.center) : 1;
                  mesh.position.set(home.position.x * k, home.position.y, home.position.z * k);
                }
              }
            }
          }
        }
        hipCloth.position.set(-(lhw + 0.006), hipClothHome.y, lhd + 0.006);
        held.position.copyFrom(heldHome);
        return {
          ...human,
          hipHalfWidth: (0.082 + DOLL_LEG_HW) * build.width,
          hipDepth: DOLL_LEG_HD * build.depth,
        };
      }
      for (const arm of arms) {
        arm.pivot.position.set(arm.side * (TORSO_HW + ARM_HW + ARM_GAP) * build.width, hipY + TORSO_TOP * build.torso - ARM_TOP * build.arms, 0);
      }
      unwrapExtras();
      wrapExtras(sx, sz);
      hipCloth.position.set(-(LEG_HW * sx + 0.006), hipClothHome.y, LEG_HD * sz + 0.006);
      held.position.set(heldHome.x, heldHome.y, heldHome.z + ARM_HD * sz - 0.035);

      const top = hipY + TORSO_TOP * build.torso;
      const neck = top + 0.028 * build.torso;
      const ring = Math.max(neckRadius * build.limb, NECK_HW * build.width * 0.9);
      const neckBand = top + NECK_TOP * build.torso;
      const section = (y) => {
        if (y > neckBand) return { halfWidth: ring, front: ring, back: ring };
        if (y > top + 0.001) return { halfWidth: NECK_HW * build.width, front: NECK_HD * build.depth, back: NECK_HD * build.depth };
        return { halfWidth: TORSO_HW * build.width, front: TORSO_HD * build.depth, back: TORSO_HD * build.depth };
      };
      const pendantY = neck - 0.075 * build.torso;
      necklace.fit(neck + 0.004 * build.torso, ring, pendantY, section(pendantY).front);
      return {
        ...human,
        top: top - 0.03 * build.torso,
        neck,
        neckRadius: ring,
        hipHalfWidth: TORSO_HW * build.width,
        hipDepth: TORSO_HD * build.depth,
        section,
        power: BOX_POWER,
        band(mesh, from, to, grow) {
          band(mesh, from, to, grow, 6, 1);
          mesh.position.set(0, hipY, 0);
          mesh.scaling.copyFrom(frame.scaling);
        },
      };
    },
    /** Dresses the blocky body (or blocky legs in `"doll"` mode) in what the smooth body wears now. */
    dress(outfit, extras = {}) {
      if (mode === "none") return;
      if (mode === "blocky") {
        torsoBox.material = torso.material;
        panel.material = overlay.material;
        skirtBox.material = skirt.material;
        midriffBox.material = midriff.material;
        beltBox.material = beltStrap.material;
        if (neckMesh) neckBox.material = neckMesh.material;
        // Same hem as the smooth body. A long top meets the pants at the waist; a crop leaves skin between.
        const shirtHem = outfit.crop ? (outfit.cropTo ?? 0.2) : 0.07;
        const pantsTop = outfit.crop ? Math.min(outfit.cropFrom ?? 0, shirtHem - 0.05) : shirtHem;
        const hemKey = `${shirtHem}|${pantsTop}`;
        if (hemKey !== cutKey) {
          cutKey = hemKey;
          shell(torsoBox, boxRows(TORSO_TOP, shirtHem, TORSO_HW, TORSO_HD, TORSO_R), {
            top: "round",
            bottom: "open",
            bevel: TORSO_BEVEL,
            u: 1.5,
            v: 0.48,
          });
          frontPanel(panel, TORSO_HW, TORSO_HD, TORSO_R, shirtHem, TORSO_TOP - TORSO_BEVEL, 0.0015);
          // Pants cover the hips and tuck a little under a long top so the seam doesn't open.
          shell(waistBox, bandRows(WAIST_BOTTOM, pantsTop + (outfit.crop ? 0 : 0.012), 0.004), { ...open, u: 1.5, v: 0.48 });
          if (shirtHem - pantsTop > 0.03) shell(midriffBox, bandRows(pantsTop, shirtHem, 0.005), { ...open, u: 1, v: 1 });
        }
        waistBox.material = waist.material;
        arms.forEach((arm, i) => armBoxes[i].forEach((mesh, k) => (mesh.material = arm.parts[k].material)));
      }
      const baggy = mode === "doll" && Boolean(outfit.baggy) ? 1.1 : 1;
      for (const mesh of legMeshes) mesh.scaling.set(lastSx * lastLegMulX * baggy, 1, lastSz * lastLegMulZ * baggy);
      const fallbackDrop = mode === "blocky" ? BLOCKY_SHORT_DROP : SHORT_DROP;
      const { shortMat = null, shortDrop = fallbackDrop, cuffMat = null, sockMat = null, soleMat = null } = extras;
      const drop = shortDrop ?? fallbackDrop;
      const dropChanged = Boolean(shortMat) && !outfit.skirt && drop !== lastShortDrop;
      if (dropChanged) lastShortDrop = drop;
      legs.forEach((leg, i) => {
        const entry = legBoxes[i];
        entry.thigh.material = leg.parts[0].material;
        entry.shin.material = leg.parts[1].material;
        entry.shoe.material = leg.parts[2].material;
        entry.shoeSole.material = soleMat ?? leg.parts[3]?.material ?? leg.parts[2].material;
        const hasShort = Boolean(shortMat) && !outfit.skirt;
        entry.shortBand.setEnabled(hasShort);
        if (hasShort) {
          if (dropChanged) {
            shell(entry.shortBand, box(0.05, drop, LEG_HW * 1.04, LEG_HD * 1.04, LIMB_R), { top: "round", bottom: "flat", bevel: 0.008 });
            shell(entry.shortCuff, box(drop + 0.032, drop - 0.008, LEG_HW * 1.08, LEG_HD * 1.08, LIMB_R), { top: "round", bottom: "flat", bevel: 0.005 });
          }
          entry.shortBand.material = shortMat;
        }
        const hasCuff = hasShort && Boolean(cuffMat);
        entry.shortCuff.setEnabled(hasCuff);
        if (hasCuff) entry.shortCuff.material = cuffMat;
        const hasSock = Boolean(sockMat);
        entry.sock.setEnabled(hasSock);
        if (hasSock) entry.sock.material = sockMat;
      });
    },
  };
}

/** A band round the box torso from `from` to `to` above the hip joint, `grow` out from it. */
function band(mesh, from, to, grow, u, v) {
  shell(mesh, bandRows(from, to, grow), { top: "open", bottom: "open", u, v });
}

function bandRows(from, to, grow) {
  return boxRows(to, from, TORSO_HW + grow, TORSO_HD + grow, TORSO_R + grow);
}

function boxRows(top, bottom, hw, hd, r) {
  return [
    { y: top, hw, hd, r },
    { y: bottom, hw, hd, r },
  ];
}

/**
 * Where `mesh` sits round the middle of `limb`, in the limb's own space: whether it wraps right
 * round it (a ring), how far it reaches across and front to back, and how far out its middle is.
 */
function measure(mesh, limb) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  if (!positions) return { ring: false, halfX: 1, halfZ: 1, center: 0 };
  const toLimb = mesh.computeWorldMatrix(true).multiply(limb.computeWorldMatrix(true).clone().invert());
  const at = new Vector3();
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    Vector3.TransformCoordinatesFromFloatsToRef(positions[i], positions[i + 1], positions[i + 2], toLimb, at);
    minX = Math.min(minX, at.x);
    maxX = Math.max(maxX, at.x);
    minZ = Math.min(minZ, at.z);
    maxZ = Math.max(maxZ, at.z);
  }
  return {
    ring: minX < -0.005 && maxX > 0.005 && minZ < -0.005 && maxZ > 0.005,
    halfX: Math.max(-minX, maxX, 0.001),
    halfZ: Math.max(-minZ, maxZ, 0.001),
    center: Math.hypot((minX + maxX) / 2, (minZ + maxZ) / 2),
  };
}

/**
 * A rounded rectangle `hw` by `hd` with corners of radius `r`: from the back, out past +x, across
 * the front, and back by -x (like the smooth torso, so prints read the right way). Always the same
 * number of points, so rings of any size join up.
 */
function ringPoints(hw, hd, r) {
  const radius = Math.max(0, Math.min(r, hw, hd));
  const cx = hw - radius;
  const cz = hd - radius;
  const points = [[0, -hd]];
  const arc = (ox, oz, from) => {
    for (let k = 0; k <= CORNER_STEPS; k += 1) {
      const a = from + (k / CORNER_STEPS) * (Math.PI / 2);
      points.push([ox + radius * Math.cos(a), oz + radius * Math.sin(a)]);
    }
  };
  arc(cx, -cz, -Math.PI / 2);
  arc(cx, cz, 0);
  points.push([0, hd]);
  arc(-cx, cz, Math.PI / 2);
  arc(-cx, -cz, Math.PI);
  points.push([0, -hd]);
  return points;
}

/**
 * Builds `mesh` as a rounded box through `rows` ({ y, hw, hd, r }, any order). Each end is
 * "flat", "round" (edges bevelled by `bevel`), or "open". `u` texture tiles go round it, and one
 * tile per `v` of height.
 */
function shell(mesh, rows, { top = "flat", bottom = "flat", bevel = 0, u = 1, v = 0.5, doubleSided = false }) {
  if (rows.length < 2) return;
  const walls = rows.map((row) => ({ ...row })).sort((a, b) => b.y - a.y);
  if (top === "round") {
    const first = walls[0];
    first.y -= bevel;
    const cap = [];
    for (let k = BEVEL_STEPS; k >= 1; k -= 1) {
      const a = (k / BEVEL_STEPS) * (Math.PI / 2);
      const inset = bevel * (1 - Math.cos(a));
      cap.push({ y: first.y + bevel * Math.sin(a), hw: first.hw - inset, hd: first.hd - inset, r: Math.max(0, first.r - inset) });
    }
    walls.unshift(...cap);
  }
  if (bottom === "round") {
    const last = walls[walls.length - 1];
    last.y += bevel;
    for (let k = 1; k <= BEVEL_STEPS; k += 1) {
      const a = (k / BEVEL_STEPS) * (Math.PI / 2);
      const inset = bevel * (1 - Math.cos(a));
      walls.push({ y: last.y - bevel * Math.sin(a), hw: last.hw - inset, hd: last.hd - inset, r: Math.max(0, last.r - inset) });
    }
  }
  const base = walls[walls.length - 1].y;
  const positions = [];
  const uvs = [];
  const indices = [];
  const count = ringPoints(1, 1, 0.5).length;
  const pushRing = (row, planar) => {
    const points = ringPoints(row.hw, row.hd, row.r);
    const lengths = [0];
    for (let i = 1; i < points.length; i += 1) {
      lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    const total = lengths[lengths.length - 1] || 1;
    points.forEach(([x, z], i) => {
      positions.push(x, row.y, z);
      uvs.push(planar ? x / v + 0.5 : (lengths[i] / total) * u, planar ? z / v + 0.5 : (row.y - base) / v);
    });
  };
  for (const row of walls) pushRing(row, false);
  for (let j = 0; j < walls.length - 1; j += 1) {
    for (let i = 0; i < count - 1; i += 1) {
      const a = j * count + i;
      indices.push(a, a + 1, a + count, a + 1, a + count + 1, a + count);
    }
  }
  const groups = [{ start: 0, end: indices.length, outward: (x, y, z) => [x, 0, z] }];
  const cap = (row, up) => {
    const start = positions.length / 3;
    pushRing(row, true);
    positions.push(0, row.y, 0);
    uvs.push(0.5, 0.5);
    const from = indices.length;
    for (let i = 0; i < count - 1; i += 1) indices.push(start + count, start + i, start + i + 1);
    groups.push({ start: from, end: indices.length, outward: () => [0, up, 0] });
  };
  if (top !== "open") cap(walls[0], 1);
  if (bottom !== "open") cap(walls[walls.length - 1], -1);
  const normals = orient(positions, indices, groups);
  const data = new VertexData();
  if (doubleSided) {
    const half = positions.length / 3;
    data.positions = [...positions, ...positions];
    data.normals = [...normals, ...Array.from(normals, (n) => -n)];
    data.uvs = [...uvs, ...uvs];
    const inside = [];
    for (let t = 0; t < indices.length; t += 3) inside.push(indices[t] + half, indices[t + 2] + half, indices[t + 1] + half);
    data.indices = [...indices, ...inside];
  } else {
    data.positions = positions;
    data.normals = normals;
    data.uvs = uvs;
    data.indices = indices;
  }
  data.applyToMesh(mesh, true);
  mesh.refreshBoundingInfo();
}

/** Winds each group of triangles to face its `outward(x, y, z)` direction, and returns the normals. */
function orient(positions, indices, groups) {
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  for (const { start, end, outward } of groups) {
    let score = 0;
    for (let t = start; t < end; t += 1) {
      const i = indices[t] * 3;
      const [x, y, z] = outward(positions[i], positions[i + 1], positions[i + 2]);
      score += normals[i] * x + normals[i + 1] * y + normals[i + 2] * z;
    }
    if (score >= 0) continue;
    for (let t = start; t < end; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
  }
  VertexData.ComputeNormals(positions, indices, normals);
  return normals;
}

/**
 * The outfit's front print: a sheet `lift` out from the front of the box torso, round its front
 * corners onto the sides, from `from` to `to` above the hip joint. u runs from the +x side to the
 * -x side and v up, like the smooth torso's print.
 */
function frontPanel(mesh, hw, hd, r, from, to, lift) {
  const across = [];
  for (const [ox, start] of [
    [hw - r, 0],
    [-(hw - r), Math.PI / 2],
  ]) {
    for (let k = 0; k <= CORNER_STEPS; k += 1) {
      const a = start + (k / CORNER_STEPS) * (Math.PI / 2);
      across.push({ x: ox + (r + lift) * Math.cos(a), z: hd - r + (r + lift) * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) });
    }
  }
  const lengths = [0];
  for (let i = 1; i < across.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(across[i].x - across[i - 1].x, across[i].z - across[i - 1].z));
  const total = lengths[lengths.length - 1];
  const positions = [];
  const normals = [];
  const uvs = [];
  for (const [row, y] of [from, to].entries()) {
    across.forEach((point, i) => {
      positions.push(point.x, y, point.z);
      normals.push(point.nx, 0, point.nz);
      uvs.push(lengths[i] / total, row);
    });
  }
  const indices = [];
  const count = across.length;
  for (let i = 0; i < count - 1; i += 1) indices.push(i, i + 1, i + count, i + 1, i + count + 1, i + count);
  orient(positions, indices, [{ start: 0, end: indices.length, outward: (x, y, z) => [x, 0, z] }]);
  const data = new VertexData();
  data.positions = positions;
  data.normals = normals;
  data.uvs = uvs;
  data.indices = indices;
  data.applyToMesh(mesh, true);
  mesh.refreshBoundingInfo();
}
