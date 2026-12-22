export type MaskStyle = 'none' | 'visor' | 'domino' | 'cowl' | 'halo';
export type BackStyle = 'cape' | 'wings' | 'scarf' | 'rings';
export type EmblemStyle = 'bolt' | 'star' | 'heart' | 'shield';
export type LightingPreset = 'daylight' | 'horror';
export type CampaignId = 'poppy' | 'tunnel' | 'fnaf' | 'carnival' | 'downtown';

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
    description: 'Pumps up giant superhero muscles for 2.2× power & floor-shaking knockback!',
    duration: 16,
    color: '#ff9e44',
  },
  flight: {
    id: 'flight',
    label: 'Super Flight',
    shortTag: 'SKY SOAR',
    description: 'Soar above shockwaves & traps with +55% speed and diving strikes!',
    duration: 16,
    color: '#4ee2c0',
  },
  lightsaber: {
    id: 'lightsaber',
    label: 'Plasma Lightsaber',
    shortTag: 'SABER SLASH',
    description: 'Wield a blazing plasma blade with wide sweeping arcs that deflect projectiles!',
    duration: 17,
    color: '#38bdf8',
  },
  eyelaser: {
    id: 'eyelaser',
    label: 'Eye Lasers',
    shortTag: 'HEAT VISION',
    description: 'Fire twin searing laser beams straight from your eyes across the room!',
    duration: 16,
    color: '#ff4d6d',
  },
  exoskeleton: {
    id: 'exoskeleton',
    label: 'Robot Exoskeleton',
    shortTag: 'RARE MECH SUIT',
    description: 'Rare armored mech exoskeleton with energy shield, auto shoulder blasters & mega slams!',
    duration: 22,
    color: '#ffc857',
    rare: true,
  },
};

/** Bag slot order; slot n is used with number key n. */
export const POWERUP_ORDER: PowerupType[] = ['lightsaber', 'muscles', 'flight', 'eyelaser', 'exoskeleton'];

/** How many of one power-up the bag can hold. */
export const BAG_STACK_LIMIT = 3;

export function createEmptyBag(): Record<PowerupType, number> {
  return { lightsaber: 0, muscles: 0, flight: 0, eyelaser: 0, exoskeleton: 0 };
}

export type CampaignEnemyKind =
  | 'boxy'
  | 'yarnaby'
  | 'kissy'
  | 'huggy'
  | 'mommy'
  | 'catnap'
  | 'prototype'
  | 'chica'
  | 'bonnie'
  | 'foxy'
  | 'freddy'
  | 'springtrap';

export interface StoryBeatInfo {
  id: number;
  speaker: string;
  text: string;
  color: string;
  portraitUrl: string;
}

export interface ActiveChaseHud {
  title: string;
  subtitle: string;
  progress: number;
  accentColor: string;
}

export interface CampaignEncounterDef {
  id: string;
  kind: CampaignEnemyKind;
  name: string;
  roomName: string;
  objectiveHint: string;
  triggerX: number;
  triggerZ: number;
  spawnX: number;
  spawnZ: number;
  hp: number;
  speed: number;
  damageScale: number;
  isFinalBoss?: boolean;
  isMiniBoss?: boolean;
  accentColor: string;
  /** Quick Circuit Switch pad that instantly slides open this room's Blast Door */
  switchX?: number;
  switchZ?: number;
  doorX?: number;
  doorZ?: number;
  doorRotY?: number;
  /** Live chase sequence triggered while approaching this encounter's override switch */
  chaseMode?: 'mommy_playcare' | 'foxy_cove';
  /** What the villain says on arrival, in place of their usual greeting */
  entrance?: string;
  /** Short non-blocking story beat displayed when moving toward this encounter */
  approachBeat?: {
    speaker: string;
    text: string;
    color: string;
    portraitKind: 'hero' | CampaignEnemyKind;
  };
}

export interface CampaignDefinition {
  id: CampaignId;
  chapterNumber: number;
  title: string;
  venueName: string;
  subtitle: string;
  finalBossName: string;
  accentColor: string;
  badgeColor: string;
  lightingPreset: LightingPreset;
  skyHex: number;
  fogDensity: number;
  playerStartX: number;
  /** Said when the act’s last boss falls */
  outro?: { text: string; banner: string };
  playerStartZ: number;
  encounters: CampaignEncounterDef[];
}

export const CAMPAIGN_CHAPTER_ORDER: CampaignId[] = ['poppy', 'tunnel', 'fnaf', 'carnival', 'downtown'];

