import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  VertexBuffer,
} from "@babylonjs/core";
import { PAD_TOP, shared } from "./foods.js";
import { hexToColor3 } from "./geometry.js";

/** Height of a keycap sitting on the pad, used to lift arrows and decorations. */
export const KEY_HEIGHT = 0.056;

const LETTERS = "QWERTYUIOPASDFGHJKLZXCVBNM1234567890";
const CAPS = ["#fff7ee", "#ffe3f0", "#e4f3ff", "#e6ffe8", "#fff3c4", "#efe4ff", "#ffe8d2", "#f4f0ff"];
const ATLAS_COLS = 8;
const ATLAS_CELL = 64;
/** A walkable keyboard sitting on the quilted start floor. */
const KEYBOARD_ROWS = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const FLOOR_KEY = 0.78;
const FLOOR_GAP = 0.1;

/**
 * Lays a keyboard of keycaps on the new obby's start platform.
 * Hopping pads stay bare. The cluster is a child of the pad mesh, so it rides the squish.
 */
export function layKeys(scene, pad, spec, food) {
  if (spec.food !== "floor") return null;
  const spots = keyboardSpots(food);
  if (!spots.length) return null;

  const root = new TransformNode(`${spec.id}-keys`, scene);
  root.parent = pad.mesh;
  const bodies = [];
  const legends = [];
  const atlas = legendAtlas(scene);
  const bodyMat = keyBodyMaterial(scene);
  const legendMat = legendMaterial(scene, atlas);

  for (const spot of spots) {
    bodies.push(keyBody(scene, spec.id, spot));
    legends.push(keyLegend(scene, spec.id, spot, atlas));
  }

  const body = Mesh.MergeMeshes(bodies, true, true);
  body.name = `${spec.id}-keycaps`;
  body.material = bodyMat;
  body.parent = root;
  body.isPickable = false;
  body.receiveShadows = true;

  const legend = Mesh.MergeMeshes(legends, true, true);
  legend.name = `${spec.id}-legends`;
  legend.material = legendMat;
  legend.parent = root;
  legend.isPickable = false;

  root.position.y = food.top;
  const rise = food.top - PAD_TOP + KEY_HEIGHT;
  pad.keys = root;
  pad.keysRestY = food.top;
  pad.keyRise = rise;
  return root;
}

/** Drops the key cluster with the squish so feet stay on the caps. */
export function sinkKeys(pad) {
  if (pad.keys) pad.keys.position.y = (pad.keysRestY ?? 0) - pad.sink;
}

function keyboardSpots(food) {
  const area = food.footprint;
  const hx = (area.hx ?? 10) - 0.6;
  const hz = (area.hz ?? 10) - 0.6;
  const pitch = FLOOR_KEY + FLOOR_GAP;
  const spots = [];
  const rows = KEYBOARD_ROWS.length;
  const originZ = -((rows - 1) * pitch) / 2;
  let n = 0;
  for (let row = 0; row < rows; row += 1) {
    const letters = KEYBOARD_ROWS[row];
    const stagger = row * pitch * 0.22;
    const originX = -((letters.length - 1) * pitch) / 2 + stagger;
    const z = originZ + row * pitch;
    for (let col = 0; col < letters.length; col += 1) {
      const x = originX + col * pitch;
      if (Math.abs(x) + FLOOR_KEY / 2 > hx || Math.abs(z) + FLOOR_KEY / 2 > hz) continue;
      spots.push({
        x,
        z,
        size: FLOOR_KEY,
        letter: letters[col],
        color: CAPS[n % CAPS.length],
      });
      n += 1;
    }
  }
  return spots;
}

function keyBody(scene, id, spot) {
  const mesh = MeshBuilder.CreateBox(`${id}-key-${spot.letter}-${spot.x}`, { width: spot.size, height: KEY_HEIGHT, depth: spot.size }, scene);
  mesh.position.set(spot.x, KEY_HEIGHT / 2, spot.z);
  mesh.bakeCurrentTransformIntoVertices();
  const base = hexToColor3(spot.color);
  const side = base.scale(0.82);
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  const colors = new Float32Array((positions.length / 3) * 4);
  for (let i = 0, c = 0; i < positions.length; i += 3, c += 4) {
    const tone = positions[i + 1] > KEY_HEIGHT * 0.72 ? base : side;
    colors[c] = tone.r;
    colors[c + 1] = tone.g;
    colors[c + 2] = tone.b;
    colors[c + 3] = 1;
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  return mesh;
}

function keyLegend(scene, id, spot, atlas) {
  const inset = spot.size * 0.78;
  const mesh = MeshBuilder.CreatePlane(`${id}-legend-${spot.letter}-${spot.x}`, { width: inset, height: inset }, scene);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(spot.x, KEY_HEIGHT + 0.002, spot.z);
  mesh.bakeCurrentTransformIntoVertices();
  const index = LETTERS.indexOf(spot.letter);
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const rows = Math.ceil(LETTERS.length / ATLAS_COLS);
  const u0 = col / ATLAS_COLS;
  const u1 = (col + 1) / ATLAS_COLS;
  const v1 = 1 - row / rows;
  const v0 = 1 - (row + 1) / rows;
  // After laying the plane on the floor, the glyph reads upside down from behind the player.
  mesh.setVerticesData(VertexBuffer.UVKind, [u0, v1, u1, v1, u1, v0, u0, v0]);
  return mesh;
}

function keyBodyMaterial(scene) {
  return shared(scene, "keyBody", () => {
    const material = new StandardMaterial("keyBody", scene);
    material.diffuseColor = Color3.White();
    material.specularColor = new Color3(0.28, 0.28, 0.3);
    material.specularPower = 48;
    material.emissiveColor = new Color3(0.08, 0.08, 0.09);
    material.ambientColor = Color3.White();
    return material;
  });
}

function legendMaterial(scene, atlas) {
  return shared(scene, "keyLegend", () => {
    const material = new StandardMaterial("keyLegend", scene);
    material.diffuseTexture = atlas;
    material.useAlphaFromDiffuseTexture = true;
    material.emissiveColor = new Color3(0.35, 0.32, 0.3);
    material.specularColor = Color3.Black();
    material.backFaceCulling = false;
    material.zOffset = -2;
    return material;
  });
}

function legendAtlas(scene) {
  return shared(scene, "keyAtlas", () => {
    const rows = Math.ceil(LETTERS.length / ATLAS_COLS);
    const texture = new DynamicTexture(
      "keyAtlas",
      { width: ATLAS_COLS * ATLAS_CELL, height: rows * ATLAS_CELL },
      scene,
      true,
    );
    texture.hasAlpha = true;
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, ATLAS_COLS * ATLAS_CELL, rows * ATLAS_CELL);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${Math.round(ATLAS_CELL * 0.62)}px Arial Black, Arial, sans-serif`;
    ctx.fillStyle = "#3a2a28";
    for (let i = 0; i < LETTERS.length; i += 1) {
      const col = i % ATLAS_COLS;
      const row = Math.floor(i / ATLAS_COLS);
      ctx.fillText(LETTERS[i], col * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2 + 1);
    }
    texture.update();
    return texture;
  });
}
