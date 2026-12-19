import { t } from "./i18n.js";

/** How long a level-up dance plays in the game, in seconds. */
export const DANCE_LENGTH = 2.6;

const TAU = Math.PI * 2;

/**
 * Each move returns a pose for time `t` in seconds.
 * Arm and leg entries are pivot rotations [x, y, z] for the left (index 0) and right (index 1) limb.
 * Negative x swings a limb forward; for arms, `side * z` lifts it out to the side.
 */
export const DANCES = [
  { id: "cheer", label: t("dance.cheer"), pose: cheer },
  { id: "floss", label: t("dance.floss"), pose: floss },
  { id: "twirl", label: t("dance.twirl"), pose: twirl },
  { id: "robot", label: t("dance.robot"), pose: robot },
  { id: "disco", label: t("dance.disco"), pose: disco },
  { id: "jelly", label: t("dance.jelly"), pose: jelly },
  { id: "dab", label: t("dance.dab"), pose: dab },
  { id: "wave", label: t("dance.wave"), pose: wave },
  { id: "chicken", label: t("dance.chicken"), pose: chicken },
  { id: "starjump", label: t("dance.starjump"), pose: starjump },
  { id: "sprinkler", label: t("dance.sprinkler"), pose: sprinkler },
  { id: "bunny", label: t("dance.bunny"), pose: bunny },
  { id: "griddy", label: t("dance.griddy"), pose: griddy },
  { id: "slickback", label: t("dance.slickback"), pose: slickback },
  { id: "sturdy", label: t("dance.sturdy"), pose: sturdy },
  { id: "apple", label: t("dance.apple"), pose: apple },
  { id: "apt", label: t("dance.apt"), pose: apt },
  { id: "wednesday", label: t("dance.wednesday"), pose: wednesday },
  { id: "hype", label: t("dance.hype"), pose: hype },
  { id: "orangejustice", label: t("dance.orangejustice"), pose: orangejustice },
  { id: "woah", label: t("dance.woah"), pose: woah },
  { id: "afrobeats", label: t("dance.afrobeats"), pose: afrobeats },
  { id: "bachata", label: t("dance.bachata"), pose: bachata },
  { id: "practice", label: t("dance.practice"), pose: practice },
  { id: "ballroom", label: t("dance.ballroom"), pose: ballroom },
  { id: "nostalgic", label: t("dance.nostalgic"), pose: nostalgic },
  { id: "wellness", label: t("dance.wellness"), pose: wellness },
  { id: "none", label: t("dance.none"), pose: null },
];

export function danceById(id) {
  return DANCES.find((dance) => dance.id === id && dance.pose) ?? null;
}

function rest() {
  return {
    arms: [
      [0, 0, -0.08],
      [0, 0, 0.08],
    ],
    legs: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    knees: [0, 0],
    hop: 0,
    turn: 0,
    lean: 0,
    pitch: 0,
    shift: 0,
    head: [0, 0, 0],
    squash: 0,
  };
}

function cheer(time) {
  const beat = time * TAU * 2;
  const pose = rest();
  for (const [index, side] of [
    [0, -1],
    [1, 1],
  ]) {
    pose.arms[index] = [-0.25, 0, side * (2.75 + 0.25 * Math.sin(beat + side))];
  }
  pose.hop = Math.abs(Math.sin(beat / 2)) * 0.16;
  pose.legs[0] = [-0.25 * Math.max(0, Math.sin(beat / 2)), 0, -0.12];
  pose.legs[1] = [-0.25 * Math.max(0, -Math.sin(beat / 2)), 0, 0.12];
  pose.head = [0, 0, Math.sin(beat / 2) * 0.12];
  return pose;
}

function floss(time) {
  const phase = time * TAU * 2;
  const swing = Math.sin(phase);
  const front = Math.cos(phase) * 0.45;
  const pose = rest();
  pose.arms[0] = [front, 0, 0.55 * swing];
  pose.arms[1] = [-front, 0, 0.55 * swing];
  pose.legs[0] = [0, 0, -0.14 * swing];
  pose.legs[1] = [0, 0, -0.14 * swing];
  pose.lean = -0.12 * swing;
  pose.turn = 0.15 * Math.cos(phase);
  return pose;
}

function twirl(time) {
  const cycle = 1.3;
  const local = (time % cycle) / cycle;
  const eased = local * local * (3 - 2 * local);
  const pose = rest();
  pose.turn = (Math.floor(time / cycle) + eased) * TAU;
  pose.arms[0] = [0, 0, -1.45 - 0.2 * Math.sin(time * 9)];
  pose.arms[1] = [0, 0, 1.45 + 0.2 * Math.sin(time * 9)];
  pose.hop = Math.sin(local * Math.PI) * 0.14;
  pose.legs[0] = [-0.15, 0, 0.05];
  pose.legs[1] = [0.1, 0, -0.05];
  return pose;
}

