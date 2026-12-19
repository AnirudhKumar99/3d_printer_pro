import { create } from 'zustand';
import {
  GRID_COLS,
  GRID_ROWS,
  MACHINES,
  PRINT_ORDER_MAP,
  SELL_FILAMENT_BUNDLE,
  STARTING_STATE,
  STORAGE_KEY,
  type MachineType,
  type OrderId,
} from '../config/gameConfig';

export interface ActiveJob {
  kind: 'recycle' | 'print';
  orderId?: OrderId;
  startedAt: number;
  durationMs: number;
  rewardFilament?: number;
  rewardCoins?: number;
  rewardGems?: number;
}

export interface MachineEntity {
  id: string;
  type: MachineType;
  row: number;
  col: number;
  job: ActiveJob | null;
}

export type GridCell = MachineEntity | null;

export type MachineStatus = 'idle' | 'working' | 'ready';

export interface FloatingFeedback {
  id: number;
  row: number;
  col: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface PersistedGameState {
  version: 1;
  coins: number;
  gems: number;
  filament: number;
  grid: GridCell[][];
  nextMachineNum: number;
  savedAt: number;
}

export interface GameActions {
  /** Select a machine type to enter build mode, or null to cancel */
  setBuildMode: (mode: MachineType | null) => void;
  /** Open or close the print order modal for an idle printer */
  openOrderModal: (row: number, col: number) => void;
  closeOrderModal: () => void;
  /** Sell 20g filament for 15 coins */
  sellFilament: () => boolean;
  /** Place the currently selected build machine on an empty tile */
  placeMachine: (row: number, col: number) => boolean;
  /** Start recycling on an idle recycler */
  startRecycler: (row: number, col: number) => boolean;
  /** Start a print order on an idle printer */
  startPrintOrder: (row: number, col: number, orderId: OrderId) => boolean;
  /** Collect completed job reward from a ready machine */
  collectMachine: (row: number, col: number) => {
    text: string;
    color: string;
  } | null;
  /** Main tile tap handler used by the Phaser layer */
  handleTileTap: (row: number, col: number) => {
    action: 'none' | 'placed' | 'started_recycle' | 'collected' | 'opened_order_modal' | 'busy' | 'error';
    feedback?: { text: string; color: string };
  };
  /** Consume/clear expired floating feedback items */
  consumeFeedback: (id: number) => void;
  /** Save immediately to localStorage */
  saveGame: () => void;
  /** Reset all progress back to Tier 1 starter garage */
  resetGame: () => void;
}

export interface GameState {
  coins: number;
  gems: number;
  filament: number;
  grid: GridCell[][];
  nextMachineNum: number;
  buildMode: MachineType | null;
  selectedPrinterCoords: { row: number; col: number } | null;
  pendingFeedback: FloatingFeedback[];
  lastSavedAt: number;
}

export type GameStore = GameState & GameActions;

let feedbackSeq = 1;

function createEmptyGrid(): GridCell[][] {
  return Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => null),
  );
}

function createInitialState(): Omit<GameState, 'pendingFeedback'> {
  const grid = createEmptyGrid();
  let nextMachineNum = 1;
  for (const p of STARTING_STATE.placements) {
    grid[p.row][p.col] = {
      id: `m_${nextMachineNum++}`,
      type: p.type,
      row: p.row,
      col: p.col,
      job: null,
    };
  }
  return {
    coins: STARTING_STATE.coins,
    gems: STARTING_STATE.gems,
    filament: STARTING_STATE.filament,
    grid,
    nextMachineNum,
    buildMode: null,
    selectedPrinterCoords: null,
    lastSavedAt: Date.now(),
  };
}

function isValidCoord(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
}

function isValidPersistedState(data: unknown): data is PersistedGameState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<PersistedGameState>;
  if (candidate.version !== 1) return false;
  if (
    typeof candidate.coins !== 'number' ||
    typeof candidate.gems !== 'number' ||
    typeof candidate.filament !== 'number' ||
    typeof candidate.nextMachineNum !== 'number' ||
    !Array.isArray(candidate.grid) ||
    candidate.grid.length !== GRID_ROWS
  ) {
    return false;
  }
  for (const row of candidate.grid) {
    if (!Array.isArray(row) || row.length !== GRID_COLS) return false;
    for (const cell of row) {
      if (cell === null) continue;
      if (
        typeof cell !== 'object' ||
        typeof cell.id !== 'string' ||
        (cell.type !== 'recycler' && cell.type !== 'printer') ||
        typeof cell.row !== 'number' ||
        typeof cell.col !== 'number'
      ) {
        return false;
      }
      if (cell.job !== null) {
        if (
          typeof cell.job !== 'object' ||
          typeof cell.job.startedAt !== 'number' ||
          typeof cell.job.durationMs !== 'number' ||
          (cell.job.kind !== 'recycle' && cell.job.kind !== 'print')
        ) {
          return false;
        }
      }
    }
  }
  return true;
}

