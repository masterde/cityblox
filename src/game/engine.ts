import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { synthAudio } from './audio';
import { ComicLook } from './comicLook';
import { createLobbySet, LobbySet } from './lobbySet';
import { RealisticLook } from './realisticLook';
import { createRealisticBoxy } from './realisticBoxy';
import { createRealisticLobby } from './realisticLobby';
import { getLookMode, SceneLook } from './sceneLook';
import { createHeroRig, HeroRig } from './models';
import { createEnemyRig, EnemyKind, EnemyRig } from './monsters';
import { createProceduralTextureSet, ProceduralTextureSet } from './textures';
import {
  ActiveChaseHud,
  BossHudInfo,
  CAMPAIGN_CATALOG,
  CAMPAIGN_CHAPTER_ORDER,
  CampaignDefinition,
  CampaignEncounterDef,
  CampaignEnemyKind,
  CampaignId,
  FloatingCallout,
  GamePhase,
  getComboTier,
  getEnemyPortraitUrl,
  HeroCustomization,
  HudSnapshot,
  INITIAL_UPGRADE_LEVELS,
  KID_PORTRAIT_URL,
  MinimapBlip,
  MonsterSpeechBubble,
  BAG_STACK_LIMIT,
  createEmptyBag,
  POWERUP_CATALOG,
  POWERUP_ORDER,
  PowerupType,
  StoryBeatInfo,
  UPGRADE_CATALOG,
  UpgradeId,
} from './types';
import { PadReader, rumble } from './gamepad';
import { characterVoices, VoiceTrigger } from './voices';
import { CampaignWorldDecor, createCampaignWorld, createPowerupMesh } from './world';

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

// Isometric screen-aligned directions (camera sits along +X, +Y, +Z)
const ISO_UP = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);
const ISO_RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);

const WORLD_HALF_SIZE = 34;
const HIGH_SCORE_KEY = 'cityblox_highscore_v1';
const COMPLETED_CAMPAIGNS_KEY = 'cityblox_completed_campaigns_v1';

interface EnemyEntity {
  id: number;
  kind: CampaignEnemyKind;
  name: string;
  bossColor: string;
  isBoss: boolean;
  isFinalBoss: boolean;
  enraged: boolean;
  halfHpSpoken: boolean;
  damageScale: number;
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
  /** Seconds before a heavy hit can break this villain's stance again. */
  guardTimer: number;
  /** Seconds spent pushing against props without getting anywhere; negative while walking through them. */
  blockedTime: number;
  /** Attacks still to come in the current string. */
  followUps: number;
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

/** Field of view of the realistic look's camera, in degrees. */
const LENS_FOV = 28;

/** Tall paned windows, used to shape a spotlight. */
function createWindowPattern(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 512, 512);
  c.filter = 'blur(3px)';
  c.fillStyle = '#fff';
  for (let w = 0; w < 3; w++) {
    for (let col = 0; col < 2; col++) {
      for (let row = 0; row < 4; row++) c.fillRect(62 + w * 138 + col * 52, 92 + row * 84, 44, 74);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  private camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  private focusDistance = 30;
  private textures: ProceduralTextureSet;
  private world: CampaignWorldDecor;
  private hero: HeroRig;
  private heroConfig: HeroCustomization;
  private envTexture: THREE.Texture | null = null;

  // Prototype looks (null with ?look=classic)
  private lookMode = getLookMode();
  private look: SceneLook | null = null;
  private lobbySet: LobbySet | null = null;
  private lobbySpot: THREE.SpotLight | null = null;
  private windowSpot: THREE.SpotLight | null = null;
  private windowPattern: THREE.Texture | null = null;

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
  private reactionVoiceCooldown = 0;
  private nextEntityId = 1;

  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];

  // Game Loop
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;

  // Campaign Mode State (Continuous 3-Act Underground Power Grid Campaign)
  private phase: GamePhase = 'title';
  private campaignId: CampaignId = 'poppy';
  private completedCampaigns: CampaignId[] = [];
  private encounterIndex = 0; // 0-based index into CAMPAIGN_CATALOG[campaignId].encounters
  private encounterStage: 'explore' | 'fighting' | 'boss' | 'chase' = 'explore';
  private currentRoomName = 'Reception Lobby';
  private chapterTransitionDelay = 0;
  private nextChapterPending: CampaignId | null = null;

  // Zero-Idle-Time Interactive Director (Switches, Blast Doors, Chases, Tunnel Run & Story Beats)
  private roomSwitchState: 'none' | 'locked' | 'opened' = 'none';
  private activeSwitchPos: { x: number; z: number } | null = null;
  private sprintBoostTimer = 0;
  private speedPadCooldown = 0;
  private storyBeat: StoryBeatInfo | null = null;
  private storyBeatTimer = 0;
  private activeChase: ActiveChaseHud | null = null;
  private chaseBeamAngle = 0;
  private chaseHazardCooldown = 0;
  private tunnelStage: 0 | 1 | 2 = 0;
  private surgeWallZ = 34;

  private score = 0;
  private highScore = 0;
  private coinBank = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private comboMaxTime = 4.5;
  private upgradeLevels: Record<UpgradeId, number> = { ...INITIAL_UPGRADE_LEVELS };
  private shopOffers: UpgradeId[] = [];
  private rerollCost = 15;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private powerupSpawnTimer = 11.0;

  // Player Physics & Powerup State
  private px = 0;
  private pz = 22;
  private py = 0;
  private pvx = 0;
  private pvz = 0;
  private pFacing = Math.PI;
  private hp = 100;
  private maxHp = 100;
  private exoShield = 0;
  private overdrive = 0;
  private invulnTimer = 0;
  private playerHitFlash = 0;
  private playerSquash = 0;
  private walkCycle = 0;

  private bag = createEmptyBag();
  /** Bag slot a controller has picked. */
  private bagCursor = 0;
  private pad = new PadReader();
  private padPhase: GamePhase = 'title';
  private padSteering = false;
  private bagFullNoticeAt = 0;
  private activePowerup: PowerupType | null = null;
  private powerupTimer = 0;
  private powerupMaxDuration = 16;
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
  private camFocus = new THREE.Vector3(0, 1.0, 14);
  private camFrustum = 10.0;
  private shakeIntensity = 0;
  private titleSpinAngle = 0;
  private customizingFocus = false;

  // Input state (Keyboard + Roblox-style iPad Virtual Thumbstick)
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

    const initCamp = this.getCampaignDef();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initCamp.skyHex);
    this.fog = new THREE.FogExp2(initCamp.skyHex, initCamp.fogDensity);
    this.scene.fog = this.fog;