function robot(time) {
  const step = Math.floor(time * 4);
  const up = step % 2 === 0;
  const pose = rest();
  pose.arms[0] = [up ? -1.57 : -0.5, 0, -0.1];
  pose.arms[1] = [up ? -0.5 : -1.57, 0, 0.1];
  pose.head = [0, step % 4 < 2 ? 0.45 : -0.45, 0];
  pose.turn = step % 4 < 2 ? 0.25 : -0.25;
  pose.legs[0] = [up ? -0.2 : 0, 0, 0];
  pose.legs[1] = [up ? 0 : -0.2, 0, 0];
  pose.squash = up ? 0.03 : -0.03;
  pose.smooth = 42;
  return pose;
}

function disco(time) {
  const beat = time * TAU * 1.25;
  const point = Math.sin(beat) > 0;
  const pose = rest();
  pose.arms[1] = point ? [-0.35, 0, 2.55] : [-0.5, 0, -0.45];
  pose.arms[0] = [0.15, 0, -0.55];
  pose.lean = point ? -0.16 : 0.12;
  pose.head = [0, 0, point ? 0.2 : -0.1];
  pose.legs[0] = [0, 0, -0.18];
  pose.legs[1] = [point ? -0.35 : 0, 0, 0.1];
  pose.hop = Math.abs(Math.sin(beat * 2)) * 0.05;
  return pose;
}

function jelly(time) {
  const beat = time * TAU * 3;
  const pose = rest();
  pose.squash = 0.13 * Math.sin(beat);
  pose.lean = 0.2 * Math.sin(beat / 2);
  for (const [index, side] of [
    [0, -1],
    [1, 1],
  ]) {
    pose.arms[index] = [0.3 * Math.sin(beat + side), 0, side * (0.7 + 0.45 * Math.sin(beat / 2 + side))];
  }
  pose.head = [0, 0, -0.18 * Math.sin(beat / 2)];
  pose.legs[0] = [0, 0, -0.08 - 0.06 * Math.sin(beat / 2)];
  pose.legs[1] = [0, 0, 0.08 - 0.06 * Math.sin(beat / 2)];
  return pose;
}

