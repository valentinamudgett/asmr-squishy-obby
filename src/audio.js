import { CreateAudioEngineAsync, CreateSoundAsync, CreateSoundBufferAsync } from "@babylonjs/core";
import boomUrl from "../sounds/boom.mp3?url";
import butterUrl from "../sounds/butter.mp3?url";
import crunchUrl from "../sounds/crunch.mp3?url";
import menuMusicUrl from "../sounds/menu-music.mp3?url";
import walkingUrl from "../sounds/walking.mp3?url";
import { songById } from "./songs.js";

const COOLDOWN_MS = 55;
const CRUNCH_OFFSET = 0.05;
const BOOM_FILE = "sounds/boom.mp3";
/** Falling yell, then the puff. The pink puff in boom.js is shorter than the boom file. */
export const LAVA_SCREAM_SECONDS = 0.58;
/** Pink puff length. sounds/boom.mp3 keeps playing after the puff ends. */
export const LAVA_BOOM_SECONDS = 0.4;
const LAVA_PEAK = 0.74;
const MENU_VOLUME = 0.5;
/** Kept under the crunches so the pads stay the loudest thing on the course. */
const SONG_VOLUME = 0.32;
const GAG_LOCK_MS = (LAVA_SCREAM_SECONDS + LAVA_BOOM_SECONDS + 0.35) * 1000;

