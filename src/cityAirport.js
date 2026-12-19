import { TransformNode, Vector3 } from "@babylonjs/core";
import { earnCoins, spendCoins } from "./coins.js";
import { buildFleetCar } from "./cityCars.js";
import { addPlane, createAirTraffic, createCabin } from "./cityFlight.js";
import { recordKit } from "./cityMap.js";
import { buildPlace, foodName, mapOrigin, TRIPS, tripById } from "./cityPlaces.js";
import { createSign, mergeByMaterial } from "./cityProps.js";
import { makeButton, makeSheet } from "./cityShared.js";
import { createTripCar } from "./cityTripCar.js";
import { t } from "./i18n.js";
import { FOOT_OFFSET } from "./player.js";

const SAVE_KEY = "asmr-squishy-obby:city-passport";
/** Paid once, for a stamp from every place. */
export const PASSPORT_REWARD = 2000;
const FLIGHT_SECONDS = 9;
const FADE_MS = 520;
/** The cabin flies high, well clear of the course skyline that trails the camera far below. */
const CABIN_LIFT = 440;
/** The terminal's front door, in the airport block's own meters (north is the parking lot). */
const DOOR = { x: 0, z: -8.4 };
/** The runway, apron, and gates sit past the hedge on the lower countryside. City meters. */
const AIR_Y = -0.36;
const GATES = [75, 105, 135, 165];

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The airport at the city's south-east corner: drive up, park, and walk in. Inside, buy a ticket,
 * fly (a seat by the window, clouds, a fade), and land in Paris, Tokyo, or New York. Each place is
 * its own small map far away (cityPlaces.js). Stamps from all three pay PASSPORT_REWARD coins.
 * A city.use add-on part (see cityV2.js): { update, action, act, mapPlaces, leave }.
 */
