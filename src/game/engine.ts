import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { synthAudio } from './audio';
import { createHeroRig, HeroRig } from './models';
import { createEnemyRig, EnemyKind, EnemyRig } from './monsters';
import { createProceduralTextureSet, ProceduralTextureSet } from './textures';
import {
  BossHudInfo,
  CATNAP_PORTRAIT_URL,
  CITY_BLOCK_NAMES,
  FloatingCallout,
  FREDDY_PORTRAIT_URL,
  GamePhase,
  getComboTier,
  HeroCustomization,
  HudSnapshot,
  HUGGY_PORTRAIT_URL,
  INITIAL_UPGRADE_LEVELS,
  KISSY_PORTRAIT_URL,
  LEVEL_CATALOG,
  LightingPreset,
  MinimapBlip,
  MOMMY_PORTRAIT_URL,
  MonsterSpeechBubble,
  POWERUP_CATALOG,
  PowerupType,
  UPGRADE_CATALOG,
  UpgradeId,
  VICTORY_LEVEL,
} from './types';
import { CityWorldDecor, createCityStreetsWorld, createPowerupMesh } from './world';

// Pre-allocated math helpers (zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _targetBg = new THREE.Color();

// Isometric screen-aligned directions (camera sits along +X, +Y, +Z)
const ISO_UP = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);
const ISO_RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);

const WORLD_HALF_SIZE = 36;
const HIGH_SCORE_KEY = 'cityblox_highscore_v1';
const COMPLETED_LEVELS_KEY = 'cityblox_completed_levels_v1';

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  name: string;
  bossColor: string;
  isBoss: boolean;
  rig: EnemyRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  state: 'approach' | 'windup' | 'attack' | 'recover' | 'stagger';
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  squash: number;
  attackAngle: number;
  attackSubMode: number;
  telegraphMesh: THREE.Mesh;
  telegraphFillMat: THREE.MeshBasicMaterial;
  telegraphRadius: number;
  telegraphType: 'cone' | 'circle' | 'line';
  perfectDodgeAwarded: boolean;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

interface PowerupPickup {
  id: number;
  type: PowerupType;
  x: number;
  z: number;
  age: number;
  mesh: THREE.Group;
}

interface ProjectileEntity {
  active: boolean;
  friendly: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  radius: number;
  perfectDodgeAwarded: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
}

interface CoinEntity {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  value: number;
  age: number;
  mesh: THREE.Mesh;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  color: THREE.Color;
}

interface ShockwaveSlot {
  active: boolean;
  age: number;
  maxAge: number;
  startR: number;
  endR: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

interface LightningArcSlot {
  active: boolean;
  age: number;
  maxAge: number;
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
}

interface InternalCallout {
  id: number;
  text: string;
  color: string;
  wx: number;
  wy: number;
  wz: number;
  age: number;
  maxAge: number;
  scale: number;
}

interface InternalSpeechBubble {
  id: number;
  enemyId: number;
  speaker: string;
  text: string;
  color: string;
  wx: number;
  wy: number;
  wz: number;
  age: number;
  maxAge: number;
}

const MONSTER_DIALOGUE: Record<EnemyKind, string[]> = {
  huggy: [
    'Time for a BIG hug!',
    'Come here, little hero!',
    'Hehehe... I see you!',
    'Huggy wants to squeeze you!',
  ],
  kissy: [
    'Kissy Missy is coming!',
    "Don't run away!",
    'Catch my ribbon blast!',
    "Let's play tag!",
  ],
  mommy: [
    'Time to play a game!',
    "You can't outrun my stretchy arms!",
    'Mommy sees you!',
    "Don't hide, little hero!",
  ],
  catnap: [
    'Sweet dreams, hero...',
    'Breathe in the purple mist...',
    'Time for a little nap!',
    'The night belongs to CatNap!',
  ],
  boxy: [
    'POP goes the Boxy!',
    'Surprise! Boing!',
    'Wanna see inside my box?!',
  ],
  yarnaby: [
    'Raaawr! Fluffy pounce!',
    'Catch my rainbow mane!',
    'Grrr... yarn attack!',
  ],
  freddy: [
    "Welcome to Freddy's!",
    'Har har har har!',
    'Showtime on the streets!',
    'Ready for Freddy?!',
  ],
  bonnie: [
    'Time to rock and roll!',
    'Check out this guitar slam!',
    'Too slow, hero!',
  ],
  chica: [
    "Let's eat!",
    'Want a cupcake?!',
    'Party time!',
  ],
  foxy: [
    "Yarrr! Comin' through!",
    'Ahoy, little superhero!',
    'Too fast for ya, matey!',
  ],
  zombie: ['Braaains!', 'Urrghh...!', 'Come back here!'],
  crawler: ['Skitter skitter!', 'Gotcha!', 'Hissss!'],
  wraith: ['Booo!', 'Spooky blast!', 'Oooooh!'],
  brute: ['GRRR... SMASH!', 'STOMP!', 'Outta my way!'],
};

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class SkylineSparkEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private fog: THREE.FogExp2;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private camera: THREE.OrthographicCamera;
  private textures: ProceduralTextureSet;
  private world: CityWorldDecor;
  private hero: HeroRig;
  private heroConfig: HeroCustomization;
  private envTexture: THREE.Texture | null = null;

  // Reusable combat FX meshes
  private slashArcMesh: THREE.Mesh;
  private slashArcMat: THREE.MeshBasicMaterial;
  private slashTimer = 0;
  private eyeBeamTimer = 0;

