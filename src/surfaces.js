import { BaseTexture, Color3, DynamicTexture, FresnelParameters, StandardMaterial, Texture } from "@babylonjs/core";
import { mulberry32 } from "./geometry.js";

const cache = new WeakMap();
const shared = new WeakSet();

function cached(scene, key, make) {
  let entries = cache.get(scene);
  if (!entries) {
    entries = new Map();
    cache.set(scene, entries);
  }
  if (!entries.has(key)) {
    const made = make();
    for (const texture of made instanceof BaseTexture ? [made] : Object.values(made)) shared.add(texture);
    entries.set(key, made);
  }
  return entries.get(key);
}

/**
 * Disposes `material` and the textures only it uses. The textures made here are shared by every
 * material in the scene that uses them, so they stay.
 */
export function disposeMaterial(material) {
  for (const texture of material.getActiveTextures()) {
    if (!shared.has(texture)) texture.dispose();
  }
  material.dispose(false, false);
}

/** A tiling height field of `size` squared, with helpers that wrap round the edges. */
function field(size) {
  const data = new Float32Array(size * size);
  const at = (x, y) => ((((y % size) + size) % size) * size + (((x % size) + size) % size));
  return {
    data,
    add(x, y, value) {
      data[at(Math.round(x), Math.round(y))] += value;
    },
    get(x, y) {
      return data[at(x, y)];
    },
    normalize() {
      let low = Infinity;
      let high = -Infinity;
      for (const value of data) {
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      const span = high - low || 1;
      for (let i = 0; i < data.length; i += 1) data[i] = (data[i] - low) / span;
    },
    blur() {
      const copy = Float32Array.from(data);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          let sum = 0;
          for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) sum += copy[at(x + dx, y + dy)];
          data[at(x, y)] = sum / 9;
        }
      }
    },
  };
}

function wrapped(texture) {
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  return texture;
}

