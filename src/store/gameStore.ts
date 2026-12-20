import { create } from 'zustand';
import {
  AUTO_HOPPER_COST_GEMS,
  GRID_COLS,
  GRID_ROWS,
  MACHINES,
  MAX_MACHINE_LEVEL,
  PRINT_ORDER_MAP,
  SELL_FILAMENT_BUNDLE,
  STARTING_STATE,
  STORAGE_KEY,
  clampMachineLevel,
  getMaxFilament,
  getNextUpgradeCost,
  getOrderStatsForLevel,
  getRackUpgradeCost,
  getRecyclerLevelConfig,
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
  level: number;
  autoHopper: boolean;
  job: ActiveJob | null;
}

export type GridCell = MachineEntity | null;

export type MachineStatus = 'idle' | 'working' | 'ready';

export type InspectorTab = 'orders' | 'upgrade';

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
  rackLevel: number;
  maxFilament: number;
  grid: GridCell[][];
  nextMachineNum: number;
  savedAt: number;
}

export interface GameActions {
  /** Select a machine type to enter build mode, or null to cancel */
  setBuildMode: (mode: MachineType | null) => void;
  /** Open the right-hand inspector drawer for a machine */
  selectMachine: (row: number, col: number, tab?: InspectorTab) => void;
  /** Change active tab inside the printer inspector drawer */
  setInspectorTab: (tab: InspectorTab) => void;
  /** Close the inspector drawer */
  closeInspector: () => void;
  /** Upgrade filament storage rack (+50g capacity) */
  upgradeStorageRack: () => boolean;
  /** Upgrade a placed machine to the next level (1..5) */
  upgradeMachine: (row: number, col: number) => boolean;
  /** Unlock one-time Auto-Hopper automation on a recycler (5 Gems) */
  unlockAutoHopper: (row: number, col: number) => boolean;
  /** Sell 20g filament for 15 coins */
  sellFilament: () => boolean;
  /** Place the currently selected build machine on an empty tile */
  placeMachine: (row: number, col: number) => boolean;
  /** Start recycling on an idle recycler */
  startRecycler: (row: number, col: number, silent?: boolean) => boolean;
  /** Start a print order on an idle printer */
  startPrintOrder: (row: number, col: number, orderId: OrderId) => boolean;
  /** Collect completed job reward from a ready machine */
  collectMachine: (
    row: number,
    col: number,
  ) => {
    status: 'collected' | 'storage_full' | 'none';
    text?: string;
    color?: string;
  };
  /** Advance all automated recyclers (collect when space exists & restart cycles) */
  processAutoHoppers: (now?: number) => boolean;
  /** Main tile tap handler used by the Phaser layer */
  handleTileTap: (row: number, col: number) => {
    action:
      | 'none'
      | 'placed'
      | 'started_recycle'
      | 'collected'
      | 'storage_full'
      | 'selected_machine'
      | 'busy'
      | 'error';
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
  rackLevel: number;
  maxFilament: number;
  grid: GridCell[][];
  nextMachineNum: number;
  buildMode: MachineType | null;
  selectedMachineCoords: { row: number; col: number } | null;
  inspectorTab: InspectorTab;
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
      level: 1,
      autoHopper: false,
      job: null,
    };
  }
  const rackLevel = STARTING_STATE.rackLevel;
  return {
    coins: STARTING_STATE.coins,
    gems: STARTING_STATE.gems,
    filament: STARTING_STATE.filament,
    rackLevel,
    maxFilament: getMaxFilament(rackLevel),
    grid,
    nextMachineNum,
    buildMode: null,
    selectedMachineCoords: null,
    inspectorTab: 'orders',
    lastSavedAt: Date.now(),
  };
}

function isValidCoord(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
}

