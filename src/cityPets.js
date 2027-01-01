/** Dog and cat looks the player can pick in the household sheet and at the pet shop. */
export const DOG_LOOKS = [
  { id: "shiba", nameKey: "store.petShiba", body: "#d4a05c", belly: "#f3e0c4", ear: "#c48948", accent: "#e8c49a", look: "poodle", earStyle: "curl", tail: "puff" },
  { id: "corgi", nameKey: "store.petCorgi", body: "#d4924f", belly: "#f7f3ea", ear: "#c47e3c", accent: "#f4efe4", look: "corgi", earStyle: "point", tail: "nub", short: true },
  { id: "puppy", nameKey: "store.petPuppy", body: "#e2b56a", belly: "#fff4e0", ear: "#c9924a", accent: "#fff8f0", look: "golden", earStyle: "flop", tail: "small" },
  { id: "husky", nameKey: "store.petHusky", body: "#b7c2cc", belly: "#f4f7fb", ear: "#9aa6b2", accent: "#e8eef4", look: "fluff", earStyle: "soft", tail: "bush" },
];

export const CAT_LOOKS = [
  { id: "grey", nameKey: "store.petCatGrey", cat: true, body: "#b7c2cc", belly: "#f3f6f8", ear: "#9aa6b2", accent: "#e8eef2" },
  { id: "tabby", nameKey: "store.petCatTabby", cat: true, tabby: true, body: "#f0a04a", belly: "#fff1dc", ear: "#d98432", accent: "#f6c27a" },
  { id: "white", nameKey: "store.petCatWhite", cat: true, body: "#f4f0ea", belly: "#ffffff", ear: "#e2d8ce", accent: "#f7f4ef" },
];

export function petLooks(kind) {
  if (kind === "dog") return DOG_LOOKS;
  if (kind === "cat") return CAT_LOOKS;
  return [];
}

export function petLook(kind, id) {
  const list = petLooks(kind);
  return list.find((look) => look.id === id) ?? list[0] ?? null;
}

export function cleanPetLook(kind, id) {
  return petLook(kind, id)?.id ?? null;
}

/** Shop ids stay unique: dogs keep shiba/corgi/puppy/husky, cats are catGrey/catTabby/catWhite. */
export function shopPetId(kind, lookId) {
  if (kind === "cat") return lookId === "grey" ? "catGrey" : lookId === "tabby" ? "catTabby" : lookId === "white" ? "catWhite" : "catGrey";
  return lookId;
}

export function lookFromShopId(id) {
  if (id === "cat" || id === "catGrey") return { kind: "cat", look: "grey" };
  if (id === "catTabby") return { kind: "cat", look: "tabby" };
  if (id === "catWhite") return { kind: "cat", look: "white" };
  if (id === "dog" || id === "shiba") return { kind: "dog", look: "shiba" };
  if (DOG_LOOKS.some((look) => look.id === id)) return { kind: "dog", look: id };
  return null;
}

/** Cute 2D portrait so the picker can show the chosen pet before you keep it. */
export function drawPetPreview(canvas, kind, lookId) {
  const look = petLook(kind, lookId);
  if (!canvas || !look) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#fff8fc");
  bg.addColorStop(1, "#ffe3ef");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const coat = look.body;
  const belly = look.belly;
  const ear = look.ear;
  const cx = w * 0.5;
  const cy = h * 0.58;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = "rgba(77, 49, 95, 0.12)";
  ctx.beginPath();
  ctx.ellipse(0, 52, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coat;
  if (kind === "cat") {
    ctx.beginPath();
    ctx.ellipse(0, 10, 38, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(28, 18, 10, 22, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.short) {
    ctx.beginPath();
    ctx.ellipse(0, 16, 48, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 12, 42, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  if (look.tabby) {
    ctx.strokeStyle = ear;
    ctx.lineWidth = 3;
    for (const y of [-2, 8, 18]) {
      ctx.beginPath();
      ctx.moveTo(-16, y);
      ctx.quadraticCurveTo(0, y + 4, 16, y);
      ctx.stroke();
    }
  }

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.arc(0, -22, kind === "cat" ? 28 : 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, -14, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ear;
  if (kind === "cat") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 10, -42);
      ctx.lineTo(side * 22, -62);
      ctx.lineTo(side * 26, -36);
      ctx.closePath();
      ctx.fill();
    }
  } else if (look.earStyle === "flop") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 26, -16, 10, 20, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.earStyle === "curl") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 24, -28, 12, 16, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -44);
      ctx.lineTo(side * 22, -64);
      ctx.lineTo(side * 28, -38);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = "#1a1412";
  ctx.beginPath();
  ctx.arc(-10, -24, 4.2, 0, Math.PI * 2);
  ctx.arc(10, -24, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-8.6, -25.4, 1.4, 0, Math.PI * 2);
  ctx.arc(11.4, -25.4, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c1614";
  ctx.beginPath();
  ctx.ellipse(0, -12, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = look.accent ?? coat;
  if (kind === "cat") {
    ctx.beginPath();
    ctx.ellipse(34, 4, 8, 20, 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.tail === "bush") {
    ctx.beginPath();
    ctx.ellipse(34, 8, 16, 12, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.tail === "nub") {
    ctx.beginPath();
    ctx.arc(30, 14, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(30, 6, 8, 12, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
