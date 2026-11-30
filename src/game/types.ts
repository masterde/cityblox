export type MaskStyle = 'none' | 'visor' | 'domino' | 'cowl' | 'halo';
export type BackStyle = 'cape' | 'wings' | 'scarf' | 'rings';
export type EmblemStyle = 'bolt' | 'star' | 'heart' | 'shield';
export type LightingPreset = 'daylight' | 'horror';

export type PowerupType =
  | 'muscles'
  | 'flight'
  | 'lightsaber'
  | 'eyelaser'
  | 'exoskeleton';

export interface PowerupDefinition {
  id: PowerupType;
  label: string;
  shortTag: string;
  description: string;
  duration: number;
  color: string;
  rare?: boolean;
}

export const POWERUP_CATALOG: Record<PowerupType, PowerupDefinition> = {
  muscles: {
    id: 'muscles',
    label: 'Super Muscles',
    shortTag: 'MEGA STRENGTH',
    description: 'Pumps up giant superhero muscles for 2.2× power & street-shaking knockback!',
    duration: 15,
    color: '#ff9e44',
  },
  flight: {
    id: 'flight',
    label: 'Super Flight',
    shortTag: 'SKY SOAR',
    description: 'Soar above city traffic & monster slams with +55% speed and diving strikes!',
    duration: 15,
    color: '#4ee2c0',
  },
  lightsaber: {
    id: 'lightsaber',
    label: 'Plasma Lightsaber',
    shortTag: 'SABER SLASH',
    description: 'Wield a blazing plasma blade with wide sweeping arcs that deflect projectiles!',
    duration: 16,
    color: '#38bdf8',
  },
  eyelaser: {
    id: 'eyelaser',
    label: 'Eye Lasers',
    shortTag: 'HEAT VISION',
    description: 'Fire twin searing laser beams straight from your eyes down the city streets!',
    duration: 15,
    color: '#ff4d6d',
  },
  exoskeleton: {
    id: 'exoskeleton',
    label: 'Robot Exoskeleton',
    shortTag: 'RARE MECH SUIT',
    description: 'Rare armored mech exoskeleton with energy shield, auto shoulder blasters & mega slams!',
    duration: 20,
    color: '#ffc857',
    rare: true,
  },
};

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  bossLabel: string;
  lightingPreset: LightingPreset;
  wavesCount: number;
  skyHex: number;
  fogDensity: number;
  accentColor: string;
  spawnX: number;
  spawnZ: number;
}

export const LEVEL_CATALOG: LevelDefinition[] = [
  {
    id: 1,
    name: 'Sunny City Plaza',
    subtitle: 'Bright daytime streets with Boxy Boo, Bonnie, Chica, Foxy & Mommy Long Legs',
    bossLabel: 'Mommy Long Legs',
    lightingPreset: 'daylight',
    wavesCount: 2,
    skyHex: 0x7bc8ff,
    fogDensity: 0.0042,
    accentColor: '#ec4899',
    spawnX: 0,
    spawnZ: 2,
  },
  {
    id: 2,
    name: 'Toy Town Avenue',
    subtitle: 'Cheerful sunny blocks swarming with Yarnaby, Boxy Boo & Freddy Fazbear',
    bossLabel: 'Freddy Fazbear',
    lightingPreset: 'daylight',
    wavesCount: 2,
    skyHex: 0x8ad4ff,
    fogDensity: 0.004,
    accentColor: '#f59e0b',
    spawnX: -4,
    spawnZ: -3,
  },
  {
    id: 3,
    name: 'Twilight Crossroads',
    subtitle: 'Spooky twilight haze, glowing windows, flickering streetlights & Huggy Wuggy',
    bossLabel: 'Huggy Wuggy',
    lightingPreset: 'horror',
    wavesCount: 2,
    skyHex: 0x161c36,
    fogDensity: 0.0155,
    accentColor: '#38bdf8',
    spawnX: 0,
    spawnZ: 2,
  },
  {
    id: 4,
    name: 'Rainbow Park Block',
    subtitle: 'Sunny neighborhood playground invaded by Yarnaby, Boxy Boo & Kissy Missy',
    bossLabel: 'Kissy Missy',
    lightingPreset: 'daylight',
    wavesCount: 2,
    skyHex: 0x76ccff,
    fogDensity: 0.0042,
    accentColor: '#f472b6',
    spawnX: 14,
    spawnZ: -14,
  },
  {
    id: 5,
    name: 'Midnight Toy Factory',
    subtitle: 'Purple twilight fog, deep alley shadows & CatNap with Mommy Long Legs',
    bossLabel: 'CatNap & Mommy Long Legs',
    lightingPreset: 'horror',
    wavesCount: 2,
    skyHex: 0x1c1433,
    fogDensity: 0.017,
    accentColor: '#a855f7',
    spawnX: -14,
    spawnZ: 14,
  },
  {
    id: 6,
    name: 'Starlight Showdown',
    subtitle: 'Playful spooky night finale against Huggy Wuggy, CatNap & Freddy Fazbear',
    bossLabel: 'Huggy, CatNap & Freddy',
    lightingPreset: 'horror',
    wavesCount: 2,
    skyHex: 0x18132e,
    fogDensity: 0.0175,
    accentColor: '#ffc857',
    spawnX: 0,
    spawnZ: 0,
  },
];

