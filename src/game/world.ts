import * as THREE from 'three';
import { createCarnival, createDowntown, LevelSet } from './newLevels';
import { CampaignId, POWERUP_CATALOG, PowerupType } from './types';
import { ProceduralTextureSet } from './textures';

export interface SwitchDoorConfig {
  switchX: number;
  switchZ: number;
  doorX: number;
  doorZ: number;
  doorRotY: number;
  accentColor: string;
  doorWidth?: number;
}

export interface CampaignWorldDecor {
  group: THREE.Group;
  flickerLamps: THREE.Mesh[];
  beaconLights: THREE.Mesh[];
  redSmokeMeshes: THREE.Mesh[];
  conveyorBelts: THREE.Mesh[];
  objectiveBeacon: THREE.Group;
  objectiveRing: THREE.Mesh;
  objectiveArrow: THREE.Mesh;
  obstacles: { x: number; z: number; r: number }[];
  tunnelSpeedPads: { x: number; z: number; r: number }[];
  /** Wet ground of the newer acts, which the realistic look mirrors. */
  wetFloors: THREE.Mesh[];
  setCampaignMap: (campaignId: CampaignId) => void;
  setObjectiveBeacon: (x: number, z: number, visible: boolean, colorHex?: string) => void;
  configureSwitchAndDoor: (cfg: SwitchDoorConfig | null) => void;
  triggerDoorOpen: () => void;
  setSurgeWallZ: (z: number, visible: boolean) => void;
  setChaseBeam: (
    visible: boolean,
    x?: number,
    z?: number,
    rotY?: number,
    length?: number,
    colorHex?: string,
  ) => void;
  getDoorCollisionBlockers: () => { x: number; z: number; r: number }[];
  updateInteractiveProps: (dt: number, elapsed: number) => void;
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
 * 3D Powerup Pickup with bold floating Icon Medallion Sprite so kids & players
 * immediately recognize Muscles, Flight, Lightsaber, Eye Lasers & Robot Exoskeleton
 * without needing to read text!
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
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 12, 28), metalMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 12, 28), glowMat);
    ring2.rotation.x = Math.PI / 2;
    iconHolder.add(core, ring1, ring2);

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
 * Builds TWO COMPLETE, AUTHENTIC, REALISTIC 3D CAMPAIGN MAPS:
 * 1. PLAYTIME CO. TOY FACTORY (`poppy`) — Reception Lobby, Make-A-Friend Conveyor Wing,
 *    Game Station Atrium, Toy Storage Crates, Playcare Sector, Red Smoke Vents, Lab 1006 Core!
 * 2. FREDDY FAZBEAR'S FAMILY DINER (`fnaf`) — Glossy Checkered Dining Hall with Party Tables,
 *    Elevated Main Show Stage with Velvet Curtains, Pirate Cove, Arcade Corner, Security Office,
 *    and Backroom Safe Room for Springtrap!
 */