export const CAMPAIGN_CATALOG: Record<CampaignId, CampaignDefinition> = {
  poppy: {
    id: 'poppy',
    chapterNumber: 1,
    title: 'Poppy Playtime',
    venueName: 'Playtime Co. Toy Factory',
    subtitle: 'Trace the hijacked yellow power cable through the Toy Factory, trip quick circuit switches, outrun Mommy Long Legs, and stop The Prototype in Lab 1006.',
    finalBossName: 'The Prototype (1006)',
    accentColor: '#ec4899',
    badgeColor: '#38bdf8',
    lightingPreset: 'horror',
    skyHex: 0x131628,
    fogDensity: 0.0115,
    playerStartX: 0,
    playerStartZ: 25,
    encounters: [
      {
        id: 'poppy-1',
        kind: 'boxy',
        name: 'Boxy Boo',
        roomName: 'Reception Lobby',
        objectiveHint: 'Follow the glowing yellow power cable into Reception!',
        triggerX: 0,
        triggerZ: 14,
        spawnX: 0,
        spawnZ: 6,
        hp: 190,
        speed: 4.1,
        damageScale: 0.9,
        accentColor: '#ef4444',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'Whoa—high-voltage cables are draining the city grid straight into Playtime Co.!',
          color: '#4ee2c0',
          portraitKind: 'hero',
        },
      },
      {
        id: 'poppy-2',
        kind: 'yarnaby',
        name: 'Yarnaby',
        roomName: 'Make-A-Friend Assembly Line',
        objectiveHint: 'Hit the West Circuit Switch to blast open the Assembly Line!',
        triggerX: -19,
        triggerZ: 12,
        spawnX: -25,
        spawnZ: 6,
        switchX: -12.5,
        switchZ: 13.5,
        doorX: -15.5,
        doorZ: 12,
        doorRotY: Math.PI / 2,
        hp: 225,
        speed: 4.8,
        damageScale: 0.95,
        accentColor: '#facc15',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'The power cable runs west! Flip that floor switch to blast open the conveyor door!',
          color: '#facc15',
          portraitKind: 'hero',
        },
      },
      {
        id: 'poppy-3',
        kind: 'kissy',
        name: 'Kissy Missy',
        roomName: 'Game Station Atrium',
        objectiveHint: 'Sprint east along the coins & flip the Game Station Switch!',
        triggerX: 19,
        triggerZ: 10,
        spawnX: 25,
        spawnZ: 3,
        switchX: 12.5,
        switchZ: 11,
        doorX: 15.5,
        doorZ: 10,
        doorRotY: Math.PI / 2,
        hp: 290,
        speed: 4.15,
        damageScale: 1.0,
        isMiniBoss: true,
        accentColor: '#f472b6',
        approachBeat: {
          speaker: 'Kissy Missy',
          text: 'The main power cable splits through Game Station—watch out!',
          color: '#f472b6',
          portraitKind: 'kissy',
        },
      },
      {
        id: 'poppy-4',
        kind: 'huggy',
        name: 'Huggy Wuggy',
        roomName: 'Toy Storage Warehouse',
        objectiveHint: 'Flip the Northwest Storage Breaker to open the Warehouse!',
        triggerX: -18,
        triggerZ: -12,
        spawnX: -24,
        spawnZ: -19,
        switchX: -12,
        switchZ: -6,
        doorX: -15.5,
        doorZ: -10,
        doorRotY: Math.PI / 2,
        hp: 360,
        speed: 3.9,
        damageScale: 1.08,
        isMiniBoss: true,
        accentColor: '#3b82f6',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'The cable dives deeper toward Toy Storage—something big is waiting!',
          color: '#3b82f6',
          portraitKind: 'hero',
        },
      },
      {
        id: 'poppy-5',
        kind: 'mommy',
        name: 'Mommy Long Legs',
        roomName: 'Playcare Spider Atrium',
        objectiveHint: 'CHASE ALERT! Dodge Playcare web beams & slam the Override Switch!',
        triggerX: 19,
        triggerZ: -14,
        spawnX: 25,
        spawnZ: -20,
        switchX: 12.5,
        switchZ: -12,
        doorX: 16,
        doorZ: -13.5,
        doorRotY: Math.PI / 2,
        chaseMode: 'mommy_playcare',
        hp: 410,
        speed: 4.1,
        damageScale: 1.12,
        isMiniBoss: true,
        accentColor: '#ec4899',
        approachBeat: {
          speaker: 'Mommy Long Legs',
          text: 'Red alert! Run fast, little hero—can you reach the Playcare switch in time?!',
          color: '#ec4899',
          portraitKind: 'mommy',
        },
      },
      {
        id: 'poppy-6',
        kind: 'catnap',
        name: 'CatNap',
        roomName: 'Red Smoke Sector',
        objectiveHint: 'Trip the Central Vent Switch to clear the Red Smoke blast door!',
        triggerX: 0,
        triggerZ: -8,
        spawnX: 0,
        spawnZ: -15,
        switchX: 5,
        switchZ: -4,
        doorX: 0,
        doorZ: -5.5,
        doorRotY: 0,
        hp: 470,
        speed: 4.0,
        damageScale: 1.18,
        isMiniBoss: true,
        accentColor: '#a855f7',
        approachBeat: {
          speaker: 'CatNap',
          text: 'Lab 1006 lies beyond my Red Smoke... none shall pass.',
          color: '#a855f7',
          portraitKind: 'catnap',
        },
      },
      {
        id: 'poppy-7',
        kind: 'prototype',
        name: 'The Prototype (1006)',
        roomName: 'Lab 1006 Containment Core',
        objectiveHint: 'ACT 1 BOSS: Flip the Lab 1006 Airlock Switch & face The Prototype!',
        triggerX: 0,
        triggerZ: -23,
        spawnX: 0,
        spawnZ: -29,
        switchX: 0,
        switchZ: -17.5,
        doorX: 0,
        doorZ: -20.5,
        doorRotY: 0,
        hp: 960,
        speed: 4.4,
        damageScale: 1.38,
        isFinalBoss: true,
        accentColor: '#ef4444',
        approachBeat: {
          speaker: 'The Prototype (1006)',
          text: 'Someone at the far end of the underground tunnel is siphoning my reactor! Face me!',
          color: '#ef4444',
          portraitKind: 'prototype',
        },
      },
    ],
  },

  tunnel: {
    id: 'tunnel',
    chapterNumber: 2,
    title: 'Underground Power Tunnel',
    venueName: 'Sub-Level Power Conduit',
    subtitle: 'Outrun the collapsing Lab 1006 overload surge! Hit speed boost rails and slam two bulkhead switches to burst straight into Freddy Fazbear’s Diner.',
    finalBossName: 'Fazbear Basement Bulkhead',
    accentColor: '#f59e0b',
    badgeColor: '#06b6d4',
    lightingPreset: 'horror',
    skyHex: 0x0f111c,
    fogDensity: 0.013,
    playerStartX: 0,
    playerStartZ: 28,
    encounters: [],
  },

  fnaf: {
    id: 'fnaf',
    chapterNumber: 3,
    title: "Five Nights at Freddy's",
    venueName: "Freddy Fazbear's Family Diner",
    subtitle: 'Burst out of the basement hatch into the supercharged Diner! Duel Chica, Bonnie, Foxy, and Freddy before severing Springtrap’s stolen power core.',
    finalBossName: 'Springtrap',
    accentColor: '#f59e0b',
    badgeColor: '#84cc16',
    lightingPreset: 'horror',
    skyHex: 0x161224,
    fogDensity: 0.011,
    playerStartX: 0,
    playerStartZ: 24,
    outro: {
      text: 'Springtrap is finished! Wait… his cable runs out the back door, toward those carnival lights!',
      banner: 'DINER CLEARED! FOLLOW THE CABLE!',
    },
    encounters: [
      {
        id: 'fnaf-1',
        kind: 'chica',
        name: 'Chica',
        roomName: 'Dining Hall & Kitchen',
        objectiveHint: 'Chica spotted you exiting the basement hatch—defend the Dining Hall!',
        triggerX: 6,
        triggerZ: 15,
        spawnX: 16,
        spawnZ: 10,
        hp: 210,
        speed: 3.7,
        damageScale: 0.92,
        accentColor: '#eab308',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'The tunnel cable pops right out under Freddy Fazbear’s Diner—the animatronics are supercharged!',
          color: '#f59e0b',
          portraitKind: 'hero',
        },
      },
      {
        id: 'fnaf-2',
        kind: 'bonnie',
        name: 'Bonnie',
        roomName: 'Arcade & West Hallway',
        objectiveHint: 'Flip the Arcade Fuse Switch to blast open the West Hallway!',
        triggerX: -18,
        triggerZ: 10,
        spawnX: -24,
        spawnZ: 4,
        switchX: -11.5,
        switchZ: 12,
        doorX: -15,
        doorZ: 10.5,
        doorRotY: Math.PI / 2,
        hp: 265,
        speed: 3.85,
        damageScale: 1.0,
        accentColor: '#818cf8',
        approachBeat: {
          speaker: 'Bonnie',
          text: 'Power surge hit my amp! Hit that breaker and come rock with me!',
          color: '#818cf8',
          portraitKind: 'bonnie',
        },
      },
      {
        id: 'fnaf-3',
        kind: 'foxy',
        name: 'Foxy the Pirate',
        roomName: 'Pirate Cove',
        objectiveHint: 'CHASE ALERT! Outrun Foxy’s hallway dash & slam the Pirate Cove Strobe Switch!',
        triggerX: -18,
        triggerZ: -13,
        spawnX: -25,
        spawnZ: -18,
        switchX: -15,
        switchZ: -6,
        doorX: -18,
        doorZ: -9.5,
        doorRotY: 0,
        chaseMode: 'foxy_cove',
        hp: 310,
        speed: 5.1,
        damageScale: 1.08,
        isMiniBoss: true,
        accentColor: '#ef4444',
        approachBeat: {
          speaker: 'Foxy the Pirate',
          text: 'Yarr! Pirate Cove curtains are open—sprint for that strobe switch, lad!',
          color: '#ef4444',
          portraitKind: 'foxy',
        },
      },
      {
        id: 'fnaf-4',
        kind: 'freddy',
        name: 'Freddy Fazbear',
        roomName: 'Main Show Stage',
        objectiveHint: 'Hit the Stage Spotlight Breaker to summon Freddy Fazbear!',
        triggerX: 0,
        triggerZ: -14,
        spawnX: 0,
        spawnZ: -22,
        switchX: -5,
        switchZ: -9,
        doorX: 0,
        doorZ: -11.5,
        doorRotY: 0,
        hp: 450,
        speed: 3.8,
        damageScale: 1.15,
        isMiniBoss: true,
        accentColor: '#f59e0b',
        approachBeat: {
          speaker: 'Freddy Fazbear',
          text: 'The spotlights are blazing... the final show begins before the Safe Room!',
          color: '#f59e0b',
          portraitKind: 'freddy',
        },
      },
      {
        id: 'fnaf-5',
        kind: 'springtrap',
        name: 'Springtrap',
        roomName: 'Backroom Safe Room',
        objectiveHint: 'GRAND FINALE: Blow open the Safe Room Blast Door & stop Springtrap!',
        triggerX: 18,
        triggerZ: -15,
        spawnX: 25,
        spawnZ: -21,
        switchX: 11.5,
        switchZ: -15,
        doorX: 15,
        doorZ: -16.5,
        doorRotY: Math.PI / 2,
        hp: 940,
        speed: 4.35,
        damageScale: 1.38,
        isFinalBoss: true,
        accentColor: '#84cc16',
        approachBeat: {
          speaker: 'Springtrap',
          text: 'You traced my cable all the way here... step inside the Safe Room and witness true power!',
          color: '#84cc16',
          portraitKind: 'springtrap',
        },
      },
    ],
  },

  carnival: {
    id: 'carnival',
    chapterNumber: 4,
    title: 'Midnight Carnival',
    venueName: 'Fazbear Midnight Carnival',
    subtitle: 'Follow the cable out of the Diner to a carnival that only opens at midnight, and take the show back from Ringmaster Mommy.',
    finalBossName: 'Ringmaster Mommy',
    accentColor: '#ec4899',
    badgeColor: '#facc15',
    lightingPreset: 'horror',
    skyHex: 0x0c0b16,
    fogDensity: 0.0105,
    playerStartX: 0,
    playerStartZ: 25,
    outro: {
      text: 'The Big Top is closed for good! But the cable keeps going… all the way downtown!',
      banner: 'CARNIVAL CLEARED! NEXT STOP: DOWNTOWN!',
    },
    encounters: [
      {
        id: 'carnival-1',
        kind: 'yarnaby',
        name: 'Yarnaby',
        roomName: 'Carnival Gate',
        objectiveHint: 'Head up the boardwalk into the carnival!',
        triggerX: 0,
        triggerZ: 14,
        spawnX: 0,
        spawnZ: 6,
        hp: 330,
        speed: 4.9,
        damageScale: 1.08,
        accentColor: '#facc15',
        entrance: 'Step right up, little hero! The lion show starts with you!',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'The cable runs out the back of the Diner… into a carnival? At midnight?',
          color: '#4ee2c0',
          portraitKind: 'hero',
        },
      },
      {
        id: 'carnival-2',
        kind: 'chica',
        name: 'Chica',
        roomName: 'Popcorn Alley',
        objectiveHint: 'Hit the west switch to open Popcorn Alley!',
        triggerX: -19,
        triggerZ: 12,
        spawnX: -25,
        spawnZ: 6,
        switchX: -12.5,
        switchZ: 13.5,
        doorX: -15.5,
        doorZ: 12,
        doorRotY: Math.PI / 2,
        hp: 370,
        speed: 4.2,
        damageScale: 1.1,
        accentColor: '#eab308',
        entrance: 'Fresh popcorn! And tonight, the hero is the topping!',
        approachBeat: {
          speaker: 'Chica',
          text: 'I got a new job, superhero! Come and taste the popcorn!',
          color: '#eab308',
          portraitKind: 'chica',
        },
      },
      {
        id: 'carnival-3',
        kind: 'bonnie',
        name: 'Bonnie',
        roomName: 'Midnight Bandstand',
        objectiveHint: 'Flip the bandstand breaker on the east side!',
        triggerX: 19,
        triggerZ: 10,
        spawnX: 25,
        spawnZ: 3,
        switchX: 12.5,
        switchZ: 11,
        doorX: 15.5,
        doorZ: 10,
        doorRotY: Math.PI / 2,
        hp: 430,
        speed: 4.4,
        damageScale: 1.14,
        isMiniBoss: true,
        accentColor: '#818cf8',
        entrance: 'Welcome to my midnight show! Front row seats, just for you!',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'I can hear a guitar over there. Bonnie wants a rematch!',
          color: '#4ee2c0',
          portraitKind: 'hero',
        },
      },
      {
        id: 'carnival-4',
        kind: 'foxy',
        name: 'Foxy',
        roomName: 'Pirate Ship Ride',
        objectiveHint: 'Trip the ride switch in the north west!',
        triggerX: -18,
        triggerZ: -12,
        spawnX: -24,
        spawnZ: -19,
        switchX: -12,
        switchZ: -6,
        doorX: -15.5,
        doorZ: -10,
        doorRotY: Math.PI / 2,
        hp: 500,
        speed: 5.0,
        damageScale: 1.2,
        isMiniBoss: true,
        accentColor: '#ef4444',
        entrance: 'All aboard me pirate ride, matey! There be no way off!',
        approachBeat: {
          speaker: 'Foxy',
          text: 'Ye found the carnival, did ye? Come and ride with ol’ Foxy!',
          color: '#ef4444',
          portraitKind: 'foxy',
        },
      },
      {
        id: 'carnival-5',
        kind: 'mommy',
        name: 'Ringmaster Mommy',
        roomName: 'The Big Top',
        objectiveHint: 'ACT 4 BOSS: Open the Big Top and face the Ringmaster!',
        triggerX: 0,
        triggerZ: -23,
        spawnX: 0,
        spawnZ: -29,
        switchX: 0,
        switchZ: -17.5,
        doorX: 0,
        doorZ: -20.5,
        doorRotY: 0,
        hp: 1050,
        speed: 4.5,
        damageScale: 1.42,
        isFinalBoss: true,
        accentColor: '#ec4899',
        entrance: 'Ladies and gentlemen! Tonight, Mommy makes a hero disappear!',
        approachBeat: {
          speaker: 'Ringmaster Mommy',
          text: 'The star of the show has arrived! Come into my tent, little hero!',
          color: '#ec4899',
          portraitKind: 'mommy',
        },
      },
    ],
  },

  downtown: {
    id: 'downtown',
    chapterNumber: 5,
    title: 'Cityblox Downtown',
    venueName: 'Cityblox Downtown',
    subtitle: 'The villains have reached the city. Fight through the rain, street by street, and stop The Prototype for the last time.',
    finalBossName: 'The Prototype Reborn',
    accentColor: '#38bdf8',
    badgeColor: '#ef4444',
    lightingPreset: 'horror',
    skyHex: 0x0a0e18,
    fogDensity: 0.0115,
    playerStartX: 0,
    playerStartZ: 25,
    outro: {
      text: 'The lights are back on, and the whole city is safe! We did it!',
      banner: 'THE CITY IS SAFE! CAMPAIGN COMPLETE!',
    },
    encounters: [
      {
        id: 'downtown-1',
        kind: 'boxy',
        name: 'Boxy Boo',
        roomName: 'Crossroads',
        objectiveHint: 'Get to the crossroads! Something is loose in the city!',
        triggerX: 0,
        triggerZ: 14,
        spawnX: 0,
        spawnZ: 6,
        hp: 450,
        speed: 4.9,
        damageScale: 1.16,
        accentColor: '#ef4444',
        entrance: 'Surprise! I popped all the way downtown!',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'They followed the cable home. This is my city, and I’m not letting them have it!',
          color: '#4ee2c0',
          portraitKind: 'hero',
        },
      },
      {
        id: 'downtown-2',
        kind: 'kissy',
        name: 'Kissy Missy',
        roomName: 'Arcade Street',
        objectiveHint: 'Hit the west switch to clear Arcade Street!',
        triggerX: -19,
        triggerZ: 12,
        spawnX: -25,
        spawnZ: 6,
        switchX: -12.5,
        switchZ: 13.5,
        doorX: -15.5,
        doorZ: 12,
        doorRotY: Math.PI / 2,
        hp: 500,
        speed: 4.6,
        damageScale: 1.18,
        isMiniBoss: true,
        accentColor: '#f472b6',
        entrance: 'I can’t stop myself, the signal is too strong! You have to snap me out of it!',
        approachBeat: {
          speaker: 'Kissy Missy',
          text: 'Something is controlling me! Please, hurry!',
          color: '#f472b6',
          portraitKind: 'kissy',
        },
      },
      {
        id: 'downtown-3',
        kind: 'huggy',
        name: 'Huggy Wuggy',
        roomName: 'East Avenue',
        objectiveHint: 'Flip the East Avenue breaker!',
        triggerX: 19,
        triggerZ: 10,
        spawnX: 25,
        spawnZ: 3,
        switchX: 12.5,
        switchZ: 11,
        doorX: 15.5,
        doorZ: 10,
        doorRotY: Math.PI / 2,
        hp: 580,
        speed: 4.4,
        damageScale: 1.24,
        isMiniBoss: true,
        accentColor: '#3b82f6',
        entrance: 'This whole city is my toy box now! Come and get squeezed!',
        approachBeat: {
          speaker: 'Ahmed',
          text: 'Those cars are bouncing. That can only be Huggy!',
          color: '#4ee2c0',
          portraitKind: 'hero',
        },
      },
      {
        id: 'downtown-4',
        kind: 'freddy',
        name: 'Freddy Fazbear',
        roomName: 'Diner Corner',
        objectiveHint: 'Trip the diner fuse in the north west!',
        triggerX: -18,
        triggerZ: -12,
        spawnX: -24,
        spawnZ: -19,
        switchX: -12,
        switchZ: -6,
        doorX: -15.5,
        doorZ: -10,
        doorRotY: Math.PI / 2,
        hp: 640,
        speed: 4.3,
        damageScale: 1.28,
        isMiniBoss: true,
        accentColor: '#f59e0b',
        entrance: 'The whole city is my stage tonight! Shall we begin?',
        approachBeat: {
          speaker: 'Freddy Fazbear',
          text: 'Every light in the city, pointed at me. It is showtime!',
          color: '#f59e0b',
          portraitKind: 'freddy',
        },
      },
      {
        id: 'downtown-5',
        kind: 'prototype',
        name: 'The Prototype Reborn',
        roomName: 'Cityblox Plaza',
        objectiveHint: 'FINAL BOSS: Break into the plaza and end this!',
        triggerX: 0,
        triggerZ: -23,
        spawnX: 0,
        spawnZ: -29,
        switchX: 0,
        switchZ: -17.5,
        doorX: 0,
        doorZ: -20.5,
        doorRotY: 0,
        hp: 1300,
        speed: 4.7,
        damageScale: 1.5,
        isFinalBoss: true,
        accentColor: '#ef4444',
        entrance: 'You took me apart. The city put me back together. Now I am everywhere!',
        approachBeat: {
          speaker: 'The Prototype Reborn',
          text: 'Did you really think one laboratory could hold me?',
          color: '#ef4444',
          portraitKind: 'prototype',
        },
      },
    ],
  },
};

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
    summary: 'Sprint and fly faster between rooms with shorter dash cooldowns.',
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
    title: 'Shockwave Knuckles',
    summary: 'Finishers, heavy smashes, and Exoskeleton stomps unleash wider impact shockwaves.',
    statTag: '+28% Slam Radius',
    baseCost: 40,
    maxLevel: 4,
    accent: '#38bdf8',
  },
  {
    id: 'neon_shielding',
    title: 'Hero Armor Vest',
    summary: 'Raises maximum health and restores 50 HP immediately.',
    statTag: '+25 Max HP · Heal 50',
    baseCost: 30,
    maxLevel: 5,
    accent: '#67f3d5',
  },
  {
    id: 'lightning_chain',
    title: 'High-Voltage Strike',
    summary: 'Heavy smashes & lasers discharge high-voltage shock arcs into bosses.',
    statTag: '+20 Bonus Voltage Dmg',
    baseCost: 45,
    maxLevel: 4,
    accent: '#7dd3fc',
  },
  {
    id: 'overdrive_core',
    title: 'Nova Reactor Core',
    summary: 'Charges Nova Burst faster and strengthens its blast & heal.',
    statTag: '+30% Charge · +22% Nova',
    baseCost: 40,
    maxLevel: 4,
    accent: '#ff9e7d',
  },
];

