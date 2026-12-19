import {
  Color3,
  Color4,
  DefaultRenderingPipeline,
  DirectionalLight,
  Engine,
  FreeCamera,
  HavokPlugin,
  HemisphericLight,
  ImageProcessingConfiguration,
  Scene,
  ShadowGenerator,
  Vector3,
  WebGPUEngine,
} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import havokWasmUrl from "@babylonjs/havok/lib/esm/HavokPhysics.wasm?url";
import { createAudio } from "./audio.js";
import { createLavaPop } from "./boom.js";
import { createBots } from "./bot.js";
import { bindTrolls } from "./botTroll.js";
import { awardLevelCoin, createCoinPop, earnCoins, grantCoasterPurse, LEVEL_COINS, loadCoins, spendCoins } from "./coins.js";
import { bindCoasterShop, COASTER_LEVEL, createCoaster, RIDE_PAY } from "./coaster.js";
import { bindTowerPlaces, bindTowerShop, createTower, PLACES } from "./tower.js";
import { bindCity, createCity } from "./city.js";
import { createCityMap } from "./cityMap.js";
import { bindCityTeleport } from "./cityTeleport.js";
import { bindCityV2, cityActionText } from "./cityV2.js";
import { bindCityTime } from "./cityTime.js";
import { waterAt } from "./cityWater.js";
import { createSwimFx } from "./swimFx.js";
import { bindBotCoasters } from "./coasterBots.js";
import { createCoasterRiders } from "./coasterRiders.js";
import { bindCoasterUpgrades } from "./coasterUpgrades.js";
import { bindCoasterSky } from "./coasterSky.js";
import { buildAvatar, createPreview } from "./avatar.js";
import { CLOTHES, clothesById, CLOTHES_SLOTS, defaultClothes, drawClothesPicture } from "./clothes.js";
import { COSTUMES, costumeById, flightFor } from "./costumes.js";
import { createCourse, LAVA_Y, PADS_PER_LEVEL } from "./course.js";
import { BOSS_LEVEL, createEscape, KILLER_LEVEL, LAVA_LEVEL, SODA_PRICE, SODA_SPEED, VENDING_LEVEL } from "./escape.js";
import { CUSTOM_FACE, drawFace, EYE_COLORS, FACE_PARTS, faceImageReady, FACES, onFaceImageLoad } from "./faces.js";
import { BUBBLE_LIFT, createBubble } from "./figure.js";
import { DANCES } from "./dances.js";
import { createGuideArrow } from "./guide.js";
import { createAvatarPictures } from "./avatarPictures.js";
import { createHairPictures } from "./hairPictures.js";
import { createHalloween } from "./halloween.js";
import { createThanksgiving } from "./thanksgiving.js";
import { createChristmas } from "./christmas.js";
import { createValentines } from "./valentines.js";
import { applyTranslations, t } from "./i18n.js";
import { createTutorial } from "./tutorial.js";
import { handPicture } from "./handPictures.js";
import { necklacePicture } from "./necklacePictures.js";
import { shapePicture } from "./shapePictures.js";
import {
  AGES,
  BODIES,
  defaultHair,
  HAIR_STYLES,
  HAIR_SWATCHES,
  HANDS,
  HELD_FOODS,
  loadLook,
  NECKLACES,
  necklaceStyle,
  PRESETS,
  saveLook,
  SHAPES,
  SKIN_SWATCHES,
} from "./look.js";
import { courseClock, courseDay, courseSeed, createOnline } from "./online.js";
import { drawShoePicture, shoeFor } from "./shoes.js";
import {
  cleanOutfitParts,
  CUSTOM_OUTFIT,
  drawOutfitPicture,
  FABRIC_COLORS,
  FABRIC_PATTERNS,
  fabricPattern,
  OUTFIT_PARTS,
  outfitFor,
  OUTFITS,
  paintOverlay,
  paintPattern,
  pictureFill,
  PRISONER_OUTFIT,
} from "./outfits.js";
import { SONGS } from "./songs.js";
import { smoothstep } from "./geometry.js";
import { createPlayer, FOOT_OFFSET, STAIR_RUN } from "./player.js";
import { createPrison, FREEDOM_LEVEL, isPrisonLevel, PRISON_LEVEL } from "./prison.js";
import { hairColorKey, isOwned, itemKey, loadWallet, priceOf, SHOP_GROUPS, SHOP_ITEMS, tryBuy } from "./rewards.js";
import { createShopkeepers } from "./shopkeepers.js";
import { bindSocial } from "./social.js";
import { createWorld } from "./world.js";
import "@fontsource/dancing-script/600.css";
import "@fontsource/dancing-script/700.css";
import "./style.css";

const canvas = document.querySelector("#view");
const boot = document.querySelector("#boot");
const bootStatus = document.querySelector("#boot-status");
const bootBar = document.querySelector("#boot-bar");
const bootFill = document.querySelector("#boot-fill");
const levelEl = document.querySelector("#level");
const escapeStat = document.querySelector("#escape-stat");
const escapeCount = document.querySelector("#escape-count");
const sodaStat = document.querySelector("#soda-stat");
const keyStat = document.querySelector("#key-stat");
const nabStat = document.querySelector("#nab-stat");
const nabCountEl = document.querySelector("#nab-count");
const actionPrompt = document.querySelector("#action-prompt");
const actionButton = document.querySelector("#action-button");
const coinsEl = document.querySelector("#coins");
const menuCoinsEl = document.querySelector("#menu-coins");
const shopCoinsEl = document.querySelector("#shop-coins");
const coasterCoinsEl = document.querySelector("#coaster-coins");
const towerPayEl = document.querySelector("#tower-pay");
const towerPurseEl = document.querySelector("#tower-purse");
const towerPayAmount = document.querySelector("#tower-pay-amount");
const towerPayNote = document.querySelector("#tower-jump-note");
const towerWinsEl = document.querySelector("#tower-wins");
const towerMapEl = document.querySelector("#tower-map");
const towerMapYou = document.querySelector("#tower-map-you");
const towerMapHeight = document.querySelector("#tower-map-height");
const towerMapPlace = document.querySelector("#tower-map-place");
const towerHudEl = document.querySelector("#tower-hud");
const coins = loadCoins();
const hintEl = document.querySelector("#hint");
const toastEl = document.querySelector("#toast");
const fadeEl = document.querySelector("#fade");
const bossHud = document.querySelector("#boss-hud");
const livesEl = document.querySelector("#lives");
const bossFill = document.querySelector("#boss-fill");
const debugEl = document.querySelector("#debug");
const settingsEl = document.querySelector("#settings");
const shopEl = document.querySelector("#shop");
const qualityNote = document.querySelector("#quality-note");
const showDebug = new URLSearchParams(location.search).has("debug");
const BEST_KEY = "asmr-squishy-obby:best";
const PLAYER_KEY = "asmr-squishy-obby:player";
const NY_AIM_RAISE = 0.5;
/** How long a fall off the course lasts, from leaving the ground, before you are put back on your last safe pad. */
const FALL_SECONDS = 2.5;
const MIN_PLUNGE_SECONDS = 0.5;
/** Paid once, the first time you break out of Capybara Prison. */
const ESCAPE_COINS = 25;
/** How long the screen goes dark between touching the level-50 checkpoint and waking up in the cell. */
const LOCK_SECONDS = 0.55;
/** The pad index sent to other players while you're in the prison, which isn't on the course. */
const PRISON_INDEX = -1;
/** Playing as police: coins for each prisoner you catch, and how close you have to get to a player or bot. */
const NAB_COINS = 10;
const NAB_REACH = 1.1;
/**
 * A police player's catch only counts from about this close, and only once in this many seconds,
 * longer than their own wait so standing on your checkpoint can't catch you over and over.
 */
const NABBED_REACH = 3;
const NABBED_COOLDOWN = 10;
/**
 * Each holiday game style shows only in its own month, by the player's own clock: Valentine's Day
 * in February, Halloween in October, Thanksgiving in November, Christmas in December.
 * `?debug&month=2` previews another month.
 */
const DEBUG_MONTH = showDebug ? Number.parseInt(new URLSearchParams(location.search).get("month"), 10) : NaN;
const MONTH = DEBUG_MONTH >= 1 && DEBUG_MONTH <= 12 ? DEBUG_MONTH - 1 : new Date().getMonth();
const SEASONAL_THEMES = { valentines: MONTH === 1, halloween: MONTH === 9, thanksgiving: MONTH === 10, christmas: MONTH === 11 };

const look = loadLook();
const wallet = loadWallet(look, coins, loadBest());
const hairPictures = createHairPictures();
const avatarPictures = createAvatarPictures();
showCoins();
let publishLook = () => {};
const ui = {
  settingsOpen: false,
  startOpen: true,
};

applyTranslations();
const tutorial = createTutorial();
document.body.classList.add("start-open");
// Before boot, so the title screen already wears the saved game style.
wearTheme(loadPlayerPreferences().theme);
const bootProgress = createBootProgress();
bootGame().catch((error) => {
  console.error(error);
  bootProgress.fail();
  bootStatus.textContent = t("boot.error");
  boot.hidden = false;
  boot.classList.remove("is-done");
});

/**
 * Drives the loading bar. The shown value only ever grows: each stage sets a
 * target and the bar creeps toward (but never past) it so long awaits do not
 * look frozen. Resolves `finish()` once the bar has visibly reached 100%.
 */
function createBootProgress() {
  const CREEP_RATE = 0.4;
  const CREEP_HEADROOM = 0.14;
  let target = 0;
  let shown = 0;
  let last = performance.now();
  let frame = 0;
  bootBar.setAttribute("aria-label", t("boot.title"));

  const paint = () => {
    bootFill.style.width = `${(shown * 100).toFixed(2)}%`;
    bootBar.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
  };

  // While waiting on a stage, ease a little past it (never near 100%) so the bar is never frozen.
  const ceiling = () => (target >= 1 ? 1 : Math.min(0.99, target + CREEP_HEADROOM));

  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const room = ceiling() - shown;
    shown = Math.max(shown, shown + room * Math.min(1, CREEP_RATE * dt));
    paint();
    frame = room > 0.001 ? requestAnimationFrame(tick) : 0;
  };

  const set = (fraction) => {
    target = Math.max(target, Math.min(1, fraction));
    shown = Math.max(shown, target);
    paint();
    last = performance.now();
    if (!frame && shown < ceiling()) frame = requestAnimationFrame(tick);
  };

  return {
    set,
    finish() {
      set(1);
      return new Promise((resolve) => {
        const done = () => {
          bootFill.removeEventListener("transitionend", done);
          resolve();
        };
        bootFill.addEventListener("transitionend", done);
        setTimeout(done, 450);
      });
    },
    fail() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}

async function hideBoot() {
  await bootProgress.finish();
  boot.classList.add("is-done");
  // The loading screen is fading. This is the first moment the title is visible.
  tutorial.offer();
  await new Promise((resolve) => setTimeout(resolve, 400));
  boot.hidden = true;
}