export function createCampaignWorld(
  textures: ProceduralTextureSet,
  worldHalfSize: number,
): CampaignWorldDecor {
  const group = new THREE.Group();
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

  const poppyGroup = new THREE.Group();
  const tunnelGroup = new THREE.Group();
  const fnafGroup = new THREE.Group();
  group.add(poppyGroup, tunnelGroup, fnafGroup);
  const levelSets: Partial<Record<CampaignId, LevelSet>> = {
    carnival: createCarnival(),
    downtown: createDowntown(),
  };
  for (const set of Object.values(levelSets)) group.add(set.group);

  const poppyObstacles: { x: number; z: number; r: number }[] = [];
  const tunnelObstacles: { x: number; z: number; r: number }[] = [];
  const fnafObstacles: { x: number; z: number; r: number }[] = [];
  const obstacles: { x: number; z: number; r: number }[] = [];
  const tunnelSpeedPads: { x: number; z: number; r: number }[] = [
    { x: 0, z: 21, r: 2.8 },
    { x: 0, z: 0, r: 2.8 },
    { x: 0, z: -18, r: 2.8 },
  ];

  const flickerLamps: THREE.Mesh[] = [];
  const beaconLights: THREE.Mesh[] = [];
  const redSmokeMeshes: THREE.Mesh[] = [];
  const conveyorBelts: THREE.Mesh[] = [];

  const fullSize = worldHalfSize * 2 + 6;
  const wallH = 6.2;

  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x252c38, roughness: 0.38, metalness: 0.8 }),
  );
  const brightSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.86 }),
  );
  const warmWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.64, metalness: 0.06 }),
  );

  // Helper: Add realistic wall-mounted neon/framed room sign
  const addWallSign = (
    parent: THREE.Group,
    tex: THREE.CanvasTexture,
    x: number,
    y: number,
    z: number,
    rotY: number,
    w = 6.2,
    h = 2.2,
  ) => {
    const signG = new THREE.Group();
    signG.position.set(x, y, z);
    signG.rotation.y = rotY;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.24)), darkSteelMat);
    frame.castShadow = true;
    const face = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.55,
          roughness: 0.3,
        }),
      ),
    );
    face.position.z = 0.13;
    signG.add(frame, face);
    parent.add(signG);
  };

  // Helper: Add soft overhead light pool on the floor
  const addLightPool = (
    parent: THREE.Group,
    x: number,
    z: number,
    size: number,
    tintHex: number,
    opacity = 0.55,
  ) => {
    const pool = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(size, size)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.lightPoolTexture,
          color: tintHex,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.045, z);
    parent.add(pool);
  };

  // =========================================================================
  // MAP 1: POPPY PLAYTIME — PLAYTIME CO. TOY FACTORY
  // =========================================================================
  {
    // Industrial weathered concrete factory floor
    const factoryFloorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.factoryConcreteAlbedo,
        bumpMap: textures.factoryConcreteBump,
        bumpScale: 0.04,
        roughnessMap: textures.factoryConcreteRoughness,
        roughness: 0.78,
        metalness: 0.12,
      }),
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, 2, fullSize)), factoryFloorMat);
    floor.position.y = -1;
    floor.receiveShadow = true;
    poppyGroup.add(floor);

    // Colorful Playtime Co. Reception Lobby tiled plaza (South-Center)
    const lobbyFloor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(20, 20)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.factoryLobbyTileAlbedo,
          roughness: 0.42,
          metalness: 0.08,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    lobbyFloor.rotation.x = -Math.PI / 2;
    lobbyFloor.position.set(0, 0.02, 17);
    lobbyFloor.receiveShadow = true;
    poppyGroup.add(lobbyFloor);

    // Yellow safety walkway lines guiding players between factory wings
    const walkwayMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const laneNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.45, 52)), walkwayMat);
    laneNS.rotation.x = -Math.PI / 2;
    laneNS.position.set(-4.2, 0.025, 0);
    const laneNS2 = laneNS.clone();
    laneNS2.position.x = 4.2;
    poppyGroup.add(laneNS, laneNS2);

    // Perimeter Corrugated Factory Walls (North & West full height, South & East low cutaway so camera never blocks view!)
    const fWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.factoryWallAlbedo,
        bumpMap: textures.factoryWallBump,
        bumpScale: 0.045,
        roughness: 0.72,
        metalness: 0.25,
      }),
    );
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, wallH, 1.2)), fWallMat);
    nWall.position.set(0, wallH / 2, -worldHalfSize - 0.5);
    nWall.receiveShadow = true;
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, wallH, fullSize)), fWallMat);
    wWall.position.set(-worldHalfSize - 0.5, wallH / 2, 0);
    wWall.receiveShadow = true;
    const sWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, 0.72, 0.8)), darkSteelMat);
    sWall.position.set(0, 0.36, worldHalfSize + 0.5);
    const eWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.72, fullSize)), darkSteelMat);
    eWall.position.set(worldHalfSize + 0.5, 0.36, 0);
    poppyGroup.add(nWall, wWall, sWall, eWall);

    // Room Signage
    addWallSign(poppyGroup, textures.factorySigns.lab1006, 0, 4.4, -worldHalfSize + 0.3, 0, 8.2, 2.5);
    addWallSign(poppyGroup, textures.factorySigns.makeafriend, -worldHalfSize + 0.3, 4.2, 10, Math.PI / 2, 6.8, 2.2);
    addWallSign(poppyGroup, textures.factorySigns.playtime, -18, 4.2, -worldHalfSize + 0.3, 0, 6.4, 2.1);
    addWallSign(poppyGroup, textures.factorySigns.gamestation, 19, 4.2, -worldHalfSize + 0.3, 0, 6.4, 2.1);

    // 1. RECEPTION DESK (South-Center Lobby)
    const deskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.2 }));
    const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 1.35, 1.8)), deskMat);
    desk.position.set(0, 0.68, 21.5);
    desk.castShadow = true;
    desk.receiveShadow = true;
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.18, 2.1)), brightSteelMat);
    deskTop.position.set(0, 1.42, 21.5);
    poppyGroup.add(desk, deskTop);
    poppyObstacles.push({ x: -2.0, z: 21.5, r: 1.5 }, { x: 2.0, z: 21.5, r: 1.5 });

    // 2. MAKE-A-FRIEND CONVEYOR ASSEMBLY BAY (West Wing)
    const convMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.conveyorBeltAlbedo,
        roughness: 0.62,
        metalness: 0.3,
      }),
    );
    const beltBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.9, 14.5)), darkSteelMat);
    beltBase.position.set(-28.5, 0.45, 10);
    beltBase.castShadow = true;
    beltBase.receiveShadow = true;
    const beltTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 14.2)), convMat);
    beltTop.rotation.x = -Math.PI / 2;
    beltTop.position.set(-28.5, 0.92, 10);
    conveyorBelts.push(beltTop);
    poppyGroup.add(beltBase, beltTop);
    for (const cz of [4.5, 10, 15.5]) {
      poppyObstacles.push({ x: -28.5, z: cz, r: 2.1 });
    }

    // Robotic Assembly Gantry Arch over the conveyor
    const archMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.55 }));
    for (const az of [5, 15]) {
      const p1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 5.2, 0.6)), archMat);
      p1.position.set(-30.8, 2.6, az);
      p1.castShadow = true;
      const p2 = p1.clone();
      p2.position.x = -26.2;
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.7, 0.8)), archMat);
      beam.position.set(-28.5, 5.1, az);
      poppyGroup.add(p1, p2, beam);
    }

    // 3. GAME STATION ATRIUM (East Wing) — Iconic Colorful Playtime Pillars & GrabPack Power Panels
    const pillarColors = [0xec4899, 0x38bdf8, 0xfacc15, 0x22c55e];
    const gsPillars: [number, number][] = [
      [27, 17],
      [27, 4],
      [14, 17],
      [14, 4],
    ];
    gsPillars.forEach(([px, pz], idx) => {
      const pMat = trackMat(new THREE.MeshStandardMaterial({ color: pillarColors[idx], roughness: 0.36, metalness: 0.14 }));
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.95, 5.6, 12)), pMat);
      col.position.set(px, 2.8, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.4, 12)), darkSteelMat);
      cap.position.set(px, 0.2, pz);
      poppyGroup.add(col, cap);
      poppyObstacles.push({ x: px, z: pz, r: 1.25 });
    });

    // 4. TOY STORAGE WAREHOUSE CRATES (Northwest Wing)
    const crateMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.toyCrateAlbedo,
        roughness: 0.74,
        metalness: 0.06,
      }),
    );
    const crateSpots: [number, number, number, number][] = [
      [-28, -14, 3.0, 0.12],
      [-28, -23, 3.0, -0.08],
      [-22, -26, 2.8, 0.2],
      [-14, -22, 2.6, -0.15],
    ];
    crateSpots.forEach(([cx, cz, sz, rot]) => {
      const c1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz, sz, sz)), crateMat);
      c1.position.set(cx, sz / 2, cz);
      c1.rotation.y = rot;
      c1.castShadow = true;
      c1.receiveShadow = true;
      poppyGroup.add(c1);
      // Stacked top crate for vertical factory warehouse depth
      const c2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz * 0.74, sz * 0.74, sz * 0.74)), crateMat);
      c2.position.set(cx + 0.15, sz + sz * 0.37, cz - 0.1);
      c2.rotation.y = -rot * 1.4;
      c2.castShadow = true;
      poppyGroup.add(c2);
      poppyObstacles.push({ x: cx, z: cz, r: sz * 0.65 });
    });

    // 5. PLAYCARE SPIDER ATRIUM ARCHES (Northeast Wing)
    const playcareMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.38 }));
    const playcareCyanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.38 }));
    for (const [px, pz] of [
      [27, -14],
      [27, -24],
    ]) {
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 5.2, 2.6)), playcareMat);
      tower.position.set(px, 2.6, pz);
      tower.castShadow = true;
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.22, 8, 20)), playcareCyanMat);
      ring.position.set(px, 4.4, pz);
      ring.rotation.x = Math.PI / 2;
      poppyGroup.add(tower, ring);
      poppyObstacles.push({ x: px, z: pz, r: 1.7 });
    }

    // 6. RED SMOKE INDUSTRIAL VENTS (Center-North)
    const smokeGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const smokeDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(7.8, 32)), smokeGlowMat);
    smokeDisc.rotation.x = -Math.PI / 2;
    smokeDisc.position.set(0, 0.035, -9.5);
    poppyGroup.add(smokeDisc);
    redSmokeMeshes.push(smokeDisc);

    for (const sx of [-7.8, 7.8]) {
      const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.1, 3.6, 12)), darkSteelMat);
      vent.position.set(sx, 1.8, -9.5);
      vent.castShadow = true;
      const pipeGlow = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 12)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: new THREE.Color(0xe11d48),
            emissiveIntensity: 2.0,
          }),
        ),
      );
      pipeGlow.position.set(sx, 3.7, -9.5);
      poppyGroup.add(vent, pipeGlow);
      beaconLights.push(pipeGlow);
      poppyObstacles.push({ x: sx, z: -9.5, r: 1.3 });
    }

    // 7. LAB 1006 CONTAINMENT CORE (North Boss Arena for THE PROTOTYPE!)
    const labFloor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(9.6, 36)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1b1e28,
          roughness: 0.42,
          metalness: 0.72,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.position.set(0, 0.03, -25.5);
    labFloor.receiveShadow = true;
    const labRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(9.2, 9.8, 36)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      ),
    );
    labRing.rotation.x = -Math.PI / 2;
    labRing.position.set(0, 0.04, -25.5);
    poppyGroup.add(labFloor, labRing);

    for (const sx of [-9.5, 9.5]) {
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 6.0, 1.3)), darkSteelMat);
      pylon.position.set(sx, 3.0, -25.5);
      pylon.castShadow = true;
      const alarm = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.42, 10, 10)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xff2a44,
            emissive: new THREE.Color(0xef4444),
            emissiveIntensity: 2.6,
          }),
        ),
      );
      alarm.position.set(sx, 6.2, -25.5);
      poppyGroup.add(pylon, alarm);
      flickerLamps.push(alarm);
      poppyObstacles.push({ x: sx, z: -25.5, r: 1.1 });
    }

    // Soft Industrial Overhead Light Pools across every Factory Wing
    addLightPool(poppyGroup, 0, 15, 16, 0xfff3d1, 0.58);
    addLightPool(poppyGroup, -20, 10, 15, 0xfde68a, 0.48);
    addLightPool(poppyGroup, 20, 10, 15, 0x7dd3fc, 0.5);
    addLightPool(poppyGroup, -20, -16, 15, 0x93c5fd, 0.44);
    addLightPool(poppyGroup, 20, -16, 15, 0xf9a8d4, 0.48);
    addLightPool(poppyGroup, 0, -25, 18, 0xfca5a5, 0.55);
  }

  // =========================================================================
  // MAP 2: FIVE NIGHTS AT FREDDY'S — FREDDY FAZBEAR'S FAMILY DINER
  // =========================================================================
  {
    // Iconic Glossy Black & White Checkered Pizzeria Floor (512px PBR!)
    const dinerFloorMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.dinerCheckeredAlbedo,
        bumpMap: textures.dinerCheckeredBump,
        bumpScale: 0.025,
        roughnessMap: textures.dinerCheckeredRoughness,
        roughness: 0.42,
        metalness: 0.06,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
      }),
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, 2, fullSize)), dinerFloorMat);
    floor.position.y = -1;
    floor.receiveShadow = true;
    fnafGroup.add(floor);

    // Iconic Freddy's Pizzeria Walls (Red & Checkered Stripe Wallpaper + Dark Wood Wainscoting)
    const dWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.dinerWallAlbedo,
        bumpMap: textures.dinerWallBump,
        bumpScale: 0.03,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, wallH, 1.2)), dWallMat);
    nWall.position.set(0, wallH / 2, -worldHalfSize - 0.5);
    nWall.receiveShadow = true;
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, wallH, fullSize)), dWallMat);
    wWall.position.set(-worldHalfSize - 0.5, wallH / 2, 0);
    wWall.receiveShadow = true;
    const sWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullSize, 0.72, 0.8)), warmWoodMat);
    sWall.position.set(0, 0.36, worldHalfSize + 0.5);
    const eWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.72, fullSize)), warmWoodMat);
    eWall.position.set(worldHalfSize + 0.5, 0.36, 0);
    fnafGroup.add(nWall, wWall, sWall, eWall);

    // Authentic Diner Wall Signage
    addWallSign(fnafGroup, textures.dinerSigns.freddys, 0, 5.1, -worldHalfSize + 0.3, 0, 9.5, 2.5);
    addWallSign(fnafGroup, textures.dinerSigns.piratecove, -21, 4.6, -worldHalfSize + 0.3, 0, 6.4, 2.0);
    addWallSign(fnafGroup, textures.dinerSigns.saferoom, 22, 4.6, -worldHalfSize + 0.3, 0, 6.4, 2.0);
    addWallSign(fnafGroup, textures.dinerSigns.arcade, -worldHalfSize + 0.3, 4.4, 12, Math.PI / 2, 6.8, 2.1);

    // 1. ELEVATED MAIN SHOW STAGE (North-Center — Freddy Fazbear's Stage!)
    const stageWoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.stageWoodAlbedo,
        roughness: 0.45,
        metalness: 0.08,
      }),
    );
    const curtainMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.dinerCurtainAlbedo,
        roughness: 0.85,
        metalness: 0.04,
      }),
    );
    const goldTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.72 }),
    );
    const stageBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.5, 0.85, 8.2)), stageWoodMat);
    stageBase.position.set(0, 0.425, -28.5);
    stageBase.receiveShadow = true;
    stageBase.castShadow = true;
    const stageLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.8, 0.16, 0.25)), goldTrimMat);
    stageLip.position.set(0, 0.86, -24.4);
    fnafGroup.add(stageBase, stageLip);

    // Deep Crimson Velvet Stage Curtains framing the Show Stage
    const backCurtain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 5.4, 0.45)), curtainMat);
    backCurtain.position.set(0, 3.55, -32.4);
    const sideCurtL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 5.4, 1.2)), curtainMat);
    sideCurtL.position.set(-6.8, 3.55, -25.2);
    sideCurtL.castShadow = true;
    const sideCurtR = sideCurtL.clone();
    sideCurtR.position.x = 6.8;
    const speakerL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 3.2, 1.6)), darkSteelMat);
    speakerL.position.set(-9.4, 1.6, -27.5);
    speakerL.castShadow = true;
    const speakerR = speakerL.clone();
    speakerR.position.x = 9.4;
    fnafGroup.add(backCurtain, sideCurtL, sideCurtR, speakerL, speakerR);
    fnafObstacles.push(
      { x: -9.4, z: -27.5, r: 1.45 },
      { x: 9.4, z: -27.5, r: 1.45 },
      { x: -6.8, z: -25.2, r: 1.3 },
      { x: 6.8, z: -25.2, r: 1.3 },
    );

    // 2. PIRATE COVE ALCOVE (Northwest — Foxy's Starry Purple Curtain Stage!)
    const pirateMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.pirateCurtainAlbedo,
        roughness: 0.82,
      }),
    );
    const coveStage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.4, 0.65, 18, 1, false, 0, Math.PI)), stageWoodMat);
    coveStage.position.set(-22, 0.325, -25);
    coveStage.receiveShadow = true;
    const coveCurtL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 5.2, 0.7)), pirateMat);
    coveCurtL.position.set(-25.8, 2.9, -25.5);
    coveCurtL.rotation.y = 0.25;
    coveCurtL.castShadow = true;
    const coveCurtR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 5.2, 0.7)), pirateMat);
    coveCurtR.position.set(-18.2, 2.9, -25.5);
    coveCurtR.rotation.y = -0.25;
    coveCurtR.castShadow = true;
    const coveBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 5.2, 0.6)), pirateMat);
    coveBack.position.set(-22, 2.9, -29.8);
    fnafGroup.add(coveStage, coveCurtL, coveCurtR, coveBack);
    fnafObstacles.push(
      { x: -25.8, z: -25.5, r: 1.5 },
      { x: -18.2, z: -25.5, r: 1.5 },
    );

    // 3. MAIN DINING HALL PARTY TABLES (Wide Navigable Aisles, White Tablecloths, Party Hats & Pizza Boxes!)
    const clothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.78 }));
    const pizzaBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.68 }));
    const hatColors = [0xec4899, 0x38bdf8, 0xfacc15, 0xa855f7];

    const tableCoords: [number, number][] = [
      [11, 16],
      [23, 16],
      [11, 2],
      [23, 2],
    ];
    tableCoords.forEach(([tx, tz], idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 1.0, 2.1)), warmWoodMat);
      base.position.y = 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.32, 2.28)), clothMat);
      cloth.position.y = 1.02;
      cloth.castShadow = true;
      // Red/white checkered runner strip down center of table
      const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.65, 0.34, 0.52)), curtainMat);
      runner.position.y = 1.03;
      // Pizza box & colorful party hats on top
      const pbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.95)), pizzaBoxMat);
      pbox.position.set(-0.9, 1.25, 0.1);
      pbox.rotation.y = 0.25;
      const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: hatColors[idx % hatColors.length], roughness: 0.45 }));
      const hat1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.42, 8)), hatMat);
      hat1.position.set(1.1, 1.4, -0.3);
      const hat2 = hat1.clone();
      hat2.position.set(0.4, 1.4, 0.35);

      tg.add(base, cloth, runner, pbox, hat1, hat2);
      fnafGroup.add(tg);
      fnafObstacles.push({ x: tx - 1.1, z: tz, r: 1.3 }, { x: tx + 1.1, z: tz, r: 1.3 });
    });

    // 4. FAZBEAR ARCADE CORNER (West Wing — Glowing Retro Cabinets!)
    const arcScreenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.arcadeScreenAlbedo,
        emissiveMap: textures.arcadeScreenAlbedo,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    const arcColors = [0x1d4ed8, 0x9333ea, 0xbe123c, 0x0f766e];
    for (let i = 0; i < 4; i++) {
      const az = 3 + i * 4.4;
      const cab = new THREE.Group();
      cab.position.set(-30.5, 0, az);
      cab.rotation.y = Math.PI / 2;
      const cabMat = trackMat(new THREE.MeshStandardMaterial({ color: arcColors[i], roughness: 0.38, metalness: 0.22 }));
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 3.1, 1.6)), cabMat);
      body.position.y = 1.55;
      body.castShadow = true;
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.3, 1.1)), arcScreenMat);
      screen.position.set(0, 2.05, 0.82);
      const marquee = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.65, 0.42, 0.2)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.6,
          }),
        ),
      );
      marquee.position.set(0, 2.95, 0.78);
      cab.add(body, screen, marquee);
      fnafGroup.add(cab);
      fnafObstacles.push({ x: -30.5, z: az, r: 1.35 });
    }

    // 5. NIGHT GUARD SECURITY OFFICE DESK (South-West Entry Area)
    const secDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.2, 2.0)), darkSteelMat);
    secDesk.position.set(-14, 0.6, 26.5);
    secDesk.castShadow = true;
    const monMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.securityMonitorAlbedo,
        emissiveMap: textures.securityMonitorAlbedo,
        emissive: new THREE.Color(0x4ade80),
        emissiveIntensity: 1.15,
      }),
    );
    for (const mx of [-15.4, -14.0, -12.6]) {
      const crt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.88, 0.85)), darkSteelMat);
      crt.position.set(mx, 1.64, 26.5);
      const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.68)), monMat);
      scr.position.set(mx, 1.64, 26.06);
      scr.rotation.y = Math.PI;
      fnafGroup.add(crt, scr);
    }
    fnafGroup.add(secDesk);
    fnafObstacles.push({ x: -15.4, z: 26.5, r: 1.45 }, { x: -12.6, z: 26.5, r: 1.45 });

    // 6. BACKROOM SAFE ROOM (Northeast Boss Arena for SPRINGTRAP!)
    const safeFloor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(8.8, 32)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x202418,
          roughness: 0.78,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    safeFloor.rotation.x = -Math.PI / 2;
    safeFloor.position.set(22, 0.03, -21);
    safeFloor.receiveShadow = true;
    const safeRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(8.4, 8.95, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x84cc16,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      ),
    );
    safeRing.rotation.x = -Math.PI / 2;
    safeRing.position.set(22, 0.04, -21);
    fnafGroup.add(safeFloor, safeRing);

    // Heavy steel blast-door posts framing the Safe Room entrance
    for (const [px, pz] of [
      [15, -28],
      [29, -28],
    ]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 5.8, 1.4)), darkSteelMat);
      post.position.set(px, 2.9, pz);
      post.castShadow = true;
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.38, 10, 10)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xbef264,
            emissive: new THREE.Color(0x84cc16),
            emissiveIntensity: 2.4,
          }),
        ),
      );
      bulb.position.set(px, 6.0, pz);
      fnafGroup.add(post, bulb);
      flickerLamps.push(bulb);
      fnafObstacles.push({ x: px, z: pz, r: 1.1 });
    }

    // Warm Pizzeria Overhead Spotlights & Stage Pools
    addLightPool(fnafGroup, 0, -24, 18, 0xfef08a, 0.68); // Show Stage spotlight
    addLightPool(fnafGroup, -22, -20, 14, 0xd8b4fe, 0.56); // Pirate Cove purple glow
    addLightPool(fnafGroup, 17, 9, 18, 0xffd89b, 0.52); // Dining Hall warm light
    addLightPool(fnafGroup, -21, 10, 15, 0x93c5fd, 0.5); // Arcade neon glow
    addLightPool(fnafGroup, 22, -21, 16, 0xbef264, 0.52); // Springtrap Safe Room eerie glow
    addLightPool(fnafGroup, 0, 22, 16, 0xfff3d1, 0.45); // Entrance light

    // Basement Power Hatch (South entry emerging straight from the Underground Power Tunnel!)
    const fnafHatchMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 1.25,
        roughness: 0.3,
        metalness: 0.7,
      }),
    );
    const fnafHatchFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.24, 4.2)), darkSteelMat);
    fnafHatchFrame.position.set(0, 0.12, 28.5);
    const fnafHatchGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 3.0)), fnafHatchMat);
    fnafHatchGlow.rotation.x = -Math.PI / 2;
    fnafHatchGlow.position.set(0, 0.25, 28.5);
    fnafGroup.add(fnafHatchFrame, fnafHatchGlow);
  }

  // =========================================================================
  // HIGH-VOLTAGE YELLOW POWER CABLES (Visually connect Factory -> Tunnel -> Diner!)
  // =========================================================================
  const powerCableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.35,
      roughness: 0.28,
      metalness: 0.4,
    }),
  );

  const addPowerCableRun = (parent: THREE.Group, points: [number, number][]) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const seg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, len, 8)), powerCableMat);
      seg.position.set((x1 + x2) * 0.5, 0.16, (z1 + z2) * 0.5);
      seg.rotation.z = Math.PI / 2;
      seg.rotation.y = -Math.atan2(dz, dx);
      parent.add(seg);
    }
  };

  // Factory cable run: Reception -> Assembly -> Game Station -> Lab 1006 -> North Tunnel Hatch!
  addPowerCableRun(poppyGroup, [
    [0, 31],
    [0, 12],
    [-14, 12],
    [0, 4],
    [14, 10],
    [0, -4],
    [0, -31],
  ]);
  // North Sub-Level Tunnel Hatch inside Lab 1006
  const labHatchFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.3, 4.2)), darkSteelMat);
  labHatchFrame.position.set(0, 0.15, -31.5);
  const labHatchGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.0, 3.0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xf97316),
        emissiveIntensity: 1.6,
      }),
    ),
  );
  labHatchGlow.rotation.x = -Math.PI / 2;
  labHatchGlow.position.set(0, 0.31, -31.5);
  poppyGroup.add(labHatchFrame, labHatchGlow);

  // Diner cable run: South Basement Hatch -> Dining Hall -> Stage -> Springtrap's Safe Room Core!
  addPowerCableRun(fnafGroup, [
    [0, 28.5],
    [6, 15],
    [-12, 10],
    [-15, -8],
    [0, -11],
    [14, -15],
    [22, -21],
  ]);

  // =========================================================================
  // MAP 2 (BRIDGE ACT): SECRET UNDERGROUND POWER TUNNEL (`tunnel`)
  // Isometric Cutaway Design: Full West & North walls, LOW open East & South curbs
  // so the camera at (+18, +16.5, +18) NEVER has any wall blocking the player!
  // =========================================================================
  const speedPadMeshes: THREE.Mesh[] = [];
  const floorArrowMeshes: THREE.Mesh[] = [];
  const surgeWallGroup = new THREE.Group();
  surgeWallGroup.visible = false;
  let surgeWallCoreMat: THREE.MeshBasicMaterial | null = null;

  {
    const tunnelFloor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(22, 72)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.factoryConcreteAlbedo,
          bumpMap: textures.factoryConcreteBump,
          bumpScale: 0.04,
          roughnessMap: textures.factoryConcreteRoughness,
          roughness: 0.76,
          metalness: 0.16,
          color: 0x8b95a5,
        }),
      ),
    );
    tunnelFloor.rotation.x = -Math.PI / 2;
    tunnelFloor.receiveShadow = true;
    tunnelGroup.add(tunnelFloor);

    // Center glowing running track strip so path direction is unmistakable
    const trackStrip = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.8, 62)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.55,
          metalness: 0.25,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    trackStrip.rotation.x = -Math.PI / 2;
    trackStrip.position.set(0, 0.015, 0);
    tunnelGroup.add(trackStrip);

    const tunnelWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.factoryWallAlbedo,
        roughness: 0.76,
        metalness: 0.22,
        color: 0x475569,
      }),
    );

    // West (-X) & North (-Z) full height; East (+X) & South (+Z) LOW cutaway curbs (0.65m)!
    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 5.6, 72)), tunnelWallMat);
    leftWall.position.set(-10.8, 2.8, 0);
    leftWall.receiveShadow = true;
    const northWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(23, 5.6, 1.8)), tunnelWallMat);
    northWall.position.set(0, 2.8, -34.5);
    northWall.receiveShadow = true;

    const rightCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.65, 72)), darkSteelMat);
    rightCurb.position.set(10.4, 0.325, 0);
    const rightRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.16, 70)), powerCableMat);
    rightRail.position.set(9.85, 0.7, 0);

    const southCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 0.65, 1.2)), darkSteelMat);
    southCurb.position.set(0, 0.325, 34.5);
    tunnelGroup.add(leftWall, northWall, rightCurb, rightRail, southCurb);

    // Industrial Steel Ribs & Warm Sconces cleanly mounted ONLY on the West Wall (zero sightline occlusion!)
    for (let z = -30; z <= 30; z += 7.5) {
      const colL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 5.5, 1.0)), darkSteelMat);
      colL.position.set(-9.6, 2.75, z);
      colL.castShadow = true;

      const nearDiner = z < -15;
      const lamp = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.38, 10, 10)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: nearDiner ? 0xfef08a : 0xf97316,
            emissive: new THREE.Color(nearDiner ? 0xf59e0b : 0xef4444),
            emissiveIntensity: 2.4,
          }),
        ),
      );
      lamp.position.set(-8.9, 4.3, z);
      flickerLamps.push(lamp);

      tunnelGroup.add(colL, lamp);
    }

    // Glowing High-Voltage Yellow Conduits running along West wall & floor edges toward the Golden Exit!
    const westPipe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 68, 10)),
      powerCableMat,
    );
    westPipe.rotation.x = Math.PI / 2;
    westPipe.position.set(-9.1, 1.9, 0);
    tunnelGroup.add(westPipe);

    for (const fx of [-3.6, 3.6]) {
      const floorRail = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 64, 8)),
        powerCableMat,
      );
      floorRail.rotation.x = Math.PI / 2;
      floorRail.position.set(fx, 0.12, 0);
      tunnelGroup.add(floorRail);
    }

    // Giant Glowing Animated Floor Arrows pointing straight toward the Golden Exit (-Z)!
    for (const az of [25, 17, 6, -2, -14, -22]) {
      const arrowMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: az < -12 ? 0xffc857 : 0x38bdf8,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      const arrowMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.55, 2.5, 3)), arrowMat);
      arrowMesh.rotation.x = -Math.PI / 2;
      arrowMesh.position.set(0, 0.06, az);
      tunnelGroup.add(arrowMesh);
      floorArrowMeshes.push(arrowMesh);
    }

    // Visual power cables directly linking Switch 1 -> Gate 1 & Switch 2 -> Gate 2!
    addPowerCableRun(tunnelGroup, [
      [-3.2, 13.5],
      [-3.2, 9.5],
      [0, 9.5],
    ]);
    addPowerCableRun(tunnelGroup, [
      [3.4, -7.5],
      [3.4, -11.5],
      [0, -11.5],
    ]);

    // 3 Glowing Cyan Speed-Boost Floor Pads along the tunnel!
    const speedPadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 2.0,
        roughness: 0.2,
      }),
    );
    const chevronMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    for (const pad of tunnelSpeedPads) {
      const padBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.14, 3.8)), speedPadMat);
      padBase.position.set(pad.x, 0.07, pad.z);
      const chevron = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.25, 2.0, 3)), chevronMat);
      chevron.rotation.x = -Math.PI / 2;
      chevron.position.set(pad.x, 0.18, pad.z);
      tunnelGroup.add(padBase, chevron);
      speedPadMeshes.push(padBase);
    }

    // North Exit: Giant Glowing Golden Fazbear Star Portal into Freddy Fazbear's Diner!
    const exitFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.2, 5.4, 1.2)), darkSteelMat);
    exitFrame.position.set(0, 2.7, -32.2);
    const exitGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8.2, 4.4)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: new THREE.Color(0xf59e0b),
          emissiveIntensity: 2.5,
        }),
      ),
    );
    exitGlow.position.set(0, 2.4, -31.5);
    const exitPad = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(4.2, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffc857,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      ),
    );
    exitPad.rotation.x = -Math.PI / 2;
    exitPad.position.set(0, 0.05, -28.0);
    const fazStar = new THREE.Mesh(
      trackGeo(createExtrudedStar(1.4, 0.62, 0.25)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffc857,
          emissive: new THREE.Color(0xf59e0b),
          emissiveIntensity: 1.9,
          metalness: 0.7,
          roughness: 0.2,
        }),
      ),
    );
    fazStar.position.set(0, 4.9, -31.1);
    tunnelGroup.add(exitFrame, exitGlow, exitPad, fazStar);

    addLightPool(tunnelGroup, 0, 21, 14, 0x38bdf8, 0.58);
    addLightPool(tunnelGroup, 0, 0, 14, 0xf97316, 0.55);
    addLightPool(tunnelGroup, 0, -18, 14, 0x38bdf8, 0.58);
    addLightPool(tunnelGroup, 0, -28, 18, 0xfef08a, 0.85);

    // Low-Profile Semi-Transparent Red Plasma Wave chasing behind Ahmed (NEVER hides the player!)
    surgeWallCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const surgeWallPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.8, 2.2)), surgeWallCoreMat);
    surgeWallPlane.position.y = 1.1;
    const surgeFloorGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(18.8, 3.2)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      ),
    );
    surgeFloorGlow.rotation.x = -Math.PI / 2;
    surgeFloorGlow.position.set(0, 0.05, 1.4);
    const surgeTopBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(18.8, 0.28, 0.28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff9e44,
          emissive: new THREE.Color(0xef4444),
          emissiveIntensity: 2.8,
        }),
      ),
    );
    surgeTopBar.position.y = 2.2;
    surgeWallGroup.add(surgeWallPlane, surgeFloorGlow, surgeTopBar);
    tunnelGroup.add(surgeWallGroup);
  }

  // =========================================================================
  // INTERACTIVE 3D CIRCUIT SWITCH & LOW-PROFILE SEMI-TRANSPARENT LASER GATE
  // =========================================================================
  const switchGroup = new THREE.Group();
  switchGroup.visible = false;
  const switchPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 2.1,
      roughness: 0.2,
      metalness: 0.45,
    }),
  );
  const switchPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.95, 0.24, 8)), switchPadMat);
  switchPad.position.y = 0.12;
  const switchRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const switchRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.0, 2.55, 28)), switchRingMat);
  switchRing.rotation.x = -Math.PI / 2;
  switchRing.position.y = 0.06;

  const consolePost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.65, 0.55)), darkSteelMat);
  consolePost.position.set(-1.95, 0.825, 0);
  consolePost.castShadow = true;
  const switchLeverPivot = new THREE.Group();
  switchLeverPivot.position.set(-1.95, 1.5, 0);
  const leverStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8)), brightSteelMat);
  leverStick.position.y = 0.4;
  const leverKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 10)), switchPadMat);
  leverKnob.position.y = 0.8;
  switchLeverPivot.add(leverStick, leverKnob);
  switchLeverPivot.rotation.z = -0.55;
  switchGroup.add(switchPad, switchRing, consolePost, switchLeverPivot);
  group.add(switchGroup);

  // Sleek Low-Profile Laser Security Barrier (NEVER blocks camera view of Ahmed or enemies!)
  const blastDoorGroup = new THREE.Group();
  blastDoorGroup.visible = false;
  const doorPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 2.4, 0.85)), darkSteelMat);
  doorPostL.position.set(-4.1, 1.2, 0);
  const doorPostR = doorPostL.clone();
  doorPostR.position.x = 4.1;
  const doorStatusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 2.5,
    }),
  );
  const doorBeaconL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 10)), doorStatusMat);
  doorBeaconL.position.set(-4.1, 2.55, 0);
  const doorBeaconR = doorBeaconL.clone();
  doorBeaconR.position.x = 4.1;

  const laserCurtainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const laserBeamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff6b81,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 2.4,
      transparent: true,
      opacity: 0.88,
    }),
  );

  const doorLeafL = new THREE.Group();
  const curtainL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 2.15)), laserCurtainMat);
  curtainL.position.y = 1.12;
  const beamL1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamL1.position.y = 0.6;
  const beamL2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamL2.position.y = 1.3;
  const beamL3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamL3.position.y = 2.0;
  doorLeafL.add(curtainL, beamL1, beamL2, beamL3);
  doorLeafL.position.x = -1.9;

  const doorLeafR = new THREE.Group();
  const curtainR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 2.15)), laserCurtainMat);
  curtainR.position.y = 1.12;
  const beamR1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamR1.position.y = 0.6;
  const beamR2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamR2.position.y = 1.3;
  const beamR3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), laserBeamMat);
  beamR3.position.y = 2.0;
  doorLeafR.add(curtainR, beamR1, beamR2, beamR3);
  doorLeafR.position.x = 1.9;

  blastDoorGroup.add(doorPostL, doorPostR, doorBeaconL, doorBeaconR, doorLeafL, doorLeafR);
  group.add(blastDoorGroup);

  // Sweeping Chase Hazard Beam (Mommy Long Legs Playcare Override / Foxy Pirate Cove Sprint)
  const chaseBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const chaseBeamMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.55, 1.0)), chaseBeamMat);
  chaseBeamMesh.visible = false;
  group.add(chaseBeamMesh);

  let activeSwitchDoor: SwitchDoorConfig | null = null;
  let doorTargetOpen = 0; // 0 = closed, 1 = open
  let doorOpenAmount = 0;

  const configureSwitchAndDoor = (cfg: SwitchDoorConfig | null) => {
    activeSwitchDoor = cfg;
    doorTargetOpen = 0;
    doorOpenAmount = 0;
    if (!cfg) {
      switchGroup.visible = false;
      blastDoorGroup.visible = false;
      return;
    }
    switchGroup.visible = true;
    switchGroup.position.set(cfg.switchX, 0, cfg.switchZ);
    switchLeverPivot.rotation.z = -0.55;
    const col = new THREE.Color(cfg.accentColor);
    switchPadMat.color.copy(col);
    switchPadMat.emissive.copy(col);
    switchRingMat.color.copy(col);

    blastDoorGroup.visible = true;
    blastDoorGroup.position.set(cfg.doorX, 0, cfg.doorZ);
    blastDoorGroup.rotation.y = cfg.doorRotY;
    const widthScale = (cfg.doorWidth ?? 8.2) / 8.2;
    blastDoorGroup.scale.set(widthScale, 1, 1);
    doorLeafL.position.x = -1.9;
    doorLeafR.position.x = 1.9;
    doorLeafL.visible = true;
    doorLeafR.visible = true;
    doorStatusMat.color.setHex(0xef4444);
    doorStatusMat.emissive.setHex(0xef4444);
    laserCurtainMat.color.setHex(0xef4444);
    laserCurtainMat.opacity = 0.34;
    laserBeamMat.color.setHex(0xff6b81);
    laserBeamMat.emissive.setHex(0xef4444);
    laserBeamMat.opacity = 0.88;
  };

  const triggerDoorOpen = () => {
    doorTargetOpen = 1;
    switchPadMat.color.setHex(0x4ee2c0);
    switchPadMat.emissive.setHex(0x4ee2c0);
    switchRingMat.color.setHex(0x4ee2c0);
    doorStatusMat.color.setHex(0x4ee2c0);
    doorStatusMat.emissive.setHex(0x4ee2c0);
    laserCurtainMat.color.setHex(0x4ee2c0);
    laserBeamMat.color.setHex(0x4ee2c0);
    laserBeamMat.emissive.setHex(0x4ee2c0);
  };

  const getDoorCollisionBlockers = (): { x: number; z: number; r: number }[] => {
    if (!activeSwitchDoor || !blastDoorGroup.visible || doorOpenAmount > 0.45) return [];
    const { doorX, doorZ, doorRotY } = activeSwitchDoor;
    const width = activeSwitchDoor.doorWidth ?? 8.2;
    const halfSpan = width * 0.46;
    const cos = Math.cos(doorRotY);
    const sin = Math.sin(doorRotY);
    const blockers: { x: number; z: number; r: number }[] = [];
    const count = Math.max(3, Math.ceil(width / 2.2));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const offset = t * halfSpan;
      blockers.push({
        x: doorX + cos * offset,
        z: doorZ - sin * offset,
        r: 1.25,
      });
    }
    return blockers;
  };

  const setSurgeWallZ = (z: number, visible: boolean) => {
    surgeWallGroup.visible = visible;
    surgeWallGroup.position.set(0, 0, z);
  };

  const setChaseBeam = (
    visible: boolean,
    x = 0,
    z = 0,
    rotY = 0,
    length = 14,
    colorHex = '#ec4899',
  ) => {
    chaseBeamMesh.visible = visible;
    if (!visible) return;
    chaseBeamMesh.position.set(x, 1.05, z);
    chaseBeamMesh.rotation.y = rotY;
    chaseBeamMesh.scale.set(1, 1, length);
    chaseBeamMat.color.set(colorHex);
  };

  const updateInteractiveProps = (dt: number, elapsed: number) => {
    if (activeSwitchDoor && blastDoorGroup.visible) {
      doorOpenAmount = THREE.MathUtils.damp(doorOpenAmount, doorTargetOpen, 8.5, dt);
      const slide = doorOpenAmount * 3.8;
      doorLeafL.position.x = -1.9 - slide;
      doorLeafR.position.x = 1.9 + slide;
      laserCurtainMat.opacity = Math.max(0, (1 - doorOpenAmount) * 0.34);
      laserBeamMat.opacity = Math.max(0, (1 - doorOpenAmount) * 0.88);
      if (doorOpenAmount > 0.92) {
        doorLeafL.visible = false;
        doorLeafR.visible = false;
      }
      const targetLever = doorTargetOpen > 0.5 ? 0.55 : -0.55;
      switchLeverPivot.rotation.z = THREE.MathUtils.damp(switchLeverPivot.rotation.z, targetLever, 12, dt);

      const ringPulse = 1 + Math.sin(elapsed * 6) * 0.12;
      switchRing.scale.set(ringPulse, ringPulse, 1);
    }

    if (tunnelGroup.visible) {
      speedPadMeshes.forEach((m, idx) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 1.55 + Math.sin(elapsed * 7 + idx * 1.6) * 0.55;
      });
      // Animate glowing floor arrows rippling forward toward the Golden Exit!
      floorArrowMeshes.forEach((arrow, idx) => {
        const mat = arrow.material as THREE.MeshBasicMaterial;
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.2 - idx * 0.9);
        mat.opacity = 0.35 + wave * 0.6;
        const sc = 0.94 + wave * 0.14;
        arrow.scale.set(sc, sc, sc);
      });
      if (surgeWallGroup.visible && surgeWallCoreMat) {
        surgeWallCoreMat.opacity = 0.38 + Math.sin(elapsed * 14) * 0.12;
      }
    }
  };

  // =========================================================================
  // GLOWING 3D WAYFINDER OBJECTIVE BEACON (Guides player to the next room!)
  // =========================================================================
  const objectiveBeacon = new THREE.Group();
  objectiveBeacon.visible = false;

  const objRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ee2c0,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const objectiveRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.3, 2.85, 36)), objRingMat);
  objectiveRing.rotation.x = -Math.PI / 2;
  objectiveRing.position.y = 0.06;

  const innerDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.25, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x4ee2c0,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    ),
  );
  innerDisc.rotation.x = -Math.PI / 2;
  innerDisc.position.y = 0.055;

  const objArrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ee2c0,
      emissive: new THREE.Color(0x4ee2c0),
      emissiveIntensity: 1.8,
      roughness: 0.25,
    }),
  );
  const objectiveArrow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.45, 4)), objArrowMat);
  objectiveArrow.rotation.x = Math.PI;
  objectiveArrow.position.y = 3.2;

  objectiveBeacon.add(objectiveRing, innerDisc, objectiveArrow);
  group.add(objectiveBeacon);

  const setCampaignMap = (campaignId: CampaignId) => {
    poppyGroup.visible = campaignId === 'poppy';
    tunnelGroup.visible = campaignId === 'tunnel';
    fnafGroup.visible = campaignId === 'fnaf';
    for (const [id, set] of Object.entries(levelSets)) set.group.visible = campaignId === id;
    surgeWallGroup.visible = false;
    chaseBeamMesh.visible = false;
    obstacles.length = 0;
    const src =
      campaignId === 'poppy'
        ? poppyObstacles
        : campaignId === 'tunnel'
          ? tunnelObstacles
          : (levelSets[campaignId]?.obstacles ?? fnafObstacles);
    for (const o of src) obstacles.push(o);
  };

  const setObjectiveBeacon = (x: number, z: number, visible: boolean, colorHex = '#4ee2c0') => {
    objectiveBeacon.visible = visible;
    objectiveBeacon.position.set(x, 0, z);
    const col = new THREE.Color(colorHex);
    objRingMat.color.copy(col);
    (innerDisc.material as THREE.MeshBasicMaterial).color.copy(col);
    objArrowMat.color.copy(col);
    objArrowMat.emissive.copy(col);
  };

  // Default to Poppy Playtime Factory on initial load
  setCampaignMap('poppy');

  return {
    group,
    flickerLamps,
    beaconLights,
    redSmokeMeshes,
    conveyorBelts,
    objectiveBeacon,
    objectiveRing,
    objectiveArrow,
    obstacles,
    tunnelSpeedPads,
    wetFloors: Object.values(levelSets).map((set) => set.floor),
    setCampaignMap,
    setObjectiveBeacon,
    configureSwitchAndDoor,
    triggerDoorOpen,
    setSurgeWallZ,
    setChaseBeam,
    getDoorCollisionBlockers,
    updateInteractiveProps: (dt, elapsed) => {
      updateInteractiveProps(dt, elapsed);
      for (const set of Object.values(levelSets)) if (set.group.visible) set.update(dt, elapsed);
    },
    dispose: () => {
      for (const set of Object.values(levelSets)) set.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