export function createAirport(host, { shapes = null, onToast, onSpot, onCoins, onPaid, blip } = {}) {
  const { scene, mats } = host;
  const C = host.places.airport;
  const low = () => host.quality?.() === "low";
  const passport = loadPassport();
  const veil = document.createElement("div");
  veil.className = "city-trip-fade";
  veil.setAttribute("aria-live", "polite");
  document.body.append(veil);

  // ------------------------------------------------------------------ The airport in the city.
  const node = new TransformNode("city-airport", scene);
  node.parent = host.root;
  node.position.set(host.at.x + C.x, host.at.y, host.at.z + C.z);
  const raw = host.makeKit(node);
  const k = shapes ? recordKit(raw, shapes, host.at) : raw;
  const Y = 0.085;
  const solid = (w, h, d, x, z) => host.solid(w, h, d, C.x + x, host.ground + h / 2, C.z + z);
  const carOnly = (x, z, half) => host.carOnly(C.x + x, C.z + z, half);

  // Parking lot (north half), a drop-off lane, and the curb.
  k.box(56, 0.02, 27, 0, Y, 14, "#585e69");
  for (const z of [22.5, 8.5]) for (let x = -25.6; x <= 25.6; x += 3.2) k.box(0.12, 0.01, 5, x, Y + 0.015, z, "#ffffff");
  k.box(56, 0.02, 7, 0, Y, -3.6, "#4a4f5c");
  for (let x = -3; x <= 3; x += 1.2) k.box(0.6, 0.01, 6, x, Y + 0.02, -3.6, "#ffffff");
  k.box(56, 0.24, 1.6, 0, 0.12, -7.9, "#d8d3ca");

  // The terminal: white walls, a glass front, and a curved roof.
  const TZ = -18.7;
  k.box(50, 8, 19, 0, 4, TZ, "#eef3f8");
  k.box(48, 5.2, 0.2, 0, 3.1, -9.15, "#8fc7ef", { glow: 0.12 });
  for (let x = -24; x <= 24; x += 4) k.box(0.28, 5.4, 0.32, x, 3.1, -9.1, "#ffffff");
  k.box(5.2, 3.3, 0.36, 0, 1.65, -9.05, "#35506b");
  for (const s of [-1, 1]) k.box(2.2, 3, 0.1, s * 1.15, 1.55, -8.86, "#bfe6ff", { glow: 0.2 });
  k.cyl(22, 22, 52, 0, 8.2, TZ, "#dfe7f1", { rz: Math.PI / 2, sx: 0.22, tess: 24 });
  k.box(30, 0.35, 6.4, 0, 4.4, -5.6, "#ffffff");
  for (const x of [-14, -5, 5, 14]) {
    k.cyl(0.32, 0.32, 4.3, x, 2.2, -2.8, "#c9d3df");
    carOnly(x, -2.8, 0.4);
  }
  const front = createSign(scene, node, `✈️ ${t("air.sign")}`, 13, 3.25, "#ffffff", "#2f6fd6", 0.6);
  front.place(0, 7.1, -9.35, 0);
  // The control tower poking out of the roof, with a turning radar.
  k.cyl(3, 3.6, 22, 19, 11, -24, "#eef3f8");
  k.cyl(7.6, 5.6, 3.6, 19, 23.8, -24, "#2b3550", { glow: 0.2 });
  k.cyl(8.2, 8.2, 0.5, 19, 25.9, -24, "#dfe7f1");
  k.cyl(0.16, 0.22, 3, 19, 27.6, -24, "#c9d3df");
  const radar = new TransformNode("city-airport-radar", scene);
  radar.parent = node;
  radar.position.set(19, 29.2, -24);
  const rk = host.makeKit(radar);
  rk.box(4.4, 0.6, 0.3, 0, 0, 0, "#c9d3df");
  rk.ball(0.7, 0, 1.3, 0, "#ff4b3e", { glow: 1 });
  // A tall sign at the lot entrance, facing the street.
  for (const s of [-1, 1]) k.cyl(0.2, 0.2, 5.4, -22 + s * 3.1, 2.7, 28.4, "#5d6670");
  const pylon = createSign(scene, node, `✈️ ${t("air.sign")}`, 7, 1.75, "#2f6fd6", "#ffffff", 0.7);
  pylon.place(-22, 5.2, 28.4, Math.PI);
  solid(50, 9, 19, 0, TZ);
  solid(0.6, 5.4, 0.6, -22 - 3.1, 28.4);
  solid(0.6, 5.4, 0.6, -22 + 3.1, 28.4);

  // A few parked cars.
  const paints = ["#c9ccd1", "#26406e", "#f2f2f0", "#8a1f24", "#3b5d48", "#7ec8ff"];
  const stalls = low() ? [[-17.6, 22.5], [11.2, 8.5]] : [[-17.6, 22.5], [-4.8, 22.5], [14.4, 22.5], [-20.8, 8.5], [1.6, 8.5], [11.2, 8.5]];
  stalls.forEach(([x, z], i) => {
    const car = buildFleetCar(scene, `city-airport-car-${i}`, { paint: paints[i % paints.length], type: ["sedan", "suv", "hatch"][i % 3] });
    car.root.parent = node;
    car.root.position.set(x, 0.07, z);
    car.root.rotation.y = i % 2 ? Math.PI : 0;
    carOnly(x, z, 1.6);
  });

  const cityHolder = new TransformNode("city-airport-merged", scene);
  cityHolder.parent = host.root;
  mergeByMaterial(node, cityHolder);

  // Past the hedge: the gates, apron, taxiway, and runway, on the countryside.
  const air = new TransformNode("city-airside", scene);
  air.parent = host.root;
  const airShift = C.z + 112.5;
  air.position.set(host.at.x, host.at.y, host.at.z + airShift);
  const ak = host.makeKit(air);
  ak.box(150, 0.06, 52, 115, AIR_Y, -233, "#9aa1ab");
  ak.box(720, 0.06, 18, 40, AIR_Y + 0.004, -272, "#6b717c");
  for (let x = -310; x <= 390; x += 8) ak.box(4, 0.01, 0.3, x, AIR_Y + 0.04, -272, "#ffd23f");
  ak.box(720, 0.06, 40, 40, AIR_Y + 0.002, -305, "#4a4f5c");
  for (let x = -290; x <= 370; x += 24) ak.box(12, 0.01, 0.8, x, AIR_Y + 0.04, -305, "#ffffff");
  for (const z of [-286, -324]) ak.box(720, 0.01, 0.5, 40, AIR_Y + 0.04, z, "#ffffff");
  for (const end of [-304, 384]) for (let z = -321; z <= -289; z += 3.2) ak.box(14, 0.01, 1.4, end, AIR_Y + 0.04, z, "#ffffff");
  ak.box(114, 6, 10, 120, AIR_Y + 3, -210, "#eef3f8");
  ak.box(114.4, 2.4, 10.4, 120, AIR_Y + 3.4, -210, "#8fc7ef", { glow: 0.12 });
  ak.box(116, 0.6, 12, 120, AIR_Y + 6.3, -210, "#dfe7f1");
  for (const gx of GATES) {
    ak.box(3, 2.8, 15, gx, AIR_Y + 4.3, -222.5, "#c9ced6");
    ak.cyl(0.6, 0.6, 3, gx, AIR_Y + 1.5, -228, "#8a96a8");
  }
  if (!low()) {
    for (let x = -290; x <= 370; x += 40) for (const z of [-285.4, -324.6]) ak.box(0.5, 0.3, 0.5, x, AIR_Y + 0.15, z, "#fff4c4", { glow: 1 });
    ak.cyl(0.14, 0.14, 7, 230, AIR_Y + 3.5, -262, "#c9d3df");
    ak.cyl(0.9, 0.4, 3, 231.5, AIR_Y + 6.6, -262, "#ff8a1f", { rz: Math.PI / 2 });
  }
  const parked = addPlane(scene, mats, air, "city-airport-parked");
  parked.position.set(GATES[3], AIR_Y, -236);
  parked.rotation.y = -Math.PI / 2;
  const airHolder = new TransformNode("city-airside-merged", scene);
  airHolder.parent = host.root;
  mergeByMaterial(air, airHolder);

  const routes = (low() ? [GATES[0], GATES[2]] : GATES.slice(0, 3)).map((gx, i, list) => ({ start: i / list.length, points: loopFrom(gx) }));
  const traffic = createAirTraffic(scene, mats, air, routes);

  // ------------------------------------------------------------------ Trips.
  let where = "city";
  let map = null;
  let cabin = null;
  let flight = null;
  let busy = false;
  let action = null;
  let spot = null;
  let announced = false;
  let openTickets = null;
  /** Your car in the place you landed in. It stays there: each place has its own. */
  let tripCar = null;
  let bumped = false;
  const events = [];

  const toast = (text, next = null) => onToast?.(text, next);
  const trip = () => tripById(where);
  const doorWorld = () => ({
    position: new Vector3(host.at.x + C.x + DOOR.x, host.at.y + host.ground + FOOT_OFFSET + 0.08, host.at.z + C.z + DOOR.z + 2.6),
    heading: 0,
  });
  const terminalTrip = { indoors: true, fallY: mapOrigin(0).y - 12, spawn: () => map?.spawn ?? doorWorld() };
  const placeTrip = {
    indoors: false,
    fallY: mapOrigin(2).y - 12,
    spawn: () => map?.spawn ?? doorWorld(),
    ride(dt, input) {
      if (!tripCar?.driving) return null;
      const pose = tripCar.drive(dt, input);
      if (pose?.bump) bumped = true;
      return pose;
    },
    get engine() {
      return tripCar?.engine ?? 0;
    },
  };
  const flightTrip = { indoors: false, fallY: -1e9, engine: 0.55, ride: () => cabin?.seat() ?? null, spawn: () => cabin?.seat() ?? doorWorld() };

  const dropMap = () => {
    tripCar?.dispose();
    tripCar = null;
    map?.dispose();
    map = null;
    spot = null;
  };

  /** Fades out, runs `work` behind the veil, and fades back in. */
  async function behindVeil(text, work) {
    busy = true;
    action = null;
    veil.textContent = text;
    veil.classList.add("is-on");
    await wait(FADE_MS);
    try {
      await work();
    } catch (error) {
      console.warn("Airport trip step failed", error);
    }
    await wait(150);
    veil.classList.remove("is-on");
    await wait(FADE_MS);
    busy = false;
  }

  async function enterTerminal() {
    await behindVeil(`✈️ ${t("air.terminalSign")}`, () => {
      map = buildPlace("terminal", scene, mats, { low: low() });
      where = "terminal";
      host.setTrip(terminalTrip);
      onSpot?.(map.spawn);
    });
    toast(t("air.welcome"), t("air.welcomeHint"));
  }

  async function exitTerminal() {
    await behindVeil(t("air.backInCity"), () => {
      dropMap();
      where = "city";
      host.setTrip(null);
      onSpot?.(doorWorld());
    });
    toast(t("air.inCity"));
  }

  async function fly(to) {
    const dest = to === "home" ? null : tripById(to);
    const place = dest ? t(dest.nameKey) : "";
    await behindVeil(dest ? fill(t("air.boarding"), { place }) : t("air.boardingHome"), () => {
      dropMap();
      const label = dest ? `✈️ ${place} ${dest.flag}` : `✈️ ${t("air.homeLabel")}`;
      cabin = createCabin(scene, mats, mapOrigin(1).addInPlaceFromFloats(0, CABIN_LIFT, 0), { low: low(), label });
      flight = { to, time: 0, landing: false };
      where = "flight";
      host.setTrip(flightTrip);
      onSpot?.(cabin.seat());
    });
    toast(dest ? fill(t("air.flying"), { place, flag: dest.flag }) : t("air.flyingHome"), t("air.seatbelt"));
  }

  async function land() {
    const to = flight.to;
    const dest = to === "home" ? null : tripById(to);
    const place = dest ? t(dest.nameKey) : "";
    flight.landing = true;
    await behindVeil(dest ? fill(t("air.landing"), { place }) : t("air.landingHome"), () => {
      cabin?.dispose();
      cabin = null;
      flight = null;
      map = buildPlace(dest ? dest.id : "terminal", scene, mats, { low: low() });
      where = dest ? dest.id : "terminal";
      if (dest && map.parking) tripCar = createTripCar(scene, mats, map, host.car.ride);
      host.setTrip(dest ? placeTrip : terminalTrip);
      onSpot?.(dest ? map.spawn : map.arrive);
    });
    if (dest) toast(fill(t("air.landed"), { place, flag: dest.flag }), tripCar ? t("air.carWaiting") : t("air.landedHint"));
    else toast(t("air.homeAgain"), t("air.homeHint"));
  }

  async function stay() {
    const here = trip();
    if (!here) return;
    if (!spendCoins(host.coins, here.hotelPrice)) {
      toast(fill(t("air.noCoins"), { n: here.hotelPrice }));
      return;
    }
    onCoins?.();
    await behindVeil(t("air.sleep"), async () => {
      await wait(1100);
      veil.textContent = fill(t("air.morning"), { place: t(here.nameKey) });
      await wait(1000);
      onSpot?.(map.hotelOut ?? map.spawn);
    });
    toast(t("air.rested"));
  }

  function eat() {
    const here = trip();
    if (!here) return null;
    if (!spendCoins(host.coins, here.foodPrice)) return { toast: fill(t("air.noCoins"), { n: here.foodPrice }) };
    onCoins?.();
    blip?.("ding");
    return { toast: fill(t("air.ate"), { food: foodName(here.id), emoji: here.food }) };
  }

  function stamp(foot) {
    const here = trip();
    if (!here) return null;
    if (passport.stamps.includes(here.id)) return { toast: fill(t("air.alreadyStamped"), { place: t(here.nameKey) }) };
    passport.stamps.push(here.id);
    const text = fill(t("air.stamped"), { place: t(here.nameKey), stamp: here.stamp, n: passport.stamps.length });
    if (passport.stamps.length >= TRIPS.length && !passport.rewarded) {
      passport.rewarded = true;
      earnCoins(host.coins, PASSPORT_REWARD);
      onPaid?.(new Vector3(foot.x, foot.y + 1.5, foot.z));
      savePassport(passport);
      return { toast: fill(t("air.passportDone"), { n: PASSPORT_REWARD.toLocaleString("en-US") }), next: text };
    }
    savePassport(passport);
    blip?.("ding");
    return { toast: text };
  }

  let lastFoot = null;

  return {
    update(dt, time, ctx) {
      events.length = 0;
      action = null;
      if (where === "city") {
        if (ctx.away) return events;
        traffic.update(dt);
        radar.rotation.y = time * 1.6;
        const me = ctx.me;
        const near = host.driving ? Math.hypot(host.car.x - C.x, host.car.z - C.z) : me ? Math.hypot(me.x - C.x, me.z - C.z) : Infinity;
        if (host.driving && near < 34 && !announced) {
          announced = true;
          events.push({ type: "toast", text: t("air.parkHint"), next: null });
        } else if (near > 80) announced = false;
        if (!busy && me && !host.driving && !host.room()) {
          if (Math.hypot(me.x - (C.x + DOOR.x), me.z - (C.z + DOOR.z)) < 2.8) action = "airEnter";
        }
        return events;
      }
      if (where === "flight") {
        cabin?.update(dt, time);
        if (flight && !flight.landing) {
          flight.time += dt;
          if (flight.time >= FLIGHT_SECONDS && !busy) land();
        }
        return events;
      }
      map?.update(dt, time);
      lastFoot = ctx.foot;
      spot = null;
      if (bumped) events.push({ type: "bump" });
      bumped = false;
      if (tripCar?.honk()) events.push({ type: "honk" });
      if (busy || !map || !ctx.foot) return events;
      if (tripCar?.driving) {
        action = "airCarOut";
        return events;
      }
      let best = Infinity;
      for (const item of map.spots) {
        const d = Math.hypot(ctx.foot.x - item.x, ctx.foot.z - item.z);
        if (d < (item.reach ?? 2.4) && d < best && Math.abs(ctx.foot.y - item.y) < 3) {
          best = d;
          spot = item;
        }
      }
      if (spot) action = actionFor(spot.kind);
      else if (tripCar?.near(ctx.foot)) action = "airCarIn";
      return events;
    },
    get goal() {
      return null;
    },
    get action() {
      return action;
    },
    act(name) {
      if (busy) return null;
      if (name === "airEnter") {
        enterTerminal();
        return {};
      }
      if (name === "airExit") {
        exitTerminal();
        return {};
      }
      if (name === "airTicket") {
        openTickets?.();
        return null;
      }
      if (name === "airFlyHome") {
        fly("home");
        return {};
      }
      if (name === "airHotel") {
        stay();
        return {};
      }
      if (name === "airFood") return eat();
      if (name === "airStamp" || name === "airStamped") return stamp(lastFoot ?? { x: 0, y: 0, z: 0 });
      if (name === "airCarIn" && tripCar && !tripCar.driving) {
        tripCar.getIn();
        return { toast: t("toast.cityDrive"), next: t("toast.cityDriveKeys") };
      }
      if (name === "airCarOut" && tripCar?.driving) return { spot: tripCar.getOut() };
      return null;
    },
    mapPlaces() {
      const door = { x: C.x + DOOR.x, z: C.z + DOOR.z + 2.6, heading: Math.PI, area: { x: C.x, z: C.z + TZ, w: 50, d: 19 } };
      return [{ id: "airport", nameKey: "cityMap.airport", icon: "✈️", color: "#cfe6ff", x: C.x, z: C.z + TZ, door }];
    },
    leave() {
      dropMap();
      cabin?.dispose();
      cabin = null;
      flight = null;
      where = "city";
      busy = false;
      action = null;
      veil.classList.remove("is-on");
    },

    // For the ticket sheet and the trip HUD.
    get where() {
      return where;
    },
    get busy() {
      return busy;
    },
    get stamps() {
      return [...passport.stamps];
    },
    get rewarded() {
      return passport.rewarded;
    },
    get flightTo() {
      return flight?.to ?? null;
    },
    setTicketOpener(fn) {
      openTickets = fn;
    },
    /** Buys a ticket and boards. Returns "ok", "broke", or "busy". */
    buy(id) {
      const dest = tripById(id);
      if (!dest || where !== "terminal" || busy) return "busy";
      if (!spendCoins(host.coins, dest.price)) return "broke";
      onCoins?.();
      fly(id);
      return "ok";
    },
    /** [prompt, button] for this part's actions, or null. */
    actionText(name) {
      const here = trip();
      if (name === "airEnter") return [t("air.promptEnter"), t("air.hudEnter")];
      if (name === "airExit") return [t("air.promptExit"), t("air.hudExit")];
      if (name === "airTicket") return [t("air.promptTicket"), t("air.hudTicket")];
      if (name === "airFlyHome") return [t("air.promptFlyHome"), t("air.hudFly")];
      if (name === "airHotel") return [fill(t("air.promptHotel"), { n: here?.hotelPrice ?? 0 }), t("air.hudHotel")];
      if (name === "airFood") return [fill(t("air.promptFood"), { food: here ? foodName(here.id) : "", n: here?.foodPrice ?? 0 }), t("air.hudFood")];
      if (name === "airStamp") return [t("air.promptStamp"), t("air.hudStamp")];
      if (name === "airStamped") return [t("air.promptStamped"), t("air.hudStamped")];
      if (name === "airCarIn") return [t("prompt.cityCarIn"), t("hud.drive")];
      if (name === "airCarOut") return [t("prompt.cityCarOut"), t("hud.getOut")];
      return null;
    },
    dispose() {
      this.leave();
      traffic.dispose();
      veil.remove();
    },
  };

  function actionFor(kind) {
    if (kind === "exit") return "airExit";
    if (kind === "ticket") return "airTicket";
    if (kind === "flyHome") return "airFlyHome";
    if (kind === "hotel") return "airHotel";
    if (kind === "food") return "airFood";
    if (kind === "stamp") return passport.stamps.includes(where) ? "airStamped" : "airStamp";
    return null;
  }
}

