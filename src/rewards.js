import { clothesById, CLOTHES } from "./clothes.js";
import { refundCoins, spendCoins, topUpCoins } from "./coins.js";
import { costumeById } from "./costumes.js";
import { DANCES } from "./dances.js";
import { FACES } from "./faces.js";
import { t } from "./i18n.js";
import { HAIR_STYLES } from "./look.js";
import { CUSTOM_OUTFIT, OUTFITS } from "./outfits.js";
import { avatarLabel, READY_AVATARS, READY_PRICES, READY_SWATCHES } from "./readyAvatars.js";
import { SONGS } from "./songs.js";

const WALLET_KEY = "asmr-squishy-obby:wallet";

/** Looks every player starts with. Everything else is bought in the rewards shop. */
const FREE_IDS = new Set([
  "avatar:sagey2k",
  "avatar:pinkcoquette",
  "avatar:berrybraids",
  "outfit:y2k",
  "face:glam",
  "dance:cheer",
  "dance:none",
  "hair:bubblebraids",
  "hair:coquettecurls",
  "hair:chunkybraids",
  "hair:softwaves",
  "hair:straight",
  "hair:wolfcut",
  "song:jazz",
  "costume:none",
  "costume:elf",
  "costume:leaves",
  "clothes:classicjeanshorts",
]);

/**
 * Things the shop used to sell: Halloween costumes, the holiday themes, which now come free
 * in their own month only, the first faces and outfits, and the face maker. Anyone who bought
 * one gets the coins back.
 */
const RETIRED = {
  "outfit:overalls": 2,
  "outfit:hoodie": 2,
  "outfit:sporty": 3,
  "outfit:starry": 4,
  "outfit:inkprint": 5,
  "face:smile": 1,
  "face:dumpling": 2,
  "face:wink": 2,
  "face:surprised": 2,
  "face:sleepy": 2,
  "face:quiet": 3,
  "face:heartwink": 1,
  "face:winkooh": 2,
  "face:shysparkle": 2,
  "face:dreamy": 2,
  "face:softblush": 3,
  "face:puppy": 3,
  "face:lashy": 3,
  "face:honey": 3,
  "costume:witch": 3,
  "costume:pumpkin": 3,
  "costume:vampire": 4,
  "costume:zombie": 4,
  "theme:halloween": 6,
  "theme:thanksgiving": 5,
  "theme:christmas": 6,
  "hair:shaggy": 2,
  "hair:buns": 2,
  "hair:waves": 3,
  "hair:headphones": 3,
  "extra:facemaker": 4,
};

/** Full looks from the reference avatars. Buying one also unlocks its outfit and hair. */
const AVATAR_LOOKS = {
  buns: {
    body: "girl",
    hair: "curlybuns",
    face: "glam",
    hairColor: "#f2d7a4",
    outfit: "skater",
    skinColor: "#eab892",
    bow: false,
  },
  preppy: {
    body: "girl",
    hair: "braidwaves",
    face: "glam",
    hairColor: "#6a4330",
    outfit: "preppy",
    skinColor: "#eab892",
    bow: false,
  },
  pretty: {
    body: "girl",
    hair: "bowwaves",
    face: "glam",
    hairColor: "#f6e4c0",
    outfit: "varsity",
    skinColor: "#ffe0c8",
    bow: false,
  },
  ...Object.fromEntries(
    Object.entries(READY_AVATARS).map(([id, look]) => {
      const { yaw, ...worn } = look;
      return [id, worn];
    }),
  ),
};

const AVATAR_SWATCHES = {
  buns: ["#ffa8cc", "#4a6fa5", "#f2d7a4"],
  preppy: ["#2f3f6b", "#294a3d", "#6a4330"],
  pretty: ["#c8323c", "#f4efe4", "#f6e4c0"],
  ...READY_SWATCHES,
};

const MAKER_SWATCH = ["#ffb3d1", "#6fb8ff", "#ffe066"];

/** Hair colors sold one by one. `custom` is the color picker, which paints any color. */
const HAIR_COLORS = {
  pink: { label: t("hairColor.pink"), color: "#ff9ec7" },
  blue: { label: t("hairColor.blue"), color: "#9fc8ff" },
  purple: { label: t("hairColor.purple"), color: "#c7a8ff" },
  mint: { label: t("hairColor.mint"), color: "#a8e6cf" },
  silver: { label: t("hairColor.silver"), color: "#dfe2ea" },
  custom: { label: t("hairColor.custom"), icon: "🎨" },
};

