import { Vector3 } from "@babylonjs/core";
import { buildCar } from "./cityProps.js";
import { FOOT_OFFSET } from "./player.js";

/** Same feel as the city car (city.js `drive`). */
const BRAKE = 26;
const COAST = 3.5;
const HANDBRAKE = 12;
const WHEELBASE = 2.6;
const MAX_REV = 8;
const SEAT_RISE = 0.45;
const CAR_R = 1.05;
const CAR_HALF = 1.0;

const held = new Set();
let honked = false;
const keyOf = (event) => {
  const key = event.key?.toLowerCase?.();
  if (event.code === "KeyW" || event.code === "ArrowUp" || key === "w") return "up";
  if (event.code === "KeyS" || event.code === "ArrowDown" || key === "s") return "down";
  if (event.code === "KeyA" || event.code === "ArrowLeft" || key === "a") return "left";
  if (event.code === "KeyD" || event.code === "ArrowRight" || key === "d") return "right";
  if (event.code === "Space" || event.key === " ") return "brake";
  return null;
};
const typing = (event) => event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
window.addEventListener("keydown", (event) => {
  if (typing(event)) return;
  if (event.code === "KeyH" && !event.repeat) honked = true;
  const key = keyOf(event);
  if (key) held.add(key);
});
window.addEventListener("keyup", (event) => {
  const key = keyOf(event);
  if (key) held.delete(key);
});
window.addEventListener("blur", () => held.clear());

/**
 * Your car while you're abroad: the same model and handling as your city car, waiting in the bay by
 * the airport stop when you land. `world` is a cityPlaces map: its `walls` are what the car bumps into
 * (local meters, `{ x0, x1, z0, z1 }`), and `parking` is where the car waits when you land.
 */
