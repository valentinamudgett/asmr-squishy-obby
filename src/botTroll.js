import { Color3, Color4, DynamicTexture, Material, Matrix, MeshBuilder, ParticleSystem, StandardMaterial, Vector3 } from "@babylonjs/core";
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
/** How long you're in pieces before you're back on the room's floor. */
const SELF_PIECES_SECONDS = 2.1;
/** How often the open panel catches up with who's here, what you can afford, and who's busy. */
const REFRESH_SECONDS = 0.3;
/** How long a marker stays once a bot's troll is over, and on an online player once their game says it landed. */
const BOT_LINGER = 1.5;
const ONLINE_LINGER = 4;
/** Markers float this far over the feet, just above the name tag. */
const MARKER_LIFT = 2.3;
const PUFF_SECONDS = 0.5;
const PUFF_COLORS = {
  boom: [new Color3(1, 0.62, 0.3), new Color4(1, 0.85, 0.35, 1), new Color4(1, 0.45, 0.3, 1)],
  poof: [new Color3(1, 0.8, 0.92), new Color4(1, 1, 1, 1), new Color4(1, 0.7, 0.86, 1)],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const topOf = (pad) => pad.mesh.position.y + (pad.thickness ?? 0) + 0.02;
const reactions = {
  fling: () => [t("trolls.say.hey"), t("trolls.say.wheee"), t("trolls.say.who")],
  explode: () => [t("trolls.say.boom"), t("trolls.say.hair"), t("trolls.say.notAgain")],
  kill: () => [t("trolls.say.ouch"), t("trolls.say.pieces"), t("trolls.say.notAgain")],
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
 * The Trolls button and panel. Spend coins to fling, explode, or knock out the bots playing next
 * to you and the online players near you. A bot's troll plays out here through `runner.troll`.
 * An online player's game puts it on them (online.js), so here they just pay, and get the coins
 * back if it doesn't land. `self` puts trolls from other players on you:
 * `ready()`, `foot()`, `knock(x, y, z, seconds)`, your `avatar`, and `respawn()` on the room's floor.
 */
export function bindTrolls(scene, { course, bots, online, social, coins, audio, onCoins, notify, canTroll, menuOpen, self }) {
  const panel = document.querySelector("#trolls");
  const openButton = document.querySelector("#trolls-open");
  const closeButton = document.querySelector("#trolls-close");
  const list = document.querySelector("#trolls-list");
  const empty = document.querySelector("#trolls-empty");
  const where = document.querySelector("#trolls-where");
  const trollMeButtons = [...document.querySelectorAll("[data-troll-me]")];
  const narrow = window.matchMedia("(max-width: 720px)");
  const effects = createEffects(scene);
  const collapse = createCollapse(scene);
  const markers = createMarkers(scene);
  // Seconds left in pieces after another player's Kill, before you're back on the floor.
  let selfDown = 0;
  const rows = new Map();
  // Online trolls waiting to hear whether they landed, by peer: what was paid.
  const waiting = new Map();
  let refreshIn = 0;
  let trollMe = loadTrollMe();

  const setTrollMe = (on) => {
    trollMe = on;
    for (const button of trollMeButtons) button.setAttribute("aria-pressed", String((button.dataset.trollMe === "on") === on));
    online.setTrollable(on);
    try {
      localStorage.setItem(TROLL_ME_KEY, on ? "on" : "off");
    } catch {
      // Private mode: the choice just won't persist.
    }
  };
  for (const button of trollMeButtons) button.addEventListener("click", () => setTrollMe(button.dataset.trollMe === "on"));
  setTrollMe(trollMe);

  const setOpen = (open) => {
    if (open === !panel.hidden) return;
    panel.hidden = !open;
    openButton.setAttribute("aria-expanded", String(open));
    if (open) {
      const players = document.querySelector("#players");
      if (!players.hidden) document.querySelector("#players-close").click();
      render();
      closeButton.focus();
    } else if (panel.contains(document.activeElement)) {
      document.querySelector("#view").focus();
    }
  };
  openButton.addEventListener("click", () => setOpen(panel.hidden));
  closeButton.addEventListener("click", () => setOpen(false));
  document.querySelector("#players-open").addEventListener("click", () => setOpen(false));
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || panel.hidden) return;
    event.preventDefault();
    setOpen(false);
  });

  online.listenTrolls({
    onTrolled({ name, kind }) {
      if (!trollMe || selfDown > 0 || !self.ready()) return false;
      trollYou(kind);
      notify(theyDid[kind]().replace("{name}", name));
      return true;
    },
    onAnswer({ peerId, name, kind, ok }) {
      const paid = waiting.get(peerId);
      waiting.delete(peerId);
      if (ok) {
        notify(youDid[kind]().replace("{name}", name));
        markers.linger(`peer:${peerId}`, ONLINE_LINGER);
      } else {
        markers.drop(`peer:${peerId}`);
        if (paid) {
          refundCoins(coins, paid);
          onCoins();
        }
        notify(t("trolls.missed").replace("{name}", name));
      }
      if (!panel.hidden) render();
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
          .filter((runner) => runner.friend && !runner.jailed && !runner.away)
          .map((runner) => ({ key: `bot:${runner.regular.id}`, id: runner.regular.id, name: runner.regular.name, runner }))
          .sort(byName)
      : [];
    const people = online
      .players()
      .map((player) => ({ key: `peer:${player.peerId}`, id: player.id, name: player.name, player }))
      .sort(byName);
    return [...near, ...people];
  }

  /** Why a target can't be trolled right now, or null when it can. */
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

  function makeRow(target) {
    const item = document.createElement("li");
    item.className = "troll-row";
    const photo = document.createElement("span");
    photo.className = "troll-photo";
    photo.setAttribute("aria-hidden", "true");
    const who = document.createElement("span");
    who.className = "player-who";
    const name = document.createElement("strong");
    const status = document.createElement("small");
    who.append(name, status);
    const actions = document.createElement("div");
    actions.className = "troll-actions";
    const buttons = TROLLS.map((troll) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.kind = troll.id;
      const icon = document.createElement("span");
      icon.className = "troll-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = troll.icon;
      const label = document.createElement("span");
      label.textContent = troll.label();
      const price = document.createElement("span");
      price.className = "troll-price";
      price.textContent = String(troll.price);
      button.append(icon, label, price);
      button.addEventListener("click", () => {
        const now = targets().find((each) => each.key === target.key);
        if (now) trollTarget(now, troll);
      });
      actions.append(button);
      return button;
    });
    item.append(photo, who, actions);
    return { item, photo, name, status, buttons, picture: null };
  }

  function render() {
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
      const reason = blocked(target);
      row.status.textContent = reason ?? t(target.runner ? "trolls.statusBot" : "trolls.statusOnline");
      row.item.classList.toggle("is-blocked", Boolean(reason));
      const picture = social.photo(target.id);
      if (picture !== row.picture) {
        row.picture = picture;
        row.photo.replaceChildren();
        if (picture) {
          const img = document.createElement("img");
          img.src = picture;
          img.alt = "";
          img.width = 44;
          img.height = 44;
          row.photo.append(img);
        } else {
          row.photo.textContent = target.runner ? "🤖" : "🙂";
        }
      }
      TROLLS.forEach((troll, i) => {
        const button = row.buttons[i];
        const broke = coins.coins < troll.price;
        button.disabled = Boolean(reason);
        button.classList.toggle("is-broke", broke);
        button.setAttribute("aria-disabled", String(Boolean(reason) || broke));
        button.setAttribute(
          "aria-label",
          t("trolls.buttonLabel").replace("{troll}", troll.label()).replace("{name}", target.name).replace("{n}", String(troll.price)),
        );
      });
    });
    empty.hidden = all.length > 0;
    where.hidden = canTroll();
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
      const { runner } = target;
      markers.show(target.key, target.name, () => runner.pose, () => runner.trolled);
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
      markers.show(target.key, target.name, () => online.positionOf(peerId), () => waiting.has(peerId));
    }
    // On a phone the panel covers most of the view, so it gets out of the way to watch.
    if (narrow.matches) setOpen(false);
    else render();
  }

  /** The part of the screen a marker can sit in: clear of the top bar, and of the panel while it's open. */
  function markerBounds() {
    const left = !panel.hidden && !narrow.matches ? panel.getBoundingClientRect().right + 12 : 12;
    return { left, top: 76, right: window.innerWidth - 12, bottom: window.innerHeight - 12 };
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
          // Waits out of sight where it'll pop back, so the marker already points there.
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

  /** Another player trolled you. */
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

  /** In pieces: your avatar stays hidden, then you're back on the floor with a little poof. */
  function tickSelfDown(dt) {
    if (selfDown <= 0) return;
    selfDown -= dt;
    if (selfDown > 0) {
      self.avatar.root.setEnabled(false);
      return;
    }
    self.respawn();
    const back = self.avatar.root.position;
    effects.puff(back.x, back.y + 0.6, back.z, "poof", 1.2);
    audio.blip("ding");
  }

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 1 / 30);
    effects.update(dt);
    collapse.update(dt);
    tickSelfDown(dt);
    markers.update(dt, markerBounds(), self.foot());
    if (panel.hidden) return;
    if (menuOpen()) {
      setOpen(false);
      return;
    }
    refreshIn -= dt;
    if (refreshIn > 0) return;
    refreshIn = REFRESH_SECONDS;
    render();
  });

  return {
    get open() {
      return !panel.hidden;
    },
    /** The panel's open or you're in pieces: your avatar shouldn't move. */
    get holding() {
      return !panel.hidden || selfDown > 0;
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
 * A marker over each player being trolled: their name and how far away, with an arrow down at them.
 * When they're off screen or behind you, it waits on the edge of the view with the arrow pointing their way.
 */
function createMarkers(scene) {
  const live = new Map();
  const point = new Vector3();
  const view = new Vector3();
  const projected = new Vector3();
  const viewProj = new Matrix();

  function drop(key) {
    const marker = live.get(key);
    if (!marker) return;
    marker.el.remove();
    live.delete(key);
  }

  return {
    drop,
    /** `where()` gives their feet, or null while they aren't drawn. The marker stays while `hold()` is true, then a moment more. */
    show(key, name, where, hold) {
      let marker = live.get(key);
      if (!marker) {
        const el = document.createElement("div");
        el.className = "troll-marker";
        el.setAttribute("aria-hidden", "true");
        const tag = document.createElement("span");
        tag.className = "troll-marker-tag";
        const label = document.createElement("span");
        const distance = document.createElement("small");
        tag.append(label, distance);
        const arrow = document.createElement("span");
        arrow.className = "troll-marker-arrow";
        el.append(tag, arrow);
        document.body.append(el);
        marker = { el, label, distance, meters: -1 };
        live.set(key, marker);
      }
      marker.label.textContent = name;
      marker.where = where;
      marker.hold = hold;
      marker.left = BOT_LINGER;
    },
    /** Stops holding the marker: it goes after `seconds`. */
    linger(key, seconds) {
      const marker = live.get(key);
      if (!marker) return;
      marker.hold = () => false;
      marker.left = seconds;
    },
    update(dt, bounds, you) {
      if (!live.size) return;
      const camera = scene.activeCamera;
      const engine = scene.getEngine();
      const width = engine.getRenderWidth();
      const height = engine.getRenderHeight();
      const rect = engine.getRenderingCanvasClientRect();
      if (!camera || !rect || width < 2 || height < 2) return;
      const viewMatrix = camera.getViewMatrix();
      viewMatrix.multiplyToRef(camera.getProjectionMatrix(), viewProj);
      const viewport = camera.viewport.toGlobal(width, height);
      const midX = (bounds.left + bounds.right) / 2;
      const midY = (bounds.top + bounds.bottom) / 2;
      for (const [key, marker] of live) {
        if (marker.hold()) marker.left = BOT_LINGER;
        else marker.left -= dt;
        if (marker.left <= 0) {
          drop(key);
          continue;
        }
        const at = marker.where();
        marker.el.hidden = !at;
        if (!at) continue;
        point.set(at.x, at.y + MARKER_LIFT, at.z);
        Vector3.TransformCoordinatesToRef(point, viewMatrix, view);
        const ahead = view.z > camera.minZ;
        let x = midX;
        let y = midY;
        if (ahead) {
          Vector3.ProjectToRef(point, Matrix.IdentityReadOnly, viewProj, viewport, projected);
          x = rect.left + (projected.x / width) * rect.width;
          y = rect.top + (projected.y / height) * rect.height;
        }
        const inside = ahead && x >= bounds.left && x <= bounds.right && y >= bounds.top + 40 && y <= bounds.bottom;
        if (!inside) {
          // Out from the middle of the view toward them, stopping at the edge.
          let dx = ahead ? x - midX : view.x;
          let dy = ahead ? y - midY : -view.y;
          if (Math.abs(dx) + Math.abs(dy) < 1e-4) dy = 1;
          const reachX = Math.max(10, (bounds.right - bounds.left) / 2 - 70);
          const reachY = Math.max(10, (bounds.bottom - bounds.top) / 2 - 30);
          const scale = Math.min(reachX / (Math.abs(dx) || 1e-6), reachY / (Math.abs(dy) || 1e-6));
          x = midX + dx * scale;
          y = midY + dy * scale;
          marker.el.style.setProperty("--turn", `${Math.atan2(dy, dx) - Math.PI / 2}rad`);
        }
        marker.el.classList.toggle("is-edge", !inside);
        marker.el.style.left = `${x.toFixed(1)}px`;
        marker.el.style.top = `${y.toFixed(1)}px`;
        const meters = Math.round(Math.hypot(at.x - you.x, at.y - you.y, at.z - you.z));
        if (meters !== marker.meters) {
          marker.meters = meters;
          marker.distance.textContent = t("trolls.distance").replace("{n}", String(meters));
        }
      }
    },
  };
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