/** Coin costs of the mix-and-match clothes, sold one piece at a time. */
const CLOTHES_PRICES = {
  sagecap: 2,
  bowband: 1,
  berryband: 1,
  ribbon: 2,
  maidband: 2,
  sagetank: 2,
  pinkcami: 2,
  berrycrop: 2,
  ruffletop: 3,
  comfysweater: 2,
  classicjeanshorts: 0,
  sagecargo: 2,
  lacepants: 2,
  jeanshorts: 2,
  ruffleskirt: 2,
  brownshorts: 1,
  pinksocks: 1,
  brownsocks: 1,
  stripesocks: 1,
  stockings: 1,
  legwarmers: 1,
  locket: 1,
  goldpendant: 1,
  pearls: 1,
};

/** [item key, coin cost, shop group]. Rainbow sits with hair colors; the bow is an extra. */
const FEATURED_AVATARS = new Set(["sagey2k", "pinkcoquette", "berrybraids"]);
const CATALOG = [
  ...Object.entries(READY_PRICES)
    .filter(([id]) => FEATURED_AVATARS.has(id))
    .map(([id, cost]) => [`avatar:${id}`, cost, "avatar"]),
  ["avatar:buns", 4, "avatar"],
  ["avatar:preppy", 5, "avatar"],
  ["avatar:pretty", 6, "avatar"],
  ...Object.entries(READY_PRICES)
    .filter(([id]) => !FEATURED_AVATARS.has(id))
    .map(([id, cost]) => [`avatar:${id}`, cost, "avatar"]),
  ["extra:outfitmaker", 5, "maker"],
  ["outfit:street", 2, "outfit"],
  ["outfit:tennis", 2, "outfit"],
  ["outfit:skater", 3, "outfit"],
  ["outfit:preppy", 3, "outfit"],
  ["outfit:varsity", 4, "outfit"],
  ["outfit:grunge", 4, "outfit"],
  ["outfit:butterfly", 5, "outfit"],
  ...CLOTHES.map((item) => [`clothes:${item.id}`, CLOTHES_PRICES[item.id], "clothes"]),
  ["face:glam", 3, "face"],
  ["face:starry", 3, "face"],
  ["face:winkblush", 2, "face"],
  ["face:cocoa", 3, "face"],
  ["hair:layers", 2, "hair"],
  ["hair:curtain", 2, "hair"],
  ["hair:moneypiece", 2, "hair"],
  ["hair:pigtails", 2, "hair"],
  ["hair:lowbun", 2, "hair"],
  ["hair:ponywaves", 3, "hair"],
  ["hair:ombrepony", 3, "hair"],
  ["hair:scrunchie", 3, "hair"],
  ["hair:messybun", 3, "hair"],
  ["hair:braidwaves", 3, "hair"],
  ["hair:pinkflower", 3, "hair"],
  ["hair:orangeflower", 3, "hair"],
  ["hair:curlybuns", 4, "hair"],
  ["hair:braidbuns", 4, "hair"],
  ["hair:bowpigtails", 4, "hair"],
  ["hair:bowwaves", 4, "hair"],
  ["hair:beanie", 4, "hair"],
  ["hair:capcurls", 4, "hair"],
  ["hair:beretbraid", 4, "hair"],
  ["haircolor:pink", 2, "haircolor"],
  ["haircolor:blue", 2, "haircolor"],
  ["haircolor:purple", 2, "haircolor"],
  ["haircolor:mint", 2, "haircolor"],
  ["haircolor:silver", 3, "haircolor"],
  ["extra:rainbow", 4, "haircolor"],
  ["haircolor:custom", 5, "haircolor"],
  ["extra:bow", 1, "extra"],
  ["costume:turkey", 4, "costume"],
  ["costume:pilgrim", 3, "costume"],
  ["costume:scarecrow", 3, "costume"],
  ["costume:pie", 4, "costume"],
  ["costume:santa", 3, "costume"],
  ["costume:reindeer", 3, "costume"],
  ["costume:snowman", 4, "costume"],
  ["costume:gingerbread", 4, "costume"],
  ["costume:angel", 75, "costume"],
  ["costume:bat", 75, "costume"],
  ["costume:carpet", 300, "costume"],
  ["dance:wave", 1, "dance"],
  ["dance:jelly", 2, "dance"],
  ["dance:floss", 2, "dance"],
  ["dance:twirl", 2, "dance"],
  ["dance:dab", 2, "dance"],
  ["dance:disco", 3, "dance"],
  ["dance:robot", 3, "dance"],
  ["dance:chicken", 3, "dance"],
  ["dance:bunny", 3, "dance"],
  ["dance:starjump", 3, "dance"],
  ["dance:sprinkler", 4, "dance"],
  ["dance:griddy", 3, "dance"],
  ["dance:slickback", 4, "dance"],
  ["dance:sturdy", 3, "dance"],
  ["dance:apple", 3, "dance"],
  ["dance:apt", 3, "dance"],
  ["dance:wednesday", 4, "dance"],
  ["dance:hype", 3, "dance"],
  ["dance:orangejustice", 4, "dance"],
  ["dance:woah", 3, "dance"],
  ["dance:afrobeats", 3, "dance"],
  ["dance:bachata", 3, "dance"],
  ["dance:practice", 3, "dance"],
  ["dance:ballroom", 4, "dance"],
  ["dance:nostalgic", 3, "dance"],
  ["dance:wellness", 3, "dance"],
  ["song:lounge", 2, "song"],
  ["song:game", 3, "song"],
  ["song:dj", 4, "song"],
  ["song:party", 4, "song"],
];

