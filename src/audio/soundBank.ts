/**
 * Centralized procedural Web Audio sound bank for PrintFarm.
 * All game SFX must be defined here and triggered exclusively via
 * `soundEngine.play(soundId, options)` in `src/audio/soundEngine.ts`.
 */
export type SoundId =
  | 'sweepPop'
  | 'bagDrop'
  | 'tileClear'
  | 'lootFound'
  | 'orderDeliver'
  | 'machineFail'
  | 'levelUp'
  | 'uiClick'
  | 'errorBuzz';

export interface ToneStep {
  kind: 'tone';
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  delay: number;
  duration: number;
  gain: number;
  attack?: number;
  /** Pitch multiplier per combo step (in semitones) */
  comboSemitones?: number;
}

export interface NoiseStep {
  kind: 'noise';
  delay: number;
  duration: number;
  gain: number;
  filterType: BiquadFilterType;
  startCutoff: number;
  endCutoff?: number;
  q?: number;
}

export type SoundStep = ToneStep | NoiseStep;

export interface SoundPreset {
  volume: number;
  /** Optional cap on comboIndex so rapid sweeps stay musical */
  maxComboSteps?: number;
  steps: SoundStep[];
}

export const SOUND_BANK: Record<SoundId, SoundPreset> = {
  /** Crisp bubble pop that steps up a musical scale during rapid sweeps */
  sweepPop: {
    volume: 0.72,
    maxComboSteps: 10,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 420,
        endFreq: 760,
        delay: 0,
        duration: 0.085,
        gain: 0.34,
        attack: 0.006,
        comboSemitones: 1.5,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 840,
        endFreq: 1120,
        delay: 0.012,
        duration: 0.055,
        gain: 0.14,
        attack: 0.005,
        comboSemitones: 1.5,
      },
    ],
  },

  /** Soft tactile low-end thump when loading PLA/PETG bags or starting a print */
  bagDrop: {
    volume: 0.78,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 175,
        endFreq: 68,
        delay: 0,
        duration: 0.11,
        gain: 0.42,
        attack: 0.006,
      },
      {
        kind: 'noise',
        delay: 0,
        duration: 0.055,
        gain: 0.14,
        filterType: 'lowpass',
        startCutoff: 680,
        endCutoff: 240,
        q: 1.0,
      },
    ],
  },

  /** Short crunchy debris burst + woody pop when clearing a locked garage tile */
  tileClear: {
    volume: 0.75,
    steps: [
      {
        kind: 'noise',
        delay: 0,
        duration: 0.12,
        gain: 0.24,
        filterType: 'bandpass',
        startCutoff: 1400,
        endCutoff: 520,
        q: 1.4,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 210,
        endFreq: 420,
        delay: 0.04,
        duration: 0.095,
        gain: 0.28,
        attack: 0.008,
      },
    ],
  },

  /** Bright coin/sparkle upward arpeggio when a cleared tile drops bonus loot */
  lootFound: {
    volume: 0.7,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 784,
        endFreq: 880,
        delay: 0.06,
        duration: 0.11,
        gain: 0.22,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1046.5,
        delay: 0.13,
        duration: 0.13,
        gain: 0.24,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 1318.5,
        delay: 0.2,
        duration: 0.22,
        gain: 0.2,
        attack: 0.01,
      },
    ],
  },

  /** Satisfying cash-register / coin + gem chime on delivering a customer order */
  orderDeliver: {
    volume: 0.76,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 587.3,
        delay: 0,
        duration: 0.1,
        gain: 0.24,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 880,
        delay: 0.065,
        duration: 0.16,
        gain: 0.28,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1174.7,
        delay: 0.13,
        duration: 0.28,
        gain: 0.26,
        attack: 0.008,
      },
      {
        kind: 'noise',
        delay: 0.06,
        duration: 0.06,
        gain: 0.08,
        filterType: 'highpass',
        startCutoff: 4200,
      },
    ],
  },

  /** Muted low buzzer/crunch when a print turns to spaghetti or an extruder clogs */
  machineFail: {
    volume: 0.68,
    steps: [
      {
        kind: 'tone',
        type: 'sawtooth',
        startFreq: 168,
        endFreq: 96,
        delay: 0,
        duration: 0.18,
        gain: 0.18,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'square',
        startFreq: 124,
        endFreq: 82,
        delay: 0.11,
        duration: 0.2,
        gain: 0.11,
        attack: 0.01,
      },
      {
        kind: 'noise',
        delay: 0,
        duration: 0.15,
        gain: 0.16,
        filterType: 'bandpass',
        startCutoff: 750,
        endCutoff: 280,
        q: 1.6,
      },
    ],
  },

  /** Celebratory 4-note upward fanfare when reaching a new Player Level */
  levelUp: {
    volume: 0.8,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 523.25, // C5
        delay: 0,
        duration: 0.14,
        gain: 0.24,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 659.25, // E5
        delay: 0.09,
        duration: 0.15,
        gain: 0.24,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 783.99, // G5
        delay: 0.18,
        duration: 0.16,
        gain: 0.26,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1046.5, // C6
        delay: 0.28,
        duration: 0.42,
        gain: 0.3,
        attack: 0.012,
      },
    ],
  },

  /** Subtle, quiet tick for button taps and selections */
  uiClick: {
    volume: 0.45,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 660,
        endFreq: 520,
        delay: 0,
        duration: 0.04,
        gain: 0.18,
        attack: 0.004,
      },
    ],
  },

  /** Soft low double-tap when an action is blocked (Barn full, coins, power cap) */
  errorBuzz: {
    volume: 0.62,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 195,
        endFreq: 165,
        delay: 0,
        duration: 0.075,
        gain: 0.26,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 165,
        endFreq: 135,
        delay: 0.095,
        duration: 0.095,
        gain: 0.26,
        attack: 0.006,
      },
    ],
  },
};
