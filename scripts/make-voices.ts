/**
 * Records every villain line to public/assets/voices as an MP3, one designed voice per character.
 * Run on a Mac with the voices below installed: `bun scripts/make-voices.ts [character]`.
 * Lines that already have a clip are skipped; delete a character's folder to re-record it.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN_CATALOG, CampaignEnemyKind } from '../src/game/types';
import { DIALOGUE_BANKS, voiceClipUrl } from '../src/game/voices';

interface Layer {
  voice: string;
  /** Size of the speaker: below 1 is bigger and deeper, above 1 is smaller and brighter. */
  size: number;
  volume?: number;
  fx?: string;
}

interface Recipe {
  /** Words per minute given to the narrator. */
  wpm: number;
  layers: Layer[];
  /** Effects on the finished mix. */
  fx?: string;
}

const growl = 'tremolo=f=31:d=0.75,asoftclip=type=tanh:threshold=0.35';
const oldSpeaker = 'highpass=f=190,lowpass=f=5200,equalizer=f=1500:t=q:w=1.1:g=4';
const hall = 'aecho=0.85:0.5:90|170|290:0.22|0.15|0.09';

const RECIPES: Record<CampaignEnemyKind, Recipe> = {
  boxy: {
    wpm: 185,
    layers: [{ voice: 'Jamie (Premium)', size: 1.2, fx: 'vibrato=f=6.5:d=0.22' }],
    fx: 'equalizer=f=950:t=q:w=1.4:g=5,aecho=0.9:0.4:23|41:0.28|0.16',
  },
  yarnaby: {
    wpm: 180,
    layers: [
      { voice: 'Tom (Enhanced)', size: 0.88 },
      { voice: 'Tom (Enhanced)', size: 0.6, volume: 0.55, fx: growl },
    ],
  },
  kissy: { wpm: 172, layers: [{ voice: 'Zoe (Premium)', size: 1.03 }], fx: 'aecho=0.9:0.35:60|110:0.14|0.08' },
  huggy: {
    wpm: 160,
    layers: [
      { voice: 'Tom (Enhanced)', size: 0.74 },
      { voice: 'Tom (Enhanced)', size: 0.5, volume: 0.7, fx: growl },
    ],
    fx: 'equalizer=f=140:t=q:w=1:g=4,aecho=0.9:0.4:55|95:0.2|0.12',
  },
  mommy: {
    wpm: 165,
    layers: [
      { voice: 'Matilda (Premium)', size: 1.07, fx: 'vibrato=f=4.5:d=0.1' },
      { voice: 'Matilda (Premium)', size: 0.8, volume: 0.28 },
    ],
    fx: hall,
  },
  // Both layers of these two use one voice: two voices drift apart and smear the words
  catnap: {
    wpm: 138,
    layers: [
      { voice: 'Jamie (Premium)', size: 0.82 },
      { voice: 'Jamie (Premium)', size: 0.82, volume: 0.5, fx: 'highpass=f=2200,asoftclip=type=tanh:threshold=0.2' },
    ],
    fx: 'equalizer=f=3000:t=q:w=1.2:g=4,aecho=0.9:0.4:170|340:0.14|0.07',
  },
  prototype: {
    wpm: 152,
    layers: [
      { voice: 'Jamie (Premium)', size: 0.76 },
      { voice: 'Jamie (Premium)', size: 0.76, volume: 0.4, fx: 'tremolo=f=52:d=0.6' },
    ],
    fx: 'flanger=delay=2:depth=1:regen=25:speed=0.25,equalizer=f=2800:t=q:w=1.2:g=4,aecho=0.9:0.4:11|19:0.25|0.16',
  },
  chica: {
    wpm: 182,
    layers: [{ voice: 'Karen (Premium)', size: 1.12 }],
    fx: `${oldSpeaker},aecho=0.9:0.35:28|49:0.2|0.1`,
  },
  bonnie: {
    wpm: 176,
    layers: [{ voice: 'Tom (Enhanced)', size: 0.94 }],
    fx: `chorus=0.7:0.8:34|46:0.3|0.25:0.3|0.45:1.6|2,asoftclip=type=atan:threshold=0.6,${oldSpeaker}`,
  },
  foxy: {
    wpm: 178,
    layers: [
      { voice: 'Jamie (Premium)', size: 0.9, fx: 'asoftclip=type=tanh:threshold=0.4' },
      { voice: 'Jamie (Premium)', size: 0.68, volume: 0.45, fx: growl },
    ],
    fx: oldSpeaker,
  },
  freddy: {
    wpm: 158,
    layers: [
      { voice: 'Tom (Enhanced)', size: 0.7 },
      { voice: 'Tom (Enhanced)', size: 0.52, volume: 0.4 },
    ],
    fx: `${oldSpeaker},${hall}`,
  },
  springtrap: {
    wpm: 145,
    layers: [
      { voice: 'Jamie (Premium)', size: 0.7, fx: 'asoftclip=type=tanh:threshold=0.45' },
      { voice: 'Jamie (Premium)', size: 0.5, volume: 0.55, fx: 'tremolo=f=24:d=0.85,asoftclip=type=tanh:threshold=0.3' },
    ],
    fx: 'highpass=f=80,equalizer=f=2400:t=q:w=1.2:g=4,aecho=0.9:0.5:38|71|180:0.26|0.18|0.12',
  },
};