async function bootGame() {
  bootProgress.set(0.04);
  const engine = await createEngine(canvas);
  fit(engine);
  const scene = new Scene(engine);
  scene.skipPointerMovePicking = true;
  scene.skipPointerDownPicking = true;
  scene.skipPointerUpPicking = true;
  scene.collisionsEnabled = false;
  // Babylon still walks children of a hidden parent every frame. Skip those so the city,
  // tower, and coaster yard do not tax the climb while they are switched off.
  const meshCandidates = { data: [], length: 0 };
  scene.getActiveMeshCandidates = () => {
    const data = meshCandidates.data;
    let count = 0;
    for (const mesh of scene.meshes) {
      if (mesh.isEnabled(true)) data[count++] = mesh;
    }
    meshCandidates.length = count;
    return meshCandidates;
  };
  bootProgress.set(0.1);
  scene.clearColor = new Color4(0.35, 0.12, 0.14, 1);
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 40;
  scene.fogEnd = 120;
  scene.fogColor = new Color3(0.92, 0.52, 0.46);
  scene.ambientColor = new Color3(0.24, 0.16, 0.2);

  const havok = await HavokPhysics({
    locateFile: (file) => (file.endsWith(".wasm") ? havokWasmUrl : file),
  });
  const plugin = new HavokPlugin(true, havok);
  scene.enablePhysics(new Vector3(0, -24, 0), plugin);
  bootProgress.set(0.3);

  const world = createWorld(scene, LAVA_Y);
  bootProgress.set(0.5);
  const audio = await createAudio();
  bootProgress.set(0.7);
  let graphics = null;
  // The holiday game styles by theme name, filled in once graphics exist.
  const seasons = {};
  let prison = null;
  let best = loadBest();
  if (best >= COASTER_LEVEL && grantCoasterPurse(coins)) showCoins();
  const day = courseDay();
  let coaster = null;
  const course = createCourse(scene, {
    onAdd(pad) {
      audio.attachPad(pad).catch((error) => console.warn("Pad sound failed", error));
      graphics?.addPad(pad);
      for (const season of Object.values(seasons)) season.addPad(pad);
      prison?.addPad(pad);
      coaster?.mark(pad);
    },
    onRemove(pad) {
      audio.detachPad(pad);
      graphics?.removePad(pad);
      for (const season of Object.values(seasons)) season.removePad(pad);
      prison?.removePad(pad);
      coaster?.unmark(pad);
      if (pad.flight) graphics?.removeStair(pad.flight);
    },
    onStair(flight) {
      graphics?.addStair(flight);
    },
    onHazards(pad) {
      graphics?.addHazards(pad);
    },
  }, isPrisonLevel(best) ? PRISON_LEVEL : best, courseSeed(day));

  const avatar = buildAvatar(scene);
  avatar.apply(look);
  bootProgress.set(0.85);

  const spawn = course.standOn(course.start, FOOT_OFFSET);
  let checkpointPad = course.start;
  let escape = null;
  // Shown after a capybara's catch close-up, until a fresh click, tap, Enter, or Space.
  const gameOverEl = document.querySelector("#game-over");
  const gameOverContinue = document.querySelector("#game-over-continue");
  let gameOver = false;
  let armGameOver = false;
  function setGameOverInert(on) {
    for (const child of document.body.children) {
      if (child !== gameOverEl) child.inert = on;
    }
  }
  function showGameOver() {
    if (gameOver) return;
    gameOver = true;
    gameOverEl.hidden = false;
    setGameOverInert(true);
    gameOverContinue.focus({ preventScroll: true });
  }
  function hideGameOver() {
    if (!gameOver) return;
    gameOver = false;
    gameOverEl.hidden = true;
    setGameOverInert(false);
    canvas.focus({ preventScroll: true });
  }
  gameOverContinue.addEventListener("click", () => hideGameOver());
  // Registered before the player, so Space continues without also queueing a jump.
  window.addEventListener(
    "keydown",
    (event) => {
      if (!gameOver || event.repeat) return;
      if (event.code !== "Enter" && event.code !== "NumpadEnter" && event.code !== "Space") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      hideGameOver();
    },
    true,
  );
  let swimToastAt = -Infinity;
  const player = createPlayer(scene, spawn, {
    findPad: (foot) => course.findPad(foot) ?? escape?.findPad(foot) ?? null,
    onLand: (pad, impact) => {
      const amount = pad.kind === "spring" ? 0.95 : Math.min(0.9, 0.4 + impact / 14);
      pad.kick(amount);
      audio.crunch(pad, impact);
      avatar.nudge(impact);
    },
    onJump: (pad) => {
      pad.kick(pad.kind === "spring" ? 0.38 : 0.22);
    },
    onFly: (on) => {
      if (!on) return;
      const key =
        look.costume === "carpet"
          ? "toast.carpetFlight"
          : look.costume === "bat"
            ? "toast.batFlight"
            : "toast.angelFlight";
      showToast(t(key));
      toastTimer = 1.6;
      nextToast = null;
    },
    beltStep: (foot, wish, dt) => coaster?.beltStep(foot, wish, dt) ?? null,
    waterAt: (point) => (city?.active ? waterAt(point) : null),
    onSwim: (on) => {
      if (!on || clock - swimToastAt < 30) return;
      swimToastAt = clock;
      showToast(t("toast.citySwim"));
      toastTimer = 1.6;
      nextToast = t("toast.citySwimKeys");
    },
  }, course.start.heading ?? 0);
  player.setFlight(flightFor(look.costume));
  audio.attachListener(player.camera);
  graphics = createGraphics(scene, player.camera, world);
  for (const mesh of avatar.parts) graphics.shadow.addShadowCaster(mesh, true);
  for (const pad of course.pads) graphics.addPad(pad);
  for (const flight of course.flights) graphics.addStair(flight);
  graphics.apply(look.quality);
  const seasonContext = { world, graphics, pads: () => course.pads };
  seasons.halloween = createHalloween(scene, seasonContext);
  seasons.thanksgiving = createThanksgiving(scene, seasonContext);
  seasons.christmas = createChristmas(scene, seasonContext);
  seasons.valentines = createValentines(scene, seasonContext);
  prison = createPrison(scene);
  for (const pad of course.pads) prison.addPad(pad);
  escape = createEscape(scene, { graphics, audio, avatar });
  escape.setPolice(look.police);
  coaster = createCoaster(scene);
  for (const pad of course.pads) coaster.mark(pad);
  const shopkeepers = createShopkeepers(scene, graphics, coaster);
  const riders = createCoasterRiders(scene, graphics, coaster);
  coaster.syncYard();
  const yardShop = bindCoasterShop(coaster, {
    coins,
    blip: (kind) => audio.blip(kind),
    onCoins: () => {
      showCoins();
      shopkeepers.thanks("shop");
    },
    onDone: (text, next) => {
      showToast(text);
      toastTimer = 1.6;
      nextToast = next;
    },
  });
  const yardUpgrades = bindCoasterUpgrades(scene, coaster, {
    coins,
    blip: (kind) => audio.blip(kind),
    onCoins: () => {
      showCoins();
      shopkeepers.thanks("decor");
    },
  });
  const tower = createTower(scene, graphics);
  const yardSky = bindCoasterSky(scene, coaster, world, graphics, tower);
  const yardBots = bindBotCoasters(scene, coaster, {
    coins,
    blip: (kind) => audio.blip(kind),
  });
  coaster.syncYard();
  const wingShop = bindTowerShop(tower, {
    blip: (kind) => audio.blip(kind),
    onDone: (text) => {
      showToast(text);
      toastTimer = 1.8;
      nextToast = null;
    },
  });
  const towerAutoEl = document.querySelector("#tower-auto");
  towerAutoEl?.addEventListener("click", () => {
    towerAutoEl.blur();
    tower.setAutoClimb(!tower.autoClimb);
    towerAutoEl.setAttribute("aria-pressed", String(tower.autoClimb));
  });
  const towerPlaces = bindTowerPlaces(tower, {
    onTravel: (spot) => {
      player.respawn(spot.position, spot.heading);
    },
    onToast: (text) => {
      showToast(text);
      toastTimer = 1.8;
      nextToast = null;
    },
  });
  const city = createCity(scene, { coins, graphics, quality: () => look.quality, avatar });
  const cityUi = bindCity(city, {
    coins,
    blip: (kind) => audio.blip(kind),
    onCoins: () => showCoins(),
    onToast: (text, next) => {
      showToast(text);
      toastTimer = 2.2;
      nextToast = next ?? null;
    },
    onSpot: (spot) => {
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
    },
  });
  const cityMap = createCityMap(city);
  const cityWarp = bindCityTeleport(city, cityMap, {
    blip: (kind) => audio.blip(kind),
    onSpot: (spot) => {
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
    },
    onToast: (text, next) => {
      showToast(text);
      toastTimer = 2.2;
      nextToast = next ?? null;
    },
  });
  const cityV2 = bindCityV2(city, cityUi, {
    blip: (kind) => audio.blip(kind),
    onCoins: () => showCoins(),
    onPaid: (position) => {
      showCoins();
      coinPop.burst(position);
      audio.blip("ding");
    },
    onToast: (text, next) => {
      showToast(text);
      toastTimer = 2.4;
      nextToast = next ?? null;
    },
    onSpot: (spot) => {
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
    },
    camera: () => player.camera,
    player: {
      tryFace(face) {
        avatar.apply({ ...look, face });
      },
      saveFace(face) {
        look.face = face;
        saveLook(look);
        avatar.apply(look);
      },
      clearFace() {
        avatar.apply(look);
      },
      setHeld(id) {
        look.held = id;
        saveLook(look);
        avatar.apply(look);
      },
    },
  });
  bindCityTime(city, graphics);
  const swimFx = createSwimFx(scene, { audio, quality: () => look.quality });
  const leaveCity = () => {
    cityUi.close();
    city.leave();
    swimFx.clear();
    audio.setEngine(0);
    audio.setDrip(0);
    nextToast = null;
  };
  // In the prison you wear stripes (or your police uniform, with "Play as police" on). Only the avatar
  // wears them: the saved look and the one other players see stay yours.
  let prisoner = false;
  const wearPrisoner = (on) => {
    prisoner = on;
    avatar.apply(on ? { ...look, outfit: PRISONER_OUTFIT.id, costume: "none" } : look);
  };

  // Filled in once the HUD is bound; the room only calls back after boot has finished.
  let social = null;
  let hereIndex = course.start.index;
  const notify = (text) => {
    showToast(text);
    toastTimer = 2.6;
    nextToast = null;
  };
  const bots = createBots(scene, {
    graphics,
    course,
    onChat: (line) => social?.addLine(line),
    onRoster: () => social?.refresh(),
  });
  bots.setPolice(look.police);
  const online = createOnline(scene, {
    day,
    graphics,
    // Players in the prison are all in the same place, so they see each other there and nowhere else.
    isNear: (index) => {
      if (coaster.active) return false;
      if (index === PRISON_INDEX || escape.active) return index === PRISON_INDEX && escape.active;
      const pads = course.pads;
      return pads.length > 0 && index >= pads[0].index - 2 && index <= pads[pads.length - 1].index + 2;
    },
    onCount: (count, connected) => {
      bots.setEnabled(connected);
      riders.setOnline(connected);
      showOnline(connected ? count + bots.count : count, connected);
      social?.refresh();
    },
    onRoster: () => social?.refresh(),
    onChat: (line) => social?.addLine(line),
    onFriended: (name) => notify(t("friends.addedYou").replace("{name}", name)),
    onNabbed: ({ name, police, index, x, y, z }) => {
      if (!police || index !== PRISON_INDEX || look.police || clock - nabbedAt < NABBED_COOLDOWN) return false;
      if (Math.hypot(x - selfFoot.x, z - selfFoot.z) > NABBED_REACH || Math.abs(y - selfFoot.y) > 2) return false;
      if (!escape.nabbed(t("toast.policeNabbed").replace("{name}", name), t("toast.keepGoing"))) return false;
      nabbedAt = clock;
      return true;
    },
    onCaught: (name) => {
      const at = { x: selfFoot.x, y: selfFoot.y + FOOT_OFFSET, z: selfFoot.z };
      if (escape.active && look.police) caughtOne(t("toast.nabbedName").replace("{name}", name), at);
    },
  });
  // Your own chat shows over your head; your own name doesn't.
  const selfBubble = createBubble(scene, graphics);

  const preview = createPreview(document.querySelector("#preview"));
  preview.avatar.apply(look);
  bootProgress.set(0.92);
  const syncMenuMusic = () =>
    audio.setMenuMusic(ui.startOpen || ui.settingsOpen || yardShop.open || yardUpgrades.open || yardBots.open);
  bindSettings(
    preview,
    graphics,
    avatar,
    syncMenuMusic,
    (song) => audio.setCourseSong(song),
    () => {
      online.setProfile(window.__obbyPreferences?.name ?? "", look);
      player.setFlight(flightFor(look.costume));
      escape.setPolice(look.police);
      bots.setPolice(look.police);
      if (prisoner) wearPrisoner(true);
    },
  );
  let aimRaise = 0;
  bindStartMenu(
    (difficulty) => {
      course.setDifficulty(difficulty);
      escape.setDifficulty(difficulty);
    },
    (background) => {
      world.setBackdrop(background);
      for (const season of Object.values(seasons)) season.setBackdrop(background);
      // The night skyline stands on the horizon, so tip the view up enough to see it.
      aimRaise = background === "newyork" ? NY_AIM_RAISE : 0;
    },
    syncMenuMusic,
    online,
    (theme, background) => {
      const wasSeasonal = Object.values(seasons).some((season) => season.enabled);
      // Off before on, so the next style starts from the game's own colors.
      for (const [name, season] of Object.entries(seasons)) if (name !== theme) season.setEnabled(false);
      // Puts back the backdrop's own sea and sky colors after a holiday tint.
      if (wasSeasonal) world.setBackdrop(background);
      seasons[theme]?.setEnabled(true);
    },
    (mode) => startGame(mode),
  );
  bindTitleScreen();
  syncMenuMusic();
  bindShop(() => publishLook());
  bindTouch(player);
  const shooting = bindShoot();
  social = bindSocial({ online, bots, ui, notify, onSay: (text) => selfBubble.say(text) });
  const trolls = bindTrolls(scene, {
    course,
    bots,
    online,
    social,
    coins,
    audio,
    onCoins: showCoins,
    notify,
    canTroll: () => !escape.active && !coaster.active && !tower.active && !city.active,
    menuOpen: () => ui.startOpen || ui.settingsOpen,
    // Trolls on you only land out on the obby, never in a menu, a fade, a fall, a close-up, or a checkpoint dance.
    self: {
      ready: () =>
        !ui.startOpen && !ui.settingsOpen && !escape.active && !coaster.active && !tower.active && !city.active &&
        !gameOver && !closeUp && !pop.active && !plunge && lockIn <= 0 && coasterLock <= 0 && !avatar.dancing,
      // Standing on an easy pad: nothing springy, moving, or spinning on it. Bots leave you alone anywhere else.
      steady: () => {
        if (airTime > 0) return false;
        const pad = course.findPad(selfFoot);
        return Boolean(pad && isSafe(pad) && !pad.motion);
      },
      checkpoint: () => checkpointPad.index,
      foot: () => selfFoot,
      knock: (x, y, z, seconds) => player.knock(x, y, z, seconds),
      avatar,
      // Back on your checkpoint once you've fallen to bits, the way a fall puts you back.
      respawn: () => {
        if (pop.active || plunge) return;
        lastSafePad = checkpointPad;
        sendHome(checkpointPad);
        showLevel(checkpointPad.level);
        fallLock = 0.6;
      },
    },
  });

  let fallLock = 0;
  let toastTimer = 0;
  let nextToast = null;
  let lastSafePad = course.start;
  // Set while a long fall off the course plays out: seconds left and the height it started from.
  let plunge = null;
  let airTime = 0;
  // Zoomed into your head: your own meshes leave the follow camera's layers (they still cast shadows).
  const eye = new Vector3();
  let selfHidden = false;
  const guide = createGuideArrow(scene);
  const pop = createLavaPop(scene, avatar);
  const coinPop = createCoinPop(scene, player.camera);
  let meltHome = null;
  // Where the lava room's lava puts you back once you've popped (position, heading).
  let meltPrison = null;
  const pointAhead = (from) => {
    const next = from.flight?.steps[0] ?? course.pads.find((pad) => pad.index > from.index);
    if (next) guide.show(from, next);
  };
  const sendHome = (home) => {
    course.restoreStairs();
    const spot = course.standOn(home, FOOT_OFFSET);
    avatar.stopDance();
    player.respawn(spot, home.heading ?? 0);
    pop.place({ x: spot.x, y: spot.y - FOOT_OFFSET, z: spot.z });
    pointAhead(home);
  };
  /** Counts down the dark screen before the cell, or before the coaster yard. */
  let lockIn = 0;
  let coasterLock = 0;
  let coasterLockMode = "enter";
  let coasterGate = false;
  const showLevel = (level) => {
    levelEl.textContent = String(level);
    showEscape(level);
  };
  /** Puts you in Capybara Prison at checkpoint `at` (50, 75, 80, or 90). `again` is a visit from the main menu that should not move the climb. */
  const enterEscape = (at, again = false) => {
    // A coaster fade or an active yard ride would put you back on the cart the same frame, so the
    // prison never stays on screen. Leave the yard first; the saved track and coins stay put.
    coasterLock = 0;
    if (coaster.active) coaster.leave();
    wingShop.close();
    if (tower.active) tower.leave();
    if (city.active) leaveCity();
    const spot = escape.enter(at, { again });
    nabCount = 0;
    nabCountEl.textContent = "0";
    bots.setPrison(escape.botPlan(), checkpointPad.index);
    guide.hide();
    avatar.stopDance();
    endCloseUp();
    plunge = null;
    meltHome = null;
    meltPrison = null;
    lastSafePad = checkpointPad;
    player.respawn(spot.position, spot.heading);
    showLevel(at);
  };
  /**
   * Out through the prison gate onto the level-100 checkpoint, which then lets you out as usual.
   * A main-menu visit goes back to your own checkpoint instead, so it never skips the climb.
   */
  const leaveEscape = () => {
    const again = escape.replay;
    leavePrisonQuiet();
    const exit = course.pads.find((pad) => pad.role === "checkpoint" && pad.level === FREEDOM_LEVEL);
    lastSafePad = checkpointPad;
    sendHome(again || checkpointPad.level >= FREEDOM_LEVEL || !exit ? checkpointPad : exit);
    showLevel(checkpointPad.level);
    if (again) {
      showToast(t("toast.escaped"));
      toastTimer = 2.4;
      nextToast = t("toast.backToObby");
    }
  };
  /** Steps out of the prison without moving you. The caller decides where you stand next. */
  function leavePrisonQuiet() {
    if (!escape.active) return;
    escape.leave();
    bots.setPrison(null, checkpointPad.index);
    armGameOver = false;
    hideGameOver();
    endCloseUp();
    player.setSpeedBoost(1);
    showLevel(checkpointPad.level);
  }
  // The caught close-up looks through its own camera for a second, so the follow camera can't move
  // it. You're hidden meanwhile (your name tag follows the avatar), so nothing of yours blocks the face.
  // The game over screen comes up as that close-up ends, and stays until you continue.
  const closeUpCamera = new FreeCamera("closeUpCamera", new Vector3(), scene);
  closeUpCamera.minZ = 0.05;
  closeUpCamera.fov = 0.7;
  let closeUp = false;
  function startCloseUp(eye, target) {
    closeUpCamera.position.copyFrom(eye);
    closeUpCamera.setTarget(target);
    scene.activeCamera = closeUpCamera;
    closeUp = true;
    avatar.root.setEnabled(false);
    selfBubble.setShown(false);
    audio.setWalking(false);
  }
  function endCloseUp() {
    if (!closeUp) return;
    closeUp = false;
    scene.activeCamera = player.camera;
    avatar.root.setEnabled(true);
    selfBubble.setShown(true);
  }
  /** Where a saved prison run should resume. A visit from the menu always starts in the cell. */
  function prisonMenuLevel() {
    if (best < PRISON_LEVEL || best >= FREEDOM_LEVEL) return PRISON_LEVEL;
    return [BOSS_LEVEL, VENDING_LEVEL, KILLER_LEVEL, LAVA_LEVEL].find((level) => best >= level) ?? PRISON_LEVEL;
  }
  /**
   * Main menu picks. Obby returns to the climb. Prison, the roller coaster, and the tower
   * are their own games: a visit does not skip the climb.
   */
  function startGame(mode) {
    if (mode === "city") {
      if (city.active && coasterLock <= 0 && lockIn <= 0) return;
      if (coasterLock > 0) {
        coasterLock = 0;
        fadeEl.classList.remove("is-on");
      }
      if (lockIn > 0) {
        lockIn = 0;
        fadeEl.classList.remove("is-on");
      }
      if (coaster.active) coaster.leave();
      if (escape.active) leavePrisonQuiet();
      wingShop.close();
      if (tower.active) tower.leave();
      const spot = city.enter();
      plunge = null;
      meltHome = null;
      meltPrison = null;
      guide.hide();
      avatar.stopDance();
      endCloseUp();
      player.respawn(spot.position, spot.heading);
      showToast(t("toast.cityWelcome"));
      toastTimer = 2.4;
      nextToast = t("toast.cityHint");
      return;
    }
    if (mode === "tower") {
      if (tower.active && coasterLock <= 0 && lockIn <= 0) return;
      if (coasterLock > 0) {
        coasterLock = 0;
        fadeEl.classList.remove("is-on");
      }
      if (lockIn > 0) {
        lockIn = 0;
        fadeEl.classList.remove("is-on");
      }
      if (coaster.active) coaster.leave();
      if (escape.active) leavePrisonQuiet();
      if (city.active) leaveCity();
      const spot = tower.enter();
      plunge = null;
      meltHome = null;
      meltPrison = null;
      guide.hide();
      avatar.stopDance();
      endCloseUp();
      player.respawn(spot.position, spot.heading);
      showToast(t("toast.towerWelcome"));
      toastTimer = 2.2;
      nextToast = t("toast.towerHint");
      return;
    }
    if (mode === "prison") {
      if (escape.active || lockIn > 0) return;
      if (coasterLock > 0) {
        coasterLock = 0;
        fadeEl.classList.remove("is-on");
      }
      if (coaster.active) coaster.leave();
      const again = best < PRISON_LEVEL || best >= FREEDOM_LEVEL;
      enterEscape(prisonMenuLevel(), again);
      return;
    }
    if (mode === "coaster") {
      // The menu button is its own visit, like the tower and the city. Level 150 still walks you in and pays the purse.
      if (coaster.active && coasterLock <= 0) return;
      if (coasterLock > 0) {
        const leaving = coasterLockMode === "leave";
        coasterLock = 0;
        fadeEl.classList.remove("is-on");
        if (coaster.active && leaving) return;
      }
      if (lockIn > 0) {
        lockIn = 0;
        fadeEl.classList.remove("is-on");
      }
      wingShop.close();
      if (tower.active) tower.leave();
      beginCoasterFade("enter");
      return;
    }
    tutorial.offer();
    if (tutorial.claimClimb()) pointAhead(course.start);
    if (lockIn > 0) {
      lockIn = 0;
      fadeEl.classList.remove("is-on");
    }
    if (coasterLock > 0 && coasterLockMode !== "leave") {
      coasterLock = 0;
      fadeEl.classList.remove("is-on");
    }
    if (coaster.active) {
      beginCoasterFade("leave");
      return;
    }
    if (tower.active) {
      wingShop.close();
      tower.leave();
      lastSafePad = checkpointPad;
      sendHome(checkpointPad);
      showLevel(checkpointPad.level);
      return;
    }
    if (city.active) {
      leaveCity();
      lastSafePad = checkpointPad;
      sendHome(checkpointPad);
      showLevel(checkpointPad.level);
      return;
    }
    if (!escape.active) return;
    // Quitting a visit goes home quietly. Finishing through the gate still uses leaveEscape.
    leavePrisonQuiet();
    lastSafePad = checkpointPad;
    sendHome(checkpointPad);
  }
  function beginCoasterFade(mode) {
    if (coasterLock > 0 || lockIn > 0) return;
    if (mode === "enter" && coaster.active) return;
    if (mode === "leave" && !coaster.active) return;
    if (escape.active && mode !== "enter") return;
    coasterLockMode = mode;
    coasterLock = LOCK_SECONDS;
    fadeEl.classList.add("is-on");
    audio.setWalking(false);
    avatar.stopDance();
    guide.hide();
    yardShop.close();
    yardUpgrades.close();
    wingShop.close();
    syncMenuMusic();
    if (tower.active) tower.leave();
    if (city.active) leaveCity();
  }
  function finishCoasterFade() {
    // The cell fade owns the screen. Don't drop the player in the yard over it.
    if (lockIn > 0) return;
    fadeEl.classList.remove("is-on");
    if (coasterLockMode === "leave") {
      coaster.leave();
      sendHome(checkpointPad);
      showLevel(checkpointPad.level);
      showToast(t("toast.coasterBack"));
      toastTimer = 1.8;
      nextToast = null;
      return;
    }
    if (escape.active) leavePrisonQuiet();
    const spot = coaster.enter();
    plunge = null;
    meltHome = null;
    player.respawn(spot.position, spot.heading);
    showToast(t("toast.coasterYard"));
    toastTimer = 2.2;
    nextToast = t("toast.coasterHint");
  }
  function doAction() {
    if (gameOver || yardShop.open || yardUpgrades.open || yardBots.open || wingShop.open || cityUi.open || cityWarp.blocking || ui.settingsOpen || ui.startOpen || coasterLock > 0) return;
    if (city.active) {
      const done = city.act();
      if (done?.spot) {
        avatar.stopDance();
        player.respawn(done.spot.position, done.spot.heading);
      }
      if (done?.toast) {
        showToast(done.toast);
        toastTimer = 2.2;
        nextToast = done.next ?? null;
      }
      if (done) audio.blip(done.sound ?? "clank");
      return;
    }
    if (tower.active) {
      if (tower.action === "wings") {
        towerPlaces.close();
        wingShop.show();
      }
      return;
    }
    if (escape.active) {
      escape.act();
      return;
    }
    if (coaster.active) {
      const kind = coaster.act();
      if (kind === "ride") audio.blip("clank");
      else if (kind === "liftHome" || kind === "liftUp" || kind === "liftDown" || kind === "moverUp") audio.blip("ding");
      else if (kind === "bots") yardBots.show();
      else if (kind === "shop") yardShop.show("shop");
      else if (kind === "build") yardShop.show("build");
      else if (kind === "decor") yardUpgrades.show("decor");
      else if (kind === "openBusiness" || kind === "closeBusiness") {
        coaster.stopTool();
        const now = coaster.toggleBusiness();
        audio.blip(now ? "ding" : "thump");
        showToast(t(now ? "toast.coasterOpen" : "toast.coasterClosed"));
        toastTimer = 2.2;
        nextToast = null;
      }
      else if (kind === "exit") beginCoasterFade("leave");
      if (kind === "bots" || kind === "shop" || kind === "build" || kind === "decor") syncMenuMusic();
      return;
    }
    if (coasterGate) beginCoasterFade("enter");
    else escape.act();
  }
  window.addEventListener("keydown", (event) => {
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (event.code === "KeyE" && !typing && !ui.settingsOpen && !ui.startOpen) doAction();
    if (event.code === "KeyG" && !typing && !ui.settingsOpen && !ui.startOpen && city.active) {
      const done = city.dropHeld();
      if (done?.toast) {
        showToast(done.toast);
        toastTimer = 1.8;
        nextToast = null;
      }
      if (done) audio.blip(done.sound ?? "pop");
    }
  });
  actionButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    doAction();
  });
  let actionShown = null;
  let actionItemShown = null;
  let sodaShown = false;
  let keyShown = false;
  let nabShown = false;
  let hintTimer = 9;
  let clock = 0;
  /** Where you stood last frame, to check a police player is really next to you when they say they caught you. */
  const selfFoot = new Vector3();
  let nabbedAt = -Infinity;
  /** Prisoners you've caught as police since you came into the prison. */
  let nabCount = 0;
  const caughtOne = (text, position) => {
    nabCount += 1;
    nabCountEl.textContent = String(nabCount);
    earnCoins(coins, NAB_COINS);
    showCoins();
    coinPop.burst(position);
    audio.blip("thump");
    showToast(text);
    toastTimer = 1.8;
    nextToast = t("toast.nabCoins").replace("{n}", String(NAB_COINS));
  };
  let fightShown = "";
  showLevel(course.start.level);
  if (isPrisonLevel(best)) {
    const at = [BOSS_LEVEL, VENDING_LEVEL, KILLER_LEVEL, LAVA_LEVEL].find((level) => best >= level) ?? PRISON_LEVEL;
    enterEscape(at);
    if (at !== PRISON_LEVEL) {
      showToast(`Level ${at}`);
      toastTimer = 2.4;
    }
  } else if (best >= COASTER_LEVEL && coaster.wasHere()) {
    const spot = coaster.enter();
    player.respawn(spot.position, spot.heading);
  }
  if (showDebug) window.__obby = { scene, course, player, world, audio, pop, coins, coinPop, online, bots, riders, graphics, seasons, prison, escape, coaster, tower, city, yardUpgrades, yardBots, shopkeepers, enterEscape, enterCoaster: () => beginCoasterFade("enter") };

  const wake = () => {
    audio.unlock().catch((error) => console.warn("Audio unlock failed", error));
    document.body.classList.add("sound-on");
    if (!ui.settingsOpen) hintEl.textContent = hintCopy();
  };
  window.addEventListener("pointerdown", wake);
  window.addEventListener("keydown", wake);
  hintEl.textContent = "Press a key or tap to wake the crunch.";

  window.addEventListener("resize", () => {
    fit(engine);
    preview.resize();
  });

  let parkedCourse = null;
  function parkCourse(away) {
    if (away) {
      if (parkedCourse) return;
      parkedCourse = [];
      const hide = (mesh) => {
        if (!mesh || mesh.isDisposed() || !mesh.isEnabled()) return;
        parkedCourse.push(mesh);
        mesh.setEnabled(false);
      };
      for (const pad of course.pads) {
        hide(pad.mesh);
        for (const hazard of pad.hazards) for (const mesh of hazard.meshes) hide(mesh);
      }
      for (const flight of course.flights) for (const mesh of flight.meshes) hide(mesh);
      return;
    }
    if (!parkedCourse) return;
    for (const mesh of parkedCourse) {
      if (!mesh.isDisposed()) mesh.setEnabled(true);
    }
    parkedCourse = null;
  }

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 1 / 30);
    if (dt <= 0) {
      scene.render();
      return;
    }
    clock += dt;
    fallLock = Math.max(0, fallLock - dt);
    if (pop.active) player.easeFall(pop.phase === "boom" ? 0 : 0.5);
    if (lockIn > 0) {
      lockIn -= dt;
      if (lockIn <= 0) {
        enterEscape(PRISON_LEVEL);
        fadeEl.classList.remove("is-on");
      }
    }
    if (coasterLock > 0) {
      coasterLock -= dt;
      if (coasterLock <= 0) finishCoasterFade();
    }
    const allowInput = !gameOver && !ui.settingsOpen && !ui.startOpen && !yardShop.open && !yardUpgrades.open && !yardBots.open && !wingShop.open && !cityUi.open && !cityWarp.blocking && !avatar.dancing && !pop.active && lockIn <= 0 && coasterLock <= 0 && !closeUp && !trolls.holding;
    // On the prison zipline you hang from the handle: no steering until it lets go.
    // On your coaster the car carries you out along the track, then lets you off at the end.
    const holdRide = ui.settingsOpen || ui.startOpen || yardShop.open || yardUpgrades.open || yardBots.open || wingShop.open || cityUi.open || cityWarp.blocking;
    const towerHold = holdRide || avatar.dancing || pop.active || gameOver || closeUp || lockIn > 0 || coasterLock > 0;
    const towerJump = tower.climbing && !towerHold && player.consumeJump();
    const towerMove = !plunge && !escape.active && !coaster.active && tower.active
      ? tower.ride(dt, { stickY: player.stick.y, jump: towerJump, hold: towerHold, auto: tower.autoClimb })
      : null;
    if (towerMove?.drop) player.respawn(towerMove.drop.position, towerMove.drop.heading);
    const cityRide = !plunge && city.active
      ? city.drive(dt, { hold: towerHold, stickX: player.stick.x, stickY: player.stick.y })
      : null;
    const escapeRide = plunge ? null : escape.ride(dt, holdRide);
    const coasterRide = plunge || escapeRide || escape.active ? null : coaster.ride(dt, holdRide);
    const liftRide = coasterRide || plunge || escapeRide || escape.active ? null : coaster.elevator(dt, holdRide);
    const ride = escapeRide ?? coasterRide ?? liftRide;
    const frame = plunge
      ? player.plunge(dt)
      : ride
        ? player.carry(dt, ride.position, ride.heading)
        : cityRide
          ? player.carry(dt, cityRide.position, cityRide.heading, cityRide.camera)
          : towerMove?.carry
            ? player.carry(dt, towerMove.carry.position, towerMove.carry.heading)
            : player.update(dt, allowInput);
    const standing = frame.grounded ? frame.pad : null;
    airTime = frame.grounded ? 0 : airTime + dt;
    // In the prison the course keeps itself around the gate checkpoint.
    const inEscape = escape.active;
    const parked = inEscape || coaster.active || tower.active || city.active;
    // The climb sits far from the city, tower, and coaster, but its pads still get walked every frame.
    parkCourse(parked);
    // Moving pads and hazards run on the wall clock, so online players see them in step
    // and we can skip stepping them while in another area.
    if (!parked) {
      course.update(courseClock(day), dt, {
        standing,
        position: frame.position,
        keepFrom: checkpointPad.index,
      });
    }
    const here = frame.pad ?? lastSafePad;
    hereIndex = !inEscape && Number.isFinite(here.index) ? here.index : lastSafePad.index;
    const drop = plunge ? plunge.fromY - frame.position.y : 0;
    const viewLevel = tower.active || city.active ? 6 : coaster.active ? Math.max(COASTER_LEVEL, hereIndex / PADS_PER_LEVEL + 1) : hereIndex / PADS_PER_LEVEL + 1;
    player.camera.maxZ = tower.active ? 4800 : 1400;
    yardSky.sync(coaster.active || tower.active);
    const cover = world.update(clock, dt, frame.position, viewLevel, drop, parked);
    // High up the skyline is below you, so stop tipping the view toward the horizon.
    player.setAimRaise(aimRaise * (1 - smoothstep(8, 120, world.altitude)));
    graphics.update(clock, cover);
    if (inEscape) {
      // Indoors: the walls are close and pale, so ease off the sun and the bloom.
      graphics.sun.intensity *= 0.62;
      graphics.pipeline.bloomWeight *= 0.45;
    } else if (coaster.active) {
      // The yard is pastel in full sun: soften both so it doesn't flare white.
      graphics.sun.intensity *= 0.7;
      graphics.pipeline.bloomWeight *= 0.5;
    } else if (tower.active) {
      graphics.sun.intensity *= 0.62;
      graphics.pipeline.bloomWeight *= 0.28;
    } else if (city.active) {
      graphics.sun.intensity *= city.indoors ? 0.6 : 0.78;
      graphics.pipeline.bloomWeight *= 0.4;
    }
    for (const season of Object.values(seasons)) season.update(clock, dt, frame.position, player.camera, cover, world.space);
    yardSky.finish(coaster.active || tower.active, clock);
    prison.update(clock);
    audio.setWalking(frame.walking && !(frame.wading > 0.25));
    if (city.active) swimFx.update(dt, frame);
    avatar.update(dt, {
      x: frame.foot.x,
      y: frame.foot.y,
      z: frame.foot.z,
      sink: standing ? standing.sink : 0,
      facing: frame.facing,
      faceAngle: player.inHead ? undefined : Math.atan2(player.camera.position.x - frame.foot.x, player.camera.position.z - frame.foot.z),
      airborne: coasterRide || liftRide || towerMove?.carry || cityRide ? false : frame.airborne,
      trick: frame.trick,
      trickP: frame.trickP,
      flying: frame.flying,
      hanging: Boolean(escapeRide),
      swimming: Boolean(frame.swimming && frame.swimMoving),
      treading: Boolean(frame.swimming && !frame.swimMoving),
      climbing: frame.climbing || 0,
      swimSpeed: frame.speed,
      sitting: Boolean(coasterRide?.sitting || cityRide?.sitting),
      sleeping: Boolean(cityRide?.sleeping),
      showering: Boolean(cityRide?.showering),
      exercise: cityRide?.exercise ?? null,
      // Input, not speed: a moving pad or a landing slide carries the body without any steps.
      moving: cityRide?.moving ? true : coasterRide || liftRide || cityRide ? false : frame.walking,
      stride: cityRide?.stride ?? (frame.onStair ? STAIR_RUN : frame.sprinting ? 1.2 : 1),
      running: cityRide?.running ? true : Boolean(frame.onStair || frame.sprinting),
      time: clock,
    });
    if (player.lookingFromHead) player.lookFromHead(avatar.eye(eye));
    if (player.inHead || selfHidden) {
      selfHidden = player.inHead;
      for (const mesh of avatar.root.getChildMeshes()) mesh.layerMask = selfHidden ? 0x10000000 : 0x0fffffff;
    }
    online.sendPose(dt, {
      x: frame.foot.x,
      y: frame.foot.y,
      z: frame.foot.z,
      sink: standing ? standing.sink : 0,
      facing: frame.facing,
      airborne: frame.airborne,
      moving: frame.walking,
      running: Boolean(frame.onStair || frame.sprinting),
      flying: frame.flying,
      trick: frame.trick,
      trickP: frame.trickP,
      index: inEscape ? PRISON_INDEX : hereIndex,
      away: ui.startOpen || coaster.active || tower.active || city.active,
    });
    online.update(dt, player.camera, clock);
    bots.update(dt, player.camera, clock, hereIndex, frame.foot);
    const headTop = frame.foot.y - (standing ? standing.sink : 0) + avatar.height;
    selfBubble.update(dt, frame.foot.x, headTop + BUBBLE_LIFT, frame.foot.z);

    const lavaCue = pop.tick(dt, frame.foot, world.seaY);
    if (lavaCue === "boom") audio.boom();
    if (lavaCue === "done" && meltHome) {
      const home = meltHome.removed ? checkpointPad : meltHome;
      meltHome = null;
      sendHome(home);
      fallLock = 0.6;
    } else if (lavaCue === "done" && meltPrison) {
      const { position, heading } = meltPrison;
      meltPrison = null;
      player.respawn(position, heading);
      pop.place({ x: position.x, y: position.y - FOOT_OFFSET, z: position.z });
    }

    graphics.sun.position.set(frame.position.x + 8, frame.position.y + 18, frame.position.z - 6);
    graphics.sun.setDirectionToTarget(frame.position);

    // The prison's own floors aren't pads; escape.js looks after falls and catches in there.
    const coursePad = inEscape || coaster.active || tower.active || city.active ? null : frame.pad;
    if (frame.grounded && coursePad && coursePad.index < checkpointPad.index && !pop.active && fallLock <= 0) {
      fallLock = 0.6;
      lastSafePad = checkpointPad;
      sendHome(checkpointPad);
      showToast(t("toast.backToLevel"));
      toastTimer = 1.4;
      nextToast = t("toast.keepGoing");
    } else if (frame.grounded && coursePad && isSafe(coursePad)) {
      lastSafePad = coursePad;
    }
    if (frame.grounded && frame.pad && guide.pad && frame.pad !== guide.pad) guide.hide();

    if (plunge) {
      plunge.left -= dt;
      if (plunge.left <= 0) {
        plunge = null;
        fallLock = 0.6;
        sendHome(lastSafePad.removed ? checkpointPad : lastSafePad);
        showToast(t("toast.backToLevel"));
        toastTimer = 1.4;
        nextToast = t("toast.keepGoing");
      }
    } else if (!inEscape && !coaster.active && !tower.active && !city.active && !pop.active && fallLock <= 0) {
      const burned = frame.foot.y < world.seaY + 0.15 || course.lavaBurn(frame.position);
      // Up high the sea is far below, so dropping past the course floor counts as the fall.
      const dropped = !burned && course.lava.y > world.seaY + 0.5 && frame.foot.y < course.lava.y;
      const bonked = !burned && !dropped && course.hazardHit(frame.position);
      if (dropped) {
        plunge = { left: Math.max(MIN_PLUNGE_SECONDS, FALL_SECONDS - airTime), fromY: frame.position.y };
        guide.hide();
        avatar.stopDance();
        audio.scream();
        audio.setWalking(false);
        showToast(t("toast.falling"));
        toastTimer = 2.2;
        nextToast = null;
      } else if (burned || bonked) {
        const home = lastSafePad.removed ? checkpointPad : lastSafePad;
        if (burned && pop.begin()) {
          meltHome = home;
          avatar.stopDance();
          audio.scream();
          audio.setWalking(false);
          showToast(t("toast.tooHot"));
          toastTimer = 1.6;
          nextToast = t("toast.keepGoing");
        } else if (!burned) {
          fallLock = 0.6;
          // The pad may be moving, so ask for its current top.
          sendHome(home);
          showToast(t("toast.ouch"));
          toastTimer = 0.9;
          nextToast = t("toast.keepGoing");
        }
      }
    }
    if (!escape.active && tower.active && !pop.active && coasterLock <= 0 && fallLock <= 0 && frame.foot.y < tower.fallY) {
      fallLock = 0.6;
      const spot = tower.spawn();
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
      showToast(t("toast.towerFell"));
      toastTimer = 1.4;
      nextToast = null;
    }
    if (!escape.active && city.active && !pop.active && coasterLock <= 0 && fallLock <= 0 && frame.foot.y < city.fallY) {
      fallLock = 0.6;
      const spot = city.spawn();
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
      showToast(t("toast.cityFell"));
      toastTimer = 1.4;
      nextToast = null;
    }
    if (!escape.active && coaster.active && !coaster.riding && !pop.active && coasterLock <= 0 && fallLock <= 0 && frame.foot.y < coaster.fallY) {
      fallLock = 0.6;
      const spot = coaster.spawn();
      avatar.stopDance();
      player.respawn(spot.position, spot.heading);
      showToast(t("toast.coasterFell"));
      toastTimer = 1.4;
      nextToast = null;
    }
    guide.update(dt, clock);

    if (frame.grounded && coursePad?.role === "checkpoint" && coursePad.index > checkpointPad.index) {
      checkpointPad = coursePad;
      const level = coursePad.level;
      const firstTime = level > best;
      showLevel(level);
      if (firstTime) {
        best = level;
        saveBest(best);
      }
      payCheckpoint(level);
      if (level !== PRISON_LEVEL && level !== COASTER_LEVEL) {
        avatar.dance(look.dance);
        online.dance(look.dance);
      }
      if (level === PRISON_LEVEL) {
        // The screen goes dark and you wake up in the cell (see enterEscape).
        lockIn = LOCK_SECONDS;
        fadeEl.classList.add("is-on");
        audio.setWalking(false);
      } else if (level === COASTER_LEVEL) {
        beginCoasterFade("enter");
        const purse = grantCoasterPurse(coins);
        if (purse) {
          coinPop.burst(frame.position);
          audio.blip("ding");
        }
        showToast(t("toast.coaster"));
        toastTimer = 2.2;
        nextToast = purse ? t("toast.coasterPurse") : t("toast.coasterHint");
      } else if (level === FREEDOM_LEVEL) {
        const lines = [t("toast.escaped")];
        if (firstTime) {
          earnCoins(coins, ESCAPE_COINS);
          lines.push(t("toast.escapeBonus").replace("{n}", String(ESCAPE_COINS)));
        }
        lines.push(t("toast.backToObby"));
        pointAhead(coursePad);
        showToast(lines[0]);
        toastTimer = 2.4;
        nextToast = lines.slice(1).join(" ") || null;
      } else {
        showToast(`Level ${level}`);
        toastTimer = 1.6;
        nextToast = null;
      }
      showCoins();
      coinPop.burst(frame.position);
    }

    // Stripes only inside the prison, and not on the title or start menu. Leaving, a course
    // respawn, or pressing Play from the menu puts your own look back. The saved look is never the stripes.
    const wearStripes = escape.active && !ui.startOpen;
    if (wearStripes !== prisoner) wearPrisoner(wearStripes);
    for (const event of coaster.update(dt, frame.foot, clock)) {
      if (event.type === "paid") {
        earnCoins(coins, RIDE_PAY);
        showCoins();
        coinPop.burst(frame.position);
        audio.blip("ding");
        showToast(t("toast.coasterPay").replace("{n}", String(RIDE_PAY)));
        toastTimer = 1.8;
        nextToast = null;
        yardUpgrades.cheer();
      } else if (event.type === "move" && !escape.active) {
        avatar.stopDance();
        player.respawn(event.position, event.heading);
      }
    }
    if (riders.update(dt, player.camera, clock)) {
      earnCoins(coins, RIDE_PAY);
      showCoins();
      coinPop.burst(frame.position);
      audio.blip("ding");
      showToast(t("toast.coasterRider").replace("{n}", RIDE_PAY.toLocaleString("en-US")));
      toastTimer = 1.8;
      nextToast = null;
    }
    if ((ui.startOpen || ui.settingsOpen) && wingShop.open) wingShop.close();
    if (ui.startOpen || ui.settingsOpen) towerPlaces.close();
    const showTower = tower.active && !ui.startOpen;
    towerPayEl.hidden = !showTower;
    towerMapEl.hidden = !showTower;
    towerHudEl.hidden = !showTower;
    if (showTower) {
      towerPurseEl.textContent = tower.coins.toLocaleString("en-US");
      towerPayAmount.textContent = tower.quote(frame.foot.y).toLocaleString("en-US");
      towerWinsEl.textContent = t("tower.wins").replace("{n}", String(tower.wins));
      const place = PLACES.find((spec) => spec.id === tower.placeId) ?? PLACES[0];
      towerMapEl.dataset.place = place.id;
      towerMapPlace.textContent = t(place.nameKey);
      towerMapHeight.textContent = t("tower.meters").replace("{n}", String(Math.round(tower.climbed(frame.foot.y))));
      towerMapYou.style.bottom = `${Math.round(tower.climbProgress(frame.foot.y) * 100)}%`;
      if (towerAutoEl && towerAutoEl.getAttribute("aria-pressed") !== String(tower.autoClimb)) {
        towerAutoEl.setAttribute("aria-pressed", String(tower.autoClimb));
      }
      const noteKey = tower.climbing ? "tower.jumpNow" : "tower.jumpHint";
      if (towerPayNote.dataset.key !== noteKey) {
        towerPayNote.dataset.key = noteKey;
        towerPayNote.textContent = t(noteKey);
      }
    }
    for (const event of tower.scan(tower.active ? frame.foot : null, frame.facing, clock, holdRide || !tower.active)) {
      if (event.type === "paid") {
        coinPop.burst(event.position);
        audio.blip("ding");
        showToast(t("toast.towerPay").replace("{n}", event.amount.toLocaleString("en-US")));
        toastTimer = 1.6;
        nextToast = null;
      } else if (event.type === "win") {
        coinPop.burst(frame.position);
        audio.blip("ding");
        avatar.dance(look.dance);
        showToast(t("toast.towerWin").replace("{n}", String(event.wins)));
        toastTimer = 2.4;
        nextToast = null;
      }
    }
    for (const event of city.update(dt, clock, { foot: frame.foot, hold: holdRide })) {
      if (event.type === "paid") {
        showCoins();
        coinPop.burst(event.position);
        audio.blip("ding");
        showToast(t("toast.cityPizzaPaid").replace("{n}", String(event.amount)));
        toastTimer = 2;
        nextToast = t("toast.cityPizzaAgain");
      } else if (event.type === "toast") {
        showToast(event.text);
        toastTimer = 2.4;
        nextToast = event.next ?? null;
      } else if (event.type === "bump") audio.blip("thump");
      else if (event.type === "horn") audio.blip("horn");
      else if (event.type === "bell") audio.blip("bell");
      else if (event.type === "honk") audio.blip("honk");
      else if (event.type === "ding") audio.blip("ding");
      else if (event.type === "say") selfBubble.say(event.text);
    }
    audio.setEngine((city.driving || city.engine > 0) && !holdRide ? Math.max(0.04, city.engine) : 0, city.motor);
    audio.setDrip(city.drip);
    cityUi.tick(city.active && !ui.startOpen);
    cityV2.tick(city.active && !ui.startOpen);
    cityMap.tick(city.active && !city.away && !ui.startOpen, frame.foot, frame.facing);
    shopkeepers.update(dt, frame.foot, clock);
    yardShop.tick();
    yardBots.tick(dt);
    yardUpgrades.tick(dt, clock, ui.startOpen || ui.settingsOpen || yardShop.open || yardBots.open);
    syncMenuMusic();
    coasterGate = !escape.active && !coaster.active && frame.grounded && coursePad?.role === "checkpoint" && coursePad.level === COASTER_LEVEL;
    const menus = ui.startOpen || ui.settingsOpen || yardShop.open || yardUpgrades.open || yardBots.open || wingShop.open || cityUi.open || cityWarp.blocking;
    if (shooting.take() && !menus && !gameOver) escape.shoot();
    const escapeEvents = escape.update(dt, clock, {
      foot: frame.foot,
      position: frame.position,
      pad: frame.pad,
      grounded: frame.grounded,
      facing: frame.facing,
      hold: gameOver || menus || avatar.dancing || lockIn > 0 || coasterLock > 0,
    });
    for (const event of escapeEvents) {
      if (event.type === "toast") {
        showToast(event.text);
        toastTimer = event.time;
        nextToast = event.next;
      } else if (event.type === "closeUp") {
        startCloseUp(event.eye, event.target);
        armGameOver = true;
      } else if (event.type === "closeUpEnd") {
        endCloseUp();
        if (armGameOver) {
          armGameOver = false;
          showGameOver();
        }
      } else if (event.type === "respawn") {
        endCloseUp();
        avatar.stopDance();
        player.respawn(event.position, event.heading);
        pop.place({ x: event.position.x, y: event.position.y - FOOT_OFFSET, z: event.position.z });
      } else if (event.type === "checkpoint") {
        showLevel(event.level);
        // A menu visit before the climb reaches the prison must not skip you ahead.
        if (event.level > best && !(escape.replay && best < PRISON_LEVEL)) {
          best = event.level;
          saveBest(best);
        }
        payCheckpoint(event.level);
        showCoins();
        coinPop.burst(frame.position);
        avatar.dance(look.dance);
        online.dance(look.dance);
        showToast(`Level ${event.level}`);
        toastTimer = 1.6;
        nextToast = event.text;
      } else if (event.type === "soda") {
        // Short on coins? The machine gives you one anyway.
        const paid = spendCoins(coins, SODA_PRICE);
        if (paid) showCoins();
        player.setSpeedBoost(SODA_SPEED, Infinity);
        const speedy = t("toast.sodaBought");
        showToast(paid ? speedy : t("toast.sodaFree"));
        toastTimer = 2;
        nextToast = paid ? null : speedy;
        audio.blip("thump");
      } else if (event.type === "sodaEnd") {
        player.setSpeedBoost(1);
        sodaShown = false;
        sodaStat.hidden = true;
      } else if (event.type === "lava") {
        avatar.stopDance();
        audio.scream();
        audio.setWalking(false);
        showToast(t("toast.tooHot"));
        toastTimer = 1.6;
        nextToast = t("toast.backToLava");
        if (pop.begin()) meltPrison = { position: event.position, heading: event.heading };
        else player.respawn(event.position, event.heading);
      } else if (event.type === "zipGrab") {
        bots.cueChase();
      } else if (event.type === "nab") {
        caughtOne(t("toast.nabbed"), event.position);
      } else if (event.type === "free") {
        leaveEscape();
      }
    }
    const action = menus || coasterLock > 0 ? null : escape.active ? escape.action : coaster.active ? coaster.action : tower.active ? tower.action : city.active ? city.action : coasterGate ? "visit" : escape.action;
    const actionItem = city.active ? city.actionItem : null;
    if (action !== actionShown || actionItem !== actionItemShown) {
      actionShown = action;
      actionItemShown = actionItem;
      document.body.classList.toggle("can-act", action !== null);
      if (action) [actionPrompt.textContent, actionButton.textContent] = actionText(action, actionItem);
    }
    const sodaOn = player.boostLeft > 0;
    if (sodaOn !== sodaShown) {
      sodaShown = sodaOn;
      sodaStat.hidden = !sodaOn;
    }
    const keyOn = escape.hasKey;
    if (keyOn !== keyShown) {
      keyShown = keyOn;
      keyStat.hidden = !keyOn;
    }
    // As police, other players and bots playing as prisoners are caught by touch.
    const nabOn = escape.active && look.police;
    if (nabOn && !menus && !closeUp) {
      const { x, y, z } = frame.foot;
      online.nabNear(x, y, z, NAB_REACH, PRISON_INDEX);
      const name = bots.nabNear(x, y, z, NAB_REACH);
      if (name) caughtOne(t("toast.nabbedName").replace("{name}", name), frame.position);
    }
    if (nabOn !== nabShown) {
      nabShown = nabOn;
      nabStat.hidden = !nabOn;
    }
    selfFoot.copyFrom(frame.foot);
    const fight = escape.fight;
    const fightKey = fight ? `${fight.lives}/${fight.health}/${escape.armed}` : "";
    if (fightKey !== fightShown) {
      fightShown = fightKey;
      showFight(fight, escape.armed);
    }

    tutorial.tick(dt, frame, {
      present: !ui.settingsOpen && !yardShop.open && !yardUpgrades.open && !yardBots.open && !wingShop.open && !tower.active && !city.active && !gameOver && shopEl.hidden,
      playing: !ui.startOpen,
    });
    if (tutorial.showing) hintEl.hidden = true;
    else if (hintTimer > 0) {
      hintTimer -= dt;
      if (hintTimer <= 0 || (frame.justLanded && frame.pad && frame.pad !== course.start)) {
        hintEl.hidden = true;
      }
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0 && nextToast) {
        showToast(nextToast);
        nextToast = null;
        toastTimer = 1.8;
      } else if (toastTimer <= 0) {
        toastEl.hidden = true;
      }
    }

    if (showDebug) {
      debugEl.hidden = false;
      debugEl.textContent = [
        frame.state,
        `level ${checkpointPad.level} pads ${course.pads.length} [${course.pads[0].index}-${course.pads[course.pads.length - 1].index}]`,
        `pos ${frame.position.x.toFixed(2)} ${frame.position.y.toFixed(2)} ${frame.position.z.toFixed(2)}`,
        `speed ${frame.speed.toFixed(2)}`,
        `pad ${frame.pad?.id ?? "-"} ${frame.pad?.kind ?? ""}`,
        `squish ${(frame.pad?.target.influence ?? 0).toFixed(2)}`,
        `impact ${frame.impact.toFixed(2)}`,
        `audio ${audio.unlocked ? "on" : "locked"}`,
        `quality ${look.quality}`,
      ].join("\n");
    }

    coinPop.tick(dt, frame.position);
    scene.render();
  });

  // Let the first frame's shaders/textures settle, but never hold the screen hostage.
  await new Promise((resolve) => {
    scene.executeWhenReady(resolve);
    setTimeout(resolve, 3000);
  });
  await hideBoot();

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.hidden = false;
  }
}

