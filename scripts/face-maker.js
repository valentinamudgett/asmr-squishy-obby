// Dev tool for the game author. Mixes the same face parts the game draws, previews them on the
// real avatar head, and downloads a transparent 512×536 PNG for public/faces/.
import { ArcRotateCamera, Color3, Color4, DirectionalLight, Engine, HemisphericLight, Scene, Vector3 } from "@babylonjs/core";
import { buildAvatar } from "../src/avatar.js";
import { CUSTOM_FACE, defaultFaceParts, drawFace, EYE_COLORS, FACE_PARTS, FACES, faceImageReady, onFaceImageLoad } from "../src/faces.js";
import { defaultLook, HAIR_STYLES, HAIR_SWATCHES, SKIN_SWATCHES } from "../src/look.js";

const FACE_W = 512;
const FACE_H = 536;
const FACE_FILES = [
  "glam",
  "starry",
  "winkblush",
  "cocoa",
  "honey",
  "lashy",
  "puppy",
  "softblush",
  "dreamy",
  "shysparkle",
  "winkooh",
  "heartwink",
  "sweetheart",
  "raven",
];

/** Photo faces that live in public/faces but are not in the in-game picker. */
const PHOTO_PREVIEWS = {
  raven: {
    src: "/faces/raven.png?v=42",
    crop: [0.2, 0.22, 0.8, 0.9],
    headWidth: 0.66,
    anchor: [0.58, 0.42],
    scaleY: 1.22,
  },
};

const look = defaultLook();
let parts = defaultFaceParts();
let tool = "parts";
let painting = false;
let lastPoint = null;
const undoStack = [];
let reference = null;
let photoFace = null;

const preview2d = document.querySelector("#preview-2d");
const preview3d = document.querySelector("#preview-3d");
const statusEl = document.querySelector("#status");
const paint = document.createElement("canvas");
paint.width = FACE_W;
paint.height = FACE_H;
const paintCtx = paint.getContext("2d", { willReadFrequently: true });
const face = document.createElement("canvas");
face.width = FACE_W;
face.height = FACE_H;
const faceCtx = face.getContext("2d");
const previewCtx = preview2d.getContext("2d");

function setStatus(text) {
  statusEl.textContent = text;
}

function snapshotPaint() {
  undoStack.push(paintCtx.getImageData(0, 0, FACE_W, FACE_H));
  if (undoStack.length > 40) undoStack.shift();
}

function undoPaint() {
  const last = undoStack.pop();
  if (!last) return;
  paintCtx.putImageData(last, 0, 0);
  compose();
}

function registerPhotoPreview(id) {
  const image = PHOTO_PREVIEWS[id];
  if (image && !FACES.some((face) => face.id === id)) {
    FACES.push({
      id,
      label: id,
      parts: { eyes: "glam", brows: "glam", mouth: "lips", cheeks: "none", extras: [], eyeColor: "#7a4a2e" },
      image,
    });
  }
  return Boolean(image || FACES.find((face) => face.id === id)?.image);
}

function compose() {
  faceCtx.clearRect(0, 0, FACE_W, FACE_H);
  if (photoFace) drawFace(faceCtx, photoFace, FACE_W, FACE_H);
  else {
    drawFace(faceCtx, CUSTOM_FACE, FACE_W, FACE_H, parts);
    faceCtx.drawImage(paint, 0, 0);
  }

  previewCtx.clearRect(0, 0, FACE_W, FACE_H);
  previewCtx.fillStyle = look.skinColor;
  previewCtx.fillRect(0, 0, FACE_W, FACE_H);
  previewCtx.drawImage(face, 0, 0);
  if (reference && document.querySelector("#ref-overlay").checked) {
    previewCtx.save();
    previewCtx.globalAlpha = Number(document.querySelector("#ref-opacity").value) / 100;
    previewCtx.drawImage(reference, 0, 0, FACE_W, FACE_H);
    previewCtx.restore();
  }
  if (!photoFace) stampAvatarFace();
}

function stampAvatarFace() {
  if (!avatarFace || photoFace) return;
  const ctx = avatarFace.getContext();
  ctx.clearRect(0, 0, FACE_W, FACE_H);
  ctx.drawImage(face, 0, 0);
  avatarFace.update();
}

function applyLook() {
  avatar.apply({
    ...look,
    face: photoFace ?? CUSTOM_FACE,
    faceParts: parts,
  });
  if (!photoFace) stampAvatarFace();
}

function refresh() {
  compose();
  applyLook();
}

function canvasPoint(event) {
  const box = preview2d.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * FACE_W,
    y: ((event.clientY - box.top) / box.height) * FACE_H,
  };
}

