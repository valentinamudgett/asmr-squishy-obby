import { mulberry32 } from "./geometry.js";
import { t } from "./i18n.js";
import { SHOE_STYLES, shoeFor } from "./shoes.js";

const WHITE = "#fbf8f4";
const INK = "#1d1418";
const BABY_PINK = "#ffb3d1";
const NAVY = "#2f3f6b";
const CARGO = { type: "cargo", base: "#bdb39a" };
const SAGE_CARGO = { type: "cargo", base: "#9aa38f" };
const DENIM_CARGO = { type: "cargo", base: "#3e628c" };
const PLEAT_WHITE = { type: "pleats", base: "#f4f1ec", line: "#ddd6cc" };
const STRIPE_PINK = { type: "stripes", a: "#ffd0e4", b: "#fff8fb" };
const RIB_WHITE = { type: "rib", base: "#f7f4ef", line: "#e4ddd4" };
const JEANS = { type: "jeans" };
const CAMO = { type: "camo", base: "#6d7a4e", blob: "#8d9468", dark: "#2f3828" };
const PINK_TIERS = { type: "tiers", base: "#ffd0e6", line: "#f7a8c8" };
const CHECKER = { type: "checker", a: "#1d1a22", b: "#f6f3ee" };
const PINK_CHECK = { type: "checker", a: "#ffa8cc", b: "#fff4f9" };
const TARTAN = { type: "plaid", base: "#294a3d", band: "#c43b3b", line: "#121c18", thread: "#f2d16b" };
const FLANNEL = { type: "plaid", base: "#b3242c", band: "#5a0f16", line: "#141014", thread: "#e8b4b4" };
const PLEATS = { type: "pleats", base: "#a8cdf5", line: "#6f9fd6" };
const RIPPED = { type: "ripped", base: "#2a2a30" };
const BUTTERFLIES = { type: "butterflies", base: "#d9c6ff", wing: "#ff8fcf" };

/** The outfit built in the outfit maker. Its pieces live in `look.outfitParts`. */
export const CUSTOM_OUTFIT = "custom";

/**
 * Pieces: torso (pattern + front overlay), sleeves, skirt, thigh, shin, shoes.
 * "skin" means that part shows the avatar's skin tone.
 * Optional extras: `hood` (fur hood worn up), `belt` (belt with buckle at the waist), `hipCloth` (sheer cloth at one hip).
 */
export const OUTFITS = [
  {
    id: "y2k",
    label: t("outfit.y2k"),
    swatch: [BABY_PINK, CARGO.base],
    torso: BABY_PINK,
    overlay: "butterfly",
    sleeve: BABY_PINK,
    forearm: "skin",
    skirt: null,
    thigh: CARGO,
    shin: CARGO,
    shoes: WHITE,
    shoe: "sneaker",
    belt: "#ff5fa2",
  },
  {
    id: "street",
    label: t("outfit.street"),
    swatch: ["#2b2b33", "#8a8fa3"],
    torso: "#2b2b33",
    overlay: "streetHoodie",
    sleeve: "#2b2b33",
    forearm: "#2b2b33",
    skirt: null,
    thigh: "#8a8fa3",
    shin: "#8a8fa3",
    shoes: CHECKER,
    shoe: "skate",
  },
  {
    id: "tennis",
    label: t("outfit.tennis"),
    swatch: [WHITE, PLEATS.base],
    torso: WHITE,
    overlay: "polo",
    sleeve: WHITE,
    forearm: "skin",
    skirt: PLEATS,
    thigh: "skin",
    shin: WHITE,
    shoes: WHITE,
    shoe: "sneaker",
  },
  {
    id: "skater",
    label: t("outfit.skater"),
    swatch: ["#ffa8cc", "#4a6fa5"],
    torso: PINK_CHECK,
    overlay: "smiley",
    sleeve: "#ffa8cc",
    forearm: "skin",
    skirt: null,
    thigh: { type: "denim" },
    shin: "skin",
    shoes: CHECKER,
    shoe: "skate",
    socks: WHITE,
  },
  {
    id: "preppy",
    label: t("outfit.preppy"),
    swatch: [NAVY, TARTAN.base],
    torso: NAVY,
    overlay: "cardigan",
    sleeve: NAVY,
    forearm: NAVY,
    skirt: TARTAN,
    thigh: "skin",
    shin: "#f6f3ec",
    shoes: "#3a2418",
    shoe: "loafer",
  },
  {
    id: "varsity",
    label: t("outfit.varsity"),
    swatch: ["#c8323c", "#f4efe4"],
    torso: "#c8323c",
    overlay: "varsity",
    sleeve: "#f4efe4",
    forearm: "#f4efe4",
    skirt: null,
    thigh: { type: "jeans" },
    shin: { type: "jeans" },
    shoes: WHITE,
    shoe: "sneaker",
  },
  {
    id: "grunge",
    label: t("outfit.grunge"),
    swatch: [FLANNEL.base, RIPPED.base],
    torso: FLANNEL,
    overlay: "flannel",
    sleeve: FLANNEL,
    forearm: FLANNEL,
    skirt: null,
    thigh: RIPPED,
    shin: RIPPED,
    shoes: "#18161a",
    shoe: "chunky",
    belt: "#111114",
  },
  {
    id: "butterfly",
    label: t("outfit.butterfly"),
    swatch: [BUTTERFLIES.base, BUTTERFLIES.wing],
    torso: BUTTERFLIES,
    overlay: "lace",
    sleeve: "#f7f1ff",
    forearm: "skin",
    skirt: BUTTERFLIES,
    thigh: "skin",
    shin: "skin",
    shoes: "#ff8fcf",
    shoe: "maryjane",
    socks: WHITE,
  },
  {
    id: "pleatset",
    label: t("outfit.pleatset"),
    swatch: ["#b7bcc6", "#f7f4ef"],
    torso: "#b7bcc6",
    overlay: "straps",
    sleeve: "skin",
    forearm: "skin",
    skirt: PLEAT_WHITE,
    thigh: "skin",
    shin: RIB_WHITE,
    shoes: WHITE,
    shoe: "sneaker",
    slouch: true,
  },
  {
    id: "stripepants",
    label: t("outfit.stripepants"),
    swatch: ["#fff8f6", "#ffd0e4"],
    torso: "#fff8f6",
    overlay: "laceCami",
    sleeve: "skin",
    forearm: "skin",
    skirt: null,
    waist: STRIPE_PINK,
    waistTop: 0.1,
    waistFrom: -0.1,
    thigh: STRIPE_PINK,
    shin: STRIPE_PINK,
    shoes: WHITE,
    shoe: "sneaker",
    slouch: true,
  },
  {
    id: "puffskirt",
    label: t("outfit.puffskirt"),
    swatch: ["#fff8f6", "#f7b6cb"],
    torso: "#fff8f6",
    overlay: null,
    sleeve: "#fff8f6",
    forearm: "skin",
    puff: "#fff8f6",
    skirt: "#f7b6cb",
    thigh: "skin",
    shin: "skin",
    shoes: "#f4c6d4",
    shoe: "maryjane",
  },
  {
    id: "corset",
    label: t("outfit.corset"),
    swatch: ["#f3b7c9", "#fff6f2"],
    torso: "#f3b7c9",
    overlay: "corset",
    sleeve: "#fff6f2",
    forearm: "skin",
    puff: "#fff6f2",
    skirt: "#f7c5d4",
    thigh: "skin",
    shin: "skin",
    shoes: WHITE,
    shoe: "maryjane",
  },
  {
    id: "tanskirt",
    label: t("outfit.tanskirt"),
    swatch: [WHITE, "#c4a574"],
    torso: WHITE,
    overlay: "laceCami",
    sleeve: "skin",
    forearm: "skin",
    skirt: "#c4a574",
    thigh: "skin",
    shin: RIB_WHITE,
    shoes: WHITE,
    shoe: "sneaker",
    slouch: true,
  },
  {
    id: "denimcargo",
    label: t("outfit.denimcargo"),
    swatch: [WHITE, "#3e628c"],
    torso: WHITE,
    overlay: "straps",
    sleeve: "skin",
    forearm: "skin",
    skirt: null,
    waist: DENIM_CARGO,
    waistTop: 0.1,
    waistFrom: -0.1,
    thigh: DENIM_CARGO,
    shin: DENIM_CARGO,
    shoes: WHITE,
    shoe: "sneaker",
  },
  {
    id: "buntop",
    label: t("outfit.buntop"),
    swatch: ["#fff6f8", "#f3b7cc", "#c9a06a"],
    torso: { type: "hearts", base: "#fff7f6", heart: "#f3b4cc" },
    overlay: null,
    sleeve: "#f3c0d4",
    forearm: "#f3c0d4",
    crop: true,
    cropFrom: 0.04,
    cropTo: 0.22,
    skirt: "#c9a06a",
    skirtFrom: 0.06,
    skirtTo: -0.16,
    thigh: "skin",
    shin: "skin",
    shoes: "#ffffff",
    shoe: "sneaker",
    slouch: true,
    warmer: true,
  },
  {
    id: "tubetop",
    label: t("outfit.tubetop"),
    swatch: ["#c9cdd4", "#6f89aa"],
    torso: "#c9cdd4",
    overlay: null,
    sleeve: "skin",
    forearm: "skin",
    crop: true,
    waist: JEANS,
    waistTop: 0.075,
    skirt: null,
    thigh: JEANS,
    shin: JEANS,
    shoes: WHITE,
    shoe: "sneaker",
    chain: true,
  },
  {
    id: "graphictee",
    label: t("outfit.graphictee"),
    swatch: ["#6e3832", "#f3c6d4"],
    torso: "#6e3832",
    overlay: "graphic",
    sleeve: "#6e3832",
    forearm: "skin",
    skirt: null,
    waist: "#f3c6d4",
    waistTop: 0.1,
    waistFrom: -0.1,
    thigh: "#f3c6d4",
    shin: "#f3c6d4",
    shoes: WHITE,
    shoe: "sneaker",
  },
  {
    id: "pinkcardigan",
    label: t("outfit.pinkcardigan"),
    swatch: ["#f4c3d2", "#c4a574"],
    torso: "#f4c3d2",
    overlay: "cardigan",
    sleeve: "#f4c3d2",
    forearm: "#f4c3d2",
    skirt: "#c4a574",
    thigh: "skin",
    shin: "skin",
    shoes: WHITE,
    shoe: "sneaker",
  },
  {
    id: "camopants",
    label: t("outfit.camopants"),
    swatch: [WHITE, "#6d7a4e"],
    torso: WHITE,
    overlay: "straps",
    sleeve: "skin",
    forearm: "skin",
    skirt: null,
    waist: CAMO,
    waistTop: 0.1,
    waistFrom: -0.1,
    thigh: CAMO,
    shin: CAMO,
    shoes: "#2a2628",
    shoe: "sneaker",
  },
  {
    id: "frilldress",
    label: t("outfit.frilldress"),
    swatch: ["#ffd0e6", "#fff6f8"],
    torso: "#ffd0e6",
    overlay: "lace",
    sleeve: "#ffd0e6",
    forearm: "#ffd0e6",
    puff: "#fff6fb",
    skirt: PINK_TIERS,
    thigh: "#fff6f8",
    shin: "#fff6f8",
    shoes: "#ff8fcf",
    shoe: "maryjane",
  },
  {
    id: "beigeset",
    label: t("outfit.beigeset"),
    swatch: ["#e7d3b4", "#f6f1e8"],
    torso: "#e7d3b4",
    overlay: "collar",
    sleeve: "#f6f1e8",
    forearm: "#f6f1e8",
    skirt: "#e7d3b4",
    skirtFrom: 0.1,
    skirtTo: -0.18,
    thigh: "skin",
    shin: "skin",
    shoes: "#f6f1e8",
    shoe: "sneaker",
  },
  {
    id: "browncargo",
    label: t("outfit.browncargo"),
    swatch: ["#7a4e32", "#9aa38f"],
    torso: "#7a4e32",
    overlay: "zip",
    sleeve: "#7a4e32",
    forearm: "#7a4e32",
    crop: true,
    cropFrom: 0.1,
    cropTo: 0.22,
    waist: SAGE_CARGO,
    waistTop: 0.08,
    waistFrom: -0.1,
    skirt: null,
    thigh: SAGE_CARGO,
    shin: SAGE_CARGO,
    shoes: "#b7bcc4",
    shoe: "sneaker",
  },
  {
    id: "pinkskirt",
    label: t("outfit.pinkskirt"),
    swatch: ["#f7c3d4", "#a67c52"],
    torso: "#f7c3d4",
    overlay: "straps",
    sleeve: "skin",
    forearm: "skin",
    skirt: "#a67c52",
    thigh: "skin",
    shin: RIB_WHITE,
    shoes: WHITE,
    shoe: "sneaker",
    slouch: true,
  },
  {
    id: "brownset",
    label: t("outfit.brownset"),
    swatch: ["#6b422c", "#8d6244"],
    torso: "#6b422c",
    overlay: "zip",
    sleeve: "#6b422c",
    forearm: "#6b422c",
    crop: true,
    waist: "#8d6244",
    waistTop: 0.14,
    skirt: "#8d6244",
    thigh: "skin",
    shin: "skin",
    shoes: "#1c1614",
    shoe: "boot",
  },
  {
    id: "cozywhite",
    label: t("outfit.cozywhite"),
    swatch: ["#f7f4ef", "#f7f4ef"],
    torso: "#f7f4ef",
    overlay: "cozyHoodie",
    sleeve: "#f7f4ef",
    forearm: "#f7f4ef",
    skirt: "#f7f4ef",
    thigh: "skin",
    shin: "#f7f4ef",
    shoes: "#f7f4ef",
    shoe: "boot",
  },
  {
    id: "track",
    label: t("outfit.track"),
    swatch: ["#d3132a", WHITE],
    torso: "#d3132a",
    overlay: "cropzip",
    sleeve: "#d3132a",
    forearm: "#d3132a",
    crop: true,
    cropFrom: 0,
    cropTo: 0.22,
    skirt: null,
    thigh: "#d3132a",
    shin: "#d3132a",
    shoes: WHITE,
    shoe: "sneaker",
    mark: "star",
    markColor: "#e10600",
  },
];

