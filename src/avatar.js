import {
  ArcRotateCamera,
  Color3,
  Color4,
  DynamicTexture,
  Engine,
  HemisphericLight,
  DirectionalLight,
  Mesh,
  MeshBuilder,
  Quaternion,
  Scene,
  StandardMaterial,
  Texture,
  TransformNode,
  Vector3,
  VertexBuffer,
  VertexData,
} from "@babylonjs/core";
import { buildBlockyBody } from "./blockyBody.js";
import { buildClothes, wearClothes } from "./clothes.js";
import { buildCostumes, costumeById, costumeSkin, POLICE_CAP } from "./costumes.js";
import { DANCE_LENGTH, danceById } from "./dances.js";
import { drawFace, FACES, onFaceImageLoad } from "./faces.js";
import { hexToColor3, mulberry32, roundedBox, smoothstep, weld } from "./geometry.js";
import { buildOpenHand, buildSimpleHand } from "./hands.js";
import { buildHairStyle, colorHair, hasHairStyle } from "./hair.js";
import { defaultHair, necklaceStyle } from "./look.js";
import { buildCloverNecklace } from "./necklace.js";
import { outfitFor, paintOverlay, paintPattern, patternKey, POLICE_OUTFIT } from "./outfits.js";
import { buildFoot, shoeFor } from "./shoes.js";
import { disposeMaterial, fabricMaterial, furTextures, hairMaterial, leatherMaterial, metalMaterial, skinMaterial, stampFabricGrain, tintHair, tintSkin, weaveBump } from "./surfaces.js";

export { hexToColor3 };

// Hip joint above the soles, before a build stretches the legs.
const HIP_Y = 0.7;
// Coaster carts are built round a hip sitting this high above the feet, in world meters.
const SEAT_HIP = 0.45;
// Visible yaw, lean, and landing settle. Physics speeds are unchanged; these only move the mesh.
const TURN_TAU = 0.045;
const TORSO_TAU = 0.05;
const LEAN_TAU = 0.06;
const STRETCH_TAU = 0.04;
const TRICK_TAU = 0.04;
const LAND_TAU = 0.032;
const JUMP_SQUAT = 0.16;
const JUMP_STRETCH = 0.11;
const SQUAT_TIME = 0.06;
const STRETCH_TIME = 0.1;
// Up from the hip joint to the shoulder joints, and to where the neck leaves the torso.
const TORSO_H = 0.375;
const NECK_BASE = 0.435;
const NECK = 0.05;
const NECK_R = 0.042;
// From the middle of the head up to the crown and down to the chin.
const HEAD_HALF = 0.18;
const HEAD_CHIN = 0.255;
// Shoulder joints out from the middle for a girl and a boy, before the build widens them.
const SHOULDER_X = [0.128, 0.142];
const LEG_X = 0.075;
// Arms hang this far out from the sides, in radians, so they clear the hips.
const ARM_OUT = 0.12;
const THIGH = 0.33;
const WRIST_Y = -0.455;
// The middle of the palm, on the shoulder pivot.
const HAND_Y = -0.505;
const BELT_Y = 0.083;
// Torso sections are superellipses this square.
const SECTION = 2.6;
// The bow sits on the upper back of the head, pushed out to wherever the current hair ends.
const BOW_ORIGIN = new Vector3(0, 0.06, -0.02);
const BOW_DIRECTION = new Vector3(0.1, 0.11, -0.15).normalize();
const FACE_W = 512;
const FACE_H = 536;

/**
 * Torso sections from the crotch to the base of the neck, up from the hip joint:
 * [height, half width, front depth, back depth]. A girl's hips are wider and a boy's shoulders.
 */
const TORSO_GIRL = [
  [-0.088, 0, 0, 0],
  [-0.08, 0.06, 0.045, 0.05],
  [-0.055, 0.118, 0.07, 0.086],
  [-0.02, 0.142, 0.08, 0.098],
  [0.03, 0.146, 0.082, 0.096],
  [0.1, 0.126, 0.076, 0.08],
  [0.17, 0.108, 0.072, 0.07],
  [0.24, 0.112, 0.08, 0.07],
  [0.3, 0.12, 0.086, 0.074],
  [0.35, 0.13, 0.082, 0.074],
  [0.385, 0.135, 0.07, 0.07],
  [0.41, 0.115, 0.058, 0.062],
  [0.43, 0.075, 0.048, 0.05],
  [0.445, 0.04, 0.035, 0.04],
  [0.452, 0, 0, 0],
];
const TORSO_BOY = [
  [-0.088, 0, 0, 0],
  [-0.08, 0.06, 0.045, 0.05],
  [-0.055, 0.112, 0.07, 0.08],
  [-0.02, 0.13, 0.078, 0.088],
  [0.03, 0.13, 0.08, 0.085],
  [0.1, 0.122, 0.078, 0.078],
  [0.17, 0.116, 0.078, 0.074],
  [0.24, 0.124, 0.085, 0.075],
  [0.3, 0.134, 0.09, 0.078],
  [0.35, 0.146, 0.086, 0.078],
  [0.385, 0.153, 0.074, 0.074],
  [0.41, 0.13, 0.06, 0.064],
  [0.43, 0.08, 0.05, 0.052],
  [0.445, 0.042, 0.036, 0.04],
  [0.452, 0, 0, 0],
];

// Limb outlines as [drop below the joint, radius], top to bottom.
const UPPER_ARM = [
  [0, 0.044],
  [0.07, 0.043],
  [0.16, 0.039],
  [0.25, 0.034],
];
const FOREARM = [
  [0.24, 0.035],
  [0.29, 0.037],
  [0.38, 0.031],
  [WRIST_Y * -1, 0.027],
];
const THIGH_SHAPE = [
  [0, 0.066],
  [0.08, 0.064],
  [0.2, 0.055],
  [THIGH, 0.044],
];
const SHIN_SHAPE = [
  [0, 0.043],
  [0.08, 0.049],
  [0.17, 0.042],
  [0.29, 0.03],
  [0.31, 0.029],
];

/**
 * Proportions per age, as multipliers on the kid rig: a kid is about six heads tall, a teen seven
 * and a half, a grown-up a little more, with longer limbs, a wider and deeper chest, and thicker
 * arms and legs (`limb`).
 */
const BUILDS = {
  kid: { scale: 0.9, legs: 1, torso: 1, arms: 1, head: 0.56, width: 1, depth: 1, limb: 1 },
  teen: { scale: 0.95, legs: 1.22, torso: 1.13, arms: 1.18, head: 0.52, width: 1.1, depth: 1.08, limb: 1.1 },
  adult: { scale: 1, legs: 1.26, torso: 1.18, arms: 1.24, head: 0.53, width: 1.16, depth: 1.16, limb: 1.22 },
};

