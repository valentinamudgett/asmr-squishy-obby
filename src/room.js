import {
  Color3,
  Mesh,
  PBRMaterial,
  PhysicsBody,
  PhysicsMotionType,
  PhysicsShapeBox,
  PhysicsShapeContainer,
  Quaternion,
  Vector3,
  VertexData,
} from "@babylonjs/core";
import { hexToColor3, smoothstep } from "./geometry.js";

const PANEL_WIDTH = 1.8;
const PANEL_HEIGHT = 2.2;
const COLUMNS_PER_PANEL = 6;
const ROWS_PER_PANEL = 8;
const PANEL_COLORS = ["#ffc9dc", "#fff1d2", "#e4d6ff", "#fff1d2"];
const SEAM = new Color3(0.55, 0.2, 0.3);
/** Colliders: one thick slab just outside each wall, long enough to close the corners. */
const SLAB = 1;

/**
 * The tall square room the obby climbs: four straight, flat walls meeting at square corners, painted as
 * quilted pastel panels, open at the top. Their faces point inward only, so from outside (where the follow
 * camera often ends up) the near wall vanishes and you see in. They don't cast shadows or stop the camera,
 * but their colliders keep you inside. `half` is half the inside width.
 */
export function createRoom(scene, { half, bottom, height }) {
  const across = Math.max(4, Math.round((half * 2) / PANEL_WIDTH));
  const up = Math.max(1, Math.round(height / PANEL_HEIGHT));
  const columns = across * COLUMNS_PER_PANEL;
  const rows = up * ROWS_PER_PANEL;
  const positions = [];
  const colors = [];
  const indices = [];
  const tints = PANEL_COLORS.map((hex) => hexToColor3(hex));
  const color = new Color3();
  for (let wall = 0; wall < 4; wall += 1) {
    // Each wall runs from one corner to the next, going round; `inward` points into the room.
    const heading = Math.PI / 2 + (wall * Math.PI) / 2;
    const ux = Math.sin(heading);
    const uz = Math.cos(heading);
    const inX = Math.cos(heading);
    const inZ = -Math.sin(heading);
    const cornerX = -(ux + inX) * half;
    const cornerZ = -(uz + inZ) * half;
    const base = positions.length / 3;
    for (let j = 0; j <= rows; j += 1) {
      const v = j / ROWS_PER_PANEL;
      const y = bottom + (j / rows) * height;
      const panelRow = Math.min(up - 1, Math.floor(v));
      for (let i = 0; i <= columns; i += 1) {
        const u = i / COLUMNS_PER_PANEL;
        const t = (i / columns) * half * 2;
        positions.push(cornerX + ux * t, y, cornerZ + uz * t);
        const pillow = Math.max(0, Math.sin(Math.PI * (u - Math.floor(u))) * Math.sin(Math.PI * (v - Math.floor(v))));
        const panel = (Math.min(across - 1, Math.floor(u)) + panelRow + wall) % 2 === 0 ? tints[panelRow % 2 === 0 ? 0 : 2] : tints[1];
        const seam = (1 - pillow ** 0.35) * 0.22 + smoothstep(0.6, 0, y - bottom) * 0.15;
        Color3.LerpToRef(panel, SEAM, seam, color);
        colors.push(color.r ** 2.2, color.g ** 2.2, color.b ** 2.2, 1);
      }
    }
    const row = columns + 1;
    const start = indices.length;
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < columns; i += 1) {
        const a = base + j * row + i;
        indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      }
    }
    // Wound to face into the room. Flip this wall if the winding came out the other way.
    const [a, b, c] = indices.slice(start, start + 3).map((k) => k * 3);
    const e1 = [positions[a] - positions[b], positions[a + 1] - positions[b + 1], positions[a + 2] - positions[b + 2]];
    const e2 = [positions[c] - positions[b], positions[c + 1] - positions[b + 1], positions[c + 2] - positions[b + 2]];
    const nx = e1[1] * e2[2] - e1[2] * e2[1];
    const nz = e1[0] * e2[1] - e1[1] * e2[0];
    if (nx * inX + nz * inZ < 0) {
      for (let k = start; k < indices.length; k += 3) [indices[k + 1], indices[k + 2]] = [indices[k + 2], indices[k + 1]];
    }
  }
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const mesh = new Mesh("roomWall", scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.colors = colors;
  data.applyToMesh(mesh);
  const material = new PBRMaterial("roomWall-mat", scene);
  material.albedoColor = Color3.White();
  material.metallic = 0;
  material.roughness = 0.66;
  material.backFaceCulling = true;
  mesh.material = material;
  mesh.receiveShadows = true;
  mesh.isPickable = false;

  const shape = new PhysicsShapeContainer(scene);
  const slabs = [];
  for (let wall = 0; wall < 4; wall += 1) {
    const heading = Math.PI / 2 + (wall * Math.PI) / 2;
    const out = half + SLAB / 2;
    const slab = new PhysicsShapeBox(
      new Vector3(-Math.cos(heading) * out, bottom + height / 2, Math.sin(heading) * out),
      Quaternion.RotationYawPitchRoll(heading, 0, 0),
      new Vector3(SLAB, height, half * 2 + SLAB * 2),
      scene,
    );
    slab.material = { friction: 0.2, restitution: 0 };
    shape.addChild(slab);
    slabs.push(slab);
  }
  mesh.computeWorldMatrix(true);
  const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, scene);
  body.shape = shape;
  body.setMassProperties({ mass: 0 });
  body.disablePreStep = true;

  return {
    mesh,
    half,
    dispose() {
      body.dispose();
      shape.dispose();
      for (const slab of slabs) slab.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