export async function createAudio() {
  const audioEngine = await CreateAudioEngineAsync({
    disableDefaultUI: true,
    volume: 1,
  });
  const effects = await audioEngine.createBusAsync("effects");
  // Decoded once and shared by every pad's spatial sound.
  const crunchBuffer = await CreateSoundBufferAsync(crunchUrl, {}, audioEngine);
  const butterBuffer = await CreateSoundBufferAsync(butterUrl, {}, audioEngine);
  const walking = await CreateSoundAsync("walking", walkingUrl, { loop: true, outBus: effects, volume: 0.6 }, audioEngine);
  const screamBuffer = await synthBuffer(LAVA_SCREAM_SECONDS, renderScream);
  const screamSound = await CreateSoundAsync(
    "lava-scream",
    screamBuffer,
    { outBus: effects, volume: 0.68, maxInstances: 1 },
    audioEngine,
  );
  // Non-positional bed on the effects bus. A second play while this is running would cut the first.
  const boomSound = await CreateSoundAsync(
    "boom",
    boomUrl,
    { outBus: effects, volume: 1, maxInstances: 1 },
    audioEngine,
  );
  const boomSeconds = boomSound.buffer.duration;
  const menuMusic = createTrack(menuMusicUrl, MENU_VOLUME);
  // Course songs start buffering the first time they are picked and stay cached after that.
  const songTracks = new Map();
  let songId = null;
  let courseMusic = null;

  function songTrack(id) {
    let track = songTracks.get(id);
    if (!track) {
      track = createTrack(songById(id).url, SONG_VOLUME);
      songTracks.set(id, track);
    }
    return track;
  }

  let unlocked = false;
  let unlockPromise = null;
  let menuWanted = false;
  let walkingOn = false;
  let screamLock = 0;
  let boomLock = 0;
  const cues = [];

  function playGag(sound, name, volume, file) {
    if (!unlocked || audioEngine.volume <= 0) return false;
    try {
      sound.play({ volume });
    } catch (error) {
      console.warn(`Lava ${name} failed`, error);
      return false;
    }
    const clock = audioEngine.audioContext ?? audioEngine._audioContext;
    cues.push({
      name,
      file: file ?? null,
      sound: sound.name,
      bufferSeconds: sound.buffer?.duration ?? null,
      at: clock?.currentTime ?? null,
      wall: performance.now(),
      instances: sound.activeInstancesCount,
    });
    if (cues.length > 12) cues.shift();
    console.info(file ? `lava ${name} ${file}` : `lava ${name}`);
    return true;
  }

  /** Menu track while a menu is up, the picked song on the course. Each resumes where it paused. */
  function applyMenuMusic() {
    if (!unlocked) return;
    menuMusic.set(menuWanted);
    courseMusic?.set(!menuWanted);
  }

  function setCourseSong(id) {
    const next = songById(id).id;
    if (next === songId) return;
    songId = next;
    courseMusic?.stop();
    courseMusic = songTrack(next);
    applyMenuMusic();
  }

  // A soft engine hum for city driving, made on first use and left running quietly at zero volume.
  let engine = null;
  function setEngine(level, loudness = 1) {
    const ctx = audioEngine.audioContext ?? audioEngine._audioContext;
    if (!unlocked || !ctx) return;
    const on = level > 0 && loudness > 0 && audioEngine.volume > 0;
    if (!engine) {
      if (!on) return;
      const tone = ctx.createOscillator();
      tone.type = "sawtooth";
      const rumble = ctx.createOscillator();
      rumble.type = "triangle";
      const soft = ctx.createBiquadFilter();
      soft.type = "lowpass";
      soft.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      tone.connect(soft);
      rumble.connect(soft);
      soft.connect(gain);
      gain.connect(ctx.destination);
      tone.start();
      rumble.start();
      engine = { tone, rumble, gain };
    }
    const now = ctx.currentTime;
    const speed = Math.max(0, Math.min(1, level));
    engine.tone.frequency.setTargetAtTime(46 + speed * 92, now, 0.08);
    engine.rumble.frequency.setTargetAtTime(23 + speed * 46, now, 0.08);
    engine.gain.gain.setTargetAtTime(on ? (0.028 + speed * 0.03) * loudness : 0, now, 0.12);
  }

  // A fountain's trickle: a soft wobbling noise bed with little plips on top, made on first use.
  let drip = null;
  function setDrip(level) {
    const ctx = audioEngine.audioContext ?? audioEngine._audioContext;
    if (!unlocked || !ctx) return;
    const near = Math.max(0, Math.min(1, level));
    const on = near > 0 && audioEngine.volume > 0;
    if (!drip) {
      if (!on) return;
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1500;
      band.Q.value = 0.8;
      // Swinging the band around makes the hiss babble like running water.
      const wobble = ctx.createOscillator();
      wobble.frequency.value = 2.7;
      const wobbleDepth = ctx.createGain();
      wobbleDepth.gain.value = 450;
      wobble.connect(wobbleDepth);
      wobbleDepth.connect(band.frequency);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(band);
      band.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      wobble.start();
      drip = { gain, next: 0 };
    }
    const now = ctx.currentTime;
    const loud = near * near;
    drip.gain.gain.setTargetAtTime(on ? loud * 0.035 : 0, now, 0.25);
    if (!on) return;
    if (drip.next < now) drip.next = now + Math.random() * 0.15;
    while (drip.next < now + 0.1) {
      plip(ctx, drip.next, loud * (0.05 + Math.random() * 0.05));
      drip.next += 0.12 + Math.random() * 0.5;
    }
  }

  function unlock() {
    if (!unlockPromise) {
      unlockPromise = audioEngine.unlockAsync().then(() => {
        unlocked = true;
        applyMenuMusic();
      });
    }
    return unlockPromise;
  }

  return {
    audioEngine,
    effects,
    get unlocked() {
      return unlocked;
    },
    /** City driving. 0 is silent, and anything above idles up to full speed at 1. Loudness scales it per ride. */
    setEngine,
    /** A fountain trickling nearby. 0 is silent, 1 is standing right next to it. */
    setDrip,
    unlock,
    /** Loop the start-menu track while a menu is up, and the picked song on the course. */
    setMenuMusic(on) {
      menuWanted = on;
      applyMenuMusic();
    },
    /** Switches the course song. The new one starts from the top. */
    setCourseSong,
    get menuMusicPlaying() {
      return menuMusic.playing;
    },
    get courseSong() {
      return songId;
    },
    get courseMusicPlaying() {
      return courseMusic?.playing ?? false;
    },
    /** Every music file that is sounding right now. More than one means tracks are overlapping. */
    get musicPlaying() {
      return [["menu", menuMusic], ...songTracks].filter(([, track]) => track.playing).map(([id]) => id);
    },
    async attachPad(pad) {
      const butter = pad.food === "butter";
      pad.landOffset = butter ? 0 : CRUNCH_OFFSET;
      pad.landSound = await CreateSoundAsync(
        `${pad.id}-land`,
        butter ? butterBuffer : crunchBuffer,
        {
          spatialEnabled: true,
          spatialAutoUpdate: true,
          spatialMinDistance: 1.5,
          spatialMaxDistance: 28,
          spatialRolloffFactor: 1.2,
          spatialDistanceModel: "linear",
          maxInstances: 2,
          outBus: effects,
          volume: 1,
        },
        audioEngine,
      );
      pad.landSound.spatial.attach(pad.mesh);
      pad.lastCrunch = 0;
      if (pad.removed) pad.landSound.dispose();
    },
    detachPad(pad) {
      pad.landSound?.dispose();
      pad.landSound = null;
    },
    crunch(pad, impact) {
      if (!unlocked || !pad.landSound) return;
      const now = performance.now();
      if (now - pad.lastCrunch < COOLDOWN_MS) return;
      pad.lastCrunch = now;
      const strength = Math.max(0, Math.min(1, impact / 11));
      const volume = 0.55 + strength * 0.45;
      pad.landSound.play({ startOffset: pad.landOffset, volume });
    },
    setWalking(active) {
      if (!unlocked || active === walkingOn) return;
      walkingOn = active;
      if (active) walking.play();
      else walking.stop();
    },
    attachListener(camera) {
      audioEngine.listener.attach(camera);
    },
    /** One yell per fall. Ignored if a gag is already sounding. */
    scream() {
      const now = performance.now();
      if (now < screamLock) return false;
      screamLock = now + GAG_LOCK_MS;
      return playGag(screamSound, "scream", 0.68);
    },
    /** One boom file per fall, starting with the puff. A long take plays out and will not stack. */
    boom() {
      const now = performance.now();
      if (now < boomLock || boomSound.activeInstancesCount > 0) return false;
      const played = playGag(boomSound, "boom", 1, BOOM_FILE);
      if (played) boomLock = now + boomSeconds * 1000;
      return played;
    },
    /**
     * A synth zap: "pew" for a blaster shot, "thump" when something gets hit, "clank" for metal
     * snapping together, "ding" for an elevator arriving, "horn" for your car, "honk" for traffic behind you,
     * "bell" for the bike.
     */
    blip(kind) {
      const ctx = audioEngine.audioContext ?? audioEngine._audioContext;
      if (!unlocked || !ctx || audioEngine.volume <= 0) return;
      if (kind === "bell") {
        const now = ctx.currentTime;
        // Ring-ring: two quick strikes, each a bright tone with a clangy overtone.
        for (const start of [now, now + 0.16]) {
          for (const [pitch, level] of [[2093, 0.08], [5340, 0.025]]) {
            const tone = ctx.createOscillator();
            tone.type = "sine";
            tone.frequency.setValueAtTime(pitch, start);
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.setValueAtTime(level, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
            tone.connect(gain);
            gain.connect(ctx.destination);
            tone.start(start);
            tone.stop(start + 0.6);
          }
        }
        return;
      }
      if (kind === "ding") {
        const now = ctx.currentTime;
        [1319, 1047].forEach((pitch, index) => {
          const start = now + index * 0.28;
          const tone = ctx.createOscillator();
          tone.type = "sine";
          tone.frequency.setValueAtTime(pitch, start);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.setValueAtTime(0.16, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
          tone.connect(gain);
          gain.connect(ctx.destination);
          tone.start(start);
          tone.stop(start + 0.9);
        });
        return;
      }
      if (kind === "flush") {
        const now = ctx.currentTime;
        const length = 1.1;
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(280, now + length);
        filter.Q.value = 1.6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + length);
        noise.connect(filter).connect(gain).connect(ctx.destination);
        noise.start(now);
        noise.stop(now + length);
        return;
      }
      if (kind === "pop") {
        const now = ctx.currentTime;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        gain.connect(ctx.destination);
        const tone = ctx.createOscillator();
        tone.type = "sine";
        tone.frequency.setValueAtTime(360, now);
        tone.frequency.exponentialRampToValueAtTime(680, now + 0.08);
        tone.connect(gain);
        tone.start(now);
        tone.stop(now + 0.09);
        return;
      }
      if (kind === "clank") {
        const now = ctx.currentTime;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        gain.connect(ctx.destination);
        // Two clashing square tones ring like struck metal.
        for (const pitch of [740, 1130]) {
          const tone = ctx.createOscillator();
          tone.type = "square";
          tone.frequency.setValueAtTime(pitch, now);
          tone.frequency.exponentialRampToValueAtTime(pitch * 0.82, now + 0.18);
          tone.connect(gain);
          tone.start(now);
          tone.stop(now + 0.18);
        }
        return;
      }
      if (kind === "horn" || kind === "honk") {
        const now = ctx.currentTime;
        const far = kind === "honk";
        const length = far ? 0.32 : 0.42;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(far ? 0.035 : 0.09, now + 0.03);
        gain.gain.setValueAtTime(far ? 0.035 : 0.09, now + length - 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + length);
        gain.connect(ctx.destination);
        // Two notes a third apart, like a little car's beep.
        for (const pitch of far ? [330, 415] : [392, 494]) {
          const tone = ctx.createOscillator();
          tone.type = "sawtooth";
          tone.frequency.setValueAtTime(pitch, now);
          const soft = ctx.createBiquadFilter();
          soft.type = "lowpass";
          soft.frequency.setValueAtTime(1600, now);
          tone.connect(soft);
          soft.connect(gain);
          tone.start(now);
          tone.stop(now + length);
        }
        return;
      }
      const pew = kind === "pew";
      const length = pew ? 0.14 : 0.22;
      const now = ctx.currentTime;
      const tone = ctx.createOscillator();
      tone.type = pew ? "square" : "triangle";
      tone.frequency.setValueAtTime(pew ? 1100 : 220, now);
      tone.frequency.exponentialRampToValueAtTime(pew ? 240 : 60, now + length);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(pew ? 0.06 : 0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + length);
      tone.connect(gain);
      gain.connect(ctx.destination);
      tone.start(now);
      tone.stop(now + length);
    },
    get cues() {
      return cues;
    },
    get lavaVoices() {
      return {
        scream: screamSound.activeInstancesCount,
        boom: boomSound.activeInstancesCount,
      };
    },
    screamSeconds: screamBuffer.duration,
    boomSeconds,
    boomFile: BOOM_FILE,
  };
}

/**
 * A looping music file on a plain <audio> element. Babylon streaming sounds are not used here:
 * one paused before it finished starting gets replayed on the next click or key press, which
 * layered two songs. `paused` on the element flips the moment play() or pause() is called,
 * so it is always the state that was last asked for.
 */
function createTrack(url, volume) {
  const element = new Audio(url);
  element.loop = true;
  element.preload = "auto";
  element.volume = volume;
  return {
    get playing() {
      return !element.paused;
    },
    set(on) {
      if (on && element.paused) {
        // An AbortError here only means a later pause() won, which is what was wanted.
        element.play().catch((error) => {
          if (error.name !== "AbortError") console.warn("Music failed to play", error);
        });
      } else if (!on && !element.paused) {
        element.pause();
      }
    },
    stop() {
      element.pause();
      element.currentTime = 0;
    },
  };
}

/** One water drop at `start`: a sine whose pitch flicks up, like a drip landing in a bowl. */
function plip(ctx, start, level) {
  const pitch = 650 + Math.random() * 900;
  const tone = ctx.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(pitch, start);
  tone.frequency.exponentialRampToValueAtTime(pitch * 2.1, start + 0.05);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
  tone.connect(gain);
  gain.connect(ctx.destination);
  tone.start(start);
  tone.stop(start + 0.1);
}

function synthBuffer(seconds, render) {
  const rate = 44100;
  const context = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate);
  render(context, seconds);
  return context.startRendering().then((rendered) => {
    peakNormalize(rendered, LAVA_PEAK);
    // A buffer from OfflineAudioContext is locked to that context. Playback uses the
    // engine's AudioContext, which rejects it, so the yell never starts.
    const free = new AudioBuffer({
      length: rendered.length,
      numberOfChannels: rendered.numberOfChannels,
      sampleRate: rendered.sampleRate,
    });
    for (let channel = 0; channel < rendered.numberOfChannels; channel += 1) {
      free.copyToChannel(rendered.getChannelData(channel), channel);
    }
    return free;
  });
}