function stroke(from, to) {
  const size = Number(document.querySelector("#brush-size").value);
  const mirror = document.querySelector("#symmetry").checked;
  const color = document.querySelector("#brush-color").value;
  paintCtx.save();
  paintCtx.lineCap = "round";
  paintCtx.lineJoin = "round";
  paintCtx.lineWidth = size;
  if (tool === "eraser") {
    paintCtx.globalCompositeOperation = "destination-out";
    paintCtx.strokeStyle = "#000";
  } else {
    paintCtx.globalCompositeOperation = "source-over";
    paintCtx.strokeStyle = color;
  }
  const draw = (a, b) => {
    paintCtx.beginPath();
    paintCtx.moveTo(a.x, a.y);
    paintCtx.lineTo(b.x, b.y);
    paintCtx.stroke();
  };
  draw(from, to);
  if (mirror) draw({ x: FACE_W - from.x, y: from.y }, { x: FACE_W - to.x, y: to.y });
  paintCtx.restore();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

function fileName() {
  const raw = document.querySelector("#file-name").value.trim() || "face";
  return raw.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/\.png$/i, "");
}

function downloadPng() {
  compose();
  face.toBlob((blob) => {
    if (!blob) {
      setStatus("Could not make the PNG.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName()}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Downloaded ${fileName()}.png — drop it in public/faces/.`);
  }, "image/png");
}

function paintIcon(canvas, key, id) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = look.skinColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const preview = { ...parts, extras: [...parts.extras] };
  if (key === "extras") preview.extras = [id];
  else preview[key] = id;
  drawFace(ctx, CUSTOM_FACE, canvas.width, canvas.height, preview, { icon: true });
}

function renderPartButtons() {
  const root = document.querySelector("#part-groups");
  root.replaceChildren();
  for (const key of ["eyes", "brows", "mouth", "cheeks", "extras"]) {
    const group = document.createElement("div");
    group.className = "group";
    const title = document.createElement("h3");
    title.textContent = key[0].toUpperCase() + key.slice(1);
    const chips = document.createElement("div");
    chips.className = "chips";
    for (const part of FACE_PARTS[key]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip icon";
      button.title = part.label;
      button.dataset.part = key;
      button.dataset.id = part.id;
      const canvas = document.createElement("canvas");
      canvas.width = 108;
      canvas.height = 112;
      const caption = document.createElement("span");
      caption.textContent = part.label;
      button.append(canvas, caption);
      paintIcon(canvas, key, part.id);
      chips.append(button);
    }
    group.append(title, chips);
    root.append(group);
  }

  const colors = document.createElement("div");
  colors.className = "group";
  const title = document.createElement("h3");
  title.textContent = "Eye color";
  const chips = document.createElement("div");
  chips.className = "chips";
  chips.id = "eye-colors";
  for (const color of EYE_COLORS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.style.background = color;
    button.dataset.eye = color;
    button.title = color;
    chips.append(button);
  }
  const picker = document.createElement("input");
  picker.type = "color";
  picker.id = "eye-picker";
  picker.value = parts.eyeColor;
  chips.append(picker);
  colors.append(title, chips);
  root.append(colors);
  markChosen();
}

function markChosen() {
  document.querySelectorAll("[data-part]").forEach((button) => {
    const { part, id } = button.dataset;
    const on = part === "extras" ? parts.extras.includes(id) : parts[part] === id;
    button.classList.toggle("is-on", on);
  });
  document.querySelectorAll("[data-eye]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.eye === parts.eyeColor);
  });
  document.querySelectorAll("#skin-swatches .swatch").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.skin === look.skinColor);
  });
  document.querySelectorAll("#hair-swatches .swatch").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.hair === look.hairColor);
  });
}

function fillSwatches(root, colors, key) {
  root.replaceChildren();
  for (const color of colors) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.style.background = color;
    button.dataset[key] = color;
    button.title = color;
    root.append(button);
  }
}

function fillHair() {
  const select = document.querySelector("#hair");
  select.replaceChildren();
  for (const style of HAIR_STYLES) {
    const option = document.createElement("option");
    option.value = style.id;
    option.textContent = style.label;
    select.append(option);
  }
  select.value = look.hair;
}

function fillReferences() {
  const select = document.querySelector("#ref-face");
  for (const id of FACE_FILES) {
    const option = document.createElement("option");
    option.value = id === "raven" ? `/faces/${id}.png?v=42` : `/faces/${id}.png`;
    option.textContent = id;
    select.append(option);
  }
}

