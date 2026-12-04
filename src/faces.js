import { t } from "./i18n.js";

const INK = "#1d1418";
const SOFT_INK = "rgba(70, 44, 50, 0.6)";
const LIP = "#a4585f";

/** The face built in the face maker. Its parts live in `look.faceParts`. */
export const CUSTOM_FACE = "custom";

/** Iris colors for the face maker. The first is the soft near-black of the ready-made faces. */
export const EYE_COLORS = ["#4a3a42", "#7a4a2e", "#3f7fd8", "#3aa06a", "#8a5ad8", "#e0558f", "#d94a3a", "#d9a520"];

/** Every part the face maker can pick. Brows, eyes, mouth, and cheeks are one each; extras stack. */
export const FACE_PARTS = {
  eyes: [
    { id: "sweet", label: t("faceEyes.sweet") },
    { id: "sparkle", label: t("faceEyes.sparkle") },
    { id: "round", label: t("faceEyes.round") },
    { id: "puppy", label: t("faceEyes.puppy") },
    { id: "relaxed", label: t("faceEyes.relaxed") },
    { id: "sleepy", label: t("faceEyes.sleepy") },
    { id: "wink", label: t("faceEyes.wink") },
    { id: "happy", label: t("faceEyes.happy") },
    { id: "lashlids", label: t("faceEyes.lashlids") },
    { id: "glam", label: t("faceEyes.glam") },
  ],
  brows: [
    { id: "none", label: t("faceBrows.none") },
    { id: "soft", label: t("faceBrows.soft") },
    { id: "worried", label: t("faceBrows.worried") },
    { id: "arched", label: t("faceBrows.arched") },
    { id: "raised", label: t("faceBrows.raised") },
    { id: "fierce", label: t("faceBrows.fierce") },
    { id: "glam", label: t("faceBrows.glam") },
  ],
  mouth: [
    { id: "tiny", label: t("faceMouth.tiny") },
    { id: "smile", label: t("faceMouth.smile") },
    { id: "ooh", label: t("faceMouth.ooh") },
    { id: "open", label: t("faceMouth.open") },
    { id: "kitty", label: t("faceMouth.kitty") },
    { id: "tongue", label: t("faceMouth.tongue") },
    { id: "pout", label: t("faceMouth.pout") },
    { id: "frown", label: t("faceMouth.frown") },
    { id: "lips", label: t("faceMouth.lips") },
    { id: "none", label: t("faceMouth.none") },
  ],
  cheeks: [
    { id: "none", label: t("faceCheeks.none") },
    { id: "soft", label: t("faceCheeks.soft") },
    { id: "rosy", label: t("faceCheeks.rosy") },
    { id: "shy", label: t("faceCheeks.shy") },
    { id: "dashes", label: t("faceCheeks.dashes") },
    { id: "hearts", label: t("faceCheeks.hearts") },
  ],
  extras: [
    { id: "nose", label: t("faceExtra.nose") },
    { id: "freckles", label: t("faceExtra.freckles") },
    { id: "starfreckles", label: t("faceExtra.starfreckles") },
    { id: "twinkle", label: t("faceExtra.twinkle") },
    { id: "tear", label: t("faceExtra.tear") },
    { id: "sweat", label: t("faceExtra.sweat") },
    { id: "bandage", label: t("faceExtra.bandage") },
    { id: "heart", label: t("faceExtra.heart") },
    { id: "star", label: t("faceExtra.star") },
    { id: "mole", label: t("faceExtra.mole") },
  ],
};

/**
 * The ready-made faces. The first is free. Each is a photo (see drawImageFace) with the skin cut
 * out; `parts` is the nearest face-maker look, kept for anything that draws a face without photos.
 */
export const FACES = [
  {
    id: "glam",
    label: t("face.glam"),
    parts: { eyes: "glam", brows: "glam", mouth: "lips", cheeks: "rosy", extras: [], eyeColor: "#7a4a2e" },
    image: { src: "/faces/glam.png", crop: [0.04, 0.3, 0.96, 0.985], headWidth: 1.1, anchor: [0.55, 0.46], scaleY: 1.05 },
  },
  {
    id: "starry",
    label: t("face.starry"),
    parts: { eyes: "lashlids", brows: "none", mouth: "none", cheeks: "shy", extras: ["starfreckles"] },
    image: { src: "/faces/starry.png", crop: [0.05, 0.3, 0.95, 0.8], headWidth: 1, anchor: [0.495, 0.42], scaleY: 1.25, sideFade: 0.3 },
  },
  {
    id: "winkblush",
    label: t("face.winkblush"),
    parts: { eyes: "wink", brows: "arched", mouth: "lips", cheeks: "rosy", extras: [], eyeColor: "#3f7fd8" },
    image: { src: "/faces/winkblush.png", crop: [0.02, 0.2, 0.98, 0.91], headWidth: 1.1, anchor: [0.47, 0.46], scaleY: 1.12, sideFade: 0.32, tile: [0.07, 0, 0.93, 1] },
  },
  {
    id: "cocoa",
    label: t("face.cocoa"),
    parts: { eyes: "relaxed", brows: "arched", mouth: "lips", cheeks: "soft", extras: ["nose"], eyeColor: "#7a4a2e" },
    image: { src: "/faces/cocoa.png", crop: [0.06, 0.22, 0.94, 0.96], headWidth: 0.72, anchor: [0.53, 0.46], scaleY: 1.09, tile: [0.19, 0.2, 0.81, 1] },
  },
];

export function defaultFaceParts() {
  return { eyes: "sparkle", brows: "soft", mouth: "smile", cheeks: "soft", extras: [], eyeColor: EYE_COLORS[0] };
}

