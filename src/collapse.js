import { Quaternion, TransformNode, Vector3 } from "@babylonjs/core";

const GRAVITY = 20;
/** How much of a piece's fall comes back up as a bounce, and how much slide and spin a bounce keeps. */
const BOUNCE = 0.38;
const GRIP = 0.65;
/** A hit slower than this stops bouncing and slides to a rest. */
const REST_SPEED = 1.3;
/** Pieces tumble about this long, then fade out over the next bit. */
const SETTLE_SECONDS = 1.5;
const FADE_SECONDS = 0.45;

/**
 * Falling to bits, the classic way: the head, body, each arm and leg, hair or hat, and anything held
 * come off as copies of the avatar's own meshes (same look), tumble, bounce on the floor, then fade.
 * The avatar itself isn't touched. Hiding it while its pieces are out is up to the caller.
 */
export function createCollapse(scene) {
  const falls = [];
  const spin = new Quaternion();
  const at = new Vector3();

  function dispose(fall) {
    for (const piece of fall.pieces) {
      for (const mesh of piece.meshes) mesh.dispose(false, false);
      piece.node.dispose();
    }
  }

  return {
    get active() {
      return falls.length > 0;
    },
    /**
     * Breaks `avatar`, as it's posed right now, into pieces that land on a floor at `floorY`.
     * `push` ({ x, z } in m/s, optional) sends them flying that way.
     */
    burst(avatar, floorY, push) {
      const { root, joints } = avatar;
      if (!joints || root.isDisposed()) return;
      for (const node of root.getDescendants(false)) node.computeWorldMatrix(true);
      root.computeWorldMatrix(true);
      const groups = new Map();
      for (const mesh of root.getChildMeshes(false)) {
        if (!mesh.isEnabled() || !mesh.isVisible || mesh.visibility <= 0 || !mesh.material || mesh.getTotalVertices() === 0) continue;
        const key = pieceOf(mesh, root, joints);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(mesh);
      }
      if (!groups.size) return;
      const middle = root.getAbsolutePosition().clone();
      middle.y += avatar.height * 0.5;
      const pieces = [];
      for (const [key, meshes] of groups) {
        const min = new Vector3(Infinity, Infinity, Infinity);
        const max = new Vector3(-Infinity, -Infinity, -Infinity);
        for (const mesh of meshes) {
          const box = mesh.getBoundingInfo().boundingBox;
          min.minimizeInPlace(box.minimumWorld);
          max.maximizeInPlace(box.maximumWorld);
        }
        const center = min.add(max).scaleInPlace(0.5);
        const node = new TransformNode(`collapse-${key}`, scene);
        node.position.copyFrom(center);
        node.rotationQuaternion = Quaternion.Identity();
        const copies = meshes.map((mesh) => {
          const copy = mesh.clone(`${mesh.name}-piece`, null, true);
          copy.rotationQuaternion ??= new Quaternion();
          mesh.getWorldMatrix().decompose(copy.scaling, copy.rotationQuaternion, copy.position);
          copy.position.subtractInPlace(center);
          copy.parent = node;
          copy.isPickable = false;
          return copy;
        });
        // Rests on its thinnest side.
        const size = max.subtract(min);
        const radius = Math.min(0.2, Math.max(0.04, Math.min(size.x, size.y, size.z) * 0.5));
        const out = center.subtract(middle);
        out.y = 0;
        if (out.lengthSquared() < 1e-4) out.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        out.normalize().scaleInPlace(1.3 + Math.random() * 1.3);
        const lift = key === "hat" || key === "head" ? 4.2 : 2.6;
        const velocity = new Vector3(out.x + (push?.x ?? 0), lift + Math.random() * 1.6, out.z + (push?.z ?? 0));
        const angular = new Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12);
        pieces.push({ node, meshes: copies, velocity, angular, radius, resting: false });
      }
      falls.push({ source: root, floorY, pieces, time: 0 });
    },
    update(dt) {
      for (let i = falls.length - 1; i >= 0; i -= 1) {
        const fall = falls[i];
        fall.time += dt;
        const fade = (fall.time - SETTLE_SECONDS) / FADE_SECONDS;
        // Gone with whoever it came from (a player who left), or faded all the way.
        if (fade >= 1 || fall.source.isDisposed()) {
          dispose(fall);
          falls.splice(i, 1);
          continue;
        }
        const shown = fade > 0 ? 1 - fade : 1;
        for (const piece of fall.pieces) {
          if (fade > 0) for (const mesh of piece.meshes) mesh.visibility = shown;
          const { node, velocity, angular, radius } = piece;
          const floor = fall.floorY + radius;
          if (!piece.resting) velocity.y -= GRAVITY * dt;
          at.copyFrom(node.position);
          at.x += velocity.x * dt;
          at.y += velocity.y * dt;
          at.z += velocity.z * dt;
          if (at.y <= floor) {
            at.y = floor;
            if (velocity.y < -REST_SPEED) {
              velocity.y = -velocity.y * BOUNCE;
              velocity.x *= GRIP;
              velocity.z *= GRIP;
              angular.scaleInPlace(GRIP);
            } else {
              piece.resting = true;
              velocity.y = 0;
              const drag = Math.exp(-7 * dt);
              velocity.x *= drag;
              velocity.z *= drag;
              angular.scaleInPlace(Math.exp(-9 * dt));
            }
          }
          node.position.copyFrom(at);
          Quaternion.RotationYawPitchRollToRef(angular.y * dt, angular.x * dt, angular.z * dt, spin);
          spin.multiplyToRef(node.rotationQuaternion, node.rotationQuaternion);
        }
      }
    },
    /** Clears away every piece straight away. */
    clear() {
      for (const fall of falls) dispose(fall);
      falls.length = 0;
    },
  };
}

/** Which piece a mesh comes off with: the nearest joint it hangs from, or the body. */
function pieceOf(mesh, root, joints) {
  for (let node = mesh; node && node !== root; node = node.parent) {
    if (joints.skull.includes(node)) return "head";
    const held = joints.held.indexOf(node);
    if (held >= 0) return `held${held}`;
    if (node === joints.head) return "hat";
    const arm = joints.arms.indexOf(node);
    if (arm >= 0) return `arm${arm}`;
    const leg = joints.legs.indexOf(node);
    if (leg >= 0) return `leg${leg}`;
  }
  return "body";
}