function peakNormalize(buffer, peak) {
  let max = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) max = Math.max(max, Math.abs(data[i]));
  }
  if (max < 1e-4) return;
  const gain = peak / max;
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] *= gain;
  }
}

/** A short falling "yaah": triangle plus a quiet saw through vowel formants. */
function renderScream(ctx, seconds) {
  const voice = ctx.createOscillator();
  voice.type = "triangle";
  voice.frequency.setValueAtTime(540, 0);
  voice.frequency.exponentialRampToValueAtTime(190, seconds * 0.94);

  const buzz = ctx.createOscillator();
  buzz.type = "sawtooth";
  buzz.frequency.setValueAtTime(546, 0);
  buzz.frequency.exponentialRampToValueAtTime(188, seconds * 0.94);
  const buzzGain = ctx.createGain();
  buzzGain.gain.value = 0.16;

  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 5.6;
  const vibratoGain = ctx.createGain();
  vibratoGain.gain.setValueAtTime(7, 0);
  vibratoGain.gain.linearRampToValueAtTime(16, seconds * 0.8);
  vibrato.connect(vibratoGain);
  vibratoGain.connect(voice.frequency);
  vibratoGain.connect(buzz.frequency);

  const mix = ctx.createGain();
  voice.connect(mix);
  buzz.connect(buzzGain);
  buzzGain.connect(mix);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.exponentialRampToValueAtTime(0.22, 0.03);
  master.gain.setValueAtTime(0.2, seconds * 0.62);
  master.gain.exponentialRampToValueAtTime(0.001, seconds);

  const formants = [
    { from: 820, to: 640, q: 7, gain: 1 },
    { from: 1900, to: 1120, q: 6, gain: 0.55 },
    { from: 2750, to: 2460, q: 5, gain: 0.2 },
  ];
  for (const formant of formants) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = formant.q;
    filter.frequency.setValueAtTime(formant.from, 0);
    filter.frequency.exponentialRampToValueAtTime(formant.to, seconds * 0.9);
    const gain = ctx.createGain();
    gain.gain.value = formant.gain;
    mix.connect(filter);
    filter.connect(gain);
    gain.connect(master);
  }

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3400;
  tone.Q.value = 0.4;
  master.connect(tone);
  tone.connect(ctx.destination);

  voice.start(0);
  buzz.start(0);
  vibrato.start(0);
  voice.stop(seconds);
  buzz.stop(seconds);
  vibrato.stop(seconds);
}