/** Plain colors in the outfit maker. */
export const FABRIC_COLORS = [
  WHITE, "#1d1a22", "#8a8fa3", BABY_PINK, "#e9475a", "#ffb36b",
  "#ffe066", "#8fd9a8", "#6fb8ff", NAVY, "#b9a6ff", "#8a5a3b",
];

/** Prints in the outfit maker. `color` stands in for the print on swatch dots. */
export const FABRIC_PATTERNS = [
  { id: "denim", label: t("fabric.denim"), pattern: { type: "denim" }, color: "#4a6fa5" },
  { id: "lightwash", label: t("fabric.lightwash"), pattern: { type: "jeans" }, color: "#6f89aa" },
  { id: "checker", label: t("fabric.checker"), pattern: CHECKER, color: "#1d1a22" },
  { id: "pinkcheck", label: t("fabric.pinkcheck"), pattern: PINK_CHECK, color: "#ffa8cc" },
  { id: "flannel", label: t("fabric.flannel"), pattern: FLANNEL, color: FLANNEL.base },
  { id: "tartan", label: t("fabric.tartan"), pattern: TARTAN, color: TARTAN.base },
  { id: "stripes", label: t("fabric.stripes"), pattern: { type: "stripes", a: NAVY, b: "#f6f3ee" }, color: NAVY },
  { id: "hearts", label: t("fabric.hearts"), pattern: { type: "hearts", base: "#ffd1e3", heart: "#ff4d8d" }, color: "#ffd1e3" },
  { id: "leopard", label: t("fabric.leopard"), pattern: { type: "leopard", base: "#e9c38f", spot: "#3a2718" }, color: "#e9c38f" },
  { id: "butterflies", label: t("fabric.butterflies"), pattern: BUTTERFLIES, color: BUTTERFLIES.base },
  { id: "stars", label: t("fabric.stars"), pattern: { type: "stars", base: "#2b2f6b", star: "#ffd96a" }, color: "#2b2f6b" },
  { id: "cargo", label: t("fabric.cargo"), pattern: CARGO, color: CARGO.base },
  { id: "pleats", label: t("fabric.pleats"), pattern: PLEATS, color: PLEATS.base },
  { id: "ripped", label: t("fabric.ripped"), pattern: RIPPED, color: RIPPED.base },
];

/** Every choice in the outfit maker. Decorations stack on the top. */
export const OUTFIT_PARTS = {
  sleeveLength: [
    { id: "short", label: t("outfitMaker.short") },
    { id: "long", label: t("outfitMaker.long") },
  ],
  bottoms: [
    { id: "pants", label: t("outfitMaker.pants") },
    { id: "shorts", label: t("outfitMaker.shorts") },
    { id: "skirt", label: t("outfitMaker.skirt") },
  ],
  shoe: SHOE_STYLES.map(({ id, label }) => ({ id, label })),
  decor: [
    { id: "butterfly", label: t("decor.butterfly") },
    { id: "smiley", label: t("decor.smiley") },
    { id: "streetHoodie", label: t("decor.streetHoodie") },
    { id: "cardigan", label: t("decor.cardigan") },
    { id: "varsity", label: t("decor.varsity") },
    { id: "polo", label: t("decor.polo") },
    { id: "flannel", label: t("decor.flannel") },
    { id: "lace", label: t("decor.lace") },
    { id: "bib", label: t("decor.bib") },
    { id: "collar", label: t("decor.collar") },
    { id: "number", label: t("decor.number") },
  ],
};

export function defaultOutfitParts() {
  return {
    top: BABY_PINK,
    sleeves: BABY_PINK,
    sleeveLength: "short",
    bottoms: "skirt",
    bottom: "pinkcheck",
    shoes: WHITE,
    shoe: "sneaker",
    decor: ["butterfly"],
  };
}