const GROUP_DEFS = [
  ["avatar", "shop.avatars"],
  ["maker", "shop.makers", "shop.makersNote"],
  ["outfit", "shop.outfits"],
  ["clothes", "shop.clothes", "shop.clothesNote"],
  ["face", "shop.faces"],
  ["hair", "shop.hair"],
  ["haircolor", "shop.hairColors"],
  ["extra", "shop.extras"],
  ["costume", "shop.costumes"],
  ["dance", "shop.dances"],
  ["song", "shop.songs"],
];

function labelFor(kind, id) {
  if (kind === "outfit") return OUTFITS.find((outfit) => outfit.id === id)?.label ?? id;
  if (kind === "clothes") return clothesById(id)?.label ?? id;
  if (kind === "face") return FACES.find((face) => face.id === id)?.label ?? id;
  if (kind === "dance") return DANCES.find((dance) => dance.id === id)?.label ?? id;
  if (kind === "hair") return HAIR_STYLES.find((style) => style.id === id)?.label ?? id;
  if (kind === "song") return SONGS.find((song) => song.id === id)?.label ?? id;
  if (kind === "costume") return costumeById(id).label;
  if (kind === "haircolor") return HAIR_COLORS[id]?.label ?? id;
  if (kind === "avatar") return avatarLabel(id);
  if (id === "outfitmaker") return t("shop.outfitMaker");
  if (id === "bow") return t("shop.bow");
  if (id === "rainbow") return t("shop.rainbow");
  return id;
}

export const SHOP_ITEMS = CATALOG.map(([key, cost, group]) => {
  const [kind, id] = key.split(":");
  const outfit = kind === "outfit" ? OUTFITS.find((entry) => entry.id === id) : null;
  const avatar = kind === "avatar" ? AVATAR_LOOKS[id] : null;
  return {
    key,
    kind,
    id,
    cost,
    group,
    label: labelFor(kind, id),
    swatch: avatar ? AVATAR_SWATCHES[id] : key === "extra:outfitmaker" ? MAKER_SWATCH : (outfit?.swatch ?? null),
    icon: kind === "haircolor" ? (HAIR_COLORS[id]?.icon ?? null) : null,
    color: kind === "haircolor" ? (HAIR_COLORS[id]?.color ?? null) : null,
    look: avatar,
  };
});

/** The shop key that unlocks a hair color, or null when the color is free. */
export function hairColorKey(color) {
  if (color === "rainbow") return "extra:rainbow";
  const id = Object.keys(HAIR_COLORS).find((name) => HAIR_COLORS[name].color === color);
  return id ? `haircolor:${id}` : null;
}