/** Keeps only known part ids and a valid eye color from saved or received face-maker parts. */
export function cleanFaceParts(data) {
  const parts = defaultFaceParts();
  if (!data || typeof data !== "object") return parts;
  for (const key of ["eyes", "brows", "mouth", "cheeks"]) {
    if (FACE_PARTS[key].some((part) => part.id === data[key])) parts[key] = data[key];
  }
  if (Array.isArray(data.extras)) {
    parts.extras = FACE_PARTS.extras.map((part) => part.id).filter((id) => data.extras.includes(id));
  }
  if (typeof data.eyeColor === "string" && /^#[0-9a-fA-F]{6}$/.test(data.eyeColor)) parts.eyeColor = data.eyeColor.toLowerCase();
  return parts;
}

/**
 * Draws a face expression into a transparent canvas area of size w × h. `custom` draws the
 * face-maker `parts`; `scream` is the lava-fall yell. Photo faces draw nothing until their
 * photo has loaded (see onFaceImageLoad); `icon` fills a picker tile with the photo instead of
 * placing it where the head's face texture expects it.
 */
export function drawFace(ctx, id, w, h, parts, { icon = false } = {}) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const face = FACES.find((entry) => entry.id === id);
  if (id === "scream") drawScream(ctx, w, h);
  else if (face?.image) drawImageFace(ctx, face.image, w, h, icon);
  else {
    const preset = (face ?? FACES[0]).parts;
    if (icon) {
      // The texture spreads features around the whole head; zoom so a tile shows just the face.
      ctx.translate(w / 2, h / 2);
      ctx.scale(1.7, 1.7);
      ctx.translate(-w / 2, -h / 2);
    }
    drawParts(ctx, w, h, id === CUSTOM_FACE ? cleanFaceParts(parts) : { eyeColor: EYE_COLORS[0], ...preset });
  }
  ctx.restore();
}

// Half the angle, in radians, that the face texture wraps around the head (facePatch in avatar.js).
const FACE_WRAP = 0.85;
const faceImages = new Map();
const imageListeners = new Set();

/** Calls `listener` each time a face photo finishes loading. Returns a function that stops it. */
export function onFaceImageLoad(listener) {
  imageListeners.add(listener);
  return () => imageListeners.delete(listener);
}

/** True when `id` is not a photo face, or its photo is ready to draw. */
export function faceImageReady(id) {
  const image = FACES.find((face) => face.id === id)?.image;
  return !image || Boolean(faceImage(image));
}

function faceImage(image) {
  if (faceImages.has(image.src)) return faceImages.get(image.src);
  faceImages.set(image.src, null);
  if (typeof Image === "undefined" || typeof document === "undefined") return null;
  const photo = new Image();
  photo.onload = () => {
    faceImages.set(image.src, image.clean ? cropPhoto(photo, image.crop) : cutOutSkin(photo, image));
    for (const listener of imageListeners) listener();
  };
  photo.src = image.src;
  return null;
}

for (const face of FACES) if (face.image) faceImage(face.image);

function drawImageFace(ctx, image, w, h, icon) {
  const art = faceImage(image);
  if (!art) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (icon) {
    // `tile` (fractions of the crop) keeps tiles to the part of the photo the head shows.
    const [l, t, r, b] = image.tile ?? [0, 0, 1, 1];
    const sx = l * art.width;
    const sy = t * art.height;
    const sw = (r - l) * art.width;
    const sh = (b - t) * art.height;
    const scale = Math.max(w / sw, h / sh);
    ctx.drawImage(art, sx, sy, sw, sh, (w - sw * scale) / 2, (h - sh * scale) / 2, sw * scale, sh * scale);
    return;
  }
  // The face texture wraps around the head, so each column is pulled from where a front-on
  // photo would show that angle. `headWidth` is how much of the photo's width spans the head,
  // and `anchor` pins a photo row (the eyes) to a texture row; `scaleY` is texture height per photo height.
  const [left, top, right, bottom] = image.crop;
  const { headWidth = 1, anchor = [0.5, 0.45], scaleY = 1 } = image;
  const y0 = (anchor[1] + (top - anchor[0]) * scaleY) * h;
  const y1 = (anchor[1] + (bottom - anchor[0]) * scaleY) * h;
  const step = Math.max(1, Math.round(w / 256));
  for (let px = 0; px < w; px += step) {
    const angle = -FACE_WRAP + ((px + step / 2) / w) * FACE_WRAP * 2;
    const photoX = 0.5 + (Math.sin(angle) * headWidth) / 2;
    const nextX = 0.5 + (Math.sin(angle + (step / w) * FACE_WRAP * 2) * headWidth) / 2;
    const sx = ((photoX - left) / (right - left)) * art.width;
    const sw = Math.max(0.5, ((nextX - photoX) / (right - left)) * art.width);
    if (sx + sw <= 0 || sx >= art.width) continue;
    ctx.drawImage(art, sx, 0, sw, art.height, px, y0, step, y1 - y0);
  }
}

/**
 * Turns the photo's skin transparent so the player's own skin tone shows through. The skin color
 * is estimated locally (a blur that ignores features), then every pixel becomes the least-opaque
 * color that still reproduces the photo over that skin, so lashes stay solid and blush and
 * shading stay as soft tints. The crop edges feather out so no head outline is left.
 */
function cutOutSkin(photo, { crop = [0, 0, 1, 1], headWidth = 1, sideFade = 0.16 }) {
  const art = cropPhoto(photo, crop);
  const { width, height } = art;
  const ctx = art.getContext("2d", { willReadFrequently: true });
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;

  const outside = photoBackdrop(data, width, height);
  const skin = medianSkin(data, width, height);
  let weights = new Float32Array(width * height);
  for (let i = 0; i < weights.length; i += 1) weights[i] = outside[i] ? 0 : skinWeight(distance(data, i * 4, skin), 45, 75);
  let background = blurredSkin(data, weights, width, height, skin, 0.2);
  for (let i = 0; i < weights.length; i += 1) {
    weights[i] = outside[i] ? 0 : skinWeight(distance(data, i * 4, background, i * 4), 12, 28);
  }
  background = blurredSkin(data, weights, width, height, skin, 0.08);

  const feather = Math.max(3, Math.round(Math.min(width, height) * 0.05));
  // Only the columns between these wrap onto the head (see drawImageFace), so the sides fade there.
  const reach = (Math.sin(FACE_WRAP) * headWidth) / 2;
  const shownLeft = Math.max(0, (0.5 - reach - crop[0]) / (crop[2] - crop[0])) * width;
  const shownRight = Math.min(1, (0.5 + reach - crop[0]) / (crop[2] - crop[0])) * width;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (outside[y * width + x]) {
        data[i + 3] = 0;
        continue;
      }
      let darker = 0;
      let lighter = 0;
      for (let c = 0; c < 3; c += 1) {
        const p = data[i + c];
        const s = Math.min(254, Math.max(1, background[i + c]));
        if (p < s) darker = Math.max(darker, (s - p) / s);
        else lighter = Math.max(lighter, (p - s) / (255 - s));
      }
      // Lighter-than-skin pixels are only eye whites and sparkles; faint ones are photo lighting.
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y) / feather;
      let alpha = Math.max(darker * smooth(0.03, 0.1, darker), lighter * smooth(0.22, 0.45, lighter));
      // Faint shading near the sides, top and a chin-cut bottom is the photo head's own lighting; lashes there stay.
      const across = Math.min(x - shownLeft, shownRight - 1 - x) / ((shownRight - shownLeft) * sideFade);
      const side = Math.min(across, y / (height * 0.15), (height - 1 - y) / (height * 0.12));
      alpha *= smooth(0, 1, edge) * Math.max(smooth(0.2, 1, side), smooth(0.3, 0.6, alpha));
      if (alpha <= 0.004) {
        data[i + 3] = 0;
        continue;
      }
      for (let c = 0; c < 3; c += 1) {
        const s = background[i + c];
        data[i + c] = Math.min(255, Math.max(0, (data[i + c] - (1 - alpha) * s) / alpha));
      }
      data[i + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return art;
}

