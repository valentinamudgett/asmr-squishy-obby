import { ArcRotateCamera, Vector3 } from "@babylonjs/core";
import { createPreview } from "./avatar.js";
import { hairPictureYaw } from "./hair.js";
import { defaultLook } from "./look.js";

const SIZE = 168;
const POSE = { x: 0, y: 0, z: 0, facing: 0, airborne: false, moving: false, time: 0 };

/**
 * Head-and-shoulders pictures of every hair style, painted by the game itself in the player's
 * hair color, skin, and body. One hidden preview paints them one at a time, and only once a
 * screen that shows them has been opened.
 */
export function createHairPictures() {
  let preview = null;
  let canvas = null;
  let camera = null;
  let studio = null;
  let awake = false;
  let busy = false;
  let slice = 0;
  let style = { body: "girl", hairColor: "#f4e2b8", skinColor: "#eab892" };
  const cache = new Map();
  /** Every image showing a hair style, with the style it shows. */
  const pictures = [];
  const eye = new Vector3();

  const keyOf = (id) => `${id}|${style.body}|${style.hairColor}|${style.skinColor}`;

  function ensure() {
    if (preview) return preview;
    canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    preview = createPreview(canvas);
    for (const mesh of preview.avatar.root.getChildMeshes()) mesh.isPickable = false;
    const scene = preview.avatar.root.getScene();
    studio = scene.activeCamera;
    camera = new ArcRotateCamera("hairPictureCam", Math.PI / 2, 1.42, 1, Vector3.Zero(), scene);
    camera.fov = 0.5;
    camera.inputs.clear();
    scene.activeCamera = studio;
    return preview;
  }

  async function pump() {
    if (!awake || busy) return;
    for (let i = pictures.length - 1; i >= 0; i -= 1) {
      if (!pictures[i].img.isConnected && pictures[i].placed) pictures.splice(i, 1);
    }
    const next = pictures.find((picture) => !cache.has(keyOf(picture.id)));
    if (!next) return;
    busy = true;
    const { id } = next;
    const key = keyOf(id);
    const { avatar } = ensure();
    const scene = avatar.root.getScene();
    avatar.apply({
      ...defaultLook(),
      body: style.body,
      hair: id,
      hairColor: style.hairColor,
      skinColor: style.skinColor,
      bow: false,
    });
    avatar.update(0, POSE);
    avatar.eye(eye);
    camera.alpha = Math.PI / 2 - hairPictureYaw(id);
    camera.target.set(0, eye.y - avatar.height * 0.035, 0);
    camera.radius = avatar.height * 0.95;
    // Only what's showing has to be ready: hidden outfit parts may never finish loading.
    const shown = scene.meshes.filter((mesh) => mesh.isEnabled() && mesh.isVisible && mesh.subMeshes?.length);
    const ready = () => shown.every((mesh) => mesh.isReady(true));
    let url = "";
    for (let tries = 0; tries < 120 && !url; tries += 1) {
      const last = tries === 119;
      if (ready() || last) {
        try {
          scene.activeCamera = camera;
          scene.render();
          // Read the canvas in the same task as the render, before the browser clears it.
          if (ready() || last) url = canvas.toDataURL("image/png");
        } catch {
          url = "";
        } finally {
          scene.activeCamera = studio;
        }
      }
      if (!url) await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (cache.size > 160) cache.clear();
    cache.set(key, url);
    if (url && key === keyOf(id)) {
      for (const picture of pictures) if (picture.id === id) picture.img.src = url;
    }
    busy = false;
    // Paint a few at a time, then let the page draw a frame.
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
    /** Shows hair style `id` in `img`, now if it's painted or as soon as it is. */
    picture(id, img) {
      const picture = { id, img, placed: false };
      pictures.push(picture);
      const hit = cache.get(keyOf(id));
      if (hit) img.src = hit;
      queueMicrotask(() => {
        picture.placed = true;
      });
      pump();
    },
    /** Repaints the pictures for the colors and body in `look`. */
    refresh(look) {
      style = { body: look.body, hairColor: look.hairColor, skinColor: look.skinColor };
      for (const picture of pictures) {
        const hit = cache.get(keyOf(picture.id));
        if (hit) picture.img.src = hit;
      }
      pump();
    },
    /** Starts painting. Until then nothing is made, so the game starts without the extra preview. */
    wake() {
      awake = true;
      pump();
    },
  };
}