/** Bakes a height field into a tangent-space normal map. */
function normalMap(scene, name, size, height, strength) {
  const texture = wrapped(new DynamicTexture(name, { width: size, height: size }, scene, true));
  const ctx = texture.getContext();
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (height.get(x + 1, y) - height.get(x - 1, y)) * strength;
      const dy = (height.get(x, y + 1) - height.get(x, y - 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = Math.round(((-dx / length) * 0.5 + 0.5) * 255);
      image.data[i + 1] = Math.round(((-dy / length) * 0.5 + 0.5) * 255);
      image.data[i + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.update();
  return texture;
}

/** Bakes a height field into a gray texture between `low` and `high`, warmed by `tint`. */
function toneMap(scene, name, size, height, low, high, tint = [1, 1, 1]) {
  const texture = wrapped(new DynamicTexture(name, { width: size, height: size }, scene, true));
  const ctx = texture.getContext();
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const tone = low + (high - low) * height.data[i];
    image.data[i * 4] = Math.round(Math.min(1, tone * tint[0]) * 255);
    image.data[i * 4 + 1] = Math.round(Math.min(1, tone * tint[1]) * 255);
    image.data[i * 4 + 2] = Math.round(Math.min(1, tone * tint[2]) * 255);
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  texture.update();
  return texture;
}

/**
 * Coarse animal fur combed along +v: thousands of overlapping hairs, each darker at the root.
 * `color` is a near-white grain to multiply over a tint, and `bump` is its normal map.
 */
export function furTextures(scene) {
  return cached(scene, "fur", () => {
    const size = 256;
    const height = field(size);
    const rand = mulberry32(71);
    for (let i = 0; i < 5200; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const length = 10 + rand() * 18;
      const lean = (rand() - 0.5) * 0.5;
      const weight = 0.5 + rand() * 0.8;
      for (let k = 0; k < length; k += 1) {
        const t = k / length;
        height.add(x + lean * k, y + k, weight * (0.35 + 0.65 * t));
      }
    }
    height.normalize();
    return {
      color: toneMap(scene, "furGrain", size, height, 0.62, 1.08, [1, 0.97, 0.93]),
      bump: normalMap(scene, "furBump", size, height, 3.2),
    };
  });
}

/** Short soft pile, like a plush toy's minky fabric. */
export function plushTextures(scene) {
  return cached(scene, "plush", () => {
    const size = 128;
    const height = field(size);
    const rand = mulberry32(113);
    for (let i = 0; i < 9000; i += 1) height.add(rand() * size, rand() * size, 0.4 + rand());
    height.blur();
    height.normalize();
    return {
      color: toneMap(scene, "plushGrain", size, height, 0.84, 1.04),
      bump: normalMap(scene, "plushBump", size, height, 2.4),
    };
  });
}

/** A plain cotton weave: over-under threads both ways, with a little slub. */
export function weaveBump(scene) {
  return fabricTextures(scene, "cotton").bump;
}

/**
 * Tileable cloth maps cached per weave kind ("cotton", "denim", or "rib").
 * `grain` is a near-white luminance map for solid fabrics; `bump` is its normal map.
 */
export function fabricTextures(scene, kind = "cotton") {
  const key = kind === "denim" || kind === "rib" ? kind : "cotton";
  return cached(scene, `fabric-${key}`, () => {
    const size = 256;
    const height = field(size);
    const rand = mulberry32(key === "denim" ? 17 : key === "rib" ? 29 : 5);
    if (key === "denim") {
      // Diagonal 3/1 twill ridges with faint indigo/white yarn slub.
      const period = 8;
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const phase = (x + y * 2) % period;
          const ridge = phase < 5 ? 0.72 + Math.sin((phase / 5) * Math.PI) * 0.28 : 0.28 + Math.sin(((phase - 5) / 3) * Math.PI) * 0.16;
          const warp = Math.sin((x / 2) * Math.PI) * 0.08;
          height.add(x, y, ridge + warp + (rand() - 0.5) * 0.14);
        }
      }
    } else if (key === "rib") {
      // Soft vertical knit wales with fine stitch chevrons.
      const pitch = 8;
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const u = (x % pitch) / pitch;
          const wale = Math.sin(u * Math.PI);
          const stitch = Math.sin(((y + Math.abs(u - 0.5) * pitch * 1.4) / 5) * Math.PI * 2) * 0.14;
          height.add(x, y, wale * 0.85 + stitch + (rand() - 0.5) * 0.12);
        }
      }
    } else {
      // Fine over-under cotton weave with gentle yarn thickness variation.
      const pitch = 4;
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const warp = Math.floor(x / pitch);
          const weft = Math.floor(y / pitch);
          const over = (warp + weft) % 2 === 0;
          const across = Math.sin(((x % pitch) / pitch) * Math.PI);
          const down = Math.sin(((y % pitch) / pitch) * Math.PI);
          const slub = Math.sin(warp * 1.7 + weft * 0.13) * 0.06 + Math.sin(weft * 1.9 + warp * 0.11) * 0.06;
          height.add(x, y, (over ? across * 0.9 + down * 0.3 : down * 0.9 + across * 0.3) + slub + rand() * 0.14);
        }
      }
    }
    height.normalize();
    const bump = normalMap(scene, `fabricBump-${key}`, size, height, key === "denim" ? 2.4 : key === "rib" ? 2.6 : 1.9);
    const grain = toneMap(scene, `fabricGrain-${key}`, size, height, key === "denim" ? 0.82 : key === "rib" ? 0.84 : 0.89, 1.05);
    const scale = key === "rib" ? 12 : 16;
    bump.uScale = scale;
    bump.vScale = scale;
    bump.level = key === "denim" ? 0.78 : key === "rib" ? 0.82 : 0.68;
    grain.uScale = scale;
    grain.vScale = scale;
    return { bump, grain };
  });
}

/** Fine pebbled grain for shoe leather and belts. */
function leatherBump(scene) {
  return cached(scene, "leatherBump", () => {
    const size = 128;
    const height = field(size);
    const rand = mulberry32(61);
    for (let i = 0; i < 1800; i += 1) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 1.2 + rand() * 1.8;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const d = Math.hypot(dx, dy) / r;
          if (d < 1) height.add(cx + dx, cy + dy, (1 - d * d) * 0.65);
        }
      }
    }
    height.blur();
    height.normalize();
    const bump = normalMap(scene, "leatherPebble", size, height, 1.4);
    bump.uScale = 10;
    bump.vScale = 10;
    bump.level = 0.35;
    return bump;
  });
}

/** Fine skin texture: soft pores and a faint mottling. */
function skinBump(scene) {
  return cached(scene, "skinBump", () => {
    const size = 256;
    const height = field(size);
    const rand = mulberry32(37);
    for (let i = 0; i < 2600; i += 1) height.add(rand() * size, rand() * size, -1 - rand());
    for (let i = 0; i < 400; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      for (let k = 0; k < 6; k += 1) height.add(x + k, y + k * 0.3, 0.4);
    }
    height.blur();
    height.normalize();
    const texture = normalMap(scene, "skinPores", size, height, 0.8);
    texture.uScale = 7;
    texture.vScale = 7;
    return texture;
  });
}

