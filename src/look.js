import { cleanClothes, defaultClothes } from "./clothes.js";
import { COSTUMES } from "./costumes.js";
import { DANCES } from "./dances.js";
import { cleanFaceParts, CUSTOM_FACE, defaultFaceParts, FACES } from "./faces.js";
import { t } from "./i18n.js";
import { cleanOutfitParts, CUSTOM_OUTFIT, defaultOutfitParts, OUTFITS } from "./outfits.js";
import { SONGS } from "./songs.js";

const STORAGE_KEY = "asmr-squishy-obby:v2";
const LEGACY_KEY = "asmr-squishy-obby";

export const HAIR_SWATCHES = [
  "#f4e2b8",
  "#e8b65a",
  "#8a5a3b",
  "#2e2228",
  "#d8553f",
  "#6e2a2a",
  "#ff9ec7",
  "#9fc8ff",
  "#c7a8ff",
  "#a8e6cf",
  "#dfe2ea",
];

export const BODIES = [
  { id: "girl", label: "Girl" },
  { id: "boy", label: "Boy" },
];

export const AGES = [
  { id: "kid", label: "Kid" },
  { id: "teen", label: "Teen" },
  { id: "adult", label: "Grown-up" },
];

/** Roblox-style slim torso with chunky blocky legs, smooth human body, or classic all-blocky body. */
export const SHAPES = [
  { id: "doll", label: t("shape.doll") },
  { id: "human", label: t("shape.human") },
  { id: "blocky", label: t("shape.blocky") },
];

/** Simple mitten hands, or open hands with a palm, four fingers, and a thumb. Blocky bodies ignore this. */
export const HANDS = [
  { id: "simple", label: t("hands.simple") },
  { id: "open", label: t("hands.open") },
];

/** None, the original gold necklace, or the clover. Buttons draw the picture; the name is the label. */
export const NECKLACES = [
  { id: "none", label: t("necklace.none") },
  { id: "classic", label: t("necklace.classic") },
  { id: "clover", label: t("necklace.clover") },
];

/** "none", "classic", or "clover". A saved `true` is the original necklace. */
export function necklaceStyle(value) {
  if (value === "clover") return "clover";
  return value === true || value === "classic" ? "classic" : "none";
}

/** What to store and send. `true` keeps old saves meaning the original necklace. */
export function necklaceSaved(value) {
  if (value === "clover") return "clover";
  return value === true || value === "classic";
}

export const HAIR_STYLES = [
  { id: "bubblebraids", label: t("hair.bubblebraids") },
  { id: "coquettecurls", label: t("hair.coquettecurls") },
  { id: "chunkybraids", label: t("hair.chunkybraids") },
  { id: "softwaves", label: t("hair.softwaves") },
  { id: "straight", label: t("hair.straight") },
  { id: "wolfcut", label: t("hair.wolfcut") },
  { id: "layers", label: t("hair.layers") },
  { id: "curtain", label: t("hair.curtain") },
  { id: "moneypiece", label: t("hair.moneypiece") },
  { id: "pigtails", label: t("hair.pigtails") },
  { id: "lowbun", label: t("hair.lowbun") },
  { id: "ponywaves", label: t("hair.ponywaves") },
  { id: "ombrepony", label: t("hair.ombrepony") },
  { id: "scrunchie", label: t("hair.scrunchie") },
  { id: "messybun", label: t("hair.messybun") },
  { id: "braidwaves", label: t("hair.braidwaves") },
  { id: "fluffycurls", label: t("hair.fluffycurls") },
  { id: "pinkflower", label: t("hair.pinkflower") },
  { id: "orangeflower", label: t("hair.orangeflower") },
  { id: "curlybuns", label: t("hair.curlybuns") },
  { id: "braidbuns", label: t("hair.braidbuns") },
  { id: "bowpigtails", label: t("hair.bowpigtails") },
  { id: "bowwaves", label: t("hair.bowwaves") },
  { id: "beanie", label: t("hair.beanie") },
  { id: "capcurls", label: t("hair.capcurls") },
  { id: "beretbraid", label: t("hair.beretbraid") },
  { id: "trackwaves", label: t("hair.trackwaves") },
  { id: "dolltails", label: t("hair.dolltails") },
  { id: "shortbob", label: t("hair.shortbob") },
  { id: "halfbow", label: t("hair.halfbow") },
  { id: "cloudcurls", label: t("hair.cloudcurls") },
  { id: "flowercrown", label: t("hair.flowercrown") },
  { id: "bowbangs", label: t("hair.bowbangs") },
  { id: "clipstraight", label: t("hair.clipstraight") },
  { id: "bandlong", label: t("hair.bandlong") },
  { id: "heartside", label: t("hair.heartside") },
  { id: "capbraids", label: t("hair.capbraids") },
  { id: "clipbows", label: t("hair.clipbows") },
  { id: "beretbrown", label: t("hair.beretbrown") },
  { id: "highbun", label: t("hair.highbun") },
];

/** Course squishies the avatar can carry. `none` puts the hand back down. */
export const HELD_FOODS = [
  { id: "none", label: t("held.none") },
  { id: "dumpling", label: t("held.dumpling") },
  { id: "jelly", label: t("held.jelly") },
  { id: "cheese", label: t("held.cheese") },
  { id: "blob", label: t("held.blob") },
];

/** The hair style a body starts with until the player picks another. */
export function defaultHair(body) {
  return body === "boy" ? "wolfcut" : "softwaves";
}

export const SKIN_SWATCHES = ["#ffe0c8", "#eab892", "#d29a6c", "#a8714a", "#6e4630"];