function bindStartMenu(onDifficulty, onBackground, syncMenuMusic, online, onTheme, onPlay) {
  const menu = document.querySelector("#start-menu");
  const playButton = document.querySelector("#start-play");
  const prisonButton = document.querySelector("#start-prison");
  const coasterButton = document.querySelector("#start-coaster");
  const towerButton = document.querySelector("#start-tower");
  const cityButton = document.querySelector("#start-city");
  const avatarButton = document.querySelector("#start-avatar");
  const onlineButton = document.querySelector("#online-toggle");
  const nameInput = document.querySelector("#player-name");
  const themeButtons = [...menu.querySelectorAll("[data-theme]")];
  const difficultyButtons = [...menu.querySelectorAll("[data-difficulty]")];
  const backgroundButtons = [...menu.querySelectorAll("[data-background]")];
  const preferences = loadPlayerPreferences();

  nameInput.value = preferences.name;

  for (const button of themeButtons) button.hidden = !themeOpen(button.dataset.theme);
  // Outside the holiday months Normal is the only game, so there is nothing to choose.
  menu.querySelector(".theme-picker").hidden = themeButtons.every((button) => button.hidden || button.dataset.theme === "normal");

  const selectDifficulty = (difficulty) => {
    preferences.difficulty = difficulty;
    onDifficulty(difficulty);
    difficultyButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.difficulty === difficulty));
    });
    savePlayerPreferences(preferences);
  };

  difficultyButtons.forEach((button) => {
    button.addEventListener("click", () => selectDifficulty(button.dataset.difficulty));
  });
  selectDifficulty(preferences.difficulty);

  const selectBackground = (background) => {
    preferences.background = background;
    onBackground(background);
    backgroundButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.background === background));
    });
    savePlayerPreferences(preferences);
  };
  backgroundButtons.forEach((button) => {
    button.addEventListener("click", () => selectBackground(button.dataset.background));
  });
  selectBackground(preferences.background);

  const selectTheme = (theme) => {
    preferences.theme = theme;
    wearTheme(theme);
    onTheme(theme, preferences.background);
    themeButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.theme === theme));
    });
    savePlayerPreferences(preferences);
  };
  themeButtons.forEach((button) => {
    button.addEventListener("click", () => selectTheme(button.dataset.theme));
  });
  selectTheme(preferences.theme);

  const selectOnline = (on) => {
    preferences.online = on;
    onlineButton.setAttribute("aria-pressed", String(on));
    document.querySelector("#online-state").textContent = t(on ? "online.on" : "online.off");
    online.setProfile(preferences.name, look);
    online.setEnabled(on);
    savePlayerPreferences(preferences);
  };
  onlineButton.addEventListener("click", () => selectOnline(!preferences.online));
  selectOnline(preferences.online);

  nameInput.addEventListener("input", () => {
    preferences.name = nameInput.value.trimStart();
    savePlayerPreferences(preferences);
  });
  nameInput.addEventListener("change", () => online.setProfile(nameInput.value.trim(), look));

  avatarButton.addEventListener("click", () => {
    document.querySelector("#settings-open").click();
  });

  const closeMenu = () => {
    preferences.name = nameInput.value.trim() || "Player";
    nameInput.value = preferences.name;
    savePlayerPreferences(preferences);
    online.setProfile(preferences.name, look);
    ui.startOpen = false;
    menu.hidden = true;
    document.querySelector("#shop").hidden = true;
    document.body.classList.remove("start-open");
    document.querySelector("#view").focus();
    syncMenuMusic();
  };

  playButton.addEventListener("click", () => {
    closeMenu();
    onPlay("obby");
  });
  prisonButton.addEventListener("click", () => {
    closeMenu();
    onPlay("prison");
  });
  coasterButton.addEventListener("click", () => {
    closeMenu();
    onPlay("coaster");
  });
  towerButton.addEventListener("click", () => {
    closeMenu();
    onPlay("tower");
  });
  cityButton.addEventListener("click", () => {
    closeMenu();
    onPlay("city");
  });

  window.__obbyPreferences = preferences;
}