export type GamePhase =
  | 'title'
  | 'playing'
  | 'upgrade'
  | 'paused'
  | 'chapterclear'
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

export interface BossHudInfo {
  id: number;
  kind: CampaignEnemyKind;
  name: string;
  color: string;
  hpRatio: number;
  isFinalBoss: boolean;
  enraged: boolean;
  portraitUrl: string;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'powerup' | 'rare' | 'objective';
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  campaignId: CampaignId;
  chapterNumber: number;
  totalChapters: number;
  campaignTitle: string;
  venueName: string;
  completedCampaigns: CampaignId[];
  encounterIndex: number; // 1-based current encounter
  totalEncounters: number;
  encounterStage: 'explore' | 'fighting' | 'boss' | 'chase';
  currentRoomName: string;
  objectiveText: string;
  canOpenWorkshop: boolean;
  lightingPreset: LightingPreset;
  hp: number;
  maxHp: number;
  exoShield: number;
  overdrive: number;
  dashCooldownRatio: number;
  heavyCooldownRatio: number;
  bosses: BossHudInfo[];
  bag: Record<PowerupType, number>;
  /** Slot a controller will use next */
  bagCursor: number;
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
  storyBeat: StoryBeatInfo | null;
  activeChase: ActiveChaseHud | null;
  speedBoostActive: boolean;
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

export const SPRINGTRAP_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#141a0d"/>
      <rect x="24" y="6" width="14" height="30" rx="5" fill="#6b7338" stroke="#292e14" stroke-width="3"/>
      <rect x="58" y="16" width="14" height="19" rx="4" fill="#5a612f" stroke="#292e14" stroke-width="3"/>
      <path d="M62 16 L66 10 L70 16" stroke="#94a3b8" stroke-width="2.5" fill="none"/>
      <ellipse cx="48" cy="58" rx="28" ry="26" fill="#6d753b" stroke="#252911" stroke-width="3"/>
      <path d="M24 52 L32 48 L29 60 Z" fill="#1e2414"/>
      <ellipse cx="48" cy="66" rx="17" ry="11" fill="#8c9452"/>
      <ellipse cx="48" cy="60" rx="6.5" ry="4" fill="#18181b"/>
      <circle cx="36" cy="48" r="8" fill="#090a0d"/>
      <circle cx="60" cy="48" r="8" fill="#090a0d"/>
      <circle cx="36" cy="48" r="3.4" fill="#d9f99d"/>
      <circle cx="60" cy="48" r="3.4" fill="#d9f99d"/>
      <rect x="32" y="73" width="32" height="10" rx="3" fill="#14100d"/>
      <path d="M36 74v8M42 74v8M48 74v8M54 74v8M60 74v8" stroke="#e2e8c0" stroke-width="2.5"/>
    </svg>`,
  );

export const PROTOTYPE_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#170b0f"/>
      <path d="M14 84 L26 32 L38 14" stroke="#94a3b8" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M82 84 L70 32 L58 14" stroke="#94a3b8" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M48 84 L48 18" stroke="#64748b" stroke-width="6"/>
      <polygon points="48,26 68,48 60,74 36,74 28,48" fill="#1e2430" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="48" cy="50" r="12" fill="#090a0f" stroke="#ef4444" stroke-width="3"/>
      <circle cx="48" cy="50" r="5.5" fill="#ff2a4b"/>
      <path d="M36 66 L60 66 M39 71 L57 71" stroke="#cbd5e1" stroke-width="2.5"/>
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

export const CHICA_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#2a2208"/>
      <ellipse cx="48" cy="52" rx="28" ry="27" fill="#eab308" stroke="#713f12" stroke-width="3"/>
      <circle cx="36" cy="44" r="8" fill="#0f172a"/>
      <circle cx="60" cy="44" r="8" fill="#0f172a"/>
      <circle cx="36" cy="44" r="3.5" fill="#e879f9"/>
      <circle cx="60" cy="44" r="3.5" fill="#e879f9"/>
      <polygon points="48,52 33,66 63,66" fill="#f97316" stroke="#7c2d12" stroke-width="2.5"/>
    </svg>`,
  );