/**
 * One plane's day: parked at gate `gx` (nose west), taxi out, take off east, loop round to the
 * south, land, and taxi back in. City meters, for createAirTraffic.
 */
function loopFrom(gx) {
  const g = AIR_Y;
  return [
    { x: gx, y: g, z: -236, v: 3, hold: 16 },
    { x: gx - 30, y: g, z: -236, v: 7 },
    { x: gx - 44, y: g, z: -252, v: 8, r: 12 },
    { x: gx - 56, y: g, z: -272, v: 9, r: 12 },
    { x: -300, y: g, z: -272, v: 9, r: 14 },
    { x: -318, y: g, z: -290, v: 6, r: 10 },
    { x: -290, y: g, z: -305, v: 6, r: 12 },
    { x: 60, y: g, z: -305, v: 70 },
    { x: 230, y: 25, z: -305, v: 78 },
    { x: 700, y: 140, z: -360, v: 85, r: 200 },
    { x: 900, y: 170, z: -800, v: 85, r: 300 },
    { x: -900, y: 170, z: -800, v: 85, r: 300 },
    { x: -1100, y: 110, z: -305, v: 80, r: 250 },
    { x: -560, y: 30, z: -305, v: 70 },
    { x: -260, y: g, z: -305, v: 60 },
    { x: 100, y: g, z: -305, v: 12 },
    { x: 212, y: g, z: -305, v: 8, r: 15 },
    { x: 216, y: g, z: -272, v: 8, r: 14 },
    { x: gx + 50, y: g, z: -272, v: 8, r: 14 },
    { x: gx + 40, y: g, z: -250, v: 6, r: 12 },
    { x: gx + 24, y: g, z: -236, v: 4, r: 10 },
  ];
}

