/**
 * Offline Character Voice Acting & Context-Reactive Dialogue Engine.
 * Gives every Poppy Playtime and Five Nights at Freddy's character:
 * 1. A recorded voice (public/assets/voices, made by scripts/make-voices.ts), so every device
 *    plays the same performance. Browser speech is only the fallback for a missing clip.
 * 2. A custom Web Audio signature sound cue (Freddy's Toreador chime, Springtrap's metallic
 *    springlock creak, The Prototype's glitching mechanical mimicry, CatNap's gas hiss,
 *    Boxy's crank music box, Bonnie's electric guitar riff, Foxy's pirate horn, etc.)
 * 3. Meaningful context-reactive responses to the player's actual actions:
 *    entering their room, equipping specific powerups, dodging, heavy hits, half-HP enrage, and defeat!
 */

import { synthAudio } from './audio';
import { CampaignEnemyKind, PowerupType } from './types';

export type VoiceTrigger =
  | 'encounter'
  | 'taunt'
  | 'hitPlayer'
  | 'playerDodge'
  | 'heavyHit'
  | 'halfHp'
  | 'defeated'
  | 'powerup';

interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
  voicePref: 'deep' | 'female' | 'raspy' | 'playful' | 'robotic';
  signature:
    | 'musicbox_freddy'
    | 'springlock'
    | 'prototype_glitch'
    | 'guitar_bonnie'
    | 'cupcake_chica'
    | 'pirate_foxy'
    | 'crank_boxy'
    | 'roar_yarnaby'
    | 'huggy_growl'
    | 'kissy_chime'
    | 'mommy_singsong'
    | 'catnap_hiss';
}

const VOICE_PROFILES: Record<CampaignEnemyKind, CharacterVoiceProfile> = {
  // Five Nights at Freddy's
  freddy: { pitch: 0.45, rate: 0.88, voicePref: 'deep', signature: 'musicbox_freddy' },
  springtrap: { pitch: 0.36, rate: 0.78, voicePref: 'raspy', signature: 'springlock' },
  bonnie: { pitch: 0.72, rate: 1.0, voicePref: 'deep', signature: 'guitar_bonnie' },
  chica: { pitch: 1.42, rate: 1.12, voicePref: 'female', signature: 'cupcake_chica' },
  foxy: { pitch: 0.82, rate: 1.18, voicePref: 'raspy', signature: 'pirate_foxy' },
  // Poppy Playtime
  boxy: { pitch: 1.28, rate: 1.16, voicePref: 'playful', signature: 'crank_boxy' },
  yarnaby: { pitch: 0.86, rate: 1.12, voicePref: 'playful', signature: 'roar_yarnaby' },
  huggy: { pitch: 0.68, rate: 1.02, voicePref: 'deep', signature: 'huggy_growl' },
  kissy: { pitch: 1.32, rate: 0.98, voicePref: 'female', signature: 'kissy_chime' },
  mommy: { pitch: 1.48, rate: 1.06, voicePref: 'female', signature: 'mommy_singsong' },
  catnap: { pitch: 0.48, rate: 0.74, voicePref: 'deep', signature: 'catnap_hiss' },
  prototype: { pitch: 0.4, rate: 0.84, voicePref: 'robotic', signature: 'prototype_glitch' },
};

interface CharacterDialogueBank {
  encounter: string[];
  taunt: string[];
  hitPlayer: string[];
  playerDodge: string[];
  heavyHit: string[];
  halfHp: string[];
  defeated: string[];
  powerup: Record<PowerupType, string>;
}

