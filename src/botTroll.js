import { Color3, Color4, DynamicTexture, Material, MeshBuilder, ParticleSystem, StandardMaterial, Vector3 } from "@babylonjs/core";
import { createCollapse } from "./collapse.js";
import { refundCoins, spendCoins } from "./coins.js";
import { t } from "./i18n.js";

/** What each troll costs. A checkpoint pays 5, so a fling is one checkpoint and a kill is three. */
export const TROLLS = [
  { id: "fling", price: 5, icon: "🌀", label: () => t("trolls.fling") },
  { id: "explode", price: 10, icon: "💥", label: () => t("trolls.explode") },
  { id: "kill", price: 15, icon: "💫", label: () => t("trolls.kill") },
];
const TROLL_ME_KEY = "asmr-squishy-obby:trollMe";
const GRAVITY = 22;
const FLING_SECONDS = 1.9;
const FLING_HEIGHT = 6;
/** Explode: in the air this long, then out of sight this long before it pops back. */
const BLAST_SECONDS = 1.4;
const BLAST_GONE = 1.6;
/** Kill: in pieces this long (they tumble, settle, and fade), then a poof and back on its pad. */
const PIECES_SECONDS = 3.2;
/** How long you're in pieces before you're back on your checkpoint. */
const SELF_PIECES_SECONDS = 2.1;
/** How often the open list or full-screen view catches up with who's here, coins, and timers. */
const REFRESH_SECONDS = 0.25;
/** Full-screen spectate camera: how far back and how high it orbits the watched player, and how fast it catches up. */
const CAM_DIST = 6.2;
const CAM_HEIGHT = 3.1;
const CAM_LOOK_UP = 1.25;
const CAM_FOLLOW = 7.5;
/** How long an online target can disappear (lag, or hiding after a Kill) before the view closes. */
const LOST_GRACE = 3.6;
/** Occasional bot prank on you: wait this long (seconds) between pranks, and only from a bot this close. */
const BOT_PRANK_MIN = 75;
const BOT_PRANK_MAX = 135;
const BOT_PRANK_REACH = 14;
/** Don't let a bot prank you right after you touch a new checkpoint. */
const CHECKPOINT_GRACE = 10;
/** How long to wait before trying again when a bot wanted to prank you, but you weren't ready. */
const BOT_PRANK_RETRY = 8;
const PUFF_SECONDS = 0.5;
const PUFF_COLORS = {
  boom: [new Color3(1, 0.62, 0.3), new Color4(1, 0.85, 0.35, 1), new Color4(1, 0.45, 0.3, 1)],
  poof: [new Color3(1, 0.8, 0.92), new Color4(1, 1, 1, 1), new Color4(1, 0.7, 0.86, 1)],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (low, high) => low + Math.random() * (high - low);
const topOf = (pad) => pad.mesh.position.y + (pad.thickness ?? 0) + 0.02;
const reactions = {
  fling: () => [t("trolls.say.hey"), t("trolls.say.wheee"), t("trolls.say.who")],
  explode: () => [t("trolls.say.boom"), t("trolls.say.hair"), t("trolls.say.notAgain")],
  kill: () => [t("trolls.say.ouch"), t("trolls.say.pieces"), t("trolls.say.notAgain")],
};
const pranks = {
  fling: () => [t("trolls.prank.gotcha"), t("trolls.prank.fly"), t("trolls.prank.hehe")],
  explode: () => [t("trolls.prank.gotcha"), t("trolls.prank.boom"), t("trolls.prank.hehe")],
  kill: () => [t("trolls.prank.gotcha"), t("trolls.prank.pieces"), t("trolls.prank.hehe")],
};
const comebacks = () => [t("trolls.say.back"), t("trolls.say.cantStop")];
const youDid = {
  fling: () => t("trolls.didFling"),
  explode: () => t("trolls.didExplode"),
  kill: () => t("trolls.didKill"),
};
const theyDid = {
  fling: () => t("trolls.gotFling"),
  explode: () => t("trolls.gotExplode"),
  kill: () => t("trolls.gotKill"),
};

/**
 * The Trolls button, list panel, and full-screen live troll view.
 * Pick a bot or online player near you to watch them full screen with big Fling, Explode, and Kill
 * buttons along the bottom. A bot's troll plays out here through `runner.troll`; an online player's
 * game puts it on them (online.js), and you get your coins back if it doesn't land.
 * Now and then a bot near you pranks you for free when you're standing on a steady pad and have
 * "Let other players troll me" turned on.
 * `self` connects to your avatar: `ready()`, `steady()`, `checkpoint()`, `foot()`,
 * `knock(x, y, z, seconds)`, `avatar`, and `respawn()`.
 */
export function bindTrolls(scene, { course, bots, online, social, coins, audio, onCoins, notify, canTroll, menuOpen, self }) {
  const panel = document.querySelector("#trolls");
  const openButton = document.querySelector("#trolls-open");
  const closeButton = document.querySelector("#trolls-close");
  const list = document.querySelector("#trolls-list");
  const empty = document.querySelector("#trolls-empty");
  const where = document.querySelector("#trolls-where");
  const view = document.querySelector("#troll-view");
  const viewPhoto = document.querySelector("#troll-view-photo");
  const viewName = document.querySelector("#troll-view-name");
  const viewStatus = document.querySelector("#troll-view-status");
  const viewCoins = document.querySelector("#troll-view-coins");
  const viewBack = document.querySelector("#troll-view-back");
  const viewActions = document.querySelector("#troll-view-actions");
  const trollMeButtons = [...document.querySelectorAll("[data-troll-me]")];
  const effects = createEffects(scene);
  const collapse = createCollapse(scene);
  // Seconds left in pieces after a Kill, before you're back on your checkpoint.
  let selfDown = 0;
  // Who the full-screen view is watching right now: { key, name, picture, lastAt, camPos, camLook, angle, lostFor }.
  let watching = null;
  let savedCamera = null;
  const rows = new Map();
  // Online trolls waiting to hear whether they landed, by peer: what was paid.
  const waiting = new Map();
  let refreshIn = 0;
  let trollMe = loadTrollMe();
  // Occasional bot prank timer and post-checkpoint grace.
  let prankIn = between(BOT_PRANK_MIN, BOT_PRANK_MAX);
  let checkpointGrace = 0;
  let lastCheckpoint = self.checkpoint?.() ?? 0;

  const setTrollMe = (on) => {
    trollMe = on;
    for (const button of trollMeButtons) button.setAttribute("aria-pressed", String((button.dataset.trollMe === "on") === on));
    online.setTrollable(on && canTroll());
    try {
      localStorage.setItem(TROLL_ME_KEY, on ? "on" : "off");
    } catch {
      // Private mode: the choice just won't persist.
    }
  };
  for (const button of trollMeButtons) button.addEventListener("click", () => setTrollMe(button.dataset.trollMe === "on"));
  setTrollMe(trollMe);
  openButton.hidden = !canTroll();

  const actionButtons = TROLLS.map((troll) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.kind = troll.id;
    const icon = document.createElement("span");
    icon.className = "troll-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = troll.icon;
    const label = document.createElement("span");
    label.className = "troll-label";
    label.textContent = troll.label();
    const price = document.createElement("span");
    price.className = "troll-price";
    price.textContent = String(troll.price);
    button.append(icon, label, price);
    button.addEventListener("click", () => {
      if (!watching) return;
      const now = targets().find((each) => each.key === watching.key);
      if (now) trollTarget(now, troll);
    });
    viewActions.append(button);
    return { button, label, troll };
  });

  const setOpen = (open) => {
    if (open && !canTroll()) return;
    if (open === !panel.hidden) return;
    panel.hidden = !open;
    openButton.setAttribute("aria-expanded", String(open));
    if (open) {
      const players = document.querySelector("#players");
      if (!players.hidden) document.querySelector("#players-close").click();
      renderList();
      closeButton.focus();
    } else if (panel.contains(document.activeElement)) {
      document.querySelector("#view").focus();
    }
  };

  function startWatching(target) {
    const at = positionOf(target);
    if (!at) return;
    setOpen(false);
    const camera = scene.activeCamera;
    if (camera && !savedCamera) {
      savedCamera = {
        position: camera.position.clone(),
        target: camera.getTarget().clone(),
      };
    }
    // Start the view from the side facing the target slightly from in front, or from behind your direction.
    const facing = target.runner ? target.runner.pose.facing : Math.atan2(at.x - self.foot().x, at.z - self.foot().z) + Math.PI;
    const angle = facing + 0.45;
    const lastAt = new Vector3(at.x, at.y, at.z);
    const camLook = new Vector3(at.x, at.y + CAM_LOOK_UP, at.z);
    const camPos = new Vector3(
      at.x + Math.sin(angle) * CAM_DIST,
      at.y + CAM_HEIGHT,
      at.z + Math.cos(angle) * CAM_DIST,
    );
    watching = { key: target.key, name: target.name, picture: null, lastAt, camPos, camLook, angle, lostFor: 0 };
    view.hidden = false;
    document.body.classList.add("troll-watching");
    renderView();
    viewBack.focus();
  }

  function stopWatching(message = null) {
    if (!watching) return;
    watching = null;
    view.hidden = true;
    document.body.classList.remove("troll-watching");
    const camera = scene.activeCamera;
    if (camera && savedCamera) {
      camera.position.copyFrom(savedCamera.position);
      camera.setTarget(savedCamera.target);
    }
    savedCamera = null;
    if (view.contains(document.activeElement)) document.querySelector("#view").focus();
    if (message) notify(message);
  }

  openButton.addEventListener("click", () => setOpen(panel.hidden));
  closeButton.addEventListener("click", () => setOpen(false));
  viewBack.addEventListener("click", () => stopWatching());
  document.querySelector("#players-open").addEventListener("click", () => setOpen(false));
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      if (watching) {
        event.preventDefault();
        event.stopImmediatePropagation();
        stopWatching();
      } else if (!panel.hidden) {
        event.preventDefault();
        setOpen(false);
      }
    },
    true,
  );
  // Stop game hotkeys (like Enter for chat or E for actions) leaking while watching or browsing Trolls.
  window.addEventListener(
    "keydown",
    (event) => {
      if (!watching && panel.hidden) return;
      if (event.key === "Escape" || event.key === "Tab") return;
      if (event.target instanceof Element && event.target.closest("button") && (event.key === "Enter" || event.key === " ")) return;
      if (event.code === "Space" || event.code.startsWith("Arrow") || event.code.startsWith("Key") || event.key === "Enter") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  online.listenTrolls({
    onTrolled({ name, kind }) {
      if (!trollMe || !canTroll() || selfDown > 0 || !self.ready()) return false;
      if (watching) stopWatching();
      trollYou(kind);
      notify(theyDid[kind]().replace("{name}", name));
      return true;
    },
    onAnswer({ peerId, name, kind, ok }) {
      const paid = waiting.get(peerId);
      waiting.delete(peerId);
      if (ok) {
        notify(youDid[kind]().replace("{name}", name));
      } else {
        if (paid) {
          refundCoins(coins, paid);
          onCoins();
        }
        notify(t("trolls.missed").replace("{name}", name));
      }
      if (!panel.hidden) renderList();
      if (watching) renderView();
    },
    onDown(figure) {
      collapse.burst(figure.avatar, figure.avatar.root.position.y);
      audio.blip("oof");
    },
  });

  /** Bots playing next to you, then the online players in the room, each by name. */
  function targets() {
    const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    const near = bots.count
      ? bots.runners
          .filter((runner) => runner.shown && !runner.jailed && !runner.away)
          .map((runner) => ({ key: `bot:${runner.regular.id}`, id: runner.regular.id, name: runner.regular.name, runner }))
          .sort(byName)
      : [];
    const people = online
      .players()
      .map((player) => ({ key: `peer:${player.peerId}`, id: player.id, name: player.name, player }))
      .sort(byName);
    return [...near, ...people];
  }

  /** Where a target's feet are right now, or null if not drawn. */
  function positionOf(target) {
    if (target.runner) {
      if (!target.runner.shown && !target.runner.trolled) return null;
      return target.runner.pose;
    }
    return online.positionOf(target.player.peerId);
  }

  /** Why a target can't even be opened in the view right now, or null when you can watch them. */
  function unwatchable(target) {
    if (!canTroll()) return t("trolls.statusCourse");
    if (target.runner) {
      if (!target.runner.shown && !target.runner.trolled) return t("trolls.statusFar");
      return null;
    }
    if (target.player.away) return t("players.inMenu");
    if (!target.player.shown) return t("trolls.statusFar");
    return null;
  }

  /** Why a troll button can't be fired at this target right now, or null when it can. */
  function blocked(target) {
    if (!canTroll()) return t("trolls.statusCourse");
    const { runner, player } = target;
    if (runner) {
      if (runner.trolled) return t("trolls.statusTrolled");
      if (!runner.shown) return t("trolls.statusFar");
      return null;
    }
    if (player.away) return t("players.inMenu");
    if (!player.trollable) return t("trolls.statusOff");
    if (player.trolling) return t("trolls.statusSending");
    if (!player.shown) return t("trolls.statusFar");
    if (player.trollWait > 0) return t("trolls.statusWait").replace("{n}", String(Math.ceil(player.trollWait)));
    return null;
  }

  function fillPhoto(slot, id, isBot) {
    const picture = social.photo(id);
    slot.replaceChildren();
    if (picture) {
      const img = document.createElement("img");
      img.src = picture;
      img.alt = "";
      img.width = 44;
      img.height = 44;
      slot.append(img);
    } else {
      slot.textContent = isBot ? "🤖" : "🙂";
    }
    return picture;
  }

  function makeRow(target) {
    const item = document.createElement("li");
    item.className = "troll-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "troll-pick";
    const photo = document.createElement("span");
    photo.className = "troll-photo";
    photo.setAttribute("aria-hidden", "true");
    const who = document.createElement("span");
    who.className = "player-who";
    const name = document.createElement("strong");
    const status = document.createElement("small");
    who.append(name, status);
    const go = document.createElement("span");
    go.className = "troll-pick-go";
    go.textContent = t("trolls.watch");
    button.append(photo, who, go);
    button.addEventListener("click", () => {
      const now = targets().find((each) => each.key === target.key);
      if (now && !unwatchable(now)) startWatching(now);
    });
    item.append(button);
    return { item, button, photo, name, status, go, picture: null };
  }

  function renderList() {
    const all = targets();
    const keep = new Set(all.map((target) => target.key));
    for (const [key, row] of rows) {
      if (keep.has(key)) continue;
      row.item.remove();
      rows.delete(key);
    }
    all.forEach((target, index) => {
      let row = rows.get(target.key);
      if (!row) {
        row = makeRow(target);
        rows.set(target.key, row);
      }
      if (list.children[index] !== row.item) list.insertBefore(row.item, list.children[index] ?? null);
      row.name.textContent = target.name;
      const reason = unwatchable(target) ?? (target.player && !target.player.trollable ? t("trolls.statusOff") : null) ?? blocked(target);
      const locked = Boolean(unwatchable(target));
      row.status.textContent = reason ?? t(target.runner ? "trolls.statusBot" : "trolls.statusOnline");
      row.item.classList.toggle("is-blocked", locked);
      row.button.disabled = locked;
      row.go.textContent = t("trolls.watch");
      const picture = social.photo(target.id);
      if (picture !== row.picture) row.picture = fillPhoto(row.photo, target.id, Boolean(target.runner));
    });
    empty.hidden = all.length > 0;
    where.hidden = canTroll();
  }

  function renderView() {
    if (!watching) return;
    const target = targets().find((each) => each.key === watching.key);
    viewCoins.textContent = String(coins.coins);
    viewName.textContent = target?.name ?? watching.name;
    const reason = target ? blocked(target) : t("trolls.statusTrolled");
    viewStatus.textContent = reason ?? t(target?.runner ? "trolls.statusBot" : "trolls.statusOnline");
    if (target) {
      watching.name = target.name;
      const picture = social.photo(target.id);
      if (picture !== watching.picture) watching.picture = fillPhoto(viewPhoto, target.id, Boolean(target.runner));
    }
    for (const { button, label, troll } of actionButtons) {
      label.textContent = troll.label();
      const broke = coins.coins < troll.price;
      button.disabled = Boolean(reason);
      button.classList.toggle("is-broke", broke);
      button.setAttribute("aria-disabled", String(Boolean(reason) || broke));
      button.setAttribute(
        "aria-label",
        t("trolls.buttonLabel").replace("{troll}", troll.label()).replace("{name}", watching.name).replace("{n}", String(troll.price)),
      );
    }
  }

  function trollTarget(target, troll) {
    if (!canTroll()) {
      notify(t("trolls.statusCourse"));
      return;
    }
    if (blocked(target)) return;
    if (coins.coins < troll.price) {
      notify(t("trolls.broke").replace("{troll}", troll.label()).replace("{n}", String(troll.price)));
      audio.blip("thump");
      return;
    }
    if (target.runner) {
      const act = botAct(troll.id, target.runner);
      if (!target.runner.troll(act)) return;
      spendCoins(coins, troll.price);
      onCoins();
      act.start();
      notify(youDid[troll.id]().replace("{name}", target.name));
    } else {
      const { peerId } = target.player;
      if (!online.troll(peerId, troll.id)) {
        notify(t("trolls.cantNow").replace("{name}", target.name));
        return;
      }
      spendCoins(coins, troll.price);
      onCoins();
      waiting.set(peerId, troll.price);
      notify(t("trolls.sending").replace("{name}", target.name));
    }
    renderView();
    if (!panel.hidden) renderList();
  }

  /** Keeps the full-screen camera locked on the watched player, or closes if they leave. */
  function tickWatching(dt) {
    if (!watching) return;
    if (!canTroll() || menuOpen()) {
      stopWatching();
      return;
    }
    const target = targets().find((each) => each.key === watching.key);
    const at = target ? positionOf(target) : null;
    if (at) {
      watching.lastAt.set(at.x, at.y, at.z);
      watching.lostFor = 0;
    } else {
      // Allow a brief gap while an online target collapses into pieces and respawns.
      watching.lostFor += dt;
      if (!target || target.player?.away || watching.lostFor > LOST_GRACE) {
        stopWatching(t("trolls.left").replace("{name}", watching.name));
        return;
      }
    }
    const camera = scene.activeCamera;
    if (!camera) return;
    // Gently pull back a touch when a bot flies high, so the whole arc stays in frame.
    const lift = target?.runner?.trolled && target.runner.pose.airborne ? 1.8 : 0;
    const dist = CAM_DIST + lift * 0.9;
    const wantLookX = watching.lastAt.x;
    const wantLookY = watching.lastAt.y + CAM_LOOK_UP;
    const wantLookZ = watching.lastAt.z;
    const wantPosX = watching.lastAt.x + Math.sin(watching.angle) * dist;
    const wantPosY = watching.lastAt.y + CAM_HEIGHT + lift * 0.4;
    const wantPosZ = watching.lastAt.z + Math.cos(watching.angle) * dist;
    const blend = 1 - Math.exp(-CAM_FOLLOW * dt);
    watching.camLook.x += (wantLookX - watching.camLook.x) * blend;
    watching.camLook.y += (wantLookY - watching.camLook.y) * blend;
    watching.camLook.z += (wantLookZ - watching.camLook.z) * blend;
    watching.camPos.x += (wantPosX - watching.camPos.x) * blend;
    watching.camPos.y += (wantPosY - watching.camPos.y) * blend;
    watching.camPos.z += (wantPosZ - watching.camPos.z) * blend;
    camera.position.copyFrom(watching.camPos);
    camera.setTarget(watching.camLook);
  }

  /** Now and then a bot near you pranks you for free, when you're on a steady pad and opted in. */
  function tickBotPranks(dt) {
    const cp = self.checkpoint?.() ?? lastCheckpoint;
    if (cp !== lastCheckpoint) {
      lastCheckpoint = cp;
      checkpointGrace = CHECKPOINT_GRACE;
    }
    if (checkpointGrace > 0) checkpointGrace = Math.max(0, checkpointGrace - dt);
    if (!trollMe || !canTroll() || !bots.count) return;
    prankIn -= dt;
    if (prankIn > 0) return;
    if (!triggerBotPrank()) {
      prankIn = BOT_PRANK_RETRY;
      return;
    }
    prankIn = between(BOT_PRANK_MIN, BOT_PRANK_MAX);
  }

  /** Picks a nearby drawn bot to prank you right now. Returns true if it landed. */
  function triggerBotPrank(kind = null, force = false) {
    if (!trollMe || selfDown > 0 || watching || !panel.hidden) return false;
    if (!self.ready()) return false;
    if (!force && (checkpointGrace > 0 || !self.steady())) return false;
    const you = self.foot();
    const nearby = bots.runners.filter((runner) => {
      if (!runner.shown || runner.trolled || runner.jailed || runner.away) return false;
      const dx = runner.pose.x - you.x;
      const dy = runner.pose.y - you.y;
      const dz = runner.pose.z - you.z;
      return Math.hypot(dx, dz) <= BOT_PRANK_REACH && Math.abs(dy) <= 6;
    });
    if (!nearby.length) return false;
    const runner = pick(nearby);
    const chosen = kind ?? pick(["fling", "explode", "kill"]);
    trollYou(chosen);
    notify(theyDid[chosen]().replace("{name}", runner.regular.name));
    runner.say(pick(pranks[chosen]()));
    return true;
  }

  /** A bot says something about it after a beat, in its bubble and the chat log. */
  function react(runner, lines, delay) {
    setTimeout(() => {
      if (runner.friend) runner.say(pick(lines));
    }, delay * 1000);
  }

  /** Somewhere on `pad` to stand, a little off its middle. */
  function spotOn(pad) {
    const reach = Math.min(1.2, (pad.walkRadius ?? 1) * 0.4);
    const angle = Math.random() * Math.PI * 2;
    return { x: pad.mesh.position.x + Math.sin(angle) * reach, y: topOf(pad), z: pad.mesh.position.z + Math.cos(angle) * reach };
  }

  /** A pad near `pad` to land a fling on: one of the two either side, or the same one. */
  function landingNear(pad) {
    const near = course.pads.filter((each) => !each.removed && each !== pad && Math.abs(each.index - pad.index) <= 2);
    return near.length ? pick(near) : pad;
  }

  function botAct(kind, runner) {
    if (kind === "fling") return flingAct(runner);
    if (kind === "explode") return explodeAct(runner);
    return fallApartAct(runner);
  }

  /** Up in a big tumbling arc and down on a pad nearby, then it carries on. */
  function flingAct(runner) {
    const { pose } = runner;
    const from = { x: pose.x, y: pose.y, z: pose.z };
    let target = null;
    let land = null;
    let time = 0;
    const turn = Math.random() < 0.5 ? -1 : 1;
    const act = {
      pad: null,
      pitch: 0,
      roll: 0,
      start() {
        audio.blip("pew");
        react(runner, reactions.fling(), 0.25);
      },
      tick(dt, pose, pad) {
        if (!target) {
          target = landingNear(pad);
          land = spotOn(target);
          act.pad = target;
        }
        time += dt;
        const p = Math.min(1, time / FLING_SECONDS);
        const toY = topOf(target);
        pose.x = from.x + (land.x - from.x) * p;
        pose.z = from.z + (land.z - from.z) * p;
        pose.y = from.y + (toY - from.y) * p + 4 * FLING_HEIGHT * p * (1 - p);
        if (Math.hypot(land.x - from.x, land.z - from.z) > 0.2) pose.facing = Math.atan2(land.x - from.x, land.z - from.z);
        pose.airborne = p < 1;
        act.pitch = turn * p * Math.PI * 4;
        act.roll = Math.sin(p * Math.PI * 3) * 0.5;
        if (p < 1) return true;
        target.kick?.(0.6);
        if (runner.shown) audio.blip("thump");
        return false;
      },
      pose(avatar) {
        tip(avatar, act.pitch, act.roll, 0.5);
      },
    };
    return act;
  }

  /** Boom, a puff, blasted off spinning, out of sight for a moment, then back on its pad. */
  function explodeAct(runner) {
    const { pose } = runner;
    const you = self.foot();
    let away = { x: pose.x - you.x, z: pose.z - you.z };
    const length = Math.hypot(away.x, away.z);
    if (length < 0.3) {
      const angle = Math.random() * Math.PI * 2;
      away = { x: Math.sin(angle), z: Math.cos(angle) };
    } else away = { x: away.x / length, z: away.z / length };
    const velocity = { x: away.x * 7, y: 10, z: away.z * 7 };
    let time = 0;
    let gone = false;
    const act = {
      hidden: false,
      pitch: 0,
      roll: 0,
      start() {
        audio.boom();
        effects.puff(pose.x, pose.y + 0.8, pose.z, "boom", 2.8);
        react(runner, reactions.explode(), 0.3);
      },
      tick(dt, pose, pad) {
        time += dt;
        if (time < BLAST_SECONDS) {
          velocity.y -= GRAVITY * dt;
          pose.x += velocity.x * dt;
          pose.y += velocity.y * dt;
          pose.z += velocity.z * dt;
          pose.airborne = true;
          act.pitch = -time * 14;
          act.roll = time * 9;
          return true;
        }
        if (!gone) {
          gone = true;
          act.hidden = true;
          effects.puff(pose.x, pose.y + 0.6, pose.z, "poof", 1.4);
          // Waits out of sight where it'll pop back, so the camera eases smoothly there.
          const spot = spotOn(pad);
          pose.x = spot.x;
          pose.y = spot.y;
          pose.z = spot.z;
        }
        if (time < BLAST_SECONDS + BLAST_GONE) return true;
        comeBack(runner, pose, pad, pose);
        act.hidden = false;
        act.pitch = 0;
        act.roll = 0;
        return false;
      },
      pose(avatar) {
        tip(avatar, act.pitch, act.roll, 0.5);
      },
    };
    return act;
  }

  /** Falls to bits where it stands. The pieces tumble and fade, then it pops back on its pad. */
  function fallApartAct(runner) {
    let time = 0;
    let floor = 0;
    let broken = false;
    const act = {
      hidden: false,
      start() {
        audio.blip("oof");
        react(runner, reactions.kill(), 0.5);
      },
      tick(dt, pose, pad) {
        time += dt;
        floor = topOf(pad);
        pose.y = floor;
        // Not drawn this frame after all: it just goes, without pieces.
        if (!broken && time > 0.25) {
          broken = true;
          act.hidden = true;
        }
        if (time < PIECES_SECONDS) return true;
        comeBack(runner, pose, pad);
        act.hidden = false;
        return false;
      },
      pose(avatar) {
        if (broken) return;
        broken = true;
        act.hidden = true;
        collapse.burst(avatar, floor);
      },
    };
    return act;
  }

  /** Back on its pad (at `spot`, or anywhere on it) with a little poof and something to say about it. */
  function comeBack(runner, pose, pad, spot = spotOn(pad)) {
    pose.x = spot.x;
    pose.y = spot.y;
    pose.z = spot.z;
    effects.puff(spot.x, spot.y + 0.6, spot.z, "poof", 1.2);
    if (runner.built) audio.blip("ding");
    if (Math.random() < 0.8) react(runner, comebacks(), 0.2);
  }

  /** Another player or a bot trolled you. */
  function trollYou(kind) {
    const foot = self.foot();
    const angle = Math.random() * Math.PI * 2;
    if (kind === "fling") {
      audio.blip("pew");
      self.knock(Math.sin(angle) * 6, 14, Math.cos(angle) * 6, 0.9);
    } else if (kind === "explode") {
      audio.boom();
      effects.puff(foot.x, foot.y + 0.8, foot.z, "boom", 2.8);
      self.knock(Math.sin(angle) * 7.5, 15, Math.cos(angle) * 7.5, 1.1);
    } else {
      self.avatar.stopDance();
      audio.setWalking(false);
      audio.blip("oof");
      collapse.burst(self.avatar, foot.y);
      online.fellDown();
      selfDown = SELF_PIECES_SECONDS;
    }
  }

  /** In pieces: your avatar stays hidden, then you're back on your checkpoint with a little poof. */
  function tickSelfDown(dt) {
    if (selfDown <= 0) return;
    selfDown -= dt;
    if (selfDown > 0) {
      self.avatar.root.setEnabled(false);
      return;
    }
    self.avatar.root.setEnabled(true);
    self.respawn();
    const back = self.avatar.root.position;
    effects.puff(back.x, back.y + 0.6, back.z, "poof", 1.2);
    audio.blip("ding");
  }

  let lastAllowed = null;
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 1 / 30);
    const allowed = canTroll();
    if (allowed !== lastAllowed) {
      lastAllowed = allowed;
      openButton.hidden = !allowed;
      online.setTrollable(trollMe && allowed);
      if (!allowed) {
        setOpen(false);
        stopWatching();
      }
    }
    effects.update(dt);
    collapse.update(dt);
    tickSelfDown(dt);
    tickBotPranks(dt);
    tickWatching(dt);
    if (panel.hidden && !watching) return;
    if (menuOpen()) {
      setOpen(false);
      stopWatching();
      return;
    }
    refreshIn -= dt;
    if (refreshIn > 0) return;
    refreshIn = REFRESH_SECONDS;
    if (!panel.hidden) renderList();
    if (watching) renderView();
  });

  return {
    get open() {
      return !panel.hidden;
    },
    get watching() {
      return watching !== null;
    },
    /** The list is open, the full-screen view is up, or you're in pieces: your avatar shouldn't move. */
    get holding() {
      return !panel.hidden || watching !== null || selfDown > 0;
    },
  };
}

