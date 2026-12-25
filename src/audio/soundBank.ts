/**
 * Centralized procedural Web Audio sound bank for PrintFarm.
 * All game SFX & ambient workshop presets must be defined here and triggered
 * exclusively via `soundEngine.play(soundId, options)` in `src/audio/soundEngine.ts`.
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
  | 'errorBuzz'
  | 'tutorialStep'
  | 'cadStart'
  | 'cadComplete'
  | 'loadingReady'
  | 'dialogueBlip'
  | 'panelFlip'
  | 'storyFinale'
  | 'ambientStepperChirp'
  | 'ambientSpoolClick'
  | 'ambientExtruderPurr'
  | 'ambientFanBreath'
  | 'ambientCadTick';

export interface ToneStep {
  kind: 'tone';
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  delay: number;
  duration: number;
  gain: number;
  attack?: number;
  /** Optional lowpass filter cutoff (Hz) for warm/muted tones */
  lowpassHz?: number;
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
  /** Optional random pitch variance fraction (e.g., 0.08 => ±8%) */
  pitchJitter?: number;
  steps: SoundStep[];
}

export const SOUND_BANK: Record<SoundId, SoundPreset> = {
  /** Crisp bubble pop that steps up a musical scale during rapid sweeps */
  sweepPop: {
    volume: 0.92,
    maxComboSteps: 10,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 420,
        endFreq: 780,
        delay: 0,
        duration: 0.095,
        gain: 0.62,
        attack: 0.006,
        comboSemitones: 1.5,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 840,
        endFreq: 1180,
        delay: 0.012,
        duration: 0.065,
        gain: 0.28,
        attack: 0.005,
        comboSemitones: 1.5,
      },
    ],
  },

  /** Soft tactile low-end thump when loading PLA/PETG bags or starting a print */
  bagDrop: {
    volume: 0.95,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 185,
        endFreq: 68,
        delay: 0,
        duration: 0.13,
        gain: 0.72,
        attack: 0.006,
      },
      {
        kind: 'noise',
        delay: 0,
        duration: 0.065,
        gain: 0.26,
        filterType: 'lowpass',
        startCutoff: 740,
        endCutoff: 240,
        q: 1.0,
      },
    ],
  },

  /** Short crunchy debris burst + woody pop when clearing a locked garage tile */
  tileClear: {
    volume: 0.92,
    steps: [
      {
        kind: 'noise',
        delay: 0,
        duration: 0.13,
        gain: 0.38,
        filterType: 'bandpass',
        startCutoff: 1450,
        endCutoff: 520,
        q: 1.3,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 215,
        endFreq: 440,
        delay: 0.04,
        duration: 0.11,
        gain: 0.52,
        attack: 0.008,
      },
    ],
  },

  /** Bright coin/sparkle upward arpeggio when a cleared tile drops bonus loot */
  lootFound: {
    volume: 0.92,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 784,
        endFreq: 880,
        delay: 0.05,
        duration: 0.13,
        gain: 0.45,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1046.5,
        delay: 0.12,
        duration: 0.15,
        gain: 0.48,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 1318.5,
        delay: 0.19,
        duration: 0.24,
        gain: 0.4,
        attack: 0.01,
      },
    ],
  },

  /** Satisfying cash-register / coin + gem chime on delivering a customer order */
  orderDeliver: {
    volume: 0.95,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 587.3,
        delay: 0,
        duration: 0.12,
        gain: 0.48,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 880,
        delay: 0.065,
        duration: 0.18,
        gain: 0.56,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1174.7,
        delay: 0.13,
        duration: 0.3,
        gain: 0.52,
        attack: 0.008,
      },
      {
        kind: 'noise',
        delay: 0.06,
        duration: 0.07,
        gain: 0.16,
        filterType: 'highpass',
        startCutoff: 4000,
      },
    ],
  },

  /** Muted low buzzer/crunch when a print turns to spaghetti or an extruder clogs */
  machineFail: {
    volume: 0.88,
    steps: [
      {
        kind: 'tone',
        type: 'sawtooth',
        startFreq: 168,
        endFreq: 96,
        delay: 0,
        duration: 0.19,
        gain: 0.36,
        attack: 0.008,
        lowpassHz: 900,
      },
      {
        kind: 'tone',
        type: 'square',
        startFreq: 124,
        endFreq: 82,
        delay: 0.11,
        duration: 0.22,
        gain: 0.22,
        attack: 0.01,
        lowpassHz: 750,
      },
      {
        kind: 'noise',
        delay: 0,
        duration: 0.16,
        gain: 0.28,
        filterType: 'bandpass',
        startCutoff: 750,
        endCutoff: 280,
        q: 1.5,
      },
    ],
  },

  /** Celebratory 4-note upward fanfare when reaching a new Player Level */
  levelUp: {
    volume: 1.0,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 523.25, // C5
        delay: 0,
        duration: 0.15,
        gain: 0.46,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 659.25, // E5
        delay: 0.09,
        duration: 0.16,
        gain: 0.48,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 783.99, // G5
        delay: 0.18,
        duration: 0.18,
        gain: 0.52,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1046.5, // C6
        delay: 0.28,
        duration: 0.45,
        gain: 0.58,
        attack: 0.012,
      },
    ],
  },

  /** Subtle, clear tick for button taps and selections */
  uiClick: {
    volume: 0.78,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 700,
        endFreq: 510,
        delay: 0,
        duration: 0.05,
        gain: 0.42,
        attack: 0.004,
      },
    ],
  },

  /** Soft low double-tap when an action is blocked (Barn full, coins, power cap) */
  errorBuzz: {
    volume: 0.85,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 195,
        endFreq: 160,
        delay: 0,
        duration: 0.08,
        gain: 0.48,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 165,
        endFreq: 132,
        delay: 0.095,
        duration: 0.1,
        gain: 0.48,
        attack: 0.006,
      },
    ],
  },

  /** Quiet warm two-note chime when a core tutorial step auto-advances */
  tutorialStep: {
    volume: 0.65,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 587.33, // D5
        delay: 0,
        duration: 0.1,
        gain: 0.36,
        attack: 0.008,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 880, // A5
        delay: 0.075,
        duration: 0.18,
        gain: 0.34,
        attack: 0.01,
      },
    ],
  },

  // --- Cozy Ambient Workshop Sounds (~18%-25% of SFX volume, low-passed, ±8% pitch jitter) ---

  /** Soft 3D-printer stepper motor "singing" glide (two subtle harmonic tones) */
  ambientStepperChirp: {
    volume: 0.22,
    pitchJitter: 0.08,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 520,
        endFreq: 690,
        delay: 0,
        duration: 0.18,
        gain: 0.42,
        attack: 0.03,
        lowpassHz: 1100,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 1040,
        endFreq: 1220,
        delay: 0.03,
        duration: 0.14,
        gain: 0.18,
        attack: 0.025,
        lowpassHz: 1400,
      },
    ],
  },

  /** Light mechanical filament spool click / relay tick */
  ambientSpoolClick: {
    volume: 0.2,
    pitchJitter: 0.08,
    steps: [
      {
        kind: 'noise',
        delay: 0,
        duration: 0.028,
        gain: 0.42,
        filterType: 'bandpass',
        startCutoff: 1150,
        endCutoff: 620,
        q: 2.2,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 310,
        endFreq: 190,
        delay: 0.005,
        duration: 0.045,
        gain: 0.28,
        attack: 0.005,
        lowpassHz: 900,
      },
    ],
  },

  /** Brief, warm low-frequency extruder hum/whir */
  ambientExtruderPurr: {
    volume: 0.24,
    pitchJitter: 0.08,
    steps: [
      {
        kind: 'tone',
        type: 'sawtooth',
        startFreq: 108,
        endFreq: 126,
        delay: 0,
        duration: 0.36,
        gain: 0.38,
        attack: 0.08,
        lowpassHz: 340,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 216,
        endFreq: 248,
        delay: 0.02,
        duration: 0.32,
        gain: 0.24,
        attack: 0.08,
        lowpassHz: 520,
      },
    ],
  },

  /** Very soft, short filtered-noise cooling fan puff */
  ambientFanBreath: {
    volume: 0.2,
    pitchJitter: 0.08,
    steps: [
      {
        kind: 'noise',
        delay: 0,
        duration: 0.42,
        gain: 0.36,
        filterType: 'lowpass',
        startCutoff: 520,
        endCutoff: 340,
        q: 0.9,
      },
    ],
  },

  /** Crisp digital synth chirp when starting a CAD .STL design */
  cadStart: {
    volume: 0.65,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 520,
        endFreq: 780,
        delay: 0,
        duration: 0.09,
        gain: 0.42,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1040,
        endFreq: 1180,
        delay: 0.06,
        duration: 0.08,
        gain: 0.32,
        attack: 0.005,
      },
    ],
  },

  /** Clean 3-note cyber chime when collecting a finished .STL blueprint */
  cadComplete: {
    volume: 0.72,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 660,
        delay: 0,
        duration: 0.09,
        gain: 0.38,
        attack: 0.005,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 880,
        delay: 0.06,
        duration: 0.09,
        gain: 0.42,
        attack: 0.005,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 1320,
        delay: 0.12,
        duration: 0.16,
        gain: 0.36,
        attack: 0.005,
      },
    ],
  },

  /** Soft keyboard / mouse-click cadence while a CAD Workstation is active */
  ambientCadTick: {
    volume: 0.22,
    pitchJitter: 0.1,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 1450,
        endFreq: 980,
        delay: 0,
        duration: 0.035,
        gain: 0.28,
        attack: 0.003,
        lowpassHz: 2400,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1720,
        endFreq: 1200,
        delay: 0.09,
        duration: 0.03,
        gain: 0.22,
        attack: 0.003,
        lowpassHz: 2400,
      },
    ],
  },

  /** Warm completion chime when the loading bar hits 100% */
  loadingReady: {
    volume: 0.65,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 523.25,
        delay: 0,
        duration: 0.14,
        gain: 0.35,
        attack: 0.01,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 783.99,
        delay: 0.08,
        duration: 0.24,
        gain: 0.32,
        attack: 0.01,
      },
    ],
  },

  /** Ultra-soft, short rounded speech blip modulated by speaker voicePitch */
  dialogueBlip: {
    volume: 0.26,
    pitchJitter: 0.04,
    steps: [
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 440,
        endFreq: 470,
        delay: 0,
        duration: 0.042,
        gain: 0.34,
        attack: 0.005,
        lowpassHz: 1400,
      },
    ],
  },

  /** Subtle papery swoosh/pop when flipping between comic panels */
  panelFlip: {
    volume: 0.45,
    steps: [
      {
        kind: 'noise',
        delay: 0,
        duration: 0.08,
        gain: 0.28,
        filterType: 'bandpass',
        startCutoff: 900,
        endCutoff: 1900,
        q: 1.4,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 360,
        endFreq: 540,
        delay: 0.02,
        duration: 0.07,
        gain: 0.24,
        attack: 0.005,
      },
    ],
  },

  /** Celebratory 5-note cozy fanfare for completing the Season 1 Level 10 Maker Expo finale */
  storyFinale: {
    volume: 0.82,
    steps: [
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 523.25,
        delay: 0,
        duration: 0.12,
        gain: 0.36,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 659.25,
        delay: 0.09,
        duration: 0.12,
        gain: 0.38,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'triangle',
        startFreq: 783.99,
        delay: 0.18,
        duration: 0.12,
        gain: 0.4,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1046.5,
        delay: 0.27,
        duration: 0.18,
        gain: 0.42,
        attack: 0.006,
      },
      {
        kind: 'tone',
        type: 'sine',
        startFreq: 1318.51,
        delay: 0.4,
        duration: 0.38,
        gain: 0.4,
        attack: 0.008,
      },
    ],
  },
};