export interface HeroCustomization {
  name: string;
  suitColor: string;
  accentColor: string;
  energyColor: string;
  maskStyle: MaskStyle;
  backStyle: BackStyle;
  emblemStyle: EmblemStyle;
}

export interface HeroPreset {
  id: string;
  label: string;
  config: HeroCustomization;
}

export const HERO_PRESETS: HeroPreset[] = [
  {
    id: 'comic-kid',
    label: 'Street Hero',
    config: {
      name: 'Ahmed',
      suitColor: '#2563eb',
      accentColor: '#ef4444',
      energyColor: '#ffc857',
      maskStyle: 'none',
      backStyle: 'cape',
      emblemStyle: 'bolt',
    },
  },
  {
    id: 'sky-ranger',
    label: 'Sky Ranger',
    config: {
      name: 'Ahmed',
      suitColor: '#0ea5e9',
      accentColor: '#f59e0b',
      energyColor: '#4ee2c0',
      maskStyle: 'none',
      backStyle: 'wings',
      emblemStyle: 'shield',
    },
  },
  {
    id: 'crimson-spark',
    label: 'Crimson Runner',
    config: {
      name: 'Ahmed',
      suitColor: '#dc2626',
      accentColor: '#fbbf24',
      energyColor: '#38bdf8',
      maskStyle: 'visor',
      backStyle: 'scarf',
      emblemStyle: 'bolt',
    },
  },
  {
    id: 'star-ace',
    label: 'Star Ace',
    config: {
      name: 'Ahmed',
      suitColor: '#6d28d9',
      accentColor: '#f472b6',
      energyColor: '#ffc857',
      maskStyle: 'halo',
      backStyle: 'rings',
      emblemStyle: 'star',
    },
  },
];

export const SUIT_SWATCHES = [
  '#2563eb',
  '#0ea5e9',
  '#dc2626',
  '#16a34a',
  '#6d28d9',
  '#334155',
  '#ea580c',
  '#f1f5f9',
];

export const ACCENT_SWATCHES = [
  '#ef4444',
  '#f59e0b',
  '#ec4899',
  '#38bdf8',
  '#a78bfa',
  '#4ee2c0',
  '#84cc16',
  '#f8fafc',
];

export const ENERGY_SWATCHES = [
  '#ffc857',
  '#4ee2c0',
  '#38bdf8',
  '#ff4d6d',
  '#c4b5fd',
  '#fb923c',
];

export type UpgradeId =
  | 'kinetic_gauntlets'
  | 'starlight_boots'
  | 'combo_magnet'
  | 'shockwave_knuckles'
  | 'neon_shielding'
  | 'lightning_chain'
  | 'overdrive_core'
  | 'power_battery';

export interface UpgradeDefinition {
  id: UpgradeId;
  title: string;
  summary: string;
  statTag: string;
  baseCost: number;
  maxLevel: number;
  accent: string;
}