function loadPersistedState(): Omit<GameState, 'pendingFeedback'> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidPersistedState(parsed)) return createInitialState();
    return {
      coins: Math.max(0, Math.floor(parsed.coins)),
      gems: Math.max(0, Math.floor(parsed.gems)),
      filament: Math.max(0, Math.floor(parsed.filament)),
      grid: parsed.grid,
      nextMachineNum: Math.max(1, Math.floor(parsed.nextMachineNum)),
      buildMode: null,
      selectedPrinterCoords: null,
      lastSavedAt: parsed.savedAt ?? Date.now(),
    };
  } catch {
    return createInitialState();
  }
}

function writePersistedState(state: GameState): number {
  const savedAt = Date.now();
  try {
    const payload: PersistedGameState = {
      version: 1,
      coins: state.coins,
      gems: state.gems,
      filament: state.filament,
      grid: state.grid,
      nextMachineNum: state.nextMachineNum,
      savedAt,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
  return savedAt;
}

export function getMachineStatus(machine: MachineEntity, now = Date.now()): MachineStatus {
  if (!machine.job) return 'idle';
  return now >= machine.job.startedAt + machine.job.durationMs ? 'ready' : 'working';
}

export function getJobProgress(job: ActiveJob, now = Date.now()): number {
  if (job.durationMs <= 0) return 1;
  return Math.max(0, Math.min(1, (now - job.startedAt) / job.durationMs));
}

export function getJobRemainingMs(job: ActiveJob, now = Date.now()): number {
  return Math.max(0, job.startedAt + job.durationMs - now);
}

export function formatDurationCompact(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

function cloneGrid(grid: GridCell[][]): GridCell[][] {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell, job: cell.job ? { ...cell.job } : null } : null)));
}

function queueFeedback(
  current: FloatingFeedback[],
  row: number,
  col: number,
  text: string,
  color: string,
): FloatingFeedback[] {
  const item: FloatingFeedback = {
    id: feedbackSeq++,
    row,
    col,
    text,
    color,
    createdAt: Date.now(),
  };
  return [...current, item].slice(-20);
}