const isFabric = (value) =>
  typeof value === "string" && (/^#[0-9a-fA-F]{6}$/.test(value) || FABRIC_PATTERNS.some((entry) => entry.id === value));

/** Keeps only known choices and fabrics (a hex color or a print id) from saved or received outfit-maker pieces. */
export function cleanOutfitParts(data) {
  const parts = defaultOutfitParts();
  if (!data || typeof data !== "object") return parts;
  for (const key of ["top", "sleeves", "bottom", "shoes"]) {
    if (isFabric(data[key])) parts[key] = data[key].startsWith("#") ? data[key].toLowerCase() : data[key];
  }
  for (const key of ["sleeveLength", "bottoms", "shoe"]) {
    if (OUTFIT_PARTS[key].some((part) => part.id === data[key])) parts[key] = data[key];
  }
  if (Array.isArray(data.decor)) {
    parts.decor = OUTFIT_PARTS.decor.map((part) => part.id).filter((id) => data.decor.includes(id));
  }
  return parts;
}

/** The paintable pattern for a fabric: a hex color or a print. */
export function fabricPattern(fabric) {
  if (typeof fabric === "string" && fabric.startsWith("#")) return fabric;
  return FABRIC_PATTERNS.find((entry) => entry.id === fabric)?.pattern ?? WHITE;
}

/** One color that stands for a fabric on swatch dots. */
export function fabricColor(fabric) {
  if (typeof fabric === "string" && fabric.startsWith("#")) return fabric;
  return FABRIC_PATTERNS.find((entry) => entry.id === fabric)?.color ?? WHITE;
}

/** The outfit the outfit maker builds from its pieces. */
export function customOutfit(data) {
  const parts = cleanOutfitParts(data);
  const sleeve = fabricPattern(parts.sleeves);
  const bottom = fabricPattern(parts.bottom);
  const skirt = parts.bottoms === "skirt";
  return {
    id: CUSTOM_OUTFIT,
    label: t("outfit.custom"),
    swatch: [fabricColor(parts.top), fabricColor(parts.bottom)],
    torso: fabricPattern(parts.top),
    overlay: parts.decor,
    sleeve,
    forearm: parts.sleeveLength === "long" ? sleeve : "skin",
    skirt: skirt ? bottom : null,
    thigh: skirt ? "skin" : bottom,
    shin: parts.bottoms === "pants" ? bottom : "skin",
    shoes: fabricPattern(parts.shoes),
    shoe: parts.shoe,
  };
}

/** The outfit worn for an outfit id, with `parts` for the outfit maker's. */
export function outfitFor(id, parts) {
  return id === CUSTOM_OUTFIT ? customOutfit(parts) : outfitById(id);
}

const PRISON_STRIPES = { type: "stripes", a: "#f4f1e8", b: "#1d1d22" };

/** Worn only while you're in Capybara Prison. Not in OUTFITS, so it is never picked, sold, or saved. */
export const PRISONER_OUTFIT = {
  id: "prisoner",
  label: "Prisoner stripes",
  swatch: ["#f4f1e8", "#1d1d22"],
  torso: PRISON_STRIPES,
  overlay: "prisonNumber",
  sleeve: PRISON_STRIPES,
  forearm: "skin",
  skirt: null,
  thigh: PRISON_STRIPES,
  shin: PRISON_STRIPES,
  shoes: "#2a2a2e",
  shoe: "skate",
};

const POLICE_NAVY = "#22325a";

/**
 * Worn with "Play as police" (see avatar.js), with the police cap from costumes.js. Not in OUTFITS,
 * so it is never picked or sold: the toggle is saved instead.
 */
export const POLICE_OUTFIT = {
  id: "police",
  label: "Police uniform",
  swatch: [POLICE_NAVY, "#f2c230"],
  torso: POLICE_NAVY,
  overlay: "police",
  sleeve: POLICE_NAVY,
  forearm: POLICE_NAVY,
  skirt: null,
  thigh: "#1a2644",
  shin: "#1a2644",
  shoes: "#111114",
  shoe: "chunky",
  belt: "#141416",
};

/** Worn by the coaster yard's shopkeepers (see shopkeepers.js). Not in OUTFITS, so never picked, sold, or saved. */
export const BUILDER_OUTFIT = {
  id: "builder",
  label: "Safety vest",
  swatch: ["#ff9a3d", "#fff3a0"],
  torso: "#ff9a3d",
  overlay: "vest",
  sleeve: "#9fc8ff",
  forearm: "#9fc8ff",
  skirt: null,
  thigh: { type: "denim" },
  shin: { type: "denim" },
  shoes: "#8a5a3b",
  shoe: "chunky",
  sole: "#3a2a1e",
};

export const DECORATOR_OUTFIT = {
  id: "decorator",
  label: "Paint apron",
  swatch: ["#7dcea0", "#c7a8ff"],
  torso: "#c7a8ff",
  overlay: "apron",
  sleeve: "#c7a8ff",
  forearm: "skin",
  skirt: "#7dcea0",
  thigh: "skin",
  shin: "#fff6ea",
  shoes: "#ff4d8d",
  shoe: "sneaker",
};

export function outfitById(id) {
  if (id === PRISONER_OUTFIT.id) return PRISONER_OUTFIT;
  if (id === POLICE_OUTFIT.id) return POLICE_OUTFIT;
  if (id === BUILDER_OUTFIT.id) return BUILDER_OUTFIT;
  if (id === DECORATOR_OUTFIT.id) return DECORATOR_OUTFIT;
  return OUTFITS.find((outfit) => outfit.id === id) ?? OUTFITS[0];
}

export function patternKey(pattern) {
  return typeof pattern === "string" ? pattern : JSON.stringify(pattern);
}

const pictureTiles = new Map();
let pictureOverlay = null;

/** A canvas fill for `pattern` on picker pictures: a color, the skin tone, or a tiled print. */
export function pictureFill(ctx, pattern, skin) {
  if (pattern === "skin") return skin;
  if (typeof pattern === "string") return pattern;
  const key = patternKey(pattern);
  if (!pictureTiles.has(key)) {
    const tile = document.createElement("canvas");
    tile.width = 48;
    tile.height = 48;
    paintPattern(tile.getContext("2d"), 48, pattern);
    pictureTiles.set(key, tile);
  }
  return ctx.createPattern(pictureTiles.get(key), "repeat");
}

/** A little front-on picture of `outfit` laid out flat, for picker tiles and shop cards. */
export function drawOutfitPicture(ctx, w, h, outfit, skin = "#eab892") {
  const X = (value) => value * w;
  const Y = (value) => value * h;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = "round";
  const finish = (pattern) => {
    ctx.fillStyle = pictureFill(ctx, pattern, skin);
    ctx.fill();
    ctx.strokeStyle = "rgba(40, 25, 30, 0.3)";
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.stroke();
  };
  const piece = (pattern, x, y, pw, ph, r) => {
    roundRect(ctx, X(x), Y(y), X(pw), Y(ph), Math.min(X(r), X(pw) / 2, Y(ph) / 2));
    finish(pattern);
  };

  piece("skin", 0.44, 0.04, 0.12, 0.08, 0.02);
  const shoe = shoeFor(outfit);
  const shaft = shoe.style === "boot" || shoe.style === "chunky";
  const shoeTop = shaft ? 0.79 : shoe.low ? 0.88 : 0.855;
  const soleH = { sneaker: 0.026, skate: 0.022, chunky: 0.032, boot: 0.016, maryjane: 0.014, loafer: 0.014 }[shoe.style];
  for (const x of [0.34, 0.52]) {
    piece(outfit.thigh, x, 0.5, 0.14, 0.2, 0.03);
    if (outfit.shorts) {
      const h = outfit.jeanShorts ? 0.135 : 0.08;
      piece(outfit.shorts, x - 0.005, 0.5, 0.15, h, 0.02);
      if (outfit.shortCuff) piece(outfit.shortCuff, x - 0.01, 0.5 + h - 0.028, 0.16, 0.032, 0.012);
    }
    piece(outfit.shin, x, 0.68, 0.14, 0.19, 0.03);
    if (outfit.crewSock) piece(outfit.crewSock, x, 0.77, 0.14, 0.12, 0.02);
    else if (shoe.socks) piece(shoe.socks, x + 0.005, 0.81, 0.13, 0.09, 0.02);
    piece(shoe.upper, x - 0.025, shoeTop, 0.19, 0.935 - shoeTop, 0.035);
    piece(shoe.sole, x - 0.03, 0.935 - soleH, 0.2, soleH + 0.006, 0.01);
    if (shoe.style === "boot") piece(shoe.trim, x - 0.02, 0.775, 0.18, 0.04, 0.018);
    if (shoe.style === "maryjane") piece(shoe.trim, x - 0.02, 0.888, 0.18, 0.014, 0.006);
  }
  for (const x of [0.165, 0.705]) {
    piece(outfit.sleeve, x, 0.13, 0.13, 0.2, 0.05);
    piece(outfit.forearm, x + 0.005, 0.31, 0.12, 0.17, 0.04);
    ctx.beginPath();
    ctx.arc(X(x + 0.065), Y(0.51), X(0.045), 0, Math.PI * 2);
    finish("skin");
  }
  if (outfit.puff) {
    for (const x of [0.145, 0.685]) piece(outfit.puff, x, 0.11, 0.17, 0.2, 0.08);
  }
  piece(outfit.torso, 0.29, 0.1, 0.42, 0.42, 0.06);
  if (outfit.overlay) {
    pictureOverlay ??= document.createElement("canvas");
    pictureOverlay.width = 128;
    pictureOverlay.height = 128;
    paintOverlay(pictureOverlay.getContext("2d"), 128, outfit.overlay, outfit.skirt, skin);
    ctx.save();
    roundRect(ctx, X(0.29), Y(0.1), X(0.42), Y(0.42), X(0.06));
    ctx.clip();
    ctx.drawImage(pictureOverlay, X(0.29), Y(0.1), X(0.42), Y(0.42));
    ctx.restore();
  }
  if (outfit.crop) piece("skin", 0.29, 0.385, 0.42, 0.075, 0);
  if (outfit.waist) {
    const long = outfit.waistTop < 0;
    const wy = long ? 0.495 : 0.455;
    const wh = long ? 0.03 : 0.065;
    piece(outfit.waist, 0.29, wy, 0.42, wh, 0.01);
    if (outfit.jeanShorts) {
      ctx.save();
      ctx.strokeStyle = "rgba(238, 188, 92, 0.9)";
      ctx.lineWidth = Math.max(1, w * 0.014);
      // Waistband topstitching.
      ctx.beginPath();
      ctx.moveTo(X(0.3), Y(wy + wh * 0.46));
      ctx.lineTo(X(0.7), Y(wy + wh * 0.46));
      ctx.stroke();
      // Fly J-stitch.
      ctx.beginPath();
      ctx.moveTo(X(0.5), Y(wy + wh * 0.48));
      ctx.lineTo(X(0.5), Y(wy + wh + 0.038));
      ctx.quadraticCurveTo(X(0.528), Y(wy + wh + 0.038), X(0.528), Y(wy + wh + 0.012));
      ctx.stroke();
      // Front scoop pockets.
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(X(0.5 + side * 0.1), Y(wy + wh * 0.52));
        ctx.quadraticCurveTo(X(0.5 + side * 0.125), Y(wy + wh + 0.02), X(0.5 + side * 0.195), Y(wy + wh + 0.006));
        ctx.stroke();
      }
      // Belt loops.
      ctx.fillStyle = "#3c6496";
      for (const lx of [0.355, 0.445, 0.555, 0.645]) {
        ctx.fillRect(X(lx - 0.009), Y(wy + 0.002), X(0.018), Y(wh * 0.46));
      }
      // Brass button.
      ctx.fillStyle = "#e6b85c";
      ctx.beginPath();
      ctx.arc(X(0.5), Y(wy + wh * 0.26), X(0.018), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(65, 42, 12, 0.65)";
      ctx.lineWidth = Math.max(0.8, w * 0.008);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (outfit.belt) piece(outfit.belt, 0.29, 0.485, 0.42, 0.035, 0.01);
  if (outfit.skirt) {
    ctx.beginPath();
    ctx.moveTo(X(0.3), Y(0.49));
    ctx.lineTo(X(0.7), Y(0.49));
    ctx.lineTo(X(0.8), Y(0.7));
    ctx.quadraticCurveTo(X(0.5), Y(0.75), X(0.2), Y(0.7));
    ctx.closePath();
    finish(outfit.skirt);
  }
  ctx.restore();
}

/** Draws `draw(dx, dy)` at each of the nine tile offsets, so prints crossing an edge wrap round. */
function wrapped(size, draw) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
}

function twill(ctx, size, color, step = 6) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size / 128);
  for (let i = -size; i < size * 2; i += step * (size / 128)) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
}