function migrateGrid(rawGrid: unknown): GridCell[][] | null {
  if (!Array.isArray(rawGrid) || rawGrid.length !== GRID_ROWS) return null;
  const migrated = createEmptyGrid();

  for (let r = 0; r < GRID_ROWS; r++) {
    const rawRow = rawGrid[r];
    if (!Array.isArray(rawRow) || rawRow.length !== GRID_COLS) return null;
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = rawRow[c];
      if (cell === null || cell === undefined) {
        migrated[r][c] = null;
        continue;
      }
      if (typeof cell !== 'object') return null;
      const candidate = cell as Partial<MachineEntity>;
      if (
        typeof candidate.id !== 'string' ||
        (candidate.type !== 'recycler' && candidate.type !== 'printer')
      ) {
        return null;
      }

      let safeJob: ActiveJob | null = null;
      if (candidate.job && typeof candidate.job === 'object') {
        const j = candidate.job as Partial<ActiveJob>;
        if (
          (j.kind === 'recycle' || j.kind === 'print') &&
          typeof j.startedAt === 'number' &&
          Number.isFinite(j.startedAt) &&
          typeof j.durationMs === 'number' &&
          Number.isFinite(j.durationMs)
        ) {
          safeJob = {
            kind: j.kind,
            orderId: j.orderId,
            startedAt: j.startedAt,
            durationMs: Math.max(500, j.durationMs),
            rewardFilament: typeof j.rewardFilament === 'number' ? j.rewardFilament : undefined,
            rewardCoins: typeof j.rewardCoins === 'number' ? j.rewardCoins : undefined,
            rewardGems: typeof j.rewardGems === 'number' ? j.rewardGems : undefined,
          };
        }
      }

      migrated[r][c] = {
        id: candidate.id,
        type: candidate.type,
        row: r,
        col: c,
        // Safe migration defaults for Sprint 1 saves
        level: clampMachineLevel(candidate.level),
        autoHopper: candidate.type === 'recycler' && Boolean(candidate.autoHopper),
        job: safeJob,
      };
    }
  }
  return migrated;
}

function loadPersistedState(): Omit<GameState, 'pendingFeedback'> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedGameState> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return createInitialState();
    }
    if (
      typeof parsed.coins !== 'number' ||
      typeof parsed.gems !== 'number' ||
      typeof parsed.filament !== 'number' ||
      typeof parsed.nextMachineNum !== 'number'
    ) {
      return createInitialState();
    }

    const migratedGrid = migrateGrid(parsed.grid);
    if (!migratedGrid) return createInitialState();

    // Safe migration defaults for Sprint 1 saves missing rackLevel / maxFilament
    const rackLevel =
      typeof parsed.rackLevel === 'number' && Number.isFinite(parsed.rackLevel)
        ? Math.max(0, Math.floor(parsed.rackLevel))
        : 0;
    const computedMax = getMaxFilament(rackLevel);
    const maxFilament =
      typeof parsed.maxFilament === 'number' && Number.isFinite(parsed.maxFilament)
        ? Math.max(computedMax, Math.floor(parsed.maxFilament))
        : computedMax;

    return {
      coins: Math.max(0, Math.floor(parsed.coins)),
      gems: Math.max(0, Math.floor(parsed.gems)),
      filament: Math.max(0, Math.floor(parsed.filament)),
      rackLevel,
      maxFilament,
      grid: migratedGrid,
      nextMachineNum: Math.max(1, Math.floor(parsed.nextMachineNum)),
      buildMode: null,
      selectedMachineCoords: null,
      inspectorTab: 'orders',
      lastSavedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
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
      rackLevel: state.rackLevel,
      maxFilament: state.maxFilament,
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
  return grid.map((row) =>
    row.map((cell) => (cell ? { ...cell, job: cell.job ? { ...cell.job } : null } : null)),
  );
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
  return [...current, item].slice(-24);
}