function smooth(value) {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function dab(time) {
  const cycle = 1.3;
  const local = (time % (cycle * 2)) / cycle;
  // Hit the pose, hold it, then relax before dabbing to the other side.
  const local1 = local % 1;
  const amount = smooth(local1 / 0.25) * (1 - smooth((local1 - 0.75) / 0.25));
  const side = local < 1 ? 1 : -1;
  const out = side > 0 ? 1 : 0;
  const tucked = 1 - out;
  const pose = rest();
  pose.arms[out] = [-0.45 * amount, 0, side * (0.08 + 2.15 * amount)];
  pose.arms[tucked] = [-2.0 * amount, 0, side * (-0.08 + 0.75 * amount)];
  pose.head = [0.35 * amount, -side * 0.3 * amount, side * 0.25 * amount];
  pose.lean = side * 0.14 * amount;
  pose.turn = -side * 0.18 * amount;
  pose.legs[out] = [0, 0, side * 0.2 * amount];
  pose.squash = -0.05 * amount;
  return pose;
}

function wave(time) {
  const beat = time * TAU;
  const pose = rest();
  pose.arms[1] = [-0.3, 0, 2.5 + 0.35 * Math.sin(beat * 3)];
  pose.arms[0] = [0.25, 0, -0.45];
  pose.lean = -0.08 + 0.04 * Math.sin(beat * 3);
  pose.head = [0, 0, 0.15 * Math.sin(beat)];
  pose.turn = 0.12 * Math.sin(beat);
  pose.hop = Math.abs(Math.sin(beat)) * 0.05;
  pose.legs[0] = [0, 0, -0.06];
  pose.legs[1] = [-0.15 * Math.max(0, Math.sin(beat)), 0, 0.06];
  return pose;
}

function chicken(time) {
  const beat = time * TAU * 2;
  const flap = 0.5 + 0.5 * Math.sin(beat * 2);
  const pose = rest();
  for (const [index, side] of [
    [0, -1],
    [1, 1],
  ]) {
    pose.arms[index] = [0.35, 0, side * (0.3 + 0.75 * flap)];
  }
  pose.head = [0.3 * Math.max(0, Math.sin(beat)), 0, 0];
  pose.squash = -0.08 + 0.05 * flap;
  pose.lean = 0.1 * Math.sin(beat / 2);
  pose.legs[0] = [-0.25 * Math.max(0, Math.sin(beat / 2)), 0, -0.14];
  pose.legs[1] = [-0.25 * Math.max(0, -Math.sin(beat / 2)), 0, 0.14];
  pose.hop = Math.abs(Math.sin(beat / 2)) * 0.04;
  return pose;
}

function starjump(time) {
  const beat = time * TAU * 1.4;
  const open = 0.5 - 0.5 * Math.cos(beat);
  const pose = rest();
  pose.arms[0] = [0, 0, -0.08 - 2.65 * open];
  pose.arms[1] = [0, 0, 0.08 + 2.65 * open];
  pose.legs[0] = [0, 0, -0.38 * open];
  pose.legs[1] = [0, 0, 0.38 * open];
  pose.hop = Math.abs(Math.sin(beat)) * 0.16;
  pose.squash = 0.06 * Math.abs(Math.sin(beat)) - 0.05 * (1 - Math.abs(Math.sin(beat)));
  pose.head = [-0.1 * open, 0, 0];
  return pose;
}

function sprinkler(time) {
  const cycle = 2;
  const local = (time % cycle) / cycle;
  // Tick out in five steps, then sweep back in one smooth spray.
  const ticks = 5;
  const tickPhase = local / 0.75;
  const tick = Math.floor(tickPhase * ticks);
  const snap = Math.min(1, (tickPhase * ticks - tick) / 0.35);
  const sweep = local < 0.75 ? (tick + smooth(snap)) / ticks : 1 - smooth((local - 0.75) / 0.25);
  const bump = local < 0.75 ? Math.sin(snap * Math.PI) : 0;
  const pose = rest();
  pose.turn = -0.6 + 1.2 * sweep;
  pose.arms[1] = [-1.15, 0, 0.95];
  pose.arms[0] = [0.45, 0, -2.85];
  pose.head = [0.1, 0, -0.12];
  pose.legs[0] = [0, 0, -0.12];
  pose.legs[1] = [-0.3, 0, 0.08];
  pose.hop = 0.04 * bump;
  pose.squash = -0.04 * bump;
  return pose;
}

function bunny(time) {
  const cycle = 1.6;
  const local = (time % cycle) / cycle;
  // Two little hops and one big one.
  const hops = [
    [0, 0.25, 0.08],
    [0.25, 0.5, 0.08],
    [0.5, 1, 0.18],
  ];
  let hop = 0;
  let land = 0;
  for (const [start, end, height] of hops) {
    if (local >= start && local < end) {
      const k = (local - start) / (end - start);
      hop = Math.sin(k * Math.PI) * height;
      land = Math.max(0, 1 - k * 5) + Math.max(0, k * 5 - 4);
    }
  }
  const pose = rest();
  pose.hop = hop;
  pose.squash = 0.08 * (hop / 0.18) - 0.1 * land;
  for (const [index, side] of [
    [0, -1],
    [1, 1],
  ]) {
    pose.arms[index] = [-1.25 - 0.25 * (hop / 0.18), 0, side * -0.12];
    pose.legs[index] = [-0.3 * (hop / 0.18), 0, side * 0.06];
  }
  pose.head = [-0.15 * (hop / 0.18) + 0.1 * land, 0, 0.12 * Math.sin(local * TAU)];
  return pose;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Smoothly samples a looping sequence of `[fraction, value]` keyframes across `0..1`. */
function loopKey(frames, t) {
  const u = ((t % 1) + 1) % 1;
  for (let i = 0; i < frames.length; i += 1) {
    const [t0, v0] = frames[i];
    const [t1, v1] = i + 1 < frames.length ? frames[i + 1] : [frames[0][0] + 1, frames[0][1]];
    if (u >= t0 && u <= t1) {
      const k = smooth((u - t0) / Math.max(1e-6, t1 - t0));
      return lerp(v0, v1, k);
    }
  }
  return frames[0][1];
}

function griddy(time) {
  // ~132 BPM: 4-beat bar — 2 beats sweeping both arms back, 2 beats popping "b-glasses" to the eyes.
  const bar = (time / 1.82) % 1;
  const beat = bar * 4;
  const step = Math.sin(beat * Math.PI);
  const bounce = Math.abs(Math.sin(beat * Math.PI));
  const eyes = loopKey(
    [
      [0, 0],
      [0.42, 0],
      [0.54, 1],
      [0.9, 1],
    ],
    bar,
  );
  const swingBack = 0.85 + 0.25 * bounce;
  const pose = rest();
  pose.smooth = 18;
  // Arms sweep cleanly back together, then tuck up right in front of the eyes.
  for (const [index, side] of [
    [0, -1],
    [1, 1],
  ]) {
    const ax = lerp(swingBack, -2.28, eyes);
    const ay = lerp(0, side * 0.45, eyes);
    const az = lerp(side * 0.26, -side * 0.34, eyes);
    pose.arms[index] = [ax, ay, az];
  }
  // Bouncy alternating heel-tap steps with bent knees.
  const lLift = Math.max(0, step);
  const rLift = Math.max(0, -step);
  pose.legs[0] = [-0.62 * lLift + 0.14 * rLift, 0, -0.14];
  pose.legs[1] = [-0.62 * rLift + 0.14 * lLift, 0, 0.14];
  pose.knees = [0.22 + 0.78 * rLift + 0.18 * (1 - bounce), 0.22 + 0.78 * lLift + 0.18 * (1 - bounce)];
  pose.hop = -0.04 + bounce * 0.11;
  pose.pitch = 0.28 + 0.06 * eyes;
  pose.lean = 0.12 * step;
  pose.turn = 0.2 * Math.sin(bar * TAU);
  pose.shift = 0.08 * Math.sin(bar * TAU);
  pose.head = [0.16, -0.18 * Math.sin(bar * TAU), -0.1 * step];
  pose.squash = -0.05 + 0.04 * bounce;
  return pose;
}

function slickback(time) {
  // Floating side-glide (Jubi Slide): turned 3/4 sideways, gliding across with crisp heel-and-tuck footwork.
  const beat = time * 2.55;
  const stride = Math.sin(beat * Math.PI);
  const glide = Math.sin(time * TAU * 0.55);
  const dir = Math.tanh(Math.cos(time * TAU * 0.55) * 3.2);
  const pose = rest();
  pose.smooth = 18;
  const lFwd = Math.max(0, stride);
  const rFwd = Math.max(0, -stride);
  // Stay lightly lifted so the feet read as hovering above the ground.
  pose.hop = 0.08 + Math.abs(Math.cos(beat * Math.PI)) * 0.06;
  // Front leg kicks out straight-ish heel-down; trailing leg whips back with a sharp knee bend.
  pose.legs[0] = [-0.68 * lFwd + 0.42 * rFwd, 0, -0.14];
  pose.legs[1] = [-0.68 * rFwd + 0.42 * lFwd, 0, 0.14];
  pose.knees = [0.12 + 1.05 * rFwd, 0.12 + 1.05 * lFwd];
  // Relaxed opposing arm swing.
  pose.arms[0] = [0.62 * stride - 0.12, 0, -0.32 - 0.1 * lFwd];
  pose.arms[1] = [-0.62 * stride - 0.12, 0, 0.32 + 0.1 * rFwd];
  pose.turn = dir * 0.72;
  pose.lean = -dir * 0.16;
  pose.pitch = 0.08;
  pose.shift = glide * 0.18;
  // Keep looking back toward the camera.
  pose.head = [-0.04, -dir * 0.58, dir * 0.1];
  pose.squash = 0.02 * Math.cos(beat * TAU);
  return pose;
}

function sturdy(time) {
  // Low, crouched NY drill bounce with wide alternating outward knee-up kicks.
  const beat = time * 2.35;
  const phase = Math.sin(beat * Math.PI);
  const pulse = Math.abs(phase);
  const lKick = smooth(Math.max(0, phase) / 0.85);
  const rKick = smooth(Math.max(0, -phase) / 0.85);
  const pose = rest();
  pose.smooth = 19;
  pose.pitch = 0.34;
  pose.squash = -0.1 + 0.05 * pulse;
  pose.hop = -0.09 + pulse * 0.12;
  // Wide crouch + sharp alternating outward kicks with bent knees.
  pose.legs[0] = [-0.95 * lKick - 0.22 * (1 - lKick), 0, -0.18 - 0.32 * lKick];
  pose.legs[1] = [-0.95 * rKick - 0.22 * (1 - rKick), 0, 0.18 + 0.32 * rKick];
  pose.knees = [0.55 + 0.85 * lKick, 0.55 + 0.85 * rKick];
  // Punchy alternating cross-body arm pumps.
  pose.arms[0] = [-1.15 - 0.55 * phase, 0.2 * phase, -0.45 + 0.55 * phase];
  pose.arms[1] = [-1.15 + 0.55 * phase, 0.2 * phase, 0.45 + 0.55 * phase];
  pose.turn = 0.34 * phase;
  pose.lean = -0.16 * phase;
  pose.shift = 0.07 * phase;
  pose.head = [0.22 + 0.12 * (1 - pulse), -0.22 * phase, 0.08 * phase];
  return pose;
}

function apple(time) {
  // Smooth 4-bar phrase: (1) steering-wheel drive, (2) overhead apple reach, (3) right dip, (4) left dip.
  const bar = (time / 3.2) % 1;
  const beat = time * TAU * 1.9;
  const sway = Math.sin(beat);
  const dip = 0.5 - 0.5 * Math.cos(beat * 2);
  const wheel = Math.sin(beat * 1.6);
  const wDrive = loopKey(
    [
      [0, 1],
      [0.36, 1],
      [0.48, 0],
      [0.92, 0],
    ],
    bar,
  );
  const wHigh = loopKey(
    [
      [0, 0],
      [0.36, 0],
      [0.48, 1],
      [0.64, 1],
      [0.74, 0],
    ],
    bar,
  );
  const wDip = loopKey(
    [
      [0, 0],
      [0.64, 0],
      [0.74, 1],
      [0.92, 1],
    ],
    bar,
  );
  const dipSide = loopKey(
    [
      [0, 0],
      [0.68, 0],
      [0.76, 1],
      [0.86, 1],
      [0.92, -1],
      [0.98, -1],
    ],
    bar,
  );
  const pose = rest();
  pose.smooth = 14;
  // Blend arm targets smoothly across the 3 motifs.
  const lx = wDrive * (-1.55 + 0.35 * wheel) + wHigh * -0.22 + wDip * -0.85;
  const rx = wDrive * (-1.55 - 0.35 * wheel) + wHigh * -0.22 + wDip * -0.85;
  const lz = wDrive * (-0.34 - 0.18 * wheel) + wHigh * (-2.68 + 0.15 * sway) + wDip * (-1.15 + 0.85 * dipSide);
  const rz = wDrive * (0.34 - 0.18 * wheel) + wHigh * (2.68 + 0.15 * sway) + wDip * (1.15 + 0.85 * dipSide);
  pose.arms[0] = [lx, 0, lz];
  pose.arms[1] = [rx, 0, rz];
  pose.lean = wDrive * (0.14 * sway) + wHigh * (0.08 * sway) + wDip * (0.22 * dipSide);
  pose.shift = wDrive * (0.08 * sway) + wHigh * (0.05 * sway) + wDip * (0.14 * dipSide);
  pose.pitch = -0.05 * wHigh + 0.08 * wDip;
  pose.turn = 0.1 * sway;
  pose.head = [-0.14 * wHigh + 0.06 * wDip, 0.12 * wheel * wDrive, -0.14 * sway * wDrive + 0.24 * dipSide * wDip];
  pose.legs[0] = [-0.12 * dip, 0, -0.16];
  pose.legs[1] = [-0.12 * dip, 0, 0.16];
  pose.knees = [0.22 + 0.38 * dip, 0.22 + 0.38 * dip];
  pose.hop = -0.02 + Math.abs(sway) * 0.06;
  pose.squash = 0.06 * wHigh - 0.04 * dip;
  return pose;
}

function apt(time) {
  // Upbeat alternating stacked-hand bounce straight out in front with double-time knee pops.
  const beat = time * 2.5;
  const alt = Math.sin(beat * Math.PI);
  const bounce = Math.abs(alt);
  const sway = Math.sin(beat * Math.PI * 0.5);
  const pose = rest();
  pose.smooth = 20;
  // Hands angled inward toward center, pumping up/down on each beat.
  pose.arms[0] = [-1.42 - 0.44 * alt, -0.25, 0.36];
  pose.arms[1] = [-1.42 + 0.44 * alt, 0.25, -0.36];
  const knee = 0.18 + 0.52 * (1 - bounce);
  pose.legs[0] = [-0.26 * Math.max(0, alt) - 0.1 * (1 - bounce), 0, -0.14];
  pose.legs[1] = [-0.26 * Math.max(0, -alt) - 0.1 * (1 - bounce), 0, 0.14];
  pose.knees = [knee + 0.2 * Math.max(0, alt), knee + 0.2 * Math.max(0, -alt)];
  pose.hop = -0.03 + bounce * 0.11;
  pose.pitch = 0.1;
  pose.turn = 0.16 * sway;
  pose.lean = 0.1 * sway;
  pose.shift = 0.07 * sway;
  pose.head = [0.16 * (1 - bounce), -0.08 * sway, 0.14 * alt];
  pose.squash = 0.04 * bounce - 0.04 * (1 - bounce);
  return pose;
}

function wednesday(time) {
  // Deadpan gothic groove: smooth-snapped alternating raised asymmetrical arms, head tilts, and a low swoop dip.
  const bar = (time / 1.9) % 1;
  const flip = loopKey(
    [
      [0, -1],
      [0.34, -1],
      [0.5, 1],
      [0.84, 1],
    ],
    bar,
  );
  const dip = loopKey(
    [
      [0, 0],
      [0.2, 0.55],
      [0.42, 0],
      [0.7, 0.55],
      [0.92, 0],
    ],
    bar,
  );
  const pose = rest();
  pose.smooth = 18;
  // One arm high-and-out, the other tucked forward-across, flipping cleanly side to side.
  pose.arms[0] = [-1.05 - 0.42 * flip, 0, -1.95 + 0.95 * flip];
  pose.arms[1] = [-1.05 + 0.42 * flip, 0, 1.95 + 0.95 * flip];
  pose.head = [0.06 + 0.08 * dip, -0.22 * flip, 0.34 * flip];
  pose.lean = -0.16 * flip;
  pose.turn = 0.32 * flip;
  pose.pitch = 0.08 + 0.16 * dip;
  pose.shift = 0.08 * flip;
  pose.legs[0] = [0.14 * flip - 0.2 * dip, 0, -0.14];
  pose.legs[1] = [-0.14 * flip - 0.2 * dip, 0, 0.14];
  pose.knees = [0.12 + 0.62 * dip, 0.12 + 0.62 * dip];
  pose.hop = -0.05 * dip;
  pose.squash = -0.05 * dip;
  return pose;
}

function hype(time) {
  // Deep side lean flipping smoothly every bar, pumping both arms with an energetic single-leg hop.
  const bar = (time / 2.6) % 1;
  const side = loopKey(
    [
      [0, 1],
      [0.38, 1],
      [0.5, -1],
      [0.88, -1],
    ],
    bar,
  );
  const beat = time * 2.6;
  const pump = Math.sin(beat * Math.PI);
  const bounce = Math.abs(pump);
  const lift = Math.max(0, pump);
  const pose = rest();
  pose.smooth = 20;
  pose.lean = side * 0.24;
  pose.pitch = 0.22;
  pose.turn = side * 0.28 + 0.14 * pump;
  pose.shift = side * 0.1;
  pose.arms[0] = [-1.15 + 0.9 * pump, 0, -0.58 - 0.42 * bounce];
  pose.arms[1] = [-1.15 - 0.9 * pump, 0, 0.58 + 0.42 * bounce];
  const rActive = Math.max(0, side);
  const lActive = Math.max(0, -side);
  pose.legs[0] = [-0.62 * lift * lActive - 0.14, 0, -0.18 - 0.16 * lift * lActive];
  pose.legs[1] = [-0.62 * lift * rActive - 0.14, 0, 0.18 + 0.16 * lift * rActive];
  pose.knees = [0.22 + 0.9 * lift * lActive + 0.25 * (1 - bounce), 0.22 + 0.9 * lift * rActive + 0.25 * (1 - bounce)];
  pose.hop = -0.03 + bounce * 0.13;
  pose.squash = -0.05 + 0.06 * bounce;
  pose.head = [0.1, -side * 0.2, -side * 0.14];
  return pose;
}

function orangejustice(time) {
  // Wide-stance knee bounce with big sweeping windshield-wiper alternating arm swings.
  const beat = time * TAU * 1.85;
  const swing = Math.sin(beat);
  const counter = Math.cos(beat);
  const bounce = 0.5 - 0.5 * Math.cos(beat * 2);
  const pose = rest();
  pose.smooth = 15;
  pose.arms[0] = [-0.55 + 0.95 * counter, 0.2 * swing, -1.35 + 1.2 * swing];
  pose.arms[1] = [-0.55 - 0.95 * counter, 0.2 * swing, 1.35 + 1.2 * swing];
  pose.legs[0] = [-0.28 * bounce - 0.15 * Math.max(0, swing), 0, -0.32 - 0.1 * bounce];
  pose.legs[1] = [-0.28 * bounce - 0.15 * Math.max(0, -swing), 0, 0.32 + 0.1 * bounce];
  pose.knees = [0.18 + 0.78 * bounce, 0.18 + 0.78 * bounce];
  pose.lean = 0.22 * swing;
  pose.turn = 0.28 * counter;
  pose.pitch = 0.14 + 0.08 * bounce;
  pose.shift = 0.12 * swing;
  pose.hop = -0.05 + (1 - bounce) * 0.11;
  pose.squash = -0.06 + 0.05 * (1 - bounce);
  pose.head = [0.06, -0.16 * counter, -0.2 * swing];
  return pose;
}

function woah(time) {
  // Alternating left/right: smooth circular scoop wind-up, then a crisp punch-lock & knee drop freeze.
  const cycle = 2.6;
  const bar = (time % cycle) / cycle;
  const side = bar < 0.5 ? 1 : -1;
  const p = (bar % 0.5) * 2;
  const lock = loopKey(
    [
      [0, 0],
      [0.36, 0],
      [0.48, 1],
      [0.82, 1],
    ],
    p,
  );
  const arc = smooth(p / 0.44) * Math.PI * 1.45;
  const wind = 1 - lock;
  const pose = rest();
  pose.smooth = 24;
  pose.arms[0] = [lerp(-0.85 - 0.68 * Math.sin(arc), -1.72, lock), 0, lerp(-0.78 + 0.72 * side * Math.cos(arc), side * 0.52 - 0.1, lock)];
  pose.arms[1] = [lerp(-0.85 - 0.68 * Math.sin(arc), -1.72, lock), 0, lerp(0.78 + 0.72 * side * Math.cos(arc), side * 0.52 + 0.1, lock)];
  pose.turn = wind * (-side * 0.26 * Math.sin(arc)) + lock * (side * 0.3);
  pose.lean = wind * (-side * 0.1 * Math.sin(arc)) + lock * (side * 0.2);
  pose.pitch = 0.06 * wind + 0.22 * lock;
  pose.shift = side * 0.1 * lock;
  pose.legs[0] = [-0.3 * lock, 0, -0.12 - 0.14 * lock];
  pose.legs[1] = [-0.3 * lock, 0, 0.12 + 0.14 * lock];
  pose.knees = [0.16 + 0.72 * lock, 0.16 + 0.72 * lock];
  pose.hop = -0.06 * lock;
  pose.squash = -0.08 * lock;
  pose.head = [0.16 * lock, -side * 0.22 * lock, -side * 0.16 * lock];
  return pose;
}

function afrobeats(time) {
  // ~112 BPM Amapiano / Afrobeats groove: deep bouncy knees, smooth torso isolations, and flowing arm waves.
  const beat = time * 1.88;
  const groove = Math.sin(beat * Math.PI);
  const pulse = 0.5 - 0.5 * Math.cos(beat * TAU);
  const sway = Math.sin(beat * Math.PI * 0.5);
  const wave = Math.sin(beat * Math.PI - 0.8);
  const pose = rest();
  pose.smooth = 14;
  // Loose low-to-mid alternating arm flow with subtle outward groove.
  pose.arms[0] = [-0.65 - 0.45 * wave, 0.25 * groove, -0.58 - 0.48 * Math.max(0, groove)];
  pose.arms[1] = [-0.65 + 0.45 * wave, -0.25 * groove, 0.58 + 0.48 * Math.max(0, -groove)];
  // Alternating bent-knee step & log-drum bounce.
  const lStep = Math.max(0, groove);
  const rStep = Math.max(0, -groove);
  pose.legs[0] = [-0.46 * lStep - 0.14 * pulse, 0, -0.18 - 0.18 * lStep];
  pose.legs[1] = [-0.46 * rStep - 0.14 * pulse, 0, 0.18 + 0.18 * rStep];
  pose.knees = [0.35 + 0.72 * lStep + 0.22 * pulse, 0.35 + 0.72 * rStep + 0.22 * pulse];
  pose.pitch = 0.2 + 0.1 * pulse;
  pose.lean = 0.18 * sway + 0.08 * groove;
  pose.turn = 0.26 * groove;
  pose.shift = 0.12 * sway;
  pose.hop = -0.05 + (1 - pulse) * 0.08;
  pose.squash = -0.06 * pulse;
  pose.head = [0.1 * pulse, -0.14 * groove, -0.14 * sway];
  return pose;
}

function bachata(time) {
  // Classic 8-count Bachata: 1-2-3-tap right, 5-6-7-tap left, with smooth hip sway and framed arms.
  const cycle = (time / 3.4) % 1;
  const shift = loopKey(
    [
      [0, -0.18],
      [0.12, -0.06],
      [0.24, 0.06],
      [0.36, 0.18],
      [0.48, 0.18],
      [0.62, 0.06],
      [0.74, -0.06],
      [0.86, -0.18],
    ],
    cycle,
  );
  // Crisp hip pop + foot tap on counts 4 and 8.
  const tapR = loopKey(
    [
      [0, 0],
      [0.34, 0],
      [0.41, 1],
      [0.49, 0],
    ],
    cycle,
  );
  const tapL = loopKey(
    [
      [0, 0],
      [0.84, 0],
      [0.91, 1],
      [0.99, 0],
    ],
    cycle,
  );
  const step = Math.sin(cycle * TAU * 4);
  const bounce = 0.5 - 0.5 * Math.cos(cycle * TAU * 8);
  const pose = rest();
  pose.smooth = 14;
  // Graceful close-frame partner arms with a gentle sway.
  pose.arms[0] = [-1.05 + 0.12 * step, 0.2, -1.05 - 0.18 * tapL];
  pose.arms[1] = [-1.15 - 0.12 * step, -0.2, 1.18 + 0.18 * tapR];
  pose.legs[0] = [-0.26 * tapL - 0.16 * Math.max(0, step), 0, -0.16 - 0.14 * tapL];
  pose.legs[1] = [-0.26 * tapR - 0.16 * Math.max(0, -step), 0, 0.16 + 0.14 * tapR];
  pose.knees = [0.22 + 0.34 * bounce + 0.52 * tapL, 0.22 + 0.34 * bounce + 0.52 * tapR];
  pose.shift = shift;
  pose.lean = shift * 0.9 + 0.16 * (tapR - tapL);
  pose.turn = 0.22 * (tapL - tapR) + 0.08 * step;
  pose.pitch = 0.06;
  pose.hop = -0.02 + (1 - bounce) * 0.04;
  pose.head = [0.04, 0.1 * (tapR - tapL), -0.12 * (tapR - tapL)];
  return pose;
}

function practice(time) {
  // Studio rehearsal mark-through: relaxed bounce, counting in, marking two angles, then a clean hit.
  const bar = (time / 3.2) % 1;
  const beat = Math.sin(time * TAU * 1.9);
  const nod = 0.5 - 0.5 * Math.cos(time * TAU * 1.9);
  const markL = loopKey(
    [
      [0, 0],
      [0.24, 0],
      [0.32, 1],
      [0.44, 1],
      [0.52, 0],
    ],
    bar,
  );
  const markR = loopKey(
    [
      [0, 0],
      [0.52, 0],
      [0.6, 1],
      [0.72, 1],
      [0.8, 0],
    ],
    bar,
  );
  const hit = loopKey(
    [
      [0, 0],
      [0.78, 0],
      [0.85, 1],
      [0.94, 1],
    ],
    bar,
  );
  const relax = Math.max(0, 1 - markL - markR - hit);
  const pose = rest();
  pose.smooth = 17;
  pose.arms[0] = [
    relax * (-0.55 + 0.25 * beat) + markL * -1.45 + markR * -0.45 + hit * -1.7,
    0,
    relax * -0.28 + markL * -1.1 + markR * -0.25 + hit * -0.85,
  ];
  pose.arms[1] = [
    relax * (-0.55 - 0.25 * beat) + markL * -0.45 + markR * -1.45 + hit * -1.7,
    0,
    relax * 0.28 + markL * 0.25 + markR * 1.1 + hit * 0.85,
  ];
  pose.legs[0] = [-0.2 * markL - 0.14 * hit - 0.1 * nod, 0, -0.14 - 0.12 * hit];
  pose.legs[1] = [-0.2 * markR - 0.14 * hit - 0.1 * nod, 0, 0.14 + 0.12 * hit];
  pose.knees = [0.22 + 0.32 * nod + 0.48 * hit, 0.22 + 0.32 * nod + 0.48 * hit];
  pose.turn = 0.28 * (markR - markL);
  pose.lean = 0.12 * (markR - markL);
  pose.pitch = 0.12 + 0.1 * hit;
  pose.shift = 0.1 * (markR - markL);
  pose.hop = -0.02 + (1 - nod) * 0.04;
  pose.head = [0.16 * nod, -0.22 * (markR - markL), 0.08 * beat * relax];
  return pose;
}

function ballroom(time) {
  // Sweeping 3/4 waltz comeback: poised wide frame, rise-and-fall glide, gentle turn, and a graceful dip.
  const bar = (time / 3.6) % 1;
  const waltz = 0.5 - 0.5 * Math.cos(bar * TAU * 2);
  const glide = Math.sin(bar * TAU);
  const dip = loopKey(
    [
      [0, 0],
      [0.68, 0],
      [0.8, 1],
      [0.9, 1],
    ],
    bar,
  );
  const pose = rest();
  pose.smooth = 11;
  // Classic elevated ballroom frame opening slightly on the dip.
  pose.arms[0] = [-0.72 - 0.22 * waltz, 0.25, -1.58 - 0.35 * dip];
  pose.arms[1] = [-0.95 - 0.18 * waltz, -0.25, 1.52 + 0.42 * dip];
  pose.legs[0] = [-0.28 * glide - 0.32 * dip, 0, -0.14 - 0.18 * dip];
  pose.legs[1] = [0.28 * glide + 0.18 * dip, 0, 0.14 + 0.12 * dip];
  pose.knees = [0.1 + 0.28 * (1 - waltz) + 0.65 * dip, 0.1 + 0.28 * (1 - waltz) + 0.25 * dip];
  pose.hop = 0.08 * waltz - 0.07 * dip;
  pose.shift = 0.2 * glide;
  pose.turn = 0.65 * Math.sin(bar * TAU) + 0.28 * dip;
  pose.lean = 0.12 * glide - 0.22 * dip;
  pose.pitch = -0.08 * waltz + 0.18 * dip;
  pose.squash = 0.05 * waltz - 0.05 * dip;
  pose.head = [-0.1 * waltz + 0.12 * dip, -0.32 * Math.sin(bar * TAU), 0.14 * glide - 0.18 * dip];
  return pose;
}

function nostalgic(time) {
  // Throwback 90s/Y2K remix groove: smooth two-step with playful alternating scooping arms and chest pop.
  const beat = time * 2.15;
  const step = Math.sin(beat * Math.PI);
  const bounce = Math.abs(step);
  const bar = Math.sin(beat * Math.PI * 0.5);
  const scoop = time * TAU * 2.15;
  const pose = rest();
  pose.smooth = 15;
  // Classic throwback circular arm scoop / alternating double-pump.
  pose.arms[0] = [-0.95 - 0.55 * Math.sin(scoop), 0.2 * step, -0.55 + 0.48 * Math.cos(scoop)];
  pose.arms[1] = [-0.95 + 0.55 * Math.sin(scoop), -0.2 * step, 0.55 + 0.48 * Math.cos(scoop)];
  const lOut = Math.max(0, step);
  const rOut = Math.max(0, -step);
  pose.legs[0] = [-0.38 * lOut + 0.12 * rOut, 0, -0.2 - 0.16 * lOut];
  pose.legs[1] = [-0.38 * rOut + 0.12 * lOut, 0, 0.2 + 0.16 * rOut];
  pose.knees = [0.22 + 0.62 * (1 - bounce) + 0.25 * lOut, 0.22 + 0.62 * (1 - bounce) + 0.25 * rOut];
  pose.shift = 0.14 * bar;
  pose.lean = 0.16 * bar;
  pose.turn = 0.24 * step;
  pose.pitch = 0.14 - 0.08 * bounce;
  pose.hop = -0.03 + bounce * 0.09;
  pose.squash = -0.05 + 0.05 * bounce;
  pose.head = [0.12 * (1 - bounce), -0.14 * step, -0.12 * bar];
  return pose;
}

function wellness(time) {
  // Slow flowing mindful-movement sway: deep inhale reach overhead, soft exhale roll down and side wave.
  const breath = (time / 4.2) % 1;
  const inhale = 0.5 - 0.5 * Math.cos(breath * TAU);
  const sway = Math.sin(breath * TAU);
  const drift = Math.sin(breath * TAU * 0.5);
  const pose = rest();
  pose.smooth = 8;
  // Arms float smoothly from low relaxed gather wide up overhead and back down.
  pose.arms[0] = [lerp(-0.45, -0.2, inhale) + 0.2 * sway, 0, lerp(-0.35, -2.72, inhale) + 0.25 * sway];
  pose.arms[1] = [lerp(-0.45, -0.2, inhale) - 0.2 * sway, 0, lerp(0.35, 2.72, inhale) + 0.25 * sway];
  const bend = 1 - inhale;
  pose.legs[0] = [-0.18 * bend, 0, -0.18];
  pose.legs[1] = [-0.18 * bend, 0, 0.18];
  pose.knees = [0.12 + 0.56 * bend, 0.12 + 0.56 * bend];
  pose.pitch = lerp(0.18, -0.1, inhale);
  pose.lean = 0.16 * sway;
  pose.turn = 0.22 * sway;
  pose.shift = 0.14 * sway;
  pose.hop = -0.04 * bend + 0.04 * inhale;
  pose.squash = -0.04 * bend + 0.06 * inhale;
  pose.head = [lerp(0.14, -0.16, inhale), -0.1 * drift, -0.12 * sway];
  return pose;
}
