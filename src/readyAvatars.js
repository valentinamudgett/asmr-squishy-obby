import { t } from "./i18n.js";

/** One ready-made girl. Shop equip copies these fields onto the look. */
function girl(look) {
  return {
    body: "girl",
    age: "teen",
    shape: "human",
    bow: false,
    necklace: false,
    headband: false,
    bracelet: false,
    held: "none",
    costume: "none",
    ...look,
  };
}

/**
 * Full looks matched to the reference photos. Hair and outfit ids are the ones built for that photo.
 * `yaw` is only for the compare render (how far the camera swings); equip ignores it.
 */
export const READY_AVATARS = {
  sagey2k: girl({
    shape: "doll",
    hair: "bubblebraids",
    face: "glam",
    hairColor: "#5c4438",
    outfit: "y2k",
    skinColor: "#e8be9e",
    clothes: { hat: "sagecap", top: "sagetank", bottom: "sagecargo", socks: "none", neck: "none" },
    yaw: 0,
  }),
  pinkcoquette: girl({
    shape: "doll",
    hair: "coquettecurls",
    face: "glam",
    hairColor: "#f2e0be",
    outfit: "y2k",
    skinColor: "#e5b998",
    clothes: { hat: "bowband", top: "pinkcami", bottom: "lacepants", socks: "pinksocks", neck: "locket" },
    yaw: 0,
  }),
  berrybraids: girl({
    shape: "doll",
    hair: "chunkybraids",
    face: "glam",
    hairColor: "#442d24",
    outfit: "y2k",
    skinColor: "#e0b390",
    clothes: { hat: "berryband", top: "berrycrop", bottom: "jeanshorts", socks: "brownsocks", neck: "goldpendant" },
    yaw: 0,
  }),
  butterfly: girl({
    age: "kid",
    hair: "softwaves",
    face: "glam",
    hairColor: "#f4e2b8",
    outfit: "y2k",
    skinColor: "#c58c62",
    yaw: 0,
  }),
  track: girl({
    hair: "trackwaves",
    face: "glam",
    hairColor: "#4a3028",
    outfit: "track",
    skinColor: "#e8c09a",
    yaw: 0.5,
  }),
  frill: girl({
    hair: "dolltails",
    face: "glam",
    hairColor: "#f4e2b8",
    outfit: "frilldress",
    skinColor: "#ffe0c8",
    yaw: 0,
  }),
  angel: girl({
    hair: "shortbob",
    face: "glam",
    hairColor: "#f4e2b8",
    outfit: "beigeset",
    skinColor: "#f3d5b8",
    costume: "angel",
    yaw: 0,
  }),
  pleats: girl({
    hair: "trackwaves",
    face: "glam",
    hairColor: "#e8c9a0",
    outfit: "pleatset",
    skinColor: "#eab892",
    yaw: 0,
  }),
  stripe: girl({
    hair: "halfbow",
    face: "glam",
    hairColor: "#6a4330",
    outfit: "stripepants",
    skinColor: "#eab892",
    yaw: 0,
  }),
  cloud: girl({
    hair: "cloudcurls",
    face: "glam",
    hairColor: "#1a1218",
    outfit: "puffskirt",
    skinColor: "#eab892",
    yaw: 0,
  }),
  crown: girl({
    hair: "flowercrown",
    face: "glam",
    hairColor: "#e8c9a0",
    outfit: "corset",
    skinColor: "#ffe0c8",
    yaw: 0,
  }),
  bangs: girl({
    hair: "bowbangs",
    face: "glam",
    hairColor: "#8a5a3b",
    outfit: "tanskirt",
    skinColor: "#eab892",
    yaw: 0,
  }),
  cargo: girl({
    hair: "clipstraight",
    face: "glam",
    hairColor: "#1a1218",
    outfit: "denimcargo",
    skinColor: "#eab892",
    yaw: 0,
  }),
  bun: girl({
    hair: "highbun",
    face: "glam",
    hairColor: "#f0d7a8",
    outfit: "buntop",
    skinColor: "#ffe0c8",
    yaw: 0.2,
  }),
  tee: girl({
    hair: "bandlong",
    face: "glam",
    hairColor: "#e8c9a0",
    outfit: "graphictee",
    skinColor: "#eab892",
    yaw: 0,
  }),
  heart: girl({
    hair: "heartside",
    face: "glam",
    hairColor: "#6a4330",
    outfit: "pinkcardigan",
    skinColor: "#eab892",
    yaw: 0,
  }),
  camo: girl({
    hair: "straight",
    face: "glam",
    hairColor: "#f0d7b0",
    outfit: "camopants",
    skinColor: "#eab892",
    yaw: 0,
  }),
  capcargo: girl({
    hair: "capbraids",
    face: "glam",
    hairColor: "#6a4330",
    outfit: "browncargo",
    skinColor: "#eab892",
    yaw: 0,
  }),
  headskirt: girl({
    hair: "bandlong",
    face: "glam",
    hairColor: "#f4e2b8",
    outfit: "pinkskirt",
    skinColor: "#ffe0c8",
    yaw: 0,
  }),
  beret: girl({
    hair: "beretbrown",
    face: "glam",
    hairColor: "#6a4330",
    outfit: "brownset",
    skinColor: "#eab892",
    yaw: 0.4,
  }),
  cozy: girl({
    hair: "bowpigtails",
    face: "glam",
    hairColor: "#f7f1e4",
    outfit: "cozywhite",
    skinColor: "#ffe0c8",
    yaw: 1.25,
  }),
  bowskirt: girl({
    hair: "clipbows",
    face: "glam",
    hairColor: "#3a2a28",
    outfit: "pinkskirt",
    skinColor: "#eab892",
    yaw: 0,
  }),
};