/** Paints a tileable fabric pattern across a size × size canvas. */
export function paintPattern(ctx, size, pattern) {
  if (typeof pattern === "string") {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, size, size);
    return;
  }
  if (pattern.type === "plaid") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    const step = size / 4;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = pattern.band;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(i * step + step * 0.3, 0, step * 0.4, size);
      ctx.fillRect(0, i * step + step * 0.3, size, step * 0.4);
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = pattern.line;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(i * step, 0, step * 0.08, size);
      ctx.fillRect(0, i * step, size, step * 0.08);
    }
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = pattern.thread;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(i * step + step * 0.49, 0, step * 0.03, size);
      ctx.fillRect(0, i * step + step * 0.49, size, step * 0.03);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (pattern.type === "stripes") {
    const band = size / 8;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 ? pattern.b : pattern.a;
      ctx.fillRect(0, i * band, size, band);
    }
    return;
  }
  if (pattern.type === "checker") {
    const cell = size / 4;
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        ctx.fillStyle = (i + j) % 2 ? pattern.b : pattern.a;
        ctx.fillRect(i * cell, j * cell, cell, cell);
      }
    }
    return;
  }
  if (pattern.type === "denim") {
    ctx.fillStyle = "#4a6fa5";
    ctx.fillRect(0, 0, size, size);
    twill(ctx, size, "rgba(255, 255, 255, 0.09)");
    ctx.strokeStyle = "rgba(240, 190, 90, 0.8)";
    ctx.setLineDash([size * 0.023, size * 0.02]);
    ctx.strokeRect(size * 0.06, -4, size * 0.88, size + 8);
    ctx.setLineDash([]);
    return;
  }
  if (pattern.type === "stars") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = pattern.star;
    const spots = [
      [0.15, 0.2], [0.6, 0.12], [0.38, 0.45], [0.82, 0.5], [0.12, 0.72], [0.55, 0.8], [0.9, 0.9],
    ];
    for (const [x, y] of spots) wrapped(size, (dx, dy) => star(ctx, x * size + dx, y * size + dy, size * 0.05));
    return;
  }
  if (pattern.type === "hearts") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = pattern.heart;
    const spots = [[0.12, 0.15], [0.62, 0.1], [0.38, 0.42], [0.86, 0.46], [0.15, 0.7], [0.6, 0.76], [0.92, 0.95]];
    for (const [x, y] of spots) wrapped(size, (dx, dy) => heart(ctx, x * size + dx, y * size + dy, size * 0.045));
    return;
  }
  if (pattern.type === "leopard") {
    paintLeopard(ctx, size, pattern);
    return;
  }
  if (pattern.type === "butterflies") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    const spots = [[0.2, 0.2, 0.3], [0.68, 0.18, -0.4], [0.42, 0.55, 0.1], [0.88, 0.62, 0.5], [0.15, 0.85, -0.2], [0.65, 0.92, 0.3]];
    spots.forEach(([x, y, tilt], i) => {
      wrapped(size, (dx, dy) => {
        ctx.save();
        ctx.translate(x * size + dx, y * size + dy);
        ctx.rotate(tilt);
        butterfly(ctx, 0, 0, size * 0.075, i % 2 ? WHITE : pattern.wing, i % 2 ? pattern.wing : WHITE, 0.03);
        ctx.restore();
      });
    });
    return;
  }
  if (pattern.type === "pleats") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    const step = size / 8;
    for (let i = 0; i < 8; i += 1) {
      const fold = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
      fold.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      fold.addColorStop(0.6, "rgba(255, 255, 255, 0)");
      fold.addColorStop(1, "rgba(0, 0, 0, 0.12)");
      ctx.fillStyle = fold;
      ctx.fillRect(i * step, 0, step, size);
      ctx.fillStyle = pattern.line;
      ctx.fillRect(i * step, 0, Math.max(1, size * 0.008), size);
    }
    return;
  }
  if (pattern.type === "cargo") {
    paintCargo(ctx, size, pattern);
    return;
  }
  if (pattern.type === "ripped") {
    paintRipped(ctx, size, pattern);
    return;
  }
  if (pattern.type === "tiers") {
    paintTiers(ctx, size, pattern);
    return;
  }
  if (pattern.type === "sock") {
    paintSock(ctx, size, pattern);
    return;
  }
  if (pattern.type === "warmer") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = pattern.stripe;
    const gap = size / 12;
    for (let x = gap * 0.45; x < size; x += gap) ctx.fillRect(x, 0, Math.max(2, size * 0.02), size);
    return;
  }
  if (pattern.type === "rib") {
    paintRib(ctx, size, pattern);
    return;
  }
  if (pattern.type === "camo") {
    ctx.fillStyle = pattern.base;
    ctx.fillRect(0, 0, size, size);
    const blobs = [
      [0.12, 0.18, 0.11, 0.06, 0.4, pattern.dark],
      [0.38, 0.12, 0.08, 0.05, -0.5, pattern.blob],
      [0.62, 0.22, 0.14, 0.07, 0.9, "#3e4a32"],
      [0.86, 0.16, 0.07, 0.1, 1.3, pattern.dark],
      [0.22, 0.42, 0.16, 0.07, 0.2, pattern.blob],
      [0.5, 0.4, 0.09, 0.05, -0.8, "#2c3426"],
      [0.78, 0.48, 0.12, 0.08, 0.6, pattern.dark],
      [0.08, 0.68, 0.1, 0.12, 1.1, pattern.blob],
      [0.4, 0.7, 0.15, 0.06, -0.2, pattern.dark],
      [0.68, 0.74, 0.1, 0.08, 0.7, "#556048"],
      [0.9, 0.82, 0.08, 0.05, -0.4, pattern.blob],
      [0.28, 0.9, 0.12, 0.06, 0.3, pattern.dark],
    ];
    for (const [x, y, rx, ry, rot, color] of blobs) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x * size, y * size, rx * size, ry * size, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (pattern.type === "jeans") paintJeans(ctx, size);
  if (pattern.type === "classicdenim") paintClassicDenim(ctx, size);
  if (pattern.type === "classicdenimcuff") paintClassicDenimCuff(ctx, size);
}

/** One ruffled tier per tile: light at the seam, shadowed into the fold, with a scalloped lace edge. */
function paintTiers(ctx, size, pattern) {
  const s = (value) => value * size;
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  const fold = ctx.createLinearGradient(0, 0, 0, size);
  fold.addColorStop(0, "rgba(255, 255, 255, 0.35)");
  fold.addColorStop(0.75, "rgba(0, 0, 0, 0)");
  fold.addColorStop(1, "rgba(60, 40, 30, 0.14)");
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(60, 40, 30, 0.08)";
  ctx.lineWidth = s(0.012);
  for (let x = 0.0625; x < 1; x += 0.125) {
    ctx.beginPath();
    ctx.moveTo(s(x), s(0.05));
    ctx.lineTo(s(x), s(0.9));
    ctx.stroke();
  }
  ctx.fillStyle = pattern.line;
  ctx.fillRect(0, s(0.9), size, s(0.03));
  ctx.fillStyle = WHITE;
  for (let x = 0; x <= 1; x += 0.0625) {
    ctx.beginPath();
    ctx.arc(s(x), s(0.93), s(0.032), 0, Math.PI);
    ctx.fill();
  }
}

/**
 * Knee socks. On a leg, x runs up the shin from the ankle (0) to the knee (1), so the stripes
 * near the right edge ring the top of the sock, under a ribbed cuff.
 */
function paintSock(ctx, size, pattern) {
  const s = (value) => value * size;
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = pattern.stripe;
  ctx.fillRect(s(0.7), 0, s(0.07), size);
  ctx.fillRect(s(0.81), 0, s(0.04), size);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.07)";
  ctx.lineWidth = s(0.012);
  for (let y = 0; y < 1; y += 0.0625) {
    ctx.beginPath();
    ctx.moveTo(s(0.88), s(y));
    ctx.lineTo(size, s(y));
    ctx.stroke();
  }
}

