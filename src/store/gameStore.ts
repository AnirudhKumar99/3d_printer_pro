import { create } from 'zustand';
import {
  AUTO_HOPPER_COST_GEMS,
  CONTRACT_SKIP_COOLDOWN_MS,
  CONTRACT_SLOT_COUNT,
  CONTRACT_TEMPLATES,
  GRID_COLS,
  GRID_ROWS,
  MACHINES,
  MAX_MACHINE_LEVEL,
  ORDER_IDS,
  PRINT_ORDER_MAP,
  SELL_FILAMENT_BUNDLE,
  STARTING_STATE,
  STORAGE_KEY,
  clampMachineLevel,
  createEmptyInventory,
  getMaxFilament,
  getNextUpgradeCost,
  getOrderStatsForLevel,
  getRackUpgradeCost,
  getRecyclerLevelConfig,
  type ContractRequirement,
  type FinishedInventory,
  type MachineType,
  type OrderId,
} from '../config/gameConfig';

export interface ActiveJob {
  kind: 'recycle' | 'print';
  orderId?: OrderId;
  startedAt: number;
  durationMs: number;
  rewardFilament?: number;
  /** Instant Quality Tip Coins awarded when collecting a finished print from an upgraded printer */
  tipCoins?: number;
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

export interface CustomerContract {
  id: string;
  templateId: string;
  customer: string;
  items: ContractRequirement[];
  rewardCoins: number;
  rewardGems: number;
  createdAt: number;
}

export type ContractSlot =
  | { kind: 'active'; contract: CustomerContract }
  | { kind: 'cooldown'; readyAt: number; durationMs: number };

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
  finishedInventory: FinishedInventory;
  activeContracts: ContractSlot[];
  grid: GridCell[][];
  nextMachineNum: number;
  savedAt: number;
}

export interface GameActions {
  setBuildMode: (mode: MachineType | null) => void;
  selectMachine: (row: number, col: number, tab?: InspectorTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  closeInspector: () => void;
  /** Enter Move Mode for relocating an existing machine to any empty tile */
  startMoveMode: (row: number, col: number) => void;
  cancelMoveMode: () => void;
  moveMachine: (toRow: number, toCol: number) => boolean;
  /** Deliver a ready customer contract from finishedInventory */
  deliverContract: (slotIndex: number) => boolean;
  /** Skip an unwanted contract and put that slot on a 15s cooldown */
  skipContract: (slotIndex: number) => boolean;
  /** Spawn new contracts for any cooldown slots whose timer has elapsed */
  processContractCooldowns: (now?: number) => boolean;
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
  /** Advance all automated recyclers */
  processAutoHoppers: (now?: number) => boolean;
  /** Main tile tap handler used by the Phaser layer */
  handleTileTap: (row: number, col: number) => {
    action:
      | 'none'
      | 'placed'
      | 'moved'
      | 'started_recycle'
      | 'collected'
      | 'storage_full'
      | 'selected_machine'
      | 'busy'
      | 'error';
    feedback?: { text: string; color: string };
  };
  consumeFeedback: (id: number) => void;
  saveGame: () => void;
  resetGame: () => void;
}

export interface GameState {
  coins: number;
  gems: number;
  filament: number;
  rackLevel: number;
  maxFilament: number;
  finishedInventory: FinishedInventory;
  activeContracts: ContractSlot[];
  grid: GridCell[][];
  nextMachineNum: number;
  buildMode: MachineType | null;
  movingMachineCoords: { row: number; col: number } | null;
  selectedMachineCoords: { row: number; col: number } | null;
  inspectorTab: InspectorTab;
  pendingFeedback: FloatingFeedback[];
  lastSavedAt: number;
}

export type GameStore = GameState & GameActions;

let feedbackSeq = 1;
let contractSeq = 1;

function pickContractTemplate(excludeIds: Set<string>): CustomerContract {
  const pool = CONTRACT_TEMPLATES.filter((t) => !excludeIds.has(t.id));
  const source = pool.length > 0 ? pool : CONTRACT_TEMPLATES;
  const tpl = source[Math.floor(Math.random() * source.length)];
  return {
    id: `c_${Date.now()}_${contractSeq++}`,
    templateId: tpl.id,
    customer: tpl.customer,
    items: tpl.items.map((i) => ({ ...i })),
    rewardCoins: tpl.rewardCoins,
    rewardGems: tpl.rewardGems,
    createdAt: Date.now(),
  };
}

function createInitialContracts(): ContractSlot[] {
  // Seed the board with 3 distinct starter-friendly customer contracts
  const starterIds = ['desk_setup', 'plant_mom', 'gadget_reviewer'];
  return starterIds.map((tplId) => {
    const tpl = CONTRACT_TEMPLATES.find((t) => t.id === tplId) ?? CONTRACT_TEMPLATES[0];
    return {
      kind: 'active',
      contract: {
        id: `c_${Date.now()}_${contractSeq++}`,
        templateId: tpl.id,
        customer: tpl.customer,
        items: tpl.items.map((i) => ({ ...i })),
        rewardCoins: tpl.rewardCoins,
        rewardGems: tpl.rewardGems,
        createdAt: Date.now(),
      },
    };
  });
}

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
    finishedInventory: createEmptyInventory(),
    activeContracts: createInitialContracts(),
    grid,
    nextMachineNum,
    buildMode: null,
    movingMachineCoords: null,
    selectedMachineCoords: null,
    inspectorTab: 'orders',
    lastSavedAt: Date.now(),
  };
}