const engine = new Engine(preview3d, true, { preserveDrawingBuffer: true, antialias: true });
const scene = new Scene(engine);
scene.clearColor = new Color4(0.1, 0.07, 0.1, 1);
const hemi = new HemisphericLight("hemi", new Vector3(0.15, 1, 0.25), scene);
hemi.intensity = 1.05;
hemi.groundColor = new Color3(0.62, 0.5, 0.58);
const key = new DirectionalLight("key", new Vector3(-0.35, -0.55, 0.75), scene);
key.intensity = 0.78;
const fill = new DirectionalLight("fill", new Vector3(0.55, -0.2, 0.45), scene);
fill.intensity = 0.28;
const avatar = buildAvatar(scene);
const camera = new ArcRotateCamera("cam", Math.PI / 2, Math.PI / 2.05, 0.78, Vector3.Zero(), scene);
camera.fov = 0.6;
camera.minZ = 0.01;
camera.lowerRadiusLimit = 0.4;
camera.upperRadiusLimit = 2.4;
camera.attachControl(preview3d, true);
const avatarFace = scene.getMeshByName("avatarFaceMesh")?.material?.diffuseTexture ?? null;

function aimAtFace() {
  // Keep the current orbit when the head height changes, so the face stays in view.
  const y = avatar.height * 0.88;
  if (Math.abs(camera.target.y - y) < 1e-4) return;
  camera.setTarget(new Vector3(0, y, 0), false, true, true);
}

engine.runRenderLoop(() => {
  avatar.update(0, { x: 0, y: 0, z: 0, facing: 0, airborne: false, moving: false, time: 0 });
  aimAtFace();
  scene.render();
});
window.addEventListener("resize", () => engine.resize());
new ResizeObserver(() => engine.resize()).observe(preview3d);
engine.resize();

document.querySelector("#part-groups").addEventListener("click", (event) => {
  const button = event.target.closest("[data-part], [data-eye]");
  if (!button) return;
  if (button.dataset.eye) {
    parts.eyeColor = button.dataset.eye;
    document.querySelector("#eye-picker").value = parts.eyeColor;
  } else if (button.dataset.part === "extras") {
    const id = button.dataset.id;
    parts.extras = parts.extras.includes(id) ? parts.extras.filter((entry) => entry !== id) : [...parts.extras, id];
  } else {
    parts[button.dataset.part] = button.dataset.id;
  }
  photoFace = null;
  markChosen();
  document.querySelectorAll(".chip canvas").forEach((canvas) => {
    const chip = canvas.closest("[data-part]");
    paintIcon(canvas, chip.dataset.part, chip.dataset.id);
  });
  refresh();
});

document.querySelector("#part-groups").addEventListener("input", (event) => {
  if (event.target.id !== "eye-picker") return;
  parts.eyeColor = event.target.value.toLowerCase();
  markChosen();
  refresh();
});

document.querySelector("#skin-swatches").addEventListener("click", (event) => {
  const button = event.target.closest("[data-skin]");
  if (!button) return;
  look.skinColor = button.dataset.skin;
  document.querySelector("#skin-picker").value = look.skinColor;
  markChosen();
  document.querySelectorAll(".chip canvas").forEach((canvas) => {
    const chip = canvas.closest("[data-part]");
    paintIcon(canvas, chip.dataset.part, chip.dataset.id);
  });
  refresh();
});

document.querySelector("#skin-picker").addEventListener("input", (event) => {
  look.skinColor = event.target.value.toLowerCase();
  markChosen();
  refresh();
});

document.querySelector("#hair").addEventListener("change", (event) => {
  look.hair = event.target.value;
  applyLook();
});

document.querySelector("#hair-swatches").addEventListener("click", (event) => {
  const button = event.target.closest("[data-hair]");
  if (!button) return;
  look.hairColor = button.dataset.hair;
  document.querySelector("#hair-picker").value = look.hairColor;
  markChosen();
  applyLook();
});

document.querySelector("#hair-picker").addEventListener("input", (event) => {
  look.hairColor = event.target.value.toLowerCase();
  markChosen();
  applyLook();
});

document.querySelectorAll("[data-tool]").forEach((button) => {
  button.addEventListener("click", () => {
    tool = button.dataset.tool;
    document.querySelectorAll("[data-tool]").forEach((entry) => entry.classList.toggle("is-on", entry === button));
    preview2d.style.cursor = tool === "parts" ? "default" : "crosshair";
  });
});

preview2d.addEventListener("pointerdown", (event) => {
  if (tool === "parts") return;
  try {
    preview2d.setPointerCapture(event.pointerId);
  } catch {
    // Synthetic events used while testing may not support capture.
  }
  snapshotPaint();
  painting = true;
  lastPoint = canvasPoint(event);
  stroke(lastPoint, lastPoint);
  compose();
});

preview2d.addEventListener("pointermove", (event) => {
  if (!painting) return;
  const point = canvasPoint(event);
  stroke(lastPoint, point);
  lastPoint = point;
  compose();
});

