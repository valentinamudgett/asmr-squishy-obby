import { Color3, MeshBuilder, StandardMaterial } from "@babylonjs/core";
import { PAD_TOP, shared } from "./foods.js";

const PRESS_SECONDS = 0.22;
/** How high the cap stands above the floor before and after it's pressed. Pressed, it still clears the plate's top at 0.01. */
const UP = 0.13;
const DOWN = 0.045;
const RED = new Color3(0.93, 0.18, 0.22);
const GREEN = new Color3(0.16, 0.78, 0.3);

/**
 * A giant round push-button set into a checkpoint floor, taking up most of it. Step on it and it sinks
 * down, then stays down and glows green. It's flat enough to walk onto, so it has no collider of its own.
 */
export function createButton(scene, pad, { x = 0, z = 0, radius = 1.85 } = {}) {
  const plate = MeshBuilder.CreateCylinder(
    `${pad.id}-buttonPlate`,
    { height: 0.08, diameter: radius * 2 + 0.3, tessellation: 64 },
    scene,
  );
  plate.parent = pad.mesh;
  plate.position.set(x, PAD_TOP - 0.03, z);
  plate.material = shared(scene, "buttonPlate", () => {
    const material = new StandardMaterial("buttonPlate", scene);
    material.diffuseColor = new Color3(0.97, 0.95, 0.93);
    material.specularColor = new Color3(0.35, 0.35, 0.35);
    return material;
  });
  plate.isPickable = false;
  plate.receiveShadows = true;

  const material = new StandardMaterial(`${pad.id}-buttonCap`, scene);
  material.specularColor = new Color3(0.6, 0.6, 0.6);
  material.specularPower = 64;
  const paintCap = (color, glow) => {
    material.diffuseColor = color;
    material.emissiveColor = color.scale(glow);
  };
  paintCap(RED, 0.22);
  const cap = MeshBuilder.CreateCylinder(
    `${pad.id}-buttonCap`,
    { height: 0.2, diameterTop: radius * 2 - 0.28, diameterBottom: radius * 2 - 0.06, tessellation: 64 },
    scene,
  );
  cap.parent = pad.mesh;
  cap.material = material;
  cap.isPickable = false;
  cap.receiveShadows = true;
  const ring = MeshBuilder.CreateTorus(
    `${pad.id}-buttonRing`,
    { diameter: radius * 1.25, thickness: 0.07, tessellation: 48 },
    scene,
  );
  ring.parent = cap;
  ring.position.y = 0.1;
  ring.material = plate.material;
  ring.isPickable = false;
  const setHeight = (above) => cap.position.set(x, PAD_TOP + above - 0.1, z);
  setHeight(UP);
  pad.owned.push(material);

  let pressLeft = 0;
  let lit = false;
  return {
    radius,
    get lit() {
      return lit;
    },
    /** True when `foot` (world space) is over the cap. */
    covers(foot) {
      const dx = foot.x - pad.mesh.position.x;
      const dz = foot.z - pad.mesh.position.z;
      const yaw = pad.meshYaw ?? 0;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      return Math.hypot(dx * c - dz * s - x, dx * s + dz * c - z) <= radius;
    },
    /** Down and green without the press, for checkpoints already reached on an earlier visit. */
    light() {
      lit = true;
      pressLeft = 0;
      setHeight(DOWN);
      paintCap(GREEN, 0.28);
    },
    press() {
      lit = true;
      pressLeft = PRESS_SECONDS;
      paintCap(GREEN, 0.28);
    },
    update(dt) {
      if (pressLeft <= 0) return;
      pressLeft = Math.max(0, pressLeft - dt);
      const t = 1 - pressLeft / PRESS_SECONDS;
      // Sinks past its rest, then settles back up a touch.
      const sink = Math.min(1, t * 1.6) + Math.sin(Math.PI * Math.min(1, t)) * 0.25;
      setHeight(pressLeft === 0 ? DOWN : UP + (DOWN - UP) * sink);
    },
  };
}