function isValidCoord(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
}

function isOrderId(value: unknown): value is OrderId {
  return typeof value === 'string' && ORDER_IDS.includes(value as OrderId);
}

function migrateInventory(raw: unknown): FinishedInventory {
  const inv = createEmptyInventory();
  if (!raw || typeof raw !== 'object') return inv;
  const candidate = raw as Record<string, unknown>;
  for (const id of ORDER_IDS) {
    const val = candidate[id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      inv[id] = Math.max(0, Math.floor(val));
    }
  }
  return inv;
}

function migrateContracts(raw: unknown): ContractSlot[] {
  if (!Array.isArray(raw) || raw.length !== CONTRACT_SLOT_COUNT) {
    return createInitialContracts();
  }
  const result: ContractSlot[] = [];
  const usedIds = new Set<string>();

  for (const slot of raw) {
    if (!slot || typeof slot !== 'object') {
      result.push({ kind: 'active', contract: pickContractTemplate(usedIds) });
      continue;
    }
    const candidate = slot as Partial<ContractSlot> & {
      contract?: Partial<CustomerContract>;
      readyAt?: number;
      durationMs?: number;
    };
    if (
      candidate.kind === 'cooldown' &&
      typeof candidate.readyAt === 'number' &&
      Number.isFinite(candidate.readyAt)
    ) {
      result.push({
        kind: 'cooldown',
        readyAt: candidate.readyAt,
        durationMs:
          typeof candidate.durationMs === 'number' && candidate.durationMs > 0
            ? candidate.durationMs
            : CONTRACT_SKIP_COOLDOWN_MS,
      });
      continue;
    }
    if (
      candidate.kind === 'active' &&
      candidate.contract &&
      typeof candidate.contract.id === 'string' &&
      typeof candidate.contract.customer === 'string' &&
      Array.isArray(candidate.contract.items) &&
      candidate.contract.items.length > 0 &&
      typeof candidate.contract.rewardCoins === 'number' &&
      typeof candidate.contract.rewardGems === 'number'
    ) {
      const validItems: ContractRequirement[] = [];
      for (const it of candidate.contract.items) {
        if (it && isOrderId(it.orderId) && typeof it.qty === 'number' && it.qty > 0) {
          validItems.push({ orderId: it.orderId, qty: Math.floor(it.qty) });
        }
      }
      if (validItems.length > 0) {
        const tplId = typeof candidate.contract.templateId === 'string' ? candidate.contract.templateId : '';
        usedIds.add(tplId);
        result.push({
          kind: 'active',
          contract: {
            id: candidate.contract.id,
            templateId: tplId,
            customer: candidate.contract.customer,
            items: validItems,
            rewardCoins: Math.max(0, Math.floor(candidate.contract.rewardCoins)),
            rewardGems: Math.max(0, Math.floor(candidate.contract.rewardGems)),
            createdAt:
              typeof candidate.contract.createdAt === 'number'
                ? candidate.contract.createdAt
                : Date.now(),
          },
        });
        continue;
      }
    }
    const fresh = pickContractTemplate(usedIds);
    usedIds.add(fresh.templateId);
    result.push({ kind: 'active', contract: fresh });
  }
  return result;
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
            orderId: isOrderId(j.orderId) ? j.orderId : j.kind === 'print' ? 'cable_clip' : undefined,
            startedAt: j.startedAt,
            durationMs: Math.max(500, j.durationMs),
            rewardFilament: typeof j.rewardFilament === 'number' ? j.rewardFilament : undefined,
            tipCoins: typeof j.tipCoins === 'number' ? j.tipCoins : undefined,
          };
        }
      }

      migrated[r][c] = {
        id: candidate.id,
        type: candidate.type,
        row: r,
        col: c,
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
      finishedInventory: migrateInventory(parsed.finishedInventory),
      activeContracts: migrateContracts(parsed.activeContracts),
      grid: migratedGrid,
      nextMachineNum: Math.max(1, Math.floor(parsed.nextMachineNum)),
      buildMode: null,
      movingMachineCoords: null,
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
      finishedInventory: state.finishedInventory,
      activeContracts: state.activeContracts,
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

export function canDeliverContract(contract: CustomerContract, inventory: FinishedInventory): boolean {
  return contract.items.every((req) => (inventory[req.orderId] ?? 0) >= req.qty);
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

function getOtherActiveTemplateIds(contracts: ContractSlot[], excludeIndex: number): Set<string> {
  const ids = new Set<string>();
  contracts.forEach((slot, idx) => {
    if (idx !== excludeIndex && slot.kind === 'active') {
      ids.add(slot.contract.templateId);
    }
  });
  return ids;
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
          movingMachineCoords: null,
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
        movingMachineCoords: null,
      });
    },

    setInspectorTab: (tab) => {
      set({ inspectorTab: tab });
    },

    closeInspector: () => {
      set({ selectedMachineCoords: null });
    },

    startMoveMode: (row, col) => {
      if (!isValidCoord(row, col)) return;
      if (!get().grid[row][col]) return;
      set({
        movingMachineCoords: { row, col },
        selectedMachineCoords: null,
        buildMode: null,
      });
    },

    cancelMoveMode: () => {
      set({ movingMachineCoords: null });
    },

    moveMachine: (toRow, toCol) => {
      const state = get();
      const from = state.movingMachineCoords;
      if (!from || !isValidCoord(toRow, toCol)) return false;
      if (state.grid[toRow][toCol] !== null) return false;
      const entity = state.grid[from.row][from.col];
      if (!entity) {
        set({ movingMachineCoords: null });
        return false;
      }

      const nextGrid = cloneGrid(state.grid);
      nextGrid[from.row][from.col] = null;
      // Preserve 100% of machine state (id, type, level, autoHopper, active/ready job)
      nextGrid[toRow][toCol] = {
        ...entity,
        row: toRow,
        col: toCol,
      };
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        toRow,
        toCol,
        'Moved!',
        '#67e8f9',
      );
      const updated: GameState = {
        ...state,
        grid: nextGrid,
        movingMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        grid: nextGrid,
        movingMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      return true;
    },

    deliverContract: (slotIndex) => {
      const state = get();
      const slot = state.activeContracts[slotIndex];
      if (!slot || slot.kind !== 'active') return false;
      const contract = slot.contract;
      if (!canDeliverContract(contract, state.finishedInventory)) return false;

      const nextInventory: FinishedInventory = { ...state.finishedInventory };
      for (const req of contract.items) {
        nextInventory[req.orderId] = Math.max(0, nextInventory[req.orderId] - req.qty);
      }

      const nextCoins = state.coins + contract.rewardCoins;
      const nextGems = state.gems + contract.rewardGems;
      const exclude = getOtherActiveTemplateIds(state.activeContracts, slotIndex);
      exclude.add(contract.templateId);
      const nextContracts = state.activeContracts.map((s, idx) =>
        idx === slotIndex
          ? ({ kind: 'active', contract: pickContractTemplate(exclude) } as ContractSlot)
          : s,
      );

      const updated: GameState = {
        ...state,
        coins: nextCoins,
        gems: nextGems,
        finishedInventory: nextInventory,
        activeContracts: nextContracts,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        gems: nextGems,
        finishedInventory: nextInventory,
        activeContracts: nextContracts,
        lastSavedAt: savedAt,
      });
      return true;
    },

    skipContract: (slotIndex) => {
      const state = get();
      const slot = state.activeContracts[slotIndex];
      if (!slot || slot.kind !== 'active') return false;

      const readyAt = Date.now() + CONTRACT_SKIP_COOLDOWN_MS;
      const nextContracts = state.activeContracts.map((s, idx) =>
        idx === slotIndex
          ? ({
              kind: 'cooldown',
              readyAt,
              durationMs: CONTRACT_SKIP_COOLDOWN_MS,
            } as ContractSlot)
          : s,
      );
      const updated: GameState = {
        ...state,
        activeContracts: nextContracts,
      };
      const savedAt = writePersistedState(updated);
      set({
        activeContracts: nextContracts,
        lastSavedAt: savedAt,
      });
      return true;
    },

    processContractCooldowns: (now = Date.now()) => {
      const state = get();
      let changed = false;
      const exclude = new Set<string>();
      for (const s of state.activeContracts) {
        if (s.kind === 'active') exclude.add(s.contract.templateId);
      }

      const nextContracts = state.activeContracts.map((slot) => {
        if (slot.kind === 'cooldown' && now >= slot.readyAt) {
          changed = true;
          const fresh = pickContractTemplate(exclude);
          exclude.add(fresh.templateId);
          return { kind: 'active', contract: fresh } as ContractSlot;
        }
        return slot;
      });

      if (!changed) return false;
      const updated: GameState = {
        ...state,
        activeContracts: nextContracts,
      };
      const savedAt = writePersistedState(updated);
      set({
        activeContracts: nextContracts,
        lastSavedAt: savedAt,
      });
      return true;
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
          tipCoins: scaled.tipCoins,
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
      let nextFilament = state.filament;
      let nextInventory = state.finishedInventory;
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
        // Printer completes into Finished Goods Inventory (+ optional Quality Tip coins on Lv.2+)
        const orderId: OrderId = job.orderId && isOrderId(job.orderId) ? job.orderId : 'cable_clip';
        const orderCfg = PRINT_ORDER_MAP[orderId];
        nextInventory = {
          ...state.finishedInventory,
          [orderId]: (state.finishedInventory[orderId] ?? 0) + 1,
        };
        const tipCoins = job.tipCoins ?? 0;
        if (tipCoins > 0) {
          nextCoins += tipCoins;
          feedback = {
            text: `+1 ${orderCfg.name} (+${tipCoins}c Tip)`,
            color: '#fbbf24',
          };
        } else {
          feedback = {
            text: `+1 ${orderCfg.name}`,
            color: orderCfg.accentColor,
          };
        }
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
        filament: nextFilament,
        finishedInventory: nextInventory,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        filament: nextFilament,
        finishedInventory: nextInventory,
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
            if (spaceLeft <= 0) continue;

            const rawGain = cell.job.rewardFilament ?? getRecyclerLevelConfig(cell.level).yieldFilament;
            const actualGain = Math.min(rawGain, spaceLeft);
            nextFilament += actualGain;

            if (!nextGrid) nextGrid = cloneGrid(state.grid);
            const lvlCfg = getRecyclerLevelConfig(cell.level);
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

      // Move Mode takes priority over normal interactions
      if (state.movingMachineCoords) {
        const from = state.movingMachineCoords;
        if (from.row === row && from.col === col) {
          get().cancelMoveMode();
          return { action: 'none' };
        }
        if (state.grid[row][col] === null) {
          const ok = get().moveMachine(row, col);
          return ok ? { action: 'moved' } : { action: 'error' };
        }
        return { action: 'error' };
      }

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
        get().selectMachine(row, col, 'upgrade');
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