/**
 * The title screen sits over the main menu until the first tap or key press. Your friends box
 * starts on it and moves into the main menu once you go in.
 */
function bindTitleScreen() {
  const screen = document.querySelector("#title-screen");
  const startButton = document.querySelector("#title-start");
  const menu = document.querySelector("#start-menu");
  const friendsBox = document.querySelector("#friends-box");
  const players = document.querySelector("#players");
  menu.inert = true;
  document.body.classList.add("title-open");

  const enter = () => {
    if (screen.hidden || screen.classList.contains("is-leaving")) return;
    window.removeEventListener("keydown", onKey);
    screen.classList.add("is-leaving");
    setTimeout(() => {
      menu.querySelector(".start-actions").before(friendsBox);
      screen.hidden = true;
      document.body.classList.remove("title-open");
      menu.inert = false;
      screen.classList.remove("is-leaving");
      const nameInput = document.querySelector("#player-name");
      (nameInput.value ? document.querySelector("#start-play") : nameInput).focus();
    }, 350);
  };
  const onKey = (event) => {
    if (event.repeat || ["Tab", "Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
    if (!document.querySelector("#tutorial").hidden) return;
    if (!players.hidden || (event.target instanceof Element && event.target.closest("#friends-box, #tutorial"))) return;
    event.preventDefault();
    enter();
  };

  screen.addEventListener("click", (event) => {
    if (event.target.closest("#friends-box")) return;
    if (!players.hidden && !event.target.closest("#title-start")) {
      document.querySelector("#players-close").click();
      return;
    }
    enter();
  });
  window.addEventListener("keydown", onKey);
  startButton.focus();
}

function themeOpen(theme) {
  return theme === "normal" || SEASONAL_THEMES[theme] === true;
}

/** Menu and loading screens take the game style's colors from a class on the body. */
function wearTheme(theme) {
  for (const name of Object.keys(SEASONAL_THEMES)) document.body.classList.toggle(`theme-${name}`, theme === name);
}

function loadPlayerPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(PLAYER_KEY) ?? "{}");
    return {
      name: typeof stored.name === "string" ? stored.name.slice(0, 18) : "",
      difficulty: ["easy", "medium", "hard"].includes(stored.difficulty) ? stored.difficulty : "easy",
      background: stored.background === "lava" || stored.background === "newyork" ? stored.background : "hollywood",
      online: stored.online !== false,
      theme: themeOpen(stored.theme) ? stored.theme : "normal",
    };
  } catch {
    return { name: "", difficulty: "easy", background: "hollywood", online: true, theme: "normal" };
  }
}