/** Growls belong to the sound effect before the line; a narrator reads "Grrrhh" letter by letter. */
function spokenText(text: string): string {
  return (
    text
      .replace(/\b(?:r+a{2,}[a-z]*|ro+a{2,}r|g+r{2,}h*|h+s{3,}|k+r+z+t|a{2,}r+gh)\b[!.,\s]*/gi, '')
      .replace(/\by+a+r{2,}\b/gi, 'Yarr')
      .replace(/\ba+r{2,}gh\b/gi, 'Argh')
      .replace(/\bhehehe\b/gi, 'Heh heh heh')
      .replace(/\b1006\b/g, 'ten oh six')
      .replace(/Playtime Co\.(?:\s*\.\.\.)?/g, 'Playtime Coe')
      // Shouted words are otherwise spelled out
      .replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase())
      .trim()
  );
}

function run(command: string, args: string[], input?: string): void {
  const result = spawnSync(command, args, { input, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.stderr}`);
}

function record(kind: CampaignEnemyKind, text: string, target: string, work: string): void {
  const { wpm, layers, fx } = RECIPES[kind];
  const inputs: string[] = [];
  const chains = layers.map(({ voice, size, volume = 1, fx: layerFx }, i) => {
    const raw = path.join(work, `${i}.aiff`);
    run('say', ['-v', voice, '-r', String(wpm), '-o', raw], text);
    inputs.push('-i', raw);
    // Resampling changes the size of the speaker; atempo then restores the pace
    const steps = [
      'aresample=44100',
      'silenceremove=start_periods=1:start_threshold=-45dB',
      `asetrate=${Math.round(44100 * size)}`,
      'aresample=44100',
      `atempo=${(1 / size).toFixed(4)}`,
      layerFx,
      `volume=${volume}`,
    ];
    return `[${i}:a]${steps.filter(Boolean).join(',')}[l${i}]`;
  });
  const mix = `${layers.map((_, i) => `[l${i}]`).join('')}amix=inputs=${layers.length}:duration=longest:normalize=0`;
  const finish = [
    'apad=pad_dur=0.35',
    fx,
    'highpass=f=60',
    'acompressor=threshold=-20dB:ratio=3:attack=6:release=120',
    'loudnorm=I=-15:TP=-1.5:LRA=7',
    'aresample=44100',
  ];
  mkdirSync(path.dirname(target), { recursive: true });
  run('ffmpeg', [
    '-v', 'error', '-y', ...inputs,
    '-filter_complex', `${chains.join(';')};${mix},${finish.filter(Boolean).join(',')}[out]`,
    '-map', '[out]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', target,
  ]);
}

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const only = process.argv[2];
const work = mkdtempSync(path.join(tmpdir(), 'cityblox-voices-'));
let made = 0;
for (const kind of Object.keys(DIALOGUE_BANKS) as CampaignEnemyKind[]) {
  if (only && only !== kind) continue;
  const bank = DIALOGUE_BANKS[kind];
  const entrances = Object.values(CAMPAIGN_CATALOG).flatMap((c) =>
    c.encounters.flatMap((e) => (e.kind === kind && e.entrance ? [e.entrance] : [])),
  );
  const lines = Object.values(bank).flatMap((v: string[] | Record<string, string>) => Object.values(v));
  for (const line of [...lines, ...entrances]) {
    const target = path.join(PUBLIC_DIR, voiceClipUrl(kind, line));
    if (existsSync(target)) continue;
    record(kind, spokenText(line), target, work);
    made++;
  }
}
rmSync(work, { recursive: true });
console.log(`${made} clips recorded`);