function loadTrollMe() {
  try {
    return localStorage.getItem(TROLL_ME_KEY) !== "off";
  } catch {
    return true;
  }
}

/**
 * Tips a drawn avatar by `pitch` and `roll` round a point `pivot` of the way up its body (0 is the feet,
 * 0.5 its middle). Babylon turns roll, then pitch, then yaw.
 */
function tip(avatar, pitch, roll, pivot) {
  const root = avatar.root;
  root.rotation.x = pitch;
  root.rotation.z = roll;
  const h = avatar.height * pivot;
  const rolledX = -h * Math.sin(roll);
  const rolledY = h * Math.cos(roll);
  const y = rolledY * Math.cos(pitch);
  const z = rolledY * Math.sin(pitch);
  const yaw = root.rotation.y;
  root.position.x -= rolledX * Math.cos(yaw) + z * Math.sin(yaw);
  root.position.y += h - y;
  root.position.z -= -rolledX * Math.sin(yaw) + z * Math.cos(yaw);
}

/** Puffs for booms and poofs. */
function createEffects(scene) {
  const live = [];
  const pool = [];
  const bursts = {};
  for (const [kind, [, color1, color2]] of Object.entries(PUFF_COLORS)) bursts[kind] = createBurst(scene, kind, color1, color2);

  function puffMesh() {
    const spare = pool.pop();
    if (spare) return spare;
    const mesh = MeshBuilder.CreateSphere("trollPuff", { diameter: 1, segments: 12 }, scene);
    mesh.isPickable = false;
    const material = new StandardMaterial("trollPuffMat", scene);
    material.specularColor = Color3.Black();
    material.disableLighting = true;
    material.fogEnabled = false;
    material.backFaceCulling = false;
    material.disableDepthWrite = true;
    material.transparencyMode = Material.MATERIAL_ALPHABLEND;
    mesh.material = material;
    return mesh;
  }

  return {
    /** A puff of `kind` ("boom" or "poof") `size` meters across at its biggest. */
    puff(x, y, z, kind, size) {
      const mesh = puffMesh();
      mesh.material.emissiveColor = PUFF_COLORS[kind][0];
      mesh.position.set(x, y, z);
      mesh.scaling.setAll(0.2);
      mesh.setEnabled(true);
      live.push({ mesh, size, time: 0 });
      const burst = bursts[kind];
      burst.emitter.set(x, y, z);
      burst.system.manualEmitCount = kind === "boom" ? 70 : 40;
      if (!burst.system.isStarted()) burst.system.start();
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i -= 1) {
        const puff = live[i];
        puff.time += dt;
        const u = Math.min(1, puff.time / PUFF_SECONDS);
        const spread = 1 - (1 - u) ** 2;
        puff.mesh.scaling.setAll(0.2 + spread * puff.size);
        puff.mesh.material.alpha = 0.9 * (1 - u);
        if (u < 1) continue;
        puff.mesh.setEnabled(false);
        live.splice(i, 1);
        pool.push(puff.mesh);
      }
    },
  };
}

