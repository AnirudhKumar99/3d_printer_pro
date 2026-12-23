import { GRID_COLS, GRID_ROWS } from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import type { SoundId } from './soundBank';
import { soundEngine } from './soundEngine';

const MIN_AMBIENT_DELAY_MS = 5000;
const MAX_AMBIENT_DELAY_MS = 12000;

function randomDelayMs(): number {
  return (
    MIN_AMBIENT_DELAY_MS +
    Math.floor(Math.random() * (MAX_AMBIENT_DELAY_MS - MIN_AMBIENT_DELAY_MS + 1))
  );
}

function getActiveMachineCounts(): {
  workingPrinters: number;
  workingExtruders: number;
  workingCadStations: number;
} {
  const { grid } = useGameStore.getState();
  const now = Date.now();
  let workingPrinters = 0;
  let workingExtruders = 0;
  let workingCadStations = 0;

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r]?.[c];
      if (!cell || !cell.job) continue;
      if (now < cell.job.startedAt + cell.job.durationMs) {
        if (cell.type === 'printer') {
          workingPrinters += 1;
        } else if (cell.type === 'cad_workstation') {
          workingCadStations += 1;
        } else {
          workingExtruders += 1;
        }
      }
    }
  }
  return { workingPrinters, workingExtruders, workingCadStations };
}

function pickAmbientSound(
  workingPrinters: number,
  workingExtruders: number,
  workingCadStations: number,
): SoundId | null {
  if (workingPrinters === 0 && workingExtruders === 0 && workingCadStations === 0) return null;

  const pool: SoundId[] = [];
  if (workingPrinters > 0) {
    pool.push('ambientStepperChirp', 'ambientStepperChirp', 'ambientSpoolClick', 'ambientFanBreath');
  }
  if (workingExtruders > 0) {
    pool.push('ambientExtruderPurr', 'ambientExtruderPurr', 'ambientSpoolClick', 'ambientFanBreath');
  }
  if (workingCadStations > 0) {
    pool.push('ambientCadTick', 'ambientCadTick', 'ambientFanBreath');
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Starts the activity-aware background workshop ambience scheduler.
 * Respects mute state, waits for AudioContext gesture unlock, and pauses while tab is hidden.
 */
export function startAmbientWorkshop(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let timerId: number | null = null;
  let stopped = false;

  const clearTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };

  const scheduleNext = () => {
    clearTimer();
    if (stopped || !soundEngine.isUnlocked() || document.visibilityState === 'hidden') {
      return;
    }
    timerId = window.setTimeout(() => {
      timerId = null;
      if (stopped || document.visibilityState === 'hidden') return;
      if (!soundEngine.isMuted() && useGameStore.getState().appPhase === 'playing') {
        const { workingPrinters, workingExtruders, workingCadStations } = getActiveMachineCounts();
        const soundId = pickAmbientSound(workingPrinters, workingExtruders, workingCadStations);
        if (soundId) {
          soundEngine.play(soundId);
        }
      }
      scheduleNext();
    }, randomDelayMs());
  };

  const unsubUnlock = soundEngine.onUnlock(() => {
    scheduleNext();
  });

  const handleVisibility = () => {
    if (document.visibilityState === 'hidden') {
      clearTimer();
    } else {
      scheduleNext();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    stopped = true;
    clearTimer();
    unsubUnlock();
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}