export const BONNIE_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#181433"/>
      <rect x="26" y="6" width="13" height="28" rx="5" fill="#5c52b5"/>
      <rect x="57" y="6" width="13" height="28" rx="5" fill="#5c52b5"/>
      <ellipse cx="48" cy="58" rx="27" ry="25" fill="#5c52b5" stroke="#2e2673" stroke-width="3"/>
      <ellipse cx="48" cy="66" rx="16" ry="10" fill="#a59ee8"/>
      <circle cx="36" cy="49" r="7.5" fill="#0f172a"/>
      <circle cx="60" cy="49" r="7.5" fill="#0f172a"/>
      <circle cx="36" cy="49" r="3" fill="#ff4d6d"/>
      <circle cx="60" cy="49" r="3" fill="#ff4d6d"/>
    </svg>`,
  );

export const FOXY_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#290f12"/>
      <polygon points="18,44 26,12 42,32" fill="#c22b2b"/>
      <polygon points="78,44 70,12 54,32" fill="#c22b2b"/>
      <ellipse cx="48" cy="56" rx="28" ry="24" fill="#c22b2b" stroke="#5c1111" stroke-width="3"/>
      <circle cx="35" cy="48" r="7" fill="#0f172a"/>
      <circle cx="35" cy="48" r="3" fill="#fde047"/>
      <circle cx="60" cy="48" r="9" fill="#111827"/>
      <line x1="20" y1="38" x2="76" y2="54" stroke="#111827" stroke-width="4"/>
      <ellipse cx="48" cy="65" rx="14" ry="8" fill="#e69f84"/>
      <circle cx="48" cy="61" r="4.5" fill="#0f172a"/>
    </svg>`,
  );