export const useGameStore = create<GameStore>((set, get) => {
  const initial = typeof window !== 'undefined' ? loadPersistedState() : createInitialState();

  return {
    ...initial,
    pendingFeedback: [],

    setBuildMode: (mode) => {
      set((state) => {
        if (mode !== null && state.coins < MACHINES[mode].costCoins) {
          return { buildMode: null, selectedPrinterCoords: null };
        }
        return {
          buildMode: state.buildMode === mode ? null : mode,
          selectedPrinterCoords: null,
        };
      });
    },

    openOrderModal: (row, col) => {
      if (!isValidCoord(row, col)) return;
      const cell = get().grid[row][col];
      if (!cell || cell.type !== 'printer' || getMachineStatus(cell) !== 'idle') return;
      set({ selectedPrinterCoords: { row, col }, buildMode: null });
    },

    closeOrderModal: () => {
      set({ selectedPrinterCoords: null });
    },

    sellFilament: () => {
      const state = get();
      if (state.filament < SELL_FILAMENT_BUNDLE.grams) return false;
      const nextCoins = state.coins + SELL_FILAMENT_BUNDLE.coins;
      const nextFilament = state.filament - SELL_FILAMENT_BUNDLE.grams;
      const updated = {
        ...state,
        coins: nextCoins,
        filament: nextFilament,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        filament: nextFilament,
        lastSavedAt: savedAt,
      });
      return true;
    },

    placeMachine: (row, col) => {
      const state = get();
      const mode = state.buildMode;
      if (!mode || !isValidCoord(row, col)) return false;
      if (state.grid[row][col] !== null) return false;
      const cfg = MACHINES[mode];
      if (state.coins < cfg.costCoins) {
        set({ buildMode: null });
        return false;
      }

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        id: `m_${state.nextMachineNum}`,
        type: mode,
        row,
        col,
        job: null,
      };
      const nextCoins = state.coins - cfg.costCoins;
      const nextMachineNum = state.nextMachineNum + 1;
      const feedback = {
        text: `-${cfg.costCoins}c`,
        color: '#fbbf24',
      };
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        grid: nextGrid,
        nextMachineNum,
        buildMode: null,
        selectedPrinterCoords: null,
        pendingFeedback: queueFeedback(state.pendingFeedback, row, col, feedback.text, feedback.color),
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        grid: nextGrid,
        nextMachineNum,
        buildMode: null,
        selectedPrinterCoords: null,
        pendingFeedback: updated.pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    startRecycler: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'recycler' || getMachineStatus(cell) !== 'idle') {
        return false;
      }
      const cfg = MACHINES.recycler;
      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'recycle',
          startedAt: Date.now(),
          durationMs: cfg.cycleDurationMs ?? 5000,
          rewardFilament: cfg.yieldFilament ?? 20,
        },
      };
      const updated: GameState = {
        ...state,
        grid: nextGrid,
        pendingFeedback: queueFeedback(state.pendingFeedback, row, col, 'Recycling...', '#5eead4'),
      };
      const savedAt = writePersistedState(updated);
      set({
        grid: nextGrid,
        pendingFeedback: updated.pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    startPrintOrder: (row, col, orderId) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'printer' || getMachineStatus(cell) !== 'idle') {
        return false;
      }
      const order = PRINT_ORDER_MAP[orderId];
      if (!order || state.filament < order.filamentCost) return false;

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'print',
          orderId: order.id,
          startedAt: Date.now(),
          durationMs: order.durationMs,
          rewardCoins: order.rewardCoins,
          rewardGems: order.rewardGems,
        },
      };
      const nextFilament = state.filament - order.filamentCost;
      const updated: GameState = {
        ...state,
        filament: nextFilament,
        grid: nextGrid,
        selectedPrinterCoords: null,
        pendingFeedback: queueFeedback(state.pendingFeedback, row, col, `-${order.filamentCost}g`, '#38bdf8'),
      };
      const savedAt = writePersistedState(updated);
      set({
        filament: nextFilament,
        grid: nextGrid,
        selectedPrinterCoords: null,
        pendingFeedback: updated.pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    collectMachine: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return null;
      const cell = state.grid[row][col];
      if (!cell || !cell.job || getMachineStatus(cell) !== 'ready') return null;

      const job = cell.job;
      let nextCoins = state.coins;
      let nextGems = state.gems;
      let nextFilament = state.filament;
      let feedback: { text: string; color: string };

      if (job.kind === 'recycle') {
        const gain = job.rewardFilament ?? 20;
        nextFilament += gain;
        feedback = { text: `+${gain}g`, color: '#38bdf8' };
      } else {
        const coinGain = job.rewardCoins ?? 0;
        const gemGain = job.rewardGems ?? 0;
        nextCoins += coinGain;
        nextGems += gemGain;
        feedback = {
          text: gemGain > 0 ? `+${coinGain}c  +${gemGain}◆` : `+${coinGain} Coins`,
          color: '#fbbf24',
        };
      }

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = { ...cell, job: null };
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback: queueFeedback(state.pendingFeedback, row, col, feedback.text, feedback.color),
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback: updated.pendingFeedback,
        lastSavedAt: savedAt,
      });
      return feedback;
    },

    handleTileTap: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return { action: 'none' };

      if (state.buildMode) {
        if (state.grid[row][col] === null) {
          const ok = get().placeMachine(row, col);
          return ok ? { action: 'placed' } : { action: 'error' };
        }
        return { action: 'error' };
      }

      const cell = state.grid[row][col];
      if (!cell) return { action: 'none' };

      const status = getMachineStatus(cell);
      if (status === 'ready') {
        const fb = get().collectMachine(row, col);
        return fb ? { action: 'collected', feedback: fb } : { action: 'none' };
      }

      if (status === 'working') {
        return { action: 'busy' };
      }

      if (cell.type === 'recycler') {
        const ok = get().startRecycler(row, col);
        return ok ? { action: 'started_recycle' } : { action: 'none' };
      }

      get().openOrderModal(row, col);
      return { action: 'opened_order_modal' };
    },

    consumeFeedback: (id) => {
      set((state) => ({
        pendingFeedback: state.pendingFeedback.filter((item) => item.id !== id),
      }));
    },

    saveGame: () => {
      const savedAt = writePersistedState(get());
      set({ lastSavedAt: savedAt });
    },

    resetGame: () => {
      const fresh = createInitialState();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      const nextState: GameState = {
        ...fresh,
        pendingFeedback: [],
      };
      const savedAt = writePersistedState(nextState);
      set({
        ...nextState,
        lastSavedAt: savedAt,
      });
    },
  };
});
