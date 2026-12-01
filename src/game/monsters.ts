import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export type EnemyKind =
  | 'zombie'
  | 'crawler'
  | 'wraith'
  | 'brute'
  | 'freddy'
  | 'chica'
  | 'foxy'
  | 'bonnie'
  | 'huggy'
  | 'kissy'
  | 'mommy'
  | 'catnap'
  | 'boxy'
  | 'yarnaby'
  | 'springtrap'
  | 'prototype';

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  jaw?: THREE.Group;
  primaryMat: THREE.MeshStandardMaterial;
  baseEmissive: THREE.Color;
  dispose: () => void;
}

/**
 * Helper: Builds an articulated Five Nights at Freddy's animatronic limb
 * with dark metallic joint hinges between clean stylized plush casings.
 */
function buildAnimatronicLimb(
  casingMat: THREE.Material,
  endoMat: THREE.Material,
  upperR: number,
  upperLen: number,
  lowerR: number,
  lowerLen: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const shoulderJoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(upperR * 0.65, 8, 8)), endoMat);
  g.add(shoulderJoint);

  const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(upperR, upperR * 0.92, upperLen, 10)), casingMat);
  upper.position.y = -upperLen * 0.55;
  upper.castShadow = true;
  g.add(upper);

  const hinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(upperR * 0.52, upperR * 0.52, upperR * 1.4, 8)), endoMat);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.y = -upperLen - 0.06;
  g.add(hinge);

  const lower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(lowerR, lowerR * 0.95, lowerLen, 10)), casingMat);
  lower.position.y = -upperLen - 0.12 - lowerLen * 0.5;
  lower.castShadow = true;
  g.add(lower);

  return g;
}

/**
 * Builds all 14 stylized low-poly 3D Monsters for Cityblox Battleground:
 * - Poppy Playtime Antagonists: Huggy Wuggy, Kissy Missy, Mommy Long Legs, CatNap, Boxy Boo, Yarnaby!
 * - Five Nights at Freddy's Animatronics: Freddy Fazbear, Chica (+ Mr. Cupcake), Foxy, Bonnie (+ Guitar)
 * - Stylized Urban Monsters: Street Zombie, Shadow Stalker, Phantom Wraith, Toy-Slime Brute
 */