function createBurst(scene, kind, color1, color2) {
  const texture = new DynamicTexture(`trollBurstTex-${kind}`, { width: 64, height: 64 }, scene, false);
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.7)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  texture.update();
  texture.hasAlpha = true;
  const emitter = new Vector3();
  const system = new ParticleSystem(`trollBurst-${kind}`, 120, scene);
  system.particleTexture = texture;
  system.emitter = emitter;
  system.emitRate = 0;
  system.manualEmitCount = 0;
  system.minEmitBox = new Vector3(-0.2, -0.1, -0.2);
  system.maxEmitBox = new Vector3(0.2, 0.3, 0.2);
  system.color1 = color1;
  system.color2 = color2;
  system.colorDead = new Color4(color2.r, color2.g, color2.b, 0);
  system.minSize = 0.2;
  system.maxSize = 0.7;
  system.minLifeTime = 0.3;
  system.maxLifeTime = 0.6;
  system.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  system.gravity = new Vector3(0, kind === "boom" ? 1.5 : -2, 0);
  system.direction1 = new Vector3(-1.2, 0.3, -1.2);
  system.direction2 = new Vector3(1.2, 1.6, 1.2);
  system.minEmitPower = 2;
  system.maxEmitPower = kind === "boom" ? 6.5 : 3.5;
  system.updateSpeed = 1 / 60;
  return { system, emitter };
}