/** Chunky ribbed knit, scrunched into soft folds round the leg. */
function paintRib(ctx, size, pattern) {
  const s = (value) => value * size;
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = pattern.line;
  ctx.lineWidth = s(0.022);
  if (pattern.vertical) {
    for (let x = 0.03125; x < 1; x += 0.0625) {
      ctx.beginPath();
      ctx.moveTo(s(x), 0);
      ctx.lineTo(s(x), size);
      ctx.stroke();
    }
    return;
  }
  for (let y = 0.03125; y < 1; y += 0.0625) {
    ctx.beginPath();
    ctx.moveTo(0, s(y));
    ctx.lineTo(size, s(y));
    ctx.stroke();
  }
  for (const x of [0.12, 0.3, 0.47, 0.62]) {
    const fold = ctx.createLinearGradient(s(x - 0.06), 0, s(x + 0.06), 0);
    fold.addColorStop(0, "rgba(0, 0, 0, 0)");
    fold.addColorStop(0.5, "rgba(70, 50, 30, 0.16)");
    fold.addColorStop(1, "rgba(255, 255, 255, 0.12)");
    ctx.fillStyle = fold;
    ctx.fillRect(s(x - 0.06), 0, s(0.12), size);
  }
}

function paintLeopard(ctx, size, pattern) {
  const rand = mulberry32(11);
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 16; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = size * (0.035 + rand() * 0.025);
    const turn = rand() * Math.PI * 2;
    wrapped(size, (dx, dy) => {
      ctx.fillStyle = "rgba(170, 105, 45, 0.55)";
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, r, r * 0.8, turn, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pattern.spot;
      for (let k = 0; k < 4; k += 1) {
        const angle = turn + k * 1.5;
        ctx.beginPath();
        ctx.ellipse(x + dx + Math.cos(angle) * r * 1.1, y + dy + Math.sin(angle) * r * 1.1, r * 0.45, r * 0.25, angle + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}

/** Khaki/sage twill with a clean flap pocket and subtle side seam. */
function paintCargo(ctx, size, pattern) {
  const s = (value) => value * size;
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  twill(ctx, size, "rgba(45, 48, 36, 0.07)", 5);
  // Subtle vertical trouser fold shading.
  const shade = ctx.createLinearGradient(0, 0, size, 0);
  shade.addColorStop(0, "rgba(35, 38, 28, 0.08)");
  shade.addColorStop(0.5, "rgba(255, 255, 245, 0.06)");
  shade.addColorStop(1, "rgba(35, 38, 28, 0.08)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(45, 48, 36, 0.24)";
  ctx.lineWidth = s(0.008);
  ctx.beginPath();
  ctx.moveTo(s(0.08), 0);
  ctx.lineTo(s(0.08), size);
  ctx.moveTo(s(0.92), 0);
  ctx.lineTo(s(0.92), size);
  ctx.stroke();
  ctx.fillStyle = "rgba(45, 48, 36, 0.1)";
  roundRect(ctx, s(0.32), s(0.46), s(0.36), s(0.3), s(0.03));
  ctx.fill();
  ctx.strokeStyle = "rgba(45, 48, 36, 0.36)";
  ctx.lineWidth = s(0.012);
  ctx.stroke();
  ctx.fillStyle = "rgba(45, 48, 36, 0.16)";
  roundRect(ctx, s(0.3), s(0.42), s(0.4), s(0.09), s(0.024));
  ctx.fill();
}

/** Black denim worn through at the knee, with white threads across the rips. */
function paintRipped(ctx, size, pattern) {
  const rand = mulberry32(23);
  const s = (value) => value * size;
  ctx.fillStyle = pattern.base;
  ctx.fillRect(0, 0, size, size);
  twill(ctx, size, "rgba(255, 255, 255, 0.06)", 5);
  const fade = ctx.createRadialGradient(s(0.5), s(0.5), 0, s(0.5), s(0.5), s(0.4));
  fade.addColorStop(0, "rgba(200, 200, 210, 0.16)");
  fade.addColorStop(1, "rgba(200, 200, 210, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  for (const [y, width] of [[0.44, 0.34], [0.56, 0.24]]) {
    ctx.fillStyle = "#e8e4dc";
    ctx.beginPath();
    ctx.ellipse(s(0.5), s(y), s(width / 2), s(0.03), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 242, 235, 0.95)";
    ctx.lineWidth = s(0.008);
    for (let i = 0; i < 9; i += 1) {
      const x = s(0.5 - width / 2 + 0.03 + rand() * (width - 0.06));
      ctx.beginPath();
      ctx.moveTo(x, s(y - 0.04));
      ctx.lineTo(x + s(rand() * 0.02 - 0.01), s(y + 0.04));
      ctx.stroke();
    }
  }
}

/** Light-wash, faded denim with vertical slub lines and worn highlights. */
function paintJeans(ctx, size) {
  const rand = mulberry32(5);
  ctx.fillStyle = "#6f89aa";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i += 1) {
    const x = rand() * size;
    ctx.strokeStyle = rand() < 0.55 ? `rgba(230, 238, 248, ${0.06 + rand() * 0.14})` : `rgba(28, 42, 66, ${0.05 + rand() * 0.12})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const y = rand() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand() * 4 - 2, y + size * (0.1 + rand() * 0.4));
    ctx.stroke();
  }
  const fade = ctx.createRadialGradient(size * 0.5, size * 0.45, 0, size * 0.5, size * 0.45, size * 0.55);
  fade.addColorStop(0, "rgba(225, 233, 245, 0.28)");
  fade.addColorStop(1, "rgba(225, 233, 245, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  twill(ctx, size, "rgba(255, 255, 255, 0.07)", 5);
  ctx.strokeStyle = "rgba(236, 214, 170, 0.7)";
  ctx.setLineDash([size * 0.02, size * 0.016]);
  ctx.strokeRect(size * 0.05, -4, size * 0.9, size + 8);
  ctx.setLineDash([]);
}

/** Classic medium-blue denim with soft vertical slubbing, warm amber seam stitching, and twill weave. */
function paintClassicDenim(ctx, size) {
  const rand = mulberry32(41);
  ctx.fillStyle = "#4d7ab3";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 200; i += 1) {
    const x = rand() * size;
    ctx.strokeStyle = rand() < 0.55 ? `rgba(218, 232, 248, ${0.06 + rand() * 0.11})` : `rgba(24, 46, 78, ${0.06 + rand() * 0.12})`;
    ctx.lineWidth = 1 + rand() * 1.8;
    ctx.beginPath();
    const y = rand() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand() * 3 - 1.5, y + size * (0.12 + rand() * 0.36));
    ctx.stroke();
  }
  const wash = ctx.createRadialGradient(size * 0.5, size * 0.45, 0, size * 0.5, size * 0.45, size * 0.55);
  wash.addColorStop(0, "rgba(196, 218, 245, 0.22)");
  wash.addColorStop(1, "rgba(196, 218, 245, 0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);
  twill(ctx, size, "rgba(255, 255, 255, 0.08)", 5);
  ctx.strokeStyle = "rgba(238, 188, 92, 0.78)";
  ctx.lineWidth = Math.max(1.2, size * 0.008);
  ctx.setLineDash([size * 0.022, size * 0.016]);
  ctx.strokeRect(size * 0.055, -4, size * 0.89, size + 8);
  ctx.setLineDash([]);
}

/** Lighter cuffed/frayed underside of classic blue denim shorts. */
function paintClassicDenimCuff(ctx, size) {
  const rand = mulberry32(53);
  ctx.fillStyle = "#8aaad0";
  ctx.fillRect(0, 0, size, size);
  twill(ctx, size, "rgba(255, 255, 255, 0.14)", 4);
  for (let i = 0; i < 140; i += 1) {
    const x = rand() * size;
    ctx.strokeStyle = rand() < 0.6 ? `rgba(245, 249, 255, ${0.14 + rand() * 0.18})` : `rgba(60, 92, 134, ${0.1 + rand() * 0.12})`;
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, rand() * size);
    ctx.lineTo(x + size * (0.04 + rand() * 0.08), rand() * size);
    ctx.stroke();
  }
  // Soft frayed pale threads along the lower cuff edge and golden stitch above.
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * size;
    const len = size * (0.04 + rand() * 0.09);
    ctx.strokeStyle = "rgba(238, 244, 252, 0.65)";
    ctx.lineWidth = Math.max(1, size * 0.005);
    ctx.beginPath();
    ctx.moveTo(x, size);
    ctx.lineTo(x + (rand() - 0.5) * size * 0.03, size - len);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(238, 188, 92, 0.82)";
  ctx.lineWidth = Math.max(1.2, size * 0.01);
  ctx.setLineDash([size * 0.024, size * 0.016]);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.22);
  ctx.lineTo(size, size * 0.22);
  ctx.stroke();
  ctx.setLineDash([]);
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.closePath();
  ctx.fill();
}

/** A butterfly centered on x, y, each wing pair about r across. The outline is `line` × 2r wide. */
function butterfly(ctx, x, y, r, upper, lower, line = 0.06) {
  ctx.lineWidth = r * line * 2;
  ctx.strokeStyle = INK;
  for (const side of [-1, 1]) {
    ctx.fillStyle = upper;
    ctx.beginPath();
    ctx.ellipse(x + side * r * 0.5, y - r * 0.3, r * 0.55, r * 0.4, side * -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lower;
    ctx.beginPath();
    ctx.ellipse(x + side * r * 0.4, y + r * 0.32, r * 0.38, r * 0.28, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.arc(x + side * r * 0.55, y - r * 0.35, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.08, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.25, y - r * 0.8);
  ctx.lineTo(x, y - r * 0.4);
  ctx.lineTo(x + r * 0.25, y - r * 0.8);
  ctx.stroke();
}

/**
 * Transparent decorations drawn on the torso front. `overlay` is one id or a list that stacks.
 * "suspenders" draws a collar plus two straps cut from `fabric`; it turns a dress into shirt and shorts.
 * Necklines and bare shoulders are painted in `skin`.
 */
export function paintOverlay(ctx, size, overlay, fabric, skin = "#eab892") {
  ctx.clearRect(0, 0, size, size);
  for (const id of Array.isArray(overlay) ? overlay : [overlay]) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    paintDecoration(ctx, size, id, fabric, skin);
    ctx.restore();
  }
}

function paintDecoration(ctx, size, overlay, fabric, skin) {
  if (overlay === "suspenders") {
    const swatch = document.createElement("canvas");
    swatch.width = 128;
    swatch.height = 128;
    paintPattern(swatch.getContext("2d"), 128, fabric);
    ctx.fillStyle = ctx.createPattern(swatch, "repeat");
    ctx.fillRect(size * 0.2, 0, size * 0.13, size);
    ctx.fillRect(size * 0.67, 0, size * 0.13, size);
    ctx.fillRect(0, size * 0.86, size, size * 0.14);
    ctx.fillStyle = "#3c2114";
    for (const x of [0.265, 0.735]) {
      ctx.beginPath();
      ctx.arc(size * x, size * 0.8, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    paintCollar(ctx, size);
    return;
  }
  if (overlay === "collar") {
    paintCollar(ctx, size);
    return;
  }
  const paint = DECORATIONS[overlay];
  if (paint) paint(ctx, size, (value) => value * size, skin);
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

function paintCollar(ctx, size) {
  ctx.fillStyle = WHITE;
  ctx.fillRect(size * 0.3, 0, size * 0.4, size * 0.05);
  ctx.strokeStyle = "rgba(60, 30, 20, 0.3)";
  ctx.lineWidth = size * 0.008;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.04);
    ctx.lineTo(size / 2 + side * size * 0.2, size * 0.02);
    ctx.quadraticCurveTo(size / 2 + side * size * 0.19, size * 0.13, size / 2 + side * size * 0.02, size * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** A contrast ringer trim round the neck. */
function ringer(ctx, s, color = WHITE) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s(0.045);
  ctx.beginPath();
  ctx.arc(s(0.5), s(-0.02), s(0.17), 0.15, Math.PI - 0.15);
  ctx.stroke();
}

const DECORATIONS = {
  butterfly(ctx, size, s) {
    ringer(ctx, s);
    butterfly(ctx, s(0.5), s(0.48), s(0.2), "#ff7ac0", "#b98cff");
    ctx.fillStyle = "#ffffff";
    for (const [x, y] of [[0.24, 0.36], [0.76, 0.32], [0.3, 0.7], [0.72, 0.68], [0.5, 0.78]]) {
      ctx.beginPath();
      ctx.arc(s(x), s(y), s(0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  smiley(ctx, size, s) {
    ringer(ctx, s);
    ctx.fillStyle = "#ffd84d";
    ctx.strokeStyle = INK;
    ctx.lineWidth = s(0.022);
    ctx.beginPath();
    ctx.arc(s(0.5), s(0.5), s(0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    for (const x of [0.43, 0.57]) {
      ctx.beginPath();
      ctx.ellipse(s(x), s(0.45), s(0.022), s(0.045), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(s(0.5), s(0.5), s(0.11), Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  },
  streetHoodie(ctx, size, s) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = s(0.05);
    ctx.beginPath();
    ctx.arc(s(0.5), s(-0.04), s(0.22), 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = "#f4f1ec";
    ctx.lineWidth = s(0.018);
    for (const [top, bottom] of [[0.43, 0.42], [0.57, 0.58]]) {
      ctx.beginPath();
      ctx.moveTo(s(top), s(0.12));
      ctx.lineTo(s(bottom), s(0.36));
      ctx.stroke();
      ctx.fillStyle = "#c9c5be";
      ctx.fillRect(s(bottom - 0.012), s(0.36), s(0.024), s(0.04));
    }
    ctx.fillStyle = "#ff5fa2";
    star(ctx, s(0.5), s(0.5), s(0.075));
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.moveTo(s(0.24), s(0.98));
    ctx.lineTo(s(0.3), s(0.64));
    ctx.lineTo(s(0.7), s(0.64));
    ctx.lineTo(s(0.76), s(0.98));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = s(0.008);
    ctx.setLineDash([s(0.02), s(0.016)]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(0, s(0.93), size, s(0.07));
  },
  cozyHoodie(ctx, size, s) {
    ctx.strokeStyle = "rgba(80, 70, 70, 0.35)";
    ctx.lineWidth = s(0.04);
    ctx.beginPath();
    ctx.arc(s(0.5), s(-0.02), s(0.2), 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.strokeStyle = "#d9d4cc";
    ctx.lineWidth = s(0.014);
    for (const [top, bottom] of [[0.44, 0.43], [0.56, 0.57]]) {
      ctx.beginPath();
      ctx.moveTo(s(top), s(0.16));
      ctx.lineTo(s(bottom), s(0.34));
      ctx.stroke();
    }
  },
  cardigan(ctx, size, s) {
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.moveTo(s(0.36), 0);
    ctx.lineTo(s(0.64), 0);
    ctx.lineTo(s(0.5), s(0.42));
    ctx.closePath();
    ctx.fill();
    paintCollar(ctx, size);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
    ctx.lineWidth = s(0.03);
    ctx.beginPath();
    ctx.moveTo(s(0.34), 0);
    ctx.lineTo(s(0.5), s(0.44));
    ctx.lineTo(s(0.66), 0);
    ctx.moveTo(s(0.5), s(0.44));
    ctx.lineTo(s(0.5), size);
    ctx.stroke();
    for (const y of [0.52, 0.66, 0.8]) {
      ctx.fillStyle = "#e8c25a";
      ctx.beginPath();
      ctx.arc(s(0.53), s(y), s(0.022), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9a7a2a";
      ctx.lineWidth = s(0.006);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(0, s(0.9), size, s(0.1));
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    for (let x = 0; x < 1; x += 0.04) ctx.fillRect(s(x), s(0.9), s(0.012), s(0.1));
  },
  varsity(ctx, size, s) {
    ctx.strokeStyle = "#1d1a22";
    ctx.lineWidth = s(0.06);
    ctx.beginPath();
    ctx.arc(s(0.5), s(-0.02), s(0.17), 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = s(0.015);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    ctx.lineWidth = s(0.012);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.15));
    ctx.lineTo(s(0.5), s(0.88));
    ctx.stroke();
    for (let y = 0.24; y < 0.86; y += 0.13) {
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.arc(s(0.53), s(y), s(0.02), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b9b4aa";
      ctx.lineWidth = s(0.006);
      ctx.stroke();
    }
    ctx.fillStyle = "#1d1a22";
    ctx.fillRect(0, s(0.88), size, s(0.12));
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, s(0.91), size, s(0.014));
    ctx.fillRect(0, s(0.95), size, s(0.014));
    ctx.font = `900 ${Math.round(s(0.26))}px Arial Black, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = s(0.04);
    ctx.strokeStyle = WHITE;
    ctx.strokeText("S", s(0.3), s(0.4));
    ctx.fillStyle = "#ffd23f";
    ctx.fillText("S", s(0.3), s(0.4));
  },
  polo(ctx, size, s) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#f1f4f8";
      ctx.beginPath();
      ctx.moveTo(s(0.5), s(0.12));
      ctx.lineTo(s(0.5 + side * 0.2), 0);
      ctx.lineTo(s(0.5 + side * 0.24), s(0.1));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(30, 40, 70, 0.35)";
      ctx.lineWidth = s(0.008);
      ctx.stroke();
      ctx.strokeStyle = NAVY;
      ctx.lineWidth = s(0.012);
      ctx.beginPath();
      ctx.moveTo(s(0.5 + side * 0.2), s(0.02));
      ctx.lineTo(s(0.5 + side * 0.232), s(0.09));
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
    ctx.lineWidth = s(0.008);
    ctx.strokeRect(s(0.47), s(0.1), s(0.06), s(0.22));
    for (const y of [0.17, 0.27]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(s(0.5), s(y), s(0.016), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#d7f24a";
    ctx.beginPath();
    ctx.arc(s(0.7), s(0.32), s(0.04), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = s(0.008);
    ctx.beginPath();
    ctx.arc(s(0.66), s(0.32), s(0.03), -1, 1);
    ctx.stroke();
  },
  flannel(ctx, size, s) {
    ctx.fillStyle = "#1d1a22";
    ctx.fillRect(s(0.38), 0, s(0.24), size);
    ctx.strokeStyle = "#2c2a30";
    ctx.lineWidth = s(0.03);
    ctx.beginPath();
    ctx.arc(s(0.5), s(-0.02), s(0.1), 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = "#ffd84d";
    ctx.beginPath();
    ctx.moveTo(s(0.53), s(0.36));
    ctx.lineTo(s(0.45), s(0.52));
    ctx.lineTo(s(0.5), s(0.52));
    ctx.lineTo(s(0.47), s(0.66));
    ctx.lineTo(s(0.56), s(0.48));
    ctx.lineTo(s(0.51), s(0.48));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s(0.5 + side * 0.12), 0);
      ctx.lineTo(s(0.5 + side * 0.3), 0);
      ctx.lineTo(s(0.5 + side * 0.13), s(0.16));
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = s(0.02);
    for (const x of [0.38, 0.62]) {
      ctx.beginPath();
      ctx.moveTo(s(x), 0);
      ctx.lineTo(s(x), size);
      ctx.stroke();
    }
    ctx.fillStyle = "#f4f1ec";
    for (const y of [0.3, 0.5, 0.7, 0.9]) {
      ctx.beginPath();
      ctx.arc(s(0.65), s(y), s(0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  lace(ctx, size, s) {
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, size, s(0.08));
    for (let x = 0.04; x < 1; x += 0.08) {
      ctx.beginPath();
      ctx.arc(s(x), s(0.08), s(0.04), 0, Math.PI);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-out";
    for (let x = 0.04; x < 1; x += 0.08) {
      ctx.beginPath();
      ctx.arc(s(x), s(0.075), s(0.013), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ff8fcf";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s(0.5), s(0.17));
      ctx.lineTo(s(0.5 + side * 0.08), s(0.12));
      ctx.lineTo(s(0.5 + side * 0.08), s(0.22));
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(s(0.5), s(0.17), s(0.022), 0, Math.PI * 2);
    ctx.fill();
  },
  bib(ctx, size) {
    const denim = document.createElement("canvas");
    denim.width = 128;
    denim.height = 128;
    paintPattern(denim.getContext("2d"), 128, { type: "denim" });
    ctx.fillStyle = ctx.createPattern(denim, "repeat");
    ctx.fillRect(size * 0.2, size * 0.38, size * 0.6, size * 0.62);
    ctx.fillRect(size * 0.18, 0, size * 0.12, size * 0.42);
    ctx.fillRect(size * 0.7, 0, size * 0.12, size * 0.42);
    ctx.fillStyle = "#f2c14e";
    for (const x of [0.26, 0.74]) {
      ctx.beginPath();
      ctx.arc(size * x, size * 0.44, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    ctx.fillRect(size * 0.36, size * 0.56, size * 0.28, size * 0.2);
  },
  number(ctx, size) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.round(size * 0.46)}px Arial Black, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("7", size / 2, size * 0.56);
    ctx.fillRect(0, 0, size, size * 0.06);
  },
  prisonNumber(ctx, size) {
    // A white name tag with an inmate number, sewn over the stripes.
    ctx.fillStyle = "#fbf8f0";
    roundRect(ctx, size * 0.24, size * 0.3, size * 0.52, size * 0.26, size * 0.03);
    ctx.fill();
    ctx.strokeStyle = "#1d1d22";
    ctx.lineWidth = size * 0.02;
    ctx.stroke();
    ctx.fillStyle = "#1d1d22";
    ctx.font = `800 ${Math.round(size * 0.17)}px Arial Black, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("100", size / 2, size * 0.44);
  },
  police(ctx, size) {
    // A shirt collar, buttons down the middle, two pocket flaps, and a gold star badge.
    ctx.fillStyle = "#16203d";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(size / 2, size * 0.12);
      ctx.lineTo(size / 2 + side * size * 0.2, 0);
      ctx.lineTo(size / 2 + side * size * 0.24, size * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#16203d";
    ctx.lineWidth = size * 0.014;
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.12);
    ctx.lineTo(size / 2, size);
    ctx.stroke();
    ctx.fillStyle = "#c9ccd6";
    for (const y of [0.26, 0.44, 0.62, 0.8]) {
      ctx.beginPath();
      ctx.arc(size * 0.53, size * y, size * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#1a2647";
    for (const x of [0.22, 0.62]) {
      roundRect(ctx, size * x, size * 0.45, size * 0.18, size * 0.07, size * 0.015);
      ctx.fill();
    }
    ctx.fillStyle = "#b8871a";
    star(ctx, size * 0.71, size * 0.28, size * 0.11);
    ctx.fillStyle = "#ffd447";
    star(ctx, size * 0.71, size * 0.28, size * 0.085);
  },
  vest(ctx, size) {
    // A tee showing at the neck, a zip, two shiny safety bands, and a pocket with a pink pencil.
    ctx.fillStyle = "#9fc8ff";
    ctx.beginPath();
    ctx.moveTo(size * 0.34, 0);
    ctx.lineTo(size * 0.66, 0);
    ctx.lineTo(size * 0.5, size * 0.3);
    ctx.closePath();
    ctx.fill();
    for (const y of [0.5, 0.74]) {
      ctx.fillStyle = "#fff3a0";
      ctx.fillRect(0, size * y, size, size * 0.11);
      ctx.fillStyle = "#e9eef5";
      ctx.fillRect(0, size * (y + 0.035), size, size * 0.04);
    }
    ctx.strokeStyle = "#d9742a";
    ctx.lineWidth = size * 0.016;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.3);
    ctx.lineTo(size * 0.5, size);
    ctx.stroke();
    ctx.fillStyle = "#ff4d8d";
    ctx.fillRect(size * 0.7, size * 0.17, size * 0.035, size * 0.15);
    ctx.fillStyle = "#e8852f";
    roundRect(ctx, size * 0.62, size * 0.27, size * 0.2, size * 0.14, size * 0.02);
    ctx.fill();
  },
  apron(ctx, size) {
    // A mint bib on neck straps, lace along its top, a heart pocket, and a few paint dabs.
    ctx.fillStyle = "#7dcea0";
    ctx.fillRect(size * 0.28, 0, size * 0.07, size * 0.3);
    ctx.fillRect(size * 0.65, 0, size * 0.07, size * 0.3);
    roundRect(ctx, size * 0.22, size * 0.28, size * 0.56, size * 0.8, size * 0.06);
    ctx.fill();
    ctx.fillStyle = "#fff6ea";
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(size * (0.26 + i * 0.08), size * 0.28, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    roundRect(ctx, size * 0.36, size * 0.6, size * 0.28, size * 0.22, size * 0.04);
    ctx.fill();
    ctx.fillStyle = "#ff4d8d";
    heart(ctx, size * 0.5, size * 0.7, size * 0.07);
    for (const [x, y, r, hex] of [[0.3, 0.44, 0.03, "#ffd23f"], [0.68, 0.5, 0.035, "#ff4d8d"], [0.62, 0.38, 0.022, "#b79cff"], [0.28, 0.9, 0.028, "#9fc8ff"]]) {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(size * x, size * y, size * r, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  sageTie(ctx, size, s, skin) {
    // Sage/olive halter crop tank with soft gathered folds and a dark vintage butterfly/tie-front detail.
    bareNeck(ctx, s, skin, 0.22, 0.3, [[0.3, 0.045], [0.655, 0.045]]);
    neckEdge(ctx, s, 0.22, 0.3, "rgba(55, 60, 46, 0.45)", 0.012);
    // Soft washed/marbled cream highlights.
    const wash = ctx.createRadialGradient(s(0.5), s(0.5), s(0.04), s(0.5), s(0.52), s(0.38));
    wash.addColorStop(0, "rgba(244, 244, 232, 0.32)");
    wash.addColorStop(1, "rgba(70, 74, 58, 0.08)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, s(0.26), size, s(0.74));
    // Soft gathered pleats radiating from the center.
    ctx.strokeStyle = "rgba(52, 56, 44, 0.32)";
    ctx.lineWidth = s(0.009);
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s(0.5 + i * 0.09), s(0.28));
      ctx.quadraticCurveTo(s(0.5 + i * 0.04), s(0.44), s(0.5), s(0.5));
      ctx.stroke();
    }
    // Dark vintage center graphic / butterfly-tie motif.
    ctx.fillStyle = "rgba(38, 42, 34, 0.78)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s(0.5 + side * 0.055), s(0.52), s(0.055), s(0.038), side * -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s(0.5 + side * 0.04), s(0.6), s(0.036), s(0.05), side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(32, 35, 28, 0.85)";
    ctx.lineWidth = s(0.014);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.42));
    ctx.lineTo(s(0.5), s(0.74));
    ctx.stroke();
    ctx.strokeStyle = "rgba(48, 52, 40, 0.55)";
    ctx.lineWidth = s(0.014);
    ctx.beginPath();
    ctx.moveTo(0, s(0.96));
    ctx.quadraticCurveTo(s(0.5), s(0.99), size, s(0.96));
    ctx.stroke();
  },
  berrySweetheart(ctx, size, s, skin) {
    // Deep burgundy off-shoulder sweetheart ribbed crop top with tiny front buttons and a center bow.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, s(0.2));
    ctx.quadraticCurveTo(s(0.76), s(0.14), s(0.5), s(0.28));
    ctx.quadraticCurveTo(s(0.24), s(0.14), 0, s(0.2));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(42, 6, 12, 0.7)";
    ctx.lineWidth = s(0.016);
    ctx.beginPath();
    ctx.moveTo(0, s(0.2));
    ctx.quadraticCurveTo(s(0.24), s(0.14), s(0.5), s(0.28));
    ctx.quadraticCurveTo(s(0.76), s(0.14), size, s(0.2));
    ctx.stroke();
    // Subtle center placket and vertical knit rib lines.
    ctx.strokeStyle = "rgba(36, 4, 10, 0.35)";
    ctx.lineWidth = s(0.01);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.28));
    ctx.lineTo(s(0.5), size);
    ctx.stroke();
    for (const y of [0.42, 0.56, 0.7]) {
      ctx.fillStyle = "#3a0b12";
      ctx.beginPath();
      ctx.arc(s(0.5), s(y), s(0.016), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 220, 225, 0.35)";
      ctx.lineWidth = s(0.005);
      ctx.stroke();
    }
    paintBow(ctx, s(0.5), s(0.31), s(0.042), "#8c2434");
    ctx.fillStyle = "rgba(38, 5, 11, 0.4)";
    ctx.fillRect(0, s(0.92), size, s(0.08));
  },
  tankZip(ctx, size, s, skin) {
    // A scoop neck on thin straps, a short zip with a ring pull, and a stitched cropped hem.
    bareNeck(ctx, s, skin, 0.2, 0.27, [[0.26, 0.05], [0.69, 0.05]]);
    neckEdge(ctx, s, 0.2, 0.27, "rgba(50, 60, 45, 0.45)", 0.016);
    ctx.strokeStyle = "#c9ccd3";
    ctx.lineWidth = s(0.014);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.27));
    ctx.lineTo(s(0.5), s(0.48));
    ctx.stroke();
    ctx.lineWidth = s(0.006);
    for (let y = 0.29; y < 0.48; y += 0.02) {
      ctx.beginPath();
      ctx.moveTo(s(0.485), s(y));
      ctx.lineTo(s(0.515), s(y));
      ctx.stroke();
    }
    ctx.strokeStyle = "#e3e5ea";
    ctx.lineWidth = s(0.012);
    ctx.beginPath();
    ctx.arc(s(0.5), s(0.33), s(0.03), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(50, 60, 45, 0.5)";
    ctx.lineWidth = s(0.014);
    ctx.beginPath();
    ctx.moveTo(0, s(0.59));
    ctx.lineTo(size, s(0.59));
    ctx.stroke();
    ctx.setLineDash([s(0.02), s(0.016)]);
    ctx.lineWidth = s(0.006);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.moveTo(0, s(0.565));
    ctx.lineTo(size, s(0.565));
    ctx.stroke();
    ctx.setLineDash([]);
  },
  laceCami(ctx, size, s, skin) {
    // A soft neckline on spaghetti straps, edged in white lace, with a little pink bow.
    bareNeck(ctx, s, skin, 0.17, 0.25, [[0.29, 0.03], [0.68, 0.03]]);
    const along = (t) => {
      const control = 2 * 0.25 - 0.17;
      return [t, (1 - t) * (1 - t) * 0.17 + 2 * (1 - t) * t * control + t * t * 0.17];
    };
    ctx.fillStyle = WHITE;
    for (let t = 0; t <= 1; t += 1 / 16) {
      const [x, y] = along(t);
      ctx.beginPath();
      ctx.arc(s(x), s(y), s(0.032), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-out";
    for (let t = 1 / 32; t < 1; t += 1 / 16) {
      const [x, y] = along(t);
      ctx.beginPath();
      ctx.arc(s(x), s(y + 0.022), s(0.009), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    paintBow(ctx, s(0.5), s(0.27), s(0.05), "#ff8fb8");
  },
  squareNeck(ctx, size, s, skin) {
    // A square neckline on wide straps, a ruffled cropped hem, and a tiny blue bow at the waist.
    ctx.fillStyle = skin;
    ctx.fillRect(s(0.3), 0, s(0.4), s(0.2));
    ctx.fillRect(0, 0, s(0.18), s(0.1));
    ctx.fillRect(s(0.82), 0, s(0.18), s(0.1));
    ctx.strokeStyle = "rgba(40, 6, 12, 0.6)";
    ctx.lineWidth = s(0.018);
    ctx.beginPath();
    ctx.moveTo(s(0.3), 0);
    ctx.lineTo(s(0.3), s(0.2));
    ctx.lineTo(s(0.7), s(0.2));
    ctx.lineTo(s(0.7), 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(40, 6, 12, 0.35)";
    ctx.fillRect(0, s(0.555), size, s(0.035));
    for (let x = 0; x <= 1; x += 0.0625) {
      ctx.beginPath();
      ctx.arc(s(x), s(0.59), s(0.02), 0, Math.PI);
      ctx.fill();
    }
    paintBow(ctx, s(0.5), s(0.565), s(0.045), "#6f9fd6");
  },
  corset(ctx, size, s, skin) {
    // A sweetheart neckline, boning seams, and silver lacing down the front.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, s(0.15));
    ctx.quadraticCurveTo(s(0.75), s(0.31), s(0.5), s(0.21));
    ctx.quadraticCurveTo(s(0.25), s(0.31), 0, s(0.15));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(150, 140, 130, 0.55)";
    ctx.lineWidth = s(0.014);
    ctx.beginPath();
    ctx.moveTo(size, s(0.15));
    ctx.quadraticCurveTo(s(0.75), s(0.31), s(0.5), s(0.21));
    ctx.quadraticCurveTo(s(0.25), s(0.31), 0, s(0.15));
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 110, 100, 0.25)";
    ctx.lineWidth = s(0.01);
    for (const x of [0.3, 0.38, 0.62, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(s(x), s(0.26));
      ctx.lineTo(s(x), s(0.86));
      ctx.stroke();
    }
    const rows = [0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78];
    ctx.strokeStyle = "#b9bcc6";
    ctx.lineWidth = s(0.008);
    for (let i = 0; i < rows.length - 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s(0.45), s(rows[i]));
      ctx.lineTo(s(0.55), s(rows[i + 1]));
      ctx.moveTo(s(0.55), s(rows[i]));
      ctx.lineTo(s(0.45), s(rows[i + 1]));
      ctx.stroke();
    }
    ctx.fillStyle = "#9a9ea9";
    for (const y of rows) {
      for (const x of [0.45, 0.55]) {
        ctx.beginPath();
        ctx.arc(s(x), s(y), s(0.011), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  offShoulder(ctx, size, s, skin) {
    // Bare shoulders above a wide ribbed neckband, soft knit, and a ribbed hem.
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, size, s(0.16));
    ctx.fillStyle = "rgba(120, 100, 70, 0.12)";
    ctx.fillRect(0, s(0.16), size, s(0.09));
    ctx.fillRect(0, s(0.9), size, s(0.1));
    ctx.strokeStyle = "rgba(120, 100, 70, 0.18)";
    ctx.lineWidth = s(0.008);
    for (let x = 0.02; x < 1; x += 0.035) {
      ctx.beginPath();
      ctx.moveTo(s(x), s(0.16));
      ctx.lineTo(s(x), s(0.25));
      ctx.moveTo(s(x), s(0.9));
      ctx.lineTo(s(x), size);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(120, 100, 70, 0.07)";
    for (let x = 0.025; x < 1; x += 0.05) {
      ctx.beginPath();
      ctx.moveTo(s(x), s(0.26));
      ctx.lineTo(s(x), s(0.89));
      ctx.stroke();
    }
  },
  straps(ctx, size, s, skin) {
    bareNeck(ctx, s, skin, 0.2, 0.26, [[0.2, 0.1], [0.7, 0.1]]);
    neckEdge(ctx, s, 0.2, 0.26, "rgba(40, 30, 30, 0.35)", 0.012);
  },
  cropzip(ctx, size, s) {
    ctx.strokeStyle = "#f4f4f6";
    ctx.lineWidth = s(0.035);
    ctx.beginPath();
    ctx.moveTo(0, s(0.92));
    ctx.lineTo(size, s(0.92));
    ctx.stroke();
    ctx.strokeStyle = "#e6c15a";
    ctx.lineWidth = s(0.02);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.1));
    ctx.lineTo(s(0.5), s(0.9));
    ctx.stroke();
    ctx.strokeStyle = "#8a6a30";
    ctx.lineWidth = s(0.008);
    for (let y = 0.16; y < 0.88; y += 0.08) {
      ctx.beginPath();
      ctx.moveTo(s(0.47), s(y));
      ctx.lineTo(s(0.53), s(y + 0.03));
      ctx.stroke();
    }
    ctx.fillStyle = "#e6c15a";
    ctx.fillRect(s(0.46), s(0.48), s(0.08), s(0.07));
  },
  zip(ctx, size, s) {
    ringer(ctx, s, "#f4f4f6");
    ctx.strokeStyle = "#f2f2f4";
    ctx.lineWidth = s(0.02);
    ctx.beginPath();
    ctx.moveTo(0, s(0.7));
    ctx.lineTo(size, s(0.7));
    ctx.stroke();
    ctx.strokeStyle = "#d5dbe3";
    ctx.lineWidth = s(0.018);
    ctx.beginPath();
    ctx.moveTo(s(0.5), s(0.14));
    ctx.lineTo(s(0.5), s(0.7));
    ctx.stroke();
    ctx.strokeStyle = "#8e97a6";
    ctx.lineWidth = s(0.008);
    for (let y = 0.18; y < 0.68; y += 0.04) {
      ctx.beginPath();
      ctx.moveTo(s(0.47), s(y));
      ctx.lineTo(s(0.53), s(y + 0.014));
      ctx.stroke();
    }
    ctx.fillStyle = "#c5ccd6";
    ctx.fillRect(s(0.47), s(0.42), s(0.06), s(0.05));
  },
  graphic(ctx, size, s) {
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(s(0.5), s(0.48), s(0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6e3832";
    star(ctx, s(0.5), s(0.48), s(0.09));
  },
};

/** Skin above a curved neckline from `side` at the edges down to `middle`, leaving `straps` ([x, width]) of fabric. */
function bareNeck(ctx, s, skin, side, middle, straps = []) {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(s(1), 0);
  ctx.lineTo(s(1), s(side));
  ctx.quadraticCurveTo(s(0.5), s(2 * middle - side), 0, s(side));
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  for (const [x, width] of straps) ctx.fillRect(s(x), 0, s(width), s(middle));
  ctx.globalCompositeOperation = "source-over";
}

function neckEdge(ctx, s, side, middle, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s(width);
  ctx.beginPath();
  ctx.moveTo(0, s(side));
  ctx.quadraticCurveTo(s(0.5), s(2 * middle - side), s(1), s(side));
  ctx.stroke();
}

/** A little ribbon bow centered on x, y, about 2r across. */
export function paintBow(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * r, y - r * 0.6);
    ctx.lineTo(x + side * r, y + r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + side * r * 0.1, y);
    ctx.lineTo(x + side * r * 0.5, y + r * 1.1);
    ctx.lineTo(x + side * r * 0.2, y + r * 1.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}