function loadPassport() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    const known = new Set(TRIPS.map((trip) => trip.id));
    const stamps = Array.isArray(data?.stamps) ? [...new Set(data.stamps.filter((id) => known.has(id)))] : [];
    return { stamps, rewarded: data?.rewarded === true };
  } catch {
    return { stamps: [], rewarded: false };
  }
}

function savePassport(passport) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(passport));
  } catch {
    // Private mode: the passport just won't persist.
  }
}

/**
 * The airport's screens: the ticket sheet (opened at the ticket desk) and the little trip line at
 * the bottom while you're away (where you are and your passport).
 */
export function bindAirport(airport, { blip, isActive }) {
  let open = false;
  let shownKey = "";
  const close = () => {
    open = false;
    sheet.root.hidden = true;
  };
  const sheet = makeSheet("city-tickets", { kickerKey: "air.kicker", titleKey: "air.title", t, onClose: close });
  const intro = document.createElement("p");
  intro.className = "note";
  intro.dataset.i18n = "air.note";
  intro.textContent = t("air.note");
  const passTitle = document.createElement("h3");
  passTitle.className = "city-v2-sub";
  passTitle.dataset.i18n = "air.passport";
  passTitle.textContent = t("air.passport");
  const stampsRow = document.createElement("div");
  stampsRow.className = "city-passport";
  const passNote = document.createElement("p");
  passNote.className = "note";
  const list = document.createElement("div");
  list.className = "city-tickets";
  const note = document.createElement("p");
  note.className = "note";
  note.setAttribute("aria-live", "polite");
  sheet.body.append(intro, list, passTitle, stampsRow, passNote, note);

  const hud = document.createElement("div");
  hud.className = "city-trip-hud";
  hud.hidden = true;
  const hudPlace = document.createElement("span");
  const hudPass = document.createElement("span");
  hud.append(hudPlace, hudPass);
  document.body.append(hud);
  let hudKey = "";

  const render = () => {
    const stamps = airport.stamps;
    list.replaceChildren();
    for (const trip of TRIPS) {
      const card = document.createElement("article");
      card.className = "city-ticket";
      if (stamps.includes(trip.id)) card.classList.add("is-stamped");
      const flag = document.createElement("span");
      flag.className = "city-ticket-flag";
      flag.textContent = trip.flag;
      flag.setAttribute("aria-hidden", "true");
      const name = document.createElement("strong");
      name.textContent = t(trip.nameKey);
      const hint = document.createElement("small");
      hint.textContent = stamps.includes(trip.id) ? `${t(trip.hintKey)} · ${t("air.stampedBadge")}` : t(trip.hintKey);
      const buy = makeButton(fill(t("air.buy"), { n: trip.price.toLocaleString("en-US") }), "", () => {
        const result = airport.buy(trip.id);
        if (result === "ok") {
          blip?.("ding");
          close();
        } else if (result === "broke") {
          blip?.("thump");
          note.textContent = fill(t("air.broke"), { n: trip.price.toLocaleString("en-US") });
        }
      });
      card.append(flag, name, hint, buy);
      list.append(card);
    }
    stampsRow.replaceChildren();
    for (const trip of TRIPS) {
      const mark = document.createElement("span");
      mark.className = "city-stamp";
      if (stamps.includes(trip.id)) mark.classList.add("is-stamped");
      mark.textContent = trip.stamp;
      mark.title = t(trip.nameKey);
      stampsRow.append(mark);
    }
    const reward = PASSPORT_REWARD.toLocaleString("en-US");
    passNote.textContent = airport.rewarded ? fill(t("air.passportDoneNote"), { reward }) : fill(t("air.passportNote"), { n: stamps.length, reward });
    shownKey = stamps.join(",");
  };

  const show = () => {
    if (!isActive() || airport.where !== "terminal" || airport.busy) return;
    open = true;
    note.textContent = "";
    render();
    sheet.root.hidden = false;
    sheet.close.focus();
  };
  airport.setTicketOpener(show);

  return {
    get open() {
      return open;
    },
    show,
    close,
    tick(showHud) {
      const where = airport.where;
      const away = showHud && where !== "city";
      if (!away && open) close();
      let key = "";
      if (away) {
        const stamps = airport.stamps.length;
        const trip = tripById(where);
        const flying = where === "flight";
        const to = flying ? tripById(airport.flightTo) : null;
        const place = flying
          ? to ? fill(t("air.flying"), { place: t(to.nameKey), flag: to.flag }) : t("air.flyingHome")
          : trip ? `${trip.flag} ${t(trip.nameKey)}` : `✈️ ${t("air.terminalSign")}`;
        const pass = fill(t("air.hudPassport"), { n: stamps });
        key = `${place}|${pass}`;
        if (key !== hudKey) {
          hudPlace.textContent = place;
          hudPass.textContent = pass;
        }
      }
      if (key !== hudKey) {
        hudKey = key;
        hud.hidden = !away;
      }
      if (open && airport.stamps.join(",") !== shownKey) render();
    },
  };
}
