import { SOUND_BANK, type NoiseStep, type SoundId, type ToneStep } from './soundBank';

const MUTE_STORAGE_KEY = 'printfarm_muted';
const MASTER_GAIN = 0.55;
const MIN_RAMP_VALUE = 0.001;

export interface SoundPlayOptions {
  comboIndex?: number;
  volume?: number;
  pitchJitter?: number;
  pitch?: number;
}

type MuteListener = (muted: boolean) => void;
type UnlockListener = () => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean;
  private unlocked = false;
  private listeners = new Set<MuteListener>();
  private unlockListeners = new Set<UnlockListener>();
  private unlockBound = false;

  constructor() {
    this.muted = this.readPersistedMute();
    this.bindGestureUnlock();
  }

  private readPersistedMute(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private persistMute(muted: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage quota/privacy mode failures
    }
  }

  private bindGestureUnlock(): void {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const onFirstGesture = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-6, this.ctx.currentTime);
        compressor.knee.setValueAtTime(12, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.1, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : MASTER_GAIN, this.ctx.currentTime);
        this.masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const sampleCount = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Synchronously creates and resumes AudioContext inside a user gesture (Chrome/Safari safe). */
  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Autoplay policy may still block outside direct gestures
      });
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.unlockListeners.forEach((listener) => listener());
    }
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  onUnlock(listener: UnlockListener): () => void {
    this.unlockListeners.add(listener);
    if (this.unlocked) {
      listener();
    }
    return () => {
      this.unlockListeners.delete(listener);
    };
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    const next = Boolean(muted);
    if (this.muted === next) return;
    this.muted = next;
    this.persistMute(next);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(next ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.012);
    }
    this.listeners.forEach((listener) => listener(next));
  }

  toggleMute(): boolean {
    this.unlock();
    const next = !this.muted;
    this.setMuted(next);
    if (!next) {
      this.play('uiClick');
    }
    return next;
  }

  subscribeMute(listener: MuteListener): () => void {
    this.listeners.add(listener);
    listener(this.muted);
    return () => {
      this.listeners.delete(listener);
    };
  }

  play(id: SoundId, options: SoundPlayOptions = {}): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const preset = SOUND_BANK[id];
    if (!preset) return;

    const rawCombo = Math.max(0, Math.floor(options.comboIndex ?? 0));
    const comboStep =
      preset.maxComboSteps !== undefined ? Math.min(rawCombo, preset.maxComboSteps) : rawCombo;
    const jitterAmt = options.pitchJitter ?? preset.pitchJitter ?? 0;
    const jitterMult =
      (jitterAmt > 0 ? 1 + (Math.random() * 2 - 1) * jitterAmt : 1) *
      Math.max(0.4, Math.min(2.2, options.pitch ?? 1));
    const volScale = Math.max(0, Math.min(1.5, (options.volume ?? 1) * preset.volume));
    const baseTime = ctx.currentTime + 0.01;

    for (const step of preset.steps) {
      if (step.kind === 'tone') {
        this.scheduleTone(ctx, this.masterGain, baseTime, step, comboStep, jitterMult, volScale);
      } else {
        this.scheduleNoise(ctx, this.masterGain, baseTime, step, jitterMult, volScale);
      }
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    destination: AudioNode,
    baseTime: number,
    step: ToneStep,
    comboStep: number,
    jitterMult: number,
    volScale: number,
  ): void {
    const startAt = baseTime + step.delay;
    const attack = step.attack ?? 0.008;
    const stopAt = startAt + step.duration + 0.03;
    const comboMult = step.comboSemitones ? Math.pow(2, (comboStep * step.comboSemitones) / 12) : 1;
    const pitchMult = comboMult * jitterMult;

    const osc = ctx.createOscillator();
    osc.type = step.type;
    osc.frequency.setValueAtTime(Math.max(20, step.startFreq * pitchMult), startAt);
    if (step.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, step.endFreq * pitchMult),
        startAt + step.duration,
      );
    }

    const gain = ctx.createGain();
    const peak = Math.max(MIN_RAMP_VALUE * 2, step.gain * volScale);
    gain.gain.setValueAtTime(MIN_RAMP_VALUE, startAt);
    gain.gain.linearRampToValueAtTime(peak, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(MIN_RAMP_VALUE, startAt + step.duration);

    if (step.lowpassHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.max(80, step.lowpassHz * jitterMult), startAt);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(destination);
    osc.start(startAt);
    osc.stop(stopAt);
  }

  private scheduleNoise(
    ctx: AudioContext,
    destination: AudioNode,
    baseTime: number,
    step: NoiseStep,
    jitterMult: number,
    volScale: number,
  ): void {
    const startAt = baseTime + step.delay;
    const stopAt = startAt + step.duration + 0.025;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = step.filterType;
    filter.frequency.setValueAtTime(Math.max(40, step.startCutoff * jitterMult), startAt);
    if (step.endCutoff !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, step.endCutoff * jitterMult),
        startAt + step.duration,
      );
    }
    if (step.q !== undefined) {
      filter.Q.setValueAtTime(step.q, startAt);
    }

    const gain = ctx.createGain();
    const peak = Math.max(MIN_RAMP_VALUE * 2, step.gain * volScale);
    gain.gain.setValueAtTime(MIN_RAMP_VALUE, startAt);
    gain.gain.linearRampToValueAtTime(peak, startAt + 0.008);
    gain.gain.exponentialRampToValueAtTime(MIN_RAMP_VALUE, startAt + step.duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    src.start(startAt);
    src.stop(stopAt);
  }
}

export const soundEngine = new SoundEngine();
