import * as THREE from 'three';
import { HeroCustomization, PowerupType } from './types';
import { ProceduralTextureSet } from './textures';
import { createExtrudedStar, createWingBladeGeo } from './world';

export interface HeroRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  capeSegments: THREE.Mesh[];
  scarfTails: THREE.Mesh[];
  orbitRing: THREE.Mesh | null;
  lightsaberGroup: THREE.Group;
  eyeLaserGroup: THREE.Group;
  eyeLaserLeft: THREE.Mesh;
  eyeLaserRight: THREE.Mesh;
  flightAuraGroup: THREE.Group;
  exoGroup: THREE.Group;
  exoLeftArm: THREE.Group;
  exoRightArm: THREE.Group;
  exoLeftLeg: THREE.Group;
  exoRightLeg: THREE.Group;
  applyCustomization: (config: HeroCustomization) => void;
  setHitFlash: (amount: number) => void;
  setActivePowerupVisual: (type: PowerupType | null) => void;
  setEyeLaserBeam: (length: number, active: boolean) => void;
  dispose: () => void;
}

function createExtrudedLightning(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.05 * scale, 0.24 * scale);
  s.lineTo(-0.14 * scale, 0.02 * scale);
  s.lineTo(0.01 * scale, 0.02 * scale);
  s.lineTo(-0.07 * scale, -0.24 * scale);
  s.lineTo(0.15 * scale, -0.01 * scale);
  s.lineTo(0.01 * scale, -0.01 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createExtrudedHeart(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.18 * scale);
  s.bezierCurveTo(-0.26 * scale, 0.02 * scale, -0.22 * scale, 0.24 * scale, 0, 0.1 * scale);
  s.bezierCurveTo(0.22 * scale, 0.24 * scale, 0.26 * scale, 0.02 * scale, 0, -0.18 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createExtrudedShield(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.2 * scale);
  s.lineTo(0.18 * scale, 0.12 * scale);
  s.lineTo(0.15 * scale, -0.06 * scale);
  s.lineTo(0, -0.22 * scale);
  s.lineTo(-0.15 * scale, -0.06 * scale);
  s.lineTo(-0.18 * scale, 0.12 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Kid Superhero Rig modeled after Ahmed's photos:
 * - Warm tan skin, dark wavy side-swept hair, expressive face
 * - Transformative 3D superpower forms: Super Muscles, Flight, Plasma Lightsaber,
 *   Eye Lasers, and Rare Armored Robot Exoskeleton!
 */
export function createHeroRig(
  initial: HeroCustomization,
  textures: ProceduralTextureSet,
): HeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Contact shadow disc
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 1.75)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Core Hero Materials
  const suitMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initial.suitColor),
      roughness: 0.42,
      metalness: 0.12,
      clearcoat: 0.22,
      clearcoatRoughness: 0.4,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initial.accentColor),
      roughness: 0.34,
      metalness: 0.22,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    }),
  );
  const energyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.energyColor),
      emissive: new THREE.Color(initial.energyColor),
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.12,
    }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a785,
      roughness: 0.54,
      metalness: 0.02,
    }),
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.kidFaceTexture,
      roughness: 0.5,
      metalness: 0.02,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1412,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );
  const whiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f4f8,
      roughness: 0.45,
      metalness: 0.05,
    }),
  );

  // Torso (kid proportions)
  const torso = new THREE.Group();
  torso.position.y = 0.78;
  body.add(torso);

  const chestMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.28, 10, 16)), suitMat);
  chestMesh.scale.set(1.06, 1.0, 0.88);
  chestMesh.position.y = 0.12;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.27, 0.1, 16)), accentMat);
  belt.position.y = -0.1;
  belt.castShadow = true;
  torso.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.11, 0.08)), energyMat);
  buckle.position.set(0, -0.1, 0.25);
  torso.add(buckle);

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.055, 8, 16)), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.36;
  torso.add(collar);

  const emblemHolder = new THREE.Group();
  emblemHolder.position.set(0, 0.15, 0.26);
  torso.add(emblemHolder);

  // Kid Head (larger expressive proportions matching Ahmed!)
  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);

  const headSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 22, 18)), skinMat);
  headSphere.scale.set(0.96, 1.04, 0.94);
  headSphere.castShadow = true;
  head.add(headSphere);

  const facePlate = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.323, 20, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.22, Math.PI * 0.56)),
    faceMat,
  );
  facePlate.rotation.y = Math.PI / 2;
  facePlate.scale.set(0.94, 1.04, 0.96);
  head.add(facePlate);

  const earGeo = trackGeo(new THREE.SphereGeometry(0.065, 10, 10));
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.3, -0.02, -0.01);
  earL.scale.set(0.55, 1.15, 0.75);
  const earR = earL.clone();
  earR.position.x = 0.3;
  head.add(earL, earR);

  // Dark wavy side-swept kid hair
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat,
  );
  hairCap.position.set(0, 0.035, -0.025);
  hairCap.scale.set(1.0, 0.98, 1.03);
  hairCap.castShadow = true;
  head.add(hairCap);

  const hairBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.325, 16, 12, Math.PI * 0.78, Math.PI * 1.44, Math.PI * 0.25, Math.PI * 0.52)),
    hairMat,
  );
  hairBack.position.set(0, 0.0, -0.03);
  head.add(hairBack);

  const puffGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));
  const fringeSpecs: [number, number, number, number, number, number][] = [
    [-0.14, 0.25, 0.22, 1.35, 0.65, 0.8],
    [0.02, 0.27, 0.24, 1.4, 0.7, 0.8],
    [0.17, 0.23, 0.2, 1.25, 0.68, 0.75],
    [-0.24, 0.14, 0.13, 0.7, 0.9, 0.8],
    [0.24, 0.13, 0.13, 0.7, 0.85, 0.8],
  ];
  fringeSpecs.forEach(([x, y, z, sx, sy, sz]) => {
    const puff = new THREE.Mesh(puffGeo, hairMat);
    puff.position.set(x, y, z);
    puff.scale.set(sx, sy, sz);
    puff.castShadow = true;
    head.add(puff);
  });

  const maskHolder = new THREE.Group();
  head.add(maskHolder);

  // Eye Laser Powerup Beams + Glowing Eyes
  const eyeLaserGroup = new THREE.Group();
  eyeLaserGroup.visible = false;
  head.add(eyeLaserGroup);

  const laserMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2a5f,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const laserCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2a5f,
      emissive: new THREE.Color(0xff2a5f),
      emissiveIntensity: 3.0,
    }),
  );

  const eyeGlowL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), eyeGlowMat);
  eyeGlowL.position.set(-0.1, 0.03, 0.29);
  const eyeGlowR = eyeGlowL.clone();
  eyeGlowR.position.x = 0.1;
  eyeLaserGroup.add(eyeGlowL, eyeGlowR);

  const beamGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.09, 1, 8));
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 0.5);
  const coreGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.035, 1, 6));
  coreGeo.rotateX(Math.PI / 2);
  coreGeo.translate(0, 0, 0.5);

  const eyeLaserLeft = new THREE.Mesh(beamGeo, laserMat);
  eyeLaserLeft.position.set(-0.1, 0.03, 0.31);
  eyeLaserLeft.add(new THREE.Mesh(coreGeo, laserCoreMat));
  eyeLaserLeft.visible = false;

  const eyeLaserRight = new THREE.Mesh(beamGeo, laserMat);
  eyeLaserRight.position.set(0.1, 0.03, 0.31);
  eyeLaserRight.add(new THREE.Mesh(coreGeo, laserCoreMat));
  eyeLaserRight.visible = false;
  eyeLaserGroup.add(eyeLaserLeft, eyeLaserRight);

  // Arms
  const makeArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 0.26, 0);
    const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), accentMat);
    shoulder.castShadow = true;
    pivot.add(shoulder);

    const sleeve = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.24, 8, 12)), suitMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const gauntlet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.082, 0.17, 12)), accentMat);
    gauntlet.position.y = -0.34;
    gauntlet.castShadow = true;
    pivot.add(gauntlet);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 12, 10)), skinMat);
    hand.position.y = -0.45;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Super Muscles Hulk-out Overlay
  const musclesGroup = new THREE.Group();
  musclesGroup.visible = false;
  const muscleSuitMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff8c38,
      emissive: new THREE.Color(0xff5500),
      emissiveIntensity: 0.3,
      roughness: 0.32,
      metalness: 0.15,
    }),
  );
  const pecL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), muscleSuitMat);
  pecL.position.set(-0.15, 0.17, 0.14);
  pecL.scale.set(1.15, 0.9, 0.85);
  const pecR = pecL.clone();
  pecR.position.x = 0.15;
  const shoulderL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 12)), muscleSuitMat);
  shoulderL.position.set(-0.42, 0.28, 0);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 0.42;
  musclesGroup.add(pecL, pecR, shoulderL, shoulderR);
  torso.add(musclesGroup);

  const bicepGeo = trackGeo(new THREE.SphereGeometry(0.16, 12, 10));
  const muscleArmL = new THREE.Mesh(bicepGeo, muscleSuitMat);
  muscleArmL.position.set(0, -0.18, 0);
  muscleArmL.scale.set(1.25, 1.35, 1.25);
  muscleArmL.visible = false;
  leftArm.add(muscleArmL);

  const muscleArmR = muscleArmL.clone();
  muscleArmR.visible = false;
  rightArm.add(muscleArmR);

  // Plasma Lightsaber held in right hand
  const lightsaberGroup = new THREE.Group();
  lightsaberGroup.position.set(0, -0.46, 0.08);
  lightsaberGroup.rotation.x = Math.PI * 0.48;
  lightsaberGroup.visible = false;

  const hiltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }));
  const saberCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const saberGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
    }),
  );
  const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.045, 0.34, 10)), hiltMat);
  const emitter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.045, 0.08, 10)), accentMat);
  emitter.position.y = 0.18;
  const bladeCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.035, 1.75, 10)), saberCoreMat);
  bladeCore.position.y = 1.08;
  const bladeGlow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.082, 0.088, 1.82, 12)), saberGlowMat);
  bladeGlow.position.y = 1.08;
  lightsaberGroup.add(hilt, emitter, bladeCore, bladeGlow);
  rightArm.add(lightsaberGroup);

  // Legs + Sneakers
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.6, 0);

    const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.095, 0.24, 8, 12)), suitMat);
    leg.position.y = -0.18;
    leg.castShadow = true;
    pivot.add(leg);

    const sneaker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.15, 0.3)), accentMat);
    sneaker.position.set(0, -0.45, 0.05);
    sneaker.castShadow = true;
    pivot.add(sneaker);

    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.05, 0.32)), whiteTrimMat);
    sole.position.set(0, -0.53, 0.05);
    pivot.add(sole);

    return pivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Flight Powerup Aura
  const flightAuraGroup = new THREE.Group();
  flightAuraGroup.visible = false;
  const flightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ee2c0,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const flightRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.045, 8, 28)), flightMat);
  flightRing.rotation.x = Math.PI / 2;
  flightRing.position.y = 0.06;
  const jetConeGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.55, 8));
  const jetL = new THREE.Mesh(jetConeGeo, flightMat);
  jetL.rotation.x = Math.PI;
  jetL.position.set(-0.16, -0.25, -0.05);
  const jetR = jetL.clone();
  jetR.position.x = 0.16;
  flightAuraGroup.add(flightRing, jetL, jetR);
  body.add(flightAuraGroup);

  // RARE ROBOT EXOSKELETON SUIT (wraps around Ahmed's kid body!)
  const exoGroup = new THREE.Group();
  exoGroup.visible = false;
  body.add(exoGroup);

  const exoArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.85,
      clearcoat: 0.8,
    }),
  );
  const exoGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc857,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.82,
    }),
  );
  const exoCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 2.2,
    }),
  );

  const exoCage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.88, 0.74)), exoArmorMat);
  exoCage.position.set(0, 1.05, -0.08);
  exoCage.castShadow = true;
  exoGroup.add(exoCage);

  const reactor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16)), exoCoreMat);
  reactor.rotation.x = Math.PI / 2;
  reactor.position.set(0, 1.12, 0.31);
  exoGroup.add(reactor);

  const canonGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.56, 10));
  canonGeo.rotateX(Math.PI / 2);
  const canonL = new THREE.Mesh(canonGeo, exoGoldMat);
  canonL.position.set(-0.62, 1.62, 0.12);
  const canonR = canonL.clone();
  canonR.position.x = 0.62;
  const tipL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), exoCoreMat);
  tipL.position.set(-0.62, 1.62, 0.42);
  const tipR = tipL.clone();
  tipR.position.x = 0.62;
  exoGroup.add(canonL, canonR, tipL, tipR);

  const makeExoArm = (side: -1 | 1): THREE.Group => {
    const p = new THREE.Group();
    p.position.set(side * 0.76, 1.32, 0);
    const pauldron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.46)), exoGoldMat);
    pauldron.castShadow = true;
    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.48, 0.3)), exoArmorMat);
    upper.position.y = -0.34;
    const fist = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.38, 0.38)), exoGoldMat);
    fist.position.y = -0.74;
    fist.castShadow = true;
    const knuckleGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.1, 0.12)), exoCoreMat);
    knuckleGlow.position.set(0, -0.74, 0.16);
    p.add(pauldron, upper, fist, knuckleGlow);
    return p;
  };
  const exoLeftArm = makeExoArm(-1);
  const exoRightArm = makeExoArm(1);
  exoGroup.add(exoLeftArm, exoRightArm);

  const makeExoLeg = (side: -1 | 1): THREE.Group => {
    const p = new THREE.Group();
    p.position.set(side * 0.38, 0.75, 0);
    const shin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.56, 0.34)), exoArmorMat);
    shin.position.y = -0.28;
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.22, 0.52)), exoGoldMat);
    foot.position.set(0, -0.62, 0.08);
    foot.castShadow = true;
    p.add(shin, foot);
    return p;
  };
  const exoLeftLeg = makeExoLeg(-1);
  const exoRightLeg = makeExoLeg(1);
  exoGroup.add(exoLeftLeg, exoRightLeg);

  const exoShieldRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.15, 0.045, 8, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.6,
      }),
    ),
  );
  exoShieldRing.rotation.x = Math.PI / 2;
  exoShieldRing.position.y = 0.08;
  exoGroup.add(exoShieldRing);

  const backHolder = new THREE.Group();
  backHolder.position.set(0, 0.32, -0.24);
  torso.add(backHolder);

  let capeSegments: THREE.Mesh[] = [];
  let scarfTails: THREE.Mesh[] = [];
  let orbitRing: THREE.Mesh | null = null;
  let dynamicGeos: THREE.BufferGeometry[] = [];

  const clearHolder = (holder: THREE.Group) => {
    while (holder.children.length > 0) holder.remove(holder.children[0]);
  };

  const buildCustomizableParts = (cfg: HeroCustomization) => {
    dynamicGeos.forEach((g) => g.dispose());
    dynamicGeos = [];
    clearHolder(emblemHolder);
    clearHolder(maskHolder);
    clearHolder(backHolder);
    capeSegments = [];
    scarfTails = [];
    orbitRing = null;

    let embGeo: THREE.BufferGeometry;
    if (cfg.emblemStyle === 'star') embGeo = createExtrudedStar(0.16, 0.075, 0.04);
    else if (cfg.emblemStyle === 'heart') embGeo = createExtrudedHeart(0.8);
    else if (cfg.emblemStyle === 'shield') embGeo = createExtrudedShield(0.82);
    else embGeo = createExtrudedLightning(0.85);
    dynamicGeos.push(embGeo);
    emblemHolder.add(new THREE.Mesh(embGeo, energyMat));

    if (cfg.maskStyle === 'visor') {
      const geo = new THREE.CylinderGeometry(0.34, 0.34, 0.14, 18, 1, true, -0.95, 1.9);
      dynamicGeos.push(geo);
      const m = new THREE.Mesh(geo, energyMat);
      m.position.y = 0.03;
      maskHolder.add(m);
    } else if (cfg.maskStyle === 'domino') {
      const geo = new THREE.BoxGeometry(0.46, 0.11, 0.07);
      dynamicGeos.push(geo);
      const bar = new THREE.Mesh(geo, accentMat);
      bar.position.set(0, 0.03, 0.28);
      maskHolder.add(bar);
    } else if (cfg.maskStyle === 'cowl') {
      const finGeo = new THREE.ConeGeometry(0.065, 0.24, 6);
      dynamicGeos.push(finGeo);
      const l = new THREE.Mesh(finGeo, accentMat);
      l.position.set(-0.27, 0.24, 0.02);
      l.rotation.z = 0.35;
      const r = l.clone();
      r.position.x = 0.27;
      r.rotation.z = -0.35;
      maskHolder.add(l, r);
    } else if (cfg.maskStyle === 'halo') {
      const haloGeo = new THREE.TorusGeometry(0.32, 0.032, 10, 28);
      dynamicGeos.push(haloGeo);
      const halo = new THREE.Mesh(haloGeo, energyMat);
      halo.rotation.x = Math.PI / 2 - 0.15;
      halo.position.set(0, 0.45, -0.02);
      maskHolder.add(halo);
    }

    if (cfg.backStyle === 'cape') {
      let parent: THREE.Object3D = backHolder;
      for (let i = 0; i < 3; i++) {
        const w = 0.56 + i * 0.1;
        const h = 0.34;
        const segGeo = new THREE.BoxGeometry(w, h, 0.038);
        segGeo.translate(0, -h / 2, 0);
        dynamicGeos.push(segGeo);
        const seg = new THREE.Mesh(segGeo, accentMat);
        seg.castShadow = true;
        seg.position.set(0, i === 0 ? 0 : -h + 0.02, i === 0 ? 0 : -0.01);
        parent.add(seg);
        capeSegments.push(seg);
        parent = seg;
      }
    } else if (cfg.backStyle === 'wings') {
      const wingGeo = createWingBladeGeo();
      dynamicGeos.push(wingGeo);
      const wL = new THREE.Mesh(wingGeo, energyMat);
      wL.scale.set(-0.85, 0.85, 0.85);
      wL.position.set(-0.1, 0.02, -0.04);
      wL.rotation.y = 0.35;
      const wR = new THREE.Mesh(wingGeo, energyMat);
      wR.scale.set(0.85, 0.85, 0.85);
      wR.position.set(0.1, 0.02, -0.04);
      wR.rotation.y = -0.35;
      backHolder.add(wL, wR);
    } else if (cfg.backStyle === 'scarf') {
      const tailGeo = new THREE.BoxGeometry(0.15, 0.62, 0.045);
      tailGeo.translate(0, -0.31, 0);
      dynamicGeos.push(tailGeo);
      const t1 = new THREE.Mesh(tailGeo, energyMat);
      t1.position.set(-0.11, 0.02, -0.03);
      const t2 = new THREE.Mesh(tailGeo, accentMat);
      t2.position.set(0.11, 0.0, -0.04);
      backHolder.add(t1, t2);
      scarfTails.push(t1, t2);
    } else if (cfg.backStyle === 'rings') {
      const ringGeo = new THREE.TorusGeometry(0.46, 0.034, 10, 28);
      dynamicGeos.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, energyMat);
      ring.position.set(0, -0.1, -0.14);
      backHolder.add(ring);
      orbitRing = ring;
    }
  };

  const applyCustomization = (cfg: HeroCustomization) => {
    suitMat.color.set(cfg.suitColor);
    accentMat.color.set(cfg.accentColor);
    energyMat.color.set(cfg.energyColor);
    energyMat.emissive.set(cfg.energyColor);
    buildCustomizableParts(cfg);
  };

  applyCustomization(initial);

  const setHitFlash = (amount: number) => {
    if (amount > 0.01) {
      suitMat.emissive.setHex(0xffffff);
      suitMat.emissiveIntensity = amount * 0.9;
    } else {
      suitMat.emissive.setHex(0x000000);
      suitMat.emissiveIntensity = 0;
    }
  };

  const setActivePowerupVisual = (type: PowerupType | null) => {
    const isMuscles = type === 'muscles';
    musclesGroup.visible = isMuscles;
    muscleArmL.visible = isMuscles;
    muscleArmR.visible = isMuscles;
    torso.scale.set(isMuscles ? 1.38 : 1, isMuscles ? 1.18 : 1, isMuscles ? 1.3 : 1);
    head.scale.setScalar(isMuscles ? 0.8 : 1);

    lightsaberGroup.visible = type === 'lightsaber';
    eyeLaserGroup.visible = type === 'eyelaser';
    if (type !== 'eyelaser') {
      eyeLaserLeft.visible = false;
      eyeLaserRight.visible = false;
    }
    flightAuraGroup.visible = type === 'flight';
    exoGroup.visible = type === 'exoskeleton';
  };

  const setEyeLaserBeam = (length: number, active: boolean) => {
    eyeLaserLeft.visible = active;
    eyeLaserRight.visible = active;
    if (active) {
      eyeLaserLeft.scale.set(1, 1, Math.max(0.5, length));
      eyeLaserRight.scale.set(1, 1, Math.max(0.5, length));
    }
  };

  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    get capeSegments() {
      return capeSegments;
    },
    get scarfTails() {
      return scarfTails;
    },
    get orbitRing() {
      return orbitRing;
    },
    lightsaberGroup,
    eyeLaserGroup,
    eyeLaserLeft,
    eyeLaserRight,
    flightAuraGroup,
    exoGroup,
    exoLeftArm,
    exoRightArm,
    exoLeftLeg,
    exoRightLeg,
    applyCustomization,
    setHitFlash,
    setActivePowerupVisual,
    setEyeLaserBeam,
    dispose: () => {
      dynamicGeos.forEach((g) => g.dispose());
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