/** `count` includes you. Zero means online play is switched off. */
function showOnline(count, connected) {
  const stat = document.querySelector("#online-stat");
  const status = document.querySelector("#online-status");
  stat.hidden = !connected;
  document.querySelector("#online-count").textContent = String(count);
  const others = count - 1;
  if (!connected) status.textContent = t("online.solo");
  else if (others <= 0) status.textContent = t("online.waiting");
  else if (others === 1) status.textContent = t("online.one");
  else status.textContent = t("online.many").replace("{n}", String(others));
}

function savePlayerPreferences(preferences) {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(preferences));
  } catch {
    // Private mode: player preferences just won't persist.
  }
}

/** A platform you can be dropped back onto: no spring launch and nothing spinning or orbiting on it. */
function isSafe(pad) {
  if (pad.stair) return false;
  return pad.kind !== "spring" && !pad.hazards.some((hazard) => hazard.kind !== "fireball");
}

/** The HUD, the start menu, and the shop all show the same coin count. */
function showCoins() {
  const text = String(coins.coins);
  coinsEl.textContent = text;
  menuCoinsEl.textContent = text;
  shopCoinsEl.textContent = text;
  if (coasterCoinsEl) coasterCoinsEl.textContent = text;
}

/** Every checkpoint you move on to pays LEVEL_COINS, the first time through or not. */
function payCheckpoint(level) {
  if (!awardLevelCoin(coins, level)) earnCoins(coins, LEVEL_COINS);
}

/** What the prompt and the touch action button say for each of the prison's `action`s. */
function actionText(action, itemKey = null) {
  const cityText = cityActionText(action);
  if (cityText) return cityText;
  if (action === "pickup" && itemKey) return [t("prompt.pickup").replace("{item}", t(itemKey)), t("hud.grab")];
  if (action === "drop" && itemKey) return [t("prompt.drop").replace("{item}", t(itemKey)), t("hud.drop")];
  if (action === "sit") return [t("prompt.sit"), t("hud.sit")];
  if (action === "standUp") return [t("prompt.standUp"), t("hud.stand")];
  if (action === "sleep") return [t("prompt.sleep"), t("hud.sleep")];
  if (action === "wakeUp") return [t("prompt.wakeUp"), t("hud.wake")];
  if (action === "toilet") return [t("prompt.toilet"), t("hud.use")];
  if (action === "flush") return [t("prompt.flush"), t("hud.flush")];
  if (action === "shower") return [t("prompt.shower"), t("hud.shower")];
  if (action === "bath") return [t("prompt.bath"), t("hud.bath")];
  if (action === "getOut") return [t("prompt.getOut"), t("hud.getOut")];
  if (action === "treadmill" || action === "bike" || action === "elliptical" || action === "weights" || action === "bench" || action === "squat" || action === "bag" || action === "stretch" || action === "ball") {
    return [t(`prompt.${action}`), t("hud.use")];
  }
  if (action === "stopExercise") return [t("prompt.stopExercise"), t("hud.stop")];
  if (action === "wings") return [t("prompt.towerShop"), t("hud.shop")];
  if (action === "carIn") return [t("prompt.cityCarIn"), t("hud.drive")];
  if (action === "garageCart") return [t("prompt.garageCart"), t("hud.drive")];
  if (action === "carOut") return [t("prompt.cityCarOut"), t("hud.getOut")];
  if (action === "homeEnter") return [t("prompt.cityHomeEnter"), t("hud.goIn")];
  if (action === "homeTour") return [t("prompt.cityHomeTour"), t("hud.tour")];
  if (action === "homeExit") return [t("prompt.cityHomeExit"), t("hud.goOut")];
  if (action === "openDoor") return [t("prompt.openDoor"), t("hud.open")];
  if (action === "closeDoor") return [t("prompt.closeDoor"), t("hud.close")];
  if (action === "elevatorRide") return [t("prompt.elevatorRide"), t("hud.ride")];
  if (action === "elevatorCall") return [t("prompt.liftCall"), t("hud.call")];
  if (action === "visit") return [t("prompt.coaster"), t("hud.visit")];
  if (action === "ride") return [t("prompt.coasterRide"), t("hud.ride")];
  if (action === "shop") return [t("prompt.coasterShop"), t("hud.shop")];
  if (action === "build") return [t("prompt.coasterBuild"), t("hud.build")];
  if (action === "decor") return [t("prompt.coasterDecor"), t("hud.decor")];
  if (action === "openBusiness") return [t("prompt.coasterOpen"), t("hud.open")];
  if (action === "closeBusiness") return [t("prompt.coasterClose"), t("hud.close")];
  if (action === "exit") return [t("prompt.coasterExit"), t("hud.back")];
  if (action === "bots") return [t("prompt.coasterBots"), t("hud.bots")];
  if (action === "liftHome") return [t("prompt.coasterLift"), t("hud.ride")];
  if (action === "zip") return [t("prompt.zipline"), t("hud.grab")];
  if (action === "soda") return [t("prompt.soda").replace("{n}", String(SODA_PRICE)), t("hud.buy")];
  if (action === "wash") return [t("prompt.wash"), t("hud.wash")];
  if (action === "cupboard") return [t("prompt.cupboard"), t("hud.open")];
  if (action === "unlock") return [t("prompt.unlock"), t("hud.unlock")];
  if (action === "needKey") return [t("prompt.needKey"), t("hud.unlock")];
  if (action === "liftDown") return [t("prompt.liftDown"), t("hud.down")];
  if (action === "liftUp") return [t("prompt.liftUp"), t("hud.up")];
  if (action === "moverUp") return [t("prompt.moverUp"), t("hud.up")];
  if (action === "liftCall") return [t("prompt.liftCall"), t("hud.call")];
  return [t("prompt.openVent"), t("hud.open")];
}