export function createTripCar(scene, mats, world, ride) {
  const o = world.origin;
  const model = buildCar(scene, mats, "trip-car", { paint: ride.paint, type: ride.type });
  model.root.parent = world.anim;
  const tune = ride.drive;
  const start = world.parking;
  const car = { x: start.x, z: start.z, heading: start.heading, speed: 0, steer: 0, spin: 0 };
  let driving = false;
  let bumpWait = 0;

  const { r: R, half: HALF } = ride.size ?? { r: CAR_R, half: CAR_HALF };

  const sync = (dt) => {
    model.root.position.set(car.x, 0.03, car.z);
    model.root.rotation.y = car.heading;
    car.spin += (car.speed * dt) / (model.wheelR || 0.42);
    for (const wheel of model.wheels) {
      wheel.spin.rotation.x = car.spin;
      if (wheel.front) wheel.pivot.rotation.y = car.steer;
    }
    for (const node of model.spinners ?? []) node.rotation.x = car.spin * 0.42;
    for (const node of model.steerers ?? []) node.rotation.y = car.steer;
  };

  /** Pushes the car's front and back circles out of every wall. Returns true on a hit. */
  const collide = () => {
    let hit = false;
    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    for (const offset of [HALF, -HALF]) {
      const cx = car.x + fx * offset;
      const cz = car.z + fz * offset;
      for (const b of world.walls) {
        if (cx < b.x0 - R || cx > b.x1 + R || cz < b.z0 - R || cz > b.z1 + R) continue;
        const qx = Math.max(b.x0, Math.min(b.x1, cx));
        const qz = Math.max(b.z0, Math.min(b.z1, cz));
        let dx = cx - qx;
        let dz = cz - qz;
        let dist = Math.hypot(dx, dz);
        if (dist >= R) continue;
        if (dist < 1e-5) {
          dx = cx - (b.x0 + b.x1) / 2;
          dz = cz - (b.z0 + b.z1) / 2;
          dist = Math.hypot(dx, dz) || 1;
        }
        const push = R - Math.min(dist, R);
        car.x += (dx / dist) * push;
        car.z += (dz / dist) * push;
        hit = true;
      }
    }
    return hit;
  };

  const seat = () => {
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);
    const s = model.seat ?? { x: -0.42, y: 0.9, z: -0.2 };
    return {
      position: new Vector3(
        o.x + car.x + cos * s.x + sin * s.z,
        o.y + 0.03 + s.y - SEAT_RISE + FOOT_OFFSET + model.body.position.y,
        o.z + car.z - sin * s.x + cos * s.z,
      ),
      heading: car.heading,
      sitting: true,
      camera: ride.camera,
    };
  };

  sync(0);
  return {
    get driving() {
      return driving;
    },
    get state() {
      return { x: car.x, z: car.z, heading: car.heading };
    },
    /** 0 to 1, for the engine sound. */
    get engine() {
      return driving ? Math.max(0.05, Math.min(1, Math.abs(car.speed) / tune.top)) : 0;
    },
    /** True when your feet (world) are close enough to get in. */
    near(foot) {
      return Math.hypot(foot.x - (o.x + car.x), foot.z - (o.z + car.z)) < 3;
    },
    getIn() {
      driving = true;
      car.speed = 0;
      honked = false;
    },
    /** True once per press of H while you drive. */
    honk() {
      const pressed = honked;
      honked = false;
      return driving && pressed;
    },
    /** Gets out beside the driver's door. Returns where to stand (world). */
    getOut() {
      driving = false;
      car.speed = 0;
      car.steer = 0;
      sync(0);
      const sin = Math.sin(car.heading);
      const cos = Math.cos(car.heading);
      return {
        position: new Vector3(o.x + car.x - cos * 2.2, o.y + FOOT_OFFSET + 0.08, o.z + car.z + sin * 2.2),
        heading: car.heading,
      };
    },
    /** One frame of driving. Returns the seat pose for player.carry, plus `bump` when you hit something. */
    drive(dt, { hold = false, stickX = 0, stickY = 0 } = {}) {
      if (!driving) return null;
      bumpWait = Math.max(0, bumpWait - dt);
      let throttle = 0;
      let steerIn = 0;
      let handbrake = false;
      if (!hold) {
        if (held.has("up")) throttle += 1;
        if (held.has("down")) throttle -= 1;
        if (held.has("left")) steerIn -= 1;
        if (held.has("right")) steerIn += 1;
        if (Math.abs(stickY) > 0.2) throttle -= stickY;
        if (Math.abs(stickX) > 0.2) steerIn += stickX;
        throttle = Math.max(-1, Math.min(1, throttle));
        steerIn = Math.max(-1, Math.min(1, steerIn));
        handbrake = held.has("brake");
      }
      if (throttle > 0) {
        if (car.speed < -0.3) car.speed = Math.min(0, car.speed + BRAKE * dt);
        else car.speed += tune.accel * throttle * dt * (1 - (car.speed / tune.top) * 0.55);
      } else if (throttle < 0) {
        if (car.speed > 0.3) car.speed = Math.max(0, car.speed - BRAKE * dt);
        else car.speed += tune.accel * 0.6 * throttle * dt;
      } else {
        car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), COAST * dt);
      }
      if (handbrake || hold) car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), HANDBRAKE * dt);
      car.speed = Math.max(-MAX_REV, Math.min(tune.top, car.speed));
      const steerTarget = steerIn * tune.steer * (1 - Math.min(0.55, Math.abs(car.speed) / (tune.grip ?? 45)));
      car.steer += (steerTarget - car.steer) * Math.min(1, dt * 8);
      const turnSpeed = throttle !== 0 && Math.abs(car.speed) < 2.5 ? Math.sign(throttle) * 2.5 : car.speed;
      car.heading += (turnSpeed / WHEELBASE) * Math.tan(car.steer) * (handbrake ? 1.5 : 1) * dt;
      car.x += Math.sin(car.heading) * car.speed * dt;
      car.z += Math.cos(car.heading) * car.speed * dt;
      let bump = false;
      if (collide()) {
        if (Math.abs(car.speed) > 4 && bumpWait <= 0) {
          bump = true;
          bumpWait = 0.6;
        }
        car.speed *= 0.3;
      }
      sync(dt);
      return { ...seat(), bump };
    },
    dispose() {
      model.root.dispose();
    },
  };
}