/**
 * Layered hair strands running along +v: broad lock clumps, medium flowing strands, and fine
 * silky filaments. `specular` adds soft horizontal sheen bands across the strands so light
 * catches the crown and mid-lengths like real combed hair.
 */
export function hairTextures(scene) {
  return cached(scene, "hair", () => {
    const size = 512;
    const height = field(size);
    const rand = mulberry32(97);
    const stroke = (count, lenMin, lenMax, width, weightMin, weightMax, waveAmp, waveFreq, swayMax) => {
      for (let i = 0; i < count; i += 1) {
        const x0 = rand() * size;
        const y0 = rand() * size;
        const length = lenMin + rand() * (lenMax - lenMin);
        const weight = weightMin + rand() * (weightMax - weightMin);
        const phase = rand() * Math.PI * 2;
        const sway = (rand() - 0.5) * swayMax;
        for (let k = 0; k < length; k += 1) {
          const t = k / length;
          const env = Math.sin(t * Math.PI) ** 0.45;
          const x = x0 + Math.sin(k * waveFreq + phase) * waveAmp + sway * k;
          const y = y0 + k;
          for (let dx = -width; dx <= width; dx += 1) {
            const falloff = width === 0 ? 1 : 1 - Math.abs(dx) / (width + 1);
            height.add(x + dx, y, weight * env * falloff);
          }
        }
      }
    };
    // Broad clumps for soft lock-to-lock depth, then medium and fine silky strands.
    stroke(140, 220, 440, 4, 0.35, 0.75, 2.2, 0.025, 0.04);
    stroke(1400, 110, 260, 1, 0.45, 0.95, 1.8, 0.038, 0.07);
    stroke(2800, 55, 160, 0, 0.4, 0.85, 1.1, 0.055, 0.09);
    height.normalize();

    const sheen = field(size);
    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      // Two soft "angel-ring" highlight bands along the lock length.
      const bandA = Math.exp(-(((v - 0.28) / 0.14) ** 2));
      const bandB = Math.exp(-(((v - 0.64) / 0.18) ** 2)) * 0.65;
      const band = 0.28 + 0.72 * Math.min(1, bandA + bandB);
      for (let x = 0; x < size; x += 1) {
        const ridge = height.get(x, y) ** 1.35;
        sheen.data[y * size + x] = Math.min(1, ridge * band * 1.15);
      }
    }

    const color = toneMap(scene, "hairGrain", size, height, 0.58, 1.14, [1, 0.985, 0.965]);
    const bump = normalMap(scene, "hairBump", size, height, 3.2);
    const specular = toneMap(scene, "hairSpec", size, sheen, 0.12, 1.0);
    for (const tex of [color, bump, specular]) {
      tex.uScale = 2;
      tex.vScale = 1;
    }
    bump.level = 0.72;
    return { color, bump, specular };
  });
}

/** Silky hair material: strand grain, bump, specular bands, and a color-matched grazing rim sheen. */
export function hairMaterial(scene, name) {
  const strands = hairTextures(scene);
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = Color3.White();
  material.diffuseTexture = strands.color;
  material.bumpTexture = strands.bump;
  material.specularTexture = strands.specular;
  material.specularPower = 34;
  material.backFaceCulling = false;
  material.twoSidedLighting = true;
  material.specularFresnelParameters = new FresnelParameters();
  material.specularFresnelParameters.bias = 0.12;
  material.specularFresnelParameters.power = 2.2;
  material.specularFresnelParameters.rightColor = new Color3(0.55, 0.55, 0.55);
  material.specularFresnelParameters.leftColor = new Color3(1.25, 1.25, 1.25);
  material.emissiveFresnelParameters = new FresnelParameters();
  material.emissiveFresnelParameters.bias = 0.22;
  material.emissiveFresnelParameters.power = 3.0;
  material.emissiveFresnelParameters.rightColor = Color3.Black();
  tintHair(material, "#6a4330");
  return material;
}