export const DIALOGUE_BANKS: Record<CampaignEnemyKind, CharacterDialogueBank> = {
  // =========================================================================
  // FIVE NIGHTS AT FREDDY'S — FREDDY FAZBEAR'S FAMILY DINER
  // =========================================================================
  chica: {
    encounter: [
      'You just climbed out of the basement power hatch! Party time!',
      'Ooh, a superhero from the tunnel! Want a slice of pizza?',
    ],
    taunt: [
      'Mr. Cupcake is supercharged!',
      'This surge feels electric!',
    ],
    hitPlayer: [
      'Gotcha! Order up!',
      'Fresh out of the oven!',
    ],
    playerDodge: [
      'Hey! You spilled my cupcakes!',
      'Hold still! Dinner is served!',
    ],
    heavyHit: [
      'Whoa! Watch the bib!',
      'Ow! You knocked my tray loose!',
    ],
    halfHp: [
      "Now I'm really turning up the heat!",
    ],
    defeated: [
      "Aww... the party's over... tell Freddy I tried...",
    ],
    powerup: {
      muscles: 'Whoa, big superhero muscles! Did you eat all the pizza?!',
      flight: 'Hey, no flying over the dining tables!',
      lightsaber: 'Ooh! A glowing plasma pizza cutter?!',
      eyelaser: 'Yikes! Those eye lasers are hotter than my oven!',
      exoskeleton: 'A giant robot suit?! Now that is shiny!',
    },
  },

  bonnie: {
    encounter: [
      'Stepping into my Arcade? Time to rock and roll!',
      'Hope you brought earplugs, hero. My guitar hits hard!',
    ],
    taunt: [
      'Check out this power chord!',
      'Feel the bass drop!',
    ],
    hitPlayer: [
      'Boom! Right on the beat!',
      'That chord rattled your sneakers!',
    ],
    playerDodge: [
      'Smooth footwork! You can dance, kid!',
      'Whoa, you slid right past my riff!',
    ],
    heavyHit: [
      'Ugh! You almost cracked my guitar!',
      'Heavy hit! Okay, you got rhythm!',
    ],
    halfHp: [
      'Cranking the amplifier to eleven!',
    ],
    defeated: [
      'Show... over... Foxy is waiting in Pirate Cove...',
    ],
    powerup: {
      muscles: 'Whoa! Those muscles hit harder than a drum solo!',
      flight: 'Flying over my arcade cabinets? Not fair!',
      lightsaber: 'A plasma blade? Let us see it duel my guitar!',
      eyelaser: 'Whoa! Free laser light show for my concert!',
      exoskeleton: 'Heavy metal exoskeleton! Now we are talking!',
    },
  },

  foxy: {
    encounter: [
      'Yarrr! Ye dared peek behind Pirate Cove curtain?!',
      'Ahoy, little hero! Time to walk the plank!',
    ],
    taunt: [
      "Yarrr! Comin' in fast, matey!",
      'Try outrunning Captain Foxy!',
    ],
    hitPlayer: [
      'Har har! Caught ya with me hook!',
      'Ye be too slow for a pirate fox!',
    ],
    playerDodge: [
      'Blast it! Slippery little landlubber!',
      'Argh! Ye dodged me fastest charge!',
    ],
    heavyHit: [
      'Arrgh! Me metal shins!',
      'Shiver me timbers, that packed a wallop!',
    ],
    halfHp: [
      'Full speed ahead! No mercy from Pirate Cove!',
    ],
    defeated: [
      'Argh... back to me curtain... Freddy waits on the stage...',
    ],
    powerup: {
      muscles: 'Blimey! Those be mighty giant muscles, matey!',
      flight: 'Hoist the sails! The landlubber can fly?!',
      lightsaber: 'A glowing cutlass?! En garde, hero!',
      eyelaser: 'By Davy Jones, laser eyes?!',
      exoskeleton: 'Great cannonballs! An ironclad mech suit!',
    },
  },

  freddy: {
    encounter: [
      "Har har har! Welcome to Freddy Fazbear's Show Stage!",
      'The lights are dim and the stage is mine. Are you ready for Freddy?',
    ],
    taunt: [
      'Listen closely to my music box...',
      'The main act is just getting started!',
    ],
    hitPlayer: [
      'Har har har! Encore!',
      'Nobody steals the spotlight from Freddy Fazbear!',
    ],
    playerDodge: [
      'Impressive dodge... you know this stage well!',
      'Quick on your feet, little hero!',
    ],
    heavyHit: [
      'Grrr! You knocked my top hat crooked!',
      'Such power! You truly are a worthy challenger!',
    ],
    halfHp: [
      'The power just went out... now hear my real finale!',
    ],
    defeated: [
      'My music box... is winding down... beware the Safe Room behind the stage...',
    ],
    powerup: {
      muscles: 'Super muscles?! Even my steel frame felt that!',
      flight: 'Soaring above my stage spotlights? Clever!',
      lightsaber: 'A glowing lightsaber on my stage?! What a spectacle!',
      eyelaser: 'Whoa! Watch those eye lasers near my velvet curtains!',
      exoskeleton: 'A rare Robot Exoskeleton! Let us test steel against steel!',
    },
  },

  springtrap: {
    encounter: [
      'You followed my underground power cable all the way from Playtime Co.! How fascinating.',
      'I tapped the Toy Factory reactor to awaken this diner... and now you walked right into my trap!',
    ],
    taunt: [
      'Playtime Co. built the power grid... and I claimed it all!',
      'Hear the springlocks snapping? Nowhere left to run!',
    ],
    hitPlayer: [
      'Too slow! Feel the weight of the springlocks!',
      'Pathetic... is that the best a hero can do?',
    ],
    playerDodge: [
      'Clever dash... it will not save you for long!',
      'You slipped away once. Try doing it again!',
    ],
    heavyHit: [
      'Grrrhh! That steel armor still burns... hit me harder!',
      'You dare strike me?! My servos will not break!',
    ],
    halfHp: [
      'ENOUGH! The phantoms rise! Feel the true terror of Springtrap!',
    ],
    defeated: [
      'No... impossible... remember this, hero... I always... come back...',
    ],
    powerup: {
      muscles: 'Giant muscles? Brute strength cannot crush the springlocks!',
      flight: 'Hover all you want, kid. These walls belong to me!',
      lightsaber: 'A plasma blade? Fire and steel never stopped me before!',
      eyelaser: 'Heat vision?! I have survived far worse flames than that!',
      exoskeleton: 'A gleaming mech exoskeleton? Ha! I am the original suit!',
    },
  },

  // =========================================================================
  // POPPY PLAYTIME — PLAYTIME CO. TOY FACTORY
  // =========================================================================
  boxy: {
    encounter: [
      'Crank, crank, crank... POP goes the Boxy Boo!',
      'Welcome to Playtime Co.! Ready for a surprise?!',
    ],
    taunt: [
      'Boing! Catch me if you can!',
      'Wanna peek inside my blue box?!',
    ],
    hitPlayer: [
      'Gotcha! Surprise slam!',
      'Haha! Right in the face!',
    ],
    playerDodge: [
      'Whoa! You jumped right over my springs!',
      'Hey! Come back here and play!',
    ],
    heavyHit: [
      'Oof! My music crank is rattling!',
      'Ow! You dented my painted star!',
    ],
    halfHp: [
      'Winding up faster! Boing, boing, BOING!',
    ],
    defeated: [
      'Pop... back into my box... Yarnaby is waiting on the assembly line...',
    ],
    powerup: {
      muscles: 'Whoa! Big strong superhero arms!',
      flight: 'Hey! Even my springs cannot bounce that high!',
      lightsaber: 'Yikes! Keep that glowing blade away from my springs!',
      eyelaser: 'Laser eyes?! That is cheating!',
      exoskeleton: 'Whoa, a giant golden robot toy! I want one!',
    },
  },

  yarnaby: {
    encounter: [
      'Raaawr! Nobody crosses the Make-A-Friend conveyor line!',
      'Grrr! Welcome to my toy workshop, little hero!',
    ],
    taunt: [
      'Fluffy lion pounce incoming!',
      'Grrr... catch my rainbow yarn!',
    ],
    hitPlayer: [
      'Raaawr! Pounced right on ya!',
      'Gotcha with my fluffy claws!',
    ],
    playerDodge: [
      'Grrr! Stop zipping around so fast!',
      'Missed! My yarn is tangled!',
    ],
    heavyHit: [
      'Yowch! You ruffled my rainbow mane!',
      'Grrr! That smash shook the conveyor belt!',
    ],
    halfHp: [
      'ROAAAR! Full lion speed!',
    ],
    defeated: [
      'Grrr... too strong... head east to Game Station...',
    ],
    powerup: {
      muscles: 'Raaawr! Those giant muscles look scary!',
      flight: 'Hey! Come back down here where I can pounce!',
      lightsaber: 'Whoa! Do not trim my rainbow yarn with that saber!',
      eyelaser: 'Yikes! Hot red lasers!',
      exoskeleton: 'Grrr! A giant armored robot?! Bring it on!',
    },
  },

  kissy: {
    encounter: [
      'Welcome to Game Station! Let us see if you can pass my test!',
      'Stay sharp, hero... the deeper factory wings are dangerous!',
    ],
    taunt: [
      'Watch out for my ribbon wave!',
      'Show me your best superhero move!',
    ],
    hitPlayer: [
      'Oops! Caught you off guard!',
      'Keep your guard up, little hero!',
    ],
    playerDodge: [
      'Nice dash! You are getting really fast!',
      'Whoa! Clean dodge!',
    ],
    heavyHit: [
      'Whoa! That shockwave packed a punch!',
      'You really are strong, Ahmed!',
    ],
    halfHp: [
      'Okay, I will not hold back anymore!',
    ],
    defeated: [
      'You are ready... be careful, Huggy Wuggy is waiting in Toy Storage...',
    ],
    powerup: {
      muscles: 'Whoa, Super Muscles! You look unstoppable!',
      flight: 'Flying across Game Station! So cool!',
      lightsaber: 'A plasma lightsaber! Watch those sparks!',
      eyelaser: 'Whoa, eye lasers! Good thing I ducked!',
      exoskeleton: 'The rare Robot Exoskeleton! That will help against The Prototype!',
    },
  },

  huggy: {
    encounter: [
      'Hehehe... you wandered into Toy Storage. Time for a BIG hug!',
      'I have been watching you from the crates... come here, little hero!',
    ],
    taunt: [
      'Huggy wants to squeeze you tight!',
      'Nowhere to hide in my warehouse!',
    ],
    hitPlayer: [
      'Hehehe! Got you in my yellow mittens!',
      'How do you like that big hug?!',
    ],
    playerDodge: [
      'Grrr! Slippery little kid!',
      'Stop dodging my hugs!',
    ],
    heavyHit: [
      'Raaagh! That hurt my blue fur!',
      'Whoa! What a massive punch!',
    ],
    halfHp: [
      'NO MORE GAMES! HUGGY IS MAD NOW!',
    ],
    defeated: [
      'Aaargh... falling down the conveyor... Mommy Long Legs is next...',
    ],
    powerup: {
      muscles: 'Whoa! Giant muscles?! Let us see who squeezes harder!',
      flight: 'Hey! Get down here so Huggy can reach you!',
      lightsaber: 'Sharp glowing sword?! Stay back!',
      eyelaser: 'Ouch! Those eye beams singed my fur!',
      exoskeleton: 'A giant metal robot suit?! Even Huggy has to be careful!',
    },
  },

  mommy: {
    encounter: [
      'Welcome to Playcare! Mommy loves playing games with little heroes!',
      'You beat Huggy? How exciting! Now play with Mommy Long Legs!',
    ],
    taunt: [
      'You cannot outrun my stretchy arms!',
      'Mommy sees every step you take!',
    ],
    hitPlayer: [
      'Aha! Caught you in my web!',
      'Tag! You are it!',
    ],
    playerDodge: [
      'Hey! No cheating! Stop dashing away!',
      'You are slippery... Mommy does NOT like cheaters!',
    ],
    heavyHit: [
      'Agh! Watch the curly hair!',
      'Ow! You stretched me all the way back!',
    ],
    halfHp: [
      'THAT IS IT! You broke the rules! Now Mommy plays rough!',
    ],
    defeated: [
      'No! He will make me part of him... watch out for CatNap in the Red Smoke...',
    ],
    powerup: {
      muscles: 'Ooh, big muscles! Let us see if they can break my elastic grip!',
      flight: 'Flying?! That is definitely against the rules!',
      lightsaber: 'A plasma blade?! Stay away from my stretchy limbs!',
      eyelaser: 'Laser eyes?! Mommy is NOT impressed!',
      exoskeleton: 'A shiny golden mech suit?! Where did you find that toy?!',
    },
  },

  catnap: {
    encounter: [
      'You walked into the Red Smoke... it is time to sleep, hero.',
      'The Prototype watches from Lab 1006... you will not pass me.',
    ],
    taunt: [
      'Breathe in the crimson mist...',
      'Your eyelids are getting heavy...',
    ],
    hitPlayer: [
      'Goodnight, little hero...',
      'The shadows claim you...',
    ],
    playerDodge: [
      'Still awake? Impressive reflexes...',
      'You dashed right through my smoke...',
    ],
    heavyHit: [
      'Hsssss! My golden moon pendant!',
      'Agh! Your light cuts through my mist!',
    ],
    halfHp: [
      'THE RED SMOKE RISES! Sleep now, before Lab 1006 opens!',
    ],
    defeated: [
      'Forgive me... Prototype... the hero is coming to Lab 1006...',
    ],
    powerup: {
      muscles: 'All that strength... yet you still grow sleepy...',
      flight: 'Rising above my smoke... clever hero...',
      lightsaber: 'A bright blue blade in my dark halls... hssss!',
      eyelaser: 'Blinding red beams... you fight fire with fire...',
      exoskeleton: 'An armored filter suit?! My Red Smoke cannot touch you!',
    },
  },

  prototype: {
    encounter: [
      'You followed the power surge to Lab 1006... someone at the far end of the tunnel is draining my core!',
      'I am Experiment 1006. You will not reach the underground tunnel hatch alive!',
    ],
    taunt: [
      'Every volt in this factory obeys my steel hand!',
      'Your superhero tricks have been analyzed and cataloged.',
    ],
    hitPlayer: [
      'Target struck. Your defenses are weakening.',
      'My claws tear through concrete and steel alike!',
    ],
    playerDodge: [
      'Evasive maneuver detected. Recalculating strike trajectory.',
      'Fast reflexes... let us see how long you last!',
    ],
    heavyHit: [
      'Warning... structural impact detected! You are stronger than predicted!',
      'Krrzzzt! That blow rattled my conduits... impressive!',
    ],
    halfHp: [
      'OVERDRIVE ENGAGED! Experiment 1006 enters maximum combat protocol!',
    ],
    defeated: [
      'System... failing... you have freed Playtime Co. ... for now... krrzzzt...',
    ],
    powerup: {
      muscles: 'Elevated physical strength detected. Deploying heavy claw protocol!',
      flight: 'Aerial propulsion online? My needle barrage reaches the ceiling!',
      lightsaber: 'Plasma energy blade detected. Fascinating technology...',
      eyelaser: 'Thermal optical beams! My tungsten hull can endure the heat!',
      exoskeleton: 'A rare Robot Exoskeleton! I will add its parts to my collection!',
    },
  },
};