export const BOXY_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#141d38"/>
      <rect x="20" y="20" width="56" height="56" rx="6" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
      <circle cx="36" cy="42" r="9" fill="#ffffff"/>
      <circle cx="60" cy="42" r="9" fill="#ffffff"/>
      <circle cx="36" cy="42" r="4" fill="#0f172a"/>
      <circle cx="60" cy="42" r="4" fill="#0f172a"/>
      <rect x="28" y="58" width="40" height="12" rx="3" fill="#0f172a"/>
      <polygon points="34,58 38,68 42,58" fill="#ffffff"/>
      <polygon points="46,58 50,68 54,58" fill="#ffffff"/>
      <polygon points="58,58 62,68 66,58" fill="#ffffff"/>
    </svg>`,
  );

export const YARNABY_PORTRAIT_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#241c09"/>
      <circle cx="48" cy="48" r="36" fill="none" stroke="#ef4444" stroke-width="8" stroke-dasharray="12 10"/>
      <circle cx="48" cy="48" r="32" fill="none" stroke="#38bdf8" stroke-width="6" stroke-dasharray="10 12"/>
      <circle cx="48" cy="50" r="24" fill="#facc15" stroke="#a16207" stroke-width="3"/>
      <circle cx="39" cy="46" r="6" fill="#0f172a"/>
      <circle cx="57" cy="46" r="6" fill="#0f172a"/>
      <circle cx="39" cy="46" r="2.5" fill="#fde047"/>
      <circle cx="57" cy="46" r="2.5" fill="#fde047"/>
      <rect x="38" y="58" width="20" height="8" rx="2" fill="#0f172a"/>
    </svg>`,
  );

export function getEnemyPortraitUrl(kind: CampaignEnemyKind): string {
  switch (kind) {
    case 'huggy':
      return HUGGY_PORTRAIT_URL;
    case 'kissy':
      return KISSY_PORTRAIT_URL;
    case 'mommy':
      return MOMMY_PORTRAIT_URL;
    case 'catnap':
      return CATNAP_PORTRAIT_URL;
    case 'prototype':
      return PROTOTYPE_PORTRAIT_URL;
    case 'boxy':
      return BOXY_PORTRAIT_URL;
    case 'yarnaby':
      return YARNABY_PORTRAIT_URL;
    case 'freddy':
      return FREDDY_PORTRAIT_URL;
    case 'springtrap':
      return SPRINGTRAP_PORTRAIT_URL;
    case 'chica':
      return CHICA_PORTRAIT_URL;
    case 'bonnie':
      return BONNIE_PORTRAIT_URL;
    case 'foxy':
      return FOXY_PORTRAIT_URL;
  }
}