/** Matches the hair's glossy sheen and grazing rim glow to `hairColor` (a hex string or "rainbow"). */
export function tintHair(material, hairColor) {
  const base = hairColor === "rainbow" ? new Color3(0.95, 0.9, 0.98) : Color3.FromHexString(hairColor);
  // Real hair's primary specular is slightly lifted toward warm white; secondary glow follows the dye.
  material.specularColor = Color3.Lerp(base, new Color3(1, 0.96, 0.92), 0.58).scale(0.52);
  material.emissiveFresnelParameters.leftColor = new Color3(
    0.04 + base.r * 0.2,
    0.04 + base.g * 0.19,
    0.05 + base.b * 0.2,
  );
}

/**
 * Skin: a soft sheen, fine pores, and a warm glow at grazing angles where light would scatter
 * through. Call `tintSkin` whenever the tone changes, so the glow matches it.
 */
export function skinMaterial(scene, name) {
  const material = new StandardMaterial(name, scene);
  material.specularColor = new Color3(0.13, 0.11, 0.1);
  material.specularPower = 22;
  material.bumpTexture = skinBump(scene);
  material.bumpTexture.level = 0.25;
  material.emissiveFresnelParameters = new FresnelParameters();
  material.emissiveFresnelParameters.bias = 0.15;
  material.emissiveFresnelParameters.power = 2.4;
  material.emissiveFresnelParameters.rightColor = Color3.Black();
  tintSkin(material, Color3.White());
  return material;
}

export function tintSkin(material, tone) {
  material.diffuseColor = tone.clone();
  material.emissiveFresnelParameters.leftColor = new Color3(tone.r * 0.2, tone.g * 0.08, tone.b * 0.06);
}

/** Woven cloth: matte, with fine thread grain, bump, and a soft grazing sheen at the edges. */
export function fabricMaterial(scene, name, kind = "cotton") {
  const tex = fabricTextures(scene, kind);
  const material = new StandardMaterial(name, scene);
  material.diffuseTexture = tex.grain;
  material.specularColor = kind === "denim" ? new Color3(0.06, 0.06, 0.065) : new Color3(0.05, 0.05, 0.05);
  material.specularPower = kind === "denim" ? 20 : 16;
  material.bumpTexture = tex.bump;
  material.diffuseFresnelParameters = new FresnelParameters();
  material.diffuseFresnelParameters.bias = 0.25;
  material.diffuseFresnelParameters.power = 2.6;
  material.diffuseFresnelParameters.rightColor = new Color3(0.92, 0.92, 0.92);
  material.diffuseFresnelParameters.leftColor = new Color3(1.16, 1.16, 1.16);
  return material;
}

/** Lightly multiplies a woven thread grain over a painted cloth canvas so prints show real texture. */
export function stampFabricGrain(ctx, size, kind = "cotton") {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgba(232, 232, 236, 0.22)";
  const step = kind === "denim" ? 6 : kind === "rib" ? 8 : 4;
  if (kind === "denim") {
    ctx.strokeStyle = "rgba(185, 190, 202, 0.24)";
    ctx.lineWidth = 1.5;
    for (let i = -size; i < size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
  } else if (kind === "rib") {
    for (let x = 0; x < size; x += step) ctx.fillRect(x, 0, step / 2, size);
  } else {
    for (let y = 0; y < size; y += step) ctx.fillRect(0, y, size, 1);
    for (let x = 0; x < size; x += step) ctx.fillRect(x, 0, 1, size);
  }
  ctx.restore();
}

/** Shoe leather or rubber: smooth, faintly pebbled, and a little glossy. */
export function leatherMaterial(scene, name) {
  const material = new StandardMaterial(name, scene);
  material.specularColor = new Color3(0.34, 0.33, 0.32);
  material.specularPower = 52;
  material.bumpTexture = leatherBump(scene);
  material.diffuseFresnelParameters = new FresnelParameters();
  material.diffuseFresnelParameters.bias = 0.2;
  material.diffuseFresnelParameters.power = 2.8;
  material.diffuseFresnelParameters.rightColor = new Color3(0.95, 0.95, 0.95);
  material.diffuseFresnelParameters.leftColor = new Color3(1.12, 1.12, 1.12);
  return material;
}

/** Polished metal: bright, tight highlights in its own tint. */
export function metalMaterial(scene, name, hex) {
  const material = new StandardMaterial(name, scene);
  const tone = Color3.FromHexString(hex);
  material.diffuseColor = tone.scale(0.55);
  material.specularColor = Color3.Lerp(tone, Color3.White(), 0.35);
  material.specularPower = 90;
  material.emissiveColor = tone.scale(0.12);
  return material;
}
