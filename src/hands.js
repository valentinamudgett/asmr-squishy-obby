import { Mesh, MeshBuilder, Vector3, VertexData } from "@babylonjs/core";
import { roundedBox, smoothstep, weld } from "./geometry.js";

// Fingers in the right hand's space (palm toward -x, thumb toward +z). The left hand mirrors x.
// `drop` is how far below the wrist the finger is rooted, buried in the palm.
const FINGERS = [
  { z: 0.0186, drop: 0.04, length: 0.042, radius: 0.0086, curl: 0.4 },
  { z: 0.0062, drop: 0.042, length: 0.048, radius: 0.009, curl: 0.44 },
  { z: -0.0062, drop: 0.041, length: 0.044, radius: 0.0084, curl: 0.48 },
  { z: -0.0182, drop: 0.037, length: 0.034, radius: 0.0074, curl: 0.52 },
];

/**
 * The original mitten hand: a palm, one finger block, and a thumb. Palm toward the leg, fingers
 * loosely curled, thumb in front. `side` is -1 on the left and +1 on the right.
 */
export function buildSimpleHand(scene, name, side, wristY) {
  const palm = roundedBox(scene, `${name}Palm`, { width: 0.03, height: 0.07, depth: 0.066, radius: 0.013, segments: 4 });
  palm.position.set(0, wristY - 0.035, 0.002);
  const fingers = roundedBox(scene, `${name}Fingers`, { width: 0.025, height: 0.062, depth: 0.06, radius: 0.0115, segments: 4 });
  fingers.position.set(-side * 0.006, wristY - 0.088, -0.002);
  fingers.rotation.z = -side * 0.22;
  const thumb = MeshBuilder.CreateCapsule(`${name}Thumb`, { radius: 0.0105, height: 0.058, tessellation: 10, subdivisions: 1, capSubdivisions: 4 }, scene);
  thumb.position.set(-side * 0.008, wristY - 0.043, 0.034);
  thumb.rotation.set(0.45, 0, -side * 0.25);
  const hand = Mesh.MergeMeshes([palm, fingers, thumb], true, true);
  hand.name = name;
  return hand;
}

/**
 * A relaxed open hand: palm, four fingers held together, and a thumb, softly curled the way a
 * hand rests palm-up. Same attachment and skin material as the simple hand. `side` is -1 on the
 * left and +1 on the right.
 */
export function buildOpenHand(scene, name, side, wristY) {
  const mirror = side < 0 ? -1 : 1;
  const pieces = [
    palmMesh(scene, `${name}Palm`, mirror, wristY),
    ...FINGERS.flatMap((finger, index) => digit(scene, `${name}Finger${index}`, finger, (t) => fingerAt(finger, t, mirror, wristY))),
    ...digit(scene, `${name}Thumb`, { radius: 0.01 }, (t) => thumbAt(t, mirror, wristY)),
  ];
  const hand = Mesh.MergeMeshes(pieces, true, true);
  hand.name = name;
  return hand;
}

/** Palm cross-section `t` from 0 (tucked into the forearm) to 1 (the pad the fingers leave). */
function palmProfile(t, wristY) {
  const y = wristY + 0.008 - t * 0.06;
  const grow = smoothstep(0.08, 0.62, t);
  const dome = smoothstep(0.78, 1, t);
  const halfX = (0.024 * (1 - grow) + 0.0165 * grow) * (1 - 0.35 * dome);
  const halfZ = (0.024 * (1 - grow) + 0.03 * grow) * (1 - 0.28 * dome);
  return {
    y: y - dome * 0.006,
    halfX,
    halfZ,
    heel: smoothstep(0.16, 0.34, t) * (1 - smoothstep(0.52, 0.74, t)),
    knuckle: smoothstep(0.55, 0.74, t) * (1 - smoothstep(0.8, 0.94, t)),
  };
}