/** Coin prices, in the same 4–6 range as the other full avatar looks. */
export const READY_PRICES = {
  sagey2k: 0,
  pinkcoquette: 0,
  berrybraids: 0,
  butterfly: 5,
  track: 5,
  frill: 6,
  angel: 75,
  pleats: 4,
  stripe: 4,
  cloud: 5,
  crown: 6,
  bangs: 4,
  cargo: 5,
  bun: 4,
  tee: 4,
  heart: 5,
  camo: 4,
  capcargo: 5,
  headskirt: 4,
  beret: 5,
  cozy: 5,
  bowskirt: 4,
};

export const READY_SWATCHES = {
  sagey2k: ["#a4ab9b", "#5c4438", "#d2d4cc"],
  pinkcoquette: ["#f3ced9", "#e6cfa8", "#6f89aa"],
  berrybraids: ["#6e1b26", "#33221c", "#4a6fa5"],
  butterfly: ["#ffb3d1", "#bdb39a", "#f4e2b8"],
  track: ["#d3132a", "#f7f4ef", "#4a3028"],
  frill: ["#ffd0e6", "#fff6f8", "#f4e2b8"],
  angel: ["#e7d3b4", "#f6f1e8", "#f4e2b8"],
  pleats: ["#b7bcc6", "#f7f4ef", "#e8c9a0"],
  stripe: ["#fff8f6", "#ffd0e4", "#6a4330"],
  cloud: ["#fff8f6", "#f7b6cb", "#1a1218"],
  crown: ["#f3b7c9", "#fff6f2", "#e8c9a0"],
  bangs: ["#ffffff", "#c4a574", "#8a5a3b"],
  cargo: ["#ffffff", "#3e628c", "#1a1218"],
  bun: ["#c9cdd4", "#6f89aa", "#e8c9a0"],
  tee: ["#6e3832", "#f3c6d4", "#e8c9a0"],
  heart: ["#f4c3d2", "#c4a574", "#6a4330"],
  camo: ["#ffffff", "#6d7a4e", "#f0d7b0"],
  capcargo: ["#7a4e32", "#9aa38f", "#6a4330"],
  headskirt: ["#f7c3d4", "#a67c52", "#f4e2b8"],
  beret: ["#6b422c", "#8d6244", "#6a4330"],
  cozy: ["#f7f4ef", "#f7f1e4", "#ffe0c8"],
  bowskirt: ["#f7c3d4", "#a67c52", "#3a2a28"],
};

/** The name shown only in the button's aria-label and title. */
export function avatarLabel(id) {
  if (id === "sagey2k") return t("avatar.sagey2k");
  if (id === "pinkcoquette") return t("avatar.pinkcoquette");
  if (id === "berrybraids") return t("avatar.berrybraids");
  if (id === "buns") return t("avatar.buns");
  if (id === "preppy") return t("avatar.preppy");
  if (id === "pretty") return t("avatar.pretty");
  if (id === "butterfly") return t("avatar.butterfly");
  if (id === "track") return t("avatar.track");
  if (id === "frill") return t("avatar.frill");
  if (id === "angel") return t("avatar.angel");
  if (id === "pleats") return t("avatar.pleats");
  if (id === "stripe") return t("avatar.stripe");
  if (id === "cloud") return t("avatar.cloud");
  if (id === "crown") return t("avatar.crown");
  if (id === "bangs") return t("avatar.bangs");
  if (id === "cargo") return t("avatar.cargo");
  if (id === "bun") return t("avatar.bun");
  if (id === "tee") return t("avatar.tee");
  if (id === "heart") return t("avatar.heart");
  if (id === "camo") return t("avatar.camo");
  if (id === "capcargo") return t("avatar.capcargo");
  if (id === "headskirt") return t("avatar.headskirt");
  if (id === "beret") return t("avatar.beret");
  if (id === "cozy") return t("avatar.cozy");
  if (id === "bowskirt") return t("avatar.bowskirt");
  return id;
}