export function createEnemyRig(kind: EnemyKind, textures: ProceduralTextureSet): EnemyRig {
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

  const isTallBoss =
    kind === 'huggy' ||
    kind === 'kissy' ||
    kind === 'mommy' ||
    kind === 'catnap' ||
    kind === 'springtrap' ||
    kind === 'prototype';
  const isAnimatronic =
    kind === 'freddy' ||
    kind === 'chica' ||
    kind === 'foxy' ||
    kind === 'bonnie' ||
    kind === 'springtrap';
  const shadowSize =
    kind === 'prototype' || kind === 'springtrap'
      ? 3.7
      : isTallBoss
        ? 3.1
        : kind === 'freddy' || kind === 'boxy' || kind === 'yarnaby'
          ? 2.4
          : isAnimatronic || kind === 'brute'
            ? 2.0
            : 1.5;

  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(shadowSize, shadowSize)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  let jaw: THREE.Group | undefined;

  let primaryMat!: THREE.MeshStandardMaterial;
  const baseEmissive = new THREE.Color(0x000000);

  const darkEndoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.38, metalness: 0.82 }),
  );
  const brightSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 }),
  );
  const blackSocketMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x090810 }));
  const toothWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 }));

  // =========================================================================
  // 0A. FIVE NIGHTS AT FREDDY'S FINAL BOSS: SPRINGTRAP (DECAYED SPRINGLOCK RABBIT)
  // =========================================================================
  if (kind === 'springtrap') {
    const scale = 1.46;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.springtrapFurAlbedo,
        bumpMap: textures.furBump,
        bumpScale: 0.042,
        color: 0x9aa35c,
        roughness: 0.82,
        metalness: 0.14,
      }),
    );
    const wornBellyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8a9154,
        bumpMap: textures.furBump,
        bumpScale: 0.03,
        roughness: 0.86,
      }),
    );
    const rustedEndoMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x383230,
        roughness: 0.45,
        metalness: 0.86,
      }),
    );
    const phantomEyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xecfccb,
        emissive: new THREE.Color(0xa3e635),
        emissiveIntensity: 3.1,
      }),
    );
    const cableMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1e26,
        roughness: 0.55,
        metalness: 0.4,
      }),
    );

    // Armored tattered rabbit torso with exposed metallic endoskeleton chest ribs!
    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.46, 0.94, 12)), primaryMat);
    torso.position.y = 1.34;
    torso.scale.set(1.12, 1, 0.86);
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), wornBellyMat);
    belly.position.set(0, 1.24, 0.25);
    belly.scale.set(0.95, 1.1, 0.48);
    body.add(belly);

    // Torn torso cutaway cavity exposing springlock steel ribs & dark wiring
    const chestHole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.4, 0.14)), blackSocketMat);
    chestHole.position.set(0.06, 1.34, 0.37);
    body.add(chestHole);
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6)), rustedEndoMat);
      rib.rotation.z = Math.PI / 2;
      rib.position.set(0.06, 1.22 + i * 0.11, 0.42);
      body.add(rib);
    }

    // Exposed shoulder cable coils & single weathered black button
    const button = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10)), blackSocketMat);
    button.rotation.x = Math.PI / 2;
    button.position.set(-0.08, 1.56, 0.41);
    const wireL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.024, 6, 12, Math.PI)), cableMat);
    wireL.position.set(-0.44, 1.66, 0.14);
    wireL.rotation.y = 0.5;
    body.add(button, wireL);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.26, 0.5)), primaryMat);
    pelvis.position.y = 0.82;
    body.add(pelvis);

    // Iconic Springtrap Head: Asymmetric Torn Right Ear, Deep Sockets, Haunting Silver-Lime Eyes, Hinged Jaw!
    const head = new THREE.Group();
    head.position.set(0, 2.08, 0.05);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.58, 0.6)), primaryMat);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.28)), wornBellyMat);
    snout.position.set(0, -0.09, 0.35);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), blackSocketMat);
    nose.scale.set(1.25, 0.85, 0.9);
    nose.position.set(0, -0.01, 0.49);
    head.add(snout, nose);

    // Left Rabbit Ear (Tall & Hinged)
    const earL = new THREE.Group();
    earL.position.set(-0.19, 0.29, 0);
    earL.rotation.z = 0.14;
    const earLLow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.38, 0.11)), primaryMat);
    earLLow.position.y = 0.19;
    const earLHinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 6)), rustedEndoMat);
    earLHinge.rotation.z = Math.PI / 2;
    earLHinge.position.y = 0.4;
    const earLTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.36, 0.1)), primaryMat);
    earLTop.position.set(0, 0.56, 0.08);
    earLTop.rotation.x = 0.34;
    earL.add(earLLow, earLHinge, earLTop);
    head.add(earL);

    // Right Rabbit Ear (Iconic Broken/Torn Half-Ear with Exposed Steel Endoskeleton Rods!)
    const earR = new THREE.Group();
    earR.position.set(0.19, 0.29, 0);
    earR.rotation.z = -0.18;
    const earRLow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.11)), primaryMat);
    earRLow.position.y = 0.17;
    const brokenRod1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6)), brightSteelMat);
    brokenRod1.position.set(-0.03, 0.44, 0);
    brokenRod1.rotation.z = 0.22;
    const brokenRod2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6)), rustedEndoMat);
    brokenRod2.position.set(0.04, 0.41, 0.02);
    brokenRod2.rotation.z = -0.35;
    earR.add(earRLow, brokenRod1, brokenRod2);
    head.add(earR);

    // Menacing Heavy Eyelids & Haunting Phantom Eyes
    for (const sx of [-0.15, 0.15]) {
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 10, 10)), blackSocketMat);
      sock.position.set(sx, 0.09, 0.28);
      const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.08)), primaryMat);
      lid.position.set(sx, 0.17, 0.32);
      lid.rotation.z = sx < 0 ? -0.22 : 0.22;
      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 8, 8)), phantomEyeMat);
      iris.position.set(sx, 0.09, 0.375);
      head.add(sock, lid, iris);
    }

    // Wide Hinged Springlock Jaw with Aged Teeth
    jaw = new THREE.Group();
    jaw.position.set(0, -0.22, 0.15);
    const jawBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.36)), primaryMat);
    jawBox.position.set(0, -0.05, 0.13);
    const jawInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.09, 0.3)), blackSocketMat);
    jawInner.position.set(0, 0.01, 0.13);
    jaw.add(jawBox, jawInner);
    const agedToothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7e5c5, roughness: 0.45 }));
    for (let i = -2; i <= 2; i++) {
      const t = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.08, 0.04)), agedToothMat);
      t.position.set(i * 0.08, 0.05, 0.3);
      jaw.add(t);
    }
    head.add(jaw);

    // Articulated Heavy Springlock Limbs + Exposed Steel Endoskeleton Feet
    leftArm.position.set(-0.56, 1.68, 0);
    leftArm.add(buildAnimatronicLimb(primaryMat, rustedEndoMat, 0.14, 0.42, 0.125, 0.4, trackGeo));
    const clawL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.2, 0.22)), rustedEndoMat);
    clawL.position.y = -0.96;
    leftArm.add(clawL);

    rightArm.position.set(0.56, 1.68, 0);
    rightArm.add(buildAnimatronicLimb(primaryMat, rustedEndoMat, 0.14, 0.42, 0.125, 0.4, trackGeo));
    rightArm.add(clawL.clone());

    leftLeg.position.set(-0.24, 0.78, 0);
    leftLeg.add(buildAnimatronicLimb(primaryMat, rustedEndoMat, 0.15, 0.34, 0.11, 0.34, trackGeo));
    const endoFootL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.44)), rustedEndoMat);
    endoFootL.position.set(0, -0.76, 0.1);
    leftLeg.add(endoFootL);

    rightLeg.position.set(0.24, 0.78, 0);
    rightLeg.add(buildAnimatronicLimb(primaryMat, rustedEndoMat, 0.15, 0.34, 0.11, 0.34, trackGeo));
    rightLeg.add(endoFootL.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 0B. POPPY PLAYTIME FINAL BOSS: THE PROTOTYPE (EXPERIMENT 1006)
  // =========================================================================
  } else if (kind === 'prototype') {
    const scale = 1.18;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a313e,
        roughness: 0.32,
        metalness: 0.88,
      }),
    );
    const chromeSteelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4dde8,
        roughness: 0.2,
        metalness: 0.94,
      }),
    );
    const crimsonCoreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff2a4b,
        emissive: new THREE.Color(0xef4444),
        emissiveIntensity: 3.0,
        roughness: 0.15,
      }),
    );
    const salvagedPinkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.52, metalness: 0.12 }),
    );
    const salvagedBlueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.58, metalness: 0.1 }),
    );
    const wireMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.5 }),
    );

    // Towering Articulated Cybernetic Spine & Hydraulic Ribcage Core
    const spine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 1.7, 10)), primaryMat);
    spine.position.y = 2.25;
    spine.castShadow = true;
    body.add(spine);

    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46 - i * 0.04, 0.055, 8, 14, Math.PI * 1.4)), chromeSteelMat);
      rib.position.set(0, 1.85 + i * 0.3, 0.06);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -Math.PI * 0.2;
      rib.castShadow = true;
      body.add(rib);
    }

    // Glowing Crimson Reactor Core inside Ribcage
    const reactor = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 1)), crimsonCoreMat);
    reactor.position.set(0, 2.38, 0.12);
    body.add(reactor);

    // Salvaged Factory Toy Armor Shards mounted asymmetrically across back shoulders (Experiment 1006 lore!)
    const shoulderPlateL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.32, 0.42)), salvagedBlueMat);
    shoulderPlateL.position.set(-0.62, 2.95, -0.05);
    shoulderPlateL.rotation.z = 0.24;
    const shoulderPlateR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 10, 10)), salvagedPinkMat);
    shoulderPlateR.position.set(0.64, 2.92, -0.08);
    body.add(shoulderPlateL, shoulderPlateR);

    // Menacing Angular Mechanical Skull Frame + Single Piercing Crimson Optic Eye + Hinged Jaw Clamps
    const head = new THREE.Group();
    head.position.set(0, 3.42, 0.18);
    body.add(head);

    const skullFrame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.46, 0)), primaryMat);
    skullFrame.scale.set(1.05, 1.15, 0.95);
    skullFrame.castShadow = true;
    head.add(skullFrame);

    const opticRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.055, 8, 16)), chromeSteelMat);
    opticRim.position.set(0, 0.06, 0.38);
    const opticLens = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 12)), crimsonCoreMat);
    opticLens.position.set(0, 0.06, 0.36);
    head.add(opticRim, opticLens);

    // Articulated Mechanical Mandible Jaw
    jaw = new THREE.Group();
    jaw.position.set(0, -0.26, 0.18);
    const mandible = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.36)), chromeSteelMat);
    mandible.position.set(0, -0.04, 0.12);
    jaw.add(mandible);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.14, 5)), chromeSteelMat);
      spike.position.set(i * 0.085, 0.08, 0.26);
      jaw.add(spike);
    }
    head.add(jaw);

    // Iconic Giant Elongated Multi-Jointed Needle-Fingered Steel Claw Arms!
    const buildPrototypeClawArm = (side: number): THREE.Group => {
      const g = new THREE.Group();
      const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), primaryMat);
      const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.075, 1.05, 8)), primaryMat);
      upper.position.set(side * 0.18, -0.52, 0.12);
      upper.rotation.z = side * 0.28;
      upper.castShadow = true;
      const piston = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6)), wireMat);
      piston.position.set(side * 0.28, -0.5, 0.18);
      piston.rotation.z = side * 0.28;

      const elbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), chromeSteelMat);
      elbow.position.set(side * 0.34, -1.04, 0.22);

      const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 1.1, 8)), chromeSteelMat);
      forearm.position.set(side * 0.22, -1.56, 0.38);
      forearm.rotation.x = -0.25;
      forearm.castShadow = true;

      const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.18)), primaryMat);
      palm.position.set(side * 0.16, -2.1, 0.5);
      g.add(shoulder, upper, piston, elbow, forearm, palm);

      // 4 Long Articulated Needle-Claw Steel Fingers with Crimson Laser Tips!
      const fingerGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.68, 6));
      for (let f = 0; f < 4; f++) {
        const fx = (f - 1.5) * 0.11;
        const finger = new THREE.Mesh(fingerGeo, chromeSteelMat);
        finger.rotation.x = Math.PI - 0.24;
        finger.position.set(side * 0.16 + fx, -2.52, 0.58 + Math.abs(fx) * 0.15);
        finger.castShadow = true;
        const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 6, 6)), crimsonCoreMat);
        tip.position.set(side * 0.16 + fx, -2.84, 0.65);
        g.add(finger, tip);
      }
      return g;
    };

    leftArm.position.set(-0.68, 2.86, 0);
    leftArm.add(buildPrototypeClawArm(-1));
    rightArm.position.set(0.68, 2.86, 0);
    rightArm.add(buildPrototypeClawArm(1));

    // Four Articulated Spider-Piston Mechanical Legs (two per leg group for dramatic stalking walk!)
    const buildSpiderLegPair = (side: number): THREE.Group => {
      const lg = new THREE.Group();
      for (const zOff of [-0.32, 0.32]) {
        const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.05, 1.62, 8)), primaryMat);
        strut.position.set(side * 0.34, -0.78, zOff);
        strut.rotation.z = side * 0.34;
        strut.rotation.x = zOff * 0.4;
        strut.castShadow = true;
        const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), chromeSteelMat);
        knee.position.set(side * 0.58, -0.62, zOff * 1.15);
        const footSpike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.38, 6)), chromeSteelMat);
        footSpike.rotation.x = Math.PI;
        footSpike.position.set(side * 0.62, -1.5, zOff * 1.45);
        lg.add(strut, knee, footSpike);
      }
      return lg;
    };

    leftLeg.position.set(-0.32, 1.66, 0);
    leftLeg.add(buildSpiderLegPair(-1));
    rightLeg.position.set(0.32, 1.66, 0);
    rightLeg.add(buildSpiderLegPair(1));

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 1. POPPY PLAYTIME ANTAGONIST: MOMMY LONG LEGS (ELASTIC SPIDER-TOY BOSS!)
  // =========================================================================
  } else if (kind === 'mommy') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.42,
        metalness: 0.08,
      }),
    );
    const darkPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.46 }));
    const hairTieMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
    const emeraldEyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: new THREE.Color(0x16a34a),
        emissiveIntensity: 1.5,
      }),
    );
    const lipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.25 }));

    // Slender Stretchy Pink Torso + Cute Ruffled Collar Skirt
    const chest = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.72, 8, 12)), darkPinkMat);
    chest.position.y = 2.45;
    chest.castShadow = true;
    body.add(chest);

    const skirt = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.58, 0.45, 10)), primaryMat);
    skirt.position.y = 2.02;
    skirt.castShadow = true;
    body.add(skirt);

    // Expressive Pink Head + Giant Curly Spiral Pigtails + Cyan Hair Ties!
    const head = new THREE.Group();
    head.position.set(0, 3.22, 0.05);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 14, 12)), primaryMat);
    skull.scale.set(1.02, 1.12, 0.94);
    skull.castShadow = true;
    head.add(skull);

    // Curly Pigtail Buns + Spiral Noodle Hair Strands
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 10));
    const tieGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.05, 8, 12));
    const curlGeo = trackGeo(new THREE.TorusGeometry(0.18, 0.065, 8, 14));
    for (const sx of [-1, 1]) {
      const tie = new THREE.Mesh(tieGeo, hairTieMat);
      tie.position.set(sx * 0.44, 0.26, -0.02);
      tie.rotation.y = Math.PI / 2;
      const bun = new THREE.Mesh(bunGeo, darkPinkMat);
      bun.position.set(sx * 0.62, 0.34, -0.04);
      bun.castShadow = true;
      const curl1 = new THREE.Mesh(curlGeo, darkPinkMat);
      curl1.position.set(sx * 0.74, 0.08, -0.06);
      const curl2 = new THREE.Mesh(curlGeo, darkPinkMat);
      curl2.position.set(sx * 0.78, -0.18, -0.06);
      head.add(tie, bun, curl1, curl2);
    }

    // Wide Glossy Green Eyes + Playful Lashes
    for (const sx of [-0.18, 0.18]) {
      const white = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.135, 10, 10)), toothWhiteMat);
      white.position.set(sx, 0.08, 0.36);
      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 10, 10)), emeraldEyeMat);
      iris.position.set(sx, 0.08, 0.43);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 8, 8)), blackSocketMat);
      pupil.position.set(sx, 0.08, 0.49);
      head.add(white, iris, pupil);
    }

    // Wide Crimson Grin
    const smile = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.26, 0.045, 8, 16, Math.PI)),
      lipMat,
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.1, 0.42);
    head.add(smile);

    // Extra-Long Stretchy Elastic Noodle Arms & Wide Hands
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 1.95, 8, 10));
    const handGeo = trackGeo(new THREE.SphereGeometry(0.2, 10, 10));
    leftArm.position.set(-0.42, 2.75, 0);
    const armL = new THREE.Mesh(armGeo, primaryMat);
    armL.position.y = -1.0;
    armL.castShadow = true;
    const handL = new THREE.Mesh(handGeo, darkPinkMat);
    handL.scale.set(1.1, 1.35, 0.55);
    handL.position.y = -2.08;
    leftArm.add(armL, handL);

    rightArm.position.set(0.42, 2.75, 0);
    const armR = armL.clone();
    const handR = handL.clone();
    rightArm.add(armR, handR);

    // Extra-Long Stretchy Spider Legs
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.1, 1.72, 8, 10));
    const footGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.46));
    leftLeg.position.set(-0.22, 1.88, 0);
    const lLegM = new THREE.Mesh(legGeo, primaryMat);
    lLegM.position.y = -0.9;
    lLegM.castShadow = true;
    const lFoot = new THREE.Mesh(footGeo, darkPinkMat);
    lFoot.position.set(0, -1.82, 0.1);
    leftLeg.add(lLegM, lFoot);

    rightLeg.position.set(0.22, 1.88, 0);
    rightLeg.add(lLegM.clone(), lFoot.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 2. POPPY PLAYTIME ANTAGONIST: CATNAP (PURPLE CRESCENT-MOON CAT BOSS!)
  // =========================================================================
  } else if (kind === 'catnap') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        bumpMap: textures.furBump,
        bumpScale: 0.032,
        roughness: 0.76,
        metalness: 0.05,
      }),
    );
    const darkPurpleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.72 }));
    const goldMoonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 1.4,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
    const pinprickMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 2.2,
      }),
    );

    // Tall Lanky Cat Torso + Zipper + Iconic Golden Crescent Moon Pendant!
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.38, 0.92, 10, 14)), primaryMat);
    torso.position.y = 2.15;
    torso.castShadow = true;
    body.add(torso);

    const zipper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.85, 0.06)), darkPurpleMat);
    zipper.position.set(0, 2.05, 0.37);
    body.add(zipper);

    const moonPendant = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.055, 8, 16, Math.PI * 1.35)),
      goldMoonMat,
    );
    moonPendant.position.set(0, 2.5, 0.42);
    moonPendant.rotation.z = 0.65;
    body.add(moonPendant);

    // Long Curving Purple Cat Tail
    const tail = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 1.35, 6, 8)), primaryMat);
    tail.position.set(0, 1.68, -0.78);
    tail.rotation.x = -0.95;
    body.add(tail);

    // Large Cat Head + Big Triangular Cat Ears + Wide Black Eyes with White Pinpricks + Broad Grin
    const head = new THREE.Group();
    head.position.set(0, 3.16, 0.08);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 14, 12)), primaryMat);
    skull.scale.set(1.22, 1.0, 0.92);
    skull.castShadow = true;
    head.add(skull);

    const earGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.6, 5));
    const innerEarGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.36, 5));
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, primaryMat);
      ear.position.set(sx * 0.42, 0.56, 0);
      ear.rotation.z = -sx * 0.32;
      const inner = new THREE.Mesh(innerEarGeo, darkPurpleMat);
      inner.position.set(sx * 0.42, 0.54, 0.08);
      inner.rotation.z = -sx * 0.32;
      head.add(ear, inner);
    }

    // Wide Hollow Black Eyes + Crisp White Pinpricks
    for (const sx of [-0.22, 0.22]) {
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 12)), blackSocketMat);
      sock.position.set(sx, 0.12, 0.41);
      const pin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 8, 8)), pinprickMat);
      pin.position.set(sx, 0.12, 0.54);
      head.add(sock, pin);
    }

    // Dark Purple Triangle Cat Nose + Wide Smile Cavity
    const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.14, 4)), darkPurpleMat);
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.02, 0.5);
    const mouth = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 16)), blackSocketMat);
    mouth.scale.set(1.38, 0.72, 1);
    mouth.position.set(0, -0.18, 0.46);
    head.add(nose, mouth);

    // Long Lanky Cat Limbs with Dark Purple Paws
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.12, 1.65, 8, 10));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.2, 10, 10));
    leftArm.position.set(-0.52, 2.52, 0);
    const armL = new THREE.Mesh(armGeo, primaryMat);
    armL.position.y = -0.88;
    armL.castShadow = true;
    const pawL = new THREE.Mesh(pawGeo, darkPurpleMat);
    pawL.position.y = -1.82;
    leftArm.add(armL, pawL);

    rightArm.position.set(0.52, 2.52, 0);
    rightArm.add(armL.clone(), pawL.clone());

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.13, 1.48, 8, 10));
    leftLeg.position.set(-0.24, 1.64, 0);
    const legL = new THREE.Mesh(legGeo, primaryMat);
    legL.position.y = -0.78;
    legL.castShadow = true;
    const footL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.15, 0.46)), darkPurpleMat);
    footL.position.set(0, -1.58, 0.1);
    leftLeg.add(legL, footL);

    rightLeg.position.set(0.24, 1.64, 0);
    rightLeg.add(legL.clone(), footL.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 3. POPPY PLAYTIME ANTAGONIST: BOXY BOO (SPRING-LOADED JACK-IN-THE-BOX!)
  // =========================================================================
  } else if (kind === 'boxy') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.45,
        metalness: 0.08,
      }),
    );
    const boxCubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.boxyPanelTexture,
        roughness: 0.42,
        metalness: 0.1,
      }),
    );
    const goldCrankMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 }),
    );
    const springMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.38, metalness: 0.45 }),
    );

    // Bright Blue & Yellow Star Jack-In-The-Box Cube Body + Side Crank!
    const boxCube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.15, 1.15)), boxCubeMat);
    boxCube.position.y = 1.38;
    boxCube.castShadow = true;
    body.add(boxCube);

    // Side Wind-Up Music Crank
    const crankAxle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8)), goldCrankMat);
    crankAxle.rotation.z = Math.PI / 2;
    crankAxle.position.set(0.7, 1.38, 0);
    const crankArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.36, 0.08)), goldCrankMat);
    crankArm.position.set(0.84, 1.54, 0);
    const crankKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), goldCrankMat);
    crankKnob.position.set(0.92, 1.7, 0);
    body.add(crankAxle, crankArm, crankKnob);

    // Spring-Coiled Neck + Big Crimson Boxy Head + Snapping Jaw!
    const neckSpring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 8)), springMat);
    neckSpring.position.y = 2.15;
    body.add(neckSpring);

    const head = new THREE.Group();
    head.position.set(0, 2.62, 0.08);
    body.add(head);

    const upperHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.46, 0.72)), primaryMat);
    upperHead.position.y = 0.08;
    upperHead.castShadow = true;
    head.add(upperHead);

    // Big Googly White Eyes
    for (const sx of [-0.2, 0.2]) {
      const eyeW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 10, 10)), toothWhiteMat);
      eyeW.position.set(sx, 0.16, 0.34);
      const pup = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), blackSocketMat);
      pup.position.set(sx, 0.16, 0.46);
      head.add(eyeW, pup);
    }

    // Hinged Snapping Lower Boxy Jaw
    jaw = new THREE.Group();
    jaw.position.set(0, -0.14, -0.1);
    const jawBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.2, 0.68)), primaryMat);
    jawBox.position.set(0, -0.06, 0.22);
    jaw.add(jawBox);
    const tGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.12, 4));
    for (let i = -2; i <= 2; i++) {
      const tooth = new THREE.Mesh(tGeo, toothWhiteMat);
      tooth.position.set(i * 0.13, 0.08, 0.5);
      jaw.add(tooth);
    }
    head.add(jaw);

    // Spring-Coiled Accordion Arms & Legs with Crimson Claws
    const buildSpringLimb = (len: number, isArm: boolean): THREE.Group => {
      const limb = new THREE.Group();
      const rings = 5;
      const ringGeo = trackGeo(new THREE.TorusGeometry(0.12, 0.036, 6, 10));
      ringGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < rings; i++) {
        const r = new THREE.Mesh(ringGeo, i % 2 === 0 ? springMat : brightSteelMat);
        r.position.y = -0.14 - i * (len / rings);
        limb.add(r);
      }
      const end = new THREE.Mesh(
        trackGeo(isArm ? new THREE.BoxGeometry(0.28, 0.28, 0.28) : new THREE.BoxGeometry(0.32, 0.2, 0.48)),
        primaryMat,
      );
      end.position.set(0, -len - 0.12, isArm ? 0 : 0.1);
      end.castShadow = true;
      limb.add(end);
      return limb;
    };

    leftArm.position.set(-0.68, 1.62, 0);
    leftArm.add(buildSpringLimb(0.95, true));
    rightArm.position.set(0.68, 1.62, 0);
    rightArm.add(buildSpringLimb(0.95, true));

    leftLeg.position.set(-0.34, 0.82, 0);
    leftLeg.add(buildSpringLimb(0.72, false));
    rightLeg.position.set(0.34, 0.82, 0);
    rightLeg.add(buildSpringLimb(0.72, false));

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 4. POPPY PLAYTIME ANTAGONIST: YARNABY (RAINBOW YARN-MANE LION!)
  // =========================================================================
  } else if (kind === 'yarnaby') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        bumpMap: textures.furBump,
        bumpScale: 0.03,
        roughness: 0.78,
      }),
    );
    const orangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.76 }));
    const bluePatchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.76 }));
    const goldBtnMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 1.4,
      }),
    );

    // Chunky Stitched Plush Lion Body
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.42, 0.76, 8, 12)), primaryMat);
    torso.position.y = 1.32;
    torso.scale.set(1.12, 1.0, 1.08);
    torso.castShadow = true;
    body.add(torso);

    const bellyPatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 10, 10)), orangeMat);
    bellyPatch.position.set(0, 1.28, 0.22);
    bellyPatch.scale.set(0.95, 1.05, 0.6);
    body.add(bellyPatch);

    // Fluffy Lion Head + Vibrant Radial RAINBOW YARN MANE!
    const head = new THREE.Group();
    head.position.set(0, 2.08, 0.14);
    body.add(head);

    const face = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.4, 12, 12)), primaryMat);
    face.castShadow = true;
    head.add(face);

    const yarnColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x8b5cf6, 0xec4899];
    const yarnGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.56, 6));
    const maneCount = 14;
    for (let i = 0; i < maneCount; i++) {
      const a = (i / maneCount) * Math.PI * 2;
      const yMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: yarnColors[i % yarnColors.length],
          roughness: 0.82,
        }),
      );
      const spike = new THREE.Mesh(yarnGeo, yMat);
      spike.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, -0.05);
      spike.rotation.z = a - Math.PI / 2;
      spike.castShadow = true;
      head.add(spike);
    }

    // Glowing Golden Button Eyes + Cute Playful Snout
    for (const sx of [-0.15, 0.15]) {
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), blackSocketMat);
      sock.position.set(sx, 0.1, 0.34);
      const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), goldBtnMat);
      btn.position.set(sx, 0.1, 0.41);
      head.add(sock, btn);
    }

    const mouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.18)), blackSocketMat);
    mouth.position.set(0, -0.14, 0.34);
    head.add(mouth);

    // Colorful Patchwork Plush Limbs
    const limbGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 0.58, 6, 10));
    leftArm.position.set(-0.56, 1.56, 0.05);
    const al = new THREE.Mesh(limbGeo, orangeMat);
    al.position.y = -0.36;
    al.castShadow = true;
    leftArm.add(al);

    rightArm.position.set(0.56, 1.56, 0.05);
    const ar = new THREE.Mesh(limbGeo, bluePatchMat);
    ar.position.y = -0.36;
    ar.castShadow = true;
    rightArm.add(ar);

    leftLeg.position.set(-0.24, 0.8, 0);
    const ll = new THREE.Mesh(limbGeo, bluePatchMat);
    ll.position.y = -0.36;
    leftLeg.add(ll);

    rightLeg.position.set(0.24, 0.8, 0);
    const rl = new THREE.Mesh(limbGeo, orangeMat);
    rl.position.y = -0.36;
    rightLeg.add(rl);

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 5. FIVE NIGHTS AT FREDDY'S: FREDDY FAZBEAR (BOSS ANIMATRONIC!)
  // =========================================================================
  } else if (kind === 'freddy') {
    const scale = 1.28;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c4a24,
        bumpMap: textures.furBump,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.12,
      }),
    );
    const tanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc28a57, roughness: 0.68 }));
    const blackGlossMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161822, roughness: 0.24, metalness: 0.35 }));
    const eyeGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 2.6,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.92, 12)), primaryMat);
    torso.position.y = 1.32;
    torso.scale.set(1.12, 1, 0.88);
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 12, 10)), tanMat);
    belly.position.set(0, 1.24, 0.24);
    belly.scale.set(1.0, 1.12, 0.55);
    body.add(belly);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.26, 0.52)), primaryMat);
    pelvis.position.y = 0.82;
    body.add(pelvis);

    const bowGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.24, 6));
    const bowL = new THREE.Mesh(bowGeo, blackGlossMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.12, 1.66, 0.42);
    const bowR = new THREE.Mesh(bowGeo, blackGlossMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.12, 1.66, 0.42);
    const bowKnot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), blackGlossMat);
    bowKnot.position.set(0, 1.66, 0.43);
    body.add(bowL, bowR, bowKnot);

    const head = new THREE.Group();
    head.position.set(0, 2.08, 0.04);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.58, 0.62)), primaryMat);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.22, 0.28)), tanMat);
    snout.position.set(0, -0.08, 0.36);
    head.add(snout);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 10)), blackGlossMat);
    nose.scale.set(1.3, 0.85, 0.9);
    nose.position.set(0, 0.01, 0.5);
    head.add(nose);

    const earGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 10));
    earGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.34, 0.34]) {
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6)), darkEndoMat);
      stem.position.set(sx * 0.88, 0.3, 0);
      stem.rotation.z = -sx * 1.1;
      const ear = new THREE.Mesh(earGeo, primaryMat);
      ear.position.set(sx, 0.38, 0);
      const inner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 8)), tanMat);
      inner.rotation.x = Math.PI / 2;
      inner.position.set(sx, 0.38, 0.01);
      head.add(stem, ear, inner);
    }

    const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 12)), blackGlossMat);
    hatBrim.position.set(0, 0.32, 0.02);
    const hatCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.15, 0.28, 12)), blackGlossMat);
    hatCrown.position.set(0, 0.47, 0.02);
    head.add(hatBrim, hatCrown);

    const browGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.06));
    for (const sx of [-0.15, 0.15]) {
      const brow = new THREE.Mesh(browGeo, blackGlossMat);
      brow.position.set(sx, 0.19, 0.32);
      brow.rotation.z = sx < 0 ? -0.18 : 0.18;
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 10, 10)), blackSocketMat);
      sock.position.set(sx, 0.09, 0.28);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), eyeGlowMat);
      pupil.position.set(sx, 0.09, 0.355);
      head.add(brow, sock, pupil);
    }

    jaw = new THREE.Group();
    jaw.position.set(0, -0.22, 0.14);
    const jawBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.38)), primaryMat);
    jawBox.position.set(0, -0.06, 0.14);
    const jawMouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.08, 0.32)), blackSocketMat);
    jawMouth.position.set(0, 0.01, 0.14);
    jaw.add(jawBox, jawMouth);
    const sqToothGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.04));
    for (let i = -2; i <= 2; i++) {
      const t = new THREE.Mesh(sqToothGeo, toothWhiteMat);
      t.position.set(i * 0.075, 0.045, 0.31);
      jaw.add(t);
    }
    head.add(jaw);

    leftArm.position.set(-0.56, 1.68, 0);
    leftArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.14, 0.42, 0.125, 0.38, trackGeo));
    const pawL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 10)), primaryMat);
    pawL.position.y = -0.94;
    leftArm.add(pawL);

    rightArm.position.set(0.56, 1.68, 0);
    rightArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.14, 0.42, 0.125, 0.38, trackGeo));
    const pawR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 10)), primaryMat);
    pawR.position.y = -0.94;
    const micHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.024, 0.34, 8)), blackGlossMat);
    micHandle.rotation.x = Math.PI / 2;
    micHandle.position.set(0, -0.95, 0.2);
    const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 10)), brightSteelMat);
    micHead.position.set(0, -0.95, 0.38);
    rightArm.add(pawR, micHandle, micHead);

    leftLeg.position.set(-0.24, 0.78, 0);
    leftLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.15, 0.34, 0.14, 0.32, trackGeo));
    const footL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.42)), primaryMat);
    footL.position.set(0, -0.74, 0.08);
    leftLeg.add(footL);

    rightLeg.position.set(0.24, 0.78, 0);
    rightLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.15, 0.34, 0.14, 0.32, trackGeo));
    rightLeg.add(footL.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 6. FIVE NIGHTS AT FREDDY'S: CHICA THE CHICKEN (+ MR. CUPCAKE!)
  // =========================================================================
  } else if (kind === 'chica') {
    const scale = 1.08;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        bumpMap: textures.furBump,
        bumpScale: 0.02,
        roughness: 0.65,
        metalness: 0.1,
      }),
    );
    const orangeBeakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }));
    const bibMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.chicaBibTexture,
        roughness: 0.72,
      }),
    );
    const pinkFrostMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.38 }));
    const eyeGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: new THREE.Color(0xc026d3),
        emissiveIntensity: 2.2,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 12, 10)), primaryMat);
    torso.position.y = 1.28;
    torso.scale.set(1.06, 1.18, 0.92);
    torso.castShadow = true;
    body.add(torso);

    const bib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.52, 0.06)), bibMat);
    bib.position.set(0, 1.44, 0.41);
    bib.rotation.x = -0.12;
    body.add(bib);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.24, 0.48)), primaryMat);
    pelvis.position.y = 0.78;
    body.add(pelvis);

    const head = new THREE.Group();
    head.position.set(0, 2.02, 0.03);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.35, 12, 10)), primaryMat);
    skull.scale.set(1.04, 1.0, 0.96);
    skull.castShadow = true;
    head.add(skull);

    const featherGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.24, 6));
    for (const [fx, fz, rotZ] of [
      [-0.08, 0, 0.28],
      [0, 0.03, 0],
      [0.08, 0, -0.28],
    ]) {
      const f = new THREE.Mesh(featherGeo, primaryMat);
      f.position.set(fx, 0.41, fz);
      f.rotation.z = rotZ;
      head.add(f);
    }

    for (const sx of [-0.14, 0.14]) {
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 10, 10)), blackSocketMat);
      sock.position.set(sx, 0.08, 0.29);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 8, 8)), eyeGlowMat);
      pupil.position.set(sx, 0.08, 0.37);
      head.add(sock, pupil);
    }

    const upperBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.17, 0.32, 6)), orangeBeakMat);
    upperBeak.rotation.x = Math.PI / 2;
    upperBeak.scale.set(1.15, 1, 0.55);
    upperBeak.position.set(0, -0.05, 0.42);
    head.add(upperBeak);

    jaw = new THREE.Group();
    jaw.position.set(0, -0.14, 0.22);
    const lowerBeak = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.1, 0.28)), orangeBeakMat);
    lowerBeak.position.set(0, -0.04, 0.12);
    const innerMouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.22)), blackSocketMat);
    innerMouth.position.set(0, 0.01, 0.1);
    jaw.add(lowerBeak, innerMouth);
    for (let i = -1; i <= 1; i++) {
      const t = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.04)), toothWhiteMat);
      t.position.set(i * 0.07, 0.04, 0.22);
      jaw.add(t);
    }
    head.add(jaw);

    leftArm.position.set(-0.5, 1.62, 0);
    leftArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.125, 0.38, 0.115, 0.35, trackGeo));
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.04, 12)), brightSteelMat);
    plate.position.set(0, -0.86, 0.22);
    const cupWrapper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.09, 0.14, 10)), tanMatHelper(trackMat));
    cupWrapper.position.set(0, -0.77, 0.22);
    const cupFrost = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 10)), pinkFrostMat);
    cupFrost.position.set(0, -0.68, 0.22);
    const cupCandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6)), toothWhiteMat);
    cupCandle.position.set(0, -0.52, 0.22);
    const cupEyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 6, 6)), eyeGlowMat);
    cupEyeL.position.set(-0.045, -0.66, 0.34);
    const cupEyeR = cupEyeL.clone();
    cupEyeR.position.x = 0.045;
    leftArm.add(plate, cupWrapper, cupFrost, cupCandle, cupEyeL, cupEyeR);

    rightArm.position.set(0.5, 1.62, 0);
    rightArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.125, 0.38, 0.115, 0.35, trackGeo));
    const handR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), primaryMat);
    handR.position.y = -0.88;
    rightArm.add(handR);

    leftLeg.position.set(-0.22, 0.74, 0);
    leftLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.13, 0.32, 0.09, 0.32, trackGeo));
    const footL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.38)), orangeBeakMat);
    footL.position.set(0, -0.72, 0.08);
    leftLeg.add(footL);

    rightLeg.position.set(0.22, 0.74, 0);
    rightLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.13, 0.32, 0.09, 0.32, trackGeo));
    rightLeg.add(footL.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 7. FIVE NIGHTS AT FREDDY'S: FOXY THE PIRATE FOX
  // =========================================================================
  } else if (kind === 'foxy') {
    const scale = 1.12;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc22b2b,
        bumpMap: textures.furBump,
        bumpScale: 0.028,
        roughness: 0.68,
        metalness: 0.14,
      }),
    );
    const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe69f84, roughness: 0.74 }));
    const shortsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.85 }));
    const patchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.4 }));
    const goldEyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 2.6,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.88, 12)), primaryMat);
    torso.position.y = 1.32;
    torso.scale.set(1.05, 1, 0.8);
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.56, 0.12)), bellyMat);
    belly.position.set(0, 1.3, 0.26);
    body.add(belly);

    const shorts = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.32, 0.46)), shortsMat);
    shorts.position.y = 0.84;
    body.add(shorts);

    const head = new THREE.Group();
    head.position.set(0, 2.02, 0.06);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.48, 0.56)), primaryMat);
    skull.castShadow = true;
    head.add(skull);

    const tuftGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.22, 5));
    for (const sx of [-1, 1]) {
      const tuft = new THREE.Mesh(tuftGeo, primaryMat);
      tuft.rotation.z = -sx * 1.35;
      tuft.position.set(sx * 0.34, -0.04, 0.06);
      head.add(tuft);
    }

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.18, 0.44)), primaryMat);
    snout.position.set(0, -0.06, 0.42);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 8)), patchMat);
    nose.position.set(0, 0.01, 0.65);
    head.add(snout, nose);

    const foxEarGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.34, 6));
    const earL = new THREE.Mesh(foxEarGeo, primaryMat);
    earL.position.set(-0.22, 0.38, 0);
    earL.rotation.z = 0.25;
    const earR = new THREE.Mesh(foxEarGeo, primaryMat);
    earR.position.set(0.22, 0.38, 0);
    earR.rotation.z = -0.25;
    head.add(earL, earR);

    const sockL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 10)), blackSocketMat);
    sockL.position.set(-0.14, 0.08, 0.26);
    const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 8, 8)), goldEyeMat);
    eyeL.position.set(-0.14, 0.08, 0.34);

    const eyepatch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12)), patchMat);
    eyepatch.rotation.x = Math.PI / 2;
    eyepatch.position.set(0.14, 0.08, 0.31);
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.035, 0.58)), patchMat);
    strap.position.set(0, 0.12, 0.01);
    strap.rotation.z = -0.18;
    head.add(sockL, eyeL, eyepatch, strap);

    jaw = new THREE.Group();
    jaw.position.set(0, -0.18, 0.18);
    const jawBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.11, 0.42)), primaryMat);
    jawBox.position.set(0, -0.04, 0.2);
    jaw.add(jawBox);
    const fangGeo = trackGeo(new THREE.ConeGeometry(0.025, 0.1, 5));
    for (const fx of [-0.1, -0.04, 0.04, 0.1]) {
      const f = new THREE.Mesh(fangGeo, toothWhiteMat);
      f.position.set(fx, 0.05, 0.34);
      jaw.add(f);
    }
    head.add(jaw);

    leftArm.position.set(-0.46, 1.64, 0);
    leftArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.115, 0.4, 0.1, 0.36, trackGeo));
    const handL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), primaryMat);
    handL.position.y = -0.88;
    leftArm.add(handL);

    rightArm.position.set(0.46, 1.64, 0);
    rightArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.115, 0.4, 0.1, 0.34, trackGeo));
    const cuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.12, 10)), darkEndoMat);
    cuff.position.y = -0.86;
    const hookCurve = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.16, 0.032, 8, 16, Math.PI * 1.45)),
      brightSteelMat,
    );
    hookCurve.position.set(0, -1.04, 0.08);
    hookCurve.rotation.y = Math.PI / 2;
    hookCurve.rotation.z = -0.6;
    rightArm.add(cuff, hookCurve);

    const makeEndoLeg = (sx: number, target: THREE.Group) => {
      target.position.set(sx, 0.78, 0);
      const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.11, 0.26, 8)), shortsMat);
      thigh.position.y = -0.14;
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 8)), darkEndoMat);
      rod.position.y = -0.48;
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.1, 0.38)), brightSteelMat);
      foot.position.set(0, -0.76, 0.09);
      target.add(thigh, rod, foot);
    };
    makeEndoLeg(-0.2, leftLeg);
    makeEndoLeg(0.2, rightLeg);

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 8. FIVE NIGHTS AT FREDDY'S: BONNIE THE BUNNY (+ ELECTRIC GUITAR!)
  // =========================================================================
  } else if (kind === 'bonnie') {
    const scale = 1.12;
    body.scale.setScalar(scale);

    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c52b5,
        bumpMap: textures.furBump,
        bumpScale: 0.022,
        roughness: 0.68,
        metalness: 0.12,
      }),
    );
    const lavenderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa59ee8, roughness: 0.7 }));
    const crimsonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.28,
        metalness: 0.32,
      }),
    );
    const eyeGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4d6d,
        emissive: new THREE.Color(0xe11d48),
        emissiveIntensity: 2.5,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.9, 12)), primaryMat);
    torso.position.y = 1.32;
    torso.scale.set(1.08, 1, 0.85);
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), lavenderMat);
    belly.position.set(0, 1.24, 0.22);
    belly.scale.set(0.95, 1.12, 0.55);
    body.add(belly);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.24, 0.48)), primaryMat);
    pelvis.position.y = 0.82;
    body.add(pelvis);

    const bowGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.22, 6));
    const bowL = new THREE.Mesh(bowGeo, crimsonMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.11, 1.66, 0.38);
    const bowR = new THREE.Mesh(bowGeo, crimsonMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.11, 1.66, 0.38);
    body.add(bowL, bowR);

    const head = new THREE.Group();
    head.position.set(0, 2.04, 0.04);
    body.add(head);

    const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.56, 0.56)), primaryMat);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.2, 0.26)), lavenderMat);
    snout.position.set(0, -0.09, 0.33);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 8)), blackSocketMat);
    nose.position.set(0, -0.01, 0.46);
    head.add(snout, nose);

    for (const sx of [-0.18, 0.18]) {
      const earBase = new THREE.Group();
      earBase.position.set(sx, 0.28, 0);
      earBase.rotation.z = sx < 0 ? 0.12 : -0.12;
      const lowerEar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.36, 0.1)), primaryMat);
      lowerEar.position.y = 0.18;
      const earHinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6)), darkEndoMat);
      earHinge.rotation.z = Math.PI / 2;
      earHinge.position.y = 0.38;
      const upperEar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.09)), primaryMat);
      upperEar.position.set(0, 0.54, 0.08);
      upperEar.rotation.x = 0.38;
      earBase.add(lowerEar, earHinge, upperEar);
      head.add(earBase);
    }

    for (const sx of [-0.14, 0.14]) {
      const sock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 10, 10)), blackSocketMat);
      sock.position.set(sx, 0.09, 0.26);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 8, 8)), eyeGlowMat);
      pupil.position.set(sx, 0.09, 0.34);
      head.add(sock, pupil);
    }

    jaw = new THREE.Group();
    jaw.position.set(0, -0.22, 0.14);
    const jawBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.13, 0.34)), primaryMat);
    jawBox.position.set(0, -0.05, 0.12);
    jaw.add(jawBox);
    for (let i = -2; i <= 2; i++) {
      const t = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.07, 0.04)), toothWhiteMat);
      t.position.set(i * 0.07, 0.04, 0.28);
      jaw.add(t);
    }
    head.add(jaw);

    leftArm.position.set(-0.52, 1.64, 0);
    leftArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.13, 0.4, 0.115, 0.36, trackGeo));
    const handL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), primaryMat);
    handL.position.y = -0.9;
    leftArm.add(handL);

    rightArm.position.set(0.52, 1.64, 0);
    rightArm.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.13, 0.4, 0.115, 0.36, trackGeo));
    const guitar = new THREE.Group();
    guitar.position.set(-0.08, -0.84, 0.28);
    guitar.rotation.set(0.35, 0.15, -0.55);
    const gBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.48, 0.08)), crimsonMat);
    const gPick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.09)), toothWhiteMat);
    const gNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.72, 0.06)), darkEndoMat);
    gNeck.position.y = 0.56;
    const gHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.2, 0.07)), crimsonMat);
    gHead.position.y = 0.96;
    guitar.add(gBody, gPick, gNeck, gHead);
    rightArm.add(guitar);

    leftLeg.position.set(-0.22, 0.78, 0);
    leftLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.14, 0.34, 0.13, 0.32, trackGeo));
    const footL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.13, 0.4)), primaryMat);
    footL.position.set(0, -0.74, 0.08);
    leftLeg.add(footL);

    rightLeg.position.set(0.22, 0.78, 0);
    rightLeg.add(buildAnimatronicLimb(primaryMat, darkEndoMat, 0.14, 0.34, 0.13, 0.32, trackGeo));
    rightLeg.add(footL.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 9 & 10. POPPY PLAYTIME: HUGGY WUGGY & KISSY MISSY BOSSES
  // =========================================================================
  } else if (kind === 'huggy' || kind === 'kissy') {
    const isKissy = kind === 'kissy';
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: isKissy ? textures.kissyFurAlbedo : textures.huggyFurAlbedo,
        bumpMap: textures.furBump,
        bumpScale: 0.05,
        roughness: 0.86,
        metalness: 0.03,
      }),
    );
    const mittenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.yellowMittenAlbedo,
        roughness: 0.76,
        metalness: 0.04,
      }),
    );
    const lipMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isKissy ? 0xd63638 : 0xe11d2a,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.8,
      }),
    );
    const ribbonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isKissy ? 0x2563eb : 0x0ea5e9,
        roughness: 0.35,
      }),
    );
    const eyeGlossMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x090910,
        roughness: 0.08,
        clearcoat: 1.0,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.4, 0.85, 10, 14)), primaryMat);
    torso.position.y = 2.15;
    torso.castShadow = true;
    body.add(torso);

    const furTuftGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.26, 5));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const tuft = new THREE.Mesh(furTuftGeo, primaryMat);
      tuft.position.set(Math.cos(a) * 0.42, 1.72 + (i % 3) * 0.36, Math.sin(a) * 0.36);
      tuft.rotation.z = -Math.cos(a) * 1.1;
      tuft.rotation.x = Math.sin(a) * 0.8;
      body.add(tuft);
    }

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 2.68, 0.38);
    const loopGeo = trackGeo(new THREE.TorusGeometry(0.13, 0.045, 6, 12));
    const loopL = new THREE.Mesh(loopGeo, ribbonMat);
    loopL.position.set(-0.14, 0.03, 0);
    loopL.scale.set(1.25, 0.8, 0.5);
    const loopR = loopL.clone();
    loopR.position.x = 0.14;
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 8, 8)), ribbonMat);
    const tailGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.32, 0.025));
    const tailL = new THREE.Mesh(tailGeo, ribbonMat);
    tailL.position.set(-0.08, -0.18, 0);
    tailL.rotation.z = -0.25;
    const tailR = new THREE.Mesh(tailGeo, ribbonMat);
    tailR.position.set(0.08, -0.18, 0);
    tailR.rotation.z = 0.25;
    bowGroup.add(loopL, loopR, knot, tailL, tailR);
    body.add(bowGroup);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 3.24, 0.06);
    body.add(headGroup);

    const headMain = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.54, 14, 12)), primaryMat);
    headMain.scale.set(1.38, 1.05, 0.88);
    headMain.castShadow = true;
    headGroup.add(headMain);

    const earGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.62, 6));
    const earL = new THREE.Mesh(earGeo, primaryMat);
    earL.position.set(-0.56, 0.44, 0);
    earL.rotation.z = 0.55;
    const earR = new THREE.Mesh(earGeo, primaryMat);
    earR.position.set(0.56, 0.44, 0);
    earR.rotation.z = -0.55;
    headGroup.add(earL, earR);

    for (const sx of [-0.21, 0.21]) {
      const rim = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 10, 10)), toothWhiteMat);
      rim.position.set(sx, 0.14, 0.41);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 10, 10)), eyeGlossMat);
      pupil.position.set(sx, 0.14, 0.455);
      const spec = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), toothWhiteMat);
      spec.position.set(sx - 0.035, 0.18, 0.555);
      headGroup.add(rim, pupil, spec);

      if (isKissy) {
        const lashGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.008, 0.12, 5));
        for (const a of [-0.4, 0, 0.4]) {
          const lash = new THREE.Mesh(lashGeo, blackSocketMat);
          lash.position.set(sx + Math.sin(a) * 0.11, 0.28, 0.46);
          lash.rotation.z = -a;
          headGroup.add(lash);
        }
      }
    }

    const mouthCavity = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.36, 16)), blackSocketMat);
    mouthCavity.scale.set(1.4, isKissy ? 0.52 : 0.85, 1);
    mouthCavity.position.set(0, -0.14, 0.455);
    headGroup.add(mouthCavity);

    const upperLip = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.072, 10, 20, Math.PI)),
      lipMat,
    );
    upperLip.rotation.z = Math.PI;
    upperLip.scale.set(1.22, isKissy ? 0.72 : 0.85, 0.9);
    upperLip.position.set(0, -0.02, 0.46);
    headGroup.add(upperLip);

    const lowerLip = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.42, 0.072, 10, 20, Math.PI)),
      lipMat,
    );
    lowerLip.rotation.z = Math.PI;
    lowerLip.scale.set(1.22, isKissy ? 0.92 : 1.15, 0.9);
    lowerLip.position.set(0, isKissy ? -0.07 : -0.12, 0.46);
    headGroup.add(lowerLip);

    const needleGeo = trackGeo(new THREE.ConeGeometry(0.026, isKissy ? 0.09 : 0.14, 5));
    const teethCount = isKissy ? 7 : 9;
    for (let i = 0; i < teethCount; i++) {
      const t = (i / (teethCount - 1)) * 2 - 1;
      const tx = t * 0.4;
      const curveY = t * t * 0.15;
      const topTooth = new THREE.Mesh(needleGeo, toothWhiteMat);
      topTooth.rotation.x = Math.PI;
      topTooth.position.set(tx, -0.08 + curveY * 0.6, 0.47);
      headGroup.add(topTooth);

      if (!isKissy) {
        const botTooth = new THREE.Mesh(needleGeo, toothWhiteMat);
        botTooth.position.set(tx * 0.88, -0.32 + curveY, 0.47);
        headGroup.add(botTooth);
      }
    }

    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 1.78, 8, 10));
    const mittenGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 10));
    const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.07, 0.14, 6, 8));

    leftArm.position.set(-0.56, 2.52, 0);
    const armL = new THREE.Mesh(armGeo, primaryMat);
    armL.position.y = -0.92;
    armL.castShadow = true;
    const mitL = new THREE.Mesh(mittenGeo, mittenMat);
    mitL.scale.set(0.95, 1.35, 0.58);
    mitL.position.y = -1.96;
    const thL = new THREE.Mesh(thumbGeo, mittenMat);
    thL.position.set(0.18, -1.86, 0.04);
    thL.rotation.z = -0.7;
    leftArm.add(armL, mitL, thL);

    rightArm.position.set(0.56, 2.52, 0);
    const armR = new THREE.Mesh(armGeo, primaryMat);
    armR.position.y = -0.92;
    armR.castShadow = true;
    const mitR = mitL.clone();
    const thR = new THREE.Mesh(thumbGeo, mittenMat);
    thR.position.set(-0.18, -1.86, 0.04);
    thR.rotation.z = 0.7;
    rightArm.add(armR, mitR, thR);

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.15, 1.48, 8, 10));
    const footGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.56));
    leftLeg.position.set(-0.24, 1.66, 0);
    const lLegM = new THREE.Mesh(legGeo, primaryMat);
    lLegM.position.y = -0.8;
    lLegM.castShadow = true;
    const lFoot = new THREE.Mesh(footGeo, mittenMat);
    lFoot.position.set(0, -1.58, 0.12);
    leftLeg.add(lLegM, lFoot);

    rightLeg.position.set(0.24, 1.66, 0);
    rightLeg.add(lLegM.clone(), lFoot.clone());

    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 11. STYLIZED SHADOW STALKER CRAWLER
  // =========================================================================
  } else if (kind === 'crawler') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x312e59, roughness: 0.65, metalness: 0.18 }),
    );
    const redEyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4d6d,
        emissive: new THREE.Color(0xff2a55),
        emissiveIntensity: 2.5,
      }),
    );

    const spineBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.78, 8, 10)), primaryMat);
    spineBody.rotation.x = Math.PI * 0.36;
    spineBody.position.set(0, 0.88, 0);
    spineBody.castShadow = true;
    body.add(spineBody);

    const head = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.26, 0)), primaryMat);
    head.position.set(0, 1.15, 0.44);
    body.add(head);

    for (const [ex, ey] of [
      [-0.1, 0.06],
      [0.1, 0.06],
      [-0.16, -0.02],
      [0.16, -0.02],
    ]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 6, 6)), redEyeMat);
      eye.position.set(ex, 1.15 + ey, 0.67);
      body.add(eye);
    }

    const clawArmGeo = trackGeo(new THREE.CapsuleGeometry(0.07, 0.74, 6, 8));
    leftArm.position.set(-0.34, 1.02, 0.22);
    const al = new THREE.Mesh(clawArmGeo, primaryMat);
    al.position.y = -0.42;
    leftArm.add(al);

    rightArm.position.set(0.34, 1.02, 0.22);
    rightArm.add(al.clone());

    leftLeg.position.set(-0.22, 0.65, -0.25);
    const ll = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.075, 0.54, 6, 8)), primaryMat);
    ll.position.y = -0.32;
    leftLeg.add(ll);
    rightLeg.position.set(0.22, 0.65, -0.25);
    rightLeg.add(ll.clone());
    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 12. STYLIZED PHANTOM WRAITH
  // =========================================================================
  } else if (kind === 'wraith') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4c1d95,
        emissive: new THREE.Color(0x5b21b6),
        emissiveIntensity: 0.35,
        roughness: 0.68,
      }),
    );
    const maskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8b4fe,
        emissive: new THREE.Color(0xa855f7),
        emissiveIntensity: 2.5,
      }),
    );

    const cloak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.48, 1.55, 8)), primaryMat);
    cloak.position.y = 1.15;
    cloak.castShadow = true;
    body.add(cloak);

    const hood = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 10)), primaryMat);
    hood.position.set(0, 1.85, -0.02);
    const faceMask = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), maskMat);
    faceMask.position.set(0, 1.82, 0.14);
    body.add(hood, faceMask);

    for (const sx of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), glowMat);
      eye.position.set(sx, 1.85, 0.34);
      body.add(eye);
    }

    const orbGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
    leftArm.position.set(-0.48, 1.45, 0.18);
    leftArm.add(new THREE.Mesh(orbGeo, glowMat));
    rightArm.position.set(0.48, 1.45, 0.18);
    rightArm.add(new THREE.Mesh(orbGeo, glowMat));
    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 13. STYLIZED SLIME BRUTE
  // =========================================================================
  } else if (kind === 'brute') {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b7a57, roughness: 0.65, metalness: 0.08 }),
    );
    const limeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        emissive: new THREE.Color(0x65a30d),
        emissiveIntensity: 1.5,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.68, 0)), primaryMat);
    torso.scale.set(1.22, 1.15, 0.96);
    torso.position.y = 1.45;
    torso.castShadow = true;
    body.add(torso);

    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 10)), limeMat);
    core.position.set(0, 1.45, 0.52);
    body.add(core);

    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.44, 0.46)), primaryMat);
    head.position.set(0, 2.06, 0.2);
    body.add(head);
    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), limeMat);
      eye.position.set(sx, 2.12, 0.43);
      body.add(eye);
    }

    const clubGeo = trackGeo(new THREE.CapsuleGeometry(0.2, 0.72, 8, 10));
    leftArm.position.set(-0.88, 1.65, 0);
    const al = new THREE.Mesh(clubGeo, primaryMat);
    al.position.y = -0.42;
    al.castShadow = true;
    leftArm.add(al);
    rightArm.position.set(0.88, 1.65, 0);
    rightArm.add(al.clone());

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.78, 8));
    leftLeg.position.set(-0.36, 0.78, 0);
    const ll = new THREE.Mesh(legGeo, primaryMat);
    ll.position.y = -0.39;
    leftLeg.add(ll);
    rightLeg.position.set(0.36, 0.78, 0);
    rightLeg.add(ll.clone());
    body.add(leftArm, rightArm, leftLeg, rightLeg);

  // =========================================================================
  // 14. STYLIZED BLOCKY STREET ZOMBIE (KID-FRIENDLY!)
  // =========================================================================
  } else {
    primaryMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x56a36c, roughness: 0.72, metalness: 0.04 }),
    );
    const shirtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.78 }));
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
    const eyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: new THREE.Color(0xfacc15),
        emissiveIntensity: 1.8,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.34)), shirtMat);
    torso.position.y = 1.05;
    torso.rotation.x = 0.14;
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.42)), primaryMat);
    head.position.set(0, 1.62, 0.08);
    head.rotation.z = 0.1;
    head.castShadow = true;
    body.add(head);

    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), eyeMat);
      eye.position.set(sx, 1.66, 0.29);
      body.add(eye);
    }

    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.48, 6, 8));
    leftArm.position.set(-0.36, 1.28, 0.06);
    const al = new THREE.Mesh(armGeo, primaryMat);
    al.rotation.x = -Math.PI * 0.46;
    al.position.set(0, -0.04, 0.28);
    leftArm.add(al);

    rightArm.position.set(0.36, 1.28, 0.06);
    rightArm.add(al.clone());

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.09, 0.48, 6, 8));
    leftLeg.position.set(-0.15, 0.68, 0);
    const ll = new THREE.Mesh(legGeo, pantsMat);
    ll.position.y = -0.34;
    leftLeg.add(ll);
    rightLeg.position.set(0.15, 0.68, 0);
    rightLeg.add(ll.clone());
    body.add(leftArm, rightArm, leftLeg, rightLeg);
  }

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    jaw,
    primaryMat,
    baseEmissive,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}

function tanMatHelper(trackMat: <T extends THREE.Material>(m: T) => T): THREE.MeshStandardMaterial {
  return trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 }));
}
