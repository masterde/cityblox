/**
 * Procedural Horror Ambience & Superhero Combat Synth Audio Engine.
 * Zero-asset Web Audio synthesis: continuous night rain/wind, brooding horror drones,
 * distant thunder rolls, eerie metallic creaks, boss proximity heartbeat, and superpower SFX.
 */

const PENTATONIC_RATIOS = [1, 1.122, 1.26, 1.498, 1.682, 2.0, 2.245, 2.52, 2.996];

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private longNoiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private ambienceActive = false;
  private daylightMode = true;
  private horrorIntensity = 0; // 0 = twilight street, 1 = horror zone / boss near
  private ambienceTimer: number | null = null;
  private heartbeatTimer = 0;
  private ambienceStep = 0;
  private rainStarted = false;
  private coinStreak = 0;
  private lastCoinTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.88;
      this.sfxGain.connect(this.masterGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.45;
      this.ambienceGain.connect(this.masterGain);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.001;
      this.rainGain.connect(this.ambienceGain);

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.001;
      this.droneGain.connect(this.ambienceGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 0.5);
      this.longNoiseBuffer = this.createNoiseBuffer(this.ctx, 3.0);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish noise for realistic rain & cold wind
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.4));
    }
    return buffer;
  }

  private startContinuousRainAndDrone(): void {
    if (this.rainStarted || !this.ctx || !this.longNoiseBuffer || !this.rainGain || !this.droneGain) {
      return;
    }
    this.rainStarted = true;
    const ctx = this.ctx;

    // 1. Continuous Rain on Wet Asphalt Bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.longNoiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.55;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    rainSrc.start();

    // 2. Cold Wind Howl Bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.longNoiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 3.2;
    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.frequency.value = 0.14;
    windLfoGain.gain.value = 110;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windSrc.connect(windFilter);
    windFilter.connect(this.droneGain);
    windSrc.start();
    windLfo.start();

    // 3. Sub-Bass Horror Drone (eerie detuned low oscillators)
    const freqs = [46.25, 49.0, 69.3]; // F#1, G1 (minor-2nd tension), C#2
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = idx === 2 ? 220 : 135;
      g.gain.value = idx === 1 ? 0.12 : 0.18;
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.droneGain!);
      osc.start();
    });
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx) {
      this.startContinuousRainAndDrone();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) this.stopSpeech();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.78, this.ctx.currentTime, 0.04);
    }
  }

  /** Lowers effects and ambience under a spoken line. */
  public setDucked(ducked: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(ducked ? 0.5 : 0.88, now, ducked ? 0.05 : 0.25);
    this.ambienceGain.gain.setTargetAtTime(ducked ? 0.2 : 0.45, now, ducked ? 0.05 : 0.25);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setDaylightMode(isDaylight: boolean): void {
    this.daylightMode = isDaylight;
    if (this.ctx && this.droneGain && this.rainGain) {
      const now = this.ctx.currentTime;
      if (isDaylight || !this.ambienceActive) {
        this.rainGain.gain.setTargetAtTime(0.0001, now, 0.25);
        this.droneGain.gain.setTargetAtTime(0.0001, now, 0.25);
      } else {
        this.rainGain.gain.setTargetAtTime(0.07 + this.horrorIntensity * 0.05, now, 0.3);
        this.droneGain.gain.setTargetAtTime(0.08 + this.horrorIntensity * 0.16, now, 0.3);
      }
    }
  }

  public setHorrorIntensity(intensity: number): void {
    this.horrorIntensity = Math.max(0, Math.min(1, intensity));
    if (this.ctx && this.droneGain && this.rainGain && this.ambienceActive) {
      const now = this.ctx.currentTime;
      if (this.daylightMode) {
        this.rainGain.gain.setTargetAtTime(0.0001, now, 0.25);
        this.droneGain.gain.setTargetAtTime(0.0001, now, 0.25);
      } else {
        this.rainGain.gain.setTargetAtTime(0.07 + this.horrorIntensity * 0.05, now, 0.35);
        this.droneGain.gain.setTargetAtTime(0.08 + this.horrorIntensity * 0.16, now, 0.35);
      }
    }
  }

  public setMusicActive(active: boolean): void {
    this.ambienceActive = active;
    const ctx = this.ensureContext();
    if (ctx) {
      this.startContinuousRainAndDrone();
      const now = ctx.currentTime;
      const playHorrorBed = active && !this.daylightMode;
      if (this.rainGain) {
        this.rainGain.gain.setTargetAtTime(playHorrorBed ? 0.08 : 0.0001, now, 0.25);
      }
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(
          playHorrorBed ? 0.09 + this.horrorIntensity * 0.15 : 0.0001,
          now,
          0.25,
        );
      }
    }
    if (active) {
      this.startGroove();
    }
  }

  public startGroove(): void {
    if (this.ambienceTimer !== null) return;
    this.ambienceTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.ambienceGain) return;
      if (!this.ambienceActive || this.daylightMode) return;

      this.ambienceStep++;
      // Playful suspense heartbeat pulse only during Horror levels when boss is close
      if (this.horrorIntensity >= 0.6) {
        this.heartbeatTimer++;
        const interval = this.horrorIntensity > 0.82 ? 2 : 3;
        if (this.heartbeatTimer >= interval) {
          this.heartbeatTimer = 0;
          this.playHeartbeat(0.14 + this.horrorIntensity * 0.16);
        }
      }

      // Playful spooky toy-factory music-box chime
      if (this.ambienceStep % 11 === 0 && Math.random() < 0.58) {
        this.playEerieToyboxNote();
      }
      if (this.ambienceStep % 21 === 0 && Math.random() < 0.42) {
        this.playEerieMetallicCreak();
      }
    }, 360);
  }

  public stopGroove(): void {
    if (this.ambienceTimer !== null) {
      window.clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
  }

  private playHeartbeat(vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    [0, 0.18].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 68 : 56, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.72, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.ambienceGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  private playEerieToyboxNote(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    // Haunted detuned music-box notes (creepy toy factory ambience!)
    const hauntingNotes = [523.25, 554.37, 622.25, 783.99, 830.61, 932.33];
    const base = hauntingNotes[Math.floor(Math.random() * hauntingNotes.length)];
    [0, 0.34].forEach((delay, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const freq = idx === 0 ? base : base * 0.943; // eerie half-step drop
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.linearRampToValueAtTime(freq * 0.992, now + delay + 1.1);
      gain.gain.setValueAtTime(0.0005, now + delay);
      gain.gain.linearRampToValueAtTime(0.055 + this.horrorIntensity * 0.04, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + delay + 1.3);
      osc.connect(gain);
      gain.connect(this.ambienceGain!);
      osc.start(now + delay);
      osc.stop(now + delay + 1.35);
    });
  }

  private playEerieMetallicCreak(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.85);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.85);
    filter.Q.value = 6.5;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05 + this.horrorIntensity * 0.04, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playThunder(): void {
    if (this.daylightMode) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || this.muted || !this.longNoiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.longNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + 2.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now);
    src.stop(now + 2.7);
  }

  public playSwing(stepIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const baseFreq = 650 + stepIndex * 240;
      filter.frequency.setValueAtTime(baseFreq, now);
      filter.frequency.exponentialRampToValueAtTime(baseFreq * 2.2, now + 0.085);
      filter.Q.value = 2.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.12);
    }
  }

  public playLightsaberSwing(stepIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const base = 135 + stepIndex * 28;
    osc1.frequency.setValueAtTime(base, now);
    osc1.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.09);
    osc1.frequency.exponentialRampToValueAtTime(base * 0.82, now + 0.22);

    osc2.frequency.setValueAtTime(base * 1.52, now);
    osc2.frequency.exponentialRampToValueAtTime(base * 2.4, now + 0.09);
    osc2.frequency.exponentialRampToValueAtTime(base * 1.1, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.23);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  public playEyeLaser(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3600, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playExoskeletonStomp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.24);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    sub.connect(gain);
    gain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.28);
  }

  public playPowerupPickup(isRare: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const notes = isRare
      ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
      : [329.63, 440.0, 523.25, 659.25, 880.0];

    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isRare ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isRare ? 3200 : 2400;

      const t = now + i * (isRare ? 0.055 : 0.045);
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isRare ? 0.18 : 0.15, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isRare ? 0.48 : 0.28));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playMonsterGrowl(isBoss: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Scary dual-voice horror roar/screech for Huggy Wuggy & Kissy Missy!
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    const startF = isBoss ? 125 : 190;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.linearRampToValueAtTime(startF * 0.52, now + (isBoss ? 0.55 : 0.22));
    osc2.frequency.setValueAtTime(startF * 1.41, now); // tritone dissonance
    osc2.frequency.linearRampToValueAtTime(startF * 0.72, now + (isBoss ? 0.55 : 0.22));

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isBoss ? 920 : 650, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + (isBoss ? 0.52 : 0.22));
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBoss ? 0.28 : 0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.6 : 0.25));

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.62);
    osc2.stop(now + 0.62);
  }

  public playLightHit(combo: number, isCrit: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(185, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    thumpGain.gain.setValueAtTime(0.32, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.12);

    const ratio = PENTATONIC_RATIOS[Math.min(combo % PENTATONIC_RATIOS.length, PENTATONIC_RATIOS.length - 1)];
    const octave = combo >= 18 ? 1.5 : combo >= 9 ? 1.25 : 1;
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = isCrit ? 'sawtooth' : 'sine';
    const baseFreq = 310 * ratio * octave;
    chime.frequency.setValueAtTime(baseFreq, now);
    chime.frequency.exponentialRampToValueAtTime(baseFreq * (isCrit ? 1.5 : 1.06), now + 0.12);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isCrit ? 3200 : 1800;

    chimeGain.gain.setValueAtTime(isCrit ? 0.2 : 0.14, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    chime.connect(filter);
    filter.connect(chimeGain);
    chimeGain.connect(this.sfxGain);
    chime.start(now);
    chime.stop(now + 0.19);
  }

  public playHeavySmash(combo: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.26);
    subGain.gain.setValueAtTime(0.46, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.32);

    const root = 210 * (1 + Math.min(combo, 20) * 0.015);
    [1, 1.5, 2].forEach((mult) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(root * mult, now);
      osc.frequency.exponentialRampToValueAtTime(root * mult * 0.94, now + 0.25);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(400, now + 0.26);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.16);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.2);
    }
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.11);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playPerfectDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playNovaBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.03;
      osc.frequency.setValueAtTime(freq * 0.5, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.14);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, t);
      filter.frequency.exponentialRampToValueAtTime(3600, t + 0.18);
      filter.frequency.exponentialRampToValueAtTime(900, t + 0.65);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.75);
    });

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  public playEnemyKo(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const notes = [392, 523.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playEnemyTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.14);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPlayerHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.24);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 550;

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playCoinPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    if (now - this.lastCoinTime > 0.7) {
      this.coinStreak = 0;
    } else {
      this.coinStreak = Math.min(this.coinStreak + 1, PENTATONIC_RATIOS.length - 1);
    }
    this.lastCoinTime = now;

    const freq = 587.33 * PENTATONIC_RATIOS[this.coinStreak];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playUpgradeSelect(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playWaveClear(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [349.23, 440.0, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playGameOver(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [329.63, 293.66, 261.63, 207.65];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.16;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancellation issues on restricted browsers
      }
    }
  }

  public playCircuitSwitch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Crisp metallic lever clank + rising emerald power-up chime
    const clank = ctx.createOscillator();
    const clankGain = ctx.createGain();
    clank.type = 'square';
    clank.frequency.setValueAtTime(190, now);
    clank.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    clankGain.gain.setValueAtTime(0.24, now);
    clankGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    clank.connect(clankGain);
    clankGain.connect(this.sfxGain);
    clank.start(now);
    clank.stop(now + 0.1);

    [440, 587.33, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.05 + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBlastDoorOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Hydraulic air hiss
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.46);
    }

    // Heavy steel door slide + thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 320;
    thudGain.gain.setValueAtTime(0.32, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    thud.connect(lowpass);
    lowpass.connect(thudGain);
    thudGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.42);
  }

  public playSpeedPadBoost(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.24);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 2600;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playChaseAlarm(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [0, 0.24].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now + offset);
      osc.frequency.linearRampToValueAtTime(380, now + offset + 0.18);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.14, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });
  }

  public playUiTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.04);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export const synthAudio = new SynthAudioEngine();