export function buildAvatar(scene) {
  const root = new TransformNode("avatar", scene);
  const rig = new TransformNode("avatarRig", scene);
  rig.parent = root;
  rig.scaling.setAll(BUILDS.kid.scale);
  const body = new TransformNode("avatarBody", scene);
  body.parent = rig;
  // The torso and what's worn round it are built about the hip joint and stretched together by the build.
  const frame = new TransformNode("avatarTorsoFrame", scene);
  frame.parent = body;
  frame.position.y = HIP_Y;

  const materials = new Map();
  const skin = skinMaterial(scene, "avatarSkin");
  const weaveFor = (pattern) => {
    const type = typeof pattern === "object" ? pattern?.type : null;
    if (type === "denim" || type === "jeans" || type === "ripped" || type === "classicdenim" || type === "classicdenimcuff") return "denim";
    if (type === "rib" || type === "warmer" || type === "sock") return "rib";
    return "cotton";
  };
  const materialFor = (pattern, repeat = 1, kind = "cloth") => {
    if (pattern === "skin") return skin;
    const key = `${patternKey(pattern)}|${repeat}|${kind}`;
    if (materials.has(key)) return materials.get(key);
    const name = `avatarCloth${materials.size}`;
    const weave = weaveFor(pattern);
    const material = kind === "shoe" ? leatherMaterial(scene, name) : fabricMaterial(scene, name, weave);
    if (typeof pattern === "string") {
      material.diffuseColor = hexToColor3(pattern);
    } else {
      const size = 512;
      const texture = new DynamicTexture(`avatarTex${materials.size}`, { width: size, height: size }, scene, true);
      const ctx = texture.getContext();
      paintPattern(ctx, size, pattern);
      stampFabricGrain(ctx, size, weave);
      texture.update();
      texture.wrapU = Texture.WRAP_ADDRESSMODE;
      texture.wrapV = Texture.WRAP_ADDRESSMODE;
      texture.uScale = repeat;
      texture.vScale = repeat;
      material.diffuseTexture = texture;
      material.diffuseColor = Color3.White();
    }
    materials.set(key, material);
    return material;
  };

  const torso = new Mesh("avatarTorso", scene);
  torso.parent = frame;
  const overlayTexture = new DynamicTexture("avatarOverlay", { width: 256, height: 256 }, scene, true);
  overlayTexture.hasAlpha = true;
  const overlayMat = fabricMaterial(scene, "avatarOverlayMat");
  overlayMat.diffuseTexture = overlayTexture;
  overlayMat.useAlphaFromDiffuseTexture = true;
  overlayMat.backFaceCulling = false;
  overlayMat.zOffset = -1;
  const overlay = new Mesh("avatarOverlay", scene);
  overlay.parent = frame;
  overlay.material = overlayMat;
  const skirt = new Mesh("avatarSkirt", scene);
  skirt.parent = frame;
  // Mix-and-match bottoms wrap the hips in their own fabric; crop tops leave a band of skin above.
  const waist = new Mesh("avatarWaist", scene);
  waist.parent = frame;
  waist.setEnabled(false);
  let waistKey = "";
  let torsoKey = "";
  const midriff = new Mesh("avatarMidriff", scene);
  midriff.parent = frame;
  midriff.material = skin;
  midriff.setEnabled(false);
  let midriffKey = "";
  let skirtKey = "";

  const neck = MeshBuilder.CreateCylinder("avatarNeck", { height: 1, diameter: 1, tessellation: 20 }, scene);
  neck.parent = body;
  neck.material = skin;

  const limb = (side, isArm) => {
    const pivot = new TransformNode(`${isArm ? "arm" : "leg"}${side}`, scene);
    pivot.parent = body;
    // Shin and foot hang off a knee so the coaster seat can fold them.
    // Arms stay one piece: cuffs, mitts, and held toys are placed on the shoulder pivot.
    const bend = isArm ? null : new TransformNode(`${pivot.name}Bend`, scene);
    if (bend) {
      bend.parent = pivot;
      bend.position.y = -THIGH;
    }
    const hang = (mesh, parent) => {
      mesh.parent = parent;
      return mesh;
    };
    // A leg's parts are the thigh, the shin, then the shoe's upper and the rest of the foot.
    const foot = isArm ? null : buildFoot(scene, `${pivot.name}-2`, bend);
    // parts[2] is the simple hand. The open hand is parts[3], hidden until that style is worn.
    // Blocky bodies ignore it and keep their own box hand.
    const openHand = isArm ? hang(buildOpenHand(scene, `${pivot.name}-3`, side, WRIST_Y), pivot) : null;
    if (openHand) openHand.isVisible = false;
    const parts = isArm
      ? [
          hang(limbMesh(scene, `${pivot.name}-0`, UPPER_ARM), pivot),
          hang(limbMesh(scene, `${pivot.name}-1`, FOREARM), pivot),
          hang(buildSimpleHand(scene, `${pivot.name}-2`, side, WRIST_Y), pivot),
          openHand,
        ]
      : [
          hang(limbMesh(scene, `${pivot.name}-0`, THIGH_SHAPE), pivot),
          hang(limbMesh(scene, `${pivot.name}-1`, SHIN_SHAPE), bend),
          ...foot.meshes,
        ];
    return { side, pivot, bend, parts, foot };
  };
  const arms = [limb(-1, true), limb(1, true)];
  const legs = [limb(-1, false), limb(1, false)];

  const headNode = new TransformNode("avatarHead", scene);
  headNode.parent = body;
  const head = buildHead(scene);
  head.parent = headNode;
  head.material = skin;

  const faceTexture = new DynamicTexture("avatarFace", { width: FACE_W, height: FACE_H }, scene, true);
  faceTexture.hasAlpha = true;
  const faceMat = new StandardMaterial("avatarFaceMat", scene);
  faceMat.diffuseTexture = faceTexture;
  faceMat.useAlphaFromDiffuseTexture = true;
  faceMat.specularColor = Color3.Black();
  faceMat.emissiveColor = new Color3(0.18, 0.18, 0.18);
  faceMat.backFaceCulling = false;
  faceMat.zOffset = -2;
  const face = facePatch(scene, "avatarFaceMesh");
  face.parent = headNode;
  face.material = faceMat;

  // The hair's own vertex colors tint layered strands with a silky sheen running along them.
  const hairMat = hairMaterial(scene, "avatarHair");
  // Bows, flowers, beanies, and scrunchies worn with a hair style keep their own vertex colors.
  const hairAccessoryMat = new StandardMaterial("avatarHairAccessory", scene);
  hairAccessoryMat.diffuseColor = Color3.White();
  hairAccessoryMat.bumpTexture = weaveBump(scene);
  hairAccessoryMat.specularColor = new Color3(0.1, 0.1, 0.1);
  hairAccessoryMat.emissiveColor = new Color3(0.06, 0.06, 0.06);
  hairAccessoryMat.backFaceCulling = false;
  hairAccessoryMat.twoSidedLighting = true;
  // Hair styles are built the first time this avatar wears them. Each one joins the shadows the head casts.
  const hairStyles = new Map();
  const hairFor = (id) => {
    if (hairStyles.has(id)) return hairStyles.get(id);
    const entry = buildHairStyle(scene, id);
    entry.mesh.material = hairMat;
    entry.mesh.metadata.bowDepth = Math.max(HEAD_HALF + 0.02, surfaceDepth(entry.mesh, BOW_ORIGIN, BOW_DIRECTION));
    for (const extra of entry.extras) extra.material = hairAccessoryMat;
    for (const mesh of [entry.mesh, ...entry.extras]) {
      mesh.parent = headNode;
      mesh.isPickable = head.isPickable;
      parts.push(mesh);
      for (const light of scene.lights) {
        const generator = light.getShadowGenerator?.();
        if (generator?.getShadowMap()?.renderList?.includes(head)) generator.addShadowCaster(mesh, false);
      }
    }
    hairStyles.set(id, entry);
    return entry;
  };

  const bowMat = fabricMaterial(scene, "avatarBow");
  bowMat.diffuseColor = hexToColor3("#ff8fb8");
  bowMat.specularColor = new Color3(0.16, 0.14, 0.15);
  const bow = buildBow(scene);
  bow.parent = headNode;
  bow.rotationQuaternion = new Quaternion();
  Quaternion.FromUnitVectorsToRef(new Vector3(0, 0, -1), BOW_DIRECTION, bow.rotationQuaternion);
  bow.scaling.setAll(1.15);
  bow.material = bowMat;

  const necklace = buildNecklace(scene);
  necklace.root.parent = body;
  necklace.root.setEnabled(false);
  const clover = buildCloverNecklace(scene);
  clover.root.parent = body;
  clover.root.setEnabled(false);
  const fitClassic = necklace.fit.bind(necklace);
  necklace.fit = (y, radius, pendantY, front) => {
    fitClassic(y, radius, pendantY, front);
    clover.fit(y, radius, pendantY, front);
  };
  const wearBand = buildWearHeadband(scene);
  wearBand.parent = headNode;
  wearBand.setEnabled(false);
  const bracelet = buildBracelet(scene);
  bracelet.root.parent = arms[0].pivot;
  bracelet.root.setEnabled(false);
  const held = buildHeldSquishies(scene);
  held.root.parent = arms[1].pivot;
  // Against the palm of the right hand, on the thumb side.
  held.root.position.set(-0.012, HAND_Y + 0.005, 0.105);
  held.root.rotation.set(0.85, -0.2, 0.15);
  held.root.setEnabled(false);
  const blaster = buildBlaster(scene);
  blaster.root.parent = arms[1].pivot;
  blaster.root.position.set(0, HAND_Y + 0.02, 0);
  blaster.root.setEnabled(false);
  let armed = false;
  // Middle of the left fist. Its scale undoes the arm's stretch, so anything held keeps its shape.
  const leftGrip = new TransformNode("avatarLeftGrip", scene);
  leftGrip.parent = arms[0].pivot;
  leftGrip.position.set(0, HAND_Y, 0);
  let leftHeld = false;
  const costumes = buildCostumes(scene, headNode, body, { arms, skin, hand: { wrist: WRIST_Y, palm: HAND_Y, radius: 0.03 } });
  const clothes = buildClothes(scene, { headNode, head, body, arms, legs, depth: surfaceDepth });

  const hoodMat = fabricMaterial(scene, "avatarHoodMat");
  hoodMat.diffuseTexture = furTextures(scene).color;
  hoodMat.backFaceCulling = false;
  const hood = buildHood(scene);
  hood.parent = headNode;
  hood.material = hoodMat;

  const beltMat = leatherMaterial(scene, "avatarBeltMat");
  beltMat.backFaceCulling = false;
  const buckleMat = metalMaterial(scene, "avatarBuckleMat", "#d1d3da");
  const belt = new TransformNode("avatarBelt", scene);
  belt.parent = frame;
  const beltStrap = new Mesh("avatarBeltStrap", scene);
  beltStrap.parent = belt;
  beltStrap.material = beltMat;
  const buckle = roundedBox(scene, "avatarBuckle", { width: 0.05, height: 0.036, depth: 0.008, radius: 0.004, segments: 3 });
  buckle.parent = belt;
  buckle.material = buckleMat;
  const buckleHole = MeshBuilder.CreateBox("avatarBuckleHole", { width: 0.03, height: 0.017, depth: 0.004 }, scene);
  buckleHole.parent = buckle;
  buckleHole.position.z = 0.003;
  buckleHole.material = beltMat;

  const hipClothTexture = new DynamicTexture("avatarHipCloth", { width: 128, height: 256 }, scene, true);
  hipClothTexture.hasAlpha = true;
  const hipClothMat = fabricMaterial(scene, "avatarHipClothMat");
  hipClothMat.diffuseTexture = hipClothTexture;
  hipClothMat.useAlphaFromDiffuseTexture = true;
  hipClothMat.backFaceCulling = false;
  const hipCloth = buildHipCloth(scene);
  hipCloth.parent = legs[0].pivot;
  hipCloth.position.set(-0.064, -0.01, 0.064);
  hipCloth.material = hipClothMat;
  let hipClothColor = null;
  let faceId = FACES[0].id;
  let faceParts = null;
  let screaming = false;
  const paintFace = () => {
    const ctx = faceTexture.getContext();
    ctx.clearRect(0, 0, FACE_W, FACE_H);
    drawFace(ctx, screaming ? "scream" : faceId, FACE_W, FACE_H, faceParts);
    faceTexture.update();
  };
  const stopFaceImages = onFaceImageLoad(() => {
    if (!screaming && FACES.find((face) => face.id === faceId)?.image) paintFace();
  });

  const parts = [
    torso,
    skirt,
    waist,
    midriff,
    ...clothes.meshes,
    neck,
    head,
    bow,
    ...necklace.meshes,
    ...clover.meshes,
    wearBand,
    ...bracelet.meshes,
    ...held.meshes,
    ...blaster.meshes,
    ...costumes.meshes,
    hood,
    beltStrap,
    buckle,
    hipCloth,
    ...arms.flatMap((a) => a.parts),
    ...legs.flatMap((l) => l.parts),
  ];
  const blocky = buildBlockyBody(scene, {
    frame,
    arms,
    legs,
    torso,
    overlay,
    skirt,
    waist,
    midriff,
    beltStrap,
    buckle,
    necklace,
    hipCloth,
    held: held.root,
    neck,
    keep: [held.root, blaster.root, leftGrip, hipCloth, ...clothes.keep],
    hipY: HIP_Y,
    beltY: BELT_Y,
    neckRadius: NECK_R,
  });
  parts.push(...blocky.meshes);
  let squash = 0;
  let rigLift = 0;
  let flipPivot = HIP_Y + 0.25;
  let phase = 0;
  let walkBlend = 0;
  let runBlend = 0;
  let airBlend = 0;
  let flyBlend = 0;
  let hangBlend = 0;
  let swimBlend = 0;
  let treadBlend = 0;
  let climbBlend = 0;
  let swimPhase = 0;
  // How far a taller build must drop so its hip lands on the same cart seat as a kid.
  let sitDrop = 0;
  let move = null;
  let lastMove = null;
  let danceTime = 0;
  let danceLoop = false;
  let danceBlend = 0;
  let danceState = null;
  let visualYaw = null;
  let torsoYaw = 0;
  let leanPitch = 0;
  let shownStretch = 0;
  let airT = 0;
  let wasAirborne = false;
  let flipPitch = 0;
  let flipSpin = 0;
  let shownWave = 0;
  let trickKind = null;
  let height = 1.28;
  // Sections of the torso for the current girl-to-boy mix, and how the build stretches them.
  let torsoMix = null;
  let sections = null;
  let build = BUILDS.kid;
  // Where worn things go on the body shape worn now, smooth or blocky.
  let bodyFit = null;
  // Blocky arms hang closer to the torso so the shoulders stay attached.
  let armOut = ARM_OUT;

  /** The torso's half width and front and back depth at height `y` in body space, as built now. */
  const section = (y) => {
    const at = sectionAt(sections, (y - HIP_Y) / build.torso);
    return { halfWidth: at.w * build.width, front: at.f * build.depth, back: at.b * build.depth };
  };

  const rebuildTorso = (mix) => {
    sections = torsoSections(mix);
    loft(torso, sections, { u: 1.5, v: 0.48 });
    loft(overlay, sections, { from: -0.03, to: NECK_BASE + 0.01, rows: 24, theta: 0.46 * Math.PI, columns: 28, grow: () => 0.003 });
    // Hugs the hips, then flares out over the thighs.
    loft(skirt, sections, {
      from: 0.13,
      to: -0.27,
      rows: 14,
      clampBelow: 0.03,
      grow: (y) => 0.008 + 0.12 * smoothstep(0.04, -0.27, y) ** 1.2,
      u: 1,
      v: 0.48,
      doubleSided: true,
    });
    loft(beltStrap, sections, { from: BELT_Y - 0.022, to: BELT_Y + 0.022, rows: 2, grow: () => 0.005, u: 6, v: 1 });
    buckle.position.set(0, BELT_Y, sectionAt(sections, BELT_Y).f + 0.009);
    loft(midriff, sections, { from: 0.07, to: 0.155, rows: 4, grow: () => 0.0032 });
  };

  const shape = (age, boy, doll = false) => {
    const base = BUILDS[age] ?? BUILDS.kid;
    // Roblox-style aesthetic silhouette: slightly slimmer torso, cute fuller head, smooth arms, chunky blocky legs.
    build = doll
      ? {
          ...base,
          legs: base.legs * 0.9,
          torso: base.torso * 0.96,
          arms: base.arms * 0.95,
          head: base.head * 1.24,
          limb: base.limb * 1.06,
        }
      : {
          ...base,
          legs: base.legs * 0.97,
          torso: base.torso * 0.98,
          arms: base.arms * 0.98,
          head: base.head * 1.12,
        };
    const torsoWidth = doll ? build.width * 0.88 : build.width;
    const torsoDepth = doll ? build.depth * 0.92 : build.depth;
    const mix = boy ? (age === "kid" ? 0.65 : 1) : age === "kid" ? 0.35 : 0;
    if (mix !== torsoMix) {
      torsoMix = mix;
      rebuildTorso(mix);
    }
    rig.scaling.setAll(build.scale);
    // Longer legs reach further below the hip, so lift the rig to keep the feet on the ground.
    rigLift = HIP_Y * (build.legs - 1) * build.scale;
    sitDrop = HIP_Y * build.legs - SEAT_HIP / build.scale;
    flipPivot = HIP_Y + 0.25 * build.torso;
    rig.position.y = rigLift;
    frame.scaling.set(torsoWidth, build.torso, torsoDepth);
    const shoulderX = (SHOULDER_X[0] + (SHOULDER_X[1] - SHOULDER_X[0]) * mix) * torsoWidth;
    for (const arm of arms) {
      arm.pivot.position.set(arm.side * shoulderX, HIP_Y + TORSO_H * build.torso, 0);
      arm.pivot.scaling.set(build.limb, build.arms, build.limb);
    }
    for (const leg of legs) {
      leg.pivot.position.set(leg.side * LEG_X * build.width, HIP_Y, 0);
      leg.pivot.scaling.set(build.limb, build.legs, build.limb);
      leg.foot.fit(build.limb / build.legs);
    }
    leftGrip.scaling.set(1 / build.limb, 1 / build.arms, 1 / build.limb);
    blaster.root.scaling.copyFrom(leftGrip.scaling);
    const neckBase = HIP_Y + NECK_BASE * build.torso;
    headNode.scaling.setAll(build.head);
    headNode.position.y = neckBase + NECK * build.torso + HEAD_CHIN * build.head;
    const neckBottom = neckBase - 0.035 * build.torso;
    const neckTop = headNode.position.y - 0.12 * build.head;
    const neckWidth = NECK_R * 2 * (doll ? base.limb * 0.98 : build.limb);
    neck.position.set(0, (neckBottom + neckTop) / 2, -0.004);
    neck.scaling.set(neckWidth, neckTop - neckBottom, neckWidth * 0.94);
    const pendantY = neckBase - 0.075 * build.torso;
    necklace.fit(neckBase + 0.004 * build.torso, (neckWidth / 2), pendantY, section(pendantY).front * (torsoDepth / build.depth));
    height = rig.position.y + (headNode.position.y + (HEAD_HALF + 0.05) * build.head) * build.scale;
    const shapedSection = (y) => {
      const at = sectionAt(sections, (y - HIP_Y) / build.torso);
      return { halfWidth: at.w * torsoWidth, front: at.f * torsoDepth, back: at.b * torsoDepth };
    };
    return {
      top: HIP_Y + 0.4 * build.torso,
      bottom: HIP_Y - 0.45 * build.legs,
      hip: HIP_Y,
      wide: torsoWidth,
      deep: torsoDepth,
      neck: neckBase,
      neckRadius: neckWidth / 2,
      section: shapedSection,
      // How square the torso's sections are.
      power: SECTION,
      /** Fits `mesh` as a band round the torso from `from` to `to` above the hip joint, `grow` out from it. */
      band(mesh, from, to, grow) {
        loft(mesh, sections, { from, to, rows: 2, grow: () => grow, u: 6, v: 1 });
        mesh.position.set(0, HIP_Y, 0);
        mesh.scaling.copyFrom(frame.scaling);
      },
    };
  };

  /**
   * Long hair below the chin lies on the back and chest instead of sinking into them. Everything
   * from the body's middle out to just past its surface is squeezed into a thin layer on the
   * surface, in order, so locks keep their thickness and front faces stay in front.
   */
  const drape = (mesh) => {
    const rest = mesh.metadata.rest;
    const positions = Float32Array.from(rest);
    const scale = headNode.scaling.y;
    const center = headNode.position.y;
    const bottom = HIP_Y - 0.1;
    const top = HIP_Y + (NECK_BASE + 0.01) * build.torso;
    const margin = 0.004;
    const layer = 0.016;
    for (let i = 0; i < rest.length; i += 3) {
      const y = center + rest[i + 1] * scale;
      if (y > top || y < bottom) continue;
      const at = bodyFit.section(y);
      const across = Math.abs(rest[i] * scale) / (at.halfWidth + margin);
      if (across >= 1) continue;
      const reach = (1 - across ** bodyFit.power) ** (1 / bodyFit.power);
      const z = rest[i + 2] * scale;
      const surface = ((z < 0 ? at.back : at.front) + margin) * reach;
      const depth = Math.abs(z);
      if (depth >= surface + layer) continue;
      positions[i + 2] = (Math.sign(z || 1) * (surface + (layer * depth) / (surface + layer))) / scale;
    }
    mesh.setVerticesData(VertexBuffer.PositionKind, positions);
    mesh.refreshBoundingInfo();
  };
  shape("kid", false);

  return {
    root,
    parts,
    /** Where the body comes apart when it falls to bits (collapse.js). Whatever else is on the head is hair or a hat. */
    joints: {
      head: headNode,
      skull: [head, face],
      arms: arms.map((arm) => arm.pivot),
      legs: legs.map((leg) => leg.pivot),
      held: [held.root, blaster.root, leftGrip],
    },
    get height() {
      return height;
    },
    /** Between the eyes in world space, as posed now (seated, swimming, mid-flip). */
    eye(out) {
      return Vector3.TransformCoordinatesFromFloatsToRef(0, 0, 0.1, headNode.computeWorldMatrix(true), out);
    },
    apply(look) {
      // "Play as police" wears the uniform and cap over whatever outfit and costume are picked.
      if (look.police) look = { ...look, outfit: POLICE_OUTFIT.id, costume: POLICE_CAP.id };
      const boy = look.body === "boy";
      const outfit = wearClothes(outfitFor(look.outfit, look.outfitParts), look.clothes);
      // The retired Human body maps to Aesthetic so leftover looks still draw a full avatar.
      const doll = look.shape !== "blocky";
      const smoothFit = shape(look.age, boy, doll);
      const fit = blocky.fit(doll ? "doll" : "blocky", build, smoothFit);
      bodyFit = fit;
      armOut = doll ? ARM_OUT : 0.028;
      const hat = costumeById(look.costume).head;
      // Boys wear a dress outfit as a shirt with matching shorts and suspenders, and a mix-and-match skirt as shorts.
      const shorts = boy && Boolean(outfit.skirt);
      const suspenders = shorts && !outfit.mixed;
      tintSkin(skin, costumeSkin(look.costume, look.skinColor));
      torso.material = materialFor(suspenders ? outfit.sleeve : outfit.torso, 2);
      paintOverlay(overlayTexture.getContext(), 256, suspenders ? "suspenders" : outfit.overlay, outfit.skirt, look.skinColor);
      overlayTexture.update();
      // The shirt stops at the waist. Hips are pants, a skirt, or bare skin, never more shirt.
      const neckY = 0.44;
      const shirtHem = outfit.crop ? (outfit.cropTo ?? 0.2) : 0.07;
      const pantsTop = outfit.crop ? Math.min(outfit.cropFrom ?? 0, shirtHem - 0.05) : shirtHem;
      const shirtKey = `${torsoMix}|${shirtHem}`;
      if (shirtKey !== torsoKey) {
        torsoKey = shirtKey;
        loft(torso, sections, { from: shirtHem, to: neckY, rows: 14, u: 1.5, v: 0.48 });
        loft(overlay, sections, { from: shirtHem, to: neckY, rows: 16, theta: 0.46 * Math.PI, columns: 28, grow: () => 0.0035 });
      }
      const hipColor = outfit.waist && !outfit.skirt ? outfit.waist : outfit.skirt || outfit.thigh === "skin" ? (outfit.shorts ?? "skin") : outfit.thigh;
      const hipKey = `${torsoMix}|${pantsTop}|${patternKey(hipColor)}`;
      waist.setEnabled(true);
      if (hipKey !== waistKey) {
        waistKey = hipKey;
        loft(waist, sections, { from: -0.09, to: pantsTop, rows: 8, grow: () => 0.003, u: 1.5, v: 0.48 });
      }
      waist.material = materialFor(hipColor, 2);
      const bare = shirtHem - pantsTop > 0.03;
      midriff.setEnabled(bare);
      if (bare) {
        const gapKey = `${torsoMix}|${pantsTop}|${shirtHem}`;
        if (gapKey !== midriffKey) {
          midriffKey = gapKey;
          loft(midriff, sections, { from: pantsTop, to: shirtHem, rows: 6, grow: () => 0.005 });
        }
      }
      const showSkirt = Boolean(outfit.skirt) && !boy;
      skirt.setEnabled(showSkirt);
      if (showSkirt) {
        const from = outfit.skirtFrom ?? 0.13;
        const to = outfit.skirtTo ?? -0.27;
        const key = `${torsoMix}|${from}|${to}`;
        if (key !== skirtKey) {
          skirtKey = key;
          loft(skirt, sections, {
            from,
            to,
            rows: 12,
            clampBelow: Math.min(0.03, from),
            grow: (y) => 0.01 + 0.1 * smoothstep(from - 0.02, to, y) ** 1.15,
            u: 1,
            v: 0.48,
            ripple: 0.011,
            doubleSided: true,
          });
        }
        skirt.material = materialFor(outfit.skirt, 3);
      }
      const openHands = look.shape !== "blocky" && look.hands === "open";
      for (const arm of arms) {
        arm.parts[0].material = materialFor(outfit.sleeve);
        arm.parts[1].material = materialFor(outfit.forearm);
        arm.parts[2].material = skin;
        arm.parts[3].material = skin;
        if (look.shape !== "blocky") {
          arm.parts[2].isVisible = !openHands;
          arm.parts[3].isVisible = openHands;
        }
      }
      const hasShortBand = Boolean(outfit.shorts) && !outfit.skirt && (doll || look.shape === "blocky");
      const hasSmoothShorts = Boolean(outfit.shorts) && !outfit.skirt && !doll && look.shape !== "blocky" && outfit.shortDrop != null;
      const thigh = shorts ? outfit.skirt : doll || hasShortBand || hasSmoothShorts ? outfit.thigh : (outfit.shorts ?? outfit.thigh);
      const shoe = shoeFor(outfit);
      for (const leg of legs) {
        leg.parts[0].material = materialFor(thigh);
        leg.parts[1].material = materialFor(outfit.shin);
        leg.foot.wear(shoe, materialFor);
      }
      faceId = look.face;
      faceParts = look.faceParts;
      paintFace();
      const hairStyle = hasHairStyle(look.hair) ? look.hair : defaultHair(look.body);
      for (const [style, entry] of hairStyles) {
        if (style === hairStyle) continue;
        entry.mesh.setEnabled(false);
        for (const extra of entry.extras) extra.setEnabled(false);
      }
      const hair = hairFor(hairStyle);
      hair.mesh.setEnabled(true);
      for (const extra of hair.extras) extra.setEnabled(true);
      const hairTop = Math.max(HEAD_HALF, hair.mesh.metadata.reach);
      drape(hair.mesh);
      colorHair(hair.mesh, look.hairColor);
      tintHair(hairMat, look.hairColor);
      bow.position.copyFrom(BOW_DIRECTION).scaleInPlace(hair.mesh.metadata.bowDepth + 0.022).addInPlace(BOW_ORIGIN);
      costumes.apply(look.costume, { hairTop, ...fit });
      const worn = clothes.apply(look.clothes, outfit, {
        hairStyle,
        hair: hair.mesh,
        hairTop,
        headFree: !outfit.hood && !hat,
        bowAt: bow.position,
        bowTurn: bow.rotationQuaternion,
        pantsTop,
        blockyLegs: blocky.on,
        ...fit,
      });
      hood.setEnabled(Boolean(outfit.hood) && !hat);
      if (outfit.hood) hoodMat.diffuseColor = hexToColor3(outfit.hood);
      bow.setEnabled(look.bow && !outfit.hood && !hat && !worn.hidesBow);
      const wornNecklace = necklaceStyle(look.necklace);
      necklace.root.setEnabled(wornNecklace === "classic");
      clover.root.setEnabled(wornNecklace === "clover");
      wearBand.setEnabled(Boolean(look.headband) && !outfit.hood && !hat && !worn.hidesBand);
      bracelet.root.setEnabled(Boolean(look.bracelet));
      held.show(look.held);
      if (armed) held.root.setEnabled(false);
      belt.setEnabled(Boolean(outfit.belt));
      if (outfit.belt) beltMat.diffuseColor = hexToColor3(outfit.belt);
      hipCloth.setEnabled(Boolean(outfit.hipCloth));
      if (outfit.hipCloth && outfit.hipCloth !== hipClothColor) {
        hipClothColor = outfit.hipCloth;
        paintHipCloth(hipClothTexture.getContext(), 128, 256, outfit.hipCloth);
        hipClothTexture.update();
      }
      blocky.dress(outfit, {
        shortMat: hasShortBand ? materialFor(outfit.shorts, 2) : null,
        shortDrop: outfit.shortDrop,
        cuffMat: hasShortBand && outfit.shortCuff ? materialFor(outfit.shortCuff, 2) : null,
        sockMat: outfit.crewSock && outfit.shin === "skin" ? materialFor(outfit.crewSock) : null,
        soleMat: materialFor(shoe.sole, 1, "shoe"),
      });
    },
    nudge(impact) {
      squash = Math.max(squash, Math.min(0.3, 0.08 + impact * 0.018));
    },
    get dancing() {
      return move !== null;
    },
    /** Plays a dance move by id once, or on repeat with `loop`. An unknown id or "none" stops dancing. */
    dance(id, loop = false) {
      const next = danceById(id);
      if (next && next !== lastMove && danceState) {
        danceState.turn = wrapAngle(danceState.turn);
      }
      move = next;
      if (move) lastMove = move;
      danceTime = 0;
      danceLoop = loop;
    },
    stopDance() {
      move = null;
    },
    /** Holds the toy blaster out in the right hand, in place of any held squishy. */
    setArmed(on) {
      armed = on;
      blaster.root.setEnabled(on);
      held.root.setEnabled(!on && Boolean(held.id));
    },
    /** Holds `node` up in the left fist, its +z running out of the fist (up while held). */
    holdLeft(node) {
      node.parent = leftGrip;
      leftHeld = true;
    },
    /** Releases the left-hand hold pose after detaching the held node. */
    dropLeft() {
      leftHeld = false;
    },
    dispose() {
      stopFaceImages();
      // Outfit materials swapped out by an earlier apply() are no longer on any mesh.
      const owned = new Set(materials.values());
      for (const mesh of root.getChildMeshes()) if (mesh.material) owned.add(mesh.material);
      root.dispose(false, false);
      for (const material of owned) {
        if (scene.materials.includes(material)) disposeMaterial(material);
      }
    },
    /** Open-mouth yell while a lava fall plays out. Restores the chosen face when it ends. */
    setScreaming(on) {
      if (screaming === on) return;
      screaming = on;
      paintFace();
    },
    update(dt, pose) {
      root.position.set(pose.x, pose.y - (pose.sink ?? 0), pose.z);
      if (move) {
        danceTime += dt;
        if (!danceLoop && danceTime > DANCE_LENGTH) move = null;
      }
      danceBlend += ((move ? 1 : 0) - danceBlend) * (1 - Math.exp(-dt * 10));
      if (!move && danceBlend < 0.001) {
        danceBlend = 0;
        danceState = null;
      }
      const turnToCamera = pose.faceAngle === undefined ? 0 : wrapAngle(pose.faceAngle - pose.facing);
      const aimYaw = pose.facing + turnToCamera * danceBlend;
      if (visualYaw === null) visualYaw = aimYaw;
      else visualYaw = lerpAngle(visualYaw, aimYaw, 1 - Math.exp(-dt / TURN_TAU));
      root.rotation.y = visualYaw;
      const yawLag = wrapAngle(aimYaw - visualYaw);
      const torsoTarget = Math.max(-0.4, Math.min(0.4, yawLag * 0.5));
      torsoYaw += (torsoTarget - torsoYaw) * (1 - Math.exp(-dt / TORSO_TAU));
      squash += (0 - squash) * Math.min(1, dt * 7);
      const airborne = pose.airborne;
      walkBlend += ((pose.moving && !airborne ? 1 : 0) - walkBlend) * Math.min(1, dt * 10);
      airBlend += ((airborne ? 1 : 0) - airBlend) * Math.min(1, dt * 12);
      runBlend += ((pose.running && pose.moving && !airborne ? 1 : 0) - runBlend) * Math.min(1, dt * 8);
      phase += dt * (pose.moving ? 11 * (pose.stride ?? 1) : 0);
      const legSwing = Math.sin(phase) * (0.75 + 0.4 * runBlend) * walkBlend;
      const armSwing = Math.sin(phase) * (0.75 + 0.5 * runBlend) * walkBlend;
      const pump = 0.35 * runBlend;
      const breathe = Math.sin(pose.time * 2.4) * 0.03 * (1 - walkBlend);
      arms[0].pivot.rotation.set(-armSwing - pump - airBlend * 2.6, 0, -armOut - airBlend * 0.35 - breathe);
      arms[1].pivot.rotation.set(armSwing - pump - airBlend * 2.6, 0, armOut + airBlend * 0.35 + breathe);
      legs[0].pivot.rotation.set(legSwing - airBlend * 0.45, 0, 0);
      legs[1].pivot.rotation.set(-legSwing + airBlend * 0.25, 0, 0);
      // The trailing knee folds as it swings back, more when running.
      const knee = (side) => Math.max(0, Math.sin(phase + (side > 0 ? Math.PI : 0) - 0.6)) * (0.5 + 0.7 * runBlend) * walkBlend;
      legs[0].bend.rotation.set(knee(-1) + airBlend * 0.5, 0, 0);
      legs[1].bend.rotation.set(knee(1) + airBlend * 0.3, 0, 0);
      const poseAir = Boolean(airborne) && !pose.sitting;
      if (poseAir && !wasAirborne) airT = 0;
      if (poseAir) airT += dt;
      wasAirborne = poseAir;
      const stretchTarget = poseAir ? airStretchTarget(airT) : -squash;
      shownStretch += (stretchTarget - shownStretch) * (1 - Math.exp(-dt / STRETCH_TAU));
      let stretch = shownStretch;
      const leanTarget = poseAir ? 0.4 : 0.2 * runBlend;
      leanPitch += (leanTarget - leanPitch) * (1 - Math.exp(-dt / LEAN_TAU));
      body.position.set(0, Math.abs(Math.sin(phase)) * (0.04 + 0.05 * runBlend) * walkBlend, 0);
      body.rotation.set(leanPitch, torsoYaw, 0);
      headNode.rotation.set(-0.12 * runBlend, 0, Math.sin(phase * 0.5) * 0.04 * walkBlend);
      const flying = Boolean(pose.flying);
      costumes.update({ time: pose.time, walk: walkBlend, run: runBlend, air: airBlend, flying });
      const toward = (node, x, y, z, amount) => {
        node.rotation.x += (x - node.rotation.x) * amount;
        node.rotation.y += (y - node.rotation.y) * amount;
        node.rotation.z += (z - node.rotation.z) * amount;
      };

      // Flight: wings flap with arms out; on the magic carpet you stand upright and surf.
      flyBlend += ((flying ? 1 : 0) - flyBlend) * Math.min(1, dt * 8);
      if (flyBlend > 0.001) {
        if (costumes.worn === "carpet") {
          const sway = Math.sin(pose.time * 4) * 0.08;
          toward(arms[0].pivot, 0, 0, -0.75 + sway, flyBlend);
          toward(arms[1].pivot, 0, 0, 0.75 + sway, flyBlend);
          toward(legs[0].pivot, 0.08, 0, -0.08, flyBlend);
          toward(legs[1].pivot, -0.08, 0, 0.08, flyBlend);
          body.rotation.x += (0.12 - body.rotation.x) * flyBlend;
        } else {
          const beat = Math.sin(pose.time * 24) * 0.25;
          toward(arms[0].pivot, -0.25, 0, -1.35 - beat, flyBlend);
          toward(arms[1].pivot, -0.25, 0, 1.35 + beat, flyBlend);
          toward(legs[0].pivot, 0.35, 0, 0, flyBlend);
          toward(legs[1].pivot, 0.25, 0, 0, flyBlend);
          body.rotation.x += (0.35 - body.rotation.x) * flyBlend;
        }
      }

      // Zipline: both hands up on the handle, legs dangling.
      hangBlend += ((pose.hanging ? 1 : 0) - hangBlend) * Math.min(1, dt * 12);
      if (hangBlend > 0.001) {
        toward(arms[0].pivot, -3.05, 0, -0.14, hangBlend);
        toward(arms[1].pivot, -3.05, 0, 0.14, hangBlend);
        toward(legs[0].pivot, 0.25 + Math.sin(pose.time * 7) * 0.12, 0, 0, hangBlend);
        toward(legs[1].pivot, -0.05 - Math.sin(pose.time * 7) * 0.12, 0, 0, hangBlend);
      }

      if (danceBlend > 0.001 && lastMove) {
        const raw = lastMove.pose(danceTime);
        const knees = raw.knees ?? [0, 0];
        const pitch = raw.pitch ?? 0;
        const shift = raw.shift ?? 0;
        if (!danceState) {
          danceState = {
            arms: raw.arms.map((v) => [...v]),
            legs: raw.legs.map((v) => [...v]),
            knees: [...knees],
            head: [...raw.head],
            hop: raw.hop,
            turn: raw.turn,
            lean: raw.lean,
            pitch,
            shift,
            squash: raw.squash,
          };
        } else {
          const damp = dt > 0 ? 1 - Math.exp(-dt * (raw.smooth ?? 16)) : 1;
          const easeVec = (cur, dst) => {
            cur[0] += (dst[0] - cur[0]) * damp;
            cur[1] += (dst[1] - cur[1]) * damp;
            cur[2] += (dst[2] - cur[2]) * damp;
          };
          easeVec(danceState.arms[0], raw.arms[0]);
          easeVec(danceState.arms[1], raw.arms[1]);
          easeVec(danceState.legs[0], raw.legs[0]);
          easeVec(danceState.legs[1], raw.legs[1]);
          danceState.knees[0] += (knees[0] - danceState.knees[0]) * damp;
          danceState.knees[1] += (knees[1] - danceState.knees[1]) * damp;
          easeVec(danceState.head, raw.head);
          danceState.hop += (raw.hop - danceState.hop) * damp;
          danceState.turn += (raw.turn - danceState.turn) * damp;
          danceState.lean += (raw.lean - danceState.lean) * damp;
          danceState.pitch += (pitch - danceState.pitch) * damp;
          danceState.shift += (shift - danceState.shift) * damp;
          danceState.squash += (raw.squash - danceState.squash) * damp;
        }
        const step = danceState;
        const mix = (node, target) => {
          node.rotation.x += (target[0] - node.rotation.x) * danceBlend;
          node.rotation.y += (target[1] - node.rotation.y) * danceBlend;
          node.rotation.z += (target[2] - node.rotation.z) * danceBlend;
        };
        arms.forEach((arm, index) => mix(arm.pivot, step.arms[index]));
        legs.forEach((leg, index) => {
          mix(leg.pivot, step.legs[index]);
          if (leg.bend) leg.bend.rotation.x += (step.knees[index] - leg.bend.rotation.x) * danceBlend;
        });
        mix(headNode, step.head);
        body.position.x += step.shift * danceBlend;
        body.position.y += step.hop * danceBlend;
        body.rotation.x += (step.pitch - body.rotation.x) * danceBlend;
        body.rotation.y += (step.turn - body.rotation.y) * danceBlend;
        body.rotation.z += (step.lean - body.rotation.z) * danceBlend;
        stretch += step.squash * danceBlend;
      }

      const trick = pose.trick ?? null;
      const trickP = trick ? Math.min(1, Math.max(0, pose.trickP ?? 0)) : 0;
      const trickLive = Boolean(trick) && airborne;
      if (trickLive) trickKind = trick;
      const waveTarget = trickLive ? Math.sin(trickP * Math.PI) : 0;
      shownWave += (waveTarget - shownWave) * (1 - Math.exp(-dt / (trickLive ? TRICK_TAU : LAND_TAU)));
      if (!trickLive && shownWave < 0.004) {
        shownWave = 0;
        trickKind = null;
      }
      const wave = shownWave;
      const blendPose = (node, x, y, z, amount) => {
        node.rotation.x += (x - node.rotation.x) * amount;
        node.rotation.y += (y - node.rotation.y) * amount;
        node.rotation.z += (z - node.rotation.z) * amount;
      };
      if (trickKind === "spin") {
        blendPose(arms[0].pivot, -0.2, 0, -2.2, wave);
        blendPose(arms[1].pivot, -0.2, 0, 2.2, wave);
        blendPose(legs[0].pivot, 0.2, 0, -0.28, wave);
        blendPose(legs[1].pivot, -0.15, 0, 0.28, wave);
      } else if (wave > 0) {
        blendPose(arms[0].pivot, -1.65, 0, 0.9, wave);
        blendPose(arms[1].pivot, -1.65, 0, -0.9, wave);
        blendPose(legs[0].pivot, -1.2, 0, -0.1, wave);
        blendPose(legs[1].pivot, -1.2, 0, 0.1, wave);
        blendPose(legs[0].bend, 1.6, 0, 0, wave);
        blendPose(legs[1].bend, 1.6, 0, 0, wave);
        blendPose(headNode, 0.5, 0, 0, wave);
        stretch += 0.12 * wave;
      }

      const eased = trickP * trickP * (3 - 2 * trickP);
      const wantPitch = trickLive && trick === "front" ? eased * Math.PI * 2 : trickLive && trick === "back" ? -eased * Math.PI * 2 : 0;
      const wantSpin = trickLive && trick === "spin" ? eased * Math.PI * 2 : 0;
      if (trickLive) {
        const follow = 1 - Math.exp(-dt / TRICK_TAU);
        flipPitch += (wantPitch - flipPitch) * follow;
        flipSpin += (wantSpin - flipSpin) * follow;
      } else {
        flipPitch = wrapAngle(flipPitch);
        flipSpin = wrapAngle(flipSpin);
        const settle = 1 - Math.exp(-dt / LAND_TAU);
        flipPitch += (0 - flipPitch) * settle;
        flipSpin += (0 - flipSpin) * settle;
        if (Math.abs(flipPitch) < 0.008) flipPitch = 0;
        if (Math.abs(flipSpin) < 0.008) flipSpin = 0;
      }
      // Flip round the chest so the feet and head trade places instead of spinning round the toes.
      const pivot = flipPivot * rig.scaling.y;
      const cos = Math.cos(flipPitch);
      const sin = Math.sin(flipPitch);
      rig.rotation.set(flipPitch, flipSpin, 0);
      rig.position.set(0, rigLift + pivot * (1 - cos), -pivot * sin);

      const hold = held.id && !armed ? (1 - flyBlend) * (1 - hangBlend) * (1 - danceBlend) * (1 - wave) : 0;
      if (hold > 0.001) toward(arms[1].pivot, -1.25, -0.15, 0.55, hold);
      const aim = armed ? (1 - flyBlend) * (1 - hangBlend) * (1 - danceBlend) * (1 - wave) : 0;
      if (aim > 0.001) toward(arms[1].pivot, -1.5, 0, 0.1, aim);
      const grip = leftHeld ? (1 - flyBlend) * (1 - hangBlend) * (1 - danceBlend) * (1 - wave) : 0;
      if (grip > 0.001) toward(arms[0].pivot, -1.2, 0.15, -0.35, grip);
      if (held.id) {
        const pulse = 1 + Math.sin(pose.time * 3.2) * 0.045;
        const armScale = arms[1].pivot.scaling.y || 1;
        const thick = arms[1].pivot.scaling.x || 1;
        held.root.scaling.set(pulse / thick, pulse / armScale, pulse / thick);
      }

      // Swimming: tipped forward into a front crawl with a flutter kick. Treading water: upright,
      // slow arm and leg sweeps. Climbing out: hands on the edge, pull up, knee over.
      swimBlend += ((pose.swimming ? 1 : 0) - swimBlend) * Math.min(1, dt * 5);
      treadBlend += ((pose.treading ? 1 : 0) - treadBlend) * Math.min(1, dt * 5);
      climbBlend += ((pose.climbing ? 1 : 0) - climbBlend) * Math.min(1, dt * 14);
      swimPhase += dt * (5.5 + 1.2 * Math.min(4, pose.swimSpeed ?? 0));
      if (swimBlend + treadBlend + climbBlend > 0.001) {
        const t = pose.time;
        if (swimBlend > 0.001) {
          arms.forEach((arm, i) => {
            const reach = ((swimPhase + i * Math.PI) % (Math.PI * 2)) - Math.PI;
            toward(arm.pivot, reach, 0, (i ? 1 : -1) * 0.22, swimBlend);
          });
          legs.forEach((leg, i) => {
            toward(leg.pivot, 0.1 + Math.sin(t * 11 + i * Math.PI) * 0.32, 0, 0, swimBlend);
            toward(leg.bend, 0.18, 0, 0, swimBlend);
          });
          toward(headNode, -0.85, 0, 0, swimBlend);
          body.rotation.z += Math.sin(swimPhase) * 0.14 * swimBlend;
        }
        if (treadBlend > 0.001) {
          arms.forEach((arm, i) => {
            const side = i ? 1 : -1;
            toward(arm.pivot, -0.95 + Math.sin(t * 3.2 + i) * 0.15, side * Math.sin(t * 3.2) * 0.4, side * (0.85 + Math.sin(t * 3.2 + 1.2) * 0.3), treadBlend);
          });
          legs.forEach((leg, i) => {
            toward(leg.pivot, -0.45 + Math.sin(t * 4 + i * Math.PI) * 0.35, 0, (i ? 1 : -1) * 0.12, treadBlend);
            toward(leg.bend, 0.8 + Math.sin(t * 4 + i * Math.PI + 1) * 0.35, 0, 0, treadBlend);
          });
          body.position.y += Math.sin(t * 2.6) * 0.015 * treadBlend;
        }
        const p = Math.min(1, Math.max(0, pose.climbing || 0));
        if (climbBlend > 0.001) {
          const push = smoothstep(0.35, 0.7, p);
          for (const [i, arm] of arms.entries()) toward(arm.pivot, -2.4 + 2.1 * push, 0, (i ? 1 : -1) * 0.3, climbBlend);
          toward(legs[0].pivot, -0.2 - 1.3 * smoothstep(0.5, 0.85, p), 0, 0, climbBlend);
          toward(legs[0].bend, 0.3 + 1.3 * smoothstep(0.5, 0.85, p), 0, 0, climbBlend);
          toward(legs[1].pivot, 0.25, 0, 0, climbBlend);
          toward(legs[1].bend, 0.4, 0, 0, climbBlend);
        }
        // Tip the whole rig round the chest, on top of any flip.
        const tilt = flipPitch + 1.25 * swimBlend + 0.12 * treadBlend + 0.55 * climbBlend * (1 - p * 0.8);
        const swimPivot = flipPivot * rig.scaling.y;
        rig.rotation.x = tilt;
        rig.position.y = rigLift + swimPivot * (1 - Math.cos(tilt)) + 0.06 * swimBlend;
        rig.position.z = -swimPivot * Math.sin(tilt);
      }

      // Coaster seat: hips down, knees up, hands on the lap. Snaps off when the ride ends (not the zipline hang).
      const sitting = Boolean(pose.sitting);
      const sleeping = Boolean(pose.sleeping);
      const showering = Boolean(pose.showering);
      const exercise = pose.exercise ?? null;
      if (sitting) {
        body.position.y = -sitDrop;
        body.rotation.set(-0.05, 0, 0);
        headNode.rotation.set(0.08, 0, 0);
        legs[0].pivot.rotation.set(-1.75, 0, -0.1);
        legs[1].pivot.rotation.set(-1.75, 0, 0.1);
        legs[0].bend.rotation.set(1.6, 0, 0);
        legs[1].bend.rotation.set(1.6, 0, 0);
        if (!leftHeld) arms[0].pivot.rotation.set(-0.7, 0.1, 0.32);
        arms[1].pivot.rotation.set(-0.7, -0.1, -0.32);
        skirt.rotation.x = 0.22;
      } else {
        skirt.rotation.x = 0;
      }

      if (sleeping || exercise === "bench") {
        // Lie on the back: local +y (head) tips toward -z (headboard), face (+z) looks up.
        rig.rotation.set(-Math.PI / 2, 0, 0);
        rig.position.set(0, 0.16, 0.35);
        body.position.y = Math.sin(pose.time * 1.8) * 0.012;
        body.rotation.set(0, 0, 0);
        headNode.rotation.set(0, 0, sleeping ? 0.12 : 0);
        legs[0].pivot.rotation.set(0, 0, -0.06);
        legs[1].pivot.rotation.set(0, 0, 0.06);
        legs[0].bend.rotation.set(0.05, 0, 0);
        legs[1].bend.rotation.set(0.05, 0, 0);
        if (exercise === "bench") {
          const press = (Math.sin(pose.time * 4.2) + 1) * 0.5;
          arms[0].pivot.rotation.set(-1.55, 0, -0.55 + press * 0.4);
          arms[1].pivot.rotation.set(-1.55, 0, 0.55 - press * 0.4);
          body.position.y = press * 0.025;
        } else {
          if (!leftHeld) arms[0].pivot.rotation.set(0.05, 0, -0.25);
          arms[1].pivot.rotation.set(0.05, 0, 0.25);
        }
      } else if (showering) {
        const w = pose.time * 5.2;
        body.rotation.set(0.04, Math.sin(w * 0.35) * 0.12, Math.sin(w * 0.5) * 0.04);
        headNode.rotation.set(-0.18 + Math.sin(w * 0.5) * 0.06, Math.sin(w * 0.4) * 0.1, 0);
        if (!leftHeld) arms[0].pivot.rotation.set(-2.35 + Math.sin(w) * 0.25, 0.35, -0.35);
        arms[1].pivot.rotation.set(-2.35 - Math.sin(w) * 0.25, -0.35, 0.35);
      } else if (exercise === "bike") {
        const p = pose.time * 7.5;
        body.rotation.x = 0.18;
        legs[0].pivot.rotation.set(-1.05 - 0.38 * Math.sin(p), 0, -0.06);
        legs[1].pivot.rotation.set(-1.05 - 0.38 * Math.sin(p + Math.PI), 0, 0.06);
        legs[0].bend.rotation.set(0.95 + 0.45 * Math.cos(p - 0.6), 0, 0);
        legs[1].bend.rotation.set(0.95 + 0.45 * Math.cos(p + Math.PI - 0.6), 0, 0);
        if (!leftHeld) arms[0].pivot.rotation.set(-1.2, -0.1, -0.22);
        arms[1].pivot.rotation.set(-1.2, 0.1, 0.22);
      } else if (exercise === "elliptical") {
        const p = pose.time * 6.5;
        const swing = Math.sin(p) * 0.55;
        body.position.y = Math.abs(Math.sin(p)) * 0.05;
        body.rotation.x = 0.08;
        legs[0].pivot.rotation.set(swing, 0, -0.06);
        legs[1].pivot.rotation.set(-swing, 0, 0.06);
        legs[0].bend.rotation.set(Math.max(0, -swing) * 0.6, 0, 0);
        legs[1].bend.rotation.set(Math.max(0, swing) * 0.6, 0, 0);
        if (!leftHeld) arms[0].pivot.rotation.set(-1.1 - swing * 0.85, 0, -0.18);
        arms[1].pivot.rotation.set(-1.1 + swing * 0.85, 0, 0.18);
      } else if (exercise === "weights") {
        const p = pose.time * 4.8;
        const curlL = (Math.sin(p) + 1) * 0.5;
        const curlR = (Math.sin(p + Math.PI) + 1) * 0.5;
        body.rotation.x = 0.03;
        if (!leftHeld) arms[0].pivot.rotation.set(-0.2 - curlL * 1.45, 0, -0.22);
        arms[1].pivot.rotation.set(-0.2 - curlR * 1.45, 0, 0.22);
      } else if (exercise === "squat") {
        const s = (Math.sin(pose.time * 3.8) + 1) * 0.5;
        body.position.y = -s * 0.28;
        body.rotation.x = s * 0.28;
        legs[0].pivot.rotation.set(-s * 1.15, 0, -0.12);
        legs[1].pivot.rotation.set(-s * 1.15, 0, 0.12);
        legs[0].bend.rotation.set(s * 1.35, 0, 0);
        legs[1].bend.rotation.set(s * 1.35, 0, 0);
        if (!leftHeld) arms[0].pivot.rotation.set(-s * 1.4, 0, -0.25);
        arms[1].pivot.rotation.set(-s * 1.4, 0, 0.25);
      } else if (exercise === "bag") {
        const p = pose.time * 7.0;
        const jabL = Math.max(0, Math.sin(p));
        const jabR = Math.max(0, Math.sin(p + Math.PI));
        body.rotation.set(0.08, (jabR - jabL) * 0.28, 0);
        legs[0].pivot.rotation.set(-0.22, 0, -0.12);
        legs[1].pivot.rotation.set(0.18, 0, 0.12);
        if (!leftHeld) arms[0].pivot.rotation.set(-1.05 - jabL * 0.55, 0.2, -0.25);
        arms[1].pivot.rotation.set(-1.05 - jabR * 0.55, -0.2, 0.25);
      } else if (exercise === "stretch") {
        const p = pose.time * 2.8;
        const sway = Math.sin(p) * 0.26;
        body.rotation.set(0, 0, sway);
        headNode.rotation.set(-0.1, 0, sway * 0.5);
        if (!leftHeld) arms[0].pivot.rotation.set(-2.75, 0, -0.25 + sway * 0.4);
        arms[1].pivot.rotation.set(-2.75, 0, 0.25 + sway * 0.4);
      } else if (exercise === "ball") {
        const b = Math.abs(Math.sin(pose.time * 5.2)) * 0.08;
        body.position.y = -sitDrop + b;
        if (!leftHeld) arms[0].pivot.rotation.set(-0.5 - b * 3, 0, -0.35);
        arms[1].pivot.rotation.set(-0.5 - b * 3, 0, 0.35);
      }

      body.scaling.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    },
  };
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function lerpAngle(from, to, t) {
  return from + wrapAngle(to - from) * t;
}

/** Squash on takeoff, then stretch. Starts at 0 so a jump doesn't pop the body scale. */
function airStretchTarget(t) {
  if (t < SQUAT_TIME) return -JUMP_SQUAT * smoothstep(0, SQUAT_TIME, t);
  const rise = smoothstep(SQUAT_TIME, SQUAT_TIME + STRETCH_TIME, t);
  return -JUMP_SQUAT + (JUMP_STRETCH + JUMP_SQUAT) * rise;
}

function signPow(value, power) {
  return Math.sign(value) * Math.abs(value) ** power;
}

/** The girl and boy torso outlines mixed by `mix`, smoothed into many more sections. */
function torsoSections(mix) {
  const rows = TORSO_GIRL.map((girl, index) => girl.map((value, k) => value + (TORSO_BOY[index][k] - value) * mix));
  const out = [];
  const pick = (index) => rows[Math.max(0, Math.min(rows.length - 1, index))];
  for (let i = 0; i < rows.length - 1; i += 1) {
    const steps = i === 0 || i === rows.length - 2 ? 2 : 3;
    for (let k = 0; k < steps; k += 1) {
      const t = k / steps;
      const [a, b, c, d] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
      const value = (n) =>
        0.5 * (2 * b[n] + (-a[n] + c[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (-a[n] + 3 * b[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push({ y: value(0), w: Math.max(0, value(1)), f: Math.max(0, value(2)), b: Math.max(0, value(3)) });
    }
  }
  const last = rows[rows.length - 1];
  out.push({ y: last[0], w: 0, f: 0, b: 0 });
  return out;
}

/** The section at height `y`, between the two nearest built ones. */
function sectionAt(sections, y) {
  if (y <= sections[0].y) return sections[0];
  for (let i = 1; i < sections.length; i += 1) {
    const next = sections[i];
    if (y > next.y) continue;
    const prev = sections[i - 1];
    const t = (y - prev.y) / (next.y - prev.y || 1);
    return { y, w: prev.w + (next.w - prev.w) * t, f: prev.f + (next.f - prev.f) * t, b: prev.b + (next.b - prev.b) * t };
  }
  return sections[sections.length - 1];
}

/**
 * Builds `mesh` as a surface through the torso `sections`: the whole torso by default, or rows
 * evenly spaced from `from` to `to`, part way round (`theta` either side of the front) and grown
 * out by `grow(y)`. `u` and `v` set how many texture tiles go round and per unit of height.
 */
function loft(mesh, sections, options) {
  const { from, to, rows: count, theta = Math.PI, columns = 40, grow = () => 0, u = 1, v = 1, ripple = 0, clampBelow = -Infinity, doubleSided = false } = options;
  const heights = from === undefined ? sections.map((s) => s.y) : Array.from({ length: count + 1 }, (_, j) => from + ((to - from) * j) / count);
  const base = heights[0];
  const positions = [];
  const uvs = [];
  const indices = [];
  const square = 2 / SECTION;
  const partial = theta < Math.PI;
  const span = Math.max(1e-4, Math.abs(heights[heights.length - 1] - base));
  for (const [j, y] of heights.entries()) {
    const at = from === undefined ? sections[j] : sectionAt(sections, Math.max(y, clampBelow));
    const g = at.w > 0 ? grow(y) : 0;
    const drop = ripple ? (Math.abs(y - base) / span) ** 1.35 * ripple : 0;
    for (let i = 0; i <= columns; i += 1) {
      // Round from the back, out past +x, across the front, and back by -x, so prints read the right way.
      const share = i / columns;
      const angle = partial ? theta - 2 * theta * share : Math.PI - 2 * Math.PI * share;
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      const fold = drop ? (Math.sin(angle * 8) * 0.7 + Math.sin(angle * 13 + 0.6) * 0.3) * drop : 0;
      const depth = (c >= 0 ? at.f : at.b) + g + fold;
      positions.push((at.w + g + fold) * signPow(s, square), y, depth * signPow(c, square));
      uvs.push(share * u, partial ? (y - base) / (heights[heights.length - 1] - base) : Math.abs(y - base) / v);
    }
  }
  const row = columns + 1;
  for (let j = 0; j < heights.length - 1; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * row + i;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const middle = (heights[0] + heights[heights.length - 1]) / 2;
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  let score = 0;
  for (let i = 0; i < positions.length; i += 3) score += normals[i] * positions[i] + normals[i + 1] * (positions[i + 1] - middle) + normals[i + 2] * positions[i + 2];
  if (score < 0) {
    for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
    VertexData.ComputeNormals(positions, indices, normals);
  }
  weld(positions, normals);
  const data = new VertexData();
  if (doubleSided) {
    const count3 = positions.length / 3;
    data.positions = [...positions, ...positions];
    data.normals = [...normals, ...Array.from(normals, (n) => -n)];
    data.uvs = [...uvs, ...uvs];
    const inside = [];
    for (let t = 0; t < indices.length; t += 3) inside.push(indices[t] + count3, indices[t + 2] + count3, indices[t + 1] + count3);
    data.indices = [...indices, ...inside];
  } else {
    data.positions = positions;
    data.normals = normals;
    data.uvs = uvs;
    data.indices = indices;
  }
  data.applyToMesh(mesh, true);
  mesh.refreshBoundingInfo();
}

/** A rounded limb hanging from its joint, through the [drop, radius] `outline`. */
function limbMesh(scene, name, outline) {
  const shape = [];
  const [topDrop, topRadius] = outline[0];
  const [endDrop, endRadius] = outline[outline.length - 1];
  for (let i = 0; i <= 5; i += 1) {
    const a = (i / 5) * (Math.PI / 2);
    shape.push(new Vector3(Math.max(0.0001, endRadius * Math.sin(a)), -endDrop - endRadius * 0.85 * Math.cos(a), 0));
  }
  for (let k = outline.length - 2; k >= 1; k -= 1) shape.push(new Vector3(outline[k][1], -outline[k][0], 0));
  for (let i = 0; i <= 5; i += 1) {
    const a = (i / 5) * (Math.PI / 2);
    shape.push(new Vector3(Math.max(0.0001, topRadius * Math.cos(a)), -topDrop + topRadius * 0.9 * Math.sin(a), 0));
  }
  return MeshBuilder.CreateLathe(name, { shape, tessellation: 22 }, scene);
}

/** Radius of the head round its middle at height `y`: a rounded crown, straight sides, and a jaw tapering to the chin. */
function headRadius(y) {
  if (y > 0.105) return 0.115 + Math.sqrt(Math.max(0, 0.075 ** 2 - (y - 0.105) ** 2));
  if (y > -0.06) return 0.19;
  const t = Math.min(1, (y + 0.06) / -(HEAD_CHIN - 0.06));
  return 0.19 * Math.sqrt(Math.max(0, 1 - t * t)) ** 0.75;
}

/** A point on the head `angle` round from the face at height `y`, pushed out by `lift`. The jaw narrows and the chin juts forward. */
function headSurface(angle, y, lift = 0) {
  const r = headRadius(y) + lift;
  const jaw = smoothstep(-0.06, -HEAD_CHIN, y);
  const ahead = Math.cos(angle) * r;
  return [-Math.sin(angle) * r * (1 - 0.2 * jaw), y, ahead >= 0 ? ahead : ahead * (1 - 0.45 * jaw)];
}

/** A grid over `point(i, j)` with its UVs, normals welded across the seam, faces pointing out of `center`. */
function gridMesh(scene, name, columns, rows, point, center, uv) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= columns; i += 1) {
      positions.push(...point(i, j));
      uvs.push(...uv(i, j));
    }
  }
  const row = columns + 1;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * row + i;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const normals = new Float32Array(positions.length);
  VertexData.ComputeNormals(positions, indices, normals);
  let score = 0;
  for (let i = 0; i < positions.length; i += 3) {
    score += normals[i] * (positions[i] - center[0]) + normals[i + 1] * (positions[i + 1] - center[1]) + normals[i + 2] * (positions[i + 2] - center[2]);
  }
  if (score < 0) {
    for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
    VertexData.ComputeNormals(positions, indices, normals);
  }
  weld(positions, normals);
  const mesh = new Mesh(name, scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.uvs = uvs;
  data.applyToMesh(mesh);
  return mesh;
}

/** The head: a rounded crown, a jaw and chin below the face, and an ear on each side. */
function buildHead(scene) {
  const heights = [HEAD_HALF];
  for (let i = 0; i <= 6; i += 1) heights.push(0.105 + 0.075 * Math.cos((i / 6) * (Math.PI / 2)));
  heights.push(0.03, -0.06);
  for (let i = 1; i <= 10; i += 1) heights.push(-0.06 - (i / 10) * (HEAD_CHIN - 0.06));
  const columns = 40;
  const skull = gridMesh(
    scene,
    "avatarHeadMesh",
    columns,
    heights.length - 1,
    (i, j) => (j === 0 ? [0, HEAD_HALF, 0] : headSurface((i / columns) * Math.PI * 2, heights[j])),
    [0, -0.02, 0],
    (i, j) => [i / columns, 1 - j / (heights.length - 1)],
  );
  const ears = [-1, 1].map((side) => {
    const ear = MeshBuilder.CreateSphere(`avatarEar${side}`, { diameter: 1, segments: 12 }, scene);
    ear.scaling.set(0.034, 0.105, 0.068);
    ear.rotation.set(0, side * 0.32, side * -0.06);
    ear.position.set(side * 0.186, -0.035, -0.022);
    return ear;
  });
  const head = Mesh.MergeMeshes([skull, ...ears], true, true);
  head.name = "avatarHeadMesh";
  return head;
}

/**
 * The face decal: a patch hugging the front of the head, a little out from it. It reaches from
 * the brow to the chin, so the painted eyes land halfway down the head and the mouth above the chin.
 */
function facePatch(scene, name) {
  const span = 0.85;
  const top = 0.1;
  const height = 0.34;
  return gridMesh(
    scene,
    name,
    20,
    12,
    (i, j) => headSurface(-span + (i / 20) * span * 2, top - height + (j / 12) * height, 0.0015),
    [0, -0.05, 0],
    (i, j) => [i / 20, j / 12],
  );
}

function accessoryMaterial(scene, name, hex) {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = hexToColor3(hex);
  material.specularColor = new Color3(0.2, 0.2, 0.22);
  return material;
}

/** Hood worn up: a shell behind the head, framed by a thick fur trim with fuzzy tufts. */
function buildHood(scene) {
  const shell = MeshBuilder.CreateSphere("hoodShell", { diameter: 0.5, segments: 20, slice: 0.5 }, scene);
  shell.rotation.x = -Math.PI / 2;
  shell.scaling.set(1.06, 1.55, 1.25);
  shell.position.set(0, -0.03, 0.1);

  const path = [];
  const rimPoint = (angle) => new Vector3(Math.sin(angle) * 0.255, Math.cos(angle) * 0.275 + 0.0, 0.11 + Math.abs(Math.sin(angle)) * 0.02);
  for (let i = 0; i <= 40; i += 1) path.push(rimPoint(-2.45 + (i / 40) * 4.9));
  const rim = MeshBuilder.CreateTube("hoodRim", { path, radius: 0.05, tessellation: 12, cap: Mesh.CAP_ALL }, scene);
  const pieces = [shell, rim];
  const rand = mulberry32(17);
  for (let i = 0; i < 110; i += 1) {
    const angle = -2.45 + rand() * 4.9;
    const tuft = MeshBuilder.CreateCylinder(
      "hoodTuft",
      { height: 0.025 + rand() * 0.035, diameterTop: 0, diameterBottom: 0.03 + rand() * 0.02, tessellation: 5 },
      scene,
    );
    const at = rimPoint(angle);
    const out = 0.035 + rand() * 0.015;
    tuft.position.set(at.x + Math.sin(angle) * out, at.y + Math.cos(angle) * out, at.z + (rand() - 0.5) * 0.06);
    tuft.rotation.set((rand() - 0.5) * 1.6, 0, -angle + (rand() - 0.5) * 1.2);
    pieces.push(tuft);
  }
  for (let i = 0; i < 30; i += 1) {
    const a = rand() * Math.PI * 2;
    const b = rand() * 1.2;
    const tuft = MeshBuilder.CreateCylinder("hoodShellTuft", { height: 0.04, diameterTop: 0, diameterBottom: 0.03, tessellation: 5 }, scene);
    const dir = new Vector3(Math.cos(a) * Math.sin(b + 0.3), Math.sin(a) * Math.sin(b + 0.3), -Math.cos(b + 0.3));
    tuft.position.set(dir.x * 0.265, dir.y * 0.31 - 0.03, 0.1 + dir.z * 0.39);
    tuft.rotation.set(Math.atan2(dir.z, Math.hypot(dir.x, dir.y)) * -1, 0, -Math.atan2(dir.x, dir.y));
    pieces.push(tuft);
  }
  return Mesh.MergeMeshes(pieces, true, true);
}

function buildHipCloth(scene) {
  const plane = MeshBuilder.CreatePlane("hipCloth", { width: 0.15, height: 0.26 }, scene);
  plane.rotation.set(0, -Math.PI / 4, -0.05);
  plane.position.y = -0.13;
  plane.bakeCurrentTransformIntoVertices();
  return plane;
}

/** Sheer, crumpled fabric: translucent with darker folds and a ragged hem. */
function paintHipCloth(ctx, w, h, color) {
  const rand = mulberry32(23);
  const hem = Array.from({ length: 11 }, () => h * (0.82 + rand() * 0.16));
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(w * 0.05, 0);
    ctx.lineTo(w * 0.95, 0);
    for (let i = 10; i >= 0; i -= 1) ctx.lineTo(w * (0.05 + (i / 10) * 0.9), hem[i]);
    ctx.closePath();
  };
  ctx.clearRect(0, 0, w, h);
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = color;
  outline();
  ctx.fill();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 9; i += 1) {
    const x = rand() * w;
    ctx.strokeStyle = rand() < 0.5 ? "rgba(0, 0, 0, 0.35)" : "rgba(160, 160, 170, 0.25)";
    ctx.lineWidth = 2 + rand() * 5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 30, h * 0.5, x + (rand() - 0.5) * 20, h * 0.85);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = "#000";
  outline();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

/** How far a mesh reaches from `origin` along `direction`, counting only vertices near that line. */
function surfaceDepth(mesh, origin, direction, reach = 0.045) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
  let depth = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] - origin.x;
    const y = positions[i + 1] - origin.y;
    const z = positions[i + 2] - origin.z;
    const along = x * direction.x + y * direction.y + z * direction.z;
    if (along <= depth) continue;
    if (x * x + y * y + z * z - along * along < reach * reach) depth = along;
  }
  return depth;
}

/** A fine gold chain round the base of the neck, dipping in front to a pink pendant on the chest. */
function buildNecklace(scene) {
  const root = new TransformNode("necklace", scene);
  const gold = metalMaterial(scene, "necklaceGold", "#f0c14d");
  const gemMat = accessoryMaterial(scene, "necklaceGem", "#ff8fb8");
  gemMat.specularColor = new Color3(0.9, 0.9, 0.9);
  gemMat.specularPower = 120;
  const chain = MeshBuilder.CreateTorus("necklaceChain", { diameter: 1, thickness: 0.05, tessellation: 32 }, scene);
  chain.parent = root;
  chain.rotation.x = 0.5;
  chain.material = gold;
  const drop = MeshBuilder.CreateCylinder("necklaceDrop", { height: 1, diameter: 0.006, tessellation: 6 }, scene);
  drop.parent = root;
  drop.material = gold;
  const pendant = MeshBuilder.CreateSphere("necklacePendant", { diameter: 0.022, segments: 12 }, scene);
  pendant.parent = root;
  pendant.scaling.z = 0.6;
  pendant.material = gemMat;
  return {
    root,
    meshes: [chain, drop, pendant],
    /** Rings the neck at body height `y`, with the pendant at `pendantY` resting on the chest `front`. */
    fit(y, neckRadius, pendantY, front) {
      root.position.set(0, y, 0);
      const ring = neckRadius + 0.01;
      chain.scaling.set(ring * 2, ring * 2, ring * 2.5);
      const lowY = -Math.sin(0.5) * ring * 1.25;
      const lowZ = Math.cos(0.5) * ring * 1.25;
      pendant.position.set(0, pendantY - y, front + 0.009);
      drop.position.set(0, (lowY + pendant.position.y) / 2, (lowZ + pendant.position.z) / 2);
      drop.scaling.y = Math.max(0.005, Math.hypot(lowY - pendant.position.y, pendant.position.z - lowZ));
      drop.rotation.x = -Math.atan2(pendant.position.z - lowZ, lowY - pendant.position.y);
    },
  };
}

/** A pink band worn over the hair, above the eyes. */
function buildWearHeadband(scene) {
  const band = MeshBuilder.CreateTorus("wearHeadband", { diameter: 0.46, thickness: 0.038, tessellation: 28 }, scene);
  band.position.y = 0.15;
  band.scaling.set(1, 1, 0.92);
  const material = accessoryMaterial(scene, "wearHeadbandMat", "#ff7eb3");
  material.zOffset = -5;
  band.material = material;
  return band;
}

/** Mini course squishies, one of which the avatar can carry in the right hand. */
function buildHeldSquishies(scene) {
  const root = new TransformNode("heldSquishy", scene);
  const ink = accessoryMaterial(scene, "heldInk", "#2a1c24");
  const eyeWhite = accessoryMaterial(scene, "heldEye", "#fffaf6");

  const gloss = (name, hex, shine) => {
    const material = accessoryMaterial(scene, name, hex);
    material.emissiveColor = hexToColor3(hex).scale(0.14);
    material.specularColor = new Color3(shine, shine, shine);
    return material;
  };

  const faceOn = (parent, z, scale = 1) => {
    const meshes = [];
    for (const side of [-1, 1]) {
      const eye = MeshBuilder.CreateSphere("heldEyeBall", { diameter: 0.036 * scale, segments: 8 }, scene);
      eye.parent = parent;
      eye.position.set(side * 0.042 * scale, 0.02 * scale, z);
      eye.material = eyeWhite;
      const pupil = MeshBuilder.CreateSphere("heldPupil", { diameter: 0.015 * scale, segments: 6 }, scene);
      pupil.parent = parent;
      pupil.position.set(side * 0.042 * scale, 0.018 * scale, z + 0.016 * scale);
      pupil.material = ink;
      meshes.push(eye, pupil);
    }
    const mouth = MeshBuilder.CreateSphere("heldMouth", { diameter: 0.026 * scale, segments: 6 }, scene);
    mouth.parent = parent;
    mouth.scaling.set(1.45, 0.42, 0.45);
    mouth.position.set(0, -0.028 * scale, z);
    mouth.material = ink;
    meshes.push(mouth);
    return meshes;
  };

  const adopt = (node, meshes) => {
    node.parent = root;
    node.setEnabled(false);
    for (const mesh of meshes) mesh.isPickable = false;
    return { node, meshes };
  };

  const dumpling = new TransformNode("heldDumpling", scene);
  const bunMat = gloss("heldDumplingMat", "#ffb8d2", 0.35);
  const bun = MeshBuilder.CreateSphere("heldDumplingBun", { diameter: 0.2, segments: 16 }, scene);
  bun.parent = dumpling;
  bun.scaling.set(1, 0.78, 0.94);
  bun.material = bunMat;
  const tip = MeshBuilder.CreateCylinder(
    "heldDumplingTip",
    { height: 0.045, diameterTop: 0.006, diameterBottom: 0.042, tessellation: 8 },
    scene,
  );
  tip.parent = dumpling;
  tip.position.set(0.012, 0.09, 0.01);
  tip.rotation.z = -0.45;
  tip.material = bunMat;
  const seam = MeshBuilder.CreateTorus("heldDumplingSeam", { diameter: 0.11, thickness: 0.012, tessellation: 14 }, scene);
  seam.parent = dumpling;
  seam.position.y = 0.045;
  seam.material = gloss("heldDumplingSeamMat", "#f094b4", 0.3);
  const dumplingGroup = adopt(dumpling, [bun, tip, seam, ...faceOn(dumpling, 0.09)]);

  const jelly = new TransformNode("heldJelly", scene);
  const jellyMat = gloss("heldJellyMat", "#ff6f9e", 0.62);
  const cube = roundedBox(scene, "heldJellyCube", {
    width: 0.16,
    height: 0.14,
    depth: 0.16,
    radius: 0.04,
    segments: 4,
  });
  cube.parent = jelly;
  cube.material = jellyMat;
  const sugarMat = accessoryMaterial(scene, "heldSugar", "#fff6ee");
  const sugars = [];
  for (let i = 0; i < 6; i += 1) {
    const grain = MeshBuilder.CreateBox("heldSugar", { size: 0.014 }, scene);
    grain.parent = jelly;
    const angle = (i / 6) * Math.PI * 2;
    grain.position.set(Math.cos(angle) * 0.038, 0.078, Math.sin(angle) * 0.038);
    grain.rotation.set(angle, angle * 0.4, 0.3);
    grain.material = sugarMat;
    sugars.push(grain);
  }
  const jellyGroup = adopt(jelly, [cube, ...sugars, ...faceOn(jelly, 0.086, 0.9)]);

  const cheese = new TransformNode("heldCheese", scene);
  const cheeseMat = gloss("heldCheeseMat", "#ffd54a", 0.28);
  const wedge = roundedBox(scene, "heldCheeseBody", {
    width: 0.17,
    height: 0.12,
    depth: 0.15,
    radius: 0.022,
    segments: 3,
  });
  wedge.parent = cheese;
  wedge.material = cheeseMat;
  const holeMat = gloss("heldCheeseHole", "#c9841a", 0.12);
  const holes = [
    [-0.028, 0.052, 0.008],
    [0.032, 0.05, -0.02],
    [-0.018, 0.004, 0.07],
    [0.03, -0.014, 0.068],
  ].map(([x, y, z], index) => {
    const hole = MeshBuilder.CreateSphere(`heldHole${index}`, { diameter: index < 2 ? 0.042 : 0.034, segments: 8 }, scene);
    hole.parent = cheese;
    hole.position.set(x, y, z);
    hole.material = holeMat;
    return hole;
  });
  const cheeseGroup = adopt(cheese, [wedge, ...holes, ...faceOn(cheese, 0.08, 0.85)]);

  const blob = new TransformNode("heldBlob", scene);
  const blobMat = gloss("heldBlobMat", "#ff36e7", 0.55);
  const puff = MeshBuilder.CreateSphere("heldBlobBody", { diameter: 0.2, segments: 16 }, scene);
  puff.parent = blob;
  puff.scaling.set(1.08, 0.82, 1);
  puff.material = blobMat;
  const blobGroup = adopt(blob, [puff, ...faceOn(blob, 0.098)]);

  const groups = { dumpling: dumplingGroup, jelly: jellyGroup, cheese: cheeseGroup, blob: blobGroup };
  let current = "";
  return {
    root,
    meshes: Object.values(groups).flatMap((group) => group.meshes),
    get id() {
      return current;
    },
    show(id) {
      current = groups[id] ? id : "";
      root.setEnabled(Boolean(current));
      for (const [key, group] of Object.entries(groups)) group.node.setEnabled(key === current);
    },
  };
}

/**
 * A chunky toy blaster for the boss fight. The barrel runs down the arm (-y), so it points
 * forward once the arm is raised, and the grip sits in the palm.
 */
function buildBlaster(scene) {
  const root = new TransformNode("blaster", scene);
  const body = accessoryMaterial(scene, "blasterBody", "#3a78f2");
  body.specularColor = new Color3(0.5, 0.5, 0.55);
  const trim = accessoryMaterial(scene, "blasterTrim", "#ffd23f");
  const tip = accessoryMaterial(scene, "blasterTip", "#ff8a1c");
  tip.emissiveColor = new Color3(0.35, 0.14, 0.02);
  const part = (mesh, material, x, y, z) => {
    mesh.parent = root;
    mesh.position.set(x, y, z);
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  };
  const meshes = [
    part(MeshBuilder.CreateBox("blasterBody", { width: 0.1, height: 0.3, depth: 0.12 }, scene), body, 0, -0.1, 0.02),
    part(MeshBuilder.CreateBox("blasterStripe", { width: 0.105, height: 0.05, depth: 0.125 }, scene), trim, 0, -0.04, 0.02),
    part(MeshBuilder.CreateCylinder("blasterBarrel", { height: 0.12, diameter: 0.06, tessellation: 12 }, scene), body, 0, -0.3, 0.04),
    part(MeshBuilder.CreateCylinder("blasterTip", { height: 0.04, diameter: 0.075, tessellation: 12 }, scene), tip, 0, -0.37, 0.04),
    part(MeshBuilder.CreateBox("blasterGrip", { width: 0.07, height: 0.07, depth: 0.12 }, scene), trim, 0, 0.0, -0.07),
  ];
  return { root, meshes };
}

/** A slim gold bangle with a pink bead, on the wrist. */
function buildBracelet(scene) {
  const root = new TransformNode("bracelet", scene);
  const gold = metalMaterial(scene, "braceletGold", "#f0c14d");
  const band = MeshBuilder.CreateTorus("braceletBand", { diameter: 0.072, thickness: 0.009, tessellation: 24 }, scene);
  band.parent = root;
  band.position.y = WRIST_Y + 0.014;
  band.material = gold;
  const bead = MeshBuilder.CreateSphere("braceletBead", { diameter: 0.017, segments: 10 }, scene);
  bead.parent = root;
  bead.position.set(-0.037, WRIST_Y + 0.014, 0.008);
  bead.material = accessoryMaterial(scene, "braceletBeadMat", "#ff8fb8");
  return { root, meshes: [band, bead] };
}

function buildBow(scene) {
  const loops = [-1, 1].map((side) => {
    const loop = MeshBuilder.CreateTorus("bowLoop", { diameter: 0.13, thickness: 0.045, tessellation: 16 }, scene);
    loop.scaling.set(0.75, 1, 0.5);
    loop.rotation.set(Math.PI / 2, 0, side * 0.5);
    loop.position.x = side * 0.065;
    return loop;
  });
  const knot = MeshBuilder.CreateSphere("bowKnot", { diameter: 0.06, segments: 10 }, scene);
  return Mesh.MergeMeshes([...loops, knot], true, true);
}

export function createPreview(canvas) {
  const engine = new Engine(canvas, true, {
    adaptToDeviceRatio: true,
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
  });
  engine.enableOfflineSupport = false;
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  const camera = new ArcRotateCamera("previewCam", Math.PI / 2 - 0.35, 1.36, 2.5, new Vector3(0, 0.66, 0), scene);
  camera.inputs.clear();
  const hemi = new HemisphericLight("previewHemi", new Vector3(0.2, 1, 0.3), scene);
  hemi.intensity = 0.8;
  hemi.groundColor = new Color3(0.55, 0.45, 0.55);
  const key = new DirectionalLight("previewKey", new Vector3(-0.4, -0.6, 0.7), scene);
  key.intensity = 0.55;
  const avatar = buildAvatar(scene);
  avatar.update(0, { x: 0, y: 0, z: 0, facing: 0, airborne: false, moving: false, time: 0 });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let running = false;
  let time = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.floor(rect.width * ratio));
    const height = Math.max(1, Math.floor(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      engine.resize();
    }
  };

  return {
    avatar,
    resize,
    start() {
      resize();
      if (running) return;
      running = true;
      engine.runRenderLoop(() => {
        const dt = engine.getDeltaTime() / 1000;
        time += dt;
        if (!reduceMotion) avatar.root.rotation.y = Math.sin(time * 0.6) * 0.7;
        const ease = reduceMotion ? 1 : Math.min(1, dt * 6);
        camera.target.y += (avatar.height * 0.516 - camera.target.y) * ease;
        camera.radius += (avatar.height * 2.12 - camera.radius) * ease;
        avatar.update(dt, {
          x: 0,
          y: 0,
          z: 0,
          facing: avatar.root.rotation.y,
          airborne: false,
          moving: false,
          time,
        });
        scene.render();
      });
    },
    stop() {
      running = false;
      engine.stopRenderLoop();
    },
  };
}