const stopPaint = () => {
  painting = false;
  lastPoint = null;
};
preview2d.addEventListener("pointerup", stopPaint);
preview2d.addEventListener("pointercancel", stopPaint);

document.querySelector("#undo").addEventListener("click", undoPaint);
document.querySelector("#clear-paint").addEventListener("click", () => {
  snapshotPaint();
  paintCtx.clearRect(0, 0, FACE_W, FACE_H);
  compose();
});

document.querySelector("#download").addEventListener("click", downloadPng);
document.querySelector("#reset").addEventListener("click", () => {
  photoFace = null;
  parts = defaultFaceParts();
  snapshotPaint();
  paintCtx.clearRect(0, 0, FACE_W, FACE_H);
  markChosen();
  document.querySelector("#eye-picker").value = parts.eyeColor;
  document.querySelectorAll(".chip canvas").forEach((canvas) => {
    const chip = canvas.closest("[data-part]");
    paintIcon(canvas, chip.dataset.part, chip.dataset.id);
  });
  refresh();
  setStatus("Ready. Change parts, then download a transparent PNG.");
});

document.querySelector("#ref-face").addEventListener("change", async (event) => {
  const src = event.target.value;
  document.querySelector("#ref-file").value = "";
  if (!src) {
    reference = null;
    compose();
    return;
  }
  try {
    reference = await loadImage(src);
    setStatus(`Loaded ${src} as a reference.`);
    compose();
  } catch (error) {
    setStatus(error.message);
  }
});

document.querySelector("#ref-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  document.querySelector("#ref-face").value = "";
  const url = URL.createObjectURL(file);
  try {
    reference = await loadImage(url);
    setStatus(`Loaded ${file.name} as a reference.`);
    compose();
  } catch (error) {
    setStatus(error.message);
  } finally {
    URL.revokeObjectURL(url);
  }
});

document.querySelector("#ref-opacity").addEventListener("input", compose);
document.querySelector("#ref-overlay").addEventListener("change", compose);
document.querySelector("#ref-clear").addEventListener("click", () => {
  reference = null;
  document.querySelector("#ref-face").value = "";
  document.querySelector("#ref-file").value = "";
  setStatus("Cleared the reference overlay.");
  compose();
});

function showPhotoFace(id) {
  if (!registerPhotoPreview(id)) {
    setStatus("That PNG is not set up as a photo face yet.");
    return;
  }
  photoFace = id;
  if (id === "raven") {
    look.skinColor = "#e8c4b4";
    look.hair = "cloudcurls";
    look.hairColor = "#1a1418";
    document.querySelector("#skin-picker").value = look.skinColor;
    document.querySelector("#hair").value = look.hair;
    document.querySelector("#hair-picker").value = look.hairColor;
  }
  document.querySelector("#file-name").value = id;
  markChosen();
  refresh();
  setStatus(`Previewing photo face ${id} on the avatar.`);
}

document.querySelector("#ref-preview").addEventListener("click", () => {
  const src = document.querySelector("#ref-face").value;
  const id = src.match(/\/faces\/([^/.]+)\.png$/)?.[1];
  if (!id) {
    setStatus("Pick a face from public/faces first.");
    return;
  }
  showPhotoFace(id);
});

onFaceImageLoad(() => {
  if (!photoFace) return;
  compose();
  applyLook();
});

document.querySelector("#ref-as-base").addEventListener("click", () => {
  if (!reference) {
    setStatus("Load a reference PNG first.");
    return;
  }
  snapshotPaint();
  paintCtx.drawImage(reference, 0, 0, FACE_W, FACE_H);
  compose();
  setStatus("Copied the reference onto the paint layer.");
});

window.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    undoPaint();
  }
});

fillSwatches(document.querySelector("#skin-swatches"), SKIN_SWATCHES, "skin");
fillSwatches(document.querySelector("#hair-swatches"), HAIR_SWATCHES, "hair");
fillHair();
fillReferences();
renderPartButtons();
look.skinColor = document.querySelector("#skin-picker").value;
document.querySelector("#skin-picker").value = look.skinColor;
const requestedPhoto = new URLSearchParams(location.search).get("photo");
if (requestedPhoto && registerPhotoPreview(requestedPhoto)) showPhotoFace(requestedPhoto);
else {
  refresh();
  setStatus("Ready. Change parts, then download a transparent PNG.");
}

window.faceMaker = {
  getParts: () => ({ ...parts, extras: [...parts.extras] }),
  getFaceCanvas: () => face,
  getPreviewCanvas: () => preview2d,
  getPhotoFace: () => photoFace,
  showPhotoFace,
  downloadPng,
  photoReady: () => !photoFace || faceImageReady(photoFace),
};