/** While you are in Capybara Prison, the HUD counts the levels you've climbed toward freedom. */
function showEscape(level) {
  escapeStat.hidden = !isPrisonLevel(level);
  escapeCount.textContent = `${level - PRISON_LEVEL}/${FREEDOM_LEVEL - PRISON_LEVEL}`;
}

/** Your hearts and the warden's health bar while the boss fight is on. The touch blaster button shows while you hold the blaster. */
function showFight(fight, armed) {
  bossHud.hidden = !fight;
  document.body.classList.toggle("armed", armed);
  if (!fight) return;
  livesEl.textContent = "♥".repeat(fight.lives) + "♡".repeat(fight.maxLives - fight.lives);
  livesEl.setAttribute("aria-label", `${fight.lives}/${fight.maxLives}`);
  bossFill.style.width = `${(fight.health / fight.maxHealth) * 100}%`;
}

function coinCount(n) {
  return (n === 1 ? t("coin.one") : t("coin.many")).replace("{n}", String(n));
}

function coinGlyph() {
  const glyph = document.createElement("span");
  glyph.className = "coin-glyph";
  glyph.setAttribute("aria-hidden", "true");
  return glyph;
}

function loadBest() {
  try {
    return Math.max(1, Number.parseInt(localStorage.getItem(BEST_KEY) ?? "1", 10) || 1);
  } catch {
    return 1;
  }
}

function saveBest(level) {
  try {
    localStorage.setItem(BEST_KEY, String(level));
  } catch {
    // Private mode: the best level just won't persist.
  }
}