/** Address of a line's recording. It follows the wording, so an edited line needs a new recording. */
export function voiceClipUrl(kind: CampaignEnemyKind, text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `/assets/voices/${kind}/${(hash >>> 0).toString(16).padStart(8, '0')}.mp3`;
}

/** Seconds the sound cue gets to itself before the words begin. */
const CUE_LEAD = 0.28;

class CharacterVoiceEngine {
  private ctx: AudioContext | null = null;
  private voicesLoaded = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private lastVoiceTime = 0;

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private refreshVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0) {
      this.cachedVoices = list;
      this.voicesLoaded = true;
    } else if (!this.voicesLoaded) {
      window.speechSynthesis.onvoiceschanged = () => {
        this.cachedVoices = window.speechSynthesis.getVoices();
        this.voicesLoaded = true;
      };
    }
    return this.cachedVoices;
  }

  private pickVoice(pref: CharacterVoiceProfile['voicePref']): SpeechSynthesisVoice | null {
    const voices = this.refreshVoices();
    if (voices.length === 0) return null;
    const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = en.length > 0 ? en : voices;

    const matchByNames = (keywords: string[]) =>
      pool.find((v) => keywords.some((k) => v.name.toLowerCase().includes(k)));

    if (pref === 'female') {
      return (
        matchByNames(['samantha', 'victoria', 'karen', 'moira', 'zira', 'google us english', 'female', 'tessa']) ??
        pool[0]
      );
    }
    if (pref === 'deep' || pref === 'raspy') {
      return (
        matchByNames(['daniel', 'alex', 'fred', 'david', 'mark', 'arthur', 'male', 'google uk english male']) ??
        pool[0]
      );
    }
    if (pref === 'robotic') {
      return (
        matchByNames(['zarvox', 'trinoids', 'albert', 'fred', 'ralph', 'david', 'daniel']) ??
        pool[0]
      );
    }
    return matchByNames(['junior', 'nicky', 'samantha', 'google us english']) ?? pool[0];
  }

  public getReactiveLine(
    kind: CampaignEnemyKind,
    trigger: VoiceTrigger,
    powerup?: PowerupType,
  ): string {
    const bank = DIALOGUE_BANKS[kind];
    if (!bank) return '';
    if (trigger === 'powerup' && powerup) {
      return bank.powerup[powerup] || bank.taunt[0];
    }
    const list =
      trigger === 'encounter'
        ? bank.encounter
        : trigger === 'hitPlayer'
          ? bank.hitPlayer
          : trigger === 'playerDodge'
            ? bank.playerDodge
            : trigger === 'heavyHit'
              ? bank.heavyHit
              : trigger === 'halfHp'
                ? bank.halfHp
                : trigger === 'defeated'
                  ? bank.defeated
                  : bank.taunt;
    // Never the same line twice in a row
    const fresh = list.length > 1 ? list.filter((line) => line !== this.lastLine) : list;
    this.lastLine = fresh[Math.floor(Math.random() * fresh.length)] || '';
    return this.lastLine;
  }

  private lastLine = '';
  private activeSpeakerId: number | null = null;
  private isSpeaking = false;
  private clips = new Map<string, Promise<AudioBuffer | null>>();
  private playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Rises with every line and every stop, so a clip that loads late is dropped. */
  private turn = 0;

  private loadClip(url: string): Promise<AudioBuffer | null> {
    const ctx = this.ensureAudioContext();
    if (!ctx) return Promise.resolve(null);
    let clip = this.clips.get(url);
    if (!clip) {
      clip = fetch(url)
        .then((res) => {
          // The host answers unknown paths with the app page, so the type is checked as well
          if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) throw new Error(`No clip at ${url}`);
          return res.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => {
          this.clips.delete(url); // try again next time
          return null;
        });
      this.clips.set(url, clip);
    }
    return clip;
  }

  /** Loads a character's lines ahead of the fight, and lets go of everyone else's. */
  public prepare(kind: CampaignEnemyKind, entrance?: string): void {
    const bank = DIALOGUE_BANKS[kind];
    const spoken = [entrance ? [entrance] : bank.encounter, bank.hitPlayer, bank.playerDodge, bank.heavyHit, bank.halfHp, Object.values(bank.powerup)];
    const urls = new Set(spoken.flat().map((line) => voiceClipUrl(kind, line)));
    for (const url of this.clips.keys()) if (!urls.has(url)) this.clips.delete(url);
    urls.forEach((url) => void this.loadClip(url));
  }

  /** Whether a line may start now. Ordinary remarks never cut off a line in progress. */
  public canSpeak(priority: boolean): boolean {
    return priority || (!this.isSpeaking && performance.now() - this.lastVoiceTime >= 3400);
  }

  /** Speaks a line; `onStart` receives its length in seconds once the recording is ready. */
  public speakCharacter(
    kind: CampaignEnemyKind,
    text: string,
    muted: boolean,
    priority = false,
    speakerId?: number,
    onStart?: (seconds: number) => void,
  ): void {
    if (muted || !text || typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.canSpeak(priority)) return;

    this.stop();
    const turn = this.turn;
    this.lastVoiceTime = performance.now();
    this.activeSpeakerId = speakerId ?? null;
    this.isSpeaking = true;
    this.playCharacterSignatureCue(VOICE_PROFILES[kind].signature);

    void this.loadClip(voiceClipUrl(kind, text)).then((buffer) => {
      if (turn !== this.turn) return;
      if (!buffer || !this.ctx) {
        this.speakWithBrowserVoice(kind, text, turn);
        return;
      }
      const source = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(this.ctx.destination);
      source.onended = () => this.finish(turn);
      source.start(this.ctx.currentTime + CUE_LEAD);
      this.playing = { source, gain };
      synthAudio.setDucked(true);
      onStart?.(buffer.duration + CUE_LEAD);
    });
  }

  private finish(turn: number): void {
    if (turn !== this.turn) return;
    this.isSpeaking = false;
    this.activeSpeakerId = null;
    this.playing = null;
    synthAudio.setDucked(false);
  }

  private speakWithBrowserVoice(kind: CampaignEnemyKind, text: string, turn: number): void {
    if (!('speechSynthesis' in window)) {
      this.finish(turn);
      return;
    }
    const profile = VOICE_PROFILES[kind];
    const utter = new SpeechSynthesisUtterance(text);
    utter.volume = 0.85;
    // Extreme pitches are what make browser voices sound broken
    utter.pitch = Math.min(1.25, Math.max(0.75, profile.pitch));
    utter.rate = profile.rate;
    const chosen = this.pickVoice(profile.voicePref);
    if (chosen) utter.voice = chosen;
    utter.onend = utter.onerror = () => this.finish(turn);
    window.speechSynthesis.speak(utter);
  }

  public stopIfSpeaker(speakerId: number): void {
    if (this.activeSpeakerId === speakerId) {
      this.stop();
    }
  }

  public stop(): void {
    this.turn++;
    this.isSpeaking = false;
    this.activeSpeakerId = null;
    if (this.playing && this.ctx) {
      // A short fade avoids a click
      this.playing.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      this.playing.source.stop(this.ctx.currentTime + 0.12);
    }
    this.playing = null;
    synthAudio.setDucked(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Custom per-character Web Audio vocal/sound signature cues so every character
   * sounds unmistakably unique even on browsers with limited TTS voices!
   */
  private playCharacterSignatureCue(sig: CharacterVoiceProfile['signature']): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      endFreq: number,
      type: OscillatorType,
      delay: number,
      dur: number,
      vol: number,
      filterFreq = 1800,
    ) => {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + delay + dur);
      filt.type = 'lowpass';
      filt.frequency.value = filterFreq;
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (sig) {
      case 'musicbox_freddy':
        // Haunted music-box chime notes inspired by Freddy's stage melody
        playTone(659.25, 655, 'sine', 0, 0.24, 0.12, 3200);
        playTone(587.33, 583, 'sine', 0.14, 0.24, 0.12, 3200);
        playTone(523.25, 518, 'sine', 0.28, 0.34, 0.12, 3200);
        break;
      case 'springlock':
        // Eerie metallic springlock snap + low gravelly mechanical rasp
        playTone(140, 62, 'sawtooth', 0, 0.38, 0.16, 750);
        playTone(980, 320, 'square', 0.04, 0.11, 0.09, 1400);
        playTone(92, 48, 'sawtooth', 0.14, 0.32, 0.15, 520);
        break;
      case 'prototype_glitch':
        // Dual-pitch glitching mechanical mimicry + scraping steel claws
        playTone(110, 420, 'sawtooth', 0, 0.12, 0.15, 2200);
        playTone(620, 95, 'square', 0.09, 0.16, 0.12, 2600);
        playTone(175, 68, 'sawtooth', 0.2, 0.26, 0.16, 1200);
        break;
      case 'guitar_bonnie':
        // Electric rock guitar power chord
        playTone(164.8, 164.8, 'sawtooth', 0, 0.28, 0.12, 1900);
        playTone(246.9, 246.9, 'sawtooth', 0.02, 0.26, 0.1, 1900);
        break;
      case 'cupcake_chica':
        // Cheerful high party chime
        playTone(587, 880, 'triangle', 0, 0.14, 0.11, 3000);
        playTone(880, 1046, 'triangle', 0.1, 0.16, 0.11, 3000);
        break;
      case 'pirate_foxy':
        // Fast raspy pirate swoop
        playTone(260, 140, 'sawtooth', 0, 0.2, 0.13, 1200);
        playTone(185, 310, 'sawtooth', 0.12, 0.14, 0.1, 1500);
        break;
      case 'crank_boxy':
        // Jack-in-the-box spring boing
        playTone(240, 760, 'triangle', 0, 0.22, 0.14, 2600);
        playTone(520, 880, 'sine', 0.12, 0.16, 0.1, 2800);
        break;
      case 'roar_yarnaby':
        // Playful plush lion roar
        playTone(210, 115, 'sawtooth', 0, 0.26, 0.14, 1100);
        break;
      case 'huggy_growl':
        // Toy squeak into deep eerie growl
        playTone(520, 150, 'sawtooth', 0, 0.26, 0.14, 1350);
        break;
      case 'kissy_chime':
        // Warm melodic bell tone
        playTone(523, 659, 'sine', 0, 0.2, 0.11, 2800);
        break;
      case 'mommy_singsong':
        // High sing-song descending chime
        playTone(740, 880, 'sine', 0, 0.15, 0.11, 3000);
        playTone(880, 622, 'sine', 0.12, 0.22, 0.11, 3000);
        break;
      case 'catnap_hiss':
        // Low ominous Red Smoke whisper-drone
        playTone(115, 74, 'triangle', 0, 0.42, 0.16, 520);
        playTone(86, 58, 'sine', 0.08, 0.36, 0.14, 400);
        break;
    }
  }
}

export const characterVoices = new CharacterVoiceEngine();