export const useGameStore = create<GameStore>((set, get) => {
  const initial = typeof window !== 'undefined' ? loadPersistedState() : createInitialState();

  return {
    ...initial,
    pendingFeedback: [],

    setBuildMode: (mode) => {
      set((state) => {
        if (mode !== null && state.coins < MACHINES[mode].costCoins) {
          return { buildMode: null };
        }
        return {
          buildMode: state.buildMode === mode ? null : mode,
          selectedMachineCoords: null,
        };
      });
    },

    selectMachine: (row, col, tab) => {
      if (!isValidCoord(row, col)) return;
      const cell = get().grid[row][col];
      if (!cell) return;
      const defaultTab: InspectorTab =
        tab ?? (cell.type === 'printer' && getMachineStatus(cell) === 'idle' ? 'orders' : 'upgrade');
      set({
        selectedMachineCoords: { row, col },
        inspectorTab: cell.type === 'recycler' ? 'upgrade' : defaultTab,
        buildMode: null,
      });
    },

    setInspectorTab: (tab) => {
      set({ inspectorTab: tab });
    },

    closeInspector: () => {
      set({ selectedMachineCoords: null });
    },

    upgradeStorageRack: () => {
      const state = get();
      const cost = getRackUpgradeCost(state.rackLevel);
      if (state.coins < cost) return false;

      const nextRackLevel = state.rackLevel + 1;
      const nextMaxFilament = getMaxFilament(nextRackLevel);
      const nextCoins = state.coins - cost;

      const updated: GameState = {
        ...state,
        coins: nextCoins,
        rackLevel: nextRackLevel,
        maxFilament: nextMaxFilament,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        rackLevel: nextRackLevel,
        maxFilament: nextMaxFilament,
        lastSavedAt: savedAt,
      });
      // Immediately wake any auto-hopper paused on full storage
      get().processAutoHoppers();
      return true;
    },

    upgradeMachine: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.level >= MAX_MACHINE_LEVEL) return false;

      const cost = getNextUpgradeCost(cell.type, cell.level);
      if (cost === null || state.coins < cost) return false;

      const nextLevel = cell.level + 1;
      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        level: nextLevel,
      };
      const nextCoins = state.coins - cost;
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `Lv.${nextLevel}!`,
        cell.type === 'recycler' ? '#5eead4' : '#fdba74',
      );
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        grid: nextGrid,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    unlockAutoHopper: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'recycler' || cell.autoHopper) return false;
      if (state.gems < AUTO_HOPPER_COST_GEMS) return false;

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        autoHopper: true,
      };
      const nextGems = state.gems - AUTO_HOPPER_COST_GEMS;
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        'Auto-Hopper ON',
        '#22d3ee',
      );
      const updated: GameState = {
        ...state,
        gems: nextGems,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        gems: nextGems,
        grid: nextGrid,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      // Kick off immediately if idle/ready and storage has space
      get().processAutoHoppers();
      return true;
    },

    sellFilament: () => {
      const state = get();
      if (state.filament < SELL_FILAMENT_BUNDLE.grams) return false;
      const nextCoins = state.coins + SELL_FILAMENT_BUNDLE.coins;
      const nextFilament = state.filament - SELL_FILAMENT_BUNDLE.grams;
      const updated: GameState = {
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
      get().processAutoHoppers();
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
        level: 1,
        autoHopper: false,
        job: null,
      };
      const nextCoins = state.coins - cfg.costCoins;
      const nextMachineNum = state.nextMachineNum + 1;
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `-${cfg.costCoins}c`,
        '#fbbf24',
      );
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        grid: nextGrid,
        nextMachineNum,
        buildMode: null,
        selectedMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        grid: nextGrid,
        nextMachineNum,
        buildMode: null,
        selectedMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    startRecycler: (row, col, silent = false) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'recycler' || getMachineStatus(cell) !== 'idle') {
        return false;
      }
      const lvlCfg = getRecyclerLevelConfig(cell.level);
      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'recycle',
          startedAt: Date.now(),
          durationMs: lvlCfg.cycleDurationMs,
          rewardFilament: lvlCfg.yieldFilament,
        },
      };
      const pendingFeedback = silent
        ? state.pendingFeedback
        : queueFeedback(state.pendingFeedback, row, col, 'Recycling...', '#5eead4');
      const updated: GameState = {
        ...state,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        grid: nextGrid,
        pendingFeedback,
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

      const scaled = getOrderStatsForLevel(order, cell.level);
      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'print',
          orderId: order.id,
          startedAt: Date.now(),
          durationMs: scaled.durationMs,
          rewardCoins: scaled.rewardCoins,
          rewardGems: scaled.rewardGems,
        },
      };
      const nextFilament = state.filament - order.filamentCost;
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `-${order.filamentCost}g`,
        '#38bdf8',
      );
      const updated: GameState = {
        ...state,
        filament: nextFilament,
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        filament: nextFilament,
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      // Immediately wake any auto-hopper paused on full storage
      get().processAutoHoppers();
      return true;
    },

    collectMachine: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return { status: 'none' };
      const cell = state.grid[row][col];
      if (!cell || !cell.job || getMachineStatus(cell) !== 'ready') {
        return { status: 'none' };
      }

      const job = cell.job;
      let nextCoins = state.coins;
      let nextGems = state.gems;
      let nextFilament = state.filament;
      let feedback: { text: string; color: string };

      if (job.kind === 'recycle') {
        const spaceLeft = state.maxFilament - state.filament;
        if (spaceLeft <= 0) {
          const pendingFeedback = queueFeedback(
            state.pendingFeedback,
            row,
            col,
            'Storage Full!',
            '#f87171',
          );
          set({ pendingFeedback });
          return { status: 'storage_full', text: 'Storage Full!', color: '#f87171' };
        }
        const rawGain = job.rewardFilament ?? getRecyclerLevelConfig(cell.level).yieldFilament;
        const actualGain = Math.min(rawGain, spaceLeft);
        nextFilament = state.filament + actualGain;
        feedback = {
          text: actualGain < rawGain ? `+${actualGain}g (Full)` : `+${actualGain}g`,
          color: actualGain < rawGain ? '#fbbf24' : '#38bdf8',
        };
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
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        feedback.text,
        feedback.color,
      );
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      return { status: 'collected', ...feedback };
    },

    processAutoHoppers: (now = Date.now()) => {
      const state = get();
      let changed = false;
      let nextFilament = state.filament;
      let nextGrid: GridCell[][] | null = null;
      let nextFeedback = state.pendingFeedback;

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = state.grid[r][c];
          if (!cell || cell.type !== 'recycler' || !cell.autoHopper) continue;

          const status = getMachineStatus(cell, now);
          if (status === 'ready' && cell.job) {
            const spaceLeft = state.maxFilament - nextFilament;
            if (spaceLeft <= 0) {
              // Storage full: pause cleanly at 100% until space frees up
              continue;
            }
            const rawGain = cell.job.rewardFilament ?? getRecyclerLevelConfig(cell.level).yieldFilament;
            const actualGain = Math.min(rawGain, spaceLeft);
            nextFilament += actualGain;

            if (!nextGrid) nextGrid = cloneGrid(state.grid);
            const lvlCfg = getRecyclerLevelConfig(cell.level);
            // If storage still has room after collecting, immediately start the next cycle
            const nextJob: ActiveJob | null =
              nextFilament < state.maxFilament
                ? {
                    kind: 'recycle',
                    startedAt: now,
                    durationMs: lvlCfg.cycleDurationMs,
                    rewardFilament: lvlCfg.yieldFilament,
                  }
                : null;
            nextGrid[r][c] = {
              ...cell,
              job: nextJob,
            };
            nextFeedback = queueFeedback(
              nextFeedback,
              r,
              c,
              `+${actualGain}g`,
              actualGain < rawGain ? '#fbbf24' : '#22d3ee',
            );
            changed = true;
          } else if (status === 'idle' && nextFilament < state.maxFilament) {
            if (!nextGrid) nextGrid = cloneGrid(state.grid);
            const lvlCfg = getRecyclerLevelConfig(cell.level);
            nextGrid[r][c] = {
              ...cell,
              job: {
                kind: 'recycle',
                startedAt: now,
                durationMs: lvlCfg.cycleDurationMs,
                rewardFilament: lvlCfg.yieldFilament,
              },
            };
            changed = true;
          }
        }
      }

      if (!changed || !nextGrid) return false;

      const updated: GameState = {
        ...state,
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback: nextFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        filament: nextFilament,
        grid: nextGrid,
        pendingFeedback: nextFeedback,
        lastSavedAt: savedAt,
      });
      return true;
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
      if (!cell) {
        if (state.selectedMachineCoords) {
          get().closeInspector();
        }
        return { action: 'none' };
      }

      const status = getMachineStatus(cell);

      if (status === 'ready') {
        const res = get().collectMachine(row, col);
        if (res.status === 'storage_full') {
          get().selectMachine(row, col, 'upgrade');
          return {
            action: 'storage_full',
            feedback: { text: res.text ?? 'Storage Full!', color: res.color ?? '#f87171' },
          };
        }
        if (res.status === 'collected') {
          // If it's an auto-hopper recycler, let it restart immediately on collect too
          if (cell.type === 'recycler' && cell.autoHopper) {
            get().processAutoHoppers();
          }
          return {
            action: 'collected',
            feedback: { text: res.text ?? '', color: res.color ?? '#38bdf8' },
          };
        }
      }

      if (status === 'working') {
        get().selectMachine(row, col, cell.type === 'printer' ? 'upgrade' : 'upgrade');
        return { action: 'busy' };
      }

      if (cell.type === 'recycler') {
        const ok = get().startRecycler(row, col);
        get().selectMachine(row, col, 'upgrade');
        return ok ? { action: 'started_recycle' } : { action: 'selected_machine' };
      }

      get().selectMachine(row, col, 'orders');
      return { action: 'selected_machine' };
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