function cropPhoto(photo, crop = [0, 0, 1, 1]) {
  const width = Math.round((crop[2] - crop[0]) * photo.width);
  const height = Math.round((crop[3] - crop[1]) * photo.height);
  const art = document.createElement("canvas");
  art.width = width;
  art.height = height;
  art
    .getContext("2d", { willReadFrequently: true })
    .drawImage(photo, Math.round(crop[0] * photo.width), Math.round(crop[1] * photo.height), width, height, 0, 0, width, height);
  return art;
}

/** Marks the pale or near-black backdrop around the head (reached from the border), grown a little to drop its fringe. */
function photoBackdrop(data, width, height) {
  const pale = (p) => {
    const i = p * 4;
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    return (low > 215 && high - low < 14) || high < 45;
  };
  let outside = new Uint8Array(width * height);
  const stack = [];
  for (let x = 0; x < width; x += 1) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y += 1) stack.push(y * width, y * width + width - 1);
  while (stack.length) {
    const p = stack.pop();
    if (outside[p] || !pale(p)) continue;
    outside[p] = 1;
    const x = p % width;
    if (x > 0) stack.push(p - 1);
    if (x < width - 1) stack.push(p + 1);
    if (p >= width) stack.push(p - width);
    if (p < width * (height - 1)) stack.push(p + width);
  }
  for (let grow = 0; grow < Math.max(2, Math.round(width / 70)); grow += 1) {
    const next = outside.slice();
    for (let p = 0; p < outside.length; p += 1) {
      if (outside[p]) continue;
      const x = p % width;
      if ((x > 0 && outside[p - 1]) || (x < width - 1 && outside[p + 1]) || outside[p - width] || outside[p + width]) next[p] = 1;
    }
    outside = next;
  }
  return outside;
}

function medianSkin(data, width, height) {
  const samples = [[], [], []];
  for (let y = 0; y < height * 0.12; y += 1) {
    for (let x = Math.round(width * 0.3); x < width * 0.7; x += 1) {
      for (let c = 0; c < 3; c += 1) samples[c].push(data[(y * width + x) * 4 + c]);
    }
  }
  return samples.map((values) => values.sort((a, b) => a - b)[values.length >> 1] ?? 200);
}

function distance(data, i, color, j = 0) {
  return Math.hypot(data[i] - color[j], data[i + 1] - color[j + 1], data[i + 2] - color[j + 2]);
}

function skinWeight(d, near, far) {
  return 1 - smooth(near, far, d);
}