    // Safe PMREM environment lighting for metallic & clearcoat PBR realism
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTexture;
      pmrem.dispose();
    } catch {
      this.envTexture = null;
    }

    const aspect = (container.clientWidth || 1) / Math.max(container.clientHeight || 1, 1);
    if (this.isSoftwareGl) this.lookMode = 'classic';
    this.camera = this.lookMode === 'realistic' ? new THREE.PerspectiveCamera(LENS_FOV, aspect, 1, 160) : new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      0.1,
      200,
    );
    this.camera.position.set(18, 17, 32);
    this.camera.lookAt(this.camFocus);

    // Realistic Indoor PBR Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x7aa4e8, 0x1d1c2e, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xeef5ff, 1.85);
    this.keyLight.position.set(16, 22, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 70;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 22;
    this.keyLight.shadow.camera.bottom = -22;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 2.5;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xff9a52, 0.72);
    this.rimLight.position.set(-15, 13, -14);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso);

    this.world = createCampaignWorld(this.textures, WORLD_HALF_SIZE);
    this.scene.add(this.world.group);
    if (this.lookMode === 'comic') this.setupComicLook();
    if (this.lookMode === 'realistic') this.setupRealisticLook();
    this.applyCampaignVisuals(this.campaignId);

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
    for (let i = 0; i < 36; i++) {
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

    if (this.look) {
      this.look.apply(this.scene);
      this.look.glow(partMat, 2.6);
      this.look.glow(this.slashArcMat, 2.4);
      this.shockwaves.forEach((w) => this.look?.glow(w.mat, 1.7));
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
      const camps = localStorage.getItem(COMPLETED_CAMPAIGNS_KEY);
      if (camps) {
        const parsed = JSON.parse(camps);
        if (Array.isArray(parsed)) {
          this.completedCampaigns = CAMPAIGN_CHAPTER_ORDER.filter((c) => parsed.includes(c));
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveCompletedCampaign(id: CampaignId): void {
    if (!this.completedCampaigns.includes(id)) {
      this.completedCampaigns = [...this.completedCampaigns, id];
      try {
        localStorage.setItem(COMPLETED_CAMPAIGNS_KEY, JSON.stringify(this.completedCampaigns));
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

  private getCampaignDef(): CampaignDefinition {
    return CAMPAIGN_CATALOG[this.campaignId];
  }

  private getCurrentEncounter(): CampaignEncounterDef | null {
    const list = this.getCampaignDef().encounters;
    return this.encounterIndex >= 0 && this.encounterIndex < list.length
      ? list[this.encounterIndex]
      : null;
  }

  private setupComicLook(): void {
    this.look = new ComicLook(this.renderer, this.scene, this.camera as THREE.OrthographicCamera);
    this.look.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );

    this.lobbySet = createLobbySet();
    this.scene.add(this.lobbySet.group);

    // One hard-edged lamp over the lobby, from screen-left so shadows fall across the floor
    this.lobbySpot = new THREE.SpotLight(0xffd6a0, 3000, 60, 0.4, 0.1, 2);
    this.lobbySpot.position.set(-9, 21, 21);
    this.lobbySpot.target.position.set(0, 0, 13);
    this.lobbySpot.castShadow = true;
    this.lobbySpot.shadow.mapSize.set(2048, 2048);
    this.lobbySpot.shadow.camera.near = 8;
    this.lobbySpot.shadow.bias = -0.0004;
    this.lobbySpot.shadow.normalBias = 0.03;
    this.scene.add(this.lobbySpot, this.lobbySpot.target);

    // The factory floor and baked light pools were tuned for flat front light
    this.world.group.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mat?.map === this.textures.factoryLobbyTileAlbedo) mat.color.setHex(0x9a8fc4);
      if (mat?.map === this.textures.factoryConcreteAlbedo) mat.color.setHex(0x8f93c8);
      if (mat?.map === this.textures.lightPoolTexture) mat.opacity *= 0.3;
      if (mat?.color?.getHex() === 0xeab308) mat.color.setHex(0x54406a);
      const geo = (o as THREE.Mesh).geometry as THREE.CylinderGeometry | undefined;
      if (geo?.type === 'CylinderGeometry' && geo.parameters.radiusTop === 0.18) o.scale.set(0.5, 1, 0.5);
    });
  }

  private setupRealisticLook(): void {
    const look = new RealisticLook(this.renderer, this.scene, this.camera as THREE.PerspectiveCamera);
    this.look = look;
    look.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );
    this.scene.environment = look.environment;

    const lobby = createRealisticLobby();
    this.lobbySet = lobby;
    this.scene.add(lobby.group);
    look.addMirrorFloor(lobby.floor);
    this.world.wetFloors.forEach((floor) => look.addMirrorFloor(floor));

    const spot = (color: number, power: number, angle: number, softness: number): THREE.SpotLight => {
      const light = new THREE.SpotLight(color, power, 70, angle, softness, 2);
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.camera.near = 6;
      light.shadow.bias = -0.0003;
      light.shadow.normalBias = 0.03;
      this.scene.add(light, light.target);
      return light;
    };
    // A warm ceiling lamp, and moonlight falling through tall windows on the left
    this.lobbySpot = spot(0xffcf98, 4200, 0.56, 0.7);
    this.lobbySpot.position.set(-4, 19, 9);
    this.lobbySpot.target.position.set(0.5, 0, 12.5);
    this.lobbySpot.shadow.radius = 7;
    this.windowPattern = createWindowPattern();
    this.windowSpot = spot(0x8fb6ff, 5200, 0.42, 0.2);
    this.windowSpot.position.set(-22, 17, 22);
    this.windowSpot.target.position.set(1, 0, 12);
    this.windowSpot.shadow.radius = 3;
    this.windowSpot.map = this.windowPattern;

    this.world.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mat) return;
      if (mat.map === this.textures.lightPoolTexture) mat.opacity *= 0.12;
      if (mat.map === this.textures.factoryLobbyTileAlbedo) mesh.visible = false; // replaced by the waxed floor
      if (mat.color?.getHex() === 0xeab308) mat.color.setHex(0x7a5a1c);
      if (mat.map === this.textures.factoryConcreteAlbedo) {
        mat.color.setHex(0x8a8580);
        look.addMirrorFloor(mesh);
      }
      // The wayfinding cable becomes a thin rope light
      const geo = mesh.geometry as THREE.CylinderGeometry | undefined;
      if (geo?.type === 'CylinderGeometry' && geo.parameters.radiusTop === 0.18) {
        mesh.scale.set(0.3, 1, 0.3);
        mat.emissiveIntensity = 1.4;
      }
    });
  }

  private applyRealisticFactoryLighting(): void {
    this.scene.environmentIntensity = 0.3;
    this.hemiLight.color.setHex(0x9fb0c8);
    this.hemiLight.groundColor.setHex(0x2a1d14);
    this.hemiLight.intensity = 0.22;
    this.keyLight.color.setHex(0xa9bedd);
    this.keyLight.intensity = 0.35;
    this.keyLight.shadow.radius = 5;
    this.rimLight.color.setHex(0xa8c6ff);
    this.rimLight.intensity = 1.6;
    this.renderer.toneMappingExposure = 1.45;
    (this.scene.background as THREE.Color).setHex(0x07080a);
    this.fog.color.setHex(0x07080a);
  }

  private applyComicFactoryLighting(): void {
    this.scene.environmentIntensity = 0.12;
    this.hemiLight.color.setHex(0x6a6cf0);
    this.hemiLight.groundColor.setHex(0x2a1040);
    this.hemiLight.intensity = 1.15;
    this.keyLight.color.setHex(0x9fa8ff);
    this.keyLight.intensity = 1.0;
    this.rimLight.color.setHex(0x58c8ff);
    this.rimLight.intensity = 1.5;
    this.renderer.toneMappingExposure = 1.1;
    (this.scene.background as THREE.Color).setHex(0x0a0716);
    this.fog.color.setHex(0x0a0716);
  }

  private applyCampaignVisuals(id: CampaignId): void {
    this.campaignId = id;
    const camp = CAMPAIGN_CATALOG[id];
    this.world.setCampaignMap(id);
    (this.scene.background as THREE.Color).setHex(camp.skyHex);
    this.fog.color.setHex(camp.skyHex);
    this.fog.density = camp.fogDensity;
    synthAudio.setDaylightMode(false);

    if (id === 'poppy') {
      // Playtime Co. Toy Factory — crisp industrial fluorescent overhead + cool steel fill
      this.scene.environmentIntensity = 0.42;
      this.hemiLight.color.setHex(0x88b4f8);
      this.hemiLight.groundColor.setHex(0x1f1930);
      this.hemiLight.intensity = 0.78;
      this.keyLight.color.setHex(0xeaf2ff);
      this.keyLight.intensity = 1.85;
      this.rimLight.color.setHex(0xf472b6);
      this.rimLight.intensity = 0.65;
      this.renderer.toneMappingExposure = 1.15;
    } else if (id === 'tunnel') {
      // Secret Underground Power Tunnel — high-voltage amber conduits & crimson emergency strobes
      this.scene.environmentIntensity = 0.4;
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x141624);
      this.hemiLight.intensity = 0.7;
      this.keyLight.color.setHex(0xffedd5);
      this.keyLight.intensity = 1.75;
      this.rimLight.color.setHex(0x06b6d4);
      this.rimLight.intensity = 0.85;
      this.renderer.toneMappingExposure = 1.16;
    } else if (id === 'carnival') {
      // Midnight Carnival — moonlight against warm festoon bulbs
      this.scene.environmentIntensity = 0.34;
      this.hemiLight.color.setHex(0x8fa6d8);
      this.hemiLight.groundColor.setHex(0x2a1a12);
      this.hemiLight.intensity = 0.55;
      this.keyLight.color.setHex(0xb8c8ff);
      this.keyLight.intensity = 1.3;
      this.rimLight.color.setHex(0xff9a5c);
      this.rimLight.intensity = 1.1;
      this.renderer.toneMappingExposure = 1.6;
    } else if (id === 'downtown') {
      // Cityblox Downtown — cold rain and neon
      this.scene.environmentIntensity = 0.36;
      this.hemiLight.color.setHex(0x86a4d8);
      this.hemiLight.groundColor.setHex(0x1c1a20);
      this.hemiLight.intensity = 0.58;
      this.keyLight.color.setHex(0xaec6f4);
      this.keyLight.intensity = 1.25;
      this.rimLight.color.setHex(0xff7a5a);
      this.rimLight.intensity = 1.0;
      this.renderer.toneMappingExposure = 1.6;
    } else {
      // Freddy Fazbear's Family Diner — warm pizzeria spotlight + cozy retro stage contrast
      this.scene.environmentIntensity = 0.46;
      this.hemiLight.color.setHex(0xffd296);
      this.hemiLight.groundColor.setHex(0x1c1428);
      this.hemiLight.intensity = 0.72;
      this.keyLight.color.setHex(0xffe1b0);
      this.keyLight.intensity = 1.9;
      this.rimLight.color.setHex(0x818cf8);
      this.rimLight.intensity = 0.68;
      this.renderer.toneMappingExposure = 1.14;
    }

    if (this.look) {
      if (id === 'poppy' && this.lookMode === 'realistic') this.applyRealisticFactoryLighting();
      if (id === 'poppy' && this.lookMode === 'comic') this.applyComicFactoryLighting();
      if (this.lobbySpot) this.lobbySpot.visible = id === 'poppy';
      if (this.windowSpot) this.windowSpot.visible = id === 'poppy';
      this.rimLight.position.set(11, 3, -15);
    }
  }

  // --- Public API for React & Roblox-Style iPad Touch Controls ---

  public setAnalogMove(screenX: number, screenY: number): void {
    this.analogX = Math.max(-1, Math.min(1, screenX));
    this.analogY = Math.max(-1, Math.min(1, screenY));
  }

  public updateHeroCustomization(config: HeroCustomization): void {
    this.heroConfig = { ...config };
    this.hero.applyCustomization(config);
    this.look?.apply(this.hero.root);
    this.slashArcMat.color.set(config.energyColor);
    this.spawnParticles(this.px, 1.1, this.pz, 10, new THREE.Color(config.energyColor), 3.2);
  }

  public setCustomizingFocus(active: boolean): void {
    this.customizingFocus = active;
  }

  public selectCampaign(id: CampaignId): void {
    this.applyCampaignVisuals(id);
    this.currentRoomName = CAMPAIGN_CATALOG[id].encounters[0]?.roomName ?? '';
    this.emitHud();
  }

  public startNewRun(): void {
    this.startCampaign('poppy', false);
  }

  /** After a defeat: the same fight again, with upgrades, coins and the bag kept. */
  public retryFight(): void {
    if (this.phase !== 'gameover') return;
    this.setActivePowerup(null);
    this.startCampaign(this.campaignId, true, this.encounterIndex);
  }

  /** `retryFrom` starts the act at that fight, for another go after a defeat. */
  public startCampaign(id?: CampaignId, keepProgress = false, retryFrom?: number): void {
    const targetId = id ?? this.campaignId;
    synthAudio.unlock();
    synthAudio.stopSpeech();
    characterVoices.stop();

    this.applyCampaignVisuals(targetId);
    const camp = this.getCampaignDef();

    synthAudio.setMusicActive(true);
    synthAudio.setHorrorIntensity(0.24);
    synthAudio.playUpgradeSelect();

    this.clearEnemies();
    this.clearProjectiles();
    this.clearCoins();
    this.clearPickups();
    this.callouts = [];
    this.speechBubbles = [];

    this.encounterIndex = retryFrom ?? 0;
    this.encounterStage = 'explore';
    this.chapterTransitionDelay = 0;
    this.nextChapterPending = null;
    this.roomSwitchState = 'none';
    this.activeSwitchPos = null;
    this.sprintBoostTimer = 0;
    this.speedPadCooldown = 0;
    this.storyBeat = null;
    this.storyBeatTimer = 0;
    this.activeChase = null;
    this.chaseBeamAngle = 0;
    this.chaseHazardCooldown = 0;
    this.tunnelStage = 0;
    this.surgeWallZ = 34;
    this.world.configureSwitchAndDoor(null);
    this.world.setSurgeWallZ(34, false);
    this.world.setChaseBeam(false);

    if (!keepProgress) {
      this.score = 0;
      // Starting at a later act: coins for the upgrades the hero would have bought on the way
      this.coinBank = (camp.chapterNumber - 1) * LATE_START_COINS;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.upgradeLevels = { ...INITIAL_UPGRADE_LEVELS };
      this.maxHp = 100;
      this.hp = 100;
      this.overdrive = 35;
    } else {
      this.combo = 0;
      this.comboTimer = 0;
      this.hp = this.maxHp;
      this.overdrive = Math.min(100, this.overdrive + 30);
    }
    this.rerollCost = 15;

    // A retry begins where the fight before it ended
    const lastFight = camp.encounters[this.encounterIndex - 1];
    this.px = lastFight?.spawnX ?? camp.playerStartX;
    this.pz = lastFight?.spawnZ ?? camp.playerStartZ;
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
    this.reactionVoiceCooldown = 0;
    if (!keepProgress) {
      this.setActivePowerup(null);
      this.bag = createEmptyBag();
    }

    this.phase = 'playing';
    this.camFocus.set(this.px, 1.0, this.pz);

    if (targetId === 'tunnel') {
      // ACT 2: SECRET UNDERGROUND POWER TUNNEL (Live High-Speed Escape Bridge!)
      this.setupTunnelRun();
    } else {
      // Place starter powerups right beside Ahmed for instant action
      if (retryFrom === undefined) {
        this.spawnPowerupPickup('lightsaber', this.px - 4.6, this.pz - 3.2);
        this.spawnPowerupPickup('muscles', this.px + 4.6, this.pz - 3.2);
      }

      const first = camp.encounters[this.encounterIndex];
      if (first) {
        this.setupNextRoomApproach(first);
        this.bannerText = `ACT ${camp.chapterNumber}: ${camp.venueName.toUpperCase()}`;
        this.bannerTimer = 3.2;
      }
    }

    this.emitHud();
  }

  public advanceToNextChapter(): void {
    const idx = CAMPAIGN_CHAPTER_ORDER.indexOf(this.campaignId);
    const nextId =
      idx >= 0 && idx + 1 < CAMPAIGN_CHAPTER_ORDER.length
        ? CAMPAIGN_CHAPTER_ORDER[idx + 1]
        : 'fnaf';
    this.startCampaign(nextId, true);
  }

  private showStoryBeat(
    speaker: string,
    text: string,
    color: string,
    portraitUrl: string,
    duration = 3.8,
  ): void {
    this.storyBeat = {
      id: this.nextEntityId++,
      speaker,
      text,
      color,
      portraitUrl,
    };
    this.storyBeatTimer = duration;
  }

  private spawnCoinTrail(x1: number, z1: number, x2: number, z2: number, count = 6): void {
    for (let i = 1; i <= count; i++) {
      const f = i / (count + 1);
      const cx = THREE.MathUtils.lerp(x1, x2, f);
      const cz = THREE.MathUtils.lerp(z1, z2, f);
      const slot = this.coins.find((c) => !c.active);
      if (!slot) break;
      slot.active = true;
      slot.x = cx;
      slot.y = 0.65;
      slot.z = cz;
      slot.vx = 0;
      slot.vy = 0;
      slot.vz = 0;
      slot.value = 6;
      slot.age = -0.35; // gentle trail pickup without flying across the whole map instantly
      slot.mesh.position.set(cx, 0.65, cz);
      slot.mesh.visible = true;
    }
  }

  private setupNextRoomApproach(enc: CampaignEncounterDef): void {
    characterVoices.prepare(enc.kind, enc.entrance);
    this.currentRoomName = enc.roomName;
    this.world.setChaseBeam(false);
    this.activeChase = null;

    if (enc.approachBeat) {
      const portrait =
        enc.approachBeat.portraitKind === 'hero'
          ? KID_PORTRAIT_URL
          : getEnemyPortraitUrl(enc.approachBeat.portraitKind);
      this.showStoryBeat(
        enc.approachBeat.speaker,
        enc.approachBeat.text,
        enc.approachBeat.color,
        portrait,
        4.2,
      );
    }

    if (
      enc.switchX !== undefined &&
      enc.switchZ !== undefined &&
      enc.doorX !== undefined &&
      enc.doorZ !== undefined
    ) {
      this.roomSwitchState = 'locked';
      this.activeSwitchPos = { x: enc.switchX, z: enc.switchZ };
      this.world.configureSwitchAndDoor({
        switchX: enc.switchX,
        switchZ: enc.switchZ,
        doorX: enc.doorX,
        doorZ: enc.doorZ,
        doorRotY: enc.doorRotY ?? 0,
        accentColor: enc.accentColor,
      });
      this.world.setObjectiveBeacon(enc.switchX, enc.switchZ, true, enc.accentColor);
      this.spawnCoinTrail(this.px, this.pz, enc.switchX, enc.switchZ, 6);

      if (enc.chaseMode) {
        this.encounterStage = 'chase';
        this.chaseBeamAngle = 0;
        this.chaseHazardCooldown = 0.7;
        synthAudio.playChaseAlarm();
        synthAudio.setHorrorIntensity(0.76);
        this.activeChase = {
          title:
            enc.chaseMode === 'mommy_playcare'
              ? 'LIVE CHASE: PLAYCARE OVERRIDE'
              : 'LIVE CHASE: PIRATE COVE SPRINT',
          subtitle:
            enc.chaseMode === 'mommy_playcare'
              ? 'Dodge sweeping web beams & slam the Override Switch!'
              : 'Outrun Foxy’s hallway sweep & slam the Strobe Switch!',
          progress: 0,
          accentColor: enc.accentColor,
        };
      } else {
        this.encounterStage = 'explore';
      }
    } else {
      this.roomSwitchState = 'opened';
      this.activeSwitchPos = null;
      this.encounterStage = 'explore';
      this.world.configureSwitchAndDoor(null);
      this.world.setObjectiveBeacon(enc.triggerX, enc.triggerZ, true, enc.accentColor);
      this.spawnCoinTrail(this.px, this.pz, enc.triggerX, enc.triggerZ, 5);
    }
  }

  private setupTunnelRun(): void {
    this.encounterStage = 'chase';
    this.currentRoomName = 'Secret Underground Power Tunnel';
    this.tunnelStage = 0;
    this.surgeWallZ = 33.8;
    this.roomSwitchState = 'locked';
    this.activeSwitchPos = { x: -3.2, z: 13.5 };

    this.world.setSurgeWallZ(this.surgeWallZ, true);
    this.world.configureSwitchAndDoor({
      switchX: -3.2,
      switchZ: 13.5,
      doorX: 0,
      doorZ: 9.5,
      doorRotY: 0,
      accentColor: '#facc15',
      doorWidth: 18.0,
    });
    this.world.setObjectiveBeacon(-3.2, 13.5, true, '#facc15');

    // Clear Spark Coin trail leading straight onto Switch Pad 1 + starter Flight powerup!
    this.spawnCoinTrail(0, 25.5, -3.2, 14.0, 6);
    this.spawnPowerupPickup('flight', 3.4, 21);
    this.spawnPowerupPickup('muscles', -3.4, -1);

    synthAudio.playChaseAlarm();
    synthAudio.setHorrorIntensity(0.75);

    this.activeChase = {
      title: 'ACT 2 · ESCAPE TO FREDDY’S DINER',
      subtitle: 'Follow the floor arrows! Step on the YELLOW PAD to shut off Laser Gate 1',
      progress: 0,
      accentColor: '#facc15',
    };

    this.showStoryBeat(
      'Ahmed',
      'Follow the glowing floor arrows! Step on the yellow pad to shut off the laser gate and reach Freddy’s Diner!',
      '#facc15',
      KID_PORTRAIT_URL,
      4.2,
    );
    this.bannerText = 'ACT 2: FOLLOW THE ARROWS — STEP ON THE YELLOW PAD!';
    this.bannerTimer = 3.2;
  }

  private triggerActiveSwitch(): void {
    if (this.roomSwitchState !== 'locked' || !this.activeSwitchPos) return;
    const sw = this.activeSwitchPos;
    this.roomSwitchState = 'opened';
    this.world.triggerDoorOpen();
    this.world.setChaseBeam(false);
    synthAudio.playCircuitSwitch();
    synthAudio.playBlastDoorOpen();

    this.sprintBoostTimer = Math.max(this.sprintBoostTimer, 2.0);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
    this.spawnShockwave(sw.x, sw.z, 0.4, 4.6, new THREE.Color(0x4ee2c0), 0.4);
    this.spawnParticles(sw.x, 1.2, sw.z, 22, new THREE.Color(0x4ee2c0), 6.5);
    this.addCallout('LASER GATE DOWN!', '#4ee2c0', sw.x, 2.5, sw.z, 1.25);

    if (this.campaignId === 'tunnel') {
      if (this.tunnelStage === 0) {
        this.tunnelStage = 1;
        this.activeSwitchPos = null;
        // Let Gate 1 visibly dissolve & slide wide open while Ahmed runs right through it!
        // Gate 2 will arm smoothly once Ahmed crosses z <= 5.5!
        this.world.setObjectiveBeacon(0, 0, true, '#06b6d4');
        this.spawnCoinTrail(this.px, this.pz, 0, 1.5, 5);
        if (this.activeChase) {
          this.activeChase.accentColor = '#06b6d4';
          this.activeChase.subtitle = 'Laser Gate 1 is down! Sprint forward through the speed boost!';
        }
      } else if (this.tunnelStage === 1) {
        this.tunnelStage = 2;
        this.activeSwitchPos = null;
        this.world.setObjectiveBeacon(0, -28, true, '#ffc857');
        this.spawnCoinTrail(this.px, this.pz, 0, -27.5, 6);
        if (this.activeChase) {
          this.activeChase.accentColor = '#ffc857';
          this.activeChase.subtitle = 'ALL GATES DOWN! Run into the GOLDEN EXIT to enter Freddy’s Diner!';
        }
        this.showStoryBeat(
          'Ahmed',
          'Both laser gates are down! Dive into the golden exit ahead to burst into Freddy’s Diner!',
          '#ffc857',
          KID_PORTRAIT_URL,
          3.4,
        );
      }
      this.emitHud();
      return;
    }

    // Factory / Diner room switch: instantly launch the room's duel right behind the opening door!
    this.activeSwitchPos = null;
    this.activeChase = null;
    const enc = this.getCurrentEncounter();
    if (enc) {
      this.startCurrentEncounter(enc);
    }
  }

  public openWorkshop(): void {
    if (this.phase !== 'playing' || this.encounterStage !== 'explore') return;
    this.phase = 'upgrade';
    this.heldKeys.clear();
    this.analogX = 0;
    this.analogY = 0;
    this.rerollCost = 15;
    this.speechBubbles = [];
    characterVoices.stop();
    this.rollShopOffers();
    synthAudio.playUiTick();
    this.emitHud();
  }

  public closeWorkshop(): void {
    if (this.phase !== 'upgrade') return;
    synthAudio.unlock();
    synthAudio.setMusicActive(true);
    synthAudio.playUiTick();
    this.phase = 'playing';
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.heldKeys.clear();
      this.analogX = 0;
      this.analogY = 0;
      synthAudio.setMusicActive(false);
      synthAudio.stopSpeech();
      characterVoices.stop();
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
    this.storyBeat = null;
    this.activeChase = null;
    this.roomSwitchState = 'none';
    this.activeSwitchPos = null;
    this.world.configureSwitchAndDoor(null);
    this.world.setSurgeWallZ(34, false);
    this.world.setChaseBeam(false);
    this.world.setObjectiveBeacon(0, 0, false);
    this.setActivePowerup(null);
    this.px = 0;
    this.pz = 14;
    this.py = 0;
    this.pFacing = 0.45;
    this.phase = 'title';
    this.heldKeys.clear();
    this.analogX = 0;
    this.analogY = 0;
    synthAudio.stopSpeech();
    characterVoices.stop();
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
      this.hp = Math.min(this.maxHp, this.hp + 50);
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

  /**
   * Controller: left stick moves, X strikes, Y smashes, A dashes, B is Nova; the shoulders pick a
   * bag slot and the right trigger uses it. Menus read the controller themselves (useGamepad).
   */
  private readGamepad(): void {
    const pad = this.pad.poll();
    // The press that closed a menu must not also act in the game
    const justChanged = this.padPhase !== this.phase;
    this.padPhase = this.phase;
    if (!pad || justChanged) return;

    if (pad.pressed('start')) {
      this.togglePause();
      return;
    }
    if (this.phase !== 'playing') return;

    const steering = pad.x !== 0 || pad.y !== 0;
    if (steering || this.padSteering) this.setAnalogMove(pad.x, pad.y);
    this.padSteering = steering;

    if (pad.pressed('west')) this.triggerTouchAction('light');
    if (pad.pressed('north')) this.triggerTouchAction('heavy');
    if (pad.pressed('south')) this.triggerTouchAction('dash');
    if (pad.pressed('east')) this.triggerTouchAction('nova');
    if (pad.pressed('leftShoulder') || pad.pressed('left')) this.moveBagCursor(-1);
    if (pad.pressed('rightShoulder') || pad.pressed('right')) this.moveBagCursor(1);
    if (pad.pressed('rightTrigger') || pad.pressed('up')) this.useBagPowerup(POWERUP_ORDER[this.bagCursor]);
    if (pad.pressed('back')) this.openWorkshop();
  }

  /** Steps to the next slot that holds something, or just the next slot when the bag is empty. */
  private moveBagCursor(step: 1 | -1): void {
    const count = POWERUP_ORDER.length;
    const wrap = (i: number) => (i + count) % count;
    let next = wrap(this.bagCursor + step);
    for (let i = 0; i < count && this.bag[POWERUP_ORDER[next]] === 0; i++) next = wrap(next + step);
    this.bagCursor = next;
    synthAudio.playUiTick();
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
      this.spawnShockwave(
        this.px,
        this.pz,
        0.5,
        def.rare ? 6.0 : 3.8,
        new THREE.Color(def.color),
        0.45,
      );
      this.spawnParticles(
        this.px,
        1.3,
        this.pz,
        def.rare ? 32 : 18,
        new THREE.Color(def.color),
        7.5,
      );
      this.addCallout(
        def.rare ? `RARE: ${def.label.toUpperCase()}!` : `${def.label.toUpperCase()}!`,
        def.color,
        this.px,
        2.8,
        this.pz,
        def.rare ? 1.45 : 1.25,
      );

      // Context-reactive voice: ONLY if an opponent is present in the room and interacting with Ahmed
      if (this.enemies.length > 0 && this.phase === 'playing') {
        const active = this.enemies[0];
        if (active.hp > 0 && Math.hypot(active.x - this.px, active.z - this.pz) < 20) {
          this.triggerCharacterVoice(active, 'powerup', true, type);
        }
      }
    } else {
      this.powerupTimer = 0;
      this.exoShield = 0;
      this.hero.setEyeLaserBeam(0, false);
    }
  }

  /** Puts a power-up in the bag; false (and it stays on the floor) when that slot is full. */
  private storeInBag(type: PowerupType): boolean {
    const def = POWERUP_CATALOG[type];
    if (this.bag[type] >= BAG_STACK_LIMIT) {
      if (this.elapsed >= this.bagFullNoticeAt) {
        this.bagFullNoticeAt = this.elapsed + 2.5;
        this.addCallout('Bag slot full', '#cbd5e1', this.px, 2.4, this.pz, 0.95);
      }
      return false;
    }
    // With nothing else to offer, the cursor goes to what was just found
    if (this.bag[POWERUP_ORDER[this.bagCursor]] === 0) this.bagCursor = POWERUP_ORDER.indexOf(type);
    this.bag[type] += 1;
    synthAudio.playCoinPickup();
    this.spawnParticles(this.px, 1.3, this.pz, 10, new THREE.Color(def.color), 4);
    this.addCallout(`${def.label} in bag · ${POWERUP_ORDER.indexOf(type) + 1}`, def.color, this.px, 2.6, this.pz, 1);
    return true;
  }

  /** Uses one power-up from the bag. It replaces whichever power is running. */
  public useBagPowerup(type: PowerupType): void {
    if (this.phase !== 'playing' || this.bag[type] === 0) return;
    if (this.activePowerup === type) {
      this.addCallout('Already active', '#cbd5e1', this.px, 2.4, this.pz, 0.95);
      return;
    }
    synthAudio.unlock();
    this.bag[type] -= 1;
    this.setActivePowerup(type);
    this.emitHud();
  }

  private spawnPowerupPickup(type: PowerupType, x: number, z: number): void {
    const clampedX = Math.max(-WORLD_HALF_SIZE + 4.5, Math.min(WORLD_HALF_SIZE - 4.5, x));
    const clampedZ = Math.max(-WORLD_HALF_SIZE + 4.5, Math.min(WORLD_HALF_SIZE - 4.5, z));
    const mesh = createPowerupMesh(type, this.textures);
    mesh.position.set(clampedX, 0, clampedZ);
    this.scene.add(mesh);
    this.look?.apply(mesh);
    this.pickups.push({
      id: this.nextEntityId++,
      type,
      x: clampedX,
      z: clampedZ,
      age: 0,
      mesh,
    });
  }

  private spawnCampaignPowerup(forceRare = false, nearX?: number, nearZ?: number): void {
    if (this.pickups.length >= 5) return;
    const rareChance = 0.18 + this.upgradeLevels.power_battery * 0.05;
    const commons: PowerupType[] = ['muscles', 'flight', 'lightsaber', 'eyelaser'];
    const type: PowerupType =
      forceRare || Math.random() < rareChance
        ? 'exoskeleton'
        : commons[Math.floor(Math.random() * commons.length)];

    let x = nearX ?? this.px;
    let z = nearZ ?? this.pz;
    if (nearX === undefined || nearZ === undefined) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 6 + Math.random() * 9;
      x = this.px + Math.cos(angle) * dist;
      z = this.pz + Math.sin(angle) * dist;
    }
    this.spawnPowerupPickup(type, x, z);
  }

  private updatePickups(dt: number): void {
    this.powerupSpawnTimer -= dt;
    if (this.powerupSpawnTimer <= 0 && this.phase === 'playing') {
      this.powerupSpawnTimer = this.encounterStage === 'boss' ? 10.5 : 13.5;
      this.spawnCampaignPowerup(false);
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
      if (dist < 1.75) {
        if (!this.storeInBag(p.type)) continue;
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

    if (code === 'KeyU' && this.phase === 'playing' && this.encounterStage === 'explore') {
      this.openWorkshop();
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startCampaign(this.campaignId);
      return;
    }

    if (this.phase !== 'playing') return;
    synthAudio.unlock();

    if (!this.heldKeys.has(code)) {
      const slot = /^(?:Digit|Numpad)([1-5])$/.exec(code);
      if (slot) this.useBagPowerup(POWERUP_ORDER[Number(slot[1]) - 1]);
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
    characterVoices.stop();
    synthAudio.stopSpeech();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.analogX = 0;
      this.analogY = 0;
      characterVoices.stop();
      synthAudio.stopSpeech();
    }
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
    this.applyProjection(aspect);
    this.renderer.setSize(w, h);
    this.look?.setSize(w, h);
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
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  // --- Campaign 1-on-1 Room Encounter Spawning ---

  private startCurrentEncounter(enc: CampaignEncounterDef): void {
    this.world.setObjectiveBeacon(enc.triggerX, enc.triggerZ, false);
    this.encounterStage = enc.isFinalBoss ? 'boss' : 'fighting';
    this.currentRoomName = enc.roomName;
    this.clearProjectiles();

    const enemy = this.spawnCampaignOpponent(enc);

    synthAudio.playMonsterGrowl(!!enc.isFinalBoss || !!enc.isMiniBoss);
    synthAudio.setHorrorIntensity(enc.isFinalBoss ? 0.92 : enc.isMiniBoss ? 0.65 : 0.45);
    this.shakeIntensity = Math.max(this.shakeIntensity, enc.isFinalBoss ? 0.55 : 0.25);

    this.bannerText = enc.isFinalBoss
      ? `CHAPTER ${this.getCampaignDef().chapterNumber} BOSS: ${enc.name.toUpperCase()}!`
      : `${enc.roomName.toUpperCase()} — ${enc.name.toUpperCase()} APPEARS!`;
    this.bannerTimer = 3.6;

    // Guaranteed helpful powerup drop when a duel starts (Rare Exoskeleton for the Chapter Boss!)
    if (enc.isFinalBoss) {
      this.spawnPowerupPickup('exoskeleton', this.px + (this.px > 0 ? -5.5 : 5.5), this.pz + 3.0);
    } else if (this.pickups.length < 2) {
      this.spawnCampaignPowerup(false, this.px + (Math.random() > 0.5 ? 5.5 : -5.5), this.pz + 2.5);
    }

    // Character speaks their room-entry challenge now that they are present facing Ahmed!
    this.triggerCharacterVoice(enemy, 'encounter', true, undefined, enc.entrance);
    this.emitHud();
  }

  private spawnCampaignOpponent(enc: CampaignEncounterDef): EnemyEntity {
    const kind: EnemyKind = enc.kind;
    const rig =
      kind === 'boxy' && this.lookMode === 'realistic'
        ? createRealisticBoxy(this.textures)
        : createEnemyRig(kind, this.textures);
    rig.root.position.set(enc.spawnX, 0, enc.spawnZ);
    this.scene.add(rig.root);
    this.look?.apply(rig.root);

    const teleConfig: Record<
      CampaignEnemyKind,
      { radius: number; teleType: 'cone' | 'circle' | 'line'; teleR: number }
    > = {
      boxy: { radius: 0.96, teleType: 'circle', teleR: 3.6 },
      yarnaby: { radius: 0.92, teleType: 'line', teleR: 6.4 },
      kissy: { radius: 1.25, teleType: 'circle', teleR: 4.4 },
      huggy: { radius: 1.32, teleType: 'circle', teleR: 4.6 },
      mommy: { radius: 1.22, teleType: 'circle', teleR: 4.7 },
      catnap: { radius: 1.3, teleType: 'circle', teleR: 4.9 },
      prototype: { radius: 1.62, teleType: 'circle', teleR: 5.5 },
      chica: { radius: 0.92, teleType: 'line', teleR: 9.2 },
      bonnie: { radius: 0.96, teleType: 'circle', teleR: 3.7 },
      foxy: { radius: 0.92, teleType: 'line', teleR: 7.2 },
      freddy: { radius: 1.28, teleType: 'circle', teleR: 4.5 },
      springtrap: { radius: 1.48, teleType: 'circle', teleR: 5.3 },
    };

    const cfg = teleConfig[enc.kind];

    let teleGeo: THREE.BufferGeometry;
    if (cfg.teleType === 'cone') {
      teleGeo = new THREE.CircleGeometry(cfg.teleR, 18, -Math.PI * 0.26, Math.PI * 0.52);
      teleGeo.rotateX(-Math.PI / 2);
      teleGeo.rotateY(-Math.PI / 2);
    } else if (cfg.teleType === 'line') {
      teleGeo = new THREE.PlaneGeometry(0.66, cfg.teleR);
      teleGeo.translate(0, 0, cfg.teleR / 2);
      teleGeo.rotateX(-Math.PI / 2);
    } else {
      teleGeo = new THREE.CircleGeometry(cfg.teleR, 28);
      teleGeo.rotateX(-Math.PI / 2);
    }

    const telegraphFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(enc.accentColor),
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const telegraphMesh = new THREE.Mesh(teleGeo, telegraphFillMat);
    telegraphMesh.position.set(enc.spawnX, 0.04, enc.spawnZ);
    telegraphMesh.visible = false;
    this.scene.add(telegraphMesh);

    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x10111a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.08),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(enc.accentColor), side: THREE.DoubleSide }),
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    hpBarBg.visible = false; // Displayed cleanly in the unobstructed bottom-center HUD dock!
    rig.root.add(hpBarBg);

    this.spawnParticles(enc.spawnX, 1.4, enc.spawnZ, enc.isFinalBoss ? 34 : 18, new THREE.Color(enc.accentColor), 5.6);
    this.spawnShockwave(enc.spawnX, enc.spawnZ, 0.4, enc.isFinalBoss ? 6.5 : 3.8, new THREE.Color(enc.accentColor), 0.45);

    const toughness = enc.isFinalBoss ? TOUGHNESS.boss : TOUGHNESS.villain;
    // Later acts keep pace with a hero who has been buying upgrades
    const maxHp = Math.round(enc.hp * toughness.hp * (1 + (this.getCampaignDef().chapterNumber - 1) * TOUGHNESS.hpPerAct));
    const newEnemy: EnemyEntity = {
      id: this.nextEntityId++,
      kind: enc.kind,
      name: enc.name,
      bossColor: enc.accentColor,
      isBoss: true, // Every 1-on-1 campaign duel uses the crisp bottom-dock opponent bar!
      isFinalBoss: !!enc.isFinalBoss,
      enraged: false,
      halfHpSpoken: false,
      damageScale: enc.damageScale * toughness.damage,
      rig,
      x: enc.spawnX,
      z: enc.spawnZ,
      vx: 0,
      vz: 0,
      facing: Math.atan2(this.px - enc.spawnX, this.pz - enc.spawnZ),
      hp: maxHp,
      maxHp,
      radius: cfg.radius,
      speed: enc.speed,
      state: 'approach',
      stateTimer: 0,
      attackCooldown: 1.05,
      hitFlash: 0,
      squash: 0,
      attackAngle: 0,
      attackSubMode: 0,
      telegraphMesh,
      telegraphFillMat,
      telegraphRadius: cfg.teleR,
      telegraphType: cfg.teleType,
      perfectDodgeAwarded: false,
      guardTimer: 0,
      blockedTime: 0,
      followUps: 0,
      hpBarBg,
      hpBarFill,
    };
    this.enemies.push(newEnemy);
    return newEnemy;
  }

  private triggerCharacterVoice(
    enemy: EnemyEntity,
    trigger: VoiceTrigger,
    priority = false,
    powerup?: PowerupType,
    line?: string,
  ): void {
    // Strictly only speak when the character is actively present, alive, and interacting with Ahmed!
    if (this.phase !== 'playing' || enemy.hp <= 0 || !this.enemies.includes(enemy)) return;
    if (trigger !== 'encounter' && Math.hypot(enemy.x - this.px, enemy.z - this.pz) > 20) return;

    if (!characterVoices.canSpeak(priority)) return;
    const text = line ?? characterVoices.getReactiveLine(enemy.kind, trigger, powerup);
    if (!text) return;

    this.speechBubbles = this.speechBubbles.filter((b) => b.enemyId !== enemy.id);
    if (this.speechBubbles.length >= 1) {
      this.speechBubbles.shift();
    }

    const headHeight =
      enemy.kind === 'prototype'
        ? 4.9
        : enemy.kind === 'springtrap'
          ? 4.2
          : enemy.kind === 'huggy' || enemy.kind === 'kissy' || enemy.kind === 'mommy' || enemy.kind === 'catnap'
            ? 4.0
            : enemy.kind === 'boxy'
              ? 3.5
              : 3.1;

    const bubble: InternalSpeechBubble = {
      id: this.nextEntityId++,
      enemyId: enemy.id,
      speaker: enemy.name,
      text,
      color: enemy.bossColor,
      wx: enemy.x,
      wy: headHeight,
      wz: enemy.z,
      age: 0,
      maxAge: priority ? 3.5 : 2.8,
    };
    this.speechBubbles.push(bubble);

    // The words stay up for as long as they are being said
    characterVoices.speakCharacter(enemy.kind, text, synthAudio.isMuted(), priority, enemy.id, (seconds) => {
      bubble.maxAge = Math.max(bubble.maxAge, bubble.age + seconds + 0.3);
    });
  }

  private updateSpeechBubbles(dt: number): void {
    this.reactionVoiceCooldown = Math.max(0, this.reactionVoiceCooldown - dt);

    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      const b = this.speechBubbles[i];
      b.age += dt;
      const ent = this.enemies.find((e) => e.id === b.enemyId);
      if (ent) {
        b.wx = ent.x;
        b.wz = ent.z;
      }
      // Immediately clear bubble if character is no longer present!
      if (b.age >= b.maxAge || !ent) {
        this.speechBubbles.splice(i, 1);
      }
    }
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
    this.updateCampaignWorldAmbience(dt);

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
      this.phase === 'chapterclear' ||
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

    if (this.storyBeatTimer > 0) {
      this.storyBeatTimer -= dt;
      if (this.storyBeatTimer <= 0) this.storyBeat = null;
    }

    this.sprintBoostTimer = Math.max(0, this.sprintBoostTimer - dt);
    this.speedPadCooldown = Math.max(0, this.speedPadCooldown - dt);
    this.chaseHazardCooldown = Math.max(0, this.chaseHazardCooldown - dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);
      this.updateCamera(dt);
      return;
    }

    this.comboMaxTime = 4.5 + this.upgradeLevels.combo_magnet * 1.4;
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
          this.exoBlasterTimer = 0.6;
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
    this.updateExplorationTrigger(dt);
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

    // Seamless Act Transition (Factory -> Underground Tunnel -> Freddy's Diner -> Victory)
    if (this.chapterTransitionDelay > 0) {
      this.chapterTransitionDelay -= dt;
      if (this.chapterTransitionDelay <= 0) {
        const nextAct = this.nextChapterPending;
        this.nextChapterPending = null;
        if (nextAct) {
          // Seamless playable bridge — ZERO blocking modal!
          this.startCampaign(nextAct, true);
        } else {
          this.phase = 'victory';
          this.heldKeys.clear();
          this.analogX = 0;
          this.analogY = 0;
          synthAudio.setHorrorIntensity(0);
          characterVoices.stop();
          synthAudio.stopSpeech();
          this.emitHud();
        }
      }
    }
  }

  private updateExplorationTrigger(dt: number): void {
    if (this.phase !== 'playing' || this.chapterTransitionDelay > 0) {
      return;
    }

    // 1. ACT 2: SECRET UNDERGROUND POWER TUNNEL ESCAPE LOOP!
    if (this.campaignId === 'tunnel') {
      // Smoothly arm Laser Gate 2 ONLY after Ahmed passes through opened Gate 1!
      if (this.tunnelStage === 1 && this.roomSwitchState === 'opened' && this.pz <= 5.5) {
        this.roomSwitchState = 'locked';
        this.activeSwitchPos = { x: 3.4, z: -7.5 };
        this.world.configureSwitchAndDoor({
          switchX: 3.4,
          switchZ: -7.5,
          doorX: 0,
          doorZ: -11.5,
          doorRotY: 0,
          accentColor: '#06b6d4',
          doorWidth: 18.0,
        });
        this.world.setObjectiveBeacon(3.4, -7.5, true, '#06b6d4');
        this.spawnCoinTrail(this.px, this.pz, 3.4, -7.5, 5);
        if (this.activeChase) {
          this.activeChase.subtitle = 'Step on the CYAN PAD ahead to shut off Laser Gate 2!';
        }
      }

      // Advance the low-profile Red Plasma Wave behind Ahmed at a fair, suspenseful pace
      const surgeSpd = this.tunnelStage === 2 ? 4.8 : 4.2;
      this.surgeWallZ = Math.max(-22, this.surgeWallZ - surgeSpd * dt);
      this.world.setSurgeWallZ(this.surgeWallZ, true);

      // Update live tunnel escape progress (z: 28 -> -27)
      if (this.activeChase) {
        this.activeChase.progress = Math.max(0, Math.min(1, (28 - this.pz) / 55));
      }

      // If the plasma wave catches Ahmed, zap him gently forward with a speed boost!
      if (this.pz >= this.surgeWallZ - 1.0 && this.chaseHazardCooldown <= 0) {
        this.chaseHazardCooldown = 1.4;
        this.damagePlayer(8, this.px, this.surgeWallZ + 2, false);
        this.pvz = -15;
        this.sprintBoostTimer = Math.max(this.sprintBoostTimer, 1.6);
        this.addCallout('KEEP RUNNING!', '#ef4444', this.px, 2.4, this.pz, 1.15);
      }

      // Check Cyan Speed-Boost Floor Pads!
      if (this.speedPadCooldown <= 0) {
        for (const pad of this.world.tunnelSpeedPads) {
          if (Math.hypot(this.px - pad.x, this.pz - pad.z) <= pad.r) {
            this.speedPadCooldown = 0.85;
            this.sprintBoostTimer = 2.4;
            synthAudio.playSpeedPadBoost();
            this.spawnShockwave(pad.x, pad.z, 0.4, 3.6, new THREE.Color(0x06b6d4), 0.35);
            this.spawnParticles(this.px, 1.0, this.pz, 16, new THREE.Color(0x38bdf8), 7.2);
            this.addCallout('SPEED BOOST!', '#38bdf8', this.px, 2.5, this.pz, 1.25);
            break;
          }
        }
      }

      // Check Laser Gate Switch Pads 1 & 2!
      if (this.roomSwitchState === 'locked' && this.activeSwitchPos) {
        const dSw = Math.hypot(this.px - this.activeSwitchPos.x, this.pz - this.activeSwitchPos.z);
        if (dSw <= 2.9) {
          this.triggerActiveSwitch();
          return;
        }
      }

      // Burst straight through the Golden Fazbear Portal into ACT 3!
      if (this.tunnelStage === 2 && this.pz <= -25.2) {
        this.saveCompletedCampaign('tunnel');
        this.world.setSurgeWallZ(34, false);
        this.world.setObjectiveBeacon(0, 0, false);
        this.activeChase = null;
        synthAudio.playBlastDoorOpen();
        synthAudio.playWaveClear();
        this.spawnShockwave(0, -28, 0.5, 9.0, new THREE.Color(0xffc857), 0.55);
        this.spawnParticles(0, 1.8, -28, 40, new THREE.Color(0xf59e0b), 9.0);
        this.nextChapterPending = 'fnaf';
        this.chapterTransitionDelay = 0.65;
        this.bannerText = 'ENTERING FREDDY FAZBEAR’S FAMILY DINER!';
        this.bannerTimer = 2.6;
      }
      return;
    }

    // 2. FACTORY & DINER: QUICK CIRCUIT SWITCHES + LIVE CHASE HAZARDS + INSTANT ENCOUNTER!
    if (this.encounterStage !== 'explore' && this.encounterStage !== 'chase') {
      return;
    }
    const enc = this.getCurrentEncounter();
    if (!enc) return;

    // Live Chase Hazard Sweeping Beam (Mommy Long Legs Playcare / Foxy Pirate Cove)
    if (this.encounterStage === 'chase' && this.roomSwitchState === 'locked' && this.activeSwitchPos) {
      const sw = this.activeSwitchPos;
      const distToSwitch = Math.hypot(this.px - sw.x, this.pz - sw.z);
      if (this.activeChase) {
        this.activeChase.progress = Math.max(0, Math.min(1, 1 - distToSwitch / 26));
      }

      this.chaseBeamAngle += dt * (enc.chaseMode === 'foxy_cove' ? 2.4 : 1.9);
      const beamOriginX = sw.x;
      const beamOriginZ = sw.z;
      const beamLen = 15;
      const beamColor = enc.chaseMode === 'foxy_cove' ? '#ef4444' : '#ec4899';
      const bx = beamOriginX + Math.sin(this.chaseBeamAngle) * (beamLen * 0.5);
      const bz = beamOriginZ + Math.cos(this.chaseBeamAngle) * (beamLen * 0.5);
      this.world.setChaseBeam(true, bx, bz, this.chaseBeamAngle, beamLen, beamColor);

      // Sweeping beam collision check (can jump/fly over or dash through!)
      if (this.chaseHazardCooldown <= 0 && this.activePowerup !== 'flight') {
        const fx = Math.sin(this.chaseBeamAngle);
        const fz = Math.cos(this.chaseBeamAngle);
        const rx = this.px - beamOriginX;
        const rz = this.pz - beamOriginZ;
        const along = rx * fx + rz * fz;
        const perp = Math.abs(rx * fz - rz * fx);
        if (along > 1.8 && along < beamLen && perp < 0.72) {
          this.chaseHazardCooldown = 1.0;
          this.damagePlayer(9, bx, bz, true);
        }
      }
    }

    // Check Quick Circuit Switch activation (stepping onto pad!)
    if (this.roomSwitchState === 'locked' && this.activeSwitchPos) {
      const dSw = Math.hypot(this.px - this.activeSwitchPos.x, this.pz - this.activeSwitchPos.z);
      if (dSw <= 2.65) {
        this.triggerActiveSwitch();
      }
      return;
    }

    // Direct entry trigger for rooms without a locked switch (Encounter #1 in Factory / Diner)
    const dist = Math.hypot(this.px - enc.triggerX, this.pz - enc.triggerZ);
    const triggerRadius = this.encounterIndex === 0 ? 9.5 : 8.2;
    if (dist <= triggerRadius) {
      this.startCurrentEncounter(enc);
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
    const exploreBoost =
      this.encounterStage === 'explore' || this.encounterStage === 'chase' ? 1.18 : 1.0;
    const sprintBoost = this.sprintBoostTimer > 0 ? 1.48 : 1.0;
    const moveSpeed =
      8.2 *
      (1 + this.upgradeLevels.starlight_boots * 0.12) *
      flightMult *
      exploreBoost *
      sprintBoost;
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

    this.keepHeroInBounds();

    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      this.slashArcMat.opacity = Math.max(0, (this.slashTimer / 0.15) * 0.88);
      if (this.slashTimer <= 0) this.slashArcMesh.visible = false;
    }

    this.animateHeroCombat(dt);
  }

  /** Keeps the hero out of props (unless flying over them), locked blast doors and the outer walls. */
  private keepHeroInBounds(): void {
    let spot = { x: this.px, z: this.pz };
    if (this.activePowerup !== 'flight') spot = pushOutOf(this.world.obstacles, spot.x, spot.z, HERO_RADIUS);
    // Locked Blast Doors always block until the Quick Circuit Switch is flipped!
    spot = pushOutOf(this.world.getDoorCollisionBlockers(), spot.x, spot.z, HERO_RADIUS);
    const limitX = this.campaignId === 'tunnel' ? 8.3 : WORLD_HALF_SIZE - 1.6;
    const limitZ = WORLD_HALF_SIZE - 1.6;
    this.px = Math.max(-limitX, Math.min(limitX, spot.x));
    this.pz = Math.max(-limitZ, Math.min(limitZ, spot.z));
  }

  /**
   * Hero and villain are both solid. The hero gives way, being the lighter of the two; when a wall
   * or prop leaves the hero nowhere to go, the villain is held back instead.
   */
  private separateFromHero(e: EnemyEntity): void {
    const hero = pushOutOf([{ x: e.x, z: e.z, r: e.radius }], this.px, this.pz, HERO_RADIUS);
    if (hero.x === this.px && hero.z === this.pz) return;
    this.px = hero.x;
    this.pz = hero.z;
    this.keepHeroInBounds();
    const villain = pushOutOf([{ x: this.px, z: this.pz, r: HERO_RADIUS }], e.x, e.z, e.radius);
    e.x = villain.x;
    e.z = villain.z;
    this.hero.root.position.set(this.px, 0, this.pz);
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
    let bestD = 18;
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
          p.damage = 32;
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

    // Allow striking a nearby Circuit Switch directly to blast open doors!
    if (this.roomSwitchState === 'locked' && this.activeSwitchPos) {
      if (Math.hypot(this.px - this.activeSwitchPos.x, this.pz - this.activeSwitchPos.z) <= reach + 1.8) {
        this.triggerActiveSwitch();
      }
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
        rumble(0.25, 60);
        this.look?.hit(0.042 * 14);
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
        const voltageBonus = this.upgradeLevels.lightning_chain * 20;
        if (voltageBonus > 0) {
          this.spawnLightningArc(this.px, 1.4, this.pz, e.x, 1.4, e.z);
        }
        this.damageEnemy(
          e,
          (38 * formMult + voltageBonus) * powerMult,
          isMuscles || isExo ? 16 : 12.5,
          true,
        );
      }
    }

    if (hitList.length > 0) {
      this.hitstopTimer = 0.062;
      rumble(0.6, 130);
      this.look?.hit(0.062 * 14);
    }
  }

  private executeNovaBurst(): void {
    const novaBonus = 1 + this.upgradeLevels.overdrive_core * 0.22;
    const radius = 7.4 * (1 + this.upgradeLevels.overdrive_core * 0.14);
    const dmg = 76 * novaBonus * (1 + this.upgradeLevels.kinetic_gauntlets * 0.15);

    const healAmt = Math.round(30 * novaBonus);
    this.hp = Math.min(this.maxHp, this.hp + healAmt);
    this.addCallout(`+${healAmt} HP`, '#67f3d5', this.px, 2.2, this.pz, 1.05);

    this.hitstopTimer = 0.075;
    rumble(1, 260);
    this.look?.hit(0.075 * 14);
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
      if (e.state === 'windup' && e.stateTimer < 0.3 && !e.perfectDodgeAwarded) {
        const d = Math.hypot(e.x - this.px, e.z - this.pz);
        if (d < e.telegraphRadius + 1.4) {
          e.perfectDodgeAwarded = true;
          e.guardTimer = 0;
          this.awardPerfectDodge();
          return;
        }
      }
    }
    for (const p of this.projectiles) {
      if (p.active && !p.friendly && !p.perfectDodgeAwarded) {
        const d = Math.hypot(p.x - this.px, p.z - this.pz);
        if (d < 1.8) {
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
    this.score += Math.round(
      140 * getComboTier(this.combo, this.upgradeLevels.combo_magnet).multiplier,
    );
    synthAudio.playPerfectDodge();
    this.spawnShockwave(this.px, this.pz, 0.3, 2.8, new THREE.Color(0x4ee2c0), 0.32);
    this.spawnParticles(this.px, 1.1, this.pz, 16, new THREE.Color(0xffc857), 6.2);
    this.addCallout('PERFECT DODGE!', '#4ee2c0', this.px, 2.5, this.pz, 1.2);

    // Opponent reacts to Ahmed's dodge!
    if (this.enemies.length > 0 && this.reactionVoiceCooldown <= 0) {
      this.reactionVoiceCooldown = 4.2;
      this.triggerCharacterVoice(this.enemies[0], 'playerDodge', false);
    }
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
    const kbResist = e.isFinalBoss ? 0.16 : 0.34;
    e.vx += (dx / len) * knockback * kbResist;
    e.vz += (dz / len) * knockback * kbResist;

    // A heavy hit breaks a villain's stance and cancels the attack, but not twice in a row: mashing
    // must not lock them down. A perfect dodge opens them up again.
    const canBreak = e.guardTimer <= 0 && (e.isFinalBoss ? e.state === 'approach' : e.state !== 'attack');
    if (isHeavy && canBreak) {
      e.guardTimer = (e.isFinalBoss ? TOUGHNESS.boss : TOUGHNESS.villain).guard;
      e.followUps = 0;
      e.state = 'stagger';
      e.stateTimer = e.isFinalBoss ? 0.16 : 0.28;
      e.telegraphMesh.visible = false;
    }

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = this.comboMaxTime;

    const tier = getComboTier(this.combo, this.upgradeLevels.combo_magnet);
    this.score += Math.round(dmg * 5 * tier.multiplier);

    const chargeMult = 1 + this.upgradeLevels.overdrive_core * 0.3;
    this.overdrive = Math.min(100, this.overdrive + (isHeavy ? 10 : 5.5) * chargeMult);

    if (!isHeavy) {
      synthAudio.playLightHit(this.combo, isCrit);
    }

    const sparkCol = isCrit ? new THREE.Color(0xffc857) : new THREE.Color(this.heroConfig.energyColor);
    this.spawnParticles(e.x, 1.3, e.z, isCrit ? 14 : 8, sparkCol, isHeavy ? 6.5 : 4.5);
    this.addCallout(
      isCrit ? `CRIT ${dmg}!` : `${dmg}`,
      isCrit ? '#ffc857' : '#ffffff',
      e.x + (Math.random() - 0.5) * 0.5,
      e.isFinalBoss ? 4.2 : 3.1,
      e.z,
      isCrit ? 1.25 : 0.95,
    );

    if (e.hp <= 0) {
      this.defeatEnemy(e);
      return;
    }

    // Half-HP Phase 2 Enrage for Final Bosses / Half-HP speech for all opponents!
    if (e.hp <= e.maxHp * 0.5 && !e.halfHpSpoken) {
      e.halfHpSpoken = true;
      if (e.isFinalBoss) {
        e.enraged = true;
        e.speed *= 1.24;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
        this.spawnShockwave(e.x, e.z, 0.6, 8.2, new THREE.Color(e.bossColor), 0.55);
        this.spawnParticles(e.x, 1.8, e.z, 34, new THREE.Color(e.bossColor), 9.0);
        synthAudio.playMonsterGrowl(true);
        this.bannerText = `${e.name.toUpperCase()} ENRAGED — PHASE 2!`;
        this.bannerTimer = 3.4;
      }
      this.triggerCharacterVoice(e, 'halfHp', true);
    } else if (isHeavy && this.reactionVoiceCooldown <= 0) {
      this.reactionVoiceCooldown = 4.6;
      this.triggerCharacterVoice(e, 'heavyHit', false);
    }
  }

  private defeatEnemy(e: EnemyEntity): void {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    // Character is no longer present — stop their voice & clear their speech bubble immediately!
    characterVoices.stop();
    synthAudio.stopSpeech();
    this.speechBubbles = this.speechBubbles.filter((b) => b.enemyId !== e.id);

    synthAudio.playEnemyKo();
    synthAudio.playWaveClear();
    this.clearProjectiles();
    this.spawnShockwave(e.x, e.z, 0.4, e.isFinalBoss ? 8.5 : 5.5, new THREE.Color(e.bossColor), 0.55);
    this.spawnParticles(e.x, 1.4, e.z, e.isFinalBoss ? 48 : 30, new THREE.Color(e.bossColor), 8.5);
    this.addCallout(
      `${e.name.toUpperCase()} DEFEATED!`,
      e.bossColor,
      e.x,
      e.isFinalBoss ? 4.0 : 3.2,
      e.z,
      e.isFinalBoss ? 1.55 : 1.35,
    );

    // Generous Spark Coin shower for Workshop upgrades between rooms!
    const tier = getComboTier(this.combo, this.upgradeLevels.combo_magnet);
    const baseReward = e.isFinalBoss ? 180 : 70 + this.encounterIndex * 18;
    const totalCoins = Math.round(baseReward * (1 + (tier.multiplier - 1) * 0.28));
    const coinCount = e.isFinalBoss ? 14 : 9;
    const valPerCoin = Math.max(5, Math.round(totalCoins / coinCount));
    for (let i = 0; i < coinCount; i++) {
      this.spawnCoin(e.x, e.z, valPerCoin);
    }

    this.score += Math.round(baseReward * 32 * tier.multiplier);
    this.saveHighScore();

    // Heal Ahmed between 1-on-1 duels!
    const heal = e.isFinalBoss ? this.maxHp : 35;
    this.hp = Math.min(this.maxHp, this.hp + heal);
    if (!e.isFinalBoss) {
      this.addCallout(`+${heal} HP`, '#4ee2c0', this.px, 2.5, this.pz, 1.05);
    }

    // Dispose enemy 3D rig
    this.scene.remove(e.rig.root);
    this.scene.remove(e.telegraphMesh);
    e.telegraphMesh.geometry.dispose();
    e.telegraphFillMat.dispose();
    (e.hpBarBg.geometry as THREE.BufferGeometry).dispose();
    (e.hpBarBg.material as THREE.Material).dispose();
    (e.hpBarFill.geometry as THREE.BufferGeometry).dispose();
    (e.hpBarFill.material as THREE.Material).dispose();
    e.rig.dispose();

    // Advance Continuous 3-Act Story Campaign (Factory -> Underground Power Tunnel -> Diner -> Victory)!
    const camp = this.getCampaignDef();
    this.encounterIndex += 1;

    if (this.encounterIndex >= camp.encounters.length) {
      this.saveCompletedCampaign(this.campaignId);
      this.saveHighScore();
      this.encounterStage = 'explore';
      this.world.setObjectiveBeacon(0, 0, false);
      this.world.configureSwitchAndDoor(null);

      const chapterIdx = CAMPAIGN_CHAPTER_ORDER.indexOf(this.campaignId);
      const nextChapterId =
        chapterIdx >= 0 && chapterIdx + 1 < CAMPAIGN_CHAPTER_ORDER.length
          ? CAMPAIGN_CHAPTER_ORDER[chapterIdx + 1]
          : null;

      this.nextChapterPending = nextChapterId;
      this.chapterTransitionDelay = nextChapterId ? 1.5 : 1.75;

      if (nextChapterId === 'tunnel') {
        this.spawnLightningArc(0, 2.2, -26, 0, 1.0, -31.5);
        this.spawnShockwave(0, -31.5, 0.6, 9.0, new THREE.Color(0xf97316), 0.7);
        this.showStoryBeat(
          'Ahmed',
          'The Prototype is down—and Lab 1006’s floor hatch just blew open! Into the Secret Underground Power Tunnel!',
          '#f59e0b',
          KID_PORTRAIT_URL,
          3.8,
        );
        this.bannerText = 'SUB-LEVEL HATCH OPEN! JUMPING INTO THE POWER TUNNEL!';
      } else {
        this.spawnShockwave(this.px, this.pz, 0.8, 12.0, new THREE.Color(0x4ee2c0), 0.75);
        this.showStoryBeat(
          'Ahmed',
          camp.outro?.text ?? '',
          '#4ee2c0',
          KID_PORTRAIT_URL,
          4.0,
        );
        this.bannerText = camp.outro?.banner ?? '';
      }
      this.bannerTimer = 3.2;
    } else {
      // Zero-Idle-Time transition straight into the next Circuit Switch / Chase / Blast Door!
      const nextEnc = camp.encounters[this.encounterIndex];
      synthAudio.setHorrorIntensity(0.24);
      this.sprintBoostTimer = Math.max(this.sprintBoostTimer, 2.0);
      this.setupNextRoomApproach(nextEnc);

      // Spawn a fresh powerup along the way toward the next room
      const targetX = nextEnc.switchX ?? nextEnc.triggerX;
      const targetZ = nextEnc.switchZ ?? nextEnc.triggerZ;
      const midX = (this.px + targetX) * 0.5;
      const midZ = (this.pz + targetZ) * 0.5;
      this.spawnCampaignPowerup(!!nextEnc.isFinalBoss, midX, midZ);

      this.bannerText = nextEnc.isFinalBoss
        ? `ACT ${camp.chapterNumber} BOSS AHEAD: ${nextEnc.name.toUpperCase()}!`
        : nextEnc.chaseMode
          ? `CHASE ALERT! SPRINT TO ${nextEnc.roomName.toUpperCase()} SWITCH!`
          : `${e.name.toUpperCase()} DEFEATED! FLIP THE NEXT SWITCH!`;
      this.bannerTimer = 3.4;
    }

    this.emitHud();
  }

  private damagePlayer(amount: number, fromX: number, fromZ: number, isGroundAttack = false): void {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;
    if (this.activePowerup === 'flight' && isGroundAttack) {
      this.addCallout('FLY OVER!', '#4ee2c0', this.px, 2.8, this.pz, 1.0);
      return;
    }

    rumble(0.8, 180);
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
      characterVoices.stop();
      synthAudio.stopSpeech();
      synthAudio.setMusicActive(false);
      synthAudio.playGameOver();
      this.emitHud();
      return;
    }

    // Active opponent reacts when landing a hit on Ahmed!
    if (this.enemies.length > 0 && this.reactionVoiceCooldown <= 0) {
      this.reactionVoiceCooldown = 4.4;
      this.triggerCharacterVoice(this.enemies[0], 'hitPlayer', false);
    }
  }

  // --- Campaign 1-on-1 Opponent & Final Boss AI ---

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
      e.squash = THREE.MathUtils.damp(e.squash, 0, 12, dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.guardTimer = Math.max(0, e.guardTimer - dt);

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.max(Math.hypot(dx, dz), 0.001);
      const angleToPlayer = Math.atan2(dx, dz);

      const isRanged = e.kind === 'chica';
      const isRusher = e.kind === 'foxy' || e.kind === 'yarnaby';

      if (e.state === 'stagger') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
        if (e.stateTimer <= 0) e.state = 'approach';
      } else if (e.state === 'approach') {
        e.facing = dampAngle(e.facing, angleToPlayer, 8, dt);

        if (isRanged) {
          const ideal = 6.8;
          const radial = dist > ideal + 1.0 ? 1 : dist < ideal - 1.2 ? -0.75 : 0;
          const strafeDir = Math.sin(this.elapsed * 0.9) >= 0 ? 1 : -1;
          const tx = (dx / dist) * radial + (-dz / dist) * 0.65 * strafeDir;
          const tz = (dz / dist) * radial + (dx / dist) * 0.65 * strafeDir;
          e.vx = THREE.MathUtils.damp(e.vx, tx * e.speed, 6, dt);
          e.vz = THREE.MathUtils.damp(e.vz, tz * e.speed, 6, dt);
          if (e.attackCooldown <= 0 && dist < 12.0) {
            this.startAttackString(e, angleToPlayer, 0.52);
          }
        } else if (isRusher) {
          if (dist > 4.6) {
            e.vx = THREE.MathUtils.damp(e.vx, (dx / dist) * e.speed, 8, dt);
            e.vz = THREE.MathUtils.damp(e.vz, (dz / dist) * e.speed, 8, dt);
          } else {
            e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
          }
          if (e.attackCooldown <= 0 && dist <= 7.8) {
            this.startAttackString(e, angleToPlayer, 0.46);
          }
        } else {
          const triggerDist = e.isFinalBoss ? 5.6 : 4.5;
          if (dist > triggerDist * 0.85) {
            e.vx = THREE.MathUtils.damp(e.vx, (dx / dist) * e.speed, 7, dt);
            e.vz = THREE.MathUtils.damp(e.vz, (dz / dist) * e.speed, 7, dt);
          } else {
            e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
          }
          if (e.attackCooldown <= 0 && dist <= triggerDist + (e.isFinalBoss ? 3.2 : 1.8)) {
            const windup = e.isFinalBoss ? (e.enraged ? 0.54 : 0.64) : 0.6;
            this.startAttackString(e, angleToPlayer, windup);
          }
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 12, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 12, dt);
        e.telegraphMesh.visible = true;
        e.telegraphMesh.position.set(e.x, 0.05, e.z);
        e.telegraphMesh.rotation.y = e.attackAngle;
        const pulse = 0.26 + (1 - Math.max(0, e.stateTimer) / 0.8) * 0.42;
        e.telegraphFillMat.opacity = Math.min(0.68, pulse);

        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = isRusher ? 0.36 : 0.3;
          e.telegraphMesh.visible = false;
          this.fireEnemyAttack(e);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, isRusher ? 3.5 : 8, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, isRusher ? 3.5 : 8, dt);
        if (isRusher && Math.hypot(this.px - e.x, this.pz - e.z) <= e.radius + 1.05) {
          this.damagePlayer(Math.round(13 * e.damageScale), e.x, e.z, false);
        }
        if (e.stateTimer <= 0 && e.followUps > 0 && dist < e.telegraphRadius + 5) {
          e.followUps -= 1;
          this.beginEnemyWindup(e, angleToPlayer, TOUGHNESS.followUpWindup);
        } else if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = e.isFinalBoss ? (e.enraged ? 0.42 : 0.55) : 0.52;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.vx = THREE.MathUtils.damp(e.vx, 0, 10, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 10, dt);
        if (e.stateTimer <= 0) {
          e.state = 'approach';
          const baseCd = e.isFinalBoss ? 0.7 : isRanged ? 1.05 : 0.75;
          e.attackCooldown = e.enraged ? baseCd * 0.7 : baseCd;
        }
      }

      const fromX = e.x;
      const fromZ = e.z;
      e.x += e.vx * dt;
      e.z += e.vz * dt;

      // Collide enemy softly with walls
      const bound = WORLD_HALF_SIZE - e.radius - 1.2;
      e.x = Math.max(-bound, Math.min(bound, e.x));
      e.z = Math.max(-bound, Math.min(bound, e.z));
      // Props are solid, but a villain wedged between two of them must not be stuck for good
      if (e.blockedTime < 0) {
        e.blockedTime = Math.min(0, e.blockedTime + dt);
      } else {
        const clear = pushOutOf(this.world.obstacles, e.x, e.z, e.radius);
        e.x = clear.x;
        e.z = clear.z;
        const wanted = Math.hypot(e.vx, e.vz) * dt;
        const moved = Math.hypot(e.x - fromX, e.z - fromZ);
        const blocked = e.state === 'approach' && wanted > dt && moved < wanted * 0.4;
        e.blockedTime = blocked ? e.blockedTime + dt : 0;
        if (e.blockedTime > 0.5) e.blockedTime = -1.2;
      }
      this.separateFromHero(e);

      // Update 3D enemy rig
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.rotation.y = e.facing;

      const baseScale =
        e.kind === 'freddy'
          ? 1.26
          : e.kind === 'bonnie' || e.kind === 'foxy'
            ? 1.14
            : e.kind === 'chica'
              ? 1.1
              : 1.0;
      const s = baseScale * (1 + e.squash * 0.3);
      const sy = baseScale * (1 - e.squash * 0.24);
      e.rig.body.scale.set(s, sy, s);

      const moveSpd = Math.hypot(e.vx, e.vz);
      const stride = Math.sin(this.elapsed * (isRusher ? 12 : 8) + e.id * 1.3) * Math.min(moveSpd / 3.5, 1);
      e.rig.leftLeg.rotation.x = stride * 0.65;
      e.rig.rightLeg.rotation.x = -stride * 0.65;

      // Hinged Jaw Clacking (FNaF Animatronics, Springtrap, Boxy Boo!)
      if (e.rig.jaw) {
        const jawOpen =
          e.state === 'windup' || e.state === 'attack'
            ? 0.44 + Math.sin(this.elapsed * 26) * 0.14
            : 0.08 + Math.max(0, Math.sin(this.elapsed * 4.5 + e.id)) * 0.16;
        e.rig.jaw.rotation.x = jawOpen;
      }

      if (e.kind === 'boxy' && e.state === 'windup') {
        e.rig.body.position.y = 0.55;
      } else if (e.state === 'windup') {
        e.rig.body.position.y = e.isFinalBoss ? 0.44 : 0.32;
      } else {
        e.rig.body.position.y = Math.abs(stride) * 0.15;
      }

      // Character-specific limb animations
      if (e.kind === 'prototype') {
        // Towering mechanical claw sweeps!
        if (e.state === 'windup') {
          e.rig.leftArm.rotation.set(-2.2, 0, 0.55);
          e.rig.rightArm.rotation.set(-2.2, 0, -0.55);
        } else if (e.state === 'attack') {
          e.rig.leftArm.rotation.set(-0.35, 0, -0.45);
          e.rig.rightArm.rotation.set(-0.35, 0, 0.45);
        } else {
          const mech = Math.sin(this.elapsed * 5.2) * 0.35;
          e.rig.leftArm.rotation.set(-0.7 + mech, 0, 0.35);
          e.rig.rightArm.rotation.set(-0.7 - mech, 0, -0.35);
        }
      } else if (e.kind === 'huggy' || e.kind === 'kissy' || e.kind === 'mommy' || e.kind === 'catnap') {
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
      } else if (
        e.kind === 'freddy' ||
        e.kind === 'springtrap' ||
        e.kind === 'bonnie' ||
        e.kind === 'foxy' ||
        e.kind === 'chica'
      ) {
        const jerk = Math.round(Math.sin(this.elapsed * (e.enraged ? 9 : 6) + e.id) * 2) * 0.14;
        if (e.state === 'windup') {
          e.rig.leftArm.rotation.set(-1.85, 0, 0.25);
          e.rig.rightArm.rotation.set(-2.1, 0, -0.25);
        } else if (e.state === 'attack') {
          e.rig.leftArm.rotation.set(-0.4, 0, 0.1);
          e.rig.rightArm.rotation.set(-0.9, 0, -0.1);
        } else {
          e.rig.leftArm.rotation.set(-0.55 + jerk, 0, 0.12);
          e.rig.rightArm.rotation.set(-0.65 - jerk, 0, -0.12);
        }
      } else {
        const swing = e.state === 'windup' ? -1.6 : Math.sin(this.elapsed * 8 + e.id) * 0.35;
        e.rig.leftArm.rotation.x = swing;
        e.rig.rightArm.rotation.x = e.state === 'windup' ? -1.6 : -swing;
      }

      if (e.hitFlash > 0.02) {
        e.rig.primaryMat.emissive.setHex(0xffffff);
        e.rig.primaryMat.emissiveIntensity = e.hitFlash * 0.9;
      } else if (e.enraged) {
        e.rig.primaryMat.emissive.set(e.bossColor);
        e.rig.primaryMat.emissiveIntensity = 0.22 + Math.sin(this.elapsed * 8) * 0.1;
      } else {
        e.rig.primaryMat.emissive.copy(e.rig.baseEmissive);
        e.rig.primaryMat.emissiveIntensity = 0;
      }
    }
  }

  /** Below half health every villain attacks twice in a row, and an enraged boss three times. */
  private startAttackString(e: EnemyEntity, angle: number, windup: number): void {
    const hurt = e.hp <= e.maxHp * 0.5;
    e.followUps = e.isFinalBoss ? (e.enraged ? 2 : 1) : hurt ? 1 : 0;
    this.beginEnemyWindup(e, angle, windup);
  }

  private beginEnemyWindup(e: EnemyEntity, angle: number, duration: number): void {
    e.state = 'windup';
    e.stateTimer = duration;
    e.attackAngle = angle;
    e.facing = angle;
    e.perfectDodgeAwarded = false;
    synthAudio.playEnemyTelegraph();
  }

  private fireEnemyAttack(e: EnemyEntity): void {
    const dmgScale = e.damageScale * (e.enraged ? 1.15 : 1.0);

    if (e.kind === 'springtrap') {
      // FINAL BOSS SPRINGTRAP — 3-Pattern Springlock & Phantom Fire Arsenal!
      e.attackSubMode = (e.attackSubMode + 1) % 3;
      const lungeSpd = e.attackSubMode === 2 ? 15.5 : 12.2;
      e.vx = Math.sin(e.attackAngle) * lungeSpd;
      e.vz = Math.cos(e.attackAngle) * lungeSpd;

      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0x84cc16), 0.48);
      if (e.enraged || e.attackSubMode === 2) {
        this.spawnShockwave(e.x, e.z, 0.3, e.telegraphRadius * 0.72, new THREE.Color(0xd9f99d), 0.36);
      }
      this.spawnParticles(e.x, 1.3, e.z, 28, new THREE.Color(0x84cc16), 8.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.46);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.4) {
        this.damagePlayer(Math.round(16 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1 || (e.enraged && e.attackSubMode === 2)) {
        const fan = e.enraged ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.52, -0.26, 0, 0.26, 0.52];
        for (const offset of fan) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(
            e.x,
            e.z,
            Math.sin(a) * 9.2,
            Math.cos(a) * 9.2,
            Math.round(11 * dmgScale),
            false,
            1.35,
            0x84cc16,
          );
        }
      }
    } else if (e.kind === 'prototype') {
      // FINAL BOSS THE PROTOTYPE (1006) — 3-Pattern Steel Claw, Needle Barrage & High-Voltage Core!
      e.attackSubMode = (e.attackSubMode + 1) % 3;
      const lungeSpd = e.attackSubMode === 2 ? 15.8 : 12.6;
      e.vx = Math.sin(e.attackAngle) * lungeSpd;
      e.vz = Math.cos(e.attackAngle) * lungeSpd;

      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xef4444), 0.48);
      this.spawnShockwave(e.x, e.z, 0.4, e.telegraphRadius * 0.68, new THREE.Color(0x94a3b8), 0.38);
      this.spawnParticles(e.x, 1.6, e.z, 32, new THREE.Color(0xef4444), 8.8);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.5);

      if (e.attackSubMode === 0) {
        this.spawnLightningArc(e.x, 2.2, e.z, this.px, 1.2, this.pz);
      }
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.45) {
        this.damagePlayer(Math.round(17 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1 || (e.enraged && e.attackSubMode === 2)) {
        const fan = e.enraged ? [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75] : [-0.6, -0.3, 0, 0.3, 0.6];
        for (const offset of fan) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(
            e.x,
            e.z,
            Math.sin(a) * 9.5,
            Math.cos(a) * 9.5,
            Math.round(11 * dmgScale),
            false,
            1.5,
            0xef4444,
          );
        }
      }
    } else if (e.kind === 'chica') {
      for (const offset of [-0.22, 0, 0.22]) {
        const a = e.attackAngle + offset;
        this.spawnProjectile(
          e.x,
          e.z,
          Math.sin(a) * 8.6,
          Math.cos(a) * 8.6,
          Math.round(10 * dmgScale),
          false,
          1.2,
          0xf472b6,
        );
      }
    } else if (e.kind === 'foxy' || e.kind === 'yarnaby') {
      e.vx = Math.sin(e.attackAngle) * (e.kind === 'foxy' ? 18.5 : 17.2);
      e.vz = Math.cos(e.attackAngle) * (e.kind === 'foxy' ? 18.5 : 17.2);
      synthAudio.playMonsterGrowl(false);
      this.spawnParticles(
        e.x,
        1.0,
        e.z,
        14,
        new THREE.Color(e.kind === 'foxy' ? 0xef4444 : 0xfacc15),
        6.0,
      );
    } else if (e.kind === 'boxy') {
      e.vx = Math.sin(e.attackAngle) * 10.8;
      e.vz = Math.cos(e.attackAngle) * 10.8;
      this.spawnShockwave(e.x, e.z, 0.45, e.telegraphRadius, new THREE.Color(0xef4444), 0.38);
      this.spawnParticles(e.x, 0.9, e.z, 16, new THREE.Color(0xfacc15), 6.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(13 * dmgScale), e.x, e.z, true);
      }
    } else if (e.kind === 'bonnie') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      this.spawnShockwave(e.x, e.z, 0.5, e.telegraphRadius, new THREE.Color(0x818cf8), 0.38);
      this.spawnParticles(e.x, 0.8, e.z, 18, new THREE.Color(0x818cf8), 6.4);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(14 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.32, 0, 0.32]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.4, Math.cos(a) * 8.4, 10, false, 1.2, 0x818cf8);
        }
      }
    } else if (e.kind === 'mommy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 12.2;
      e.vz = Math.cos(e.attackAngle) * 12.2;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xec4899), 0.42);
      this.spawnParticles(e.x, 1.0, e.z, 22, new THREE.Color(0xf472b6), 7.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(14 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.55, -0.27, 0, 0.27, 0.55]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 10, false, 1.3, 0xec4899);
        }
      }
    } else if (e.kind === 'catnap') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 11.4;
      e.vz = Math.cos(e.attackAngle) * 11.4;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf43f5e), 0.48);
      this.spawnShockwave(e.x, e.z, 0.4, e.telegraphRadius * 0.72, new THREE.Color(0xa855f7), 0.38);
      this.spawnParticles(e.x, 1.1, e.z, 28, new THREE.Color(0xf43f5e), 7.5);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.4);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(15 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.48, -0.16, 0.16, 0.48]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 11, false, 1.35, 0xf43f5e);
        }
      }
    } else if (e.kind === 'freddy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 10.8;
      e.vz = Math.cos(e.attackAngle) * 10.8;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf59e0b), 0.44);
      this.spawnParticles(e.x, 0.8, e.z, 22, new THREE.Color(0x38bdf8), 7.0);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(15 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.45, -0.15, 0.15, 0.45]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 11, false, 1.3, 0x38bdf8);
        }
      }
    } else if (e.kind === 'huggy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 11.8;
      e.vz = Math.cos(e.attackAngle) * 11.8;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0x3b82f6), 0.44);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(15 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.4, 0, 0.4]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.4, Math.cos(a) * 8.4, 11, false, 1.2, 0x3b82f6);
        }
      }
    } else if (e.kind === 'kissy') {
      e.attackSubMode = (e.attackSubMode + 1) % 2;
      e.vx = Math.sin(e.attackAngle) * 12.4;
      e.vz = Math.cos(e.attackAngle) * 12.4;
      this.spawnShockwave(e.x, e.z, 0.6, e.telegraphRadius, new THREE.Color(0xf472b6), 0.42);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
      if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius + 0.35) {
        this.damagePlayer(Math.round(14 * dmgScale), e.x, e.z, true);
      }
      if (e.attackSubMode === 1) {
        for (const offset of [-0.55, -0.25, 0, 0.25, 0.55]) {
          const a = e.attackAngle + offset;
          this.spawnProjectile(e.x, e.z, Math.sin(a) * 8.5, Math.cos(a) * 8.5, 10, false, 1.2, 0xf472b6);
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

      if (p.life <= 0 || Math.abs(p.x) > WORLD_HALF_SIZE + 2 || Math.abs(p.z) > WORLD_HALF_SIZE + 2) {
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
      const magnetRange = c.age > 0.5 ? 36 : 6.0;
      if (dist < magnetRange) {
        const pull = c.age > 0.5 ? 24 : 12;
        c.x += (dx / Math.max(dist, 0.01)) * pull * dt;
        c.z += (dz / Math.max(dist, 0.01)) * pull * dt;
        c.y = THREE.MathUtils.damp(c.y, this.py + 1.0, 8, dt);
      }

      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y += dt * 4.5;

      if (dist < 1.15) {
        c.active = false;
        c.mesh.visible = false;
        this.coinBank += c.value;
        if (this.encounterStage === 'explore' || this.encounterStage === 'chase') {
          this.sprintBoostTimer = Math.max(this.sprintBoostTimer, 1.35);
        }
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
      maxAge: 0.88,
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

  // --- Hero & Indoor Campaign World Animations ---

  private updateTitlePose(dt: number): void {
    this.titleSpinAngle += dt * (this.customizingFocus ? 0.62 : 0.35);
    const previewZ = this.campaignId === 'poppy' ? 14 : 10;
    this.hero.root.position.set(0, 0, previewZ);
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

  private updateCampaignWorldAmbience(dt: number): void {
    const t = this.elapsed;

    // Scroll Make-A-Friend Factory conveyor belt texture
    if (this.campaignId === 'poppy') {
      this.textures.conveyorBeltAlbedo.offset.y = (this.textures.conveyorBeltAlbedo.offset.y - dt * 0.55) % 1;
    }

    // Flickering Lab 1006 / Safe Room warning bulbs
    this.world.flickerLamps.forEach((lamp, idx) => {
      const mat = lamp.material as THREE.MeshStandardMaterial;
      const flicker = Math.sin(t * 14 + idx * 4.1) * Math.sin(t * 4.5 + idx);
      mat.emissiveIntensity = flicker > 0.52 ? 0.6 : 2.6;
    });

    // Red Smoke Vent beacons & ground mist pulse
    this.world.beaconLights.forEach((b, idx) => {
      const mat = b.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.6 + Math.sin(t * 3.8 + idx * 2.0) * 0.7;
    });
    this.world.redSmokeMeshes.forEach((m, idx) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(t * 1.6 + idx * 1.4) * 0.06;
    });

    // Wayfinder Objective Beacon animation during Exploration
    if (this.world.objectiveBeacon.visible) {
      const pulse = 1 + Math.sin(t * 4.4) * 0.14;
      this.world.objectiveRing.scale.set(pulse, pulse, 1);
      this.world.objectiveArrow.position.y = 3.25 + Math.sin(t * 4.8) * 0.42;
      this.world.objectiveArrow.rotation.y += dt * 2.2;
    }
    // Animate interactive Circuit Switch, Hydraulic Blast Doors, Speed Pads & Surge Wall
    this.world.updateInteractiveProps(dt, t);
  }

  private applyProjection(aspect: number): void {
    const { camera } = this;
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.aspect = aspect;
    } else {
      camera.left = (-this.camFrustum * aspect) / 2;
      camera.right = (this.camFrustum * aspect) / 2;
      camera.top = this.camFrustum / 2;
      camera.bottom = -this.camFrustum / 2;
    }
    camera.updateProjectionMatrix();
  }

  private updateCamera(dt: number): void {
    let targetFrustum = 15.8;
    if (this.phase === 'title') {
      const previewZ = this.campaignId === 'poppy' ? 14 : 10;
      targetFrustum = this.customizingFocus ? 7.2 : 9.4;
      _v3.set(this.customizingFocus ? 0 : -1.5, 1.1, previewZ + (this.customizingFocus ? 0.4 : 1.0));
    } else if (this.phase === 'upgrade') {
      targetFrustum = 10.5;
      _v3.set(this.px, 1.1, this.pz);
    } else {
      targetFrustum =
        this.campaignId === 'tunnel'
          ? 17.8
          : this.activePowerup === 'flight'
            ? 18.0
            : this.sprintBoostTimer > 0
              ? 17.4
              : this.encounterStage === 'boss'
                ? 17.0
                : this.attackMode === 'nova'
                  ? 13.6
                  : 15.8;
      // In Act 2 Tunnel, look slightly ahead (-Z) so upcoming arrows, pads & laser gates are always crystal clear!
      const tunnelLookAheadZ = this.campaignId === 'tunnel' ? -3.4 : 0;
      _v3.set(this.px * (this.campaignId === 'tunnel' ? 0.55 : 1), 0.9 + this.py * 0.4, this.pz + tunnelLookAheadZ);
    }

    if (this.look && this.phase === 'playing' && this.campaignId !== 'tunnel') {
      // Closer than classic; in a duel, frame both fighters and tighten as they meet
      targetFrustum *= 0.8;
      const foe = this.enemies[0];
      if (foe) {
        const gap = Math.hypot(foe.x - this.px, foe.z - this.pz);
        const pull = gap < 14 ? 0.4 : 0;
        _v3.x += (foe.x - this.px) * pull;
        _v3.z += (foe.z - this.pz) * pull;
        _v3.y += 0.9;
        targetFrustum = THREE.MathUtils.clamp(9.8 + gap * 0.5, 10.6, targetFrustum + 1);
      }
      if (this.hitstopTimer > 0) targetFrustum *= 0.86;
    }

    this.camFocus.x = THREE.MathUtils.damp(this.camFocus.x, _v3.x, 7.2, dt);
    this.camFocus.y = THREE.MathUtils.damp(this.camFocus.y, _v3.y, 7.2, dt);
    this.camFocus.z = THREE.MathUtils.damp(this.camFocus.z, _v3.z, 7.2, dt);

    if (this.look) this.keyLight.position.set(this.camFocus.x - 10, 20, this.camFocus.z + 14);
    else this.keyLight.position.set(this.camFocus.x + 16, 22, this.camFocus.z + 14);
    this.keyLight.target.position.set(this.camFocus.x, 0, this.camFocus.z);
    this.keyLight.target.updateMatrixWorld();

    const prevFrustum = this.camFrustum;
    this.camFrustum = THREE.MathUtils.damp(this.camFrustum, targetFrustum, 5.5, dt);
    if (Math.abs(this.camFrustum - prevFrustum) > 0.002) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(this.container.clientHeight || window.innerHeight, 1);
      const aspect = w / h;
      this.applyProjection(aspect);
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 1.2;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 1.0;

    const orbitOffset = this.phase === 'title' ? Math.sin(this.elapsed * 0.25) * 2.0 : 0;
    const rise = this.lookMode === 'realistic' ? 12.2 : this.look ? 14 : 16.5;
    _v1.set(18 + orbitOffset, rise, 18 - orbitOffset * 0.7);
    // A real lens stands back until the frame is as tall as the flat camera's
    if (this.lookMode === 'realistic') {
      this.focusDistance = this.camFrustum / (2 * Math.tan(THREE.MathUtils.degToRad(LENS_FOV / 2)));
      _v1.setLength(this.focusDistance);
    }
    this.camera.position.copy(this.camFocus).add(_v1);
    this.camera.position.x += sx;
    this.camera.position.y += sy;
    this.camera.lookAt(this.camFocus);
  }

  // --- HUD Snapshot Emission ---

  private emitHud(): void {
    const camp = this.getCampaignDef();
    const curEnc = this.getCurrentEncounter();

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

    const bosses: BossHudInfo[] = this.enemies.map((e) => ({
      id: e.id,
      kind: e.kind,
      name: e.name,
      color: e.bossColor,
      hpRatio: Math.max(0, e.hp / e.maxHp),
      isFinalBoss: e.isFinalBoss,
      enraged: e.enraged,
      portraitUrl: getEnemyPortraitUrl(e.kind),
    }));

    const blips: MinimapBlip[] = [];
    if (this.phase === 'playing') {
      if (this.roomSwitchState === 'locked' && this.activeSwitchPos) {
        blips.push({
          x: this.activeSwitchPos.x / WORLD_HALF_SIZE,
          z: this.activeSwitchPos.z / WORLD_HALF_SIZE,
          kind: 'objective',
          color: curEnc?.accentColor ?? '#f59e0b',
        });
      } else if (this.campaignId === 'tunnel' && this.tunnelStage === 2) {
        blips.push({
          x: 0,
          z: -28 / WORLD_HALF_SIZE,
          kind: 'objective',
          color: '#ffc857',
        });
      } else if (this.encounterStage === 'explore' && curEnc) {
        blips.push({
          x: curEnc.triggerX / WORLD_HALF_SIZE,
          z: curEnc.triggerZ / WORLD_HALF_SIZE,
          kind: 'objective',
          color: curEnc.accentColor,
        });
      }
    }
    for (const e of this.enemies) {
      blips.push({
        x: e.x / WORLD_HALF_SIZE,
        z: e.z / WORLD_HALF_SIZE,
        kind: 'boss',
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
    const objectiveText =
      this.campaignId === 'tunnel'
        ? this.tunnelStage === 0
          ? 'Follow arrows! Step on YELLOW PAD to shut off Laser Gate 1'
          : this.tunnelStage === 1
            ? this.roomSwitchState === 'opened'
              ? 'Laser Gate 1 open! Sprint forward to the next speed pad!'
              : 'Step on CYAN PAD to shut off Laser Gate 2!'
            : 'EXIT OPEN! Run into the GOLDEN PORTAL to enter Freddy’s Diner!'
        : this.encounterStage === 'explore' || this.encounterStage === 'chase'
          ? curEnc
            ? curEnc.objectiveHint
            : 'Campaign Complete!'
          : curEnc
            ? curEnc.isFinalBoss
              ? `FINAL BOSS: Defeat ${curEnc.name}`
              : `Defeat ${curEnc.name} in ${curEnc.roomName}`
            : '';

    this.onHudUpdate({
      phase: this.phase,
      campaignId: this.campaignId,
      chapterNumber: camp.chapterNumber,
      totalChapters: CAMPAIGN_CHAPTER_ORDER.length,
      campaignTitle: camp.title,
      venueName: camp.venueName,
      completedCampaigns: [...this.completedCampaigns],
      encounterIndex:
        this.campaignId === 'tunnel'
          ? this.tunnelStage + 1
          : Math.min(camp.encounters.length, this.encounterIndex + 1),
      totalEncounters: this.campaignId === 'tunnel' ? 3 : camp.encounters.length,
      encounterStage: this.encounterStage,
      currentRoomName: this.currentRoomName,
      objectiveText,
      canOpenWorkshop:
        this.phase === 'playing' &&
        this.encounterStage === 'explore' &&
        this.campaignId !== 'tunnel' &&
        this.chapterTransitionDelay <= 0,
      lightingPreset: camp.lightingPreset,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      exoShield: Math.ceil(this.exoShield),
      overdrive: Math.floor(this.overdrive),
      dashCooldownRatio: Math.max(0, Math.min(1, this.dashCooldown / dashCdMax)),
      heavyCooldownRatio: Math.max(0, Math.min(1, this.heavyCooldown / 0.95)),
      bosses,
      bag: { ...this.bag },
      bagCursor: this.bagCursor,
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
      storyBeat: this.storyBeat,
      activeChase: this.activeChase ? { ...this.activeChase } : null,
      speedBoostActive: this.sprintBoostTimer > 0,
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

    this.readGamepad();
    this.stepSimulation(dt);
    if (this.look) {
      this.lobbySet?.update(dt, this.campaignId === 'poppy', this.encounterIndex === 0, this.world.obstacles);
      this.look.render(dt, this.elapsed, this.focusDistance);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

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
    characterVoices.stop();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearEnemies();
    this.clearPickups();
    this.hero.dispose();
    this.lobbySet?.dispose();
    this.look?.dispose();
    this.windowPattern?.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.envTexture?.dispose();
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());

    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

const HERO_RADIUS = 0.62;
const LATE_START_COINS = 150;

/** How hard the fights are. `hp` and `damage` multiply the numbers in the campaign catalog. */
const TOUGHNESS = {
  villain: { hp: 1.6, damage: 1.2, guard: 3 },
  boss: { hp: 1.8, damage: 1.2, guard: 5 },
  /** Warning before each extra attack in a string: long enough to walk or dash clear. */
  followUpWindup: 0.5,
  hpPerAct: 0.2,
};

/** Moves a circle at (x, z) to the edge of any circle it overlaps. */
function pushOutOf(
  blockers: readonly { x: number; z: number; r: number }[],
  x: number,
  z: number,
  radius: number
): { x: number; z: number } {
  for (const b of blockers) {
    const dx = x - b.x;
    const dz = z - b.z;
    const reach = radius + b.r;
    const d = Math.hypot(dx, dz);
    if (d >= reach) continue;
    // Exactly on top of each other there is no direction to go, so pick one
    x = b.x + (d > 0.001 ? dx / d : 0) * reach;
    z = b.z + (d > 0.001 ? dz / d : 1) * reach;
  }
  return { x, z };
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
