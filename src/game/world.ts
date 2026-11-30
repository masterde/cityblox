import * as THREE from 'three';
import { LightingPreset, POWERUP_CATALOG, PowerupType } from './types';
import { ProceduralTextureSet } from './textures';

export interface CityWorldDecor {
  group: THREE.Group;
  rainMesh: THREE.InstancedMesh;
  rainSeeds: { x: number; y: number; z: number; speed: number }[];
  horrorMistMeshes: THREE.Mesh[];
  flickerLamps: THREE.Mesh[];
  steadyLamps: THREE.Mesh[];
  streetPools: THREE.Mesh[];
  windowMats: THREE.MeshStandardMaterial[];
  policeRedMesh: THREE.Mesh;
  policeBlueMesh: THREE.Mesh;
  beaconLights: THREE.Mesh[];
  obstacles: { x: number; z: number; r: number }[];
  setLightingPreset: (preset: LightingPreset) => void;
  setCityBlock: (blockNumber: number) => void;
  dispose: () => void;
}

export function createExtrudedStar(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createWingBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.14);
  shape.lineTo(0.75, 0.36);
  shape.lineTo(0.95, 0.04);
  shape.lineTo(0.42, -0.18);
  shape.lineTo(0, -0.12);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
}

/**
 * 3D Street Powerup Pickup with bold floating Icon Medallion Sprite so kids & players
 * immediately recognize Muscles, Flight, Lightsaber, Eye Lasers & Robot Exoskeleton
 * without needing to read text — and zero obstructive vertical skybeams!
 */