function bindSettings(preview, graphics, avatar, syncMenuMusic, onSong, onLook) {
  const openButton = document.querySelector("#settings-open");
  const closeButton = document.querySelector("#settings-close");
  const menuButton = document.querySelector("#hud-menu");
  const backdrop = document.querySelector("#settings-backdrop");
  const hairInput = document.querySelector("#hair-color");
  const hairBox = document.querySelector("#hair-swatches");
  const skinBox = document.querySelector("#skin-swatches");
  const presetBox = document.querySelector("#presets");
  const bodyBox = document.querySelector("#bodies");
  const ageBox = document.querySelector("#ages");
  const shapeBox = document.querySelector("#body-shapes");
  const handsBox = document.querySelector("#hands");
  const hairStyleBox = document.querySelector("#hair-styles");
  const danceBox = document.querySelector("#dances");
  const songBox = document.querySelector("#songs");
  const faceBox = document.querySelector("#faces");
  const outfitBox = document.querySelector("#outfits");
  const costumeBox = document.querySelector("#costumes");
  const bowButton = document.querySelector("#bow");
  const policeButton = document.querySelector("#police");
  const accessoryButtons = [
    ["headband", document.querySelector("#headband"), "accessory.headbandOn", "accessory.headbandOff"],
    ["bracelet", document.querySelector("#bracelet"), "accessory.braceletOn", "accessory.braceletOff"],
  ];
  const necklaceBox = document.querySelector("#necklaces");
  const heldBox = document.querySelector("#held");
  const qualityBox = document.querySelector("#quality");
  const panelsBox = document.querySelector("#studio-panels");
  const tabs = [...document.querySelectorAll("#studio-tabs [role='tab']")];

  const pickTab = (tab, focus = false) => {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute("aria-selected", String(on));
      other.tabIndex = on ? 0 : -1;
      document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
    }
    panelsBox.scrollTop = 0;
    tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => pickTab(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      pickTab(tabs[(index + step + tabs.length) % tabs.length], true);
    });
  });

  const makeButton = (className, onClick) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.addEventListener("click", () => {
      onClick();
      publish();
    });
    return button;
  };

  const canUse = (kind, id) => isOwned(wallet, itemKey(kind, id));
  const accessorySold = (id) => SHOP_ITEMS.some((item) => item.key === itemKey("extra", id));
  const accessoryOwned = (id) => !accessorySold(id) || canUse("extra", id);
  const lockTitle = (kind, id) => {
    const key = itemKey(kind, id);
    return canUse(kind, id) ? "" : `${t("shop.locked")} · ${coinCount(priceOf(key))}`;
  };
  const colorLocked = (color) => {
    const key = hairColorKey(color);
    return key !== null && !isOwned(wallet, key);
  };
  /** Takes off the mix-and-match pieces in `slots`, so a newly picked outfit or maker piece shows. */
  const takeOffClothes = (...slots) => {
    look.clothes = { ...look.clothes, ...Object.fromEntries(slots.map((slot) => [slot, "none"])) };
  };

  for (const preset of PRESETS) {
    const button = makeButton("chip", () => {
      if (preset.face && canUse("face", preset.face)) look.face = preset.face;
      if (preset.age) look.age = preset.age;
      if (preset.shape) look.shape = preset.shape;
      if (!colorLocked(preset.hairColor)) look.hairColor = preset.hairColor;
      if (canUse("outfit", preset.outfit)) {
        look.outfit = preset.outfit;
        takeOffClothes("hat", "top", "bottom", "socks", "neck");
      }
      if (preset.clothes) {
        for (const [slot, id] of Object.entries(preset.clothes)) {
          if (id === "none" || canUse("clothes", id)) look.clothes[slot] = id;
        }
      }
      look.skinColor = preset.skinColor;
      look.bow = preset.bow ? canUse("extra", "bow") || look.bow : false;
      if (preset.body) {
        look.body = preset.body;
        const hair = preset.hair ?? defaultHair(preset.body);
        look.hair = canUse("hair", hair) ? hair : defaultHair(preset.body);
      }
    });
    button.textContent = preset.name;
    presetBox.append(button);
  }

  const choiceRow = (box, options, key, onPick, kind) => {
    for (const option of options) {
      const button = makeButton("", () => {
        if (kind && !canUse(kind, option.id)) return;
        look[key] = option.id;
        onPick?.(option.id);
      });
      button.dataset.value = option.id;
      button.textContent = option.label;
      box.append(button);
    }
  };
  choiceRow(bodyBox, BODIES, "body", (id) => {
    look.hair = defaultHair(id);
  });
  choiceRow(ageBox, AGES, "age");
  for (const shape of SHAPES) {
    const button = makeButton("", () => {
      look.shape = shape.id;
    });
    button.dataset.value = shape.id;
    button.dataset.label = shape.label;
    button.setAttribute("aria-label", shape.label);
    button.title = shape.label;
    button.append(shapePicture(shape.id));
    const caption = document.createElement("span");
    caption.className = "shape-name";
    caption.textContent = shape.label;
    button.append(caption);
    shapeBox.append(button);
  }
  for (const hand of HANDS) {
    const button = makeButton("", () => {
      look.hands = hand.id;
    });
    button.dataset.value = hand.id;
    button.dataset.label = hand.label;
    button.setAttribute("aria-label", hand.label);
    button.append(handPicture(hand.id));
    handsBox.append(button);
  }
  for (const item of NECKLACES) {
    const button = makeButton("", () => {
      look.necklace = item.id === "clover" ? "clover" : item.id === "classic";
    });
    button.dataset.value = item.id;
    button.dataset.label = item.label;
    button.title = item.label;
    button.setAttribute("aria-label", item.label);
    button.append(necklacePicture(item.id));
    necklaceBox.append(button);
  }
  choiceRow(heldBox, HELD_FOODS, "held");
  choiceRow(danceBox, DANCES, "dance", (id) => preview.avatar.dance(id, true), "dance");
  choiceRow(songBox, SONGS, "song", null, "song");
  choiceRow(
    costumeBox,
    COSTUMES.map((costume) => ({ id: costume.id, label: `${costume.icon} ${costume.label}` })),
    "costume",
    null,
    "costume",
  );

  const outfitMakerOwned = () => canUse("extra", "outfitmaker");
  const faceIcon = () => {
    const icon = document.createElement("canvas");
    icon.width = 112;
    icon.height = 92;
    icon.setAttribute("aria-hidden", "true");
    return icon;
  };
  const priceTag = () => {
    const tag = document.createElement("span");
    tag.className = "tile-price";
    return tag;
  };
  for (const style of HAIR_STYLES) {
    const button = makeButton("tile", () => {
      if (!canUse("hair", style.id)) return;
      look.hair = style.id;
    });
    button.dataset.value = style.id;
    button.dataset.label = style.label;
    button.setAttribute("aria-label", style.label);
    const picture = document.createElement("img");
    picture.className = "hair-pic";
    picture.alt = "";
    hairPictures.picture(style.id, picture);
    button.append(picture, priceTag());
    hairStyleBox.append(button);
  }
  /** A titled group of maker buttons. */
  const makerGroup = (box, titleKey, className) => {
    const label = document.createElement("p");
    label.className = "label maker-label";
    label.textContent = t(titleKey);
    const group = document.createElement("div");
    group.className = className;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t(titleKey));
    box.append(label, group);
    return group;
  };

  for (const face of FACES) {
    const button = makeButton("tile", () => {
      if (!canUse("face", face.id)) return;
      look.face = face.id;
    });
    button.dataset.face = face.id;
    button.dataset.label = face.label;
    button.setAttribute("aria-label", face.label);
    button.append(faceIcon());
    faceBox.append(button);
  }
  const faceMakerBox = document.querySelector("#face-maker");
  const faceDownload = document.querySelector("#face-download");
  const customFaceButton = makeButton("tile maker-tile", () => {
    look.face = CUSTOM_FACE;
  });
  customFaceButton.dataset.face = CUSTOM_FACE;
  customFaceButton.dataset.label = t("maker.makeOwn");
  customFaceButton.setAttribute("aria-label", t("maker.makeOwn"));
  customFaceButton.append(faceIcon());
  faceBox.append(customFaceButton);

  const pickFacePart = (key, value) => {
    const parts = { ...look.faceParts, extras: [...look.faceParts.extras] };
    if (key === "extras") {
      parts.extras = parts.extras.includes(value) ? parts.extras.filter((id) => id !== value) : [...parts.extras, value];
    } else {
      parts[key] = value;
    }
    look.faceParts = parts;
    look.face = CUSTOM_FACE;
  };
  const facePartRow = (key, titleKey) => {
    const group = makerGroup(faceMakerBox, titleKey, "tiles maker-tiles");
    for (const part of FACE_PARTS[key]) {
      const button = makeButton("tile", () => pickFacePart(key, part.id));
      button.dataset.part = key;
      button.dataset.value = part.id;
      button.title = part.label;
      button.setAttribute("aria-label", part.label);
      const icon = faceIcon();
      button.append(icon);
      const name = document.createElement("span");
      name.textContent = part.label;
      button.append(name);
      group.append(button);
    }
  };
  facePartRow("eyes", "maker.eyes");
  const eyeColorGroup = makerGroup(faceMakerBox, "maker.eyeColor", "row maker-colors");
  for (const color of EYE_COLORS) {
    const button = makeButton("swatch", () => pickFacePart("eyeColor", color));
    button.style.background = color;
    button.dataset.part = "eyeColor";
    button.dataset.value = color;
    button.title = `${t("maker.eyeColor")} ${color}`;
    button.setAttribute("aria-label", `${t("maker.eyeColor")} ${color}`);
    eyeColorGroup.append(button);
  }
  facePartRow("brows", "maker.brows");
  facePartRow("mouth", "maker.mouth");
  facePartRow("cheeks", "maker.cheeks");
  facePartRow("extras", "maker.extras");
  faceDownload.addEventListener("click", () => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 536;
    const ctx = canvas.getContext("2d");
    drawFace(ctx, CUSTOM_FACE, canvas.width, canvas.height, look.faceParts);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "my-face.png";
    link.click();
  });

  for (const color of [...HAIR_SWATCHES, "rainbow"]) {
    const button = makeButton(color === "rainbow" ? "swatch rainbow" : "swatch", () => {
      if (colorLocked(color)) return;
      look.hairColor = color;
    });
    if (color !== "rainbow") button.style.background = color;
    button.dataset.color = color;
    button.setAttribute("aria-label", color === "rainbow" ? "Rainbow hair" : `Hair color ${color}`);
    hairBox.append(button);
  }
  hairInput.addEventListener("input", () => {
    if (!canUse("haircolor", "custom")) return;
    look.hairColor = hairInput.value.toLowerCase();
    publish();
  });

  const outfitIcon = () => {
    const icon = document.createElement("canvas");
    icon.width = 96;
    icon.height = 112;
    icon.className = "outfit-pic";
    icon.setAttribute("aria-hidden", "true");
    return icon;
  };
  for (const outfit of [...OUTFITS, { id: CUSTOM_OUTFIT, label: t("maker.makeOwn") }]) {
    const custom = outfit.id === CUSTOM_OUTFIT;
    const button = makeButton(custom ? "tile maker-tile" : "tile", () => {
      if (custom ? !outfitMakerOwned() : !canUse("outfit", outfit.id)) return;
      look.outfit = outfit.id;
      takeOffClothes("top", "bottom", "socks");
    });
    button.dataset.outfit = outfit.id;
    button.dataset.label = outfit.label;
    button.setAttribute("aria-label", outfit.label);
    button.append(outfitIcon());
    if (custom) button.append(priceTag());
    outfitBox.append(button);
  }

  const outfitMakerBox = document.querySelector("#outfit-maker");
  const outfitMakerNote = document.querySelector("#outfit-maker-note");
  const pickOutfitPart = (key, value) => {
    if (!outfitMakerOwned()) return;
    const parts = { ...look.outfitParts, decor: [...look.outfitParts.decor] };
    if (key === "decor") {
      parts.decor = parts.decor.includes(value) ? parts.decor.filter((id) => id !== value) : [...parts.decor, value];
    } else {
      parts[key] = value;
    }
    look.outfitParts = cleanOutfitParts(parts);
    look.outfit = CUSTOM_OUTFIT;
    takeOffClothes({ bottoms: "bottom", bottom: "bottom", shoes: "socks", shoe: "socks" }[key] ?? "top");
  };
  const fabricSwatches = new Map();
  const fabricSwatch = (id) => {
    if (!fabricSwatches.has(id)) {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      paintPattern(canvas.getContext("2d"), 64, fabricPattern(id));
      fabricSwatches.set(id, `url(${canvas.toDataURL()})`);
    }
    return fabricSwatches.get(id);
  };
  const fabricRow = (key, titleKey) => {
    const group = makerGroup(outfitMakerBox, titleKey, "row maker-colors");
    const fabrics = [
      ...FABRIC_COLORS.map((color) => ({ id: color, label: `${t("maker.color")} ${color}` })),
      ...FABRIC_PATTERNS,
    ];
    for (const fabric of fabrics) {
      const button = makeButton("swatch fabric", () => pickOutfitPart(key, fabric.id));
      if (fabric.id.startsWith("#")) button.style.background = fabric.id;
      else button.style.backgroundImage = fabricSwatch(fabric.id);
      button.dataset.part = key;
      button.dataset.value = fabric.id;
      button.title = fabric.label;
      button.setAttribute("aria-label", fabric.label);
      group.append(button);
    }
  };
  const styleRow = (key, titleKey, icons) => {
    const group = makerGroup(outfitMakerBox, titleKey, "segment maker-styles");
    for (const part of OUTFIT_PARTS[key]) {
      const button = makeButton("", () => pickOutfitPart(key, part.id));
      button.dataset.part = key;
      button.dataset.value = part.id;
      button.className = "maker-style";
      button.textContent = icons[part.id];
      button.title = part.label;
      button.setAttribute("aria-label", part.label);
      group.append(button);
    }
  };
  fabricRow("top", "maker.top");
  fabricRow("sleeves", "maker.sleeves");
  styleRow("sleeveLength", "maker.sleeveLength", { short: "👕", long: "🧥" });
  styleRow("bottoms", "maker.bottoms", { pants: "👖", shorts: "🩳", skirt: "👗" });
  fabricRow("bottom", "maker.bottom");
  fabricRow("shoes", "maker.shoes");
  const shoeGroup = makerGroup(outfitMakerBox, "maker.shoeStyle", "tiles maker-tiles");
  for (const part of OUTFIT_PARTS.shoe) {
    const button = makeButton("tile", () => pickOutfitPart("shoe", part.id));
    button.dataset.part = "shoe";
    button.dataset.value = part.id;
    const icon = document.createElement("canvas");
    icon.width = 96;
    icon.height = 72;
    icon.className = "shoe-icon";
    icon.setAttribute("aria-hidden", "true");
    button.title = part.label;
    button.setAttribute("aria-label", part.label);
    button.append(icon);
    shoeGroup.append(button);
  }
  const decorGroup = makerGroup(outfitMakerBox, "maker.decor", "tiles maker-tiles");
  for (const part of OUTFIT_PARTS.decor) {
    const button = makeButton("tile", () => pickOutfitPart("decor", part.id));
    button.dataset.part = "decor";
    button.dataset.value = part.id;
    const icon = document.createElement("canvas");
    icon.width = 96;
    icon.height = 96;
    icon.className = "decor-icon";
    icon.setAttribute("aria-hidden", "true");
    button.title = part.label;
    button.setAttribute("aria-label", part.label);
    button.append(icon);
    decorGroup.append(button);
  }
  const decorLayer = document.createElement("canvas");
  decorLayer.width = 96;
  decorLayer.height = 96;

  const clothesBox = document.querySelector("#clothes");
  for (const slot of CLOTHES_SLOTS) {
    const group = makerGroup(clothesBox, slot.titleKey, "tiles clothes-tiles");
    for (const item of CLOTHES.filter((entry) => entry.slot === slot.id)) {
      const button = makeButton("tile", () => {
        if (!canUse("clothes", item.id)) return;
        look.clothes = { ...look.clothes, [slot.id]: look.clothes[slot.id] === item.id ? "none" : item.id };
      });
      button.dataset.clothes = item.id;
      button.setAttribute("aria-label", item.label);
      const name = document.createElement("span");
      name.textContent = item.label;
      button.append(outfitIcon(), name, priceTag());
      group.append(button);
    }
  }

  for (const color of SKIN_SWATCHES) {
    const button = makeButton("swatch", () => {
      look.skinColor = color;
    });
    button.style.background = color;
    button.dataset.color = color;
    button.setAttribute("aria-label", `Skin tone ${color}`);
    skinBox.append(button);
  }
  bowButton.addEventListener("click", () => {
    if (!canUse("extra", "bow")) return;
    look.bow = !look.bow;
    publish();
  });
  for (const [id, button] of accessoryButtons) {
    button.addEventListener("click", () => {
      if (!accessoryOwned(id)) return;
      look[id] = !look[id];
      publish();
    });
  }
  policeButton.addEventListener("click", () => {
    look.police = !look.police;
    publish();
  });
  qualityBox.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    look.quality = button.dataset.quality;
    publish();
  });

  const setOpen = (open) => {
    ui.settingsOpen = open;
    settingsEl.hidden = !open;
    if (open) {
      preview.avatar.dance(look.dance, true);
      preview.start();
      hairPictures.wake();
      closeButton.focus();
    } else {
      preview.stop();
      (ui.startOpen ? document.querySelector("#start-avatar") : openButton).focus();
    }
    syncMenuMusic();
  };
  openButton.addEventListener("click", () => setOpen(true));
  closeButton.addEventListener("click", () => setOpen(false));
  menuButton.addEventListener("click", () => {
    ui.startOpen = true;
    document.querySelector("#start-menu").hidden = false;
    document.body.classList.add("start-open");
    setOpen(false);
    document.querySelector("#start-play").focus();
  });
  backdrop.addEventListener("click", () => setOpen(false));
  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && ui.settingsOpen) setOpen(false);
  });
  publish();
  onFaceImageLoad(publish);

  function publish() {
    for (const [id] of accessoryButtons) {
      if (!accessoryOwned(id)) look[id] = false;
    }
    saveLook(look);
    preview.avatar.apply(look);
    avatar.apply(look);
    graphics.apply(look.quality);
    onSong(look.song);
    onLook();
    if (look.hairColor !== "rainbow") hairInput.value = look.hairColor;
    hairInput.disabled = !canUse("haircolor", "custom");
    hairInput.title = lockTitle("haircolor", "custom");
    hairBox.querySelectorAll(".swatch").forEach((button) => {
      const locked = colorLocked(button.dataset.color);
      button.disabled = locked;
      button.title = locked ? `${t("shop.locked")} · ${coinCount(priceOf(hairColorKey(button.dataset.color)))}` : "";
      button.setAttribute("aria-pressed", String(button.dataset.color === look.hairColor));
    });
    skinBox.querySelectorAll(".swatch").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.color === look.skinColor));
    });
    const paintFaceIcon = (icon, id, parts) => {
      const ctx = icon.getContext("2d");
      ctx.clearRect(0, 0, icon.width, icon.height);
      ctx.fillStyle = look.skinColor;
      ctx.fillRect(0, 0, icon.width, icon.height);
      drawFace(ctx, id, icon.width, icon.height, parts, { icon: true });
    };
    const outfitMaker = outfitMakerOwned();
    faceBox.querySelectorAll(".tile").forEach((button) => {
      const id = button.dataset.face;
      const custom = id === CUSTOM_FACE;
      button.disabled = custom ? false : !canUse("face", id);
      const lock = custom ? "" : lockTitle("face", id);
      button.title = lock ? `${button.dataset.label} · ${lock}` : button.dataset.label;
      button.setAttribute("aria-pressed", String(id === look.face));
      paintFaceIcon(button.querySelector("canvas"), id, look.faceParts);
    });
    const customFaceOn = look.face === CUSTOM_FACE;
    const faceParts = look.faceParts;
    faceMakerBox.querySelectorAll("[data-part]").forEach((button) => {
      const { part, value } = button.dataset;
      const chosen = part === "extras" ? faceParts.extras.includes(value) : faceParts[part] === value;
      button.setAttribute("aria-pressed", String(customFaceOn && chosen));
      const icon = button.querySelector("canvas");
      if (!icon) return;
      const preview = { ...faceParts, extras: [...faceParts.extras] };
      if (part === "extras") {
        preview.extras = preview.extras.includes(value) ? preview.extras : [...preview.extras, value];
      } else {
        preview[part] = value;
      }
      paintFaceIcon(icon, CUSTOM_FACE, preview);
    });
    outfitBox.querySelectorAll(".tile").forEach((button) => {
      const id = button.dataset.outfit;
      const custom = id === CUSTOM_OUTFIT;
      button.disabled = custom ? !outfitMaker : !canUse("outfit", id);
      const lock = custom ? lockTitle("extra", "outfitmaker") : lockTitle("outfit", id);
      button.title = lock ? `${button.dataset.label} · ${lock}` : button.dataset.label;
      button.setAttribute("aria-pressed", String(id === look.outfit));
      const icon = button.querySelector("canvas");
      drawOutfitPicture(icon.getContext("2d"), icon.width, icon.height, outfitFor(id, look.outfitParts), look.skinColor);
      if (custom) button.querySelector(".tile-price").textContent = outfitMaker ? "" : `🔒 ${coinCount(priceOf("extra:outfitmaker"))}`;
    });
    clothesBox.querySelectorAll(".tile").forEach((button) => {
      const item = clothesById(button.dataset.clothes);
      const owned = canUse("clothes", item.id);
      const lock = lockTitle("clothes", item.id);
      button.disabled = !owned;
      button.title = lock ? `${item.label} · ${lock}` : item.label;
      button.setAttribute("aria-pressed", String(look.clothes[item.slot] === item.id));
      const icon = button.querySelector("canvas");
      drawClothesPicture(icon.getContext("2d"), icon.width, icon.height, item, look.skinColor);
      button.querySelector(".tile-price").textContent = owned ? "" : `🔒 ${coinCount(priceOf(itemKey("clothes", item.id)))}`;
    });
    outfitMakerBox.hidden = !outfitMaker;
    outfitMakerNote.textContent = outfitMaker
      ? t("maker.outfitNote")
      : t("maker.outfitLocked").replace("{price}", coinCount(priceOf("extra:outfitmaker")));
    if (outfitMaker) {
      const customOutfitOn = look.outfit === CUSTOM_OUTFIT;
      const parts = look.outfitParts;
      outfitMakerBox.querySelectorAll("[data-part]").forEach((button) => {
        const { part, value } = button.dataset;
        const chosen = part === "decor" ? parts.decor.includes(value) : parts[part] === value;
        button.setAttribute("aria-pressed", String(customOutfitOn && chosen));
      });
      const layer = decorLayer.getContext("2d");
      outfitMakerBox.querySelectorAll(".decor-icon").forEach((icon) => {
        const ctx = icon.getContext("2d");
        paintPattern(ctx, icon.width, fabricPattern(parts.top));
        paintOverlay(layer, decorLayer.width, icon.closest("button").dataset.value);
        ctx.drawImage(decorLayer, 0, 0);
      });
      outfitMakerBox.querySelectorAll(".shoe-icon").forEach((icon) => {
        const ctx = icon.getContext("2d");
        const shoe = shoeFor({ shoe: icon.closest("button").dataset.value, shoes: fabricPattern(parts.shoes), shin: "skin" });
        drawShoePicture(ctx, icon.width, icon.height, shoe, (pattern) => pictureFill(ctx, pattern, look.skinColor));
      });
    }
    hairPictures.refresh(look);
    hairStyleBox.querySelectorAll(".tile").forEach((button) => {
      const id = button.dataset.value;
      const lock = lockTitle("hair", id);
      button.disabled = Boolean(lock);
      button.title = lock ? `${button.dataset.label} · ${lock}` : button.dataset.label;
      button.setAttribute("aria-pressed", String(id === look.hair));
      button.querySelector(".tile-price").textContent = lock ? `🔒 ${coinCount(priceOf(itemKey("hair", id)))}` : "";
    });
    for (const [box, value, kind] of [
      [bodyBox, look.body, null],
      [ageBox, look.age, null],
      [shapeBox, look.shape, null],
      [handsBox, look.hands, null],
      [necklaceBox, necklaceStyle(look.necklace), null],
      [heldBox, look.held, null],
      [danceBox, look.dance, "dance"],
      [songBox, look.song, "song"],
      [costumeBox, look.costume, "costume"],
    ]) {
      box.querySelectorAll("button").forEach((button) => {
        const locked = kind ? !canUse(kind, button.dataset.value) : false;
        button.disabled = locked;
        button.title = locked ? lockTitle(kind, button.dataset.value) : (button.dataset.label ?? "");
        button.setAttribute("aria-pressed", String(button.dataset.value === value));
      });
    }
    const bowOwned = canUse("extra", "bow");
    bowButton.disabled = !bowOwned;
    bowButton.title = bowOwned ? "" : lockTitle("extra", "bow");
    bowButton.setAttribute("aria-pressed", String(look.bow));
    bowButton.textContent = bowOwned ? (look.bow ? "Bow on" : "Bow off") : `${t("shop.bow")} · ${coinCount(priceOf("extra:bow"))}`;
    for (const [id, button, onKey, offKey] of accessoryButtons) {
      const owned = accessoryOwned(id);
      button.disabled = !owned;
      button.title = owned ? "" : lockTitle("extra", id);
      button.setAttribute("aria-pressed", String(Boolean(look[id])));
      button.textContent = owned
        ? t(look[id] ? onKey : offKey)
        : `${t("shop.locked")} · ${coinCount(priceOf(itemKey("extra", id)))}`;
    }
    policeButton.setAttribute("aria-pressed", String(look.police));
    policeButton.textContent = look.police ? t("studio.policeOn") : t("studio.policeOff");
    document.querySelectorAll("#quality button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.quality === look.quality));
    });
    qualityNote.textContent =
      look.quality === "high"
        ? "Bloom, glow, film grain, a vignette, and sharper shadows."
        : "No bloom, glow, grain, or vignette, and softer shadows. Use this if the game runs slowly.";
  }

  publishLook = publish;
}