export const UPGRADE_CATALOG: UpgradeDefinition[] = [
  {
    id: 'kinetic_gauntlets',
    title: 'Super Strength',
    summary: 'Boosts punches, Lightsaber slashes, Eye Lasers, and Muscle smashes.',
    statTag: '+22% Attack Power',
    baseCost: 35,
    maxLevel: 5,
    accent: '#ff7597',
  },
  {
    id: 'starlight_boots',
    title: 'Turbo Sneakers',
    summary: 'Sprint and fly faster down the wide city streets with shorter dash cooldowns.',
    statTag: '+12% Speed · -18% Dash CD',
    baseCost: 30,
    maxLevel: 5,
    accent: '#4ee2c0',
  },
  {
    id: 'power_battery',
    title: 'Super Power Battery',
    summary: 'Extends Muscles, Flight, Lightsaber, Eye Laser & Exoskeleton duration + rare drops!',
    statTag: '+25% Powerup Time · +Rare',
    baseCost: 40,
    maxLevel: 5,
    accent: '#ffc857',
  },
  {
    id: 'combo_magnet',
    title: 'Combo Adrenaline',
    summary: 'Extends combo window and amplifies multiplier Spark Coin rewards.',
    statTag: '+1.4s Combo · +20% Mult',
    baseCost: 35,
    maxLevel: 5,
    accent: '#a78bfa',
  },
  {
    id: 'shockwave_knuckles',
    title: 'Asphalt Shockwave',
    summary: 'Finishers, heavy smashes, and Exoskeleton stomps unleash wider street shockwaves.',
    statTag: '+28% Slam Radius',
    baseCost: 40,
    maxLevel: 4,
    accent: '#38bdf8',
  },
  {
    id: 'neon_shielding',
    title: 'Hero Armor Vest',
    summary: 'Raises maximum health and restores 45 HP immediately.',
    statTag: '+25 Max HP · Heal 45',
    baseCost: 30,
    maxLevel: 5,
    accent: '#67f3d5',
  },
  {
    id: 'lightning_chain',
    title: 'High-Voltage Chain',
    summary: 'Heavy smashes & lasers arc street lightning into nearby toy monsters.',
    statTag: '+1 Chain Target · +14 Dmg',
    baseCost: 45,
    maxLevel: 4,
    accent: '#7dd3fc',
  },
  {
    id: 'overdrive_core',
    title: 'Nova Reactor Core',
    summary: 'Charges Nova Burst faster and strengthens its monster-clearing blast & heal.',
    statTag: '+30% Charge · +20% Nova',
    baseCost: 40,
    maxLevel: 4,
    accent: '#ff9e7d',
  },
];

export type GamePhase =
  | 'title'
  | 'playing'
  | 'upgrade'
  | 'levelclear'
  | 'paused'
  | 'victory'
  | 'gameover';

export interface ComboTier {
  label: string;
  multiplier: number;
  color: string;
}

export function getComboTier(combo: number, bonusLevel: number): ComboTier {
  const bonus = 1 + bonusLevel * 0.2;
  if (combo >= 30) {
    return { label: 'Unstoppable', multiplier: +(4.0 * bonus).toFixed(1), color: '#ffc857' };
  }
  if (combo >= 18) {
    return { label: 'Fearless', multiplier: +(3.0 * bonus).toFixed(1), color: '#ff4d6d' };
  }
  if (combo >= 10) {
    return { label: 'Electric', multiplier: +(2.0 * bonus).toFixed(1), color: '#4ee2c0' };
  }
  if (combo >= 5) {
    return { label: 'Charged', multiplier: +(1.5 * bonus).toFixed(1), color: '#a78bfa' };
  }
  return { label: 'Ready', multiplier: +(1.0 * bonus).toFixed(1), color: '#cbd5e1' };
}

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
  scale: number;
}

export interface MonsterSpeechBubble {
  id: number;
  speaker: string;
  text: string;
  color: string;
  x: number;
  y: number;
}

export const CITY_BLOCK_NAMES: string[] = [
  'Downtown Retail Plaza',
  'Toy Town Avenue',
  'Harbor Warehouse Block',
  'Central City Park',
  'Playtime Factory Yard',
  'Midtown Theater Row',
];

export interface BossHudInfo {
  id: number;
  kind: 'huggy' | 'kissy' | 'freddy' | 'mommy' | 'catnap' | 'boxy' | 'yarnaby';
  name: string;
  color: string;
  hpRatio: number;
  portraitUrl: string;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'powerup' | 'rare';
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  level: number;
  levelName: string;
  cityBlock: number;
  cityBlockName: string;
  lightingPreset: LightingPreset;
  completedLevels: number[];
  hp: number;
  maxHp: number;
  exoShield: number;
  overdrive: number;
  dashCooldownRatio: number;
  heavyCooldownRatio: number;
  wave: number;
  wavesInLevel: number;
  endless: boolean;
  zoneName: string;
  inHorrorZone: boolean;
  enemiesRemaining: number;
  bosses: BossHudInfo[];
  activePowerup: PowerupType | null;
  powerupRemaining: number;
  powerupRatio: number;
  score: number;
  highScore: number;
  coins: number;
  combo: number;
  maxCombo: number;
  comboTimerRatio: number;
  comboTier: ComboTier;
  upgradeLevels: Record<UpgradeId, number>;
  shopOffers: UpgradeId[];
  rerollCost: number;
  bannerText: string | null;
  callouts: FloatingCallout[];
  speechBubbles: MonsterSpeechBubble[];
  playerNormX: number;
  playerNormZ: number;
  blips: MinimapBlip[];
}

