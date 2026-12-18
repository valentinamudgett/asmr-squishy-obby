import { ArcRotateCamera, Vector3 } from "@babylonjs/core";
import { createPreview } from "./avatar.js";
import { defaultClothes } from "./clothes.js";
import { defaultLook } from "./look.js";
import { READY_AVATARS } from "./readyAvatars.js";

const WIDTH = 168;
const HEIGHT = 224;
const POSE = { x: 0, y: 0, z: 0, facing: 0, airborne: false, moving: false, time: 0 };

/**
 * Full-body pictures of the ready-made avatars, painted by the game itself.
 * One hidden preview paints them one at a time once the shop is open.
 */
export function createAvatarPictures() {
  let preview = null;
  let canvas = null;
  let camera = null;
  let studio = null;
  let awake = false;
  let busy = false;
  let slice = 0;
  const cache = new Map();
  const pictures = [];

  function ensure() {
    if (preview) return preview;
    canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    preview = createPreview(canvas);
    for (const mesh of preview.avatar.root.getChildMeshes()) mesh.isPickable = false;
    const scene = preview.avatar.root.getScene();
    studio = scene.activeCamera;
    camera = new ArcRotateCamera("avatarPictureCam", Math.PI / 2, Math.PI / 2.15, 2, Vector3.Zero(), scene);
    camera.fov = 0.55;
    camera.inputs.clear();
    scene.activeCamera = studio;
    return preview;
  }

  async function pump() {
    if (!awake || busy) return;
    for (let i = pictures.length - 1; i >= 0; i -= 1) {
      if (!pictures[i].img.isConnected && pictures[i].placed) pictures.splice(i, 1);
    }
    const next = pictures.find((picture) => !cache.has(picture.id));
    if (!next) return;
    busy = true;
    const { id } = next;
    const spec = READY_AVATARS[id];
    const { avatar } = ensure();
    const scene = avatar.root.getScene();
    if (spec) {
      avatar.apply({ ...defaultLook(), ...spec, clothes: { ...defaultClothes(), ...spec.clothes } });
      avatar.update(0, POSE);
      camera.alpha = Math.PI / 2 - (spec.yaw ?? 0);
      camera.beta = Math.PI / 2.05;
      camera.target.set(0, avatar.height * 0.48, 0);
      camera.radius = avatar.height * 1.85;
    }
    const shown = scene.meshes.filter((mesh) => mesh.isEnabled() && mesh.isVisible && mesh.subMeshes?.length);
    const ready = () => shown.every((mesh) => mesh.isReady(true));
    let url = "";
    for (let tries = 0; tries < 120 && !url; tries += 1) {
      const last = tries === 119;
      if (ready() || last) {
        try {
          scene.activeCamera = camera;
          scene.render();
          if (ready() || last) url = canvas.toDataURL("image/png");
        } catch {
          url = "";
        } finally {
          scene.activeCamera = studio;
        }
      }
      if (!url) await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (url) cache.set(id, url);
    for (const picture of pictures) if (picture.id === id && cache.get(id)) picture.img.src = cache.get(id);
    busy = false;
    if (performance.now() - slice < 40) {
      pump();
    } else {
      setTimeout(() => {
        slice = performance.now();
        pump();
      }, 0);
    }
  }

  return {
    picture(id, img) {
      const picture = { id, img, placed: false };
      pictures.push(picture);
      const hit = cache.get(id);
      if (hit) img.src = hit;
      queueMicrotask(() => {
        picture.placed = true;
      });
      pump();
    },
    wake() {
      awake = true;
      pump();
    },
  };
}