function bindShop(onOwned) {
  const openButton = document.querySelector("#rewards-open");
  const shop = document.querySelector("#shop");
  const list = document.querySelector("#shop-list");
  const closeButton = document.querySelector("#shop-close");
  const backdrop = document.querySelector("#shop-backdrop");
  const status = document.querySelector("#shop-status");
  openButton.title = t("shop.open");
  backdrop.setAttribute("aria-label", t("shop.close"));

  for (const group of SHOP_GROUPS) {
    const heading = document.createElement("p");
    heading.className = "label";
    heading.textContent = t(group.titleKey);
    const grid = document.createElement("div");
    grid.className = "shop-grid";
    for (const item of group.items) {
      const card = document.createElement("article");
      card.className = "shop-item";
      const name = document.createElement("strong");
      name.textContent = item.label;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.item = item.key;
      button.dataset.label = item.label;
      button.addEventListener("click", () => {
        if (item.kind === "avatar" && isOwned(wallet, item.key)) {
          equipReward(item);
          paint(t("shop.wearing"));
          onOwned(item);
          return;
        }
        const result = tryBuy(wallet, item.key, coins);
        if (!result.ok) {
          paint(t("shop.broke"));
          return;
        }
        equipReward(result.item);
        paint(t("shop.unlocked"));
        onOwned(result.item);
      });
      if (item.kind === "face" || item.kind === "outfit" || item.kind === "hair" || item.kind === "avatar") {
        card.classList.add("is-pictured");
        card.title = item.label;
        card.append(shopMark(item), button);
      } else {
        card.append(shopMark(item), name, button);
      }
      grid.append(card);
    }
    list.append(heading);
    if (group.noteKey) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = t(group.noteKey);
      list.append(note);
    }
    list.append(grid);
  }

  const paint = (message) => {
    showCoins();
    status.textContent = message ?? t("shop.note");
    list.querySelectorAll("[data-item]").forEach((button) => {
      const key = button.dataset.item;
      const owned = isOwned(wallet, key);
      const cost = priceOf(key);
      const short = !owned && coins.coins < cost;
      const wearAvatar = owned && key.startsWith("avatar:");
      button.disabled = owned && !wearAvatar;
      button.classList.toggle("is-short", short);
      if (wearAvatar) button.textContent = t("shop.wear");
      else if (owned) button.textContent = t("shop.owned");
      else button.replaceChildren(`${t("shop.buy")} · ${cost}`, coinGlyph());
      const label = button.dataset.label;
      button.setAttribute(
        "aria-label",
        wearAvatar ? `${label}, ${t("shop.wear")}` : owned ? `${label}, ${t("shop.owned")}` : `${label}, ${t("shop.buy")} ${coinCount(cost)}`,
      );
      button.closest(".shop-item")?.classList.toggle("is-owned", owned);
    });
  };

  const setOpen = (open) => {
    shop.hidden = !open;
    if (open) {
      paint();
      hairPictures.wake();
      avatarPictures.wake();
      closeButton.focus();
    } else {
      openButton.focus();
    }
  };

  openButton.addEventListener("click", () => setOpen(true));
  closeButton.addEventListener("click", () => setOpen(false));
  backdrop.addEventListener("click", () => setOpen(false));
  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && !shop.hidden) setOpen(false);
  });
  paint();

  function equipReward(item) {
    if (item.kind === "avatar") {
      const face = look.face;
      Object.assign(look, item.look);
      look.face = face;
      look.clothes = { ...defaultClothes(), ...item.look.clothes };
    }
    else if (item.kind === "outfit") look.outfit = item.id;
    else if (item.kind === "face") look.face = item.id;
    else if (item.kind === "dance") look.dance = item.id;
    else if (item.kind === "hair") look.hair = item.id;
    else if (item.kind === "song") look.song = item.id;
    else if (item.kind === "costume") look.costume = item.id;
    else if (item.kind === "clothes") look.clothes = { ...look.clothes, [clothesById(item.id).slot]: item.id };
    else if (item.key === "extra:outfitmaker") look.outfit = CUSTOM_OUTFIT;
    else if (item.key === "extra:bow") look.bow = true;
    else if (item.key === "extra:rainbow") look.hairColor = "rainbow";
    else if (item.color) look.hairColor = item.color;
  }

  function shopMark(item) {
    if (item.kind === "avatar") {
      const picture = document.createElement("img");
      picture.className = "shop-avatar";
      picture.alt = "";
      avatarPictures.picture(item.id, picture);
      return picture;
    }
    if (item.kind === "hair") {
      const picture = document.createElement("img");
      picture.className = "shop-hair";
      picture.alt = "";
      hairPictures.picture(item.id, picture);
      return picture;
    }
    if (item.kind === "outfit") {
      const icon = document.createElement("canvas");
      icon.width = 96;
      icon.height = 112;
      icon.className = "shop-outfit";
      icon.setAttribute("aria-hidden", "true");
      drawOutfitPicture(icon.getContext("2d"), icon.width, icon.height, outfitFor(item.id), look.skinColor);
      return icon;
    }
    if (item.kind === "clothes") {
      const icon = document.createElement("canvas");
      icon.width = 96;
      icon.height = 112;
      icon.className = "shop-outfit";
      icon.setAttribute("aria-hidden", "true");
      drawClothesPicture(icon.getContext("2d"), icon.width, icon.height, clothesById(item.id), look.skinColor);
      return icon;
    }
    if (item.swatch) {
      const dots = document.createElement("span");
      dots.className = "dots";
      dots.setAttribute("aria-hidden", "true");
      for (const color of item.swatch) {
        const dot = document.createElement("span");
        dot.style.background = color;
        dots.append(dot);
      }
      return dots;
    }
    if (item.kind === "face") {
      const icon = document.createElement("canvas");
      icon.width = 112;
      icon.height = 92;
      icon.className = "shop-face";
      icon.setAttribute("aria-hidden", "true");
      const ctx = icon.getContext("2d");
      const id = item.id;
      const paint = () => {
        ctx.fillStyle = look.skinColor;
        ctx.fillRect(0, 0, icon.width, icon.height);
        drawFace(ctx, id, icon.width, icon.height, look.faceParts, { icon: true });
      };
      paint();
      if (!faceImageReady(id)) {
        const stop = onFaceImageLoad(() => {
          stop();
          paint();
        });
      }
      return icon;
    }
    const mark = document.createElement("span");
    mark.setAttribute("aria-hidden", "true");
    if (item.key === "extra:rainbow") {
      mark.className = "swatch rainbow shop-swatch";
      return mark;
    }
    if (item.color) {
      mark.className = "swatch shop-swatch";
      mark.style.background = item.color;
      return mark;
    }
    mark.className = "shop-emoji";
    if (item.key === "extra:bow") mark.textContent = "🎀";
    else if (item.kind === "dance") mark.textContent = "♪";
    else if (item.kind === "song") mark.textContent = "🎵";
    else if (item.kind === "costume") mark.textContent = costumeById(item.id).icon;
    else mark.textContent = item.icon ?? "✨";
    return mark;
  }
}

function bindTouch(player) {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (coarse) document.body.classList.add("show-touch");
  window.addEventListener("touchstart", () => document.body.classList.add("show-touch"), { passive: true });

  const stick = document.querySelector("#stick");
  const knob = document.querySelector("#stick-knob");
  const jump = document.querySelector("#jump");
  let pointerId = null;

  const move = (event) => {
    const rect = stick.getBoundingClientRect();
    const max = rect.width * 0.36;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(max, length);
    dx = (dx / length) * clamped;
    dy = (dy / length) * clamped;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (!ui.settingsOpen) player.setStick(dx / max, dy / max);
  };
  const end = (event) => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    knob.style.transform = "translate(0, 0)";
    player.setStick(0, 0);
  };
  stick.addEventListener("pointerdown", (event) => {
    pointerId = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    move(event);
  });
  stick.addEventListener("pointermove", (event) => {
    if (pointerId === event.pointerId) move(event);
  });
  stick.addEventListener("pointerup", end);
  stick.addEventListener("pointercancel", end);

  let jumpPointer = null;
  const endJump = (event) => {
    if (jumpPointer === null) return;
    if (event?.pointerId !== undefined && event.pointerId !== jumpPointer) return;
    jumpPointer = null;
    player.setJumpHeld(false);
  };
  jump.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (ui.settingsOpen) return;
    if (jumpPointer === null) {
      jumpPointer = event.pointerId;
      jump.setPointerCapture(event.pointerId);
    }
    player.setJumpHeld(true);
    player.requestJump();
  });
  jump.addEventListener("pointerup", endJump);
  jump.addEventListener("pointercancel", endJump);
  window.addEventListener("blur", () => endJump());

  const sprint = document.querySelector("#sprint");
  const sprintState = sprint.querySelector(".sprint-state");
  let sprintOn = false;
  const setSprintSwitch = (on) => {
    sprintOn = on;
    sprint.classList.toggle("on", sprintOn);
    sprint.setAttribute("aria-checked", String(sprintOn));
    sprint.setAttribute("aria-pressed", String(sprintOn));
    if (sprintState) {
      const key = sprintOn ? "hud.sprintOn" : "hud.sprintOff";
      sprintState.dataset.i18n = key;
      sprintState.textContent = t(key);
    }
    player.setSprinting(sprintOn);
  };
  sprint.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (ui.settingsOpen) return;
    setSprintSwitch(!sprintOn);
  });
  sprint.addEventListener("contextmenu", (event) => event.preventDefault());
}

/**
 * The blaster fires while you hold F or the touch blaster button, and once for a quick click on the
 * game (a longer press or a drag turns the camera instead).
 */
function bindShoot() {
  const view = document.querySelector("#view");
  const button = document.querySelector("#shoot");
  let key = false;
  let pressed = false;
  let tap = false;
  let down = null;
  window.addEventListener("keydown", (event) => {
    if (event.code === "KeyF" && !(event.target instanceof HTMLInputElement)) key = true;
  });
  window.addEventListener("keyup", (event) => {
    if (event.code === "KeyF") key = false;
  });
  window.addEventListener("blur", () => {
    key = false;
    pressed = false;
  });
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    pressed = true;
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointerup", () => {
    pressed = false;
  });
  button.addEventListener("pointercancel", () => {
    pressed = false;
  });
  view.addEventListener("pointerdown", (event) => {
    if (event.button === 0) down = { x: event.clientX, y: event.clientY, time: performance.now() };
  });
  view.addEventListener("pointerup", (event) => {
    if (down && performance.now() - down.time < 250 && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 8) tap = true;
    down = null;
  });
  return {
    /** True while the blaster should fire this frame. */
    take() {
      const wants = key || pressed || tap;
      tap = false;
      return wants;
    },
  };
}

function createGraphics(scene, camera, world) {
  const hemi = new HemisphericLight("hemi", new Vector3(0.15, 1, 0.2), scene);
  hemi.intensity = 0.6;
  hemi.diffuse = new Color3(1, 0.95, 0.92);
  // The lava below bounces warm light up into the undersides.
  hemi.groundColor = new Color3(0.85, 0.36, 0.2);

  const sun = new DirectionalLight("sun", new Vector3(-0.35, -1, 0.2), scene);
  sun.position.set(8, 18, -6);
  sun.intensity = 1.35;
  sun.diffuse = new Color3(1, 0.94, 0.86);
  sun.shadowMinZ = 0.2;
  sun.shadowMaxZ = 60;
  sun.orthoLeft = -16;
  sun.orthoRight = 16;
  sun.orthoTop = 16;
  sun.orthoBottom = -16;
  sun.autoCalcShadowZBounds = false;

  const shadow = new ShadowGenerator(1024, sun);
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = ShadowGenerator.QUALITY_LOW;
  // Shadows do not need a fresh map every frame to look steady, and skipping frames keeps the climb smooth.
  shadow.getShadowMap().refreshRate = 2;
  shadow.darkness = 0.3;
  shadow.bias = 0.012;
  shadow.normalBias = 0.025;

  const pipeline = new DefaultRenderingPipeline("default", true, scene, [camera]);
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  pipeline.bloomWeight = 0.36;
  pipeline.bloomThreshold = 0.74;
  pipeline.bloomScale = 0.5;
  pipeline.bloomKernel = 32;
  pipeline.sharpenEnabled = true;
  pipeline.depthOfFieldEnabled = false;
  pipeline.imageProcessingEnabled = true;
  const imaging = pipeline.imageProcessing;
  imaging.exposure = 1.04;
  imaging.contrast = 1.08;
  imaging.vignetteEnabled = true;
  imaging.vignetteWeight = 0.85;
  imaging.vignetteStretch = 0;
  imaging.vignetteColor = new Color4(0.16, 0.03, 0.07, 0);
  imaging.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
  pipeline.grainEnabled = true;
  pipeline.grain.animated = true;
  pipeline.grain.intensity = 9;

  const casters = (pad) => [pad.mesh, ...pad.hazards.flatMap((hazard) => hazard.meshes)];
  const sunWarm = sun.diffuse.clone();
  const sunCloud = new Color3(0.93, 0.96, 1);
  const vignetteWarm = imaging.vignetteColor.clone();
  const vignetteCloud = new Color4(0.5, 0.68, 0.88, 0);
  const vignetteHold = new Color4();

  return {
    sun,
    shadow,
    pipeline,
    addPad(pad) {
      for (const mesh of casters(pad)) shadow.addShadowCaster(mesh, true);
    },
    removePad(pad) {
      for (const mesh of casters(pad)) shadow.removeShadowCaster(mesh, true);
    },
    /** Disposed hazard meshes leave the shadow list on their own; only the new ones need adding. */
    addHazards(pad) {
      for (const hazard of pad.hazards) {
        for (const mesh of hazard.meshes) shadow.addShadowCaster(mesh, true);
      }
    },
    addStair(flight) {
      for (const mesh of flight.meshes) shadow.addShadowCaster(mesh, true);
    },
    removeStair(flight) {
      for (const mesh of flight.meshes) shadow.removeShadowCaster(mesh, true);
    },
    update(time, cover = 0) {
      // Bloom breathes a little with the lava, then settles brighter in the clouds.
      if (pipeline.bloomEnabled) {
        pipeline.bloomWeight = 0.34 + Math.sin(time * 1.3) * 0.04 * (1 - cover * 0.5) + cover * 0.05;
      }
      Color3.LerpToRef(sunWarm, sunCloud, cover, sun.diffuse);
      sun.intensity = 1.35 - cover * 0.08;
      Color4.LerpToRef(vignetteWarm, vignetteCloud, cover, vignetteHold);
      imaging.vignetteColor.copyFrom(vignetteHold);
      imaging.vignetteWeight = 0.85 - cover * 0.28;
      shadow.darkness = 0.3 - cover * 0.08;
    },
    apply(quality) {
      const high = quality !== "low";
      pipeline.bloomEnabled = high;
      pipeline.glowLayerEnabled = high;
      pipeline.sharpenEnabled = high;
      pipeline.grainEnabled = high;
      imaging.vignetteEnabled = high;
      pipeline.fxaaEnabled = true;
      shadow.mapSize = high ? 1024 : 512;
      // Changing the map size rebuilds it, so the skip has to be set again.
      shadow.getShadowMap().refreshRate = 2;
      shadow.filteringQuality = ShadowGenerator.QUALITY_LOW;
      if (high && pipeline.glowLayer) {
        pipeline.glowLayer.intensity = 0.5;
        pipeline.glowLayer.blurKernelSize = 16;
        for (const mesh of world.glowExcluded) pipeline.glowLayer.addExcludedMesh(mesh);
      }
      if (pipeline.sharpen) pipeline.sharpen.edgeAmount = high ? 0.18 : 0;
    },
  };
}

async function createEngine(canvas) {
  const options = {
    adaptToDeviceRatio: false,
    antialias: true,
    stencil: true,
    powerPreference: "high-performance",
  };
  try {
    const supported = await withTimeout(WebGPUEngine.IsSupportedAsync, 1500);
    if (supported) {
      const gpu = new WebGPUEngine(canvas, options);
      await withTimeout(gpu.initAsync(), 2000);
      gpu.enableOfflineSupport = false;
      return gpu;
    }
  } catch (error) {
    console.warn("WebGPU unavailable, using WebGL2", error);
  }
  const gl = new Engine(canvas, true, options);
  gl.enableOfflineSupport = false;
  return gl;
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("WebGPU probe timed out")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function fit(engine) {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
  engine.setHardwareScalingLevel(1 / ratio);
  engine.resize();
}

function hintCopy() {
  const coarse = window.matchMedia("(pointer: coarse)").matches || document.body.classList.contains("show-touch");
  return coarse ? t("hint.touch") : t("hint.keys");
}