/** A point on the palm ring at angle `a` (0 is the back of the hand, π is the palm). */
function ringPoint(profile, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const ex = 1;
  let x = Math.sign(c || 1) * profile.halfX * Math.abs(c) ** ex;
  let z = Math.sign(s || 1) * profile.halfZ * Math.abs(s) ** ex;
  const palm = Math.max(0, -c);
  const back = Math.max(0, c);
  const thumb = Math.max(0, s);
  const pinky = Math.max(0, -s);
  const thenar = profile.heel * thumb * (0.35 + 0.65 * palm);
  z += thenar * 0.012;
  x -= thenar * 0.008;
  const hypo = profile.heel * pinky * palm;
  z -= hypo * 0.005;
  x -= hypo * 0.004;
  // A shallow hollow in the palm, and a soft ridge where the knuckles start.
  x += palm * profile.heel * 0.0022;
  x += back * profile.knuckle * 0.0048 * (1 - Math.abs(s) * 0.3);
  return [x, profile.y, z];
}

function palmMesh(scene, name, mirror, wristY) {
  const columns = 24;
  const rows = 16;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= rows; j += 1) {
    const profile = palmProfile(j / rows, wristY);
    for (let i = 0; i <= columns; i += 1) {
      const [x, y, z] = ringPoint(profile, (i / columns) * Math.PI * 2);
      positions.push(mirror * x, y, z);
      uvs.push(i / columns, j / rows);
    }
  }
  const row = columns + 1;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * row + i;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const cap = (t, outwardDown) => {
    const profile = palmProfile(t, wristY);
    const center = positions.length / 3;
    positions.push(0, profile.y, 0);
    uvs.push(0.5, t);
    const line = (t === 1 ? rows : 0) * row;
    for (let i = 0; i < columns; i += 1) {
      indices.push(center, line + (outwardDown ? i : i + 1), line + (outwardDown ? i + 1 : i));
    }
  };
  cap(1, true);
  cap(0, false);
  return solidMesh(scene, name, positions, indices, uvs, [0, wristY - 0.03, 0]);
}

/** One finger, rooted in the palm and bowing toward it. Tips draw together so the fingers stay touching. */
function fingerAt(finger, t, mirror, wristY) {
  const bend = finger.curl * (0.28 * t + 0.72 * t * t);
  const along = finger.length * t;
  const x = -0.001 - along * Math.sin(bend);
  const y = wristY - finger.drop - along * Math.cos(bend);
  const z = finger.z * (1 - 0.06 * t);
  return new Vector3(mirror * x, y, z);
}

/** Thumb out from the thenar, forward of the palm, with the same gentle curl. */
function thumbAt(t, mirror, wristY) {
  const x = -0.004 - 0.005 * t - 0.007 * t * t;
  const y = wristY - 0.016 - 0.006 * t - 0.02 * t * t;
  const z = 0.014 + 0.02 * Math.sin(t * 1.05);
  return new Vector3(mirror * x, y, z);
}

/** A tapered digit with a round tip. The root is buried in the palm, so the open end stays hidden. */
function digit(scene, name, spec, at) {
  const steps = 9;
  const path = Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
  const tube = MeshBuilder.CreateTube(
    name,
    {
      path,
      radiusFunction: (i) => {
        const t = i / steps;
        return spec.radius * (1.08 - 0.22 * t * t) * (1 + 0.04 * Math.sin(t * Math.PI));
      },
      tessellation: 12,
      cap: Mesh.NO_CAP,
    },
    scene,
  );
  const tipRadius = spec.radius * 0.9;
  const tip = MeshBuilder.CreateSphere(`${name}Tip`, { diameter: tipRadius * 1.7, segments: 10 }, scene);
  const last = path[steps];
  const dir = last.subtract(path[steps - 1]);
  dir.normalize();
  tip.position.copyFrom(last).addInPlace(dir.scale(tipRadius * 0.15));
  return [tube, tip];
}

/** A closed mesh whose faces point away from `center`. */
function solidMesh(scene, name, positions, indices, uvs, center) {
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  let score = 0;
  for (let i = 0; i < positions.length; i += 3) {
    score += normals[i] * (positions[i] - center[0]) + normals[i + 1] * (positions[i + 1] - center[1]) + normals[i + 2] * (positions[i + 2] - center[2]);
  }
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
  data.applyToMesh(mesh);
  return mesh;
}