export function createPowerupMesh(type: PowerupType, textures?: ProceduralTextureSet): THREE.Group {
  const def = POWERUP_CATALOG[type];
  const group = new THREE.Group();
  const col = new THREE.Color(def.color);

  const glowMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.35,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.24,
    metalness: 0.85,
  });

  // Ground pickup halo ring
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.96, 28),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.04;
  group.add(baseRing);

  // Subtle dark contact shadow on asphalt
  if (textures) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);
  }

  // Spinning 3D sculptural pickup object
  const iconHolder = new THREE.Group();
  iconHolder.position.y = 1.05;
  iconHolder.name = 'spinner';
  group.add(iconHolder);

  if (type === 'muscles') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.92, 12), metalMat);
    bar.rotation.z = Math.PI / 2;
    const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), glowMat);
    wL.rotation.z = Math.PI / 2;
    wL.position.x = -0.38;
    const wR = wL.clone();
    wR.position.x = 0.38;
    iconHolder.add(bar, wL, wR);
  } else if (type === 'lightsaber') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 12), metalMat);
    hilt.position.y = -0.35;
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.96, 12), glowMat);
    blade.position.y = 0.25;
    iconHolder.add(hilt, blade);
    iconHolder.rotation.z = -0.45;
  } else if (type === 'eyelaser') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.24), metalMat);
    const lensL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glowMat);
    lensL.position.set(-0.2, 0, 0.12);
    const lensR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glowMat);
    lensR.position.set(0.2, 0, 0.12);
    iconHolder.add(frame, lensL, lensR);
  } else if (type === 'flight') {
    const star = new THREE.Mesh(createExtrudedStar(0.38, 0.18, 0.12), glowMat);
    const wingGeo = createWingBladeGeo();
    const wL = new THREE.Mesh(wingGeo, metalMat);
    wL.scale.set(-0.6, 0.6, 0.6);
    wL.position.set(-0.22, 0, 0);
    const wR = new THREE.Mesh(wingGeo, metalMat);
    wR.scale.set(0.6, 0.6, 0.6);
    wR.position.set(0.22, 0, 0);
    iconHolder.add(star, wL, wR);
  } else {
    // Rare Robot Exoskeleton — gleaming golden core + double gyro rings (NO screen-blocking tall yellow skybeam!)
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 12, 28), metalMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 12, 28), glowMat);
    ring2.rotation.x = Math.PI / 2;
    iconHolder.add(core, ring1, ring2);

    // Extra crisp double ground ring for Rare distinction
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.06, 1.24, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc857,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.045;
    group.add(outerRing);
  }

  // Bold, crystal-clear floating Icon Badge Billboard right above the 3D pickup!
  if (textures && textures.powerupIcons[type]) {
    const badgeMat = new THREE.SpriteMaterial({
      map: textures.powerupIcons[type],
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const badge = new THREE.Sprite(badgeMat);
    badge.position.set(0, type === 'exoskeleton' ? 2.45 : 2.25, 0);
    const sz = type === 'exoskeleton' ? 1.52 : 1.32;
    badge.scale.set(sz, sz, 1);
    group.add(badge);
  }

  return group;
}

/**
 * Helper: Sculpted realistic sedan/SUV side profile using beveled ExtrudeGeometry
 */
function createCarBodyGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Side profile along X = length (-2.1 rear to +2.1 front), Y = height (0.32 bottom to 1.48 roof)
  s.moveTo(-2.05, 0.34);
  s.lineTo(2.05, 0.34);
  s.lineTo(2.08, 0.62);
  s.lineTo(1.94, 0.84); // hood nose
  s.lineTo(1.02, 0.92); // base of windshield
  s.lineTo(0.42, 1.44); // sloped windshield top
  s.lineTo(-0.88, 1.44); // roof line
  s.lineTo(-1.46, 0.96); // sloped rear window
  s.lineTo(-2.02, 0.88); // trunk deck
  s.lineTo(-2.08, 0.54);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  // Center Z depth & rotate so car faces +Z
  geo.translate(0, 0, -0.86);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * REALISTIC URBAN CITY STREETS PLAYGROUND (72m x 72m)
 * Rich PBR brick, brushed concrete, aggregate asphalt, automotive clearcoat vehicles,
 * beveled granite curbs, cast-iron manholes, multi-cluster shaded street trees,
 * curved galvanized streetlamps & visored traffic signals — keeping sidewalks,
 * alleys, and wide doorways completely navigable across Daylight & Horror Twilight presets!
 */
export function createCityStreetsWorld(
  textures: ProceduralTextureSet,
  worldHalfSize: number,
): CityWorldDecor {
  const group = new THREE.Group();
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const horrorMistMeshes: THREE.Mesh[] = [];
  const flickerLamps: THREE.Mesh[] = [];
  const steadyLamps: THREE.Mesh[] = [];
  const streetPools: THREE.Mesh[] = [];
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const beaconLights: THREE.Mesh[] = [];
  const obstacles: { x: number; z: number; r: number }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const fullSize = worldHalfSize * 2 + 16;

  // 1. Realistic Textured PBR Asphalt Base (shifts subtly damp/glossy in rainy Twilight Horror!)
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltAlbedo,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.045,
      roughnessMap: textures.asphaltRoughness,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, 2.0, fullSize)), floorMat);
  floorMesh.position.y = -1.0;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 2. Wide 2-Lane Urban Avenue Crossroads with Tire-Wear Tarmac & Thermoplastic Zebra Crosswalks
  const streetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crosswalkRoadAlbedo,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.04,
      roughnessMap: textures.asphaltRoughness,
      roughness: 0.86,
      metalness: 0.06,
    }),
  );
  const roadW = 12.0;
  const roadNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roadW, fullSize - 4)), streetMat);
  roadNS.rotation.x = -Math.PI / 2;
  roadNS.position.y = 0.015;
  roadNS.receiveShadow = true;
  group.add(roadNS);

  const roadEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roadW, fullSize - 4)), streetMat);
  roadEW.rotation.x = -Math.PI / 2;
  roadEW.rotation.z = Math.PI / 2;
  roadEW.position.y = 0.017;
  roadEW.receiveShadow = true;
  group.add(roadEW);

  const centerPatch = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roadW + 0.5, roadW + 0.5)), floorMat);
  centerPatch.rotation.x = -Math.PI / 2;
  centerPatch.position.y = 0.02;
  centerPatch.receiveShadow = true;
  group.add(centerPatch);

  // Thermoplastic Painted Crosswalks + Stop Bars
  const paintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.018,
      roughness: 0.72,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const stripeGeo = trackGeo(new THREE.PlaneGeometry(0.76, 2.55));
  for (let i = -3; i <= 3; i++) {
    const offset = i * 1.45;
    for (const zPos of [-7.4, 7.4]) {
      const s = new THREE.Mesh(stripeGeo, paintMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(offset, 0.026, zPos);
      s.receiveShadow = true;
      group.add(s);
    }
    for (const xPos of [-7.4, 7.4]) {
      const s = new THREE.Mesh(stripeGeo, paintMat);
      s.rotation.x = -Math.PI / 2;
      s.rotation.z = Math.PI / 2;
      s.position.set(xPos, 0.026, offset);
      s.receiveShadow = true;
      group.add(s);
    }
  }

  // Cast-iron street manhole covers & storm drains (grounded urban realism, zero obstruction!)
  const manholeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.manholeAlbedo,
      transparent: true,
      roughness: 0.52,
      metalness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const manholeGeo = trackGeo(new THREE.PlaneGeometry(1.15, 1.15));
  for (const [mx, mz] of [
    [2.1, -2.4],
    [-2.8, 12.2],
    [13.4, 2.5],
    [-12.5, -2.2],
  ]) {
    const mh = new THREE.Mesh(manholeGeo, manholeMat);
    mh.rotation.x = -Math.PI / 2;
    mh.position.set(mx, 0.028, mz);
    mh.receiveShadow = true;
    group.add(mh);
  }

  // 3. Wide Realistic Brushed Concrete Sidewalks + Beveled Granite Curbs (All 4 City Quadrants)
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkAlbedo,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.035,
      roughnessMap: textures.sidewalkRoughness,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const graniteCurbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x808791,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.025,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const blockSize = worldHalfSize - 6.6;
  const blockGeo = trackGeo(new THREE.BoxGeometry(blockSize, 0.18, blockSize));
  const curbEdgeXGeo = trackGeo(new THREE.BoxGeometry(blockSize + 0.16, 0.21, 0.28));
  const curbEdgeZGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.21, blockSize + 0.16));
  const blockOffset = 6.4 + blockSize / 2;

  for (const [bx, bz] of [
    [-blockOffset, -blockOffset],
    [blockOffset, -blockOffset],
    [-blockOffset, blockOffset],
    [blockOffset, blockOffset],
  ]) {
    const slab = new THREE.Mesh(blockGeo, sidewalkMat);
    slab.position.set(bx, 0.09, bz);
    slab.receiveShadow = true;
    group.add(slab);

    // Granite curbs facing the avenues
    const roadFaceZ = bz < 0 ? bz + blockSize / 2 : bz - blockSize / 2;
    const roadFaceX = bx < 0 ? bx + blockSize / 2 : bx - blockSize / 2;
    const curbH = new THREE.Mesh(curbEdgeXGeo, graniteCurbMat);
    curbH.position.set(bx, 0.105, roadFaceZ);
    curbH.receiveShadow = true;
    curbH.castShadow = true;
    const curbV = new THREE.Mesh(curbEdgeZGeo, graniteCurbMat);
    curbV.position.set(roadFaceX, 0.105, bz);
    curbV.receiveShadow = true;
    curbV.castShadow = true;
    group.add(curbH, curbV);
  }

  // 4. Realistic Corner Brick & Concrete Urban Buildings (wide doorways, awnings, rooftop HVAC!)
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.brickFacadeAlbedo,
      bumpMap: textures.brickBump,
      bumpScale: 0.055,
      emissiveMap: textures.brickWindowEmissive,
      emissive: new THREE.Color(0xffc864),
      emissiveIntensity: 0,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const concreteBldgMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.concreteFacadeAlbedo,
      bumpMap: textures.concreteBump,
      bumpScale: 0.04,
      emissiveMap: textures.concreteWindowEmissive,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.78,
      metalness: 0.07,
    }),
  );
  const stuccoBldgMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pastelFacadeAlbedo,
      bumpMap: textures.concreteBump,
      bumpScale: 0.032,
      emissiveMap: textures.concreteWindowEmissive,
      emissive: new THREE.Color(0xffd982),
      emissiveIntensity: 0,
      roughness: 0.76,
      metalness: 0.05,
    }),
  );
  windowMats.push(brickMat, concreteBldgMat, stuccoBldgMat);

  const stonePlinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c636e, roughness: 0.82, metalness: 0.05 }),
  );
  const roofCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.82, metalness: 0.08 }),
  );
  const hvacMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.45, metalness: 0.6 }),
  );
  const doorFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f2630, roughness: 0.4, metalness: 0.55 }),
  );
  const doorGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e3a52,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );
  windowMats.push(doorGlassMat);

  const shopConfigs: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    doorDir: 'south' | 'north';
    mat: THREE.MeshStandardMaterial;
    awningHex: number;
  }[] = [
    { x: -25.5, z: -25.5, w: 8.2, h: 8.0, d: 8.2, doorDir: 'south', mat: brickMat, awningHex: 0xb91c1c },
    { x: 25.5, z: -25.5, w: 8.2, h: 7.4, d: 8.2, doorDir: 'south', mat: stuccoBldgMat, awningHex: 0x0f766e },
    { x: -25.5, z: 25.5, w: 8.2, h: 7.8, d: 8.2, doorDir: 'north', mat: concreteBldgMat, awningHex: 0x1d4ed8 },
    { x: 25.5, z: 25.5, w: 8.2, h: 6.8, d: 8.2, doorDir: 'north', mat: brickMat, awningHex: 0xb45309 },
  ];

  shopConfigs.forEach((sc) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(sc.x, 0.18, sc.z);

    // Stone ground-level plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sc.w + 0.22, 0.65, sc.d + 0.22)),
      stonePlinthMat,
    );
    plinth.position.y = 0.325;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    bGroup.add(plinth);

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sc.w, sc.h, sc.d)), sc.mat);
    body.position.y = sc.h / 2 + 0.3;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Parapet roof cornice & rooftop HVAC mechanical unit
    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sc.w + 0.45, 0.48, sc.d + 0.45)),
      roofCapMat,
    );
    cap.position.y = sc.h + 0.5;
    cap.castShadow = true;
    cap.receiveShadow = true;
    const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.95, 1.8)), hvacMat);
    hvac.position.set(-1.4, sc.h + 1.2, -1.1);
    hvac.castShadow = true;
    bGroup.add(cap, hvac);

    // Wide Architectural Storefront Doorway + Canvas Awning + Steel Support Rods
    const doorZ = sc.doorDir === 'south' ? sc.d / 2 + 0.08 : -sc.d / 2 - 0.08;
    const doorRot = sc.doorDir === 'south' ? 0 : Math.PI;
    const doorway = new THREE.Group();
    doorway.position.set(0, 0, doorZ);
    doorway.rotation.y = doorRot;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.85, 0.26)), doorFrameMat);
    frame.position.y = 1.42;
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.45, 0.3)), doorGlassMat);
    glass.position.y = 1.25;
    const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.5, 0.34)), doorFrameMat);
    mullion.position.y = 1.25;

    const awningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: sc.awningHex, roughness: 0.72, metalness: 0.05 }),
    );
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.22, 1.55)), awningMat);
    awning.position.set(0, 3.0, 0.72);
    awning.rotation.x = 0.32;
    awning.castShadow = true;

    doorway.add(frame, glass, mullion, awning);
    bGroup.add(doorway);

    group.add(bGroup);
    obstacles.push({ x: sc.x, z: sc.z, r: 4.9 });
  });

  // 5. Realistic Multi-Cluster Urban Street Trees with Bark Texture & Stone Tree Pits
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.barkAlbedo,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.96 }));
  const foliageMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.82 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7d46, roughness: 0.8 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x265831, roughness: 0.85 })),
  ];
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.31, 2.1, 10));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 1.0, 7));
  const leafClusterGeo = trackGeo(new THREE.IcosahedronGeometry(0.92, 1));
  const treeShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const treeSpots: [number, number][] = [
    [-14.5, -28.5],
    [14.5, -28.5],
    [-28.5, -14.5],
    [28.5, -14.5],
    [-28.5, 14.5],
    [28.5, 14.5],
    [-14.5, 28.5],
    [14.5, 28.5],
  ];
  treeSpots.forEach(([tx, tz], idx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0.18, tz);
    tGroup.rotation.y = idx * 1.15;

    const planter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.28, 1.85)), graniteCurbMat);
    planter.position.y = 0.14;
    planter.castShadow = true;
    planter.receiveShadow = true;

    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.3, 1.48)), soilMat);
    soil.position.y = 0.15;

    const trunk = new THREE.Mesh(treeTrunkGeo, trunkMat);
    trunk.position.y = 1.15;
    trunk.castShadow = true;

    const b1 = new THREE.Mesh(branchGeo, trunkMat);
    b1.position.set(0.35, 2.0, 0.1);
    b1.rotation.z = -0.55;
    const b2 = new THREE.Mesh(branchGeo, trunkMat);
    b2.position.set(-0.32, 1.92, -0.15);
    b2.rotation.z = 0.52;

    tGroup.add(planter, soil, trunk, b1, b2);

    // 5 organic overlapping foliage clusters
    const clusters: [number, number, number, number][] = [
      [0, 3.05, 0, 1.1],
      [0.68, 2.6, 0.35, 0.85],
      [-0.65, 2.55, 0.28, 0.88],
      [0.2, 2.65, -0.66, 0.84],
      [-0.25, 3.42, -0.15, 0.78],
    ];
    clusters.forEach(([cx, cy, cz, sc], ci) => {
      const leaf = new THREE.Mesh(leafClusterGeo, foliageMats[(idx + ci) % foliageMats.length]);
      leaf.position.set(cx, cy, cz);
      leaf.scale.set(sc * 1.08, sc * 0.92, sc);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      tGroup.add(leaf);
    });

    const shadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 3.4)), treeShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    tGroup.add(shadow);

    group.add(tGroup);
    obstacles.push({ x: tx, z: tz, r: 1.1 });
  });

  // 6. Realistic Galvanized Steel Traffic Lights with Signal Visor Hoods
  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x363e4a, roughness: 0.38, metalness: 0.76 }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1c2129, roughness: 0.48, metalness: 0.65 }),
  );
  const redSignalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff2b45, emissive: new THREE.Color(0xff1e38), emissiveIntensity: 1.9 }),
  );
  const amberSignalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: new THREE.Color(0xd97706), emissiveIntensity: 1.4 }),
  );
  const greenSignalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: new THREE.Color(0x16a34a), emissiveIntensity: 1.8 }),
  );
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.14, 5.4, 10));
  const poleBaseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 10));
  const armGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 3.9, 8));
  const signalBoxGeo = trackGeo(new THREE.BoxGeometry(0.48, 1.32, 0.38));
  const visorGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10, 1, true, 0, Math.PI));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 10));

  const trafficCorners: [number, number, number][] = [
    [-7.1, -7.1, Math.PI * 0.25],
    [7.1, 7.1, -Math.PI * 0.75],
  ];
  trafficCorners.forEach(([tx, tz, rot], idx) => {
    const g = new THREE.Group();
    g.position.set(tx, 0, tz);
    g.rotation.y = rot;

    const base = new THREE.Mesh(poleBaseGeo, darkMetalMat);
    base.position.y = 0.21;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.7;
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(1.9, 5.15, 0);
    arm.castShadow = true;

    const box = new THREE.Mesh(signalBoxGeo, darkMetalMat);
    box.position.set(2.95, 4.72, 0);
    box.castShadow = true;

    const bulbs: [number, THREE.Material][] = [
      [5.08, idx === 0 ? redSignalMat : darkMetalMat],
      [4.72, amberSignalMat],
      [4.36, idx === 0 ? darkMetalMat : greenSignalMat],
    ];
    bulbs.forEach(([by, mat]) => {
      const b = new THREE.Mesh(bulbGeo, mat);
      b.position.set(2.95, by, 0.19);
      const visor = new THREE.Mesh(visorGeo, darkMetalMat);
      visor.rotation.x = Math.PI / 2;
      visor.position.set(2.95, by + 0.04, 0.24);
      g.add(b, visor);
    });

    g.add(base, pole, arm, box);
    group.add(g);
    obstacles.push({ x: tx, z: tz, r: 0.45 });
  });

  // 7. Realistic Sculpted Automotive Clearcoat City Sedans & Police Cruiser!
  const carBodyGeo = trackGeo(createCarBodyGeometry());
  const carGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f1a26,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );
  const bumperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.7, metalness: 0.18 }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 }),
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.9, metalness: 0.05 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(0xffe7a8),
      emissiveIntensity: 0.35,
      roughness: 0.15,
    }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  const carShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  windowMats.push(headlightMat);

  let policeRedMesh!: THREE.Mesh;
  let policeBlueMesh!: THREE.Mesh;

  const wheelTireGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16));
  wheelTireGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12));
  wheelRimGeo.rotateZ(Math.PI / 2);

  const spawnRealisticCar = (
    x: number,
    z: number,
    rotY: number,
    paintHex: number,
    isPolice = false,
  ) => {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    car.rotation.y = rotY;

    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: paintHex,
        roughness: 0.26,
        metalness: 0.46,
        clearcoat: 1.0,
        clearcoatRoughness: 0.09,
      }),
    );

    // Sculpted automotive silhouette body
    const body = new THREE.Mesh(carBodyGeo, paintMat);
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    // Police white doors contrast panel
    if (isPolice) {
      const doorBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.9, 0.56, 1.85)),
        trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0xeef2f6,
            roughness: 0.25,
            metalness: 0.15,
            clearcoat: 0.9,
          }),
        ),
      );
      doorBand.position.set(0, 0.68, -0.05);
      car.add(doorBand);
    }

    // Dark tinted recessed cabin glass (windshield + side windows + rear glass)
    const cabinGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.46, 1.84)), carGlassMat);
    cabinGlass.position.set(0, 1.18, -0.18);
    car.add(cabinGlass);

    // Front & rear sloped glass overlays
    const frontWindshield = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 0.72)), carGlassMat);
    frontWindshield.position.set(0, 1.2, 0.74);
    frontWindshield.rotation.x = -0.68;
    const rearGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.48, 0.62)), carGlassMat);
    rearGlass.position.set(0, 1.21, -1.19);
    rearGlass.rotation.x = 0.72;
    rearGlass.rotation.y = Math.PI;
    car.add(frontWindshield, rearGlass);

    // Front & rear bumpers, radiator grille, and side mirrors
    const fBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.22, 0.24)), bumperMat);
    fBumper.position.set(0, 0.42, 2.08);
    const rBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.22, 0.24)), bumperMat);
    rBumper.position.set(0, 0.42, -2.08);
    const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.22, 0.08)), darkMetalMat);
    grille.position.set(0, 0.64, 2.12);
    const grilleBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.05, 0.1)), chromeMat);
    grilleBar.position.set(0, 0.64, 2.13);
    car.add(fBumper, rBumper, grille, grilleBar);

    for (const mx of [-0.96, 0.96]) {
      const mirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.14)), paintMat);
      mirror.position.set(mx, 1.0, 0.52);
      car.add(mirror);
    }

    // 4 rubber tires + metallic alloy rims
    for (const [wx, wz] of [
      [-0.92, 1.26],
      [0.92, 1.26],
      [-0.92, -1.26],
      [0.92, -1.26],
    ]) {
      const tire = new THREE.Mesh(wheelTireGeo, tireMat);
      tire.position.set(wx, 0.36, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(wheelRimGeo, chromeMat);
      rim.position.set(wx, 0.36, wz);
      car.add(tire, rim);
    }

    // Recessed headlights & taillights
    for (const lx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.16, 0.1)), headlightMat);
      hl.position.set(lx, 0.68, 2.09);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.15, 0.1)), taillightMat);
      tl.position.set(lx, 0.68, -2.09);
      car.add(hl, tl);
    }

    // Police lightbar & front pushbar
    if (isPolice) {
      const barBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.08, 0.26)), darkMetalMat);
      barBase.position.set(0, 1.54, -0.18);
      const pRedMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xff2a44, emissive: new THREE.Color(0xff2a44), emissiveIntensity: 2.4 }),
      );
      const pBlueMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: new THREE.Color(0x3b82f6), emissiveIntensity: 2.4 }),
      );
      policeRedMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.16, 0.22)), pRedMat);
      policeRedMesh.position.set(-0.32, 1.63, -0.18);
      policeBlueMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.16, 0.22)), pBlueMat);
      policeBlueMesh.position.set(0.32, 1.63, -0.18);
      const pushbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.38, 0.14)), darkMetalMat);
      pushbar.position.set(0, 0.56, 2.22);
      car.add(barBase, policeRedMesh, policeBlueMesh, pushbar);
    }

    // Heavy grounded underbody contact shadow on asphalt
    const shadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.65, 4.95)), carShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.032;
    car.add(shadow);

    group.add(car);
    obstacles.push({ x, z, r: 2.05 });
  };

  // Realistic urban fleet parked neatly along curbs (wide avenues stay completely open!)
  spawnRealisticCar(-4.6, -15.5, 0, 0x161d29, true); // Police Interceptor
  spawnRealisticCar(4.6, 16.5, Math.PI, 0x991b1b, false); // Metallic Crimson Sedan
  spawnRealisticCar(-17.0, 4.6, Math.PI / 2, 0xd99b06, false); // City Yellow Cab
  spawnRealisticCar(17.5, -4.6, -Math.PI / 2, 0x334e68, false); // Metallic Steel-Blue Sedan

  // 8. Realistic Curved-Arm Streetlights with Soft Radial Ground Light Pools
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.34));
  const lampLensGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.07, 0.24));
  const lampPoolGeo = trackGeo(new THREE.PlaneGeometry(10.5, 10.5));
  const streetLampPositions: [number, number, number, boolean][] = [
    [-7.3, -18.5, 0, false],
    [7.3, -18.5, Math.PI, true],
    [-7.3, 18.5, 0, true],
    [7.3, 18.5, Math.PI, false],
    [-19.5, -7.3, -Math.PI / 2, false],
    [19.5, -7.3, Math.PI / 2, true],
    [-19.5, 7.3, -Math.PI / 2, true],
    [19.5, 7.3, Math.PI / 2, false],
  ];

  streetLampPositions.forEach(([lx, lz, rot, flickers]) => {
    const g = new THREE.Group();
    g.position.set(lx, 0, lz);
    g.rotation.y = rot;

    const base = new THREE.Mesh(poleBaseGeo, darkMetalMat);
    base.position.y = 0.21;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.7;
    pole.castShadow = true;

    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 1.85, 8)), poleMat);
    neck.rotation.z = Math.PI / 2 - 0.18;
    neck.position.set(0.88, 5.45, 0);
    neck.castShadow = true;

    const hood = new THREE.Mesh(lampHeadGeo, darkMetalMat);
    hood.position.set(1.72, 5.6, 0);
    hood.castShadow = true;

    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: new THREE.Color(0xffb84d),
        emissiveIntensity: 0.06,
      }),
    );
    const bulb = new THREE.Mesh(lampLensGeo, bulbMat);
    bulb.position.set(1.72, 5.51, 0);

    const poolMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.lightPoolTexture,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const pool = new THREE.Mesh(lampPoolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(1.72, 0.04, 0);
    pool.visible = false;

    g.add(base, pole, neck, hood, bulb, pool);
    if (flickers) flickerLamps.push(bulb);
    else steadyLamps.push(bulb);
    streetPools.push(pool);
    group.add(g);
    obstacles.push({ x: lx, z: lz, r: 0.35 });
  });

  // 9. Clean Subtle District Zone Markers (subtle painted rings in Day, soft eerie mist glow in Horror!)
  const addDistrictZoneFloor = (x: number, z: number, radius: number, colorHex: number) => {
    const mistMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.04,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const disc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(radius, 36)), mistMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.19, z);
    group.add(disc);
    horrorMistMeshes.push(disc);

    const borderMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const border = new THREE.Mesh(trackGeo(new THREE.RingGeometry(radius - 0.22, radius, 36)), borderMat);
    border.rotation.x = -Math.PI / 2;
    border.position.set(x, 0.195, z);
    group.add(border);
  };

  addDistrictZoneFloor(16, -16, 8.2, 0x2dd4bf);
  addDistrictZoneFloor(-16, 16, 8.2, 0xf43f5e);
  addDistrictZoneFloor(16, 16, 8.2, 0xa855f7);

  // Playtime Factory Shipping Crates in SW Block (realistic painted wooden crates)
  const crateColors = [0xb91c1c, 0x1d4ed8];
  const crateGeo = trackGeo(new THREE.BoxGeometry(1.9, 1.9, 1.9));
  [
    [-15, 24.5, 0.22],
    [-23, 15.0, -0.18],
  ].forEach(([tx, tz, rot], idx) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: crateColors[idx % crateColors.length],
        bumpMap: textures.concreteBump,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.06,
      }),
    );
    const blk = new THREE.Mesh(crateGeo, mat);
    blk.position.set(tx, 1.13, tz);
    blk.rotation.y = rot;
    blk.castShadow = true;
    blk.receiveShadow = true;
    group.add(blk);

    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc857,
        emissive: new THREE.Color(0xff9f1c),
        emissiveIntensity: 0.4,
      }),
    );
    const starTop = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.3, 0)), beaconMat);
    starTop.position.set(tx, 2.38, tz);
    group.add(starTop);
    beaconLights.push(starTop);
    obstacles.push({ x: tx, z: tz, r: 1.3 });
  });

  // 10. Realistic Steel-Framed Urban District Signs
  const signConfigs = [
    { pos: [-11.5, 2.9, -10.0] as [number, number, number], rotY: Math.PI * 0.25, texIdx: 1 },
    { pos: [11.5, 2.9, -10.5] as [number, number, number], rotY: -Math.PI * 0.2, texIdx: 2 },
    { pos: [-11.5, 2.9, 11.5] as [number, number, number], rotY: Math.PI * 0.22, texIdx: 0 },
    { pos: [11.0, 2.9, 11.0] as [number, number, number], rotY: -Math.PI * 0.25, texIdx: 3 },
  ];
  const signBackGeo = trackGeo(new THREE.BoxGeometry(3.55, 1.76, 0.24));
  const signFaceGeo = trackGeo(new THREE.PlaneGeometry(3.32, 1.56));
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8));

  signConfigs.forEach((sc) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(sc.pos[0], sc.pos[1], sc.pos[2]);
    sGroup.rotation.y = sc.rotY;
    const frame = new THREE.Mesh(signBackGeo, darkMetalMat);
    frame.castShadow = true;
    sGroup.add(frame);
    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.signTextures[sc.texIdx],
        emissiveMap: textures.signTextures[sc.texIdx],
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.16,
        roughness: 0.35,
      }),
    );
    windowMats.push(faceMat);
    const face = new THREE.Mesh(signFaceGeo, faceMat);
    face.position.z = 0.13;
    sGroup.add(face);
    const sL = new THREE.Mesh(strutGeo, poleMat);
    sL.position.set(-1.2, -1.5, 0);
    sL.castShadow = true;
    const sR = new THREE.Mesh(strutGeo, poleMat);
    sR.position.set(1.2, -1.5, 0);
    sR.castShadow = true;
    sGroup.add(sL, sR);
    group.add(sGroup);
  });

  // 11. Concrete Perimeter Low Walls with OPEN 4-Avenue Street Crossing Archways ("NEXT BLOCK →")!
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x737b87,
      bumpMap: textures.concreteBump,
      bumpScale: 0.03,
      roughness: 0.84,
    }),
  );
  const segLen = worldHalfSize - 6.6;
  const segOffset = 6.6 + segLen / 2;
  const hWallGeo = trackGeo(new THREE.BoxGeometry(segLen, 0.82, 0.65));
  const vWallGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.82, segLen));
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      const wNS = new THREE.Mesh(hWallGeo, barrierMat);
      wNS.position.set(side * segOffset, 0.41, sign * (worldHalfSize + 0.5));
      wNS.receiveShadow = true;
      const wEW = new THREE.Mesh(vWallGeo, barrierMat);
      wEW.position.set(sign * (worldHalfSize + 0.5), 0.41, side * segOffset);
      wEW.receiveShadow = true;
      group.add(wNS, wEW);
    }
  }

  // Open Avenue Street-Crossing Portal Archways on all 4 roads (run through to enter the NEXT CITY BLOCK!)
  const archBeamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a3240, roughness: 0.4, metalness: 0.72 }),
  );
  const archGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ee2c0,
      emissive: new THREE.Color(0x4ee2c0),
      emissiveIntensity: 1.45,
      roughness: 0.25,
    }),
  );
  const archPillarGeo = trackGeo(new THREE.BoxGeometry(0.55, 6.2, 0.55));
  const archTopGeo = trackGeo(new THREE.BoxGeometry(13.2, 0.62, 0.68));
  const archSignStripGeo = trackGeo(new THREE.BoxGeometry(9.2, 0.22, 0.74));
  const arrowStripGeo = trackGeo(new THREE.PlaneGeometry(4.4, 1.35));
  const arrowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ee2c0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );

  const gateCoords: [number, number, number][] = [
    [0, -worldHalfSize + 0.6, 0],
    [0, worldHalfSize - 0.6, Math.PI],
    [worldHalfSize - 0.6, 0, -Math.PI / 2],
    [-worldHalfSize + 0.6, 0, Math.PI / 2],
  ];
  gateCoords.forEach(([gx, gz, rot]) => {
    const gate = new THREE.Group();
    gate.position.set(gx, 0, gz);
    gate.rotation.y = rot;
    const pL = new THREE.Mesh(archPillarGeo, archBeamMat);
    pL.position.set(-6.3, 3.1, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(archPillarGeo, archBeamMat);
    pR.position.set(6.3, 3.1, 0);
    pR.castShadow = true;
    const topBar = new THREE.Mesh(archTopGeo, archBeamMat);
    topBar.position.set(0, 6.1, 0);
    topBar.castShadow = true;
    const glowBar = new THREE.Mesh(archSignStripGeo, archGlowMat);
    glowBar.position.set(0, 6.1, 0);
    const roadGlow = new THREE.Mesh(arrowStripGeo, arrowMat);
    roadGlow.rotation.x = -Math.PI / 2;
    roadGlow.position.set(0, 0.032, 1.4);
    gate.add(pL, pR, topBar, glowBar, roadGlow);
    group.add(gate);
  });

  // 11B. Six Distinct Switchable City Block Landmark Sets (so advancing blocks changes the city!)
  const baseObstacles = [...obstacles];
  const blockGroups: THREE.Group[] = [];
  const blockExtraObstacles: { x: number; z: number; r: number }[][] = [[], [], [], [], [], []];

  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    bg.visible = i === 0;
    blockGroups.push(bg);
    group.add(bg);
  }

  // Block 1 (idx 0): Downtown Retail Plaza — Newspaper kiosks & street planters on wide corners
  {
    const kioskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45, metalness: 0.4 }));
    const goldTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 }));
    for (const [kx, kz] of [
      [-14.5, -14.5],
      [14.5, 14.5],
    ]) {
      const k = new THREE.Group();
      k.position.set(kx, 0.18, kz);
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.5, 1.6)), kioskMat);
      body.position.y = 1.25;
      body.castShadow = true;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.28, 1.9)), goldTrim);
      cap.position.y = 2.6;
      k.add(body, cap);
      blockGroups[0].add(k);
      blockExtraObstacles[0].push({ x: kx, z: kz, r: 1.5 });
    }
  }

  // Block 2 (idx 1): Toy Town Avenue — Festive Rainbow Toy Archway & Oversized Playtime Toy Blocks!
  {
    const toyColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e];
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, -9.8);
    const pilL = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })),
    );
    pilL.position.set(-6.5, 3.1, 0);
    pilL.castShadow = true;
    const pilR = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })),
    );
    pilR.position.set(6.5, 3.1, 0);
    pilR.castShadow = true;
    const span = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(13.8, 0.9, 0.85)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })),
    );
    span.position.set(0, 6.3, 0);
    span.castShadow = true;
    archGroup.add(pilL, pilR, span);
    blockGroups[1].add(archGroup);

    const toyCubeGeo = trackGeo(new THREE.BoxGeometry(2.2, 2.2, 2.2));
    [
      [-16, -15, 0.3, 0],
      [16, -15, -0.25, 1],
      [15, 16, 0.4, 3],
      [-14, 15, -0.35, 4],
    ].forEach(([tx, tz, rot, ci]) => {
      const m = trackMat(
        new THREE.MeshStandardMaterial({
          color: toyColors[ci],
          roughness: 0.42,
          metalness: 0.12,
        }),
      );
      const cube = new THREE.Mesh(toyCubeGeo, m);
      cube.position.set(tx, 1.28, tz);
      cube.rotation.y = rot;
      cube.castShadow = true;
      cube.receiveShadow = true;
      blockGroups[1].add(cube);
      blockExtraObstacles[1].push({ x: tx, z: tz, r: 1.55 });
    });
  }

  // Block 3 (idx 2): Harbor Warehouse Block — Corrugated Steel Shipping Containers & Hazard Barriers!
  {
    const containerColors = [0x991b1b, 0x1e3a8a, 0x3f6212, 0xb45309];
    const contGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.7, 5.8));
    [
      [-15.5, -16.5, 0, 0],
      [16.5, -15.5, Math.PI / 2, 1],
      [15.5, 16.5, 0, 2],
      [-16.5, 15.5, Math.PI / 2, 3],
    ].forEach(([cx, cz, rot, ci]) => {
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: containerColors[ci],
          bumpMap: textures.concreteBump,
          bumpScale: 0.04,
          roughness: 0.56,
          metalness: 0.48,
        }),
      );
      const cont = new THREE.Mesh(contGeo, mat);
      cont.position.set(cx, 1.53, cz);
      cont.rotation.y = rot;
      cont.castShadow = true;
      cont.receiveShadow = true;
      blockGroups[2].add(cont);
      blockExtraObstacles[2].push({ x: cx, z: cz, r: 2.5 });
    });
  }

  // Block 4 (idx 3): Central City Park — Lush Green Park Lawns, Tiered Stone Water Fountain & Park Benches!
  {
    const lawnMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x357a3f, roughness: 0.9, metalness: 0.02 }),
    );
    const lawnGeo = trackGeo(new THREE.BoxGeometry(11.5, 0.08, 11.5));
    for (const [lx, lz] of [
      [-14.5, -14.5],
      [14.5, -14.5],
      [-14.5, 14.5],
      [14.5, 14.5],
    ]) {
      const lawn = new THREE.Mesh(lawnGeo, lawnMat);
      lawn.position.set(lx, 0.21, lz);
      lawn.receiveShadow = true;
      blockGroups[3].add(lawn);
    }

    // Ornate Stone Fountain in NE Park Plaza
    const fountain = new THREE.Group();
    fountain.position.set(14.5, 0.22, -14.5);
    const basin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.65, 20)),
      graniteCurbMat,
    );
    basin.position.y = 0.32;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const water = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.85, 2.85, 0.55, 20)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.08,
          metalness: 0.15,
          clearcoat: 1.0,
        }),
      ),
    );
    water.position.y = 0.38;
    const spire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.68, 2.2, 12)),
      graniteCurbMat,
    );
    spire.position.y = 1.25;
    spire.castShadow = true;
    const topBowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.35, 0.5, 0.4, 16)),
      graniteCurbMat,
    );
    topBowl.position.y = 2.15;
    fountain.add(basin, water, spire, topBowl);
    blockGroups[3].add(fountain);
    blockExtraObstacles[3].push({ x: 14.5, z: -14.5, r: 3.5 });
  }

  // Block 5 (idx 4): Playtime Factory Yard — Industrial Smokestacks & Glowing Purple Red-Smoke Vats!
  {
    const vatSteelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.72 }),
    );
    const purpleVatGlow = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: new THREE.Color(0x9333ea),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    for (const [vx, vz] of [
      [-15.5, -15.5],
      [15.5, -15.5],
      [-15.5, 15.5],
      [15.5, 15.5],
    ]) {
      const vat = new THREE.Group();
      vat.position.set(vx, 0.18, vz);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.6, 0.9, 14)), vatSteelMat);
      base.position.y = 0.45;
      base.castShadow = true;
      const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 14)), purpleVatGlow);
      core.position.y = 1.9;
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.45, 14)), vatSteelMat);
      cap.position.y = 3.1;
      const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 10)), vatSteelMat);
      stack.position.y = 4.3;
      vat.add(base, core, cap, stack);
      blockGroups[4].add(vat);
      blockExtraObstacles[4].push({ x: vx, z: vz, r: 1.75 });
    }
  }

  // Block 6 (idx 5): Midtown Theater & Showdown Row — Golden Neon Marquee Pylons & Grand Plaza Arch!
  {
    const pylonMetal = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.32, metalness: 0.82 }),
    );
    const neonGold = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc857,
        emissive: new THREE.Color(0xffb703),
        emissiveIntensity: 1.9,
      }),
    );
    const neonCyan = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 1.8,
      }),
    );
    [
      [-13.5, -13.5, neonGold],
      [13.5, -13.5, neonCyan],
      [-13.5, 13.5, neonCyan],
      [13.5, 13.5, neonGold],
    ].forEach(([px, pz, glowMat]) => {
      const pylon = new THREE.Group();
      pylon.position.set(px as number, 0.18, pz as number);
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 5.4, 1.4)), pylonMetal);
      col.position.y = 2.7;
      col.castShadow = true;
      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.52, 4.4, 0.32)),
        glowMat as THREE.Material,
      );
      strip.position.y = 2.8;
      const strip2 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 4.4, 1.52)),
        glowMat as THREE.Material,
      );
      strip2.position.y = 2.8;
      pylon.add(col, strip, strip2);
      blockGroups[5].add(pylon);
      blockExtraObstacles[5].push({ x: px as number, z: pz as number, r: 1.15 });
    });
  }

  const setCityBlock = (blockNumber: number) => {
    const idx = ((Math.max(1, blockNumber) - 1) % 6 + 6) % 6;
    blockGroups.forEach((g, i) => {
      g.visible = i === idx;
    });
    obstacles.length = 0;
    baseObstacles.forEach((o) => obstacles.push(o));
    blockExtraObstacles[idx].forEach((o) => obstacles.push(o));
  };
  setCityBlock(1);

  // 12. Surrounding Realistic Urban City Skyline (Brick, Precast Concrete & Masonry Mid-Rises)
  const bGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const totalOuter = 66;
  const perMat = 22;
  const brickInst = new THREE.InstancedMesh(bGeo, brickMat, perMat);
  const concInst = new THREE.InstancedMesh(bGeo, concreteBldgMat, perMat);
  const stuccoInst = new THREE.InstancedMesh(bGeo, stuccoBldgMat, perMat);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < totalOuter; i++) {
    const angle = (i / totalOuter) * Math.PI * 2 + (i % 3) * 0.04;
    const dist = worldHalfSize + 9.5 + (i % 4) * 4.2;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const inFront = x > 14 && z > 14;
    const width = 7.8 + ((i * 13) % 4) * 1.4;
    const depth = 7.8 + ((i * 19) % 4) * 1.4;
    const height = inFront ? 5.6 + (i % 3) * 1.4 : 14 + ((i * 11) % 10) * 1.7;

    dummy.position.set(x, height / 2 - 1.2, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    const bucket = i % 3;
    const idx = Math.floor(i / 3);
    if (bucket === 0) brickInst.setMatrixAt(idx, dummy.matrix);
    else if (bucket === 1) concInst.setMatrixAt(idx, dummy.matrix);
    else stuccoInst.setMatrixAt(idx, dummy.matrix);
  }
  brickInst.instanceMatrix.needsUpdate = true;
  concInst.instanceMatrix.needsUpdate = true;
  stuccoInst.instanceMatrix.needsUpdate = true;
  brickInst.computeBoundingSphere();
  concInst.computeBoundingSphere();
  stuccoInst.computeBoundingSphere();
  group.add(brickInst, concInst, stuccoInst);

  // 13. Soft Twilight Drizzle Streaks (visible ONLY in Horror-Themed Levels!)
  const rainCount = 115;
  const rainGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 1.2, 4));
  const rainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc2d8f8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;

  const rainSeeds: { x: number; y: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    rainSeeds.push({
      x: ((i * 47) % 34) - 17,
      y: (i * 1.7) % 16,
      z: ((i * 71) % 34) - 17,
      speed: 14 + (i % 6) * 1.8,
    });
  }
  group.add(rainMesh);

  // Seamless Lighting Preset Switcher (Bright Natural Daylight <-> Rain-Damp Twilight Horror!)
  const setLightingPreset = (preset: LightingPreset) => {
    const isHorror = preset === 'horror';

    // Rain-damp realistic asphalt specular sheen in Twilight Horror, matte sun-baked tarmac in Daylight
    floorMat.roughness = isHorror ? 0.48 : 0.88;
    streetMat.roughness = isHorror ? 0.46 : 0.86;
    sidewalkMat.roughness = isHorror ? 0.62 : 0.85;

    // Warm interior window glow in Horror Twilight, reflective glass in Daylight
    brickMat.emissiveIntensity = isHorror ? 0.95 : 0.0;
    concreteBldgMat.emissiveIntensity = isHorror ? 0.9 : 0.0;
    stuccoBldgMat.emissiveIntensity = isHorror ? 0.88 : 0.0;
    doorGlassMat.emissiveIntensity = isHorror ? 0.82 : 0.0;
    headlightMat.emissiveIntensity = isHorror ? 2.1 : 0.12;

    windowMats.forEach((m) => {
      if (
        m !== brickMat &&
        m !== concreteBldgMat &&
        m !== stuccoBldgMat &&
        m !== doorGlassMat &&
        m !== headlightMat
      ) {
        m.emissiveIntensity = isHorror ? 0.78 : 0.14;
      }
    });

    streetPools.forEach((pool) => {
      pool.visible = isHorror;
    });
    steadyLamps.forEach((lamp) => {
      (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = isHorror ? 2.6 : 0.05;
    });
    if (!isHorror) {
      flickerLamps.forEach((lamp) => {
        (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.05;
      });
    }

    rainMesh.visible = isHorror;
  };

  setLightingPreset('daylight');

  return {
    group,
    rainMesh,
    rainSeeds,
    horrorMistMeshes,
    flickerLamps,
    steadyLamps,
    streetPools,
    windowMats,
    policeRedMesh,
    policeBlueMesh,
    beaconLights,
    obstacles,
    setLightingPreset,
    setCityBlock,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