  private particleInst: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private shockwaves: ShockwaveSlot[] = [];
  private lightningArcs: LightningArcSlot[] = [];
  private projectiles: ProjectileEntity[] = [];
  private coins: CoinEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private pickups: PowerupPickup[] = [];
  private callouts: InternalCallout[] = [];
  private speechBubbles: InternalSpeechBubble[] = [];
  private monsterTalkTimer = 2.4;
  private nextEntityId = 1;

  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];

  // Game Loop & Storm Weather
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private lightningTimer = 8.5;
  private lightningFlash = 0;

  // Campaign Level, Continuous City Blocks & Wave State
  private phase: GamePhase = 'title';
  private level = 1;
  private cityBlock = 1;
  private blockCrossCooldown = 0;
  private appliedPreset: LightingPreset | null = null;
  private wave = 1;
  private endless = false;
  private completedLevels: number[] = [];
  private score = 0;
  private highScore = 0;
  private coinBank = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private comboMaxTime = 4.2;
  private upgradeLevels: Record<UpgradeId, number> = { ...INITIAL_UPGRADE_LEVELS };
  private shopOffers: UpgradeId[] = [];
  private rerollCost = 15;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private waveClearDelay = 0;
  private powerupSpawnTimer = 6.5;

  // Player Physics, Zone & Powerup State
  private px = 0;
  private pz = 2;
  private py = 0;
  private pvx = 0;
  private pvz = 0;
  private pFacing = 0.45;
  private hp = 100;
  private maxHp = 100;
  private exoShield = 0;
  private overdrive = 0;
  private invulnTimer = 0;
  private playerHitFlash = 0;
  private playerSquash = 0;
  private walkCycle = 0;
  private zoneName = 'Downtown Crossroads';
  private inHorrorZone = false;

  private activePowerup: PowerupType | null = null;
  private powerupTimer = 0;
  private powerupMaxDuration = 15;
  private exoBlasterTimer = 0;

  private attackMode: 'none' | 'light' | 'heavy' | 'nova' = 'none';
  private attackTimer = 0;
  private attackDuration = 0;
  private attackHitDone = false;
  private comboStep = 0;
  private comboResetTimer = 0;

  private heavyCooldown = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = 1;
  private hitstopTimer = 0;

  // Camera state
  private camFocus = new THREE.Vector3(0, 1.0, 0);
  private camFrustum = 10.0;
  private shakeIntensity = 0;
  private titleSpinAngle = 0;
  private customizingFocus = false;

  // Input state (Keyboard + Roblox-style iPad Virtual Thumbstick!)
  private heldKeys = new Set<string>();
  private analogX = 0;
  private analogY = 0;
  private lightBuffer = 0;
  private heavyBuffer = 0;
  private dashBuffer = 0;
  private novaBuffer = 0;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(
    container: HTMLElement,
    initialHero: HeroCustomization,
    onHudUpdate: (snapshot: HudSnapshot) => void,
  ) {
    this.container = container;
    this.heroConfig = { ...initialHero };
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.loadSavedProgress();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LEVEL_CATALOG[0].skyHex);
    this.fog = new THREE.FogExp2(LEVEL_CATALOG[0].skyHex, LEVEL_CATALOG[0].fogDensity);
    this.scene.fog = this.fog;

    // Safe PMREM environment lighting (wrapped in try/catch for iPad Safari WebKit stability)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTexture;
      pmrem.dispose();
    } catch {
      this.envTexture = null;
    }

    const aspect = (container.clientWidth || 1) / Math.max(container.clientHeight || 1, 1);
    this.camera = new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      0.1,
      200,
    );
    this.camera.position.set(18, 17, 18);
    this.camera.lookAt(this.camFocus);

    // Realistic Urban PBR Lighting Rig (Crisp sunlit contrast <-> Rain-damp Twilight Horror)
    this.hemiLight = new THREE.HemisphereLight(0x9bd2ff, 0x3b4048, 0.58);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff0d4, 2.6);
    this.keyLight.position.set(16, 22, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.camera.left = -20;
    this.keyLight.shadow.camera.right = 20;
    this.keyLight.shadow.camera.top = 20;
    this.keyLight.shadow.camera.bottom = -20;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 2.5;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x7fb4e8, 0.38);
    this.rimLight.position.set(-14, 12, -14);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso);

    this.world = createCityStreetsWorld(this.textures, WORLD_HALF_SIZE);
    this.scene.add(this.world.group);
    this.world.setCityBlock(this.cityBlock);
    this.applyLightingPresetImmediate(LEVEL_CATALOG[0].lightingPreset, LEVEL_CATALOG[0].skyHex, LEVEL_CATALOG[0].fogDensity);

    this.hero = createHeroRig(this.heroConfig, this.textures);
    this.scene.add(this.hero.root);

    // Slash Arc Mesh
    const slashGeo = this.trackGeo(
      new THREE.RingGeometry(0.95, 2.35, 20, 1, -Math.PI * 0.48, Math.PI * 0.96),
    );
    slashGeo.rotateX(-Math.PI / 2);
    this.slashArcMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.heroConfig.energyColor),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.slashArcMesh = new THREE.Mesh(slashGeo, this.slashArcMat);
    this.slashArcMesh.visible = false;
    this.scene.add(this.slashArcMesh);

    // Pooled Particles
    const partGeo = this.trackGeo(new THREE.OctahedronGeometry(0.15, 0));
    const partMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const PARTICLE_COUNT = 180;
    this.particleInst = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_COUNT);
    this.particleInst.frustumCulled = false;
    this.scene.add(this.particleInst);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        gravity: 12,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleInst.setMatrixAt(i, _mat4);
      this.particleInst.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleInst.instanceMatrix.needsUpdate = true;

    // Pooled Shockwaves
    const ringGeo = this.trackGeo(new THREE.RingGeometry(0.76, 1.0, 28));
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const mat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x4ee2c0,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({
        active: false,
        age: 0,
        maxAge: 0.35,
        startR: 0.5,
        endR: 3.5,
        mesh,
        mat,
      });
    }

    // Pooled Lightning Arcs
    for (let i = 0; i < 6; i++) {
      const lGeo = this.trackGeo(new THREE.BufferGeometry());
      lGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 3), 3));
      const lMat = this.trackMat(
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0 }),
      );
      const line = new THREE.Line(lGeo, lMat);
      line.visible = false;
      this.scene.add(line);
      this.lightningArcs.push({ active: false, age: 0, maxAge: 0.22, line, mat: lMat });
    }

    // Pooled Projectiles
    const projGeo = this.trackGeo(new THREE.IcosahedronGeometry(0.32, 1));
    for (let i = 0; i < 32; i++) {
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6b9d,
          emissive: new THREE.Color(0xff4d88),
          emissiveIntensity: 1.8,
          roughness: 0.15,
        }),
      );
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        friendly: false,
        x: 0,
        y: 1.05,
        z: 0,
        vx: 0,
        vz: 0,
        life: 0,
        damage: 12,
        radius: 0.45,
        perfectDodgeAwarded: false,
        mesh,
        mat,
      });
    }

    // Pooled Spark Coins
    const coinGeo = this.trackGeo(new THREE.OctahedronGeometry(0.24, 0));
    const coinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: new THREE.Color(0xffb703),
        emissiveIntensity: 1.2,
        roughness: 0.2,
        metalness: 0.75,
      }),
    );
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.coins.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        value: 5,
        age: 0,
        mesh,
      });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private loadSavedProgress(): void {
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
      const lvls = localStorage.getItem(COMPLETED_LEVELS_KEY);
      if (lvls) {
        const parsed = JSON.parse(lvls);
        if (Array.isArray(parsed)) {
          this.completedLevels = parsed.filter((n) => typeof n === 'number');
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveCompletedLevel(levelId: number): void {
    if (!this.completedLevels.includes(levelId)) {
      this.completedLevels = [...this.completedLevels, levelId].sort((a, b) => a - b);
      try {
        localStorage.setItem(COMPLETED_LEVELS_KEY, JSON.stringify(this.completedLevels));
      } catch {
        // ignore
      }
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.sharedGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.sharedMats.push(m);
    return m;
  }

  private getCurrentLevelDef() {
    return LEVEL_CATALOG.find((l) => l.id === this.level) ?? LEVEL_CATALOG[0];
  }

  // --- Public API for React & Roblox-Style iPad Touch Controls ---

  public setAnalogMove(screenX: number, screenY: number): void {
    this.analogX = Math.max(-1, Math.min(1, screenX));
    this.analogY = Math.max(-1, Math.min(1, screenY));
  }

  public updateHeroCustomization(config: HeroCustomization): void {
    this.heroConfig = { ...config };
    this.hero.applyCustomization(config);
    this.slashArcMat.color.set(config.energyColor);
    this.spawnParticles(this.px, 1.1, this.pz, 10, new THREE.Color(config.energyColor), 3.2);
  }

  public setCustomizingFocus(active: boolean): void {
    this.customizingFocus = active;
  }

  public previewLevel(levelId: number): void {
    this.level = Math.max(1, Math.min(VICTORY_LEVEL, levelId));
    this.cityBlock = this.level;
    this.world.setCityBlock(this.cityBlock);
    const lvlDef = this.getCurrentLevelDef();
    this.applyLightingPresetImmediate(lvlDef.lightingPreset, lvlDef.skyHex, lvlDef.fogDensity);
    this.emitHud();
  }

  private applyLightingPresetImmediate(preset: LightingPreset, skyHex: number, fogDensity: number): void {
    this.appliedPreset = preset;
    this.world.setLightingPreset(preset);
    synthAudio.setDaylightMode(preset === 'daylight');
    (this.scene.background as THREE.Color).setHex(skyHex);
    this.fog.color.setHex(skyHex);
    this.fog.density = fogDensity;

    if (preset === 'daylight') {
      this.scene.environmentIntensity = 0.38;
      this.hemiLight.color.setHex(0x9bd2ff);
      this.hemiLight.groundColor.setHex(0x3b4048);
      this.hemiLight.intensity = 0.58;
      this.keyLight.color.setHex(0xfff0d4);
      this.keyLight.intensity = 2.6;
      this.rimLight.color.setHex(0x7fb4e8);
      this.rimLight.intensity = 0.38;
      this.renderer.toneMappingExposure = 0.96;
    } else {
      this.scene.environmentIntensity = 0.22;
      this.hemiLight.color.setHex(0x4a5d8f);
      this.hemiLight.groundColor.setHex(0x181326);
      this.hemiLight.intensity = 0.48;
      this.keyLight.color.setHex(0x90b4ff);
      this.keyLight.intensity = 1.25;
      this.rimLight.color.setHex(0xffaa4c);
      this.rimLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.08;
    }
  }

  public startNewRun(): void {
    this.startLevel(this.level || 1);
  }

  public startLevel(levelId: number, keepProgress = false): void {
    synthAudio.unlock();
    synthAudio.stopSpeech();
    this.level = Math.max(1, Math.min(VICTORY_LEVEL, levelId));
    this.cityBlock = this.level;
    this.world.setCityBlock(this.cityBlock);
    const lvlDef = this.getCurrentLevelDef();
    this.applyLightingPresetImmediate(lvlDef.lightingPreset, lvlDef.skyHex, lvlDef.fogDensity);
    synthAudio.setMusicActive(true);
    synthAudio.playUpgradeSelect();

    this.clearEnemies();
    this.clearProjectiles();
    this.clearCoins();
    this.clearPickups();
    this.callouts = [];
    this.speechBubbles = [];
    this.monsterTalkTimer = 1.6;
    this.blockCrossCooldown = 0.5;

    this.wave = 1;
    this.endless = false;

    if (!keepProgress) {
      this.score = 0;
      this.coinBank = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.upgradeLevels = { ...INITIAL_UPGRADE_LEVELS };
      this.maxHp = 100;
      this.hp = 100;
      this.overdrive = 30;
    } else {
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.overdrive = Math.min(100, this.overdrive + 25);
    }

    this.rerollCost = 15;
    this.px = lvlDef.spawnX;
    this.pz = lvlDef.spawnZ;
    this.py = 0;
    this.pvx = 0;
    this.pvz = 0;
    this.pFacing = Math.PI;
    this.exoShield = 0;
    this.invulnTimer = 0.8;
    this.attackMode = 'none';
    this.attackTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.heavyCooldown = 0;
    this.hitstopTimer = 0;
    this.waveClearDelay = 0;
    this.setActivePowerup(null);

    this.phase = 'playing';
    this.spawnLevelWave(this.level, this.wave);
    this.emitHud();
  }

  public advanceToNextLevel(): void {
    const next = Math.min(VICTORY_LEVEL, this.level + 1);
    this.startLevel(next, true);
  }

  public continueEndless(): void {
    synthAudio.unlock();
    synthAudio.playWaveClear();
    this.endless = true;
    this.openUpgradeShop();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.heldKeys.clear();
      this.analogX = 0;
      this.analogY = 0;
      synthAudio.setMusicActive(false);
      synthAudio.stopSpeech();
      synthAudio.playUiTick();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      synthAudio.setMusicActive(true);
      synthAudio.playUiTick();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.clearEnemies();
    this.clearProjectiles();
    this.clearCoins();
    this.clearPickups();
    this.callouts = [];
    this.speechBubbles = [];
    this.setActivePowerup(null);
    this.px = 0;
    this.pz = 0;
    this.py = 0;
    this.pFacing = 0.45;
    this.phase = 'title';
    this.heldKeys.clear();
    this.analogX = 0;
    this.analogY = 0;
    synthAudio.stopSpeech();
    synthAudio.setHorrorIntensity(0);
    synthAudio.setMusicActive(false);
    this.emitHud();
  }

  public buyUpgrade(id: UpgradeId): void {
    if (this.phase !== 'upgrade') return;
    const def = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return;
    const level = this.upgradeLevels[id];
    if (level >= def.maxLevel) return;
    const cost = this.getUpgradeCost(id);
    if (this.coinBank < cost) return;

    this.coinBank -= cost;
    this.upgradeLevels[id] = level + 1;

    if (id === 'neon_shielding') {
      this.maxHp += 25;
      this.hp = Math.min(this.maxHp, this.hp + 45);
    }

    synthAudio.playUpgradeSelect();
    this.spawnParticles(this.px, 1.3, this.pz, 18, new THREE.Color(def.accent), 5.0);
    this.spawnShockwave(this.px, this.pz, 0.4, 3.2, new THREE.Color(def.accent), 0.35);

    this.rollShopOffers(id);
    this.emitHud();
  }

  public rerollShop(): void {
    if (this.phase !== 'upgrade') return;
    if (this.coinBank < this.rerollCost) return;
    this.coinBank -= this.rerollCost;
    this.rerollCost += 10;
    synthAudio.playUiTick();
    this.rollShopOffers();
    this.emitHud();
  }

  public startNextWave(): void {
    if (this.phase !== 'upgrade') return;
    synthAudio.unlock();
    synthAudio.setMusicActive(true);
    synthAudio.playUiTick();
    this.wave += 1;
    // In Endless mode, each new wave advances onto a fresh city block!
    if (this.endless) {
      this.cityBlock += 1;
      this.world.setCityBlock(this.cityBlock);
    }
    this.phase = 'playing';
    this.hp = Math.min(this.maxHp, this.hp + 20);
    this.spawnLevelWave(this.level, this.wave);
    this.emitHud();
  }

  public triggerTouchAction(action: 'light' | 'heavy' | 'dash' | 'nova'): void {
    if (this.phase !== 'playing') return;
    synthAudio.unlock();
    if (action === 'light') this.lightBuffer = 0.18;
    if (action === 'heavy') this.heavyBuffer = 0.18;
    if (action === 'dash') this.dashBuffer = 0.18;
    if (action === 'nova') this.novaBuffer = 0.2;
  }

  public getUpgradeCost(id: UpgradeId): number {
    const def = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return 999;
    return Math.round(def.baseCost + this.upgradeLevels[id] * 20);
  }

  // --- Powerup System ---

  private setActivePowerup(type: PowerupType | null): void {
    this.activePowerup = type;
    this.hero.setActivePowerupVisual(type);
    if (type) {
      const def = POWERUP_CATALOG[type];
      const durMult = 1 + this.upgradeLevels.power_battery * 0.25;
      this.powerupMaxDuration = def.duration * durMult;
      this.powerupTimer = this.powerupMaxDuration;
      if (type === 'exoskeleton') {
        this.exoShield = 120;
        this.exoBlasterTimer = 0.3;
      } else {
        this.exoShield = 0;
      }
      synthAudio.playPowerupPickup(!!def.rare);
      this.spawnShockwave(this.px, this.pz, 0.5, def.rare ? 6.0 : 3.8, new THREE.Color(def.color), 0.45);
      this.spawnParticles(this.px, 1.3, this.pz, def.rare ? 32 : 18, new THREE.Color(def.color), 7.5);
      this.addCallout(
        def.rare ? `RARE: ${def.label.toUpperCase()}!` : `${def.label.toUpperCase()}!`,
        def.color,
        this.px,
        2.8,
        this.pz,
        def.rare ? 1.45 : 1.25,
      );
    } else {
      this.powerupTimer = 0;
      this.exoShield = 0;
      this.hero.setEyeLaserBeam(0, false);
    }
  }

  private spawnPowerupPickup(type: PowerupType, x: number, z: number): void {
    const clampedX = Math.max(-WORLD_HALF_SIZE + 4, Math.min(WORLD_HALF_SIZE - 4, x));
    const clampedZ = Math.max(-WORLD_HALF_SIZE + 4, Math.min(WORLD_HALF_SIZE - 4, z));
    const mesh = createPowerupMesh(type, this.textures);
    mesh.position.set(clampedX, 0, clampedZ);
    this.scene.add(mesh);
    this.pickups.push({
      id: this.nextEntityId++,
      type,
      x: clampedX,
      z: clampedZ,
      age: 0,
      mesh,
    });
  }

  private spawnRandomCityPowerup(forceRare = false, nearX?: number, nearZ?: number): void {
    if (this.pickups.length >= 6) return;
    const rareChance = 0.16 + this.upgradeLevels.power_battery * 0.05;
    const commons: PowerupType[] = ['muscles', 'flight', 'lightsaber', 'eyelaser'];
    const type: PowerupType =
      forceRare || Math.random() < rareChance
        ? 'exoskeleton'
        : commons[Math.floor(Math.random() * commons.length)];

    let x = nearX ?? 0;
    let z = nearZ ?? 0;
    if (nearX === undefined || nearZ === undefined) {
      if (type === 'exoskeleton') {
        const horrorSpots: [number, number][] = [
          [21, -21],
          [-21, 21],
          [21, 21],
        ];
        const spot = horrorSpots[Math.floor(Math.random() * horrorSpots.length)];
        x = spot[0] + (Math.random() - 0.5) * 6;
        z = spot[1] + (Math.random() - 0.5) * 6;
        this.bannerText = 'Rare Robot Exoskeleton Dropped in the City!';
        this.bannerTimer = 3.0;
      } else {
        const angle = Math.random() * Math.PI * 2;
        const dist = 7 + Math.random() * 18;
        x = this.px + Math.cos(angle) * dist;
        z = this.pz + Math.sin(angle) * dist;
      }
    }
    this.spawnPowerupPickup(type, x, z);
  }

  private updatePickups(dt: number): void {
    this.powerupSpawnTimer -= dt;
    if (this.powerupSpawnTimer <= 0 && this.phase === 'playing') {
      this.powerupSpawnTimer = 9.0;
      this.spawnRandomCityPowerup(false);
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.age += dt;
      const spinner = p.mesh.getObjectByName('spinner');
      if (spinner) {
        spinner.rotation.y += dt * 2.4;
        spinner.position.y = 1.25 + Math.sin(this.elapsed * 3.5 + p.id) * 0.18;
      }

      const dist = Math.hypot(this.px - p.x, this.pz - p.z);
      if (dist < 1.7) {
        this.setActivePowerup(p.type);
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  // --- Input & Resize Event Listeners ---

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewRun();
      return;
    }

    if (this.phase !== 'playing') return;
    synthAudio.unlock();

    if (!this.heldKeys.has(code)) {
      if (code === 'KeyJ' || code === 'KeyZ') this.lightBuffer = 0.16;
      if (code === 'KeyK' || code === 'KeyX') this.heavyBuffer = 0.16;
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') this.dashBuffer = 0.16;
      if (code === 'KeyQ' || code === 'KeyE' || code === 'KeyL') this.novaBuffer = 0.18;
    }
    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.analogX = 0;
    this.analogY = 0;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    if (e.pointerType === 'touch') return;

    synthAudio.unlock();
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.groundPlane, _v1)) {
      const dx = _v1.x - this.px;
      const dz = _v1.z - this.pz;
      if (dx * dx + dz * dz > 0.25) {
        this.pFacing = Math.atan2(dx, dz);
      }
    }

    if (e.button === 2) {
      this.heavyBuffer = 0.16;
    } else if (e.button === 0) {
      this.lightBuffer = 0.16;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) {
      e.preventDefault();
    }
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(this.container.clientHeight || window.innerHeight, 1);
    const aspect = w / h;
    this.camera.left = (-this.camFrustum * aspect) / 2;
    this.camera.right = (this.camFrustum * aspect) / 2;
    this.camera.top = this.camFrustum / 2;
    this.camera.bottom = -this.camFrustum / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  // --- 6-Level Campaign Spawning (Poppy Playtime Antagonists + FNaF Animatronics!) ---

  private spawnLevelWave(levelId: number, waveNum: number): void {
    this.clearProjectiles();
    const spawnList: EnemyKind[] = [];
    const difficulty = this.endless ? levelId + waveNum * 0.6 : levelId + (waveNum - 1) * 0.4;
    const isHorrorLvl = this.getCurrentLevelDef().lightingPreset === 'horror';

    if (this.endless) {
      this.bannerText = `ENDLESS BRAWL · WAVE ${waveNum}`;
      const bossPool: EnemyKind[] = ['mommy', 'catnap', 'huggy', 'kissy', 'freddy'];
      const b1 = bossPool[waveNum % bossPool.length];
      spawnList.push(b1, 'boxy', 'yarnaby', 'foxy', 'bonnie', 'chica');
      synthAudio.playMonsterGrowl(true);
      this.spawnRandomCityPowerup(true);
    } else if (levelId === 1) {
      // Level 1: Sunny City Plaza (Bright Daylight!)
      if (waveNum === 1) {
        this.bannerText = 'LV 1 · BOXY BOO, BONNIE, CHICA & FOXY!';
        spawnList.push('boxy', 'bonnie', 'chica', 'foxy');
        this.spawnPowerupPickup('lightsaber', this.px + 5.0, this.pz - 3.5);
        this.spawnPowerupPickup('muscles', this.px - 5.0, this.pz - 3.5);
        this.spawnPowerupPickup('eyelaser', this.px + 10, this.pz - 9);
        this.spawnPowerupPickup('flight', this.px - 10, this.pz - 9);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'BOSS WAVE · MOMMY LONG LEGS ARRIVES!';
        synthAudio.playMonsterGrowl(true);
        spawnList.push('mommy', 'boxy', 'chica', 'bonnie');
        this.spawnRandomCityPowerup(false, this.px + 5.5, this.pz - 4.5);
      }
    } else if (levelId === 2) {
      // Level 2: Toy Town Avenue (Bright Daylight!)
      if (waveNum === 1) {
        this.bannerText = 'LV 2 · YARNABY & BOXY BOO INVADE TOY TOWN!';
        spawnList.push('yarnaby', 'boxy', 'foxy', 'chica', 'zombie');
        this.spawnPowerupPickup('eyelaser', this.px + 5.5, this.pz - 3);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'BOSS WAVE · FREDDY FAZBEAR TAKES THE STREET!';
        synthAudio.playMonsterGrowl(true);
        spawnList.push('freddy', 'yarnaby', 'foxy', 'bonnie');
        this.spawnRandomCityPowerup(false, this.px - 5.5, this.pz - 4.5);
      }
    } else if (levelId === 3) {
      // Level 3: Twilight Crossroads (Spooky Twilight Horror!)
      if (waveNum === 1) {
        this.bannerText = 'LV 3 · TWILIGHT STREETS AMBUSH!';
        spawnList.push('yarnaby', 'boxy', 'bonnie', 'crawler', 'wraith');
        this.spawnPowerupPickup('lightsaber', this.px - 5.5, this.pz + 3);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'BOSS WAVE · HUGGY WUGGY HUNTS IN TWILIGHT!';
        synthAudio.playMonsterGrowl(true);
        if (isHorrorLvl) this.triggerLightningFlash();
        spawnList.push('huggy', 'boxy', 'wraith', 'crawler');
        this.spawnRandomCityPowerup(false, this.px + 5, this.pz + 4.5);
      }
    } else if (levelId === 4) {
      // Level 4: Rainbow Park Block (Bright Daylight!)
      if (waveNum === 1) {
        this.bannerText = 'LV 4 · RAINBOW PARK TOY SHOWDOWN!';
        spawnList.push('yarnaby', 'boxy', 'chica', 'foxy', 'brute');
        this.spawnPowerupPickup('muscles', this.px + 5.5, this.pz - 4);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'BOSS WAVE · KISSY MISSY JOINS THE FIGHT!';
        synthAudio.playMonsterGrowl(true);
        spawnList.push('kissy', 'yarnaby', 'boxy', 'chica');
        this.spawnRandomCityPowerup(false, this.px - 5, this.pz + 4);
      }
    } else if (levelId === 5) {
      // Level 5: Midnight Toy Factory (Spooky Twilight Horror!)
      if (waveNum === 1) {
        this.bannerText = 'LV 5 · MIDNIGHT TOY FACTORY BREACH!';
        spawnList.push('boxy', 'yarnaby', 'foxy', 'bonnie', 'wraith');
        this.spawnPowerupPickup('flight', this.px - 5.5, this.pz - 3);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'DUAL BOSS · CATNAP & MOMMY LONG LEGS!';
        synthAudio.playMonsterGrowl(true);
        if (isHorrorLvl) this.triggerLightningFlash();
        spawnList.push('catnap', 'mommy', 'boxy', 'crawler');
        this.spawnRandomCityPowerup(true, this.px, this.pz - 6);
      }
    } else {
      // Level 6: Starlight Showdown Finale (Spooky Twilight Horror!)
      if (waveNum === 1) {
        this.bannerText = 'LV 6 · POPPY PLAYTIME & FNAF ALL-STARS!';
        spawnList.push('mommy', 'yarnaby', 'boxy', 'foxy', 'bonnie', 'chica');
        this.spawnPowerupPickup('lightsaber', this.px + 5.5, this.pz - 3);
        this.spawnRandomCityPowerup(true);
      } else {
        this.bannerText = 'FINAL BOSS · HUGGY, CATNAP & FREDDY!';
        synthAudio.playMonsterGrowl(true);
        if (isHorrorLvl) this.triggerLightningFlash();
        spawnList.push('huggy', 'catnap', 'freddy', 'yarnaby', 'boxy');
        this.spawnRandomCityPowerup(true, this.px, this.pz - 6);
      }
    }
    this.bannerTimer = 3.2;

    spawnList.forEach((kind, idx) => {
      const angle = (idx / spawnList.length) * Math.PI * 2 + 0.55;
      const isBossKind =
        kind === 'huggy' ||
        kind === 'kissy' ||
        kind === 'freddy' ||
        kind === 'mommy' ||
        kind === 'catnap';
      const dist = isBossKind ? 12.5 : 9.5 + (idx % 3) * 3.0;
      const sx = Math.max(
        -WORLD_HALF_SIZE + 3.5,
        Math.min(WORLD_HALF_SIZE - 3.5, this.px + Math.cos(angle) * dist),
      );
      const sz = Math.max(
        -WORLD_HALF_SIZE + 3.5,
        Math.min(WORLD_HALF_SIZE - 3.5, this.pz + Math.sin(angle) * dist),
      );
      this.spawnEnemy(kind, sx, sz, difficulty);
    });
  }

  private spawnEnemy(kind: EnemyKind, x: number, z: number, difficulty: number): void {
    const rig = createEnemyRig(kind, this.textures);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const hpScale = 1 + (difficulty - 1) * 0.14;
    const specs: Record<
      EnemyKind,
      {
        hp: number;
        radius: number;
        speed: number;
        name: string;
        bossColor: string;
        isBoss: boolean;
        teleType: 'cone' | 'circle' | 'line';
        teleR: number;
      }
    > = {
      zombie: {
        hp: 46,
        radius: 0.72,
        speed: 3.1,
        name: 'Street Zombie',
        bossColor: '#56a36c',
        isBoss: false,
        teleType: 'cone',
        teleR: 2.5,
      },
      crawler: {
        hp: 52,
        radius: 0.76,
        speed: 4.8,
        name: 'Shadow Stalker',
        bossColor: '#ff4d6d',
        isBoss: false,
        teleType: 'cone',
        teleR: 2.8,
      },
      wraith: {
        hp: 50,
        radius: 0.75,
        speed: 3.6,
        name: 'Phantom Wraith',
        bossColor: '#c084fc',
        isBoss: false,
        teleType: 'line',
        teleR: 9.0,
      },
      brute: {
        hp: 125,
        radius: 1.15,
        speed: 2.6,
        name: 'Slime Brute',
        bossColor: '#a3e635',
        isBoss: false,
        teleType: 'circle',
        teleR: 3.6,
      },
      freddy: {
        hp: 310,
        radius: 1.2,
        speed: 3.3,
        name: 'Freddy Fazbear',
        bossColor: '#f59e0b',
        isBoss: true,
        teleType: 'circle',
        teleR: 4.3,
      },
      chica: {
        hp: 76,
        radius: 0.85,
        speed: 3.5,
        name: 'Chica',
        bossColor: '#eab308',
        isBoss: false,
        teleType: 'line',
        teleR: 8.8,
      },
      foxy: {
        hp: 72,
        radius: 0.84,
        speed: 5.2,
        name: 'Foxy the Pirate',
        bossColor: '#ef4444',
        isBoss: false,
        teleType: 'line',
        teleR: 6.5,
      },
      bonnie: {
        hp: 90,
        radius: 0.9,
        speed: 3.55,
        name: 'Bonnie',
        bossColor: '#818cf8',
        isBoss: false,
        teleType: 'circle',
        teleR: 3.4,
      },
      huggy: {
        hp: 340,
        radius: 1.3,
        speed: 3.55,
        name: 'Huggy Wuggy',
        bossColor: '#3b82f6',
        isBoss: true,
        teleType: 'circle',
        teleR: 4.5,
      },
      kissy: {
        hp: 320,
        radius: 1.25,
        speed: 4.0,
        name: 'Kissy Missy',
        bossColor: '#f472b6',
        isBoss: true,
        teleType: 'circle',
        teleR: 4.3,
      },
      mommy: {
        hp: 310,
        radius: 1.2,
        speed: 3.9,
        name: 'Mommy Long Legs',
        bossColor: '#ec4899',
        isBoss: true,
        teleType: 'circle',
        teleR: 4.6,
      },
      catnap: {
        hp: 350,
        radius: 1.28,
        speed: 3.7,
        name: 'CatNap',
        bossColor: '#a855f7',
        isBoss: true,
        teleType: 'circle',
        teleR: 4.8,
      },
      boxy: {
        hp: 86,
        radius: 0.92,
        speed: 4.1,
        name: 'Boxy Boo',
        bossColor: '#ef4444',
        isBoss: false,
        teleType: 'circle',
        teleR: 3.4,
      },
      yarnaby: {
        hp: 82,
        radius: 0.88,
        speed: 4.85,
        name: 'Yarnaby',
        bossColor: '#facc15',
        isBoss: false,
        teleType: 'line',
        teleR: 6.0,
      },
    };
    const spec = specs[kind];
    const maxHp = Math.round(spec.hp * hpScale);

    let teleGeo: THREE.BufferGeometry;
    if (spec.teleType === 'cone') {
      teleGeo = new THREE.CircleGeometry(spec.teleR, 18, -Math.PI * 0.26, Math.PI * 0.52);
      teleGeo.rotateX(-Math.PI / 2);
      teleGeo.rotateY(-Math.PI / 2);
    } else if (spec.teleType === 'line') {
      teleGeo = new THREE.PlaneGeometry(0.58, spec.teleR);
      teleGeo.translate(0, 0, spec.teleR / 2);
      teleGeo.rotateX(-Math.PI / 2);
    } else {
      teleGeo = new THREE.CircleGeometry(spec.teleR, 28);
      teleGeo.rotateX(-Math.PI / 2);
    }

    const telegraphFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.bossColor),
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const telegraphMesh = new THREE.Mesh(teleGeo, telegraphFillMat);
    telegraphMesh.position.set(x, 0.04, z);
    telegraphMesh.visible = false;
    this.scene.add(telegraphMesh);

    const isLargeMinion =
      kind === 'chica' ||
      kind === 'foxy' ||
      kind === 'bonnie' ||
      kind === 'boxy' ||
      kind === 'yarnaby';
    const barW = kind === 'brute' || isLargeMinion ? 1.35 : 1.05;
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x10111a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(barW - 0.06, 0.08),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.bossColor), side: THREE.DoubleSide }),
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    hpBarBg.position.set(0, kind === 'boxy' ? 3.2 : isLargeMinion ? 2.75 : kind === 'brute' ? 2.6 : 2.15, 0);
    hpBarBg.visible = !spec.isBoss;
    rig.root.add(hpBarBg);

    this.spawnParticles(x, 1.0, z, 12, new THREE.Color(spec.bossColor), 3.4);

    const newEnemy: EnemyEntity = {
      id: this.nextEntityId++,
      kind,
      name: spec.name,
      bossColor: spec.bossColor,
      isBoss: spec.isBoss,
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      facing: Math.atan2(this.px - x, this.pz - z),
      hp: maxHp,
      maxHp,
      radius: spec.radius,
      speed: spec.speed,
      state: 'approach',
      stateTimer: 0,
      attackCooldown: 0.85 + Math.random() * 0.85,
      hitFlash: 0,
      squash: 0,
      attackAngle: 0,
      attackSubMode: 0,
      telegraphMesh,
      telegraphFillMat,
      telegraphRadius: spec.teleR,
      telegraphType: spec.teleType,
      perfectDodgeAwarded: false,
      hpBarBg,
      hpBarFill,
    };
    this.enemies.push(newEnemy);

    if (spec.isBoss) {
      this.triggerMonsterSpeech(newEnemy, true);
    }
  }

  private getCityBlockName(blockNum: number): string {
    const idx = ((Math.max(1, blockNum) - 1) % CITY_BLOCK_NAMES.length + CITY_BLOCK_NAMES.length) % CITY_BLOCK_NAMES.length;
    return CITY_BLOCK_NAMES[idx];
  }

  private triggerMonsterSpeech(enemy: EnemyEntity, priority = false): void {
    const lines = MONSTER_DIALOGUE[enemy.kind];
    if (!lines || lines.length === 0) return;
    const text = lines[Math.floor(Math.random() * lines.length)];
    // Remove previous bubble from the same monster
    this.speechBubbles = this.speechBubbles.filter((b) => b.enemyId !== enemy.id);
    if (this.speechBubbles.length >= 2) {
      this.speechBubbles.shift();
    }
    const headHeight = enemy.isBoss ? 3.9 : enemy.kind === 'boxy' ? 3.5 : 2.8;
    this.speechBubbles.push({
      id: this.nextEntityId++,
      enemyId: enemy.id,
      speaker: enemy.name,
      text,
      color: enemy.bossColor,
      wx: enemy.x,
      wy: headHeight,
      wz: enemy.z,
      age: 0,
      maxAge: enemy.isBoss ? 3.4 : 2.7,
    });
    synthAudio.speakMonsterLine(enemy.kind, text, priority);
  }

  private updateSpeechBubbles(dt: number): void {
    this.monsterTalkTimer -= dt;
    if (this.monsterTalkTimer <= 0 && this.enemies.length > 0 && this.phase === 'playing') {
      this.monsterTalkTimer = 4.2 + Math.random() * 2.8;
      // Prefer nearby visible boss or iconic antagonist
      const candidates = this.enemies
        .filter((e) => Math.hypot(e.x - this.px, e.z - this.pz) < 18)
        .sort((a, b) => Number(b.isBoss) - Number(a.isBoss));
      const speaker = candidates[0] || this.enemies[Math.floor(Math.random() * this.enemies.length)];
      if (speaker) {
        this.triggerMonsterSpeech(speaker, speaker.isBoss);
      }
    }

    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      const b = this.speechBubbles[i];
      b.age += dt;
      const ent = this.enemies.find((e) => e.id === b.enemyId);
      if (ent) {
        b.wx = ent.x;
        b.wz = ent.z;
      }
      if (b.age >= b.maxAge || !ent) {
        this.speechBubbles.splice(i, 1);
      }
    }
  }

  private crossToNextCityBlock(dir: 'north' | 'south' | 'east' | 'west'): void {
    this.blockCrossCooldown = 1.6;
    this.cityBlock += 1;
    this.world.setCityBlock(this.cityBlock);
    const blockName = this.getCityBlockName(this.cityBlock);

    // Smoothly enter the opposite avenue on the brand-new City Block!
    if (dir === 'north') {
      this.pz = WORLD_HALF_SIZE - 4.2;
      this.px = Math.max(-4.5, Math.min(4.5, this.px));
    } else if (dir === 'south') {
      this.pz = -WORLD_HALF_SIZE + 4.2;
      this.px = Math.max(-4.5, Math.min(4.5, this.px));
    } else if (dir === 'east') {
      this.px = -WORLD_HALF_SIZE + 4.2;
      this.pz = Math.max(-4.5, Math.min(4.5, this.pz));
    } else {
      this.px = WORLD_HALF_SIZE - 4.2;
      this.pz = Math.max(-4.5, Math.min(4.5, this.pz));
    }

    // Bring camera smoothly toward the new street entry
    this.camFocus.set(this.px, 1.0, this.pz);

    // Reposition pursuing monsters into the new block's central avenue so combat flows across blocks!
    this.enemies.forEach((e, idx) => {
      const ang = (idx / Math.max(1, this.enemies.length)) * Math.PI * 2;
      const dist = 10 + (idx % 3) * 3.5;
      e.x = Math.max(-22, Math.min(22, Math.cos(ang) * dist));
      e.z = Math.max(-22, Math.min(22, Math.sin(ang) * dist));
      e.rig.root.position.set(e.x, 0, e.z);
    });

    // Spawn a fresh super powerup on the newly entered city block!
    this.spawnRandomCityPowerup(false, 0, 0);

    synthAudio.playUpgradeSelect();
    this.spawnShockwave(this.px, this.pz, 0.6, 5.2, new THREE.Color(0x4ee2c0), 0.45);
    this.bannerText = `BLOCK ${this.cityBlock} · ${blockName.toUpperCase()}`;
    this.bannerTimer = 2.6;
    this.addCallout(`BLOCK ${this.cityBlock}!`, '#4ee2c0', this.px, 2.8, this.pz, 1.3);
    this.emitHud();
  }

  private openUpgradeShop(): void {
    this.phase = 'upgrade';
    this.heldKeys.clear();
    this.analogX = 0;
    this.analogY = 0;
    this.rerollCost = 15;
    this.rollShopOffers();
    this.emitHud();
  }

  private rollShopOffers(excludeId?: UpgradeId): void {
    const eligible = UPGRADE_CATALOG.filter(
      (u) => this.upgradeLevels[u.id] < u.maxLevel && u.id !== excludeId,
    );
    const pool = [...eligible];
    const picked: UpgradeId[] = [];
    while (picked.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0].id);
    }
    this.shopOffers = picked;
  }

  // --- Simulation Loop ---

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.updateCityStreetsAmbience(dt);

    if (this.phase === 'title') {
      this.updateTitlePose(dt);
      this.updateParticles(dt);
      this.updateShockwaves(dt);
      this.updateCamera(dt);
      return;
    }

    if (
      this.phase === 'paused' ||
      this.phase === 'upgrade' ||
      this.phase === 'levelclear' ||
      this.phase === 'victory' ||
      this.phase === 'gameover'
    ) {
      this.animateHeroIdle(dt);
      this.updateParticles(dt);
      this.updateShockwaves(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);
      this.updateCamera(dt);
      return;
    }

    this.comboMaxTime = 4.2 + this.upgradeLevels.combo_magnet * 1.4;
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    if (this.activePowerup) {
      this.powerupTimer -= dt;
      if (this.activePowerup === 'exoskeleton') {
        this.exoBlasterTimer -= dt;
        if (this.exoBlasterTimer <= 0 && this.enemies.length > 0) {
          this.exoBlasterTimer = 0.62;
          this.fireExoShoulderBlaster();
        }
      }
      if (this.powerupTimer <= 0) {
        this.addCallout('Powerup Ended', '#cbd5e1', this.px, 2.2, this.pz, 0.95);
        this.setActivePowerup(null);
      }
    }

    this.lightBuffer = Math.max(0, this.lightBuffer - dt);
    this.heavyBuffer = Math.max(0, this.heavyBuffer - dt);
    this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    this.novaBuffer = Math.max(0, this.novaBuffer - dt);

    this.updatePlayer(dt);
    this.updateZoneAtmosphere(dt);
    this.updatePickups(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateCoins(dt);
    this.updateParticles(dt);
    this.updateShockwaves(dt);
    this.updateLightningArcs(dt);
    this.updateCallouts(dt);
    this.updateSpeechBubbles(dt);
    this.updateCamera(dt);

    // Wave / Level Clear Logic
    if (this.enemies.length === 0 && this.phase === 'playing') {
      for (const c of this.coins) {
        if (c.active) c.age = Math.max(c.age, 1.0);
      }
      if (this.waveClearDelay <= 0) {
        this.waveClearDelay = 1.25;
        synthAudio.playWaveClear();
        const lvlDef = this.getCurrentLevelDef();
        const isLevelDone = !this.endless && this.wave >= lvlDef.wavesCount;
        this.bannerText = isLevelDone ? `LEVEL ${this.level} CLEARED!` : `Wave ${this.wave} Cleared!`;
        this.bannerTimer = 1.4;
        this.spawnShockwave(this.px, this.pz, 0.5, 6.5, new THREE.Color(0x4ee2c0), 0.55);
      } else {
        this.waveClearDelay -= dt;
        if (this.waveClearDelay <= 0) {
          const lvlDef = this.getCurrentLevelDef();
          if (!this.endless && this.wave >= lvlDef.wavesCount) {
            this.saveCompletedLevel(this.level);
            this.saveHighScore();
            if (this.level >= VICTORY_LEVEL) {
              this.phase = 'victory';
            } else {
              this.phase = 'levelclear';
            }
            this.heldKeys.clear();
            this.analogX = 0;
            this.analogY = 0;
            this.emitHud();
          } else {
            this.openUpgradeShop();
          }
        }
      }
    }
  }

  private triggerLightningFlash(): void {
    if (this.getCurrentLevelDef().lightingPreset !== 'horror') return;
    this.lightningFlash = 0.72;
    synthAudio.playThunder();
  }

  private updateZoneAtmosphere(dt: number): void {
    const prevHorror = this.inHorrorZone;
    const lvlDef = this.getCurrentLevelDef();
    const isDaylight = lvlDef.lightingPreset === 'daylight';

    if (this.appliedPreset !== lvlDef.lightingPreset) {
      this.applyLightingPresetImmediate(lvlDef.lightingPreset, lvlDef.skyHex, lvlDef.fogDensity);
    }

    let nextZone = isDaylight ? 'Sunny City Plaza' : 'Twilight Crossroads';
    let horror = false;
    let targetHex = lvlDef.skyHex;
    let targetFogDensity = lvlDef.fogDensity;

    if (Math.abs(this.px) < 11 && Math.abs(this.pz) < 11) {
      nextZone = isDaylight ? 'Sunny City Plaza' : 'Twilight Crossroads';
      horror = false;
    } else if (this.px < 0 && this.pz < 0) {
      nextZone = isDaylight ? "Freddy's Corner" : "Freddy's Alley";
      horror = false;
      if (!isDaylight) targetHex = 0x1a1e38;
    } else if (this.px >= 0 && this.pz < 0) {
      nextZone = isDaylight ? 'Rainbow Park Block' : 'Misty Park Lane';
      horror = !isDaylight;
      if (!isDaylight) {
        targetHex = 0x132638;
        targetFogDensity = 0.0175;
      }
    } else if (this.px < 0 && this.pz >= 0) {
      nextZone = isDaylight ? 'Toy Box Avenue' : 'Playtime Factory Block';
      horror = !isDaylight;
      if (!isDaylight) {
        targetHex = 0x241638;
        targetFogDensity = 0.018;
      }
    } else {
      nextZone = isDaylight ? 'Arcade Promenade' : 'Starlight Alley';
      horror = !isDaylight;
      if (!isDaylight) {
        targetHex = 0x1e153d;
        targetFogDensity = 0.018;
      }
    }

    this.zoneName = nextZone;
    this.inHorrorZone = horror;

    if (horror && !prevHorror) {
      synthAudio.playMonsterGrowl(false);
      this.addCallout('SPOOKY ZONE (+35% SCORE)', '#c084fc', this.px, 2.7, this.pz, 1.1);
    }

    if (isDaylight) {
      // Standard Levels: Bright, cheerful daylight, crisp shadows, clear visibility!
      this.lightningFlash = 0;
      synthAudio.setHorrorIntensity(0);

      _targetBg.setHex(targetHex);
      (this.scene.background as THREE.Color).lerp(_targetBg, 1 - Math.exp(-5.0 * dt));
      this.fog.color.copy(this.scene.background as THREE.Color);
      this.fog.density = THREE.MathUtils.damp(this.fog.density, targetFogDensity, 3.2, dt);

      this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, 2.6, 4, dt);
      this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, 0.58, 4, dt);
    } else {
      // Horror-Themed Levels: Moody twilight/night suspense, soft fog, warm streetlights, readable shadows!
      let nearestBoss = 999;
      for (const e of this.enemies) {
        if (e.isBoss) {
          nearestBoss = Math.min(nearestBoss, Math.hypot(e.x - this.px, e.z - this.pz));
        }
      }
      const bossThreat = nearestBoss < 16 ? Math.max(0, 1 - nearestBoss / 16) : 0;
      const lowHpThreat = this.hp < this.maxHp * 0.35 ? 0.45 : 0;
      const intensity = Math.min(1, (horror ? 0.48 : 0.16) + bossThreat * 0.5 + lowHpThreat);
      synthAudio.setHorrorIntensity(intensity);

      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0 && this.phase === 'playing') {
        this.lightningTimer = 14 + Math.random() * 14;
        this.triggerLightningFlash();
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.5);

      _targetBg.setHex(targetHex);
      if (this.lightningFlash > 0.05) {
        _color.setHex(0x88a8e8);
        _targetBg.lerp(_color, this.lightningFlash * 0.32);
      }
      (this.scene.background as THREE.Color).lerp(_targetBg, 1 - Math.exp(-5.0 * dt));
      this.fog.color.copy(this.scene.background as THREE.Color);
      this.fog.density = THREE.MathUtils.damp(this.fog.density, targetFogDensity, 3.2, dt);

      const baseKey = horror ? 1.12 : 1.28;
      this.keyLight.intensity = baseKey + this.lightningFlash * 1.45;
      this.hemiLight.intensity = 0.48 + this.lightningFlash * 0.55;
    }
  }

  private getPlayerMoveInput(out: THREE.Vector3): void {
    let sx = this.analogX;
    let sy = this.analogY;

    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) sy += 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) sy -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) sx += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) sx -= 1;

    out.set(0, 0, 0);
    if (sx * sx + sy * sy > 0.01) {
      const len = Math.hypot(sx, sy);
      const mag = Math.min(1, len);
      const nx = sx / Math.max(len, 0.001);
      const ny = sy / Math.max(len, 0.001);
      out.addScaledVector(ISO_RIGHT, nx * mag).addScaledVector(ISO_UP, ny * mag);
    }
  }

  private updatePlayer(dt: number): void {
    const isFlying = this.activePowerup === 'flight';
    const isExo = this.activePowerup === 'exoskeleton';
    const flightMult = isFlying ? 1.55 : isExo ? 1.15 : 1.0;
    const moveSpeed = 7.9 * (1 + this.upgradeLevels.starlight_boots * 0.12) * flightMult;
    const dashCdMax = Math.max(0.32, 0.9 * Math.pow(0.82, this.upgradeLevels.starlight_boots));

    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt * 5.5);
    this.playerSquash = THREE.MathUtils.damp(this.playerSquash, 0, 12, dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.heavyCooldown = Math.max(0, this.heavyCooldown - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0 && this.attackMode === 'none') {
      this.comboStep = 0;
    }

    const targetY = isFlying ? 1.65 : 0;
    this.py = THREE.MathUtils.damp(this.py, targetY, 8, dt);

    if (this.eyeBeamTimer > 0) {
      this.eyeBeamTimer -= dt;
      if (this.eyeBeamTimer <= 0) this.hero.setEyeLaserBeam(0, false);
    }

    this.getPlayerMoveInput(_v1);
    const hasMove = _v1.lengthSq() > 0.01;

    // Nova Burst (Q)
    if (this.novaBuffer > 0 && this.overdrive >= 100 && this.attackMode !== 'nova') {
      this.novaBuffer = 0;
      this.overdrive = 0;
      this.attackMode = 'nova';
      this.attackDuration = 0.52;
      this.attackTimer = this.attackDuration;
      this.attackHitDone = false;
      this.invulnTimer = Math.max(this.invulnTimer, 0.75);
      synthAudio.playNovaBurst();
    }

    // Dash (Space / Shift / Dash Button)
    if (this.dashBuffer > 0 && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashBuffer = 0;
      this.dashTimer = 0.2;
      this.dashCooldown = dashCdMax;
      this.invulnTimer = Math.max(this.invulnTimer, 0.28);
      if (hasMove) {
        _v2.copy(_v1).normalize();
        this.dashDirX = _v2.x;
        this.dashDirZ = _v2.z;
        this.pFacing = Math.atan2(this.dashDirX, this.dashDirZ);
      } else {
        this.dashDirX = Math.sin(this.pFacing);
        this.dashDirZ = Math.cos(this.pFacing);
      }
      this.attackMode = 'none';
      this.playerSquash = 0.26;
      synthAudio.playDash();
      this.spawnParticles(this.px, this.py + 0.9, this.pz, 10, new THREE.Color(this.heroConfig.energyColor), 5.2);
      this.checkPerfectDodge();
    }

    // Heavy Smash / Eye Laser Blast (K / Right Click)
    if (
      this.heavyBuffer > 0 &&
      this.heavyCooldown <= 0 &&
      this.dashTimer <= 0 &&
      (this.attackMode === 'none' || this.attackTimer < 0.07)
    ) {
      this.heavyBuffer = 0;
      this.heavyCooldown = 0.95;
      this.attackMode = 'heavy';
      this.attackDuration = 0.36;
      this.attackTimer = this.attackDuration;
      this.attackHitDone = false;
      this.autoAimNearest(12);
      if (this.activePowerup === 'lightsaber') synthAudio.playLightsaberSwing(2);
      else synthAudio.playSwing(2);
    }

    // Light Combo Strike / Lightsaber / Eye Lasers (J / Left Click)
    if (
      this.lightBuffer > 0 &&
      this.dashTimer <= 0 &&
      (this.attackMode === 'none' || (this.attackMode === 'light' && this.attackTimer < 0.08))
    ) {
      this.lightBuffer = 0;
      this.comboStep = (this.comboStep % 3) + 1;
      this.comboResetTimer = 0.78;
      this.attackMode = 'light';
      this.attackDuration = this.comboStep === 3 ? 0.28 : 0.2;
      this.attackTimer = this.attackDuration;
      this.attackHitDone = false;
      this.autoAimNearest(this.activePowerup === 'eyelaser' ? 14 : 6.5);
      if (this.activePowerup === 'lightsaber') synthAudio.playLightsaberSwing(this.comboStep - 1);
      else if (this.activePowerup !== 'eyelaser') synthAudio.playSwing(this.comboStep - 1);
    }

    // Velocity & Movement
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 19.5 * (isFlying ? 1.25 : 1.0);
      this.pvx = this.dashDirX * dashSpeed;
      this.pvz = this.dashDirZ * dashSpeed;
    } else if (this.attackMode !== 'none') {
      this.attackTimer -= dt;
      const progress = 1 - Math.max(0, this.attackTimer) / Math.max(this.attackDuration, 0.001);

      if (!this.attackHitDone) {
        if (this.attackMode === 'light' && progress >= 0.32) {
          this.attackHitDone = true;
          this.executeLightHit();
        } else if (this.attackMode === 'heavy' && progress >= 0.44) {
          this.attackHitDone = true;
          this.executeHeavySmash();
        } else if (this.attackMode === 'nova' && progress >= 0.35) {
          this.attackHitDone = true;
          this.executeNovaBurst();
        }
      }

      const lunge = this.attackMode === 'light' && progress < 0.45 ? 4.8 : 0;
      this.pvx = THREE.MathUtils.damp(this.pvx, Math.sin(this.pFacing) * lunge, 10, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, Math.cos(this.pFacing) * lunge, 10, dt);

      if (this.attackTimer <= 0) this.attackMode = 'none';
    } else {
      if (hasMove) {
        this.pvx = THREE.MathUtils.damp(this.pvx, _v1.x * moveSpeed, 14, dt);
        this.pvz = THREE.MathUtils.damp(this.pvz, _v1.z * moveSpeed, 14, dt);
        const targetAng = Math.atan2(_v1.x, _v1.z);
        this.pFacing = dampAngle(this.pFacing, targetAng, 16, dt);
      } else {
        this.pvx = THREE.MathUtils.damp(this.pvx, 0, 14, dt);
        this.pvz = THREE.MathUtils.damp(this.pvz, 0, 14, dt);
      }
    }

    this.px += this.pvx * dt;
    this.pz += this.pvz * dt;

    // Collide with street props (cars, dumpsters, crates) unless soaring in Super Flight!
    if (!isFlying) {
      const playerR = 0.6;
      for (const ob of this.world.obstacles) {
        const dx = this.px - ob.x;
        const dz = this.pz - ob.z;
        const minR = playerR + ob.r;
        const d2 = dx * dx + dz * dz;
        if (d2 < minR * minR && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          this.px = ob.x + (dx / d) * minR;
          this.pz = ob.z + (dz / d) * minR;
        }
      }
    }

    // Check open 4-avenue street crossing archways to seamlessly continue onto the NEXT City Block!
    this.blockCrossCooldown = Math.max(0, this.blockCrossCooldown - dt);
    const gateLimit = WORLD_HALF_SIZE - 1.4;
    if (this.blockCrossCooldown <= 0 && this.phase === 'playing') {
      if (this.pz < -gateLimit && Math.abs(this.px) < 6.2) {
        this.crossToNextCityBlock('north');
      } else if (this.pz > gateLimit && Math.abs(this.px) < 6.2) {
        this.crossToNextCityBlock('south');
      } else if (this.px > gateLimit && Math.abs(this.pz) < 6.2) {
        this.crossToNextCityBlock('east');
      } else if (this.px < -gateLimit && Math.abs(this.pz) < 6.2) {
        this.crossToNextCityBlock('west');
      }
    }

    const limit = WORLD_HALF_SIZE - 0.9;
    this.px = Math.max(-limit, Math.min(limit, this.px));
    this.pz = Math.max(-limit, Math.min(limit, this.pz));

    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      this.slashArcMat.opacity = Math.max(0, (this.slashTimer / 0.15) * 0.88);
      if (this.slashTimer <= 0) this.slashArcMesh.visible = false;
    }

    this.animateHeroCombat(dt);
  }

  private autoAimNearest(maxDist: number): void {
    let best: EnemyEntity | null = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (best) {
      this.pFacing = Math.atan2(best.x - this.px, best.z - this.pz);
    }
  }

  private fireEyeLaserVolley(damageMult: number, isHeavy: boolean): void {
    const beamLen = isHeavy ? 14.5 : 12.0;
    const fx = Math.sin(this.pFacing);
    const fz = Math.cos(this.pFacing);
    this.hero.setEyeLaserBeam(beamLen, true);
    this.eyeBeamTimer = isHeavy ? 0.28 : 0.18;
    synthAudio.playEyeLaser();

    const baseDmg = (isHeavy ? 46 : 22) * damageMult;
    const beamWidth = isHeavy ? 1.55 : 1.05;

    for (const e of [...this.enemies]) {
      const rx = e.x - this.px;
      const rz = e.z - this.pz;
      const along = rx * fx + rz * fz;
      if (along < -0.4 || along > beamLen + e.radius) continue;
      const perp = Math.abs(rx * fz - rz * fx);
      if (perp <= beamWidth + e.radius) {
        this.damageEnemy(e, baseDmg, isHeavy ? 10 : 4.5, isHeavy);
        this.spawnParticles(e.x, 1.3, e.z, 10, new THREE.Color(0xff2a5f), 6.5);
      }
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, isHeavy ? 0.34 : 0.16);
  }

  private fireExoShoulderBlaster(): void {
    let nearest: EnemyEntity | null = null;
    let bestD = 16;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    if (!nearest) return;
    const ang = Math.atan2(nearest.x - this.px, nearest.z - this.pz);
    const dmg = Math.round(22 * (1 + this.upgradeLevels.kinetic_gauntlets * 0.22));
    this.spawnProjectile(this.px, this.pz, Math.sin(ang) * 16, Math.cos(ang) * 16, dmg, true, 1.85);
    synthAudio.playEyeLaser();
  }

  private executeLightHit(): void {
    const powerMult = 1 + this.upgradeLevels.kinetic_gauntlets * 0.22;

    if (this.activePowerup === 'eyelaser') {
      this.fireEyeLaserVolley(powerMult, false);
      return;
    }

    const isFinisher = this.comboStep === 3;
    const isSaber = this.activePowerup === 'lightsaber';
    const isMuscles = this.activePowerup === 'muscles';
    const isExo = this.activePowerup === 'exoskeleton';

    const formMult = isExo ? 2.4 : isMuscles ? 2.15 : isSaber ? 1.55 : 1.0;
    const baseDmg = (isFinisher ? 26 : this.comboStep === 2 ? 17 : 14) * formMult;
    const reach =
      (isSaber ? 4.6 : isExo ? 3.8 : isMuscles ? 3.3 : isFinisher ? 3.15 : 2.65) +
      this.upgradeLevels.shockwave_knuckles * 0.22;

    this.slashArcMesh.position.set(this.px, this.py + 1.05, this.pz);
    this.slashArcMesh.rotation.y = this.pFacing - Math.PI / 2;
    const arcScale =
      (isSaber ? 1.85 : isMuscles || isExo ? 1.5 : isFinisher ? 1.3 : 1.0) +
      this.upgradeLevels.kinetic_gauntlets * 0.05;
    this.slashArcMesh.scale.setScalar(arcScale);
    this.slashArcMat.color.set(
      isSaber
        ? '#38bdf8'
        : isMuscles
          ? '#ff9e44'
          : isExo
            ? '#ffc857'
            : isFinisher
              ? this.heroConfig.accentColor
              : this.heroConfig.energyColor,
    );
    this.slashTimer = 0.15;
    this.slashArcMesh.visible = true;

    if (isSaber) {
      for (const p of this.projectiles) {
        if (p.active && !p.friendly && Math.hypot(p.x - this.px, p.z - this.pz) <= reach + 0.5) {
          p.friendly = true;
          p.vx *= -1.4;
          p.vz *= -1.4;
          p.damage = 28;
          p.mat.color.setHex(0x38bdf8);
          p.mat.emissive.setHex(0x38bdf8);
          this.addCallout('DEFLECT!', '#38bdf8', p.x, 1.8, p.z, 1.05);
        }
      }
    }

    if (isFinisher || isMuscles || isExo) {
      this.spawnShockwave(
        this.px + Math.sin(this.pFacing) * 0.8,
        this.pz + Math.cos(this.pFacing) * 0.8,
        0.4,
        reach,
        new THREE.Color(isMuscles ? 0xff9e44 : isExo ? 0xffc857 : this.heroConfig.energyColor),
        0.28,
      );
    }

    let hitCount = 0;
    const fx = Math.sin(this.pFacing);
    const fz = Math.cos(this.pFacing);
    const kb = (isFinisher ? 9.5 : 4.5) * (isMuscles || isExo ? 1.65 : 1.0);

    for (const e of [...this.enemies]) {
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + e.radius) continue;
      if (!isFinisher && !isSaber && dist > 0.6) {
        const dot = (dx / dist) * fx + (dz / dist) * fz;
        if (dot < 0.15) continue;
      }
      hitCount++;
      this.damageEnemy(e, baseDmg * powerMult, kb, isFinisher || isMuscles || isExo);
    }

    if (hitCount > 0) {
      if (isFinisher || isMuscles || isExo) {
        this.hitstopTimer = 0.042;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.3);
      } else {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.13);
      }
    }
  }

  private executeHeavySmash(): void {
    const powerMult = 1 + this.upgradeLevels.kinetic_gauntlets * 0.22;

    if (this.activePowerup === 'eyelaser') {
      this.fireEyeLaserVolley(powerMult, true);
      return;
    }

    const isMuscles = this.activePowerup === 'muscles';
    const isExo = this.activePowerup === 'exoskeleton';
    const isSaber = this.activePowerup === 'lightsaber';
    const formMult = isExo ? 2.6 : isMuscles ? 2.25 : isSaber ? 1.65 : 1.0;

    const radius =
      (isExo ? 5.2 : isMuscles ? 4.8 : isSaber ? 4.6 : 3.65) *
      (1 + this.upgradeLevels.shockwave_knuckles * 0.28);
    const cx = this.px + Math.sin(this.pFacing) * 1.1;
    const cz = this.pz + Math.cos(this.pFacing) * 1.1;

    synthAudio.playHeavySmash(this.combo);
    this.shakeIntensity = Math.max(this.shakeIntensity, isExo || isMuscles ? 0.56 : 0.42);
    this.playerSquash = 0.28;

    const ringCol = new THREE.Color(
      isExo ? 0xffc857 : isMuscles ? 0xff9e44 : isSaber ? 0x38bdf8 : this.heroConfig.accentColor,
    );
    this.spawnShockwave(cx, cz, 0.4, radius, ringCol, 0.38);
    this.spawnShockwave(cx, cz, 0.2, radius * 0.65, new THREE.Color(this.heroConfig.energyColor), 0.26);
    this.spawnParticles(cx, 0.5, cz, 24, ringCol, 8.2);

    const hitList: EnemyEntity[] = [];
    for (const e of [...this.enemies]) {
      const dist = Math.hypot(e.x - cx, e.z - cz);
      if (dist <= radius + e.radius) {
        hitList.push(e);
        this.damageEnemy(e, 38 * formMult * powerMult, isMuscles || isExo ? 16 : 12.5, true);
      }
    }

    if (hitList.length > 0) {
      this.hitstopTimer = 0.062;
    }

    const chainLvl = this.upgradeLevels.lightning_chain;
    if (chainLvl > 0 && hitList.length > 0) {
      const origin = hitList[0];
      const candidates = this.enemies
        .filter((e) => !hitList.includes(e) && e.hp > 0)
        .sort((a, b) => Math.hypot(a.x - origin.x, a.z - origin.z) - Math.hypot(b.x - origin.x, b.z - origin.z));
      const targets = candidates.slice(0, chainLvl + 1);
      let prevX = origin.x;
      let prevZ = origin.z;
      targets.forEach((t) => {
        if (Math.hypot(t.x - prevX, t.z - prevZ) <= 11) {
          this.spawnLightningArc(prevX, 1.1, prevZ, t.x, 1.1, t.z);
          this.damageEnemy(t, (14 + chainLvl * 10) * powerMult, 4.5, false);
          prevX = t.x;
          prevZ = t.z;
        }
      });
    }
  }

  private executeNovaBurst(): void {
    const novaBonus = 1 + this.upgradeLevels.overdrive_core * 0.22;
    const radius = 7.4 * (1 + this.upgradeLevels.overdrive_core * 0.14);
    const dmg = 72 * novaBonus * (1 + this.upgradeLevels.kinetic_gauntlets * 0.15);

    const healAmt = Math.round(28 * novaBonus);
    this.hp = Math.min(this.maxHp, this.hp + healAmt);
    this.addCallout(`+${healAmt} HP`, '#67f3d5', this.px, 2.2, this.pz, 1.05);

    this.hitstopTimer = 0.075;
    this.shakeIntensity = 0.6;

    this.spawnShockwave(this.px, this.pz, 0.5, radius, new THREE.Color(0xffc857), 0.54);
    this.spawnShockwave(this.px, this.pz, 0.3, radius * 0.78, new THREE.Color(this.heroConfig.energyColor), 0.44);
    this.spawnParticles(this.px, 1.1, this.pz, 44, new THREE.Color(0xffc857), 11.0);

    for (const p of this.projectiles) {
      if (p.active && !p.friendly && Math.hypot(p.x - this.px, p.z - this.pz) <= radius) {
        p.active = false;
        p.mesh.visible = false;
        this.spawnParticles(p.x, 1.0, p.z, 6, new THREE.Color(0x4ee2c0), 4.0);
      }
    }

    for (const e of [...this.enemies]) {
      if (Math.hypot(e.x - this.px, e.z - this.pz) <= radius + e.radius) {
        this.damageEnemy(e, dmg, 15.5, true);
      }
    }
  }

  private checkPerfectDodge(): void {
    for (const e of this.enemies) {
      if (e.state === 'windup' && e.stateTimer < 0.28 && !e.perfectDodgeAwarded) {
        const d = Math.hypot(e.x - this.px, e.z - this.pz);
        if (d < e.telegraphRadius + 1.25) {
          e.perfectDodgeAwarded = true;
          this.awardPerfectDodge();
          return;
        }
      }
    }
    for (const p of this.projectiles) {
      if (p.active && !p.friendly && !p.perfectDodgeAwarded) {
        const d = Math.hypot(p.x - this.px, p.z - this.pz);
        if (d < 1.65) {
          p.perfectDodgeAwarded = true;
          this.awardPerfectDodge();
          return;
        }
      }
    }
  }

  private awardPerfectDodge(): void {
    this.combo += 3;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboMaxTime;
    const chargeMult = 1 + this.upgradeLevels.overdrive_core * 0.3;
    this.overdrive = Math.min(100, this.overdrive + 16 * chargeMult);
    const horrorBonus = this.inHorrorZone ? 1.35 : 1.0;
    this.score += Math.round(
      120 * getComboTier(this.combo, this.upgradeLevels.combo_magnet).multiplier * horrorBonus,
    );
    synthAudio.playPerfectDodge();
    this.spawnShockwave(this.px, this.pz, 0.3, 2.8, new THREE.Color(0x4ee2c0), 0.32);
    this.spawnParticles(this.px, 1.1, this.pz, 16, new THREE.Color(0xffc857), 6.2);
    this.addCallout('PERFECT DODGE!', '#4ee2c0', this.px, 2.5, this.pz, 1.2);
  }

  private damageEnemy(e: EnemyEntity, rawDmg: number, knockback: number, isHeavy: boolean): void {
    const critChance = 0.1 + this.upgradeLevels.power_battery * 0.04;
    const isCrit = Math.random() < critChance;
    const dmg = Math.round(rawDmg * (isCrit ? 1.65 : 1.0));

    e.hp -= dmg;
    e.hitFlash = 1.0;
    e.squash = 0.34;

    const dx = e.x - this.px;
    const dz = e.z - this.pz;
    const len = Math.max(Math.hypot(dx, dz), 0.01);
    const kbResist = e.isBoss ? 0.28 : e.kind === 'brute' || e.kind === 'bonnie' ? 0.55 : 0.9;
    e.vx += (dx / len) * knockback * kbResist;
    e.vz += (dz / len) * knockback * kbResist;

    if ((!e.isBoss && (isHeavy || e.state !== 'attack')) || e.state === 'approach') {
      if (e.kind !== 'brute' || isHeavy) {
        e.state = 'stagger';
        e.stateTimer = isHeavy ? 0.34 : 0.18;
        e.telegraphMesh.visible = false;
      }
    }

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboMaxTime;

    const tier = getComboTier(this.combo, this.upgradeLevels.combo_magnet);
    const horrorBonus = this.inHorrorZone ? 1.35 : 1.0;
    this.score += Math.round(dmg * 4 * tier.multiplier * horrorBonus);

    const chargeMult = 1 + this.upgradeLevels.overdrive_core * 0.3;
    this.overdrive = Math.min(100, this.overdrive + (isHeavy ? 10 : 5.5) * chargeMult);

    if (!isHeavy) {
      synthAudio.playLightHit(this.combo, isCrit);
    }

    const sparkCol = isCrit ? new THREE.Color(0xffc857) : new THREE.Color(this.heroConfig.energyColor);
    this.spawnParticles(e.x, 1.2, e.z, isCrit ? 14 : 8, sparkCol, isHeavy ? 6.5 : 4.5);
    this.addCallout(
      isCrit ? `CRIT ${dmg}!` : `${dmg}`,
      isCrit ? '#ffc857' : '#ffffff',
      e.x + (Math.random() - 0.5) * 0.5,
      e.isBoss ? 3.5 : 2.3,
      e.z,
      isCrit ? 1.25 : 0.95,
    );

    if (e.hp <= 0) {
      this.defeatEnemy(e);
    }
  }

  private defeatEnemy(e: EnemyEntity): void {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    synthAudio.playEnemyKo();
    this.spawnShockwave(e.x, e.z, 0.3, e.isBoss ? 5.8 : 2.6, new THREE.Color(e.bossColor), 0.4);
    this.spawnParticles(e.x, 1.2, e.z, e.isBoss ? 36 : 18, new THREE.Color(e.bossColor), 7.8);
    this.addCallout(
      e.isBoss ? `${e.name.toUpperCase()} KO!` : `${e.name.toUpperCase()} DOWN!`,
      e.bossColor,
      e.x,
      e.isBoss ? 3.3 : 2.4,
      e.z,
      e.isBoss ? 1.45 : 1.08,
    );

    if (e.isBoss || Math.random() < 0.25) {
      this.spawnRandomCityPowerup(e.isBoss && Math.random() < 0.65, e.x, e.z);
    }

    const tier = getComboTier(this.combo, this.upgradeLevels.combo_magnet);
    const horrorBonus = this.inHorrorZone ? 1.35 : 1.0;
    const isFeaturedMinion =
      e.kind === 'bonnie' ||
      e.kind === 'chica' ||
      e.kind === 'foxy' ||
      e.kind === 'boxy' ||
      e.kind === 'yarnaby';
    const baseReward = e.isBoss ? 80 : e.kind === 'brute' ? 30 : isFeaturedMinion ? 24 : 14;
    const totalCoins = Math.round(baseReward * (1 + (tier.multiplier - 1) * 0.35) * horrorBonus);
    const coinCount = e.isBoss ? 10 : isFeaturedMinion || e.kind === 'brute' ? 5 : 3;
    const valPerCoin = Math.max(2, Math.round(totalCoins / coinCount));
    for (let i = 0; i < coinCount; i++) {
      this.spawnCoin(e.x, e.z, valPerCoin);
    }

    this.score += Math.round(baseReward * 22 * tier.multiplier * horrorBonus);
    this.saveHighScore();

    this.scene.remove(e.rig.root);
    this.scene.remove(e.telegraphMesh);
    e.telegraphMesh.geometry.dispose();
    e.telegraphFillMat.dispose();
    (e.hpBarBg.geometry as THREE.BufferGeometry).dispose();
    (e.hpBarBg.material as THREE.Material).dispose();
    (e.hpBarFill.geometry as THREE.BufferGeometry).dispose();
    (e.hpBarFill.material as THREE.Material).dispose();
    e.rig.dispose();
  }

  private damagePlayer(amount: number, fromX: number, fromZ: number, isGroundAttack = false): void {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;
    if (this.activePowerup === 'flight' && isGroundAttack) {
      this.addCallout('FLY OVER!', '#4ee2c0', this.px, 2.8, this.pz, 1.0);
      return;
    }

    const dmg = this.activePowerup === 'muscles' ? Math.max(4, Math.round(amount * 0.6)) : amount;

    if (this.exoShield > 0) {
      this.exoShield = Math.max(0, this.exoShield - dmg);
      this.invulnTimer = 0.45;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
      synthAudio.playExoskeletonStomp();
      this.spawnParticles(this.px, 1.2, this.pz, 10, new THREE.Color(0x38bdf8), 5.0);
      this.addCallout('SHIELD BLOCK!', '#38bdf8', this.px, 2.6, this.pz, 1.0);
      return;
    }

    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.85;
    this.playerHitFlash = 1.0;
    this.playerSquash = 0.3;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
    this.combo = Math.floor(this.combo * 0.5);

    const dx = this.px - fromX;
    const dz = this.pz - fromZ;
    const len = Math.max(Math.hypot(dx, dz), 0.01);
    this.pvx = (dx / len) * 7.5;
    this.pvz = (dz / len) * 7.5;

    synthAudio.playPlayerHurt();
    this.spawnParticles(this.px, 1.0, this.pz, 14, new THREE.Color(0xff4d6d), 5.5);
    this.addCallout(`-${dmg}`, '#ff4d6d', this.px, 2.2, this.pz, 1.15);

    if (this.hp <= 0) {
      this.phase = 'gameover';
      this.heldKeys.clear();
      this.analogX = 0;
      this.analogY = 0;
      this.saveHighScore();
      synthAudio.setMusicActive(false);
      synthAudio.playGameOver();
      this.emitHud();
    }
  }

  // --- Monster, FNaF Animatronic & Boss AI ---

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
      e.squash = THREE.MathUtils.damp(e.squash, 0, 12, dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.max(Math.hypot(dx, dz), 0.001);
      const angleToPlayer = Math.atan2(dx, dz);

      const isRanged = e.kind === 'wraith' || e.kind === 'chica';
      const isRusher = e.kind === 'foxy' || e.kind === 'yarnaby';

      if (e.state === 'stagger') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
        if (e.stateTimer <= 0) e.state = 'approach';
      } else if (e.state === 'approach') {
        e.facing = dampAngle(e.facing, angleToPlayer, 8, dt);

        if (isRanged) {
          const ideal = 6.6;
          const radial = dist > ideal + 1.0 ? 1 : dist < ideal - 1.2 ? -0.75 : 0;
          const strafeDir = e.id % 2 === 0 ? 1 : -1;
          const tx = (dx / dist) * radial + (-dz / dist) * 0.6 * strafeDir;
          const tz = (dz / dist) * radial + (dx / dist) * 0.6 * strafeDir;
          e.vx = THREE.MathUtils.damp(e.vx, tx * e.speed, 6, dt);
          e.vz = THREE.MathUtils.damp(e.vz, tz * e.speed, 6, dt);
          if (e.attackCooldown <= 0 && dist < 11.5) {
            this.beginEnemyWindup(e, angleToPlayer, 0.56);
          }
        } else if (isRusher) {
          // Foxy & Yarnaby rush swiftly from mid-range!
          if (dist > 4.2) {
            e.vx = THREE.MathUtils.damp(e.vx, (dx / dist) * e.speed, 8, dt);
            e.vz = THREE.MathUtils.damp(e.vz, (dz / dist) * e.speed, 8, dt);
          } else {
            e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
          }
          if (e.attackCooldown <= 0 && dist <= 7.0) {
            this.beginEnemyWindup(e, angleToPlayer, 0.48);
          }
        } else {
          const triggerDist = e.isBoss
            ? 4.8
            : e.kind === 'brute' || e.kind === 'bonnie' || e.kind === 'boxy'
              ? 3.3
              : 2.5;
          if (dist > triggerDist * 0.85) {
            e.vx = THREE.MathUtils.damp(e.vx, (dx / dist) * e.speed, 7, dt);
            e.vz = THREE.MathUtils.damp(e.vz, (dz / dist) * e.speed, 7, dt);
          } else {
            e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
          }
          if (e.attackCooldown <= 0 && dist <= triggerDist + (e.isBoss ? 2.4 : 0.45)) {
            const windup = e.isBoss
              ? 0.78
              : e.kind === 'brute' || e.kind === 'bonnie' || e.kind === 'boxy'
                ? 0.65
                : 0.46;
            this.beginEnemyWindup(e, angleToPlayer, windup);
          }
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 12, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 12, dt);
        e.telegraphMesh.visible = true;
        e.telegraphMesh.position.set(e.x, 0.04, e.z);
        e.telegraphMesh.rotation.y = e.attackAngle;
        const pulse = 0.26 + (1 - Math.max(0, e.stateTimer) / 0.8) * 0.42;
        e.telegraphFillMat.opacity = Math.min(0.68, pulse);

        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = isRusher ? 0.36 : 0.28;
          e.telegraphMesh.visible = false;
          this.fireEnemyAttack(e);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, isRusher ? 3.5 : 8, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, isRusher ? 3.5 : 8, dt);
        if (isRusher && Math.hypot(this.px - e.x, this.pz - e.z) <= e.radius + 1.0) {
          this.damagePlayer(12, e.x, e.z, false);
        }
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = e.isBoss ? 0.6 : 0.46;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
        if (e.stateTimer <= 0) {
          e.state = 'approach';
          e.attackCooldown = e.isBoss ? 1.15 : isRanged ? 1.65 : 1.05 + Math.random() * 0.5;
        }
      }

      // Soft separation
      for (const other of this.enemies) {
        if (other === e) continue;
        const sdx = e.x - other.x;
        const sdz = e.z - other.z;
        const minSep = e.radius + other.radius + 0.35;
        const d2 = sdx * sdx + sdz * sdz;
        if (d2 < minSep * minSep && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (minSep - d) * 4.5 * dt;
          e.x += (sdx / d) * push;
          e.z += (sdz / d) * push;
        }
      }

      e.x += e.vx * dt;
      e.z += e.vz * dt;

      const bound = WORLD_HALF_SIZE - e.radius - 0.5;
      e.x = Math.max(-bound, Math.min(bound, e.x));
      e.z = Math.max(-bound, Math.min(bound, e.z));

      // Update enemy visual rig
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.rotation.y = e.facing;

      const baseScale =
        e.kind === 'freddy' ? 1.28 : e.kind === 'bonnie' || e.kind === 'foxy' ? 1.12 : e.kind === 'chica' ? 1.08 : 1.0;
      const s = baseScale * (1 + e.squash * 0.32);
      const sy = baseScale * (1 - e.squash * 0.25);
      e.rig.body.scale.set(s, sy, s);

      const moveSpd = Math.hypot(e.vx, e.vz);
      const stride = Math.sin(this.elapsed * (isRusher ? 12 : 8) + e.id * 1.3) * Math.min(moveSpd / 3.5, 1);
      e.rig.leftLeg.rotation.x = stride * 0.65;
      e.rig.rightLeg.rotation.x = -stride * 0.65;

      // Hinged Jaw Clacking (FNaF Animatronics + Boxy Boo!)
      if (e.rig.jaw) {
        const jawOpen =
          e.state === 'windup' || e.state === 'attack'
            ? 0.42 + Math.sin(this.elapsed * 26) * 0.14
            : 0.08 + Math.max(0, Math.sin(this.elapsed * 4.5 + e.id)) * 0.16;
        e.rig.jaw.rotation.x = jawOpen;
      }

      if (e.kind === 'wraith') {
        e.rig.body.position.y = 0.25 + Math.sin(this.elapsed * 3.5 + e.id) * 0.16;
      } else if (e.kind === 'boxy' && e.state === 'windup') {
        e.rig.body.position.y = 0.55;
      } else if (e.state === 'windup' && (e.kind === 'brute' || e.isBoss || e.kind === 'bonnie')) {
        e.rig.body.position.y = 0.36;
      } else {
        e.rig.body.position.y = Math.abs(stride) * (e.isBoss || e.kind === 'boxy' ? 0.16 : 0.08);
      }

      if (e.kind === 'huggy' || e.kind === 'kissy' || e.kind === 'mommy' || e.kind === 'catnap') {
        if (e.state === 'windup') {
          e.rig.leftArm.rotation.set(-2.3, 0, 0.5);
          e.rig.rightArm.rotation.set(-2.3, 0, -0.5);
        } else if (e.state === 'attack') {
          e.rig.leftArm.rotation.set(-0.6, 0, -0.45);
          e.rig.rightArm.rotation.set(-0.6, 0, 0.45);
        } else {
          const wave = Math.sin(this.elapsed * 7 + e.id) * 0.55;
          e.rig.leftArm.rotation.set(-0.9 + wave * 0.5, 0, 0.4 + Math.cos(this.elapsed * 6) * 0.25);
          e.rig.rightArm.rotation.set(-0.9 - wave * 0.5, 0, -0.4 - Math.cos(this.elapsed * 6) * 0.25);
        }
      } else if (e.kind === 'freddy' || e.kind === 'bonnie' || e.kind === 'foxy' || e.kind === 'chica') {
        const jerk = Math.round(Math.sin(this.elapsed * 6 + e.id) * 2) * 0.14;
        if (e.state === 'windup') {
          e.rig.leftArm.rotation.set(-1.75, 0, 0.2);
          e.rig.rightArm.rotation.set(-2.0, 0, -0.2);
        } else if (e.state === 'attack') {
          e.rig.leftArm.rotation.set(-0.4, 0, 0.1);
          e.rig.rightArm.rotation.set(-0.9, 0, -0.1);
        } else {
          e.rig.leftArm.rotation.set(-0.55 + jerk, 0, 0.12);
          e.rig.rightArm.rotation.set(-0.65 - jerk, 0, -0.12);
        }
      } else if (e.kind === 'zombie') {
        const zSwing = Math.sin(this.elapsed * 6 + e.id) * 0.22;
        e.rig.leftArm.rotation.x = zSwing;
        e.rig.rightArm.rotation.x = -zSwing;
      } else {
        const swing = e.state === 'windup' ? -1.6 : Math.sin(this.elapsed * 8 + e.id) * 0.35;
        e.rig.leftArm.rotation.x = swing;
        e.rig.rightArm.rotation.x = e.state === 'windup' ? -1.6 : -swing;
      }

      if (e.hitFlash > 0.02) {
        e.rig.primaryMat.emissive.setHex(0xffffff);
        e.rig.primaryMat.emissiveIntensity = e.hitFlash * 0.9;
      } else {
        e.rig.primaryMat.emissive.copy(e.rig.baseEmissive);
        e.rig.primaryMat.emissiveIntensity = e.kind === 'wraith' ? 0.35 : 0;
      }

      if (e.hpBarBg.visible) {
        e.hpBarBg.lookAt(this.camera.position);
        const ratio = Math.max(0.001, e.hp / e.maxHp);
        e.hpBarFill.scale.x = ratio;
        const barW =
          e.kind === 'brute' ||
          e.kind === 'bonnie' ||
          e.kind === 'chica' ||
          e.kind === 'foxy' ||
          e.kind === 'boxy' ||
          e.kind === 'yarnaby'
            ? 1.29
            : 0.99;
        e.hpBarFill.position.x = -(1 - ratio) * 0.5 * barW;
      }
    }
  }

  private beginEnemyWindup(e: EnemyEntity, angle: number, duration: number): void {
    e.state = 'windup';
    e.stateTimer = duration;
    e.attackAngle = angle;
    e.facing = angle;
    e.perfectDodgeAwarded = false;
    if (e.isBoss || e.kind === 'brute' || e.kind === 'foxy' || e.kind === 'bonnie') {
      synthAudio.playEnemyTelegraph();
    }
  }

  private fireEnemyAttack(e: EnemyEntity): void {
    if ((e.isBoss && Math.random() < 0.45) || (!e.isBoss && Math.random() < 0.14)) {
      this.triggerMonsterSpeech(e, e.isBoss);
    }
    if (e.kind === 'zombie' || e.kind === 'crawler') {
      const lungeSpd = e.kind === 'crawler' ? 12.5 : 8.5;
      e.vx = Math.sin(e.attackAngle) * lungeSpd;
      e.vz = Math.cos(e.attackAngle) * lungeSpd;
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.5) {
        this.damagePlayer(e.kind === 'crawler' ? 11 : 9, e.x, e.z, false);
      }
    } else if (e.kind === 'wraith') {
      this.spawnProjectile(
        e.x,
        e.z,
        Math.sin(e.attackAngle) * 8.8,
        Math.cos(e.attackAngle) * 8.8,
        11,
        false,
        1.2,
        0xc084fc,
      );
    } else if (e.kind === 'chica') {
      // Chica launches Mr. Cupcake Pink Fireball Orbs!
      for (const offset of [-0.18, 0.18]) {
        const a = e.attackAngle + offset;
        this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 10, false, 1.2, 0xf472b6);
      }
    } else if (e.kind === 'foxy' || e.kind === 'yarnaby') {
      // Foxy Pirate Rush & Yarnaby Rainbow Pounce Dash!
      e.vx = Math.sin(e.attackAngle) * (e.kind === 'foxy' ? 18.5 : 17.0);
      e.vz = Math.cos(e.attackAngle) * (e.kind === 'foxy' ? 18.5 : 17.0);
      synthAudio.playMonsterGrowl(false);
      this.spawnParticles(
        e.x,
        1.0,
        e.z,
        12,
        new THREE.Color(e.kind === 'foxy' ? 0xef4444 : 0xfacc15),
        6.0,
      );
    } else if (e.kind === 'boxy') {
      // Boxy Boo Spring-Loaded Jack-in-the-Box Leap Slam!
      e.vx = Math.sin(e.attackAngle) * 10.5;
      e.vz = Math.cos(e.attackAngle) * 10.5;
      this.spawnShockwave(e.x, e.z, 0.45, e.telegraphRadius, new THREE.Color(0xef4444), 0.36);
      this.spawnParticles(e.x, 0.9, e.z, 16, new THREE.Color(0xfacc15), 6.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(14, e.x, e.z, true);
      }
    } else if (e.kind === 'bonnie') {
      this.spawnShockwave(e.x, e.z, 0.5, e.telegraphRadius, new THREE.Color(0x818cf8), 0.36);
      this.spawnParticles(e.x, 0.8, e.z, 16, new THREE.Color(0x818cf8), 6.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(14, e.x, e.z, true);
      }
    } else if (e.kind === 'brute') {
      this.spawnShockwave(e.x, e.z, 0.5, e.telegraphRadius, new THREE.Color(0xa3e635), 0.35);
      this.spawnParticles(e.x, 0.3, e.z, 16, new THREE.Color(0xa3e635), 5.8);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(15, e.x, e.z, true);
      }
    } else if (e.kind === 'mommy') {
      // Mommy Long Legs Boss: Elastic Whip Slam + Pink Orb Fan!
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 12.2;
      e.vz = Math.cos(e.attackAngle) * 12.2;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xec4899), 0.42);
      this.spawnParticles(e.x, 1.0, e.z, 22, new THREE.Color(0xf472b6), 7.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(15, e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.55, -0.27, 0, 0.27, 0.55]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 10, false, 1.3, 0xec4899);
        }
      }
    } else if (e.kind === 'catnap') {
      // CatNap Boss: Swirling Crimson RED SMOKE Wave + 4-Way Sleep-Mist Orbs!
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 11.4;
      e.vz = Math.cos(e.attackAngle) * 11.4;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf43f5e), 0.48);
      this.spawnShockwave(e.x, e.z, 0.4, e.telegraphRadius * 0.72, new THREE.Color(0xa855f7), 0.38);
      this.spawnParticles(e.x, 1.1, e.z, 28, new THREE.Color(0xf43f5e), 7.5);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.4);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(17, e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.48, -0.16, 0.16, 0.48]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.5, Math.cos(a) * 8.5, 11, false, 1.35, 0xf43f5e);
        }
      }
    } else if (e.kind === 'freddy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 10.5;
      e.vz = Math.cos(e.attackAngle) * 10.5;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf59e0b), 0.44);
      this.spawnParticles(e.x, 0.8, e.z, 22, new THREE.Color(0x38bdf8), 7.0);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(16, e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.45, -0.15, 0.15, 0.45]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.4, Math.cos(a) * 8.4, 11, false, 1.3, 0x38bdf8);
        }
      }
    } else if (e.kind === 'huggy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 11.8;
      e.vz = Math.cos(e.attackAngle) * 11.8;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0x3b82f6), 0.44);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(17, e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.4, 0, 0.4]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.4, Math.cos(a) * 8.4, 12, false, 1.2, 0x3b82f6);
        }
      }
    } else if (e.kind === 'kissy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 12.6;
      e.vz = Math.cos(e.attackAngle) * 12.6;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf472b6), 0.42);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(16, e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.6, -0.3, 0, 0.3, 0.6]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 11, false, 1.2, 0xf472b6);
        }
      }
    }
  }

  private spawnProjectile(
    x: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    friendly: boolean,
    y = 1.05,
    colorHex?: number,
  ): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.friendly = friendly;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vz = vz;
    slot.life = friendly ? 1.8 : 2.8;
    slot.damage = damage;
    slot.perfectDodgeAwarded = false;
    const hex = colorHex ?? (friendly ? 0x38bdf8 : 0xff4d6d);
    slot.mat.color.setHex(hex);
    slot.mat.emissive.setHex(hex);
    slot.mesh.position.set(x, y, z);
    slot.mesh.visible = true;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += dt * 7;
      p.mesh.rotation.x += dt * 5;

      if (p.friendly) {
        for (const e of [...this.enemies]) {
          if (Math.hypot(p.x - e.x, p.z - e.z) < p.radius + e.radius) {
            this.damageEnemy(e, p.damage, 3.5, false);
            p.active = false;
            p.mesh.visible = false;
            break;
          }
        }
      } else {
        const hitDist = Math.hypot(p.x - this.px, p.z - this.pz);
        if (hitDist < p.radius + 0.5) {
          if (this.invulnTimer <= 0) {
            this.damagePlayer(p.damage, p.x, p.z, false);
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
        }
      }

      if (p.life <= 0 || Math.abs(p.x) > WORLD_HALF_SIZE + 3 || Math.abs(p.z) > WORLD_HALF_SIZE + 3) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  // --- Coins, Particles, Shockwaves, Lightning & Callouts ---

  private spawnCoin(x: number, z: number, value: number): void {
    const slot = this.coins.find((c) => !c.active);
    if (!slot) return;
    const angle = Math.random() * Math.PI * 2;
    const spd = 2.5 + Math.random() * 3.0;
    slot.active = true;
    slot.x = x;
    slot.y = 0.9;
    slot.z = z;
    slot.vx = Math.cos(angle) * spd;
    slot.vy = 4.6 + Math.random() * 2.2;
    slot.vz = Math.sin(angle) * spd;
    slot.value = value;
    slot.age = 0;
    slot.mesh.position.set(x, 0.9, z);
    slot.mesh.visible = true;
  }

  private updateCoins(dt: number): void {
    for (const c of this.coins) {
      if (!c.active) continue;
      c.age += dt;
      c.vy -= 14 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < 0.35) {
        c.y = 0.35;
        c.vy = Math.abs(c.vy) * 0.35;
        c.vx *= 0.8;
        c.vz *= 0.8;
      }

      const dx = this.px - c.x;
      const dz = this.pz - c.z;
      const dist = Math.hypot(dx, dz);
      const magnetRange = c.age > 0.6 ? 26 : 5.5;
      if (dist < magnetRange) {
        const pull = c.age > 0.6 ? 22 : 12;
        c.x += (dx / Math.max(dist, 0.01)) * pull * dt;
        c.z += (dz / Math.max(dist, 0.01)) * pull * dt;
        c.y = THREE.MathUtils.damp(c.y, this.py + 1.0, 8, dt);
      }

      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y += dt * 4.5;

      if (dist < 1.1) {
        c.active = false;
        c.mesh.visible = false;
        this.coinBank += c.value;
        synthAudio.playCoinPickup();
      }
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    color: THREE.Color,
    speed: number,
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.vx = Math.cos(theta) * spd;
      p.vy = 2.0 + Math.random() * speed * 0.65;
      p.vz = Math.sin(theta) * spd;
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.size = 0.65 + Math.random() * 0.85;
      p.gravity = 13;
      p.color.copy(color);
      spawned++;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleInst.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.08, p.y + p.vy * dt);
      p.z += p.vz * dt;

      const t = p.life / p.maxLife;
      const s = p.size * t;
      _v2.set(p.x, p.y, p.z);
      _euler.set(p.life * 6, p.life * 8, 0);
      _quat.setFromEuler(_euler);
      _scale.set(s, s, s);
      _mat4.compose(_v2, _quat, _scale);
      this.particleInst.setMatrixAt(i, _mat4);
      this.particleInst.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleInst.instanceMatrix.needsUpdate = true;
      if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;
    }
  }

  private spawnShockwave(
    x: number,
    z: number,
    startR: number,
    endR: number,
    color: THREE.Color,
    maxAge: number,
  ): void {
    const slot = this.shockwaves.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.startR = startR;
    slot.endR = endR;
    slot.mat.color.copy(color);
    slot.mat.opacity = 0.85;
    slot.mesh.position.set(x, 0.06, z);
    slot.mesh.scale.setScalar(startR);
    slot.mesh.visible = true;
  }

  private updateShockwaves(dt: number): void {
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.age += dt;
      const t = s.age / s.maxAge;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const eased = 1 - (1 - t) * (1 - t);
      const r = THREE.MathUtils.lerp(s.startR, s.endR, eased);
      s.mesh.scale.setScalar(r);
      s.mat.opacity = (1 - t) * 0.85;
    }
  }

  private spawnLightningArc(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number): void {
    const slot = this.lightningArcs.find((l) => !l.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.22;
    const pos = slot.line.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const jitter = i === 0 || i === 5 ? 0 : 0.45;
      pos.setXYZ(
        i,
        THREE.MathUtils.lerp(x1, x2, f) + (Math.random() - 0.5) * jitter,
        THREE.MathUtils.lerp(y1, y2, f) + (Math.random() - 0.5) * jitter,
        THREE.MathUtils.lerp(z1, z2, f) + (Math.random() - 0.5) * jitter,
      );
    }
    pos.needsUpdate = true;
    slot.mat.opacity = 1;
    slot.line.visible = true;
  }

  private updateLightningArcs(dt: number): void {
    for (const l of this.lightningArcs) {
      if (!l.active) continue;
      l.age += dt;
      if (l.age >= l.maxAge) {
        l.active = false;
        l.line.visible = false;
        continue;
      }
      l.mat.opacity = 1 - l.age / l.maxAge;
    }
  }

  private addCallout(
    text: string,
    color: string,
    wx: number,
    wy: number,
    wz: number,
    scale = 1,
  ): void {
    this.callouts.push({
      id: this.nextEntityId++,
      text,
      color,
      wx,
      wy,
      wz,
      age: 0,
      maxAge: 0.82,
      scale,
    });
    if (this.callouts.length > 10) this.callouts.shift();
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.age += dt;
      c.wy += dt * 1.4;
      if (c.age >= c.maxAge) this.callouts.splice(i, 1);
    }
  }

  // --- Kid Hero & Rainy Horror City Streets Animations ---

  private updateTitlePose(dt: number): void {
    this.titleSpinAngle += dt * (this.customizingFocus ? 0.62 : 0.35);
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.y = 0.55 + Math.sin(this.titleSpinAngle) * 0.45;
    this.animateHeroIdle(dt);
  }

  private animateHeroIdle(dt: number): void {
    const t = this.elapsed;
    this.hero.body.position.y = this.py + Math.sin(t * 2.8) * 0.04;
    this.hero.body.scale.set(1, 1, 1);
    this.hero.torso.rotation.set(0, 0, 0);
    this.hero.leftArm.rotation.set(0.15 + Math.sin(t * 2.2) * 0.08, 0, 0.14);
    this.hero.rightArm.rotation.set(-0.15 - Math.sin(t * 2.2) * 0.08, 0, -0.14);
    this.hero.leftLeg.rotation.set(0, 0, 0);
    this.hero.rightLeg.rotation.set(0, 0, 0);
    this.animateHeroAccessories(dt, 0.25);
  }

  private animateHeroCombat(dt: number): void {
    const speed = Math.hypot(this.pvx, this.pvz);
    const isFlying = this.activePowerup === 'flight';
    const isExo = this.activePowerup === 'exoskeleton';

    if (speed > 0.4 && this.dashTimer <= 0 && this.attackMode === 'none') {
      this.walkCycle += dt * speed * 1.75;
    }

    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pFacing;
    this.hero.setHitFlash(this.playerHitFlash);

    const sx = 1 + this.playerSquash * 0.35;
    const sy = 1 - this.playerSquash * 0.28;
    this.hero.body.scale.set(sx, sy, sx);

    if (isFlying && this.attackMode === 'none') {
      const bob = Math.sin(this.elapsed * 5.5) * 0.14;
      this.hero.body.position.y = this.py + bob;
      this.hero.torso.rotation.set(0.55 + Math.min(speed / 24, 0.35), 0, 0);
      this.hero.leftArm.rotation.set(-2.3, 0, 0.2);
      this.hero.rightArm.rotation.set(-2.3, 0, -0.2);
      this.hero.leftLeg.rotation.x = 0.55;
      this.hero.rightLeg.rotation.x = 0.35;
      this.hero.flightAuraGroup.rotation.y += dt * 4.5;
    } else if (this.dashTimer > 0) {
      this.hero.torso.rotation.set(0.45, 0, 0);
      this.hero.leftArm.rotation.set(0.9, 0, 0.3);
      this.hero.rightArm.rotation.set(0.9, 0, -0.3);
      this.hero.body.position.y = this.py + 0.22;
    } else if (this.attackMode === 'light') {
      const p = 1 - this.attackTimer / Math.max(this.attackDuration, 0.001);
      const punch = Math.sin(p * Math.PI);
      this.hero.body.position.y = this.py + (this.comboStep === 3 ? punch * 0.4 : 0);
      if (this.comboStep === 1) {
        this.hero.torso.rotation.set(0.18, -punch * 0.75, 0);
        this.hero.leftArm.rotation.set(-1.55 * punch, 0, 0.2);
        this.hero.rightArm.rotation.set(this.activePowerup === 'lightsaber' ? -1.4 * punch : 0.5, 0, -0.2);
      } else if (this.comboStep === 2) {
        this.hero.torso.rotation.set(0.2, punch * 0.85, 0);
        this.hero.rightArm.rotation.set(-1.75 * punch, 0, -0.2);
        this.hero.leftArm.rotation.set(0.5, 0, 0.2);
      } else {
        this.hero.torso.rotation.set(0.15, p * Math.PI * 2, 0);
        this.hero.leftArm.rotation.set(-1.2, 0, 0.9);
        this.hero.rightArm.rotation.set(-1.2, 0, -0.9);
      }
    } else if (this.attackMode === 'heavy') {
      const p = 1 - this.attackTimer / Math.max(this.attackDuration, 0.001);
      const jump = Math.sin(p * Math.PI);
      this.hero.body.position.y = this.py + jump * 0.85;
      const slam = p < 0.4 ? -2.4 : 0.7;
      this.hero.leftArm.rotation.set(slam, 0, 0.25);
      this.hero.rightArm.rotation.set(slam, 0, -0.25);
      this.hero.torso.rotation.set(p < 0.4 ? -0.25 : 0.55, 0, 0);
    } else if (this.attackMode === 'nova') {
      const p = 1 - this.attackTimer / Math.max(this.attackDuration, 0.001);
      this.hero.body.position.y = this.py + Math.sin(p * Math.PI) * 1.1;
      this.hero.torso.rotation.set(-0.2, p * Math.PI * 2, 0);
      this.hero.leftArm.rotation.set(-2.2, 0, 0.85);
      this.hero.rightArm.rotation.set(-2.2, 0, -0.85);
    } else {
      const stride = Math.sin(this.walkCycle) * Math.min(speed / 7, 1);
      this.hero.body.position.y = this.py + Math.abs(stride) * 0.1 + Math.sin(this.elapsed * 3) * 0.025;
      this.hero.torso.rotation.set(Math.min(speed / 28, 0.24), stride * 0.12, 0);
      this.hero.leftLeg.rotation.x = stride * 0.75;
      this.hero.rightLeg.rotation.x = -stride * 0.75;
      this.hero.leftArm.rotation.set(-stride * 0.7, 0, 0.16);
      this.hero.rightArm.rotation.set(
        this.activePowerup === 'lightsaber' ? -0.7 + stride * 0.35 : stride * 0.7,
        0,
        -0.16,
      );
    }

    if (isExo) {
      const stride = Math.sin(this.walkCycle) * Math.min(speed / 7, 1);
      this.hero.exoLeftLeg.rotation.x = stride * 0.65;
      this.hero.exoRightLeg.rotation.x = -stride * 0.65;
      this.hero.exoLeftArm.rotation.x = this.hero.leftArm.rotation.x * 0.9;
      this.hero.exoRightArm.rotation.x = this.hero.rightArm.rotation.x * 0.9;
    }

    this.animateHeroAccessories(dt, Math.min(speed / 6, 1.8) + (isFlying ? 1.2 : 0));
  }

  private animateHeroAccessories(dt: number, wind: number): void {
    const t = this.elapsed;
    this.hero.capeSegments.forEach((seg, idx) => {
      const baseLift = 0.22 + wind * 0.34;
      const wave = Math.sin(t * (5 + wind * 3) - idx * 1.1) * (0.12 + wind * 0.1);
      seg.rotation.x = baseLift + wave;
    });
    this.hero.scarfTails.forEach((tail, idx) => {
      tail.rotation.x = 0.35 + wind * 0.4 + Math.sin(t * 6.5 + idx * 1.4) * 0.16;
      tail.rotation.z = (idx === 0 ? 0.15 : -0.15) + Math.cos(t * 4.5 + idx) * 0.08;
    });
    if (this.hero.orbitRing) {
      this.hero.orbitRing.rotation.z += dt * (1.8 + wind * 1.2);
      this.hero.orbitRing.rotation.y = Math.sin(t * 2) * 0.22;
    }
  }

  private updateCityStreetsAmbience(dt: number): void {
    const t = this.elapsed;
    const isHorror = this.getCurrentLevelDef().lightingPreset === 'horror';

    // 1. Soft Twilight Drizzle ONLY in Horror-Themed Levels
    if (isHorror) {
      const seeds = this.world.rainSeeds;
      _quat.setFromEuler(_euler.set(0.06, 0, -0.04));
      _scale.set(1, 1, 1);
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        s.y -= s.speed * dt;
        if (s.y < 0.2) s.y = 16.5;
        _v2.set(this.px + s.x, s.y, this.pz + s.z);
        _mat4.compose(_v2, _quat, _scale);
        this.world.rainMesh.setMatrixAt(i, _mat4);
      }
      this.world.rainMesh.instanceMatrix.needsUpdate = true;

      // 2. Warm Flickering Streetlights ONLY in Horror-Themed Levels
      this.world.flickerLamps.forEach((lamp, idx) => {
        const mat = lamp.material as THREE.MeshStandardMaterial;
        const flicker = Math.sin(t * 15 + idx * 4.3) * Math.sin(t * 4.7 + idx);
        mat.emissiveIntensity = flicker > 0.58 ? 0.55 : 2.4;
      });
    }

    // 3. Cute Police Cruiser Red & Blue Lightbar
    const policeToggle = Math.floor(t * 6.5) % 2 === 0;
    (this.world.policeRedMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = policeToggle
      ? isHorror
        ? 3.4
        : 1.6
      : 0.2;
    (this.world.policeBlueMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = policeToggle
      ? 0.2
      : isHorror
        ? 3.4
        : 1.6;

    // 4. Toy Star Beacons & District Plaza Glow
    this.world.beaconLights.forEach((b, idx) => {
      b.rotation.y += dt * 1.8;
      const mat = b.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isHorror ? 1.4 + Math.sin(t * 4.2 + idx * 2.1) * 0.6 : 0.35;
    });
    this.world.horrorMistMeshes.forEach((m, idx) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = isHorror
        ? 0.14 + Math.sin(t * 1.4 + idx * 2.0) * 0.04
        : 0.05;
    });
  }

  private updateCamera(dt: number): void {
    let targetFrustum = 15.2;
    if (this.phase === 'title') {
      targetFrustum = this.customizingFocus ? 7.2 : 9.0;
      _v3.set(this.customizingFocus ? 0 : -1.5, 1.1, this.customizingFocus ? 0.4 : 1.4);
    } else if (this.phase === 'upgrade' || this.phase === 'levelclear') {
      targetFrustum = 10.2;
      _v3.set(this.px, 1.1, this.pz);
    } else {
      targetFrustum = this.activePowerup === 'flight' ? 17.5 : this.attackMode === 'nova' ? 13.2 : 15.2;
      _v3.set(this.px, 0.9 + this.py * 0.4, this.pz);
    }

    this.camFocus.x = THREE.MathUtils.damp(this.camFocus.x, _v3.x, 7.2, dt);
    this.camFocus.y = THREE.MathUtils.damp(this.camFocus.y, _v3.y, 7.2, dt);
    this.camFocus.z = THREE.MathUtils.damp(this.camFocus.z, _v3.z, 7.2, dt);

    this.keyLight.position.set(this.camFocus.x + 16, 22, this.camFocus.z + 12);
    this.keyLight.target.position.set(this.camFocus.x, 0, this.camFocus.z);
    this.keyLight.target.updateMatrixWorld();

    const prevFrustum = this.camFrustum;
    this.camFrustum = THREE.MathUtils.damp(this.camFrustum, targetFrustum, 5.5, dt);
    if (Math.abs(this.camFrustum - prevFrustum) > 0.002) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(this.container.clientHeight || window.innerHeight, 1);
      const aspect = w / h;
      this.camera.left = (-this.camFrustum * aspect) / 2;
      this.camera.right = (this.camFrustum * aspect) / 2;
      this.camera.top = this.camFrustum / 2;
      this.camera.bottom = -this.camFrustum / 2;
      this.camera.updateProjectionMatrix();
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 1.2;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 1.0;

    const orbitOffset = this.phase === 'title' ? Math.sin(this.elapsed * 0.25) * 2.0 : 0;
    this.camera.position.set(
      this.camFocus.x + 18 + orbitOffset + sx,
      this.camFocus.y + 16.5 + sy,
      this.camFocus.z + 18 - orbitOffset * 0.7,
    );
    this.camera.lookAt(this.camFocus);
  }

  // --- HUD Snapshot Emission ---

  private emitHud(): void {
    const projectedCallouts: FloatingCallout[] = this.callouts.map((c) => {
      _proj.set(c.wx, c.wy, c.wz).project(this.camera);
      return {
        id: c.id,
        text: c.text,
        color: c.color,
        x: (_proj.x + 1) * 0.5,
        y: (1 - _proj.y) * 0.5,
        scale: c.scale * (1 - (c.age / c.maxAge) * 0.25),
      };
    });

    const bosses: BossHudInfo[] = this.enemies
      .filter((e) => e.isBoss)
      .map((e) => ({
        id: e.id,
        kind: e.kind as BossHudInfo['kind'],
        name: e.name,
        color: e.bossColor,
        hpRatio: Math.max(0, e.hp / e.maxHp),
        portraitUrl:
          e.kind === 'huggy'
            ? HUGGY_PORTRAIT_URL
            : e.kind === 'kissy'
              ? KISSY_PORTRAIT_URL
              : e.kind === 'mommy'
                ? MOMMY_PORTRAIT_URL
                : e.kind === 'catnap'
                  ? CATNAP_PORTRAIT_URL
                  : FREDDY_PORTRAIT_URL,
      }));

    const blips: MinimapBlip[] = [];
    for (const e of this.enemies) {
      blips.push({
        x: e.x / WORLD_HALF_SIZE,
        z: e.z / WORLD_HALF_SIZE,
        kind: e.isBoss ? 'boss' : 'enemy',
        color: e.bossColor,
      });
    }
    for (const p of this.pickups) {
      const def = POWERUP_CATALOG[p.type];
      blips.push({
        x: p.x / WORLD_HALF_SIZE,
        z: p.z / WORLD_HALF_SIZE,
        kind: def.rare ? 'rare' : 'powerup',
        color: def.color,
      });
    }

    const projectedSpeech: MonsterSpeechBubble[] = this.speechBubbles.map((b) => {
      _proj.set(b.wx, b.wy, b.wz).project(this.camera);
      return {
        id: b.id,
        speaker: b.speaker,
        text: b.text,
        color: b.color,
        x: (_proj.x + 1) * 0.5,
        y: (1 - _proj.y) * 0.5,
      };
    });

    const dashCdMax = Math.max(0.32, 0.9 * Math.pow(0.82, this.upgradeLevels.starlight_boots));
    const lvlDef = this.getCurrentLevelDef();

    this.onHudUpdate({
      phase: this.phase,
      level: this.level,
      levelName: lvlDef.name,
      cityBlock: this.cityBlock,
      cityBlockName: this.getCityBlockName(this.cityBlock),
      lightingPreset: lvlDef.lightingPreset,
      completedLevels: [...this.completedLevels],
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      exoShield: Math.ceil(this.exoShield),
      overdrive: Math.floor(this.overdrive),
      dashCooldownRatio: Math.max(0, Math.min(1, this.dashCooldown / dashCdMax)),
      heavyCooldownRatio: Math.max(0, Math.min(1, this.heavyCooldown / 0.95)),
      wave: this.wave,
      wavesInLevel: lvlDef.wavesCount,
      endless: this.endless,
      zoneName: this.zoneName,
      inHorrorZone: this.inHorrorZone,
      enemiesRemaining: this.enemies.length,
      bosses,
      activePowerup: this.activePowerup,
      powerupRemaining: Math.ceil(this.powerupTimer),
      powerupRatio:
        this.activePowerup && this.powerupMaxDuration > 0
          ? Math.max(0, this.powerupTimer / this.powerupMaxDuration)
          : 0,
      score: this.score,
      highScore: Math.max(this.score, this.highScore),
      coins: this.coinBank,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboTimerRatio: this.combo > 0 ? Math.max(0, this.comboTimer / this.comboMaxTime) : 0,
      comboTier: getComboTier(this.combo, this.upgradeLevels.combo_magnet),
      upgradeLevels: { ...this.upgradeLevels },
      shopOffers: [...this.shopOffers],
      rerollCost: this.rerollCost,
      bannerText: this.bannerText,
      callouts: projectedCallouts,
      speechBubbles: projectedSpeech,
      playerNormX: this.px / WORLD_HALF_SIZE,
      playerNormZ: this.pz / WORLD_HALF_SIZE,
      blips,
    });
  }

  private saveHighScore(): void {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore
      }
    }
  }

  private clearEnemies(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      this.scene.remove(e.telegraphMesh);
      e.telegraphMesh.geometry.dispose();
      e.telegraphFillMat.dispose();
      (e.hpBarBg.geometry as THREE.BufferGeometry).dispose();
      (e.hpBarBg.material as THREE.Material).dispose();
      (e.hpBarFill.geometry as THREE.BufferGeometry).dispose();
      (e.hpBarFill.material as THREE.Material).dispose();
      e.rig.dispose();
    }
    this.enemies = [];
  }

  private clearProjectiles(): void {
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private clearCoins(): void {
    for (const c of this.coins) {
      c.active = false;
      c.mesh.visible = false;
    }
  }

  private clearPickups(): void {
    for (const p of this.pickups) {
      this.scene.remove(p.mesh);
    }
    this.pickups = [];
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(this.tick, 32);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    synthAudio.setMusicActive(false);
    synthAudio.stopGroove();
    synthAudio.stopSpeech();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearEnemies();
    this.clearPickups();
    this.hero.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.envTexture?.dispose();
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());

    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