export const INITIAL_UPGRADE_LEVELS: Record<UpgradeId, number> = {
  kinetic_gauntlets: 0,
  starlight_boots: 0,
  combo_magnet: 0,
  shockwave_knuckles: 0,
  neon_shielding: 0,
  lightning_chain: 0,
  overdrive_core: 0,
  power_battery: 0,
};

export const VICTORY_LEVEL = LEVEL_CATALOG.length;
export const KID_PORTRAIT_URL = '/assets/aistudio/Ahmed_Photo_White_Background_d581f19c.png';
export const HUGGY_PORTRAIT_URL = '/assets/aistudio/MonsterHuggyWuggymain_abb6f920.webp';
export const KISSY_PORTRAIT_URL = '/assets/aistudio/Kissy_Missy_f2b9aa3a.webp';

export const FREDDY_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#21140d"/>
      <circle cx="24" cy="30" r="12" fill="#7c4823" stroke="#2d170a" stroke-width="3"/>
      <circle cx="72" cy="30" r="12" fill="#7c4823" stroke="#2d170a" stroke-width="3"/>
      <circle cx="24" cy="30" r="6" fill="#be844d"/>
      <circle cx="72" cy="30" r="6" fill="#be844d"/>
      <rect x="33" y="6" width="30" height="22" rx="3" fill="#14141a"/>
      <rect x="25" y="24" width="46" height="6" rx="2" fill="#252530"/>
      <ellipse cx="48" cy="54" rx="29" ry="26" fill="#8c5228" stroke="#2d170a" stroke-width="3"/>
      <ellipse cx="48" cy="64" rx="18" ry="12" fill="#cc945e"/>
      <ellipse cx="48" cy="59" rx="7" ry="4.5" fill="#111"/>
      <circle cx="36" cy="46" r="7.5" fill="#0d0d14"/>
      <circle cx="60" cy="46" r="7.5" fill="#0d0d14"/>
      <circle cx="36" cy="46" r="3" fill="#7dd3fc"/>
      <circle cx="60" cy="46" r="3" fill="#7dd3fc"/>
      <rect x="34" y="72" width="28" height="9" rx="3" fill="#140a08"/>
      <path d="M38 73v7M44 73v7M50 73v7M56 73v7" stroke="#f8fafc" stroke-width="2.5"/>
    </svg>`,
  );

export const MOMMY_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#290f24"/>
      <circle cx="18" cy="34" r="16" fill="#db2777"/>
      <circle cx="78" cy="34" r="16" fill="#db2777"/>
      <circle cx="26" cy="30" r="6" fill="#38bdf8"/>
      <circle cx="70" cy="30" r="6" fill="#38bdf8"/>
      <ellipse cx="48" cy="52" rx="26" ry="28" fill="#f472b6" stroke="#831843" stroke-width="3"/>
      <circle cx="36" cy="46" r="8" fill="#ffffff"/>
      <circle cx="60" cy="46" r="8" fill="#ffffff"/>
      <circle cx="36" cy="46" r="5" fill="#22c55e"/>
      <circle cx="60" cy="46" r="5" fill="#22c55e"/>
      <circle cx="36" cy="46" r="2.5" fill="#0f172a"/>
      <circle cx="60" cy="46" r="2.5" fill="#0f172a"/>
      <path d="M32 63 Q48 76 64 63" stroke="#be123c" stroke-width="5" fill="none" stroke-linecap="round"/>
    </svg>`,
  );

export const CATNAP_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#1d1033"/>
      <polygon points="18,46 22,12 42,32" fill="#8b5cf6" stroke="#3b0764" stroke-width="3"/>
      <polygon points="78,46 74,12 54,32" fill="#8b5cf6" stroke="#3b0764" stroke-width="3"/>
      <ellipse cx="48" cy="56" rx="28" ry="25" fill="#9370db" stroke="#3b0764" stroke-width="3"/>
      <circle cx="35" cy="48" r="8" fill="#09070f"/>
      <circle cx="61" cy="48" r="8" fill="#09070f"/>
      <circle cx="35" cy="48" r="2.6" fill="#ffffff"/>
      <circle cx="61" cy="48" r="2.6" fill="#ffffff"/>
      <polygon points="48,54 43,60 53,60" fill="#3b0764"/>
      <path d="M28 64 Q48 80 68 64" stroke="#09070f" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M44 82 A8 8 0 1 0 54 84 A6 6 0 1 1 44 82 Z" fill="#facc15"/>
    </svg>`,
  );
