import { buildFleetCar, carDef } from "./cityCars.js";

/** The two rideable golf carts from the Cars picker. */
export function isGolfCart(id) {
  return id === "pinkcart" || id === "familycart";
}

/**
 * House lot garage, on the right of the house, door toward the street (lower z).
 * Stalls sit back from the door so the roll-up door never closes through a cart.
 */
export const HOUSE_GARAGE = {
  x0: 7.05,
  x1: 13.7,
  z0: -0.15,
  z1: 6.2,
  t: 0.32,
  doorW: 5.5,
  doorH: 2.65,
  stalls: [
    { id: "pinkcart", x: 9.05, z: 3.35 },
    { id: "familycart", x: 11.75, z: 3.48 },
  ],
  hide: { x0: 6.5, x1: 14.3, z0: -16, z1: 6.6 },
};

/** Stalls inside the terrace mansion's existing roll-up garage. */
export const TERRACE_GARAGE = {
  stalls: [
    { id: "pinkcart", x: 18.7, z: -3.55 },
    { id: "familycart", x: 23.05, z: -3.4 },
  ],
  hide: { x0: 15.6, x1: 26.2, z0: -26, z1: 1.4 },
};

/** The drive-in garage for this lot, or null when the home has no street garage. */
export function driveGarage(type, styleId) {
  if (type === "house") return HOUSE_GARAGE;
  if (type === "mansion" && styleId === "man-terrace") return TERRACE_GARAGE;
  return null;
}

let seq = 0;

/**
 * Parks golf-cart meshes. Each spot is in the parent's frame: x, y, z, and heading
 * (forward is +z, so π faces -z, toward a door on the low-z wall).
 */
export function placeCartModels(scene, parent, spots) {
  const made = [];
  for (const spot of spots) {
    const def = carDef(spot.id);
    seq += 1;
    const model = buildFleetCar(scene, `garage-cart-${spot.id}-${seq}`, { paint: def.paint, type: def.type });
    model.root.parent = parent;
    model.root.position.set(spot.x, spot.y ?? 0, spot.z);
    model.root.rotation.y = spot.heading ?? Math.PI;
    made.push(model);
  }
  return made;
}
