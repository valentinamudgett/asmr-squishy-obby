import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { metalMaterial } from "./surfaces.js";

const GOLD = "#f0c14d";
const PEARL = "#f7f4ee";
// Four plump petals in a plus, overlapping so the middle is one white clover.
const PETAL_R = 0.0104;
const PETAL_D = 0.0083;
const BEAD_R = 0.00115;
const BEADS_PER_PETAL = 12;

/**
 * Thin gold chain and a pearly four-leaf clover with a gold beaded rim.
 * `fit(y, neckRadius, pendantY, front)` matches the original necklace, so the
 * chain rings the neck and the clover sits on the chest for every body.
 */
export function buildCloverNecklace(scene) {
  const root = new TransformNode("cloverNecklace", scene);
  const gold = metalMaterial(scene, "cloverGold", GOLD);
  const pearl = new StandardMaterial("cloverPearl", scene);
  pearl.diffuseColor = Color3.FromHexString(PEARL);
  pearl.specularColor = new Color3(0.92, 0.9, 0.86);
  pearl.specularPower = 72;
  pearl.emissiveColor = new Color3(0.2, 0.19, 0.17);

  const chain = MeshBuilder.CreateTorus("cloverChain", { diameter: 1, thickness: 0.038, tessellation: 40 }, scene);
  chain.parent = root;
  chain.rotation.x = 0.5;
  chain.material = gold;

  const drop = MeshBuilder.CreateCylinder("cloverDrop", { height: 1, diameter: 0.0042, tessellation: 8 }, scene);
  drop.parent = root;
  drop.material = gold;

  const pendant = new TransformNode("cloverPendant", scene);
  pendant.parent = root;

  const centers = [0, 1, 2, 3].map((i) => {
    const angle = (i * Math.PI) / 2;
    return { x: Math.cos(angle) * PETAL_D, y: Math.sin(angle) * PETAL_D };
  });

  const petals = centers.map((center) => {
    const petal = MeshBuilder.CreateSphere("cloverPetal", { diameter: PETAL_R * 2, segments: 16 }, scene);
    petal.position.set(center.x, center.y, 0);
    petal.scaling.z = 0.42;
    petal.material = pearl;
    return petal;
  });
  const clover = Mesh.MergeMeshes(petals, true, true);
  clover.parent = pendant;
  clover.material = pearl;

  const beadMeshes = [];
  centers.forEach((center, index) => {
    const prev = centers[(index + 3) % 4];
    const next = centers[(index + 1) % 4];
    const outward = Math.atan2(center.y, center.x);
    const [start, end] = outerArc(center, prev, next, outward);
    const span = (end - start + Math.PI * 2) % (Math.PI * 2);
    for (let i = 0; i < BEADS_PER_PETAL; i += 1) {
      const angle = start + span * (i / (BEADS_PER_PETAL - 1));
      const reach = PETAL_R + BEAD_R * 0.15;
      const bead = MeshBuilder.CreateSphere("cloverBead", { diameter: BEAD_R * 2, segments: 6 }, scene);
      bead.position.set(center.x + Math.cos(angle) * reach, center.y + Math.sin(angle) * reach, 0.0026);
      bead.material = gold;
      beadMeshes.push(bead);
    }
  });
  const beads = Mesh.MergeMeshes(beadMeshes, true, true);
  beads.parent = pendant;
  beads.material = gold;

  const bail = MeshBuilder.CreateTorus("cloverBail", { diameter: 0.0052, thickness: 0.0015, tessellation: 10 }, scene);
  bail.parent = pendant;
  bail.position.set(0, PETAL_D + PETAL_R + 0.0016, 0.001);
  bail.rotation.x = Math.PI / 2;
  bail.material = gold;

  const top = PETAL_D + PETAL_R + 0.004;

  return {
    root,
    meshes: [chain, drop, clover, beads, bail],
    /** Rings the neck at body height `y`, with the clover at `pendantY` on the chest `front`. */
    fit(y, neckRadius, pendantY, front) {
      root.position.set(0, y, 0);
      const ring = neckRadius + 0.01;
      chain.scaling.set(ring * 2, ring * 2, ring * 2.5);
      const lowY = -Math.sin(0.5) * ring * 1.25;
      const lowZ = Math.cos(0.5) * ring * 1.25;
      // +Z is the chest. Hang the clover just below the chain, in front of the shirt.
      pendant.position.set(0, pendantY - y - 0.02, front + 0.02);
      const topY = pendant.position.y + top;
      drop.position.set(0, (lowY + topY) / 2, (lowZ + pendant.position.z) / 2);
      drop.scaling.y = Math.max(0.004, Math.hypot(lowY - topY, pendant.position.z - lowZ));
      drop.rotation.x = -Math.atan2(pendant.position.z - lowZ, lowY - topY);
    },
  };
}

/** The far intersection of two equal circles, the dip between two petals. */
function cleft(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const along = dist / 2;
  const rise = Math.sqrt(Math.max(0, PETAL_R * PETAL_R - along * along));
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const ox = (-dy / dist) * rise;
  const oy = (dx / dist) * rise;
  const p = { x: mx + ox, y: my + oy };
  const q = { x: mx - ox, y: my - oy };
  return p.x * p.x + p.y * p.y > q.x * q.x + q.y * q.y ? p : q;
}

function turn(angle) {
  const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle));
  return wrapped < 0 ? wrapped + Math.PI * 2 : wrapped;
}

/** Angles around `center` from one neighboring petal to the other, passing through `through`. */
function outerArc(center, prev, next, through) {
  const from = turn(Math.atan2(cleft(center, prev).y - center.y, cleft(center, prev).x - center.x));
  const to = turn(Math.atan2(cleft(center, next).y - center.y, cleft(center, next).x - center.x));
  const mid = turn(through);
  const covers = (start, end, at) => {
    const span = (end - start + Math.PI * 2) % (Math.PI * 2);
    const along = (at - start + Math.PI * 2) % (Math.PI * 2);
    return along <= span + 1e-4;
  };
  return covers(from, to, mid) ? [from, to] : [to, from];
}