function smooth(edge0, edge1, value) {
  const k = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

/** A wide blur of only the skin pixels (weighted by `weights`), so features don't darken it. */
function blurredSkin(data, weights, width, height, fallback, radius) {
  const r = Math.max(2, Math.round(Math.min(width, height) * radius));
  const layers = [weights, ...[0, 1, 2].map((c) => weights.map((weight, i) => weight * data[i * 4 + c]))];
  for (const layer of layers) for (let pass = 0; pass < 3; pass += 1) boxBlur(layer, width, height, r);
  const background = new Float32Array(width * height * 4);
  // A little of the overall skin color keeps nearly feature-only areas from going blotchy.
  const lean = 0.02;
  for (let i = 0; i < weights.length; i += 1) {
    const total = layers[0][i] + lean;
    for (let c = 0; c < 3; c += 1) background[i * 4 + c] = (layers[c + 1][i] + lean * fallback[c]) / total;
  }
  return background;
}

/** In-place box average along rows then columns; the window shrinks at the edges. */
function boxBlur(values, width, height, r) {
  const sums = new Float32Array(Math.max(width, height) + 1);
  const line = new Float32Array(Math.max(width, height));
  for (const [count, steps, stride, step] of [
    [width, height, 1, width],
    [height, width, width, 1],
  ]) {
    for (let s = 0; s < steps; s += 1) {
      const start = s * step;
      for (let k = 0; k < count; k += 1) sums[k + 1] = sums[k] + values[start + k * stride];
      for (let k = 0; k < count; k += 1) line[k] = (sums[Math.min(count, k + r + 1)] - sums[Math.max(0, k - r)]) / (2 * r + 1);
      for (let k = 0; k < count; k += 1) values[start + k * stride] = line[k];
    }
  }
}

function drawParts(ctx, w, h, parts) {
  CHEEKS[parts.cheeks]?.(ctx, w, h);
  for (const id of parts.extras) if (UNDER.has(id)) EXTRAS[id](ctx, w, h);
  BROWS[parts.brows]?.(ctx, w, h);
  EYES[parts.eyes]?.(ctx, w, h, parts.eyeColor);
  MOUTHS[parts.mouth]?.(ctx, w, h);
  for (const id of parts.extras) if (!UNDER.has(id)) EXTRAS[id](ctx, w, h);
}

const EYE_Y = 0.45;
/** Eye centers, left then right. `out` points from each eye toward its outer corner. */
const EYE_SIDES = [
  { x: 0.355, out: -1 },
  { x: 0.645, out: 1 },
];

function mix(a, b, k) {
  const channel = (hex, at) => Number.parseInt(hex.slice(at, at + 2), 16);
  const parts = [1, 3, 5].map((at) => Math.round(channel(a, at) * (1 - k) + channel(b, at) * k));
  return `#${parts.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function ellipse(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.closePath();
}

function star(ctx, x, y, r, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const radius = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bezierPoint(p0, p1, p2, p3, k) {
  const m = 1 - k;
  return [
    m * m * m * p0[0] + 3 * m * m * k * p1[0] + 3 * m * k * k * p2[0] + k * k * k * p3[0],
    m * m * m * p0[1] + 3 * m * m * k * p1[1] + 3 * m * k * k * p2[1] + k * k * k * p3[1],
  ];
}

/**
 * One big glossy anime eye: an almond opening filled by a dark iris that fades to `color` at the
 * bottom, white highlights, a thick upper lash line with a flick at the outer corner.
 * `lid` (0–1) lowers the upper lid for sleepy looks; `size` grows the eye; `shine` picks the highlight.
 */
function animeEye(ctx, w, h, side, color, { lid = 0, size = 1, shine = "heart" } = {}) {
  const cx = w * side.x;
  const cy = h * EYE_Y;
  const out = side.out;
  const sx = (v) => v * w * size;
  const sy = (v) => v * h * size;
  const inner = [cx - out * sx(0.062), cy + sy(0.014)];
  const outer = [cx + out * sx(0.07), cy - sy(0.002)];
  const topY = cy - sy(0.088) + lid * sy(0.085);
  const top = [inner, [cx - out * sx(0.045), topY], [cx + out * sx(0.04), topY - sy(0.006)], outer];
  const bottom = [outer, [cx + out * sx(0.052), cy + sy(0.078)], [cx - out * sx(0.046), cy + sy(0.074)], inner];
  const opening = () => {
    ctx.beginPath();
    ctx.moveTo(...inner);
    ctx.bezierCurveTo(...top[1], ...top[2], ...outer);
    ctx.bezierCurveTo(...bottom[1], ...bottom[2], ...inner);
    ctx.closePath();
  };

  opening();
  ctx.fillStyle = "#f6f0f2";
  ctx.fill();
  ctx.save();
  opening();
  ctx.clip();
  const ix = cx + out * sx(0.004);
  const iy = cy + sy(0.008);
  const rx = sx(0.05);
  const ry = sy(0.08);
  const iris = ctx.createLinearGradient(0, iy - ry, 0, iy + ry);
  iris.addColorStop(0, "#0a0609");
  iris.addColorStop(0.45, mix(color, "#0a0609", 0.6));
  iris.addColorStop(1, mix(color, "#ffffff", 0.18));
  ctx.fillStyle = iris;
  ellipse(ctx, ix, iy, rx, ry);
  ctx.fill();
  ctx.fillStyle = "rgba(6, 3, 5, 0.7)";
  ellipse(ctx, ix, iy - ry * 0.05, rx * 0.46, ry * 0.5);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  ellipse(ctx, ix, iy + ry * 0.62, rx * 0.7, ry * 0.25);
  ctx.fill();
  // Lid shadow over the top of the iris.
  const shade = ctx.createLinearGradient(0, topY, 0, topY + sy(0.05));
  shade.addColorStop(0, "rgba(10, 5, 8, 0.75)");
  shade.addColorStop(1, "rgba(10, 5, 8, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(cx - sx(0.1), topY - sy(0.02), sx(0.2), sy(0.08));
  ctx.fillStyle = "#ffffff";
  const hx = ix + rx * 0.22;
  const hy = Math.max(iy - ry * 0.14, topY + sy(0.035));
  if (shine === "heart") {
    heart(ctx, hx, hy, rx * 0.36);
    ctx.fill();
  } else if (shine === "star") {
    star(ctx, hx, hy - ry * 0.05, rx * 0.5, 4, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix - rx * 0.4, iy - ry * 0.25, rx * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(hx + rx * 0.05, hy - ry * 0.12, rx * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(ix - rx * 0.36, iy + ry * 0.38, rx * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // The thick upper lash line, a flick out past the corner, and a couple of lashes.
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = sx(0.02) + lid * sx(0.008);
  ctx.beginPath();
  ctx.moveTo(...inner);
  ctx.bezierCurveTo(...top[1], ...top[2], ...outer);
  ctx.stroke();
  const base = bezierPoint(...top, 0.62);
  ctx.beginPath();
  ctx.moveTo(...base);
  ctx.quadraticCurveTo(outer[0], base[1] - sy(0.004), outer[0] + out * sx(0.03), outer[1] - sy(0.04));
  ctx.quadraticCurveTo(outer[0] + out * sx(0.008), outer[1] - sy(0.005), ...outer);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = sx(0.007);
  for (const along of [0.78, 0.9]) {
    const [x, y] = bezierPoint(...top, along);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + out * sx(0.022), y - sy(0.035) + along * sy(0.01));
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(29, 20, 24, 0.45)";
  ctx.lineWidth = sx(0.006);
  ctx.beginPath();
  ctx.moveTo(...outer);
  ctx.bezierCurveTo(...bottom[1], ...bezierPoint(...bottom, 0.45), ...bezierPoint(...bottom, 0.55));
  ctx.stroke();
  if (lid > 0.3) {
    // The lid crease above a lowered lid.
    ctx.strokeStyle = SOFT_INK;
    ctx.lineWidth = sx(0.006);
    ctx.beginPath();
    ctx.moveTo(cx - out * sx(0.045), topY - sy(0.03));
    ctx.quadraticCurveTo(cx, topY - sy(0.045), cx + out * sx(0.06), topY - sy(0.025));
    ctx.stroke();
  }
}

/** A closed, winking eye: a thick upper line and a thin lower one, meeting at the inner corner. */
function winkEye(ctx, w, h, side) {
  const cx = w * side.x;
  const cy = h * EYE_Y;
  const out = side.out;
  const corner = [cx - out * w * 0.055, cy + h * 0.005];
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.02;
  ctx.beginPath();
  ctx.moveTo(...corner);
  ctx.quadraticCurveTo(cx, cy - h * 0.035, cx + out * w * 0.065, cy - h * 0.028);
  ctx.stroke();
  ctx.lineWidth = w * 0.011;
  ctx.beginPath();
  ctx.moveTo(...corner);
  ctx.quadraticCurveTo(cx, cy + h * 0.025, cx + out * w * 0.06, cy + h * 0.022);
  ctx.stroke();
}

/** A happy closed eye: an upward curve with a lash at the outer end. */
function happyEye(ctx, w, h, side) {
  const cx = w * side.x;
  const cy = h * EYE_Y;
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.018;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.058, cy + h * 0.02);
  ctx.quadraticCurveTo(cx, cy - h * 0.06, cx + w * 0.058, cy + h * 0.02);
  ctx.stroke();
  ctx.lineWidth = w * 0.008;
  ctx.beginPath();
  ctx.moveTo(cx + side.out * w * 0.05, cy + h * 0.008);
  ctx.lineTo(cx + side.out * w * 0.075, cy - h * 0.012);
  ctx.stroke();
}

/** Closed eyes drawn as thick dark lids, lashes flicking up off the top and a crease above. */
function lashLid(ctx, w, h, side) {
  const cx = w * side.x;
  const cy = h * EYE_Y;
  const out = side.out;
  const inner = [cx - out * w * 0.062, cy + h * 0.018];
  const outer = [cx + out * w * 0.07, cy + h * 0.012];
  const top = [inner, [cx - out * w * 0.04, cy - h * 0.05], [cx + out * w * 0.045, cy - h * 0.055], outer];
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(...inner);
  ctx.bezierCurveTo(...top[1], ...top[2], ...outer);
  ctx.bezierCurveTo(cx + out * w * 0.04, cy - h * 0.018, cx - out * w * 0.035, cy - h * 0.016, ...inner);
  ctx.fill();
  const base = bezierPoint(...top, 0.7);
  ctx.beginPath();
  ctx.moveTo(...base);
  ctx.quadraticCurveTo(outer[0] + out * w * 0.015, outer[1] - h * 0.02, outer[0] + out * w * 0.035, outer[1] - h * 0.045);
  ctx.quadraticCurveTo(outer[0] + out * w * 0.01, outer[1] - h * 0.005, ...outer);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.007;
  for (const along of [0.4, 0.55, 0.7, 0.82]) {
    const [x, y] = bezierPoint(...top, along);
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.004);
    ctx.lineTo(x + out * w * (0.004 + along * 0.016), y - h * (0.022 + along * 0.008));
    ctx.stroke();
  }
  ctx.strokeStyle = SOFT_INK;
  ctx.lineWidth = w * 0.006;
  ctx.beginPath();
  ctx.moveTo(cx - out * w * 0.04, cy - h * 0.07);
  ctx.quadraticCurveTo(cx, cy - h * 0.095, cx + out * w * 0.055, cy - h * 0.065);
  ctx.stroke();
}

/**
 * The glam face, laid out from a reference photo: positions are fractions of that photo, with the
 * eyes measured as `u` out from the middle. Soft edges come from a canvas blur where supported.
 */
function glamSpace(ctx, w, h) {
  const X = (x) => (0.5 + (x - 0.49) * 0.9) * w;
  const Y = (y) => (0.16 + y * 0.74) * h;
  const S = (size) => size * 0.9 * w;
  const soft = (amount) => {
    if ("filter" in ctx) ctx.filter = amount ? `blur(${amount * w}px)` : "none";
  };
  const glowAt = (x, y, rx, ry, rgb, alpha) => glow(ctx, x, y, rx, ry, rgb, alpha);
  return { X, Y, S, soft, glow: glowAt };
}

function glamBrows(ctx, w, h) {
  const { X, Y, soft } = glamSpace(ctx, w, h);
  for (const side of [-1, 1]) {
    const at = (u, y) => [X(0.49 + side * u), Y(y)];
    // A long, soft, low arch: thick at the inner end, thinning out to the tail.
    soft(0.004);
    ctx.fillStyle = "rgba(42, 23, 15, 0.88)";
    ctx.beginPath();
    ctx.moveTo(...at(0.06, 0.2));
    ctx.lineTo(...at(0.065, 0.163));
    ctx.quadraticCurveTo(...at(0.14, 0.13), ...at(0.22, 0.12));
    ctx.quadraticCurveTo(...at(0.36, 0.125), ...at(0.46, 0.21));
    ctx.quadraticCurveTo(...at(0.34, 0.155), ...at(0.22, 0.157));
    ctx.quadraticCurveTo(...at(0.14, 0.167), ...at(0.06, 0.2));
    ctx.fill();
    soft(0);
  }
}

function glamEyes(ctx, w, h, color) {
  const { X, Y, S, soft, glow: shadow } = glamSpace(ctx, w, h);
  for (const side of [-1, 1]) {
    const at = (u, y) => [X(0.49 + side * u), Y(y)];
    shadow(...at(0.25, 0.33), S(0.21), S(0.11), "104, 56, 38", 0.42);
    shadow(...at(0.33, 0.3), S(0.1), S(0.05), "60, 30, 20", 0.35);

    // Sleepy almond eyes: the heavy upper lid hides the top of a big glossy iris.
    const inner = at(0.11, 0.405);
    const outer = at(0.4, 0.31);
    const lid = [inner, at(0.15, 0.32), at(0.3, 0.27), outer];
    const lower = [outer, at(0.34, 0.41), at(0.2, 0.45), inner];
    const opening = () => {
      ctx.beginPath();
      ctx.moveTo(...inner);
      ctx.bezierCurveTo(...lid[1], ...lid[2], ...outer);
      ctx.bezierCurveTo(...lower[1], ...lower[2], ...inner);
    };
    opening();
    ctx.fillStyle = "#e4d6ce";
    ctx.fill();
    ctx.save();
    opening();
    ctx.clip();
    const [ix, iy] = at(0.235, 0.365);
    const iris = ctx.createRadialGradient(ix, iy, 0, ix, iy, S(0.068));
    iris.addColorStop(0, mix(color, "#000000", 0.35));
    iris.addColorStop(0.7, mix(color, "#000000", 0.68));
    iris.addColorStop(1, "#0e0806");
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(ix, iy, S(0.068), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#060302";
    ctx.beginPath();
    ctx.arc(ix, iy, S(0.026), 0, Math.PI * 2);
    ctx.fill();
    const lidShade = ctx.createLinearGradient(0, Y(0.26), 0, Y(0.37));
    lidShade.addColorStop(0, "rgba(30, 14, 8, 0.65)");
    lidShade.addColorStop(1, "rgba(30, 14, 8, 0)");
    ctx.fillStyle = lidShade;
    ctx.fillRect(Math.min(inner[0], outer[0]), Y(0.24), Math.abs(outer[0] - inner[0]), Y(0.46) - Y(0.24));
    shadow(...at(0.215, 0.345), S(0.018), S(0.018), "255, 255, 255", 1);
    shadow(...at(0.27, 0.4), S(0.008), S(0.008), "255, 255, 255", 0.8);
    ctx.restore();

    soft(0.002);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = S(0.022);
    ctx.beginPath();
    ctx.moveTo(...inner);
    ctx.bezierCurveTo(...lid[1], ...lid[2], ...outer);
    ctx.stroke();
    // The thick outer lashes that flick up past the corner of the eye.
    ctx.beginPath();
    ctx.moveTo(...bezierPoint(...lid, 0.5));
    ctx.quadraticCurveTo(...at(0.38, 0.255), ...at(0.46, 0.25));
    ctx.quadraticCurveTo(...at(0.43, 0.3), ...outer);
    for (let along = 0.95; along >= 0.5; along -= 0.05) ctx.lineTo(...bezierPoint(...lid, along));
    ctx.fill();
    // Spiky lashes, each a thin tapered sliver, growing longer and leaning out toward the corner.
    const lash = (x, y, length, lean, base) => {
      ctx.beginPath();
      ctx.moveTo(x - base, y + base * 0.5);
      ctx.quadraticCurveTo(x + side * length * lean * 0.2, y - length * 0.7, x + side * length * lean, y - length);
      ctx.lineTo(x + base, y + base * 0.5);
      ctx.fill();
    };
    for (let along = 0.15; along <= 1.001; along += 0.07) {
      const [x, y] = bezierPoint(...lid, along);
      lash(x, y, S(0.028 + along * along * 0.045), 0.2 + along * 0.7, S(0.008));
    }
    for (const [u, y, length] of [
      [0.42, 0.29, 0.05],
      [0.45, 0.27, 0.042],
    ]) {
      lash(...at(u, y), S(length), 0.9, S(0.008));
    }
    ctx.strokeStyle = "rgba(30, 15, 10, 0.55)";
    ctx.lineWidth = S(0.008);
    ctx.beginPath();
    ctx.moveTo(...outer);
    ctx.bezierCurveTo(...at(0.36, 0.4), ...at(0.28, 0.44), ...bezierPoint(...lower, 0.55));
    ctx.stroke();
    soft(0);
  }
}

/** Big, puffy, nude-pink lips with soft edges and a glossy lower lip, and a soft nose shadow above. */
function glamLips(ctx, w, h) {
  const { X, Y, S, soft, glow: shade } = glamSpace(ctx, w, h);
  shade(X(0.49), Y(0.575), S(0.05), S(0.02), "140, 70, 50", 0.2);
  for (const side of [-1, 1]) shade(X(0.49 + side * 0.022), Y(0.58), S(0.012), S(0.008), "110, 50, 40", 0.3);
  const left = [X(0.345), Y(0.712)];
  const right = [X(0.635), Y(0.712)];
  const seam = () => ctx.quadraticCurveTo(X(0.49), Y(0.722), ...right);
  soft(0.003);
  const upper = ctx.createLinearGradient(0, Y(0.62), 0, Y(0.715));
  upper.addColorStop(0, "#c47b7d");
  upper.addColorStop(1, "#ae6169");
  ctx.fillStyle = upper;
  ctx.beginPath();
  ctx.moveTo(...left);
  ctx.bezierCurveTo(X(0.37), Y(0.655), X(0.43), Y(0.612), X(0.49), Y(0.642));
  ctx.bezierCurveTo(X(0.55), Y(0.612), X(0.61), Y(0.655), ...right);
  ctx.quadraticCurveTo(X(0.49), Y(0.722), ...left);
  ctx.fill();
  const lower = ctx.createRadialGradient(X(0.49), Y(0.765), 0, X(0.49), Y(0.765), S(0.16));
  lower.addColorStop(0, "#ecb3aa");
  lower.addColorStop(0.6, "#d08a86");
  lower.addColorStop(1, "#bd6f72");
  ctx.fillStyle = lower;
  ctx.beginPath();
  ctx.moveTo(...left);
  seam();
  ctx.bezierCurveTo(X(0.62), Y(0.8), X(0.56), Y(0.848), X(0.49), Y(0.848));
  ctx.bezierCurveTo(X(0.42), Y(0.848), X(0.36), Y(0.8), ...left);
  ctx.fill();
  ctx.strokeStyle = "#7e3a42";
  ctx.lineWidth = S(0.01);
  ctx.beginPath();
  ctx.moveTo(...left);
  seam();
  ctx.stroke();
  soft(0);
  for (const corner of [left, right]) shade(...corner, S(0.025), S(0.02), "120, 50, 50", 0.3);
  shade(X(0.49), Y(0.77), S(0.06), S(0.018), "255, 255, 255", 0.55);
  shade(X(0.44), Y(0.655), S(0.025), S(0.01), "255, 255, 255", 0.35);
}

const EYES = {
  sweet(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, color);
  },
  sparkle(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, color, { size: 1.08, shine: "star" });
  },
  round(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, color, { shine: "round" });
  },
  puppy(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, mix(color, "#0a0609", 0.35), { size: 1.18, shine: "round" });
  },
  relaxed(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, color, { lid: 0.42 });
  },
  sleepy(ctx, w, h, color) {
    for (const side of EYE_SIDES) animeEye(ctx, w, h, side, color, { lid: 0.68, shine: "round" });
  },
  wink(ctx, w, h, color) {
    animeEye(ctx, w, h, EYE_SIDES[0], color);
    winkEye(ctx, w, h, EYE_SIDES[1]);
  },
  happy(ctx, w, h) {
    for (const side of EYE_SIDES) happyEye(ctx, w, h, side);
  },
  lashlids(ctx, w, h) {
    for (const side of EYE_SIDES) lashLid(ctx, w, h, side);
  },
  glam: glamEyes,
};

function brow(ctx, w, h, side, inner, outer, lift = 0.012, width = 0.009) {
  const cx = w * side.x;
  const y = h * EYE_Y;
  const from = [cx - side.out * w * 0.05, y - h * inner];
  const to = [cx + side.out * w * 0.055, y - h * outer];
  ctx.strokeStyle = SOFT_INK;
  ctx.lineWidth = w * width;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.quadraticCurveTo(cx, Math.min(from[1], to[1]) - h * lift, ...to);
  ctx.stroke();
}

const BROWS = {
  soft(ctx, w, h) {
    for (const side of EYE_SIDES) brow(ctx, w, h, side, 0.145, 0.135);
  },
  worried(ctx, w, h) {
    for (const side of EYE_SIDES) brow(ctx, w, h, side, 0.17, 0.125, 0.004);
  },
  arched(ctx, w, h) {
    for (const side of EYE_SIDES) brow(ctx, w, h, side, 0.15, 0.15, 0.035);
  },
  raised(ctx, w, h) {
    brow(ctx, w, h, EYE_SIDES[0], 0.14, 0.13);
    brow(ctx, w, h, EYE_SIDES[1], 0.17, 0.19, 0.035);
  },
  fierce(ctx, w, h) {
    for (const side of EYE_SIDES) brow(ctx, w, h, side, 0.11, 0.16, 0.004, 0.014);
  },
  glam: glamBrows,
};

const MOUTH_Y = 0.65;

const MOUTHS = {
  tiny(ctx, w, h) {
    ctx.strokeStyle = LIP;
    ctx.lineWidth = w * 0.008;
    ctx.beginPath();
    ctx.moveTo(w * 0.485, h * MOUTH_Y);
    ctx.quadraticCurveTo(w * 0.5, h * (MOUTH_Y + 0.008), w * 0.515, h * MOUTH_Y);
    ctx.stroke();
  },
  smile(ctx, w, h) {
    ctx.strokeStyle = LIP;
    ctx.lineWidth = w * 0.009;
    ctx.beginPath();
    ctx.moveTo(w * 0.475, h * (MOUTH_Y - 0.008));
    ctx.quadraticCurveTo(w * 0.5, h * (MOUTH_Y + 0.025), w * 0.525, h * (MOUTH_Y - 0.008));
    ctx.stroke();
  },
  ooh(ctx, w, h) {
    ctx.fillStyle = "#c86f78";
    ellipse(ctx, w / 2, h * (MOUTH_Y + 0.005), w * 0.016, h * 0.02);
    ctx.fill();
    ctx.fillStyle = "#8e3c48";
    ellipse(ctx, w / 2, h * (MOUTH_Y + 0.001), w * 0.01, h * 0.012);
    ctx.fill();
  },
  open(ctx, w, h) {
    const top = h * (MOUTH_Y - 0.012);
    const half = w * 0.03;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(w / 2 - half, top);
      ctx.quadraticCurveTo(w / 2, top + h * 0.006, w / 2 + half, top);
      ctx.bezierCurveTo(w / 2 + half, top + h * 0.05, w / 2 - half, top + h * 0.05, w / 2 - half, top);
      ctx.closePath();
    };
    shape();
    ctx.fillStyle = "#8e3644";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#ff9aa8";
    ellipse(ctx, w / 2, top + h * 0.04, half * 0.6, h * 0.016);
    ctx.fill();
    ctx.restore();
    shape();
    ctx.strokeStyle = "#6e2a34";
    ctx.lineWidth = w * 0.006;
    ctx.stroke();
  },
  kitty(ctx, w, h) {
    ctx.strokeStyle = LIP;
    ctx.lineWidth = w * 0.008;
    ctx.beginPath();
    ctx.arc(w * 0.485, h * MOUTH_Y, w * 0.015, 0, Math.PI);
    ctx.moveTo(w * 0.53, h * MOUTH_Y);
    ctx.arc(w * 0.515, h * MOUTH_Y, w * 0.015, 0, Math.PI);
    ctx.stroke();
  },
  tongue(ctx, w, h) {
    ctx.fillStyle = "#ff7d92";
    ctx.beginPath();
    ctx.moveTo(w * 0.488, h * (MOUTH_Y + 0.006));
    ctx.bezierCurveTo(w * 0.488, h * (MOUTH_Y + 0.045), w * 0.522, h * (MOUTH_Y + 0.045), w * 0.522, h * (MOUTH_Y + 0.004));
    ctx.fill();
    MOUTHS.smile(ctx, w, h);
  },
  pout(ctx, w, h) {
    ctx.fillStyle = "#d47c85";
    ellipse(ctx, w / 2, h * MOUTH_Y, w * 0.022, h * 0.013);
    ctx.fill();
    ctx.strokeStyle = "#8e3c48";
    ctx.lineWidth = w * 0.005;
    ctx.beginPath();
    ctx.moveTo(w * 0.482, h * MOUTH_Y);
    ctx.lineTo(w * 0.518, h * MOUTH_Y);
    ctx.stroke();
  },
  frown(ctx, w, h) {
    ctx.strokeStyle = LIP;
    ctx.lineWidth = w * 0.009;
    ctx.beginPath();
    ctx.moveTo(w * 0.478, h * (MOUTH_Y + 0.012));
    ctx.quadraticCurveTo(w * 0.5, h * (MOUTH_Y - 0.016), w * 0.522, h * (MOUTH_Y + 0.012));
    ctx.stroke();
  },
  lips: glamLips,
};

const CHEEK_Y = 0.57;
const CHEEK_XS = [0.27, 0.73];

function glow(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  fade.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  fade.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = fade;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

const CHEEKS = {
  soft(ctx, w, h) {
    for (const x of CHEEK_XS) glow(ctx, w * x, h * CHEEK_Y, w * 0.075, h * 0.05, "255, 120, 140", 0.38);
  },
  rosy(ctx, w, h) {
    for (const x of CHEEK_XS) glow(ctx, w * x, h * CHEEK_Y, w * 0.085, h * 0.055, "245, 95, 120", 0.6);
  },
  shy(ctx, w, h) {
    for (const side of EYE_SIDES) glow(ctx, w * side.x, h * (EYE_Y + 0.105), w * 0.085, h * 0.035, "250, 105, 130", 0.55);
  },
  dashes(ctx, w, h) {
    CHEEKS.soft(ctx, w, h);
    ctx.strokeStyle = "#ee6584";
    ctx.lineWidth = w * 0.008;
    for (const x of CHEEK_XS) {
      for (let k = -1; k <= 1; k += 1) {
        const cx = w * x + k * w * 0.025;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.007, h * CHEEK_Y + h * 0.022);
        ctx.lineTo(cx + w * 0.007, h * CHEEK_Y - h * 0.022);
        ctx.stroke();
      }
    }
  },
  hearts(ctx, w, h) {
    CHEEKS.soft(ctx, w, h);
    ctx.fillStyle = "#ff6f8e";
    for (const x of CHEEK_XS) {
      heart(ctx, w * x, h * CHEEK_Y, w * 0.022);
      ctx.fill();
    }
  },
};

/** Extras drawn under the brows, eyes, and mouth. The rest go on top. */
const UNDER = new Set(["nose", "freckles", "mole"]);

function sticker(ctx, w, draw, fill) {
  draw();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = w * 0.022;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drop(ctx, w, h, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(w * x, h * (y - size * 1.4));
  ctx.bezierCurveTo(w * (x + size * 0.8), h * (y - size * 0.2), w * (x + size * 0.7), h * (y + size), w * x, h * (y + size));
  ctx.bezierCurveTo(w * (x - size * 0.7), h * (y + size), w * (x - size * 0.8), h * (y - size * 0.2), w * x, h * (y - size * 1.4));
  ctx.closePath();
  ctx.fillStyle = "rgba(140, 205, 255, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(60, 120, 180, 0.7)";
  ctx.lineWidth = w * 0.005;
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ellipse(ctx, w * (x - size * 0.25), h * y, w * size * 0.15, h * size * 0.3);
  ctx.fill();
}

const EXTRAS = {
  nose(ctx, w, h) {
    ctx.strokeStyle = "rgba(160, 95, 95, 0.55)";
    ctx.lineWidth = w * 0.007;
    ctx.beginPath();
    ctx.moveTo(w * 0.495, h * 0.565);
    ctx.lineTo(w * 0.505, h * 0.57);
    ctx.stroke();
  },
  freckles(ctx, w, h) {
    ctx.fillStyle = "rgba(150, 88, 60, 0.75)";
    for (const side of [-1, 1]) {
      for (const [dx, dy] of [[0.16, 0.545], [0.2, 0.565], [0.18, 0.595], [0.225, 0.54], [0.135, 0.575]]) {
        ctx.beginPath();
        ctx.arc(w / 2 + side * w * dx, h * dy, w * 0.006, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  starfreckles(ctx, w, h) {
    const RED = "#e0323f";
    const BLUE = "#2f4fd8";
    const WHITE_STAR = "#ffffff";
    // [x, y, size, color, filled] per cheek, under the eyes.
    const clusters = [
      [
        [0.25, 0.555, 0.028, RED, true], [0.3, 0.525, 0.028, WHITE_STAR, false], [0.36, 0.55, 0.03, BLUE, true],
        [0.215, 0.52, 0.012, WHITE_STAR, false], [0.28, 0.585, 0.012, RED, false], [0.33, 0.585, 0.01, BLUE, false],
        [0.395, 0.52, 0.01, RED, false], [0.23, 0.5, 0.008, BLUE, true],
      ],
      [
        [0.66, 0.54, 0.026, RED, false], [0.715, 0.56, 0.03, WHITE_STAR, true], [0.775, 0.525, 0.03, BLUE, false],
        [0.63, 0.575, 0.011, RED, false], [0.74, 0.595, 0.01, BLUE, true], [0.605, 0.53, 0.01, WHITE_STAR, false],
        [0.8, 0.575, 0.011, RED, false], [0.69, 0.505, 0.008, BLUE, true],
      ],
    ];
    for (const cluster of clusters) {
      for (const [x, y, size, color, filled] of cluster) {
        star(ctx, w * x, h * y, w * size, 5, 0.48);
        if (filled) {
          ctx.fillStyle = color;
          ctx.fill();
          if (color === WHITE_STAR) {
            ctx.strokeStyle = INK;
            ctx.lineWidth = w * 0.004;
            ctx.stroke();
          }
        } else {
          // Outlined stars; white ones get a dark edge so they show on light skin.
          if (color === WHITE_STAR) {
            ctx.strokeStyle = INK;
            ctx.lineWidth = w * 0.009;
            ctx.stroke();
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = w * 0.005;
          ctx.stroke();
        }
      }
      ctx.fillStyle = "rgba(255, 240, 200, 0.9)";
      for (const [x, y] of cluster.slice(0, 3)) {
        ctx.beginPath();
        ctx.arc(w * (x + 0.035), h * (y - 0.03), w * 0.004, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  twinkle(ctx, w, h) {
    for (const [x, y, r] of [[0.8, 0.29, 0.042], [0.86, 0.38, 0.022], [0.19, 0.3, 0.025]]) {
      star(ctx, w * x, h * y, w * r, 4, 0.3);
      ctx.fillStyle = "#ffe27a";
      ctx.fill();
      ctx.strokeStyle = "rgba(200, 150, 40, 0.8)";
      ctx.lineWidth = w * 0.004;
      ctx.stroke();
    }
  },
  tear(ctx, w, h) {
    drop(ctx, w, h, EYE_SIDES[1].x + 0.035, EYE_Y + 0.12, 0.022);
  },
  sweat(ctx, w, h) {
    drop(ctx, w, h, 0.8, 0.27, 0.03);
  },
  bandage(ctx, w, h) {
    ctx.save();
    ctx.translate(w * 0.27, h * 0.6);
    ctx.rotate(-0.45);
    roundRect(ctx, -w * 0.065, -h * 0.025, w * 0.13, h * 0.05, h * 0.025);
    ctx.fillStyle = "#f2c79a";
    ctx.fill();
    ctx.strokeStyle = "rgba(150, 100, 70, 0.7)";
    ctx.lineWidth = w * 0.005;
    ctx.stroke();
    ctx.fillStyle = "#fbe3c8";
    ctx.fillRect(-w * 0.022, -h * 0.019, w * 0.044, h * 0.038);
    ctx.restore();
  },
  heart(ctx, w, h) {
    sticker(ctx, w, () => heart(ctx, w * 0.75, h * 0.6, w * 0.03), "#ff5d93");
  },
  star(ctx, w, h) {
    sticker(ctx, w, () => star(ctx, w * 0.25, h * 0.6, w * 0.04), "#ffcf33");
  },
  mole(ctx, w, h) {
    ctx.fillStyle = "rgba(60, 35, 35, 0.85)";
    ctx.beginPath();
    ctx.arc(w * 0.575, h * 0.67, w * 0.007, 0, Math.PI * 2);
    ctx.fill();
  },
};

function drawScream(ctx, w, h) {
  for (const x of [0.37, 0.63]) {
    ctx.fillStyle = "#ffffff";
    ellipse(ctx, w * x, h * 0.42, w * 0.07, h * 0.1);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = w * 0.014;
    ctx.stroke();
    ctx.fillStyle = INK;
    ellipse(ctx, w * x, h * 0.43, w * 0.026, h * 0.042);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(w * x + w * 0.008, h * 0.415, w * 0.009, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#6e1f2a";
  ellipse(ctx, w / 2, h * 0.68, w * 0.07, h * 0.09);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w * 0.012;
  ctx.stroke();
  ctx.fillStyle = "#ff8fa3";
  ellipse(ctx, w / 2, h * 0.72, w * 0.035, h * 0.03);
  ctx.fill();
}