export const SHOP_GROUPS = GROUP_DEFS.map(([id, titleKey, noteKey]) => ({
  id,
  titleKey,
  noteKey,
  items: SHOP_ITEMS.filter((item) => item.group === id),
}));

export function itemKey(kind, id) {
  return `${kind}:${id}`;
}

export function priceOf(key) {
  const listed = SHOP_ITEMS.find((item) => item.key === key);
  if (listed) return listed.cost;
  const [kind, id] = key.split(":");
  const avatarId = Object.entries(AVATAR_LOOKS).find(
    ([, look]) => (kind === "hair" && look.hair === id) || (kind === "outfit" && look.outfit === id),
  )?.[0];
  return avatarId ? (SHOP_ITEMS.find((item) => item.key === `avatar:${avatarId}`)?.cost ?? 0) : 0;
}

export function isOwned(wallet, key) {
  if (FREE_IDS.has(key) || wallet.owned.includes(key)) return true;
  return Object.entries(AVATAR_LOOKS).some(([id, look]) => {
    const avatarKey = `avatar:${id}`;
    if (!FREE_IDS.has(avatarKey) && !wallet.owned.includes(avatarKey)) return false;
    return (
      key === `outfit:${look.outfit}` ||
      key === `hair:${look.hair}` ||
      Object.values(look.clothes ?? {}).some((piece) => piece !== "none" && key === `clothes:${piece}`) ||
      (look.costume && look.costume !== "none" && key === `costume:${look.costume}`)
    );
  });
}

export function loadWallet(look, coins, best) {
  const wallet = { owned: [] };
  let starsSpent = 0;
  let paysInCoins = false;
  let retired = false;
  try {
    const data = JSON.parse(localStorage.getItem(WALLET_KEY) ?? "null");
    paysInCoins = data?.currency === "coins";
    if (Number.isFinite(data?.spent) && data.spent >= 0) starsSpent = Math.floor(data.spent);
    if (Array.isArray(data?.owned)) {
      wallet.owned = data.owned.filter((key) => SHOP_ITEMS.some((item) => item.key === key));
      const refund = data.owned.reduce((sum, key) => sum + (RETIRED[key] ?? 0), 0);
      if (refund > 0) {
        refundCoins(coins, refund);
        retired = true;
      }
    }
  } catch {
    // A broken save starts as an empty wallet.
  }

  let changed = !paysInCoins || retired;
  if (!paysInCoins) {
    // Older saves earned 3 stars per level past the first. Unspent stars become coins, 3 to 1,
    // but coins already earned on those same levels are not paid twice.
    const starsLeft = Math.max(0, (best - 1) * 3 - starsSpent);
    topUpCoins(coins, Math.floor(starsLeft / 3));
  }

  // Keep whatever this browser already had equipped, without charging for it.
  const equipped = [
    itemKey("outfit", look.outfit),
    itemKey("face", look.face),
    itemKey("dance", look.dance),
    itemKey("hair", look.hair),
    itemKey("song", look.song),
    itemKey("costume", look.costume),
  ];
  for (const id of Object.values(look.clothes ?? {})) equipped.push(itemKey("clothes", id));
  if (look.bow) equipped.push("extra:bow");
  if (look.outfit === CUSTOM_OUTFIT) equipped.push("extra:outfitmaker");
  const colorKey = hairColorKey(look.hairColor);
  if (colorKey) equipped.push(colorKey);
  for (const key of equipped) {
    if (SHOP_ITEMS.some((item) => item.key === key) && !wallet.owned.includes(key)) {
      wallet.owned.push(key);
      changed = true;
    }
  }
  if (changed) saveWallet(wallet);
  return wallet;
}

export function tryBuy(wallet, key, coins) {
  const item = SHOP_ITEMS.find((entry) => entry.key === key);
  if (!item || isOwned(wallet, key)) return { ok: false, reason: "owned" };
  if (!spendCoins(coins, item.cost)) return { ok: false, reason: "broke" };
  wallet.owned.push(key);
  saveWallet(wallet);
  return { ok: true, item };
}

function saveWallet(wallet) {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify({ currency: "coins", owned: wallet.owned }));
  } catch {
    // Private mode: the purchase lasts for this visit only.
  }
}