/** Presets with a `body` also switch girl/boy and hair style; ones without `face` keep the player's chosen face. */
export const PRESETS = [
  {
    name: t("preset.sagey2k"),
    body: "girl",
    age: "teen",
    shape: "doll",
    hair: "bubblebraids",
    hairColor: "#5c4438",
    outfit: "y2k",
    skinColor: "#e8be9e",
    bow: false,
    clothes: { hat: "sagecap", top: "sagetank", bottom: "sagecargo", socks: "none", neck: "none" },
  },
  {
    name: t("preset.pinkcoquette"),
    body: "girl",
    age: "teen",
    shape: "doll",
    hair: "coquettecurls",
    hairColor: "#f2e0be",
    outfit: "y2k",
    skinColor: "#e5b998",
    bow: false,
    clothes: { hat: "bowband", top: "pinkcami", bottom: "lacepants", socks: "pinksocks", neck: "locket" },
  },
  {
    name: t("preset.berrybraids"),
    body: "girl",
    age: "teen",
    shape: "doll",
    hair: "chunkybraids",
    hairColor: "#442d24",
    outfit: "y2k",
    skinColor: "#e0b390",
    bow: false,
    clothes: { hat: "berryband", top: "berrycrop", bottom: "jeanshorts", socks: "brownsocks", neck: "goldpendant" },
  },
  { name: "Classic", face: "glam", hairColor: "#f4e2b8", outfit: "y2k", skinColor: "#eab892", bow: false },
  { name: "Dumpling", face: "glam", hairColor: "#9fc8ff", outfit: "butterfly", skinColor: "#ffe0c8", bow: true },
  { name: "Rainbow", face: "glam", hairColor: "rainbow", outfit: "skater", skinColor: "#d29a6c", bow: true },
  { name: "Sporty", face: "glam", hairColor: "#2e2228", outfit: "tennis", skinColor: "#a8714a", bow: false },
  {
    name: t("preset.emo"),
    body: "boy",
    hair: "wolfcut",
    face: "glam",
    hairColor: "#141214",
    outfit: "grunge",
    skinColor: "#ffe0c8",
    bow: false,
  },
];

export function defaultLook() {
  return {
    body: "girl",
    hair: "softwaves",
    age: "kid",
    shape: "doll",
    hands: "simple",
    face: FACES[0].id,
    faceParts: defaultFaceParts(),
    hairColor: "#f4e2b8",
    outfit: OUTFITS[0].id,
    outfitParts: defaultOutfitParts(),
    clothes: defaultClothes(),
    skinColor: "#eab892",
    bow: false,
    necklace: false,
    headband: false,
    bracelet: false,
    held: "none",
    costume: "none",
    police: false,
    dance: "cheer",
    song: "jazz",
    quality: "high",
  };
}

export function loadLook() {
  const look = defaultLook();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? "null");
      if (legacy?.quality === "high" || legacy?.quality === "low") look.quality = legacy.quality;
      return look;
    }
    return cleanLook(JSON.parse(raw));
  } catch {
    return defaultLook();
  }
}

/** Keeps only known ids and valid colors from a stored or received look. */
export function cleanLook(data) {
  const look = defaultLook();
  if (!data || typeof data !== "object") return look;
  if (BODIES.some((body) => body.id === data.body)) look.body = data.body;
  look.hair = HAIR_STYLES.some((style) => style.id === data.hair) ? data.hair : defaultHair(look.body);
  if (AGES.some((age) => age.id === data.age)) look.age = data.age;
  if (SHAPES.some((shape) => shape.id === data.shape)) look.shape = data.shape;
  if (HANDS.some((hand) => hand.id === data.hands)) look.hands = data.hands;
  // The face maker is gone. A saved "custom" face falls back to glam, the free preset.
  if (data.face === CUSTOM_FACE) look.face = "glam";
  else if (FACES.some((face) => face.id === data.face)) look.face = data.face;
  look.faceParts = cleanFaceParts(data.faceParts);
  if (data.hairColor === "rainbow" || isHex(data.hairColor)) look.hairColor = data.hairColor.toLowerCase();
  if (data.outfit === CUSTOM_OUTFIT || OUTFITS.some((outfit) => outfit.id === data.outfit)) look.outfit = data.outfit;
  look.outfitParts = cleanOutfitParts(data.outfitParts);
  look.clothes = cleanClothes(data.clothes);
  if (isHex(data.skinColor)) look.skinColor = data.skinColor.toLowerCase();
  if (typeof data.bow === "boolean") look.bow = data.bow;
  if (HELD_FOODS.some((food) => food.id === data.held)) look.held = data.held;
  look.necklace = necklaceSaved(data.necklace);
  for (const key of ["headband", "bracelet"]) {
    if (typeof data[key] === "boolean") look[key] = data[key];
  }
  if (COSTUMES.some((costume) => costume.id === data.costume)) look.costume = data.costume;
  if (typeof data.police === "boolean") look.police = data.police;
  if (DANCES.some((dance) => dance.id === data.dance)) look.dance = data.dance;
  if (SONGS.some((song) => song.id === data.song)) look.song = data.song;
  if (data.quality === "high" || data.quality === "low") look.quality = data.quality;
  return look;
}

export function saveLook(look) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      body: look.body,
      hair: look.hair,
      age: look.age,
      shape: look.shape,
      hands: look.hands,
      face: look.face,
      faceParts: look.faceParts,
      hairColor: look.hairColor,
      outfit: look.outfit,
      outfitParts: look.outfitParts,
      clothes: look.clothes,
      skinColor: look.skinColor,
      bow: look.bow,
      necklace: necklaceSaved(look.necklace),
      headband: look.headband === true,
      bracelet: look.bracelet === true,
      held: look.held,
      costume: look.costume,
      police: look.police,
      dance: look.dance,
      song: look.song,
      quality: look.quality,
    }),
  );
}

function isHex(value) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}
