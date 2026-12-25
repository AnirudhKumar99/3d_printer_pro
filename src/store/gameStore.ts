import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import {
  CORE_TUTORIAL_STEPS,
  TUTORIAL_COMPLETION_BONUS_XP,
  getCoreTutorialStepIndex,
  isContextualTipId,
  type ContextualTipId,
  type CoreTutorialStepId,
} from '../config/tutorialConfig';
import {
  SEASON_1_BEAT_MAP,
  isStoryBeatId,
  type StoryBeatId,
} from '../config/storyConfig';
import {
  CUSTOMER_PERSONAS,
  CUSTOMER_PERSONA_LIST,
  getOrderFlavorTags,
  isCharacterId,
  isPersonaEligible,
  matchLegacyCustomerId,
  pickPersonaDeliveryReaction,
  pickPersonaFlavorLine,
  type CharacterId,
  type CustomerPersona,
  type PortraitMood,
} from '../config/customerPersonas';
import {
  CONTRACT_SKIP_COOLDOWN_MS,
  CONTRACT_SLOT_COUNT,
  CONTRACT_TEMPLATES,
  CUSTOM_BLUEPRINT_IDS,
  CUSTOM_BLUEPRINT_MAP,
  GRID_COLS,
  GRID_ROWS,
  GUARANTEED_SAFE_EXTRUSIONS,
  GUARANTEED_SAFE_PRINTS,
  LEGACY_V1_GRID_SIZE,
  LEVEL_MILESTONES,
  MACHINES,
  MATERIAL_META,
  MAX_CAD_STATION_LEVEL,
  MAX_MACHINE_LEVEL,
  MAX_RECYCLER_TECH_LEVEL,
  ORDER_IDS,
  PETG_UNLOCK_COST_GEMS,
  PETG_UNLOCK_MIN_LEVEL,
  PRINT_ORDER_MAP,
  SAVE_VERSION,
  STARTING_STATE,
  STORAGE_KEY,
  STORAGE_TIERS,
  XP_REWARDS,
  buildCenteredSquareTiles,
  clampCadStationLevel,
  clampMachineLevel,
  clampRecyclerTechLevel,
  clampStorageTier,
  createEmptyCustomBlueprints,
  createEmptyFilament,
  createEmptyInventory,
  getCadStationLevelConfig,
  getContractXpReward,
  getFilamentSellQuote,
  getMachineBuildCost,
  getMaxPowerForLevel,
  getMaxStorageForTier,
  getNextCadUpgradeCost,
  getNextPrinterUpgradeCost,
  getNextRecyclerTechCost,
  getNextStorageTier,
  getNextTileUnlockCost,
  getOrderStatsForLevel,
  getPrinterFailRate,
  getPrinterLevelConfig,
  getRecyclerCycleMsForTech,
  getRecyclerFailRate,
  getRecyclerTechConfig,
  getRequiredLevelForPower,
  getUsedPower,
  getUsedStorage,
  getXpForNextLevel,
  isFrontierTile,
  isTileUnlocked,
  parseTileKey,
  tileHasClutter,
  tileKey,
  type ContractOrderKind,
  type ContractRequirement,
  type CustomBlueprintId,
  type CustomBlueprintsStock,
  type FilamentMaterial,
  type FilamentStock,
  type FinishedInventory,
  type MachineType,
  type OrderId,
} from '../config/gameConfig';

export interface ActiveJob {
  kind: 'recycle' | 'print' | 'cad';
  material?: FilamentMaterial;
  orderId?: OrderId;
  blueprintId?: CustomBlueprintId;
  /** Optimized Mesh multiplier carried from CAD station into custom 3D prints */
  meshFailMultiplier?: number;
  startedAt: number;
  durationMs: number;
  rewardSpools?: number;
  tipCoins?: number;
  /** Rolled exactly once when the timer finishes; persisted so reloads never re-roll */
  outcome?: 'success' | 'failed';
}

export interface MachineEntity {
  id: string;
  type: MachineType;
  row: number;
  col: number;
  /** Individual upgrade level used by 3D Printers (1..5) and CAD Stations (1..3); omitted on Recyclers */
  level?: number;
  /** Bad-luck protection: if true, the next run on this machine cannot fail */
  lastRunFailed?: boolean;
  job: ActiveJob | null;
}

export interface CustomerContract {
  id: string;
  templateId: string;
  customerId: CharacterId;
  customer: string;
  items: ContractRequirement[];
  rewardCoins: number;
  rewardGems: number;
  orderKind?: ContractOrderKind;
  isStarterOrder?: boolean;
  flavorText: string;
  createdAt: number;
}

export interface DeliveredOrderReaction {
  contract: CustomerContract;
  reactionText: string;
  reactionMood: Exclude<PortraitMood, 'neutral'>;
  expiresAt: number;
}

export type ContractSlot =
  | { kind: 'active'; contract: CustomerContract }
  | { kind: 'cooldown'; readyAt: number; durationMs: number };

export type GridCell = MachineEntity | null;

export type MachineStatus = 'idle' | 'working' | 'ready' | 'failed';

export type InspectorTab = 'orders' | 'upgrade';

export type StorageModalTab = 'filaments' | 'prints';

export type AppPhase = 'loading' | 'title' | 'intro_storyboard' | 'playing';

export interface FloatingFeedback {
  id: number;
  row: number;
  col: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface PersistedGameState {
  version: number;
  saveVersion: number;
  facilityTier: number;
  unlockedTiles: string[];
  level: number;
  xp: number;
  coins: number;
  gems: number;
  filament: FilamentStock;
  storageTier: number;
  maxStorage: number;
  recyclerTechLevel: number;
  petgUnlocked: boolean;
  totalExtrusions: number;
  totalPrints: number;
  finishedInventory: FinishedInventory;
  customBlueprints: CustomBlueprintsStock;
  activeContracts: ContractSlot[];
  grid: GridCell[][];
  nextMachineNum: number;
  tutorialStepIndex: number;
  tutorialCompleted: boolean;
  tutorialDismissed: boolean;
  tutorialRewardClaimed: boolean;
  seenTips: ContextualTipId[];
  introSeen: boolean;
  seenStoryBeats: StoryBeatId[];
  expoTrophyEarned: boolean;
  savedAt: number;
}

export type TileUnlockReward =
  | { kind: 'coins'; coins: number }
  | { kind: 'spool'; material: FilamentMaterial }
  | { kind: 'none' };

export interface TileUnlockResult {
  success: boolean;
  reward?: TileUnlockReward;
}

export interface LevelUpNotification {
  level: number;
  bonusCoins: number;
  bonusGems: number;
  milestone?: string;
  timestamp: number;
}

export interface CollectResult {
  status: 'collected' | 'cleared_failure' | 'storage_full' | 'none';
  collected?: boolean;
  reason?: 'storage_full';
  needed?: number;
  text?: string;
  color?: string;
}

export interface GameActions {
  setBuildMode: (mode: MachineType | null) => void;
  setDraggingMaterial: (material: FilamentMaterial | null) => void;
  openStorageModal: (tab?: StorageModalTab) => void;
  closeStorageModal: () => void;
  setStorageModalTab: (tab: StorageModalTab) => void;
  toggleBuildCatalog: () => void;
  closeBuildCatalog: () => void;
  selectMachine: (row: number, col: number, tab?: InspectorTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  closeInspector: () => void;
  startMoveMode: (row: number, col: number) => void;
  cancelMoveMode: () => void;
  moveMachine: (toRow: number, toCol: number) => boolean;
  deliverContract: (slotIndex: number) => boolean;
  clearDeliveredReaction: (slotIndex: number) => void;
  skipContract: (slotIndex: number) => boolean;
  processContractCooldowns: (now?: number) => boolean;
  upgradeStorage: () => boolean;
  upgradeRecyclerTech: () => boolean;
  unlockPetg: () => boolean;
  /** Select a frontier tile to show the confirmation popover */
  selectFrontierTile: (row: number, col: number, screenX: number, screenY: number) => void;
  closeFrontierConfirm: () => void;
  /** Unlock an adjacent orthogonal frontier tile in the 9x9 Home Garage */
  unlockTile: (row: number, col: number) => TileUnlockResult;
  addXp: (amount: number) => void;
  dismissLevelUp: () => void;
  advanceTutorialStep: (expectedStepId: CoreTutorialStepId) => void;
  skipTutorial: () => void;
  setTutorialDismissed: (dismissed: boolean) => void;
  triggerContextualTip: (tipId: ContextualTipId) => void;
  dismissActiveTip: () => void;
  replayTutorial: () => void;
  finishLoading: () => void;
  enterFromTitle: () => void;
  completeIntroStoryboard: () => void;
  triggerStoryBeat: (id: StoryBeatId) => void;
  completeStoryBeat: (id: StoryBeatId) => void;
  openStoryJournal: () => void;
  closeStoryJournal: () => void;
  openStoryReplay: (id: 'intro' | StoryBeatId) => void;
  closeStoryReplay: () => void;
  upgradeMachine: (row: number, col: number) => boolean;
  sellFilament: (material?: FilamentMaterial, amount?: number) => boolean;
  /** Quick-sell 1 finished print for lower Coins than Customer Orders */
  sellFinishedPrint: (orderId: OrderId) => boolean;
  placeMachine: (row: number, col: number) => boolean;
  startRecycler: (row: number, col: number, material?: FilamentMaterial, silent?: boolean) => boolean;
  startPrintOrder: (row: number, col: number, orderId: OrderId) => boolean;
  startCadJob: (row: number, col: number, blueprintId: CustomBlueprintId) => boolean;
  collectMachine: (row: number, col: number) => CollectResult;
  collectMachineById: (machineId: string) => CollectResult;
  resolveCompletedJobs: (now?: number) => boolean;
  handleTileTap: (row: number, col: number) => {
    action:
      | 'none'
      | 'placed'
      | 'moved'
      | 'started_recycle'
      | 'collected'
      | 'cleared_failure'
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
  saveVersion: number;
  facilityTier: number;
  unlockedTiles: string[];
  level: number;
  xp: number;
  recentLevelUp: LevelUpNotification | null;
  coins: number;
  gems: number;
  filament: FilamentStock;
  storageTier: number;
  maxStorage: number;
  recyclerTechLevel: number;
  petgUnlocked: boolean;
  totalExtrusions: number;
  totalPrints: number;
  finishedInventory: FinishedInventory;
  customBlueprints: CustomBlueprintsStock;
  activeContracts: ContractSlot[];
  grid: GridCell[][];
  nextMachineNum: number;
  buildMode: MachineType | null;
  buildCatalogOpen: boolean;
  storageModalOpen: boolean;
  storageModalTab: StorageModalTab;
  draggingMaterial: FilamentMaterial | null;
  movingMachineCoords: { row: number; col: number } | null;
  selectedMachineCoords: { row: number; col: number } | null;
  frontierConfirmTile: { row: number; col: number; screenX: number; screenY: number } | null;
  inspectorTab: InspectorTab;
  storagePulseAt: number;
  tutorialStepIndex: number;
  tutorialCompleted: boolean;
  tutorialDismissed: boolean;
  tutorialRewardClaimed: boolean;
  seenTips: ContextualTipId[];
  activeTipId: ContextualTipId | null;
  appPhase: AppPhase;
  introSeen: boolean;
  seenStoryBeats: StoryBeatId[];
  expoTrophyEarned: boolean;
  activeStoryId: StoryBeatId | null;
  storyQueue: StoryBeatId[];
  storyReplayId: 'intro' | StoryBeatId | null;
  storyJournalOpen: boolean;
  deliveredReactions: Record<number, DeliveredOrderReaction>;
  pendingFeedback: FloatingFeedback[];
  lastSavedAt: number;
}

const LEVEL_STORY_BEAT_MAP: Record<number, StoryBeatId> = {
  2: 'level_2',
  3: 'level_3',
  4: 'level_4',
  5: 'level_5',
  7: 'level_7',
  9: 'level_9',
  10: 'level_10_finale',
};

function triggerStoryBeatsForLevelGain(
  prevLevel: number,
  nextLevel: number,
  triggerStoryBeat: (id: StoryBeatId) => void,
): void {
  if (nextLevel <= prevLevel) return;
  for (let lvl = prevLevel + 1; lvl <= nextLevel; lvl++) {
    const beatId = LEVEL_STORY_BEAT_MAP[lvl];
    if (beatId) {
      triggerStoryBeat(beatId);
    }
  }
}

export type GameStore = GameState & GameActions;

let feedbackSeq = 1;
let contractSeq = 1;

function hasCadWorkstation(grid: GridCell[][]): boolean {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c]?.type === 'cad_workstation') return true;
    }
  }
  return false;
}

function countMachinesOfType(grid: GridCell[][], type: MachineType): number {
  let count = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c]?.type === type) count += 1;
    }
  }
  return count;
}

function pickWeightedPersona(
  playerLevel: number,
  cadPlaced: boolean,
  activeCustomerIds: Set<CharacterId>,
): CustomerPersona {
  const eligible = CUSTOMER_PERSONA_LIST.filter((p) =>
    isPersonaEligible(p, playerLevel, cadPlaced),
  );
  const candidates = eligible.length > 0 ? eligible : [CUSTOMER_PERSONAS.bea];
  const weights = candidates.map((p) => {
    const onRailFactor = activeCustomerIds.has(p.id) ? 0.25 : 1.0;
    return Math.max(0.05, p.spawnWeight * onRailFactor);
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

function scoreTemplateForPersona(
  tpl: (typeof CONTRACT_TEMPLATES)[number],
  persona: CustomerPersona,
): number {
  const kind = tpl.orderKind ?? 'standard';
  const affinity = persona.orderAffinity;
  let score = 0.35;

  if (affinity.orderKinds.includes(kind)) {
    score += 3.0;
  }

  for (const req of tpl.items) {
    if (req.orderId && affinity.preferredOrderIds.includes(req.orderId)) {
      score += 3.0;
    }
    if (req.blueprintId && affinity.preferredBlueprintIds?.includes(req.blueprintId)) {
      score += 3.2;
    }
    const mat: FilamentMaterial = req.orderId
      ? PRINT_ORDER_MAP[req.orderId]?.material ?? 'pla'
      : req.blueprintId === 'stl_enclosure' || req.blueprintId === 'stl_drone_pod'
        ? 'petg'
        : 'pla';
    if (affinity.preferredMaterials.includes(mat)) {
      score += 1.4;
    }
  }

  const totalQty = tpl.items.reduce((s, r) => s + r.qty, 0);
  const isBundle = tpl.items.length > 1 || totalQty >= 2;
  if (affinity.preferBundle !== undefined) {
    if (affinity.preferBundle === isBundle) score += 2.0;
  }

  return score;
}

function pickContractTemplate(
  excludeIds: Set<string>,
  petgUnlocked: boolean,
  cadPlaced = false,
  playerLevel = 1,
  activeCustomerIds: Set<CharacterId> = new Set(),
): CustomerContract {
  const eligible = CONTRACT_TEMPLATES.filter(
    (t) => (petgUnlocked || !t.requiresPetg) && (cadPlaced || !t.requiresCad),
  );
  const nonDup = eligible.filter((t) => !excludeIds.has(t.id));
  const pool = nonDup.length > 0 ? nonDup : eligible;

  const persona = pickWeightedPersona(playerLevel, cadPlaced, activeCustomerIds);

  // Weight eligible templates by the chosen persona's affinity + new-tier boosts
  const weights = pool.map((tpl) => {
    let w = scoreTemplateForPersona(tpl, persona);
    if (petgUnlocked && tpl.requiresPetg) w *= 1.35;
    if (cadPlaced && tpl.requiresCad) w *= 1.4;
    return Math.max(0.1, w);
  });
  const totalW = weights.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * totalW;
  let tpl = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      tpl = pool[i];
      break;
    }
  }

  const items = tpl.items.map((i) => ({ ...i }));
  const mult = persona.orderAffinity.rewardMultiplier ?? 1;
  const rewardCoins =
    mult === 1 ? tpl.rewardCoins : Math.max(10, Math.round((tpl.rewardCoins * mult) / 5) * 5);
  const flavorTags = getOrderFlavorTags(tpl.orderKind, items, PRINT_ORDER_MAP);
  const flavorText = pickPersonaFlavorLine(persona.id, flavorTags);

  return {
    id: `c_${Date.now()}_${contractSeq++}`,
    templateId: tpl.id,
    customerId: persona.id,
    customer: persona.name,
    items,
    rewardCoins,
    rewardGems: tpl.rewardGems,
    orderKind: tpl.orderKind,
    flavorText,
    createdAt: Date.now(),
  };
}

function createStarterCableClipContract(): CustomerContract {
  return {
    id: 'starter_cable_clip_order',
    templateId: 'starter_cable_clip',
    customerId: 'gus',
    customer: CUSTOMER_PERSONAS.gus.name,
    items: [{ orderId: 'cable_clip', qty: 1 }],
    rewardCoins: 25,
    rewardGems: 0,
    isStarterOrder: true,
    flavorText: 'Quick test print!',
    createdAt: Date.now(),
  };
}

function isSingleCableClipContract(contract: CustomerContract): boolean {
  return (
    contract.items.length === 1 &&
    contract.items[0]?.orderId === 'cable_clip' &&
    contract.items[0]?.qty === 1
  );
}

function ensureStarterCableClipSlot(
  slots: ContractSlot[],
  allowAnyDeliverable: boolean,
  inventory: FinishedInventory,
  customBlueprints: CustomBlueprintsStock,
): ContractSlot[] {
  const hasCableClipOrder = slots.some(
    (s) =>
      s.kind === 'active' &&
      (s.contract.isStarterOrder || isSingleCableClipContract(s.contract)),
  );
  if (hasCableClipOrder) return slots;

  if (allowAnyDeliverable) {
    const hasDeliverable = slots.some(
      (s) => s.kind === 'active' && canDeliverContract(s.contract, inventory, customBlueprints),
    );
    if (hasDeliverable) return slots;
  }

  const replaceIdx = slots.findIndex(
    (s) =>
      s.kind === 'cooldown' ||
      (s.kind === 'active' && !canDeliverContract(s.contract, inventory, customBlueprints)),
  );
  const targetIdx = replaceIdx >= 0 ? replaceIdx : 0;
  return slots.map((s, idx) =>
    idx === targetIdx ? ({ kind: 'active', contract: createStarterCableClipContract() } as ContractSlot) : s,
  );
}

function createInitialContracts(): ContractSlot[] {
  const starters: Array<{ tplId: string; customerId: CharacterId; flavor: string }> = [
    { tplId: 'plant_mom', customerId: 'bea', flavor: 'Blender lid died again.' },
    { tplId: 'gadget_reviewer', customerId: 'nora', flavor: 'Before robotics finals!' },
  ];
  const slots: ContractSlot[] = [
    { kind: 'active', contract: createStarterCableClipContract() },
  ];
  for (const entry of starters) {
    const tpl = CONTRACT_TEMPLATES.find((t) => t.id === entry.tplId) ?? CONTRACT_TEMPLATES[0];
    slots.push({
      kind: 'active',
      contract: {
        id: `c_${Date.now()}_${contractSeq++}`,
        templateId: tpl.id,
        customerId: entry.customerId,
        customer: CUSTOMER_PERSONAS[entry.customerId].name,
        items: tpl.items.map((i) => ({ ...i })),
        rewardCoins: tpl.rewardCoins,
        rewardGems: tpl.rewardGems,
        flavorText: entry.flavor,
        createdAt: Date.now(),
      },
    });
  }
  return slots;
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
    grid[p.row][p.col] =
      p.type === 'printer'
        ? {
            id: `m_${nextMachineNum++}`,
            type: p.type,
            row: p.row,
            col: p.col,
            level: 1,
            job: null,
          }
        : {
            id: `m_${nextMachineNum++}`,
            type: p.type,
            row: p.row,
            col: p.col,
            job: null,
          };
  }
  const storageTier = STARTING_STATE.storageTier;
  return {
    saveVersion: SAVE_VERSION,
    facilityTier: STARTING_STATE.facilityTier,
    unlockedTiles: [...STARTING_STATE.unlockedTiles],
    level: 1,
    xp: 0,
    recentLevelUp: null,
    coins: STARTING_STATE.coins,
    gems: STARTING_STATE.gems,
    filament: { ...STARTING_STATE.filament },
    storageTier,
    maxStorage: getMaxStorageForTier(storageTier),
    recyclerTechLevel: STARTING_STATE.recyclerTechLevel,
    petgUnlocked: STARTING_STATE.petgUnlocked,
    totalExtrusions: 0,
    totalPrints: 0,
    finishedInventory: createEmptyInventory(),
    customBlueprints: createEmptyCustomBlueprints(),
    activeContracts: createInitialContracts(),
    grid,
    nextMachineNum,
    buildMode: null,
    buildCatalogOpen: false,
    storageModalOpen: false,
    storageModalTab: 'filaments',
    draggingMaterial: null,
    movingMachineCoords: null,
    selectedMachineCoords: null,
    frontierConfirmTile: null,
    inspectorTab: 'orders',
    storagePulseAt: 0,
    tutorialStepIndex: 0,
    tutorialCompleted: false,
    tutorialDismissed: false,
    tutorialRewardClaimed: false,
    seenTips: [],
    activeTipId: null,
    appPhase: 'loading',
    introSeen: false,
    seenStoryBeats: [],
    expoTrophyEarned: false,
    activeStoryId: null,
    storyQueue: [],
    storyReplayId: null,
    storyJournalOpen: false,
    deliveredReactions: {},
    lastSavedAt: Date.now(),
  };
}

function isValidCoord(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
}

function isOrderId(value: unknown): value is OrderId {
  return typeof value === 'string' && ORDER_IDS.includes(value as OrderId);
}

function isCustomBlueprintId(value: unknown): value is CustomBlueprintId {
  return typeof value === 'string' && CUSTOM_BLUEPRINT_IDS.includes(value as CustomBlueprintId);
}

function isFilamentMaterial(value: unknown): value is FilamentMaterial {
  return value === 'pla' || value === 'petg';
}

function migrateFilament(raw: unknown, saveVersion: number): FilamentStock {
  // v1-v2 saves stored filament in grams; convert to discrete spools via Math.ceil(grams / 20)
  const convert = (val: number): number => {
    const safe = Math.max(0, Math.floor(val));
    if (safe <= 0) return 0;
    return saveVersion < 3 ? Math.ceil(safe / 20) : safe;
  };
  // Legacy Sprint 1-3 saves stored filament as a single number -> move into filament.pla
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { pla: convert(raw), petg: 0 };
  }
  const stock = createEmptyFilament();
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.pla === 'number' && Number.isFinite(obj.pla)) {
      stock.pla = convert(obj.pla);
    }
    if (typeof obj.petg === 'number' && Number.isFinite(obj.petg)) {
      stock.petg = convert(obj.petg);
    }
  }
  return stock;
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

function migrateCustomBlueprints(raw: unknown): CustomBlueprintsStock {
  const stock = createEmptyCustomBlueprints();
  if (!raw || typeof raw !== 'object') return stock;
  const candidate = raw as Record<string, unknown>;
  for (const id of CUSTOM_BLUEPRINT_IDS) {
    const entry = candidate[id];
    if (entry && typeof entry === 'object') {
      const e = entry as { count?: unknown; meshMultipliers?: unknown };
      const count = typeof e.count === 'number' && Number.isFinite(e.count) ? Math.max(0, Math.floor(e.count)) : 0;
      const mults = Array.isArray(e.meshMultipliers)
        ? e.meshMultipliers.filter((m): m is number => typeof m === 'number' && Number.isFinite(m) && m > 0)
        : [];
      while (mults.length < count) mults.push(1.0);
      stock[id] = { count, meshMultipliers: mults.slice(0, count).sort((a, b) => a - b) };
    }
  }
  return stock;
}

function migrateContracts(
  raw: unknown,
  petgUnlocked: boolean,
  cadPlaced = false,
  playerLevel = 1,
): ContractSlot[] {
  if (!Array.isArray(raw) || raw.length !== CONTRACT_SLOT_COUNT) {
    return createInitialContracts();
  }
  const result: ContractSlot[] = [];
  const usedIds = new Set<string>();
  const activeCustomers = new Set<CharacterId>();

  for (const slot of raw) {
    if (!slot || typeof slot !== 'object') {
      const fresh = pickContractTemplate(usedIds, petgUnlocked, cadPlaced, playerLevel, activeCustomers);
      usedIds.add(fresh.templateId);
      activeCustomers.add(fresh.customerId);
      result.push({ kind: 'active', contract: fresh });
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
        if (it && typeof it.qty === 'number' && it.qty > 0) {
          if (isCustomBlueprintId(it.blueprintId)) {
            validItems.push({ blueprintId: it.blueprintId, qty: Math.floor(it.qty) });
          } else if (isOrderId(it.orderId)) {
            validItems.push({ orderId: it.orderId, qty: Math.floor(it.qty) });
          }
        }
      }
      if (validItems.length > 0) {
        const tplId = typeof candidate.contract.templateId === 'string' ? candidate.contract.templateId : '';
        usedIds.add(tplId);
        const tplMeta = CONTRACT_TEMPLATES.find((t) => t.id === tplId);
        const orderKind = candidate.contract.orderKind ?? tplMeta?.orderKind;
        const hasPersonaId = isCharacterId(candidate.contract.customerId);
        const customerId: CharacterId = hasPersonaId
          ? candidate.contract.customerId!
          : matchLegacyCustomerId(candidate.contract.customer, playerLevel, cadPlaced);
        activeCustomers.add(customerId);
        const flavorText =
          typeof candidate.contract.flavorText === 'string' && candidate.contract.flavorText.trim().length > 0
            ? candidate.contract.flavorText
            : pickPersonaFlavorLine(
                customerId,
                getOrderFlavorTags(orderKind, validItems, PRINT_ORDER_MAP),
              );
        result.push({
          kind: 'active',
          contract: {
            id: candidate.contract.id,
            templateId: tplId,
            customerId,
            customer:
              hasPersonaId && candidate.contract.customer
                ? candidate.contract.customer
                : CUSTOMER_PERSONAS[customerId].name,
            items: validItems,
            rewardCoins: Math.max(0, Math.floor(candidate.contract.rewardCoins)),
            rewardGems: Math.max(0, Math.floor(candidate.contract.rewardGems)),
            orderKind,
            isStarterOrder: Boolean(candidate.contract.isStarterOrder),
            flavorText,
            createdAt:
              typeof candidate.contract.createdAt === 'number'
                ? candidate.contract.createdAt
                : Date.now(),
          },
        });
        continue;
      }
    }
    const fresh = pickContractTemplate(usedIds, petgUnlocked, cadPlaced, playerLevel, activeCustomers);
    usedIds.add(fresh.templateId);
    activeCustomers.add(fresh.customerId);
    result.push({ kind: 'active', contract: fresh });
  }
  return result;
}

function migrateGrid(rawGrid: unknown, saveVersion: number): GridCell[][] | null {
  if (!Array.isArray(rawGrid)) return null;
  const migrated = createEmptyGrid();

  // v1 saves used a 5x5 grid; shift by (+2, +2) to center inside the 9x9 Home Garage
  const isLegacy5x5 = saveVersion < 2 && rawGrid.length === LEGACY_V1_GRID_SIZE;
  const expectedLen = isLegacy5x5 ? LEGACY_V1_GRID_SIZE : GRID_ROWS;
  if (rawGrid.length !== expectedLen) return null;
  const offset = isLegacy5x5 ? Math.floor((GRID_ROWS - LEGACY_V1_GRID_SIZE) / 2) : 0;

  for (let r = 0; r < rawGrid.length; r++) {
    const rawRow = rawGrid[r];
    if (!Array.isArray(rawRow) || rawRow.length !== expectedLen) return null;
    for (let c = 0; c < rawRow.length; c++) {
      const cell = rawRow[c];
      if (cell === null || cell === undefined) {
        continue;
      }
      if (typeof cell !== 'object') return null;
      const candidate = cell as Partial<MachineEntity>;
      if (
        typeof candidate.id !== 'string' ||
        (candidate.type !== 'recycler' &&
          candidate.type !== 'printer' &&
          candidate.type !== 'cad_workstation')
      ) {
        return null;
      }

      const destR = r + offset;
      const destC = c + offset;
      if (!isValidCoord(destR, destC)) continue;

      let safeJob: ActiveJob | null = null;
      if (candidate.job && typeof candidate.job === 'object') {
        const j = candidate.job as Partial<ActiveJob>;
        if (
          (j.kind === 'recycle' || j.kind === 'print' || j.kind === 'cad') &&
          typeof j.startedAt === 'number' &&
          Number.isFinite(j.startedAt) &&
          typeof j.durationMs === 'number' &&
          Number.isFinite(j.durationMs)
        ) {
          const legacyJob = j as Partial<ActiveJob> & { rewardFilament?: number };
          let migratedSpools: number | undefined;
          if (typeof legacyJob.rewardSpools === 'number' && Number.isFinite(legacyJob.rewardSpools)) {
            migratedSpools = Math.max(1, Math.floor(legacyJob.rewardSpools));
          } else if (
            typeof legacyJob.rewardFilament === 'number' &&
            Number.isFinite(legacyJob.rewardFilament)
          ) {
            migratedSpools = Math.max(1, Math.ceil(legacyJob.rewardFilament / 20));
          }
          safeJob = {
            kind: j.kind,
            material: isFilamentMaterial(j.material) ? j.material : 'pla',
            orderId: isOrderId(j.orderId) ? j.orderId : j.kind === 'print' ? 'cable_clip' : undefined,
            blueprintId: isCustomBlueprintId(j.blueprintId)
              ? j.blueprintId
              : j.kind === 'cad'
                ? 'stl_bracket'
                : undefined,
            meshFailMultiplier:
              typeof j.meshFailMultiplier === 'number' && Number.isFinite(j.meshFailMultiplier)
                ? j.meshFailMultiplier
                : undefined,
            startedAt: j.startedAt,
            durationMs: Math.max(500, j.durationMs),
            rewardSpools: j.kind === 'recycle' ? 1 : migratedSpools,
            tipCoins: typeof j.tipCoins === 'number' ? j.tipCoins : undefined,
            outcome: j.outcome === 'success' || j.outcome === 'failed' ? j.outcome : undefined,
          };
        }
      }

      migrated[destR][destC] =
        candidate.type === 'printer'
          ? {
              id: candidate.id,
              type: candidate.type,
              row: destR,
              col: destC,
              level: clampMachineLevel(candidate.level),
              lastRunFailed: Boolean(candidate.lastRunFailed),
              job: safeJob,
            }
          : candidate.type === 'cad_workstation'
            ? {
                id: candidate.id,
                type: candidate.type,
                row: destR,
                col: destC,
                level: clampCadStationLevel(candidate.level),
                job: safeJob,
              }
            : {
                id: candidate.id,
                type: candidate.type,
                row: destR,
                col: destC,
                lastRunFailed: Boolean(candidate.lastRunFailed),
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
    const parsed = JSON.parse(raw) as
      | (Partial<PersistedGameState> & {
          filament?: unknown;
          version?: number;
          saveVersion?: number;
          unlockedGridSize?: number;
        })
      | null;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialState();
    }
    const detectedSaveVersion =
      typeof parsed.saveVersion === 'number' && Number.isFinite(parsed.saveVersion)
        ? parsed.saveVersion
        : typeof parsed.version === 'number' && Number.isFinite(parsed.version)
          ? parsed.version
          : 0;
    if (detectedSaveVersion < 1 || detectedSaveVersion > SAVE_VERSION) {
      return createInitialState();
    }
    if (
      typeof parsed.coins !== 'number' ||
      typeof parsed.gems !== 'number' ||
      typeof parsed.nextMachineNum !== 'number'
    ) {
      return createInitialState();
    }

    const migratedGrid = migrateGrid(parsed.grid, detectedSaveVersion);
    if (!migratedGrid) return createInitialState();

    const migratedFilament = migrateFilament(parsed.filament, detectedSaveVersion);
    const migratedInventory = migrateInventory(parsed.finishedInventory);
    const currentTotalItems = getUsedStorage(migratedFilament, migratedInventory);

    let storageTier: number;
    let maxStorage: number;
    if (detectedSaveVersion < 3) {
      // Safe v3 migration: grant enough headroom so existing items always fit comfortably
      maxStorage = Math.max(15, currentTotalItems + 5);
      // Match the highest tier <= maxStorage (or 0 if below next upgrade) so upgrades only expand
      storageTier = 0;
      for (const tierCfg of STORAGE_TIERS) {
        if (tierCfg.slots <= maxStorage) {
          storageTier = tierCfg.tier;
        }
      }
    } else {
      storageTier = clampStorageTier(parsed.storageTier);
      const tierSlots = getMaxStorageForTier(storageTier);
      maxStorage =
        typeof parsed.maxStorage === 'number' && Number.isFinite(parsed.maxStorage)
          ? Math.max(tierSlots, Math.floor(parsed.maxStorage))
          : tierSlots;
    }

    const petgUnlocked = Boolean(parsed.petgUnlocked);
    const facilityTier =
      typeof parsed.facilityTier === 'number' && Number.isFinite(parsed.facilityTier)
        ? Math.max(1, Math.floor(parsed.facilityTier))
        : 1;

    let unlockedTiles: string[];
    if (detectedSaveVersion < 4) {
      const legacySize =
        detectedSaveVersion < 2
          ? 5
          : parsed.unlockedGridSize === 9
            ? 9
            : parsed.unlockedGridSize === 7
              ? 7
              : 5;
      const set = new Set<string>(buildCenteredSquareTiles(legacySize, GRID_ROWS));
      // Defensive: ensure every existing machine tile stays unlocked
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (migratedGrid[r][c]) {
            set.add(tileKey(r, c));
          }
        }
      }
      unlockedTiles = Array.from(set);
    } else {
      const rawTiles = (parsed as Partial<PersistedGameState>).unlockedTiles;
      const set = new Set<string>();
      if (Array.isArray(rawTiles)) {
        for (const k of rawTiles) {
          if (typeof k === 'string') {
            const p = parseTileKey(k, GRID_ROWS);
            if (p) set.add(tileKey(p.row, p.col));
          }
        }
      }
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (migratedGrid[r][c]) {
            set.add(tileKey(r, c));
          }
        }
      }
      unlockedTiles = set.size > 0 ? Array.from(set) : [...STARTING_STATE.unlockedTiles];
    }

    const level =
      typeof parsed.level === 'number' && Number.isFinite(parsed.level)
        ? Math.max(1, Math.floor(parsed.level))
        : 1;
    const totalExtrusions =
      typeof parsed.totalExtrusions === 'number' && Number.isFinite(parsed.totalExtrusions)
        ? Math.max(0, Math.floor(parsed.totalExtrusions))
        : 0;
    const totalPrints =
      typeof parsed.totalPrints === 'number' && Number.isFinite(parsed.totalPrints)
        ? Math.max(0, Math.floor(parsed.totalPrints))
        : 0;
    const coins = Math.max(0, Math.floor(parsed.coins));
    const gems = Math.max(0, Math.floor(parsed.gems));

    // Safe v6 migration: returning players with existing progress skip the Day-1 tutorial
    let tutorialStepIndex = 0;
    let tutorialCompleted = false;
    let tutorialDismissed = false;
    let tutorialRewardClaimed = false;
    let seenTips: ContextualTipId[] = [];
    if (detectedSaveVersion < 6) {
      const hasProgress =
        level > 1 ||
        unlockedTiles.length > STARTING_STATE.unlockedTiles.length ||
        totalExtrusions > 0 ||
        totalPrints > 0 ||
        coins !== STARTING_STATE.coins ||
        gems > 0;
      if (hasProgress) {
        tutorialStepIndex = CORE_TUTORIAL_STEPS.length;
        tutorialCompleted = true;
        tutorialDismissed = true;
        tutorialRewardClaimed = true;
      }
    } else {
      const raw = parsed as Partial<PersistedGameState>;
      tutorialStepIndex =
        typeof raw.tutorialStepIndex === 'number' && Number.isFinite(raw.tutorialStepIndex)
          ? Math.max(0, Math.min(CORE_TUTORIAL_STEPS.length, Math.floor(raw.tutorialStepIndex)))
          : 0;
      tutorialCompleted = Boolean(raw.tutorialCompleted);
      tutorialDismissed = Boolean(raw.tutorialDismissed);
      tutorialRewardClaimed = Boolean(raw.tutorialRewardClaimed) || tutorialCompleted;
      if (Array.isArray(raw.seenTips)) {
        seenTips = raw.seenTips.filter(isContextualTipId);
      }
    }

    let introSeen = false;
    let seenStoryBeats: StoryBeatId[] = [];
    let expoTrophyEarned = false;
    if (detectedSaveVersion < 8) {
      const hasProgress =
        tutorialCompleted ||
        level > 1 ||
        unlockedTiles.length > STARTING_STATE.unlockedTiles.length ||
        totalExtrusions > 0 ||
        totalPrints > 0 ||
        coins !== STARTING_STATE.coins ||
        gems > 0;
      introSeen = hasProgress;
    } else {
      const raw = parsed as Partial<PersistedGameState>;
      introSeen = Boolean(raw.introSeen);
      if (Array.isArray(raw.seenStoryBeats)) {
        seenStoryBeats = raw.seenStoryBeats.filter(isStoryBeatId);
      }
      expoTrophyEarned = Boolean(raw.expoTrophyEarned);
    }

    return {
      saveVersion: SAVE_VERSION,
      facilityTier,
      unlockedTiles,
      level,
      xp:
        typeof parsed.xp === 'number' && Number.isFinite(parsed.xp)
          ? Math.max(0, Math.floor(parsed.xp))
          : 0,
      recentLevelUp: null,
      coins,
      gems,
      filament: migratedFilament,
      storageTier,
      maxStorage,
      recyclerTechLevel: clampRecyclerTechLevel(parsed.recyclerTechLevel),
      petgUnlocked,
      totalExtrusions,
      totalPrints,
      finishedInventory: migratedInventory,
      customBlueprints: migrateCustomBlueprints(
        (parsed as Partial<PersistedGameState>).customBlueprints,
      ),
      activeContracts: migrateContracts(
        parsed.activeContracts,
        petgUnlocked,
        hasCadWorkstation(migratedGrid),
        level,
      ),
      grid: migratedGrid,
      nextMachineNum: Math.max(1, Math.floor(parsed.nextMachineNum)),
      buildMode: null,
      buildCatalogOpen: false,
      storageModalOpen: false,
      storageModalTab: 'filaments',
      draggingMaterial: null,
      movingMachineCoords: null,
      selectedMachineCoords: null,
      frontierConfirmTile: null,
      inspectorTab: 'orders',
      storagePulseAt: 0,
      tutorialStepIndex,
      tutorialCompleted,
      tutorialDismissed,
      tutorialRewardClaimed,
      seenTips,
      activeTipId: null,
      appPhase: 'loading',
      introSeen,
      seenStoryBeats,
      expoTrophyEarned,
      activeStoryId: null,
      storyQueue: [],
      storyReplayId: null,
      storyJournalOpen: false,
      deliveredReactions: {},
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
      version: SAVE_VERSION,
      saveVersion: SAVE_VERSION,
      facilityTier: state.facilityTier,
      unlockedTiles: state.unlockedTiles,
      level: state.level,
      xp: state.xp,
      coins: state.coins,
      gems: state.gems,
      filament: state.filament,
      storageTier: state.storageTier,
      maxStorage: state.maxStorage,
      recyclerTechLevel: state.recyclerTechLevel,
      petgUnlocked: state.petgUnlocked,
      totalExtrusions: state.totalExtrusions,
      totalPrints: state.totalPrints,
      finishedInventory: state.finishedInventory,
      customBlueprints: state.customBlueprints,
      activeContracts: state.activeContracts,
      grid: state.grid,
      nextMachineNum: state.nextMachineNum,
      tutorialStepIndex: state.tutorialStepIndex,
      tutorialCompleted: state.tutorialCompleted,
      tutorialDismissed: state.tutorialDismissed,
      tutorialRewardClaimed: state.tutorialRewardClaimed,
      seenTips: state.seenTips,
      introSeen: state.introSeen,
      seenStoryBeats: state.seenStoryBeats,
      expoTrophyEarned: state.expoTrophyEarned,
      savedAt,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
  return savedAt;
}

/** Pure XP rollover calculation awarding +50*newLevel Coins and +2 Gems per level gained */
function applyXpGain(
  currentLevel: number,
  currentXp: number,
  gain: number,
): {
  nextLevel: number;
  nextXp: number;
  bonusCoins: number;
  bonusGems: number;
  levelUp: LevelUpNotification | null;
} {
  let nextLevel = Math.max(1, Math.floor(currentLevel));
  let nextXp = Math.max(0, Math.floor(currentXp)) + Math.max(0, Math.floor(gain));
  let bonusCoins = 0;
  let bonusGems = 0;
  let levelsGained = 0;

  while (nextXp >= getXpForNextLevel(nextLevel)) {
    nextXp -= getXpForNextLevel(nextLevel);
    nextLevel += 1;
    levelsGained += 1;
    bonusCoins += 50 * nextLevel;
    bonusGems += 2;
  }

  const levelUp: LevelUpNotification | null =
    levelsGained > 0
      ? {
          level: nextLevel,
          bonusCoins,
          bonusGems,
          milestone: LEVEL_MILESTONES[nextLevel],
          timestamp: Date.now(),
        }
      : null;

  return { nextLevel, nextXp, bonusCoins, bonusGems, levelUp };
}

/** Direct timestamp readiness check — never relies on a cached status flag */
export function isJobComplete(job: ActiveJob | null, now = Date.now()): boolean {
  if (!job) return false;
  return now >= job.startedAt + job.durationMs;
}

export function getMachineStatus(machine: MachineEntity, now = Date.now()): MachineStatus {
  if (!machine.job) return 'idle';
  if (!isJobComplete(machine.job, now)) return 'working';
  return machine.job.outcome === 'failed' ? 'failed' : 'ready';
}

export function getJobProgress(job: ActiveJob, now = Date.now()): number {
  if (job.durationMs <= 0) return 1;
  return Math.max(0, Math.min(1, (now - job.startedAt) / job.durationMs));
}

export function getJobRemainingMs(job: ActiveJob, now = Date.now()): number {
  return Math.max(0, job.startedAt + job.durationMs - now);
}

export function canDeliverContract(
  contract: CustomerContract,
  inventory: FinishedInventory,
  customBlueprints?: CustomBlueprintsStock,
): boolean {
  return contract.items.every((req) => {
    if (req.blueprintId) {
      return (customBlueprints?.[req.blueprintId]?.count ?? 0) >= req.qty;
    }
    if (req.orderId) {
      return (inventory[req.orderId] ?? 0) >= req.qty;
    }
    return false;
  });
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

function getOtherActiveCustomerIds(
  contracts: ContractSlot[],
  excludeIndex: number,
): Set<CharacterId> {
  const ids = new Set<CharacterId>();
  contracts.forEach((slot, idx) => {
    if (idx !== excludeIndex && slot.kind === 'active') {
      ids.add(slot.contract.customerId);
    }
  });
  return ids;
}

function findMachineById(grid: GridCell[][], machineId: string): MachineEntity | null {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (cell && cell.id === machineId) return cell;
    }
  }
  return null;
}

export const useGameStore = create<GameStore>((set, get) => {
  const initial = typeof window !== 'undefined' ? loadPersistedState() : createInitialState();

  return {
    ...initial,
    pendingFeedback: [],

    setBuildMode: (mode) => {
      set((state) => {
        if (mode !== null) {
          const cfg = MACHINES[mode];
          const usedPower = getUsedPower(state.grid);
          const maxPower = getMaxPowerForLevel(state.level);
          if (state.coins < cfg.costCoins || usedPower + cfg.powerDraw > maxPower) {
            soundEngine.play('errorBuzz');
            if (usedPower + cfg.powerDraw > maxPower) {
              window.setTimeout(() => get().triggerContextualTip('power_cap'), 0);
            }
            return { buildMode: null };
          }
        }
        return {
          buildMode: state.buildMode === mode ? null : mode,
          buildCatalogOpen: false,
          storageModalOpen: false,
          draggingMaterial: null,
          movingMachineCoords: null,
          selectedMachineCoords: null,
          frontierConfirmTile: null,
        };
      });
    },

    openStorageModal: (tab) => {
      set((state) => ({
        storageModalOpen: true,
        storageModalTab: tab ?? state.storageModalTab,
        buildCatalogOpen: false,
        frontierConfirmTile: null,
      }));
    },

    closeStorageModal: () => {
      set({ storageModalOpen: false });
    },

    setStorageModalTab: (tab) => {
      set({ storageModalTab: tab });
    },

    toggleBuildCatalog: () => {
      set((state) => {
        const nextOpen = !state.buildCatalogOpen;
        return {
          buildCatalogOpen: nextOpen,
          ...(nextOpen
            ? {
                selectedMachineCoords: null,
                storageModalOpen: false,
                buildMode: null,
                movingMachineCoords: null,
                frontierConfirmTile: null,
              }
            : {}),
        };
      });
    },

    closeBuildCatalog: () => {
      set({ buildCatalogOpen: false });
    },

    setDraggingMaterial: (material) => {
      if (material === 'petg' && !get().petgUnlocked) return;
      set({
        draggingMaterial: material,
        ...(material
          ? {
              buildMode: null,
              buildCatalogOpen: false,
              movingMachineCoords: null,
              frontierConfirmTile: null,
            }
          : {}),
      });
    },

    selectMachine: (row, col, tab) => {
      if (!isValidCoord(row, col)) return;
      const cell = get().grid[row][col];
      if (!cell) return;
      const defaultTab: InspectorTab =
        tab ?? (cell.type === 'printer' && !cell.job ? 'orders' : 'upgrade');
      set({
        selectedMachineCoords: { row, col },
        inspectorTab: cell.type === 'recycler' ? 'upgrade' : defaultTab,
        buildMode: null,
        buildCatalogOpen: false,
        draggingMaterial: null,
        movingMachineCoords: null,
        frontierConfirmTile: null,
      });
      if (cell.type === 'printer' && !cell.job) {
        get().advanceTutorialStep('select_printer');
      }
    },

    setInspectorTab: (tab) => {
      set({ inspectorTab: tab });
    },

    closeInspector: () => {
      const state = get();
      const currentStep = CORE_TUTORIAL_STEPS[state.tutorialStepIndex];
      const dropBack =
        !state.tutorialCompleted && !state.tutorialDismissed && currentStep?.id === 'pick_recipe';
      const nextStepIdx = dropBack
        ? getCoreTutorialStepIndex('select_printer')
        : state.tutorialStepIndex;
      set({
        selectedMachineCoords: null,
        tutorialStepIndex: nextStepIdx,
      });
    },

    startMoveMode: (row, col) => {
      if (!isValidCoord(row, col)) return;
      if (!get().grid[row][col]) return;
      set({
        movingMachineCoords: { row, col },
        selectedMachineCoords: null,
        buildMode: null,
        draggingMaterial: null,
        frontierConfirmTile: null,
      });
    },

    cancelMoveMode: () => {
      set({ movingMachineCoords: null });
    },

    moveMachine: (toRow, toCol) => {
      const state = get();
      const from = state.movingMachineCoords;
      if (!from || !isValidCoord(toRow, toCol)) return false;
      if (!isTileUnlocked(toRow, toCol, state.unlockedTiles)) return false;
      if (state.grid[toRow][toCol] !== null) return false;
      const entity = state.grid[from.row][from.col];
      if (!entity) {
        set({ movingMachineCoords: null });
        return false;
      }

      const nextGrid = cloneGrid(state.grid);
      nextGrid[from.row][from.col] = null;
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
      if (!canDeliverContract(contract, state.finishedInventory, state.customBlueprints)) {
        return false;
      }

      const nextInventory: FinishedInventory = { ...state.finishedInventory };
      const nextBlueprints: CustomBlueprintsStock = { ...state.customBlueprints };
      for (const req of contract.items) {
        if (req.blueprintId) {
          const entry = nextBlueprints[req.blueprintId];
          const nextCount = Math.max(0, (entry?.count ?? 0) - req.qty);
          const nextMults = (entry?.meshMultipliers ?? []).slice(req.qty);
          nextBlueprints[req.blueprintId] = { count: nextCount, meshMultipliers: nextMults };
        } else if (req.orderId) {
          nextInventory[req.orderId] = Math.max(0, nextInventory[req.orderId] - req.qty);
        }
      }

      const isFinishingTutorial =
        !state.tutorialCompleted &&
        !state.tutorialDismissed &&
        !state.tutorialRewardClaimed &&
        CORE_TUTORIAL_STEPS[state.tutorialStepIndex]?.id === 'deliver_order';
      const xpGain =
        getContractXpReward(contract.items, contract.orderKind) +
        (isFinishingTutorial ? TUTORIAL_COMPLETION_BONUS_XP : 0);
      const xpRes = applyXpGain(state.level, state.xp, xpGain);
      const nextCoins = state.coins + contract.rewardCoins + xpRes.bonusCoins;
      const nextGems = state.gems + contract.rewardGems + xpRes.bonusGems;
      const nextRecentLevelUp = xpRes.levelUp ?? state.recentLevelUp;
      const nextRewardClaimed = state.tutorialRewardClaimed || isFinishingTutorial;
      const exclude = getOtherActiveTemplateIds(state.activeContracts, slotIndex);
      exclude.add(contract.templateId);
      const activeCustomers = getOtherActiveCustomerIds(state.activeContracts, slotIndex);
      activeCustomers.add(contract.customerId);
      const cadPlaced = hasCadWorkstation(state.grid);
      const nextContracts = state.activeContracts.map((s, idx) =>
        idx === slotIndex
          ? ({
              kind: 'active',
              contract: pickContractTemplate(
                exclude,
                state.petgUnlocked,
                cadPlaced,
                xpRes.nextLevel,
                activeCustomers,
              ),
            } as ContractSlot)
          : s,
      );
      const reaction = pickPersonaDeliveryReaction(contract.customerId);
      const nextDeliveredReactions: Record<number, DeliveredOrderReaction> = {
        ...state.deliveredReactions,
        [slotIndex]: {
          contract,
          reactionText: reaction.text,
          reactionMood: reaction.mood,
          expiresAt: Date.now() + 1050,
        },
      };

      const updated: GameState = {
        ...state,
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        finishedInventory: nextInventory,
        customBlueprints: nextBlueprints,
        activeContracts: nextContracts,
        tutorialRewardClaimed: nextRewardClaimed,
      };
      const savedAt = writePersistedState(updated);
      set({
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        finishedInventory: nextInventory,
        customBlueprints: nextBlueprints,
        activeContracts: nextContracts,
        deliveredReactions: nextDeliveredReactions,
        tutorialRewardClaimed: nextRewardClaimed,
        lastSavedAt: savedAt,
      });
      soundEngine.play('orderDeliver');
      const voicePitch = CUSTOMER_PERSONAS[contract.customerId]?.voicePitch ?? 1.0;
      soundEngine.play('dialogueBlip', { pitch: voicePitch, volume: 0.28 });
      get().advanceTutorialStep('deliver_order');
      if (contract.orderKind === 'stl_only' || contract.orderKind === 'custom_print') {
        get().triggerStoryBeat('first_custom_stl');
      }
      triggerStoryBeatsForLevelGain(state.level, xpRes.nextLevel, get().triggerStoryBeat);
      if (xpRes.nextLevel >= 5 && state.level < 5) {
        get().triggerContextualTip('cad_unlocked');
      } else if (
        get().tutorialCompleted &&
        get().unlockedTiles.length <= STARTING_STATE.unlockedTiles.length
      ) {
        get().triggerContextualTip('frontier_tile');
      }
      return true;
    },

    clearDeliveredReaction: (slotIndex) => {
      set((state) => {
        if (!state.deliveredReactions[slotIndex]) return state;
        const next = { ...state.deliveredReactions };
        delete next[slotIndex];
        return { deliveredReactions: next };
      });
    },

    skipContract: (slotIndex) => {
      const state = get();
      const slot = state.activeContracts[slotIndex];
      if (!slot || slot.kind !== 'active') return false;
      if (
        !state.tutorialCompleted &&
        !state.tutorialDismissed &&
        slot.contract.isStarterOrder
      ) {
        soundEngine.play('errorBuzz');
        return false;
      }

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
      const activeCustomers = new Set<CharacterId>();
      for (const s of state.activeContracts) {
        if (s.kind === 'active') {
          exclude.add(s.contract.templateId);
          activeCustomers.add(s.contract.customerId);
        }
      }

      const cadPlaced = hasCadWorkstation(state.grid);
      const nextContracts = state.activeContracts.map((slot) => {
        if (slot.kind === 'cooldown' && now >= slot.readyAt) {
          changed = true;
          const fresh = pickContractTemplate(
            exclude,
            state.petgUnlocked,
            cadPlaced,
            state.level,
            activeCustomers,
          );
          exclude.add(fresh.templateId);
          activeCustomers.add(fresh.customerId);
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

    upgradeStorage: () => {
      const state = get();
      const next = getNextStorageTier(state.storageTier);
      if (!next) return false;
      if (state.coins < next.costCoins || state.gems < next.costGems) return false;

      const nextTier = state.storageTier + 1;
      const nextMaxStorage = Math.max(next.toSlots, state.maxStorage + next.addedSlots);
      const nextCoins = state.coins - next.costCoins;
      const nextGems = state.gems - next.costGems;

      const updated: GameState = {
        ...state,
        coins: nextCoins,
        gems: nextGems,
        storageTier: nextTier,
        maxStorage: nextMaxStorage,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        gems: nextGems,
        storageTier: nextTier,
        maxStorage: nextMaxStorage,
        lastSavedAt: savedAt,
      });
      return true;
    },

    upgradeRecyclerTech: () => {
      const state = get();
      if (state.recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL) return false;
      const nextCfg = getRecyclerTechConfig(state.recyclerTechLevel + 1);
      if (state.level < nextCfg.minLevel) return false;
      const cost = getNextRecyclerTechCost(state.recyclerTechLevel);
      if (cost === null || state.coins < cost) return false;

      const nextTech = state.recyclerTechLevel + 1;
      const nextCoins = state.coins - cost;
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        recyclerTechLevel: nextTech,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        recyclerTechLevel: nextTech,
        lastSavedAt: savedAt,
      });
      return true;
    },

    unlockPetg: () => {
      const state = get();
      if (
        state.petgUnlocked ||
        state.level < PETG_UNLOCK_MIN_LEVEL ||
        state.gems < PETG_UNLOCK_COST_GEMS
      ) {
        return false;
      }
      const nextGems = state.gems - PETG_UNLOCK_COST_GEMS;
      const updated: GameState = {
        ...state,
        gems: nextGems,
        petgUnlocked: true,
      };
      const savedAt = writePersistedState(updated);
      set({
        gems: nextGems,
        petgUnlocked: true,
        lastSavedAt: savedAt,
      });
      return true;
    },

    selectFrontierTile: (row, col, screenX, screenY) => {
      const state = get();
      if (!isFrontierTile(row, col, state.unlockedTiles, GRID_ROWS)) {
        if (state.frontierConfirmTile) {
          set({ frontierConfirmTile: null });
        }
        return;
      }
      set({
        frontierConfirmTile: { row, col, screenX, screenY },
        selectedMachineCoords: null,
        buildCatalogOpen: false,
      });
      get().triggerContextualTip('frontier_tile');
    },

    closeFrontierConfirm: () => {
      if (get().frontierConfirmTile) {
        set({ frontierConfirmTile: null });
      }
    },

    unlockTile: (row, col) => {
      const state = get();
      if (!isFrontierTile(row, col, state.unlockedTiles, GRID_ROWS)) {
        return { success: false };
      }
      const cost = getNextTileUnlockCost(state.unlockedTiles.length);
      if (state.coins < cost.coins || state.gems < cost.gems) {
        const pendingFeedback = queueFeedback(
          state.pendingFeedback,
          row,
          col,
          state.coins < cost.coins ? `Need ${cost.coins}c!` : `Need ${cost.gems} Gems!`,
          '#f87171',
        );
        set({ pendingFeedback });
        soundEngine.play('errorBuzz');
        return { success: false };
      }

      const hadClutter = tileHasClutter(row, col);
      let nextCoins = state.coins - cost.coins;
      let nextGems = state.gems - cost.gems;
      let nextFilament = state.filament;
      let storagePulseAt = state.storagePulseAt;
      let feedbackText = 'Tile Cleared!';
      let feedbackColor = '#34d399';
      let reward: TileUnlockReward = { kind: 'none' };

      // Roll surprise discovery (cluttered tiles grant slightly better odds)
      const spoolChance = hadClutter ? 0.2 : 0.15;
      const coinThreshold = hadClutter ? 0.65 : 0.55;
      const roll = Math.random();

      if (roll < spoolChance) {
        const material: FilamentMaterial =
          state.petgUnlocked && Math.random() < 0.25 ? 'petg' : 'pla';
        const usedNow = getUsedStorage(state.filament, state.finishedInventory);
        if (usedNow + 1 <= state.maxStorage) {
          nextFilament = {
            ...state.filament,
            [material]: (state.filament[material] ?? 0) + 1,
          };
          reward = { kind: 'spool', material };
          feedbackText = `+1 ${MATERIAL_META[material].label} Spool Found!`;
          feedbackColor = MATERIAL_META[material].color;
        } else {
          // Barn full guard: auto-convert spool discovery into +15c so reward is never lost
          nextCoins += 15;
          storagePulseAt = Date.now();
          reward = { kind: 'coins', coins: 15 };
          feedbackText = '+15c Found! (Barn Full)';
          feedbackColor = '#fbbf24';
        }
      } else if (roll < coinThreshold) {
        const bonusCoins = hadClutter
          ? 10 + Math.floor(Math.random() * 13)
          : 8 + Math.floor(Math.random() * 13);
        nextCoins += bonusCoins;
        reward = { kind: 'coins', coins: bonusCoins };
        feedbackText = `+${bonusCoins}c Found!`;
        feedbackColor = '#fbbf24';
      }

      const xpRes = applyXpGain(state.level, state.xp, XP_REWARDS.tileUnlock);
      nextCoins += xpRes.bonusCoins;
      nextGems += xpRes.bonusGems;
      const nextRecentLevelUp = xpRes.levelUp ?? state.recentLevelUp;

      const nextUnlocked = [...state.unlockedTiles, tileKey(row, col)];
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        feedbackText,
        feedbackColor,
      );
      const updated: GameState = {
        ...state,
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        unlockedTiles: nextUnlocked,
        frontierConfirmTile: null,
        storagePulseAt,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        unlockedTiles: nextUnlocked,
        frontierConfirmTile: null,
        storagePulseAt,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      soundEngine.play('tileClear');
      if (reward.kind !== 'none') {
        soundEngine.play('lootFound');
      }
      triggerStoryBeatsForLevelGain(state.level, xpRes.nextLevel, get().triggerStoryBeat);
      if (xpRes.nextLevel >= 5 && state.level < 5) {
        get().triggerContextualTip('cad_unlocked');
      }
      return { success: true, reward };
    },

    addXp: (amount) => {
      if (amount <= 0) return;
      const state = get();
      const xpRes = applyXpGain(state.level, state.xp, amount);
      const nextCoins = state.coins + xpRes.bonusCoins;
      const nextGems = state.gems + xpRes.bonusGems;
      const nextRecentLevelUp = xpRes.levelUp ?? state.recentLevelUp;
      const updated: GameState = {
        ...state,
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
      };
      const savedAt = writePersistedState(updated);
      set({
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        lastSavedAt: savedAt,
      });
      triggerStoryBeatsForLevelGain(state.level, xpRes.nextLevel, get().triggerStoryBeat);
      if (xpRes.nextLevel >= 5 && state.level < 5) {
        get().triggerContextualTip('cad_unlocked');
      }
    },

    dismissLevelUp: () => {
      if (get().recentLevelUp) {
        set({ recentLevelUp: null });
      }
    },

    advanceTutorialStep: (expectedStepId) => {
      const state = get();
      if (state.tutorialCompleted || state.tutorialDismissed) return;
      const expectedIdx = getCoreTutorialStepIndex(expectedStepId);
      if (expectedIdx < 0) return;
      // Only advance when on this step (or gracefully skip forward if player jumped ahead)
      if (expectedIdx < state.tutorialStepIndex) return;

      const nextIndex = expectedIdx + 1;
      const completed = nextIndex >= CORE_TUTORIAL_STEPS.length;
      const nextStepId = CORE_TUTORIAL_STEPS[nextIndex]?.id;
      const nextContracts =
        nextStepId === 'deliver_order' && !state.tutorialRewardClaimed
          ? ensureStarterCableClipSlot(
              state.activeContracts,
              false,
              state.finishedInventory,
              state.customBlueprints,
            )
          : state.activeContracts;
      const updated: GameState = {
        ...state,
        tutorialStepIndex: nextIndex,
        tutorialCompleted: completed,
        activeContracts: nextContracts,
        activeTipId: null,
      };
      const savedAt = writePersistedState(updated);
      set({
        tutorialStepIndex: nextIndex,
        tutorialCompleted: completed,
        activeContracts: nextContracts,
        activeTipId: null,
        lastSavedAt: savedAt,
      });
      soundEngine.play('tutorialStep');
      if (completed) {
        const cur = get();
        if (cur.appPhase === 'playing' && cur.activeStoryId === null && cur.storyQueue.length > 0) {
          const [nextId, ...rest] = cur.storyQueue;
          set({ activeStoryId: nextId, storyQueue: rest });
        }
      }
    },

    skipTutorial: () => {
      const state = get();
      const updated: GameState = {
        ...state,
        tutorialCompleted: true,
        tutorialStepIndex: CORE_TUTORIAL_STEPS.length,
        activeTipId: null,
      };
      const savedAt = writePersistedState(updated);
      set({
        tutorialCompleted: true,
        tutorialStepIndex: CORE_TUTORIAL_STEPS.length,
        activeTipId: null,
        lastSavedAt: savedAt,
      });
      soundEngine.play('uiClick');
      const cur = get();
      if (cur.appPhase === 'playing' && cur.activeStoryId === null && cur.storyQueue.length > 0) {
        const [nextId, ...rest] = cur.storyQueue;
        set({ activeStoryId: nextId, storyQueue: rest });
      }
    },

    setTutorialDismissed: (dismissed) => {
      const state = get();
      const next = Boolean(dismissed);
      const updated: GameState = {
        ...state,
        tutorialDismissed: next,
        activeTipId: next ? null : state.activeTipId,
      };
      const savedAt = writePersistedState(updated);
      set({
        tutorialDismissed: next,
        activeTipId: next ? null : state.activeTipId,
        lastSavedAt: savedAt,
      });
      soundEngine.play('uiClick');
      if (next) {
        const cur = get();
        if (cur.appPhase === 'playing' && cur.activeStoryId === null && cur.storyQueue.length > 0) {
          const [nextId, ...rest] = cur.storyQueue;
          set({ activeStoryId: nextId, storyQueue: rest });
        }
      }
    },

    triggerContextualTip: (tipId) => {
      const state = get();
      if (state.appPhase !== 'playing') return;
      if (state.tutorialDismissed) return;
      if (!state.tutorialCompleted) return;
      if (state.activeStoryId !== null || state.storyQueue.length > 0) return;
      if (state.activeTipId !== null) return;
      if (state.seenTips.includes(tipId)) return;

      const nextSeen = [...state.seenTips, tipId];
      const updated: GameState = {
        ...state,
        seenTips: nextSeen,
        activeTipId: tipId,
      };
      const savedAt = writePersistedState(updated);
      set({
        seenTips: nextSeen,
        activeTipId: tipId,
        lastSavedAt: savedAt,
      });
    },

    finishLoading: () => {
      if (get().appPhase === 'loading') {
        set({ appPhase: 'title' });
      }
    },

    enterFromTitle: () => {
      const state = get();
      soundEngine.unlock();
      if (!state.introSeen) {
        soundEngine.play('panelFlip');
        set({ appPhase: 'intro_storyboard' });
        return;
      }
      soundEngine.play('uiClick');
      const shouldPromote =
        (state.tutorialCompleted || state.tutorialDismissed) &&
        state.activeStoryId === null &&
        state.storyQueue.length > 0;
      if (shouldPromote) {
        const [nextId, ...rest] = state.storyQueue;
        set({ appPhase: 'playing', activeStoryId: nextId, storyQueue: rest });
      } else {
        set({ appPhase: 'playing' });
      }
    },

    completeIntroStoryboard: () => {
      const state = get();
      const updated: GameState = {
        ...state,
        introSeen: true,
        appPhase: 'playing',
      };
      const savedAt = writePersistedState(updated);
      set({
        introSeen: true,
        appPhase: 'playing',
        lastSavedAt: savedAt,
      });
      soundEngine.play('uiClick');
    },

    triggerStoryBeat: (id) => {
      const state = get();
      if (state.seenStoryBeats.includes(id)) return;
      if (state.activeStoryId === id || state.storyQueue.includes(id)) return;

      const canShowNow =
        state.appPhase === 'playing' &&
        (state.tutorialCompleted || state.tutorialDismissed) &&
        state.activeStoryId === null &&
        state.storyReplayId === null;

      if (canShowNow) {
        set({ activeStoryId: id, activeTipId: null });
      } else {
        set({ storyQueue: [...state.storyQueue, id] });
      }
    },

    completeStoryBeat: (id) => {
      const state = get();
      const beat = SEASON_1_BEAT_MAP[id];
      const alreadySeen = state.seenStoryBeats.includes(id);
      const nextSeen = alreadySeen ? state.seenStoryBeats : [...state.seenStoryBeats, id];

      let nextCoins = state.coins;
      let nextGems = state.gems;
      let nextTrophy = state.expoTrophyEarned;

      if (!alreadySeen && beat) {
        if (beat.grantsExpoTrophy && !state.expoTrophyEarned) {
          nextCoins += beat.rewardCoins ?? 0;
          nextGems += beat.rewardGems ?? 0;
          nextTrophy = true;
          soundEngine.play('storyFinale');
        } else if (!beat.grantsExpoTrophy && ((beat.rewardCoins ?? 0) > 0 || (beat.rewardGems ?? 0) > 0)) {
          nextCoins += beat.rewardCoins ?? 0;
          nextGems += beat.rewardGems ?? 0;
        }
      }

      const [nextQueued, ...restQueue] = state.storyQueue;
      const canShowNext =
        state.appPhase === 'playing' &&
        (state.tutorialCompleted || state.tutorialDismissed) &&
        state.storyReplayId === null &&
        Boolean(nextQueued);

      const updated: GameState = {
        ...state,
        coins: nextCoins,
        gems: nextGems,
        seenStoryBeats: nextSeen,
        expoTrophyEarned: nextTrophy,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        gems: nextGems,
        seenStoryBeats: nextSeen,
        expoTrophyEarned: nextTrophy,
        activeStoryId: canShowNext ? nextQueued : null,
        storyQueue: canShowNext ? restQueue : state.storyQueue,
        lastSavedAt: savedAt,
      });
    },

    openStoryJournal: () => {
      set({
        storyJournalOpen: true,
        buildCatalogOpen: false,
        storageModalOpen: false,
        frontierConfirmTile: null,
      });
      soundEngine.play('uiClick');
    },

    closeStoryJournal: () => {
      set({ storyJournalOpen: false });
    },

    openStoryReplay: (id) => {
      set({
        storyReplayId: id,
        storyJournalOpen: false,
      });
      soundEngine.play('panelFlip');
    },

    closeStoryReplay: () => {
      set({ storyReplayId: null });
    },

    dismissActiveTip: () => {
      if (get().activeTipId === null) return;
      set({ activeTipId: null });
      soundEngine.play('uiClick');
    },

    replayTutorial: () => {
      const state = get();
      const nextContracts = ensureStarterCableClipSlot(
        state.activeContracts,
        state.tutorialRewardClaimed,
        state.finishedInventory,
        state.customBlueprints,
      );
      const updated: GameState = {
        ...state,
        tutorialStepIndex: 0,
        tutorialCompleted: false,
        tutorialDismissed: false,
        seenTips: [],
        activeTipId: null,
        activeContracts: nextContracts,
        buildCatalogOpen: false,
        storageModalOpen: false,
        selectedMachineCoords: null,
        frontierConfirmTile: null,
      };
      const savedAt = writePersistedState(updated);
      set({
        tutorialStepIndex: 0,
        tutorialCompleted: false,
        tutorialDismissed: false,
        seenTips: [],
        activeTipId: null,
        activeContracts: nextContracts,
        buildCatalogOpen: false,
        storageModalOpen: false,
        selectedMachineCoords: null,
        frontierConfirmTile: null,
        lastSavedAt: savedAt,
      });
      soundEngine.play('uiClick');
    },

    upgradeMachine: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || (cell.type !== 'printer' && cell.type !== 'cad_workstation')) return false;

      if (cell.type === 'cad_workstation') {
        const curLevel = clampCadStationLevel(cell.level);
        if (curLevel >= MAX_CAD_STATION_LEVEL) return false;
        const nextCfg = getCadStationLevelConfig(curLevel + 1);
        if (state.level < nextCfg.minLevel) return false;

        const cost = getNextCadUpgradeCost(curLevel);
        if (cost === null || state.coins < cost) return false;

        const nextLevel = curLevel + 1;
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
          '#22d3ee',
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
      }

      const curLevel = clampMachineLevel(cell.level);
      if (curLevel >= MAX_MACHINE_LEVEL) return false;
      const nextCfg = getPrinterLevelConfig(curLevel + 1);
      if (state.level < nextCfg.minLevel) return false;

      const cost = getNextPrinterUpgradeCost(curLevel);
      if (cost === null || state.coins < cost) return false;

      const nextLevel = curLevel + 1;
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
        '#fdba74',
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

    sellFilament: (material = 'pla', amount = 1) => {
      const state = get();
      const stockAmt = state.filament[material] ?? 0;
      const quote = getFilamentSellQuote(material, stockAmt, amount);
      if (quote.spools <= 0) return false;
      const nextCoins = state.coins + quote.coins;
      const nextFilament: FilamentStock = {
        ...state.filament,
        [material]: stockAmt - quote.spools,
      };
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
      return true;
    },

    sellFinishedPrint: (orderId) => {
      const state = get();
      const have = state.finishedInventory[orderId] ?? 0;
      const cfg = PRINT_ORDER_MAP[orderId];
      if (!cfg || have <= 0) return false;
      const nextCoins = state.coins + cfg.quickSellCoins;
      const nextInventory: FinishedInventory = {
        ...state.finishedInventory,
        [orderId]: have - 1,
      };
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        finishedInventory: nextInventory,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        finishedInventory: nextInventory,
        lastSavedAt: savedAt,
      });
      return true;
    },

    placeMachine: (row, col) => {
      const state = get();
      const mode = state.buildMode;
      if (!mode || !isValidCoord(row, col)) return false;
      if (!isTileUnlocked(row, col, state.unlockedTiles)) return false;
      if (state.grid[row][col] !== null) return false;
      const cfg = MACHINES[mode];
      if (cfg.minLevel && state.level < cfg.minLevel) {
        soundEngine.play('errorBuzz');
        set({ buildMode: null });
        return false;
      }
      const existingCount = countMachinesOfType(state.grid, mode);
      const buildCost = getMachineBuildCost(mode, existingCount);
      const usedPower = getUsedPower(state.grid);
      const maxPower = getMaxPowerForLevel(state.level);
      if (state.coins < buildCost) {
        soundEngine.play('errorBuzz');
        set({ buildMode: null });
        return false;
      }
      if (usedPower + cfg.powerDraw > maxPower) {
        const reqLevel = getRequiredLevelForPower(usedPower + cfg.powerDraw);
        const pendingFeedback = queueFeedback(
          state.pendingFeedback,
          row,
          col,
          `Needs Lv.${reqLevel} Power!`,
          '#fbbf24',
        );
        soundEngine.play('errorBuzz');
        set({ buildMode: null, pendingFeedback });
        get().triggerContextualTip('power_cap');
        return false;
      }

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] =
        mode === 'printer' || mode === 'cad_workstation'
          ? {
              id: `m_${state.nextMachineNum}`,
              type: mode,
              row,
              col,
              level: 1,
              job: null,
            }
          : {
              id: `m_${state.nextMachineNum}`,
              type: mode,
              row,
              col,
              job: null,
            };

      // Seed 1 welcoming .STL order when placing the very first CAD Workstation
      let nextContracts = state.activeContracts;
      const isFirstCad = mode === 'cad_workstation' && existingCount === 0;
      if (isFirstCad) {
        const welcomeTpl = CONTRACT_TEMPLATES.find((t) => t.id === 'cad_freelance_bracket');
        if (welcomeTpl) {
          const targetIdx = state.activeContracts.findIndex(
            (s) =>
              s.kind === 'active' &&
              !canDeliverContract(s.contract, state.finishedInventory, state.customBlueprints),
          );
          const slotIdx = targetIdx >= 0 ? targetIdx : 0;
          nextContracts = state.activeContracts.map((s, idx) =>
            idx === slotIdx
              ? ({
                  kind: 'active',
                  contract: {
                    id: `c_${Date.now()}_${contractSeq++}`,
                    templateId: welcomeTpl.id,
                    customerId: 'nora',
                    customer: CUSTOMER_PERSONAS.nora.name,
                    items: welcomeTpl.items.map((i) => ({ ...i })),
                    rewardCoins: welcomeTpl.rewardCoins,
                    rewardGems: welcomeTpl.rewardGems,
                    orderKind: welcomeTpl.orderKind,
                    flavorText: pickPersonaFlavorLine('nora', ['stl_only', 'default']),
                    createdAt: Date.now(),
                  },
                } as ContractSlot)
              : s,
          );
        }
      }

      const nextCoins = state.coins - buildCost;
      const nextMachineNum = state.nextMachineNum + 1;
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `-${buildCost}c`,
        '#fbbf24',
      );
      const updated: GameState = {
        ...state,
        coins: nextCoins,
        grid: nextGrid,
        activeContracts: nextContracts,
        nextMachineNum,
        buildMode: null,
        selectedMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        coins: nextCoins,
        grid: nextGrid,
        activeContracts: nextContracts,
        nextMachineNum,
        buildMode: null,
        selectedMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      if (isFirstCad) {
        get().triggerContextualTip('custom_order_tip');
      }
      return true;
    },

    startRecycler: (row, col, material = 'pla', silent = false) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      if (material === 'petg' && !state.petgUnlocked) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'recycler' || cell.job !== null) {
        return false;
      }

      const meta = MATERIAL_META[material];
      if (meta.rawCost > 0 && state.coins < meta.rawCost) {
        if (!silent) {
          soundEngine.play('errorBuzz');
          set({
            pendingFeedback: queueFeedback(
              state.pendingFeedback,
              row,
              col,
              `Need ${meta.rawCost}c!`,
              '#f87171',
            ),
          });
        }
        return false;
      }

      const durationMs = getRecyclerCycleMsForTech(state.recyclerTechLevel, material);
      const nextCoins = state.coins - meta.rawCost;

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'recycle',
          material,
          startedAt: Date.now(),
          durationMs,
          // Locked to 1 Spool per cycle across all Extruder Tech levels
          rewardSpools: 1,
        },
      };
      const label =
        meta.rawCost > 0
          ? `Loading ${meta.label} (-${meta.rawCost}c)`
          : `Loading ${meta.label}`;
      const pendingFeedback = silent
        ? state.pendingFeedback
        : queueFeedback(state.pendingFeedback, row, col, label, meta.color);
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
      soundEngine.play('bagDrop');
      get().advanceTutorialStep('load_raw');
      return true;
    },

    startCadJob: (row, col, blueprintId) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'cad_workstation' || cell.job !== null) {
        return false;
      }
      const bp = CUSTOM_BLUEPRINT_MAP[blueprintId];
      if (!bp) return false;

      const stationLevel = clampCadStationLevel(cell.level);
      const cfg = getCadStationLevelConfig(stationLevel);
      const durationMs = Math.max(1000, Math.round(bp.designDurationMs * cfg.designSpeedMultiplier));

      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'cad',
          blueprintId,
          material: bp.material,
          meshFailMultiplier: cfg.meshFailMultiplier,
          startedAt: Date.now(),
          durationMs,
        },
      };
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `Designing ${bp.shortName}`,
        bp.accentColor,
      );
      const updated: GameState = {
        ...state,
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      soundEngine.play('cadStart');
      return true;
    },

    startPrintOrder: (row, col, orderId) => {
      const state = get();
      if (!isValidCoord(row, col)) return false;
      const cell = state.grid[row][col];
      if (!cell || cell.type !== 'printer' || cell.job !== null) {
        return false;
      }
      const order = PRINT_ORDER_MAP[orderId];
      if (!order) return false;
      if (order.material === 'petg' && !state.petgUnlocked) return false;

      const printerLevel = clampMachineLevel(cell.level);
      if (printerLevel < order.minPrinterLevel) {
        soundEngine.play('errorBuzz');
        return false;
      }
      if ((state.filament[order.material] ?? 0) < order.filamentCost) {
        soundEngine.play('errorBuzz');
        return false;
      }

      let nextBlueprints = state.customBlueprints;
      let meshFailMultiplier = 1.0;
      if (order.isCustom && order.requiredBlueprintId) {
        const bpEntry = state.customBlueprints[order.requiredBlueprintId];
        if (!bpEntry || bpEntry.count < 1) {
          soundEngine.play('errorBuzz');
          return false;
        }
        const [usedMult = 1.0, ...restMults] = bpEntry.meshMultipliers;
        meshFailMultiplier = usedMult;
        nextBlueprints = {
          ...state.customBlueprints,
          [order.requiredBlueprintId]: {
            count: bpEntry.count - 1,
            meshMultipliers: restMults,
          },
        };
      }

      const scaled = getOrderStatsForLevel(order, printerLevel);
      const nextGrid = cloneGrid(state.grid);
      nextGrid[row][col] = {
        ...cell,
        job: {
          kind: 'print',
          material: order.material,
          orderId: order.id,
          meshFailMultiplier,
          startedAt: Date.now(),
          durationMs: scaled.durationMs,
          tipCoins: scaled.tipCoins,
        },
      };
      const nextFilament: FilamentStock = {
        ...state.filament,
        [order.material]: state.filament[order.material] - order.filamentCost,
      };
      const pendingFeedback = queueFeedback(
        state.pendingFeedback,
        row,
        col,
        `-${order.filamentCost} ${MATERIAL_META[order.material].label}`,
        MATERIAL_META[order.material].color,
      );
      const updated: GameState = {
        ...state,
        filament: nextFilament,
        customBlueprints: nextBlueprints,
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        filament: nextFilament,
        customBlueprints: nextBlueprints,
        grid: nextGrid,
        selectedMachineCoords: null,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      soundEngine.play('bagDrop');
      get().advanceTutorialStep('pick_recipe');
      return true;
    },

    resolveCompletedJobs: (now = Date.now()) => {
      const state = get();
      let changed = false;
      let anyFailed = false;
      let nextExtrusions = state.totalExtrusions;
      let nextPrints = state.totalPrints;
      let nextGrid: GridCell[][] | null = null;

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = state.grid[r][c];
          if (!cell || !cell.job || cell.job.outcome) continue;
          if (now < cell.job.startedAt + cell.job.durationMs) continue;

          if (!nextGrid) nextGrid = cloneGrid(state.grid);
          const target = nextGrid[r][c]!;
          const job = target.job!;

          let failed = false;
          if (job.kind === 'cad') {
            // CAD Workstation .STL generation never fails
            failed = false;
          } else if (job.kind === 'recycle') {
            const mat: FilamentMaterial = isFilamentMaterial(job.material) ? job.material : 'pla';
            const canFail =
              nextExtrusions >= GUARANTEED_SAFE_EXTRUSIONS && !target.lastRunFailed;
            if (canFail) {
              const failRate = getRecyclerFailRate(state.recyclerTechLevel, mat);
              failed = Math.random() < failRate;
            }
            nextExtrusions += 1;
          } else {
            const orderId: OrderId = job.orderId && isOrderId(job.orderId) ? job.orderId : 'cable_clip';
            const orderCfg = PRINT_ORDER_MAP[orderId];
            const canFail = nextPrints >= GUARANTEED_SAFE_PRINTS && !target.lastRunFailed;
            if (canFail && orderCfg) {
              const meshMult = job.meshFailMultiplier ?? 1.0;
              const failRate = getPrinterFailRate(clampMachineLevel(target.level), orderCfg) * meshMult;
              failed = Math.random() < failRate;
            }
            nextPrints += 1;
          }

          nextGrid[r][c] = {
            ...target,
            lastRunFailed: failed,
            job: {
              ...job,
              outcome: failed ? 'failed' : 'success',
            },
          };
          if (failed) anyFailed = true;
          changed = true;
        }
      }

      if (!changed || !nextGrid) return false;
      const updated: GameState = {
        ...state,
        grid: nextGrid,
        totalExtrusions: nextExtrusions,
        totalPrints: nextPrints,
      };
      const savedAt = writePersistedState(updated);
      set({
        grid: nextGrid,
        totalExtrusions: nextExtrusions,
        totalPrints: nextPrints,
        lastSavedAt: savedAt,
      });
      if (anyFailed) {
        soundEngine.play('machineFail');
        get().triggerStoryBeat('first_failure');
        get().triggerContextualTip('first_failure');
      }
      return true;
    },

    collectMachine: (row, col) => {
      if (!isValidCoord(row, col)) return { status: 'none' };
      // Guarantee outcome is rolled exactly once before checking ready vs failed
      get().resolveCompletedJobs(Date.now());
      const state = get();
      const cell = state.grid[row][col];
      if (!cell || !cell.job) return { status: 'none' };

      // Bulletproof direct timestamp check (never relies on any ticked/cached status flag)
      const now = Date.now();
      if (now < cell.job.startedAt + cell.job.durationMs) {
        return { status: 'none' };
      }

      const job = cell.job;

      // Failed machine clearing (no storage check, strict material loss — resets to idle)
      if (job.outcome === 'failed') {
        const text = job.kind === 'recycle' ? 'Clog Cleared!' : 'Spaghetti Cleared!';
        const color = '#f87171';
        const nextGrid = cloneGrid(state.grid);
        nextGrid[row][col] = { ...cell, job: null };
        const pendingFeedback = queueFeedback(state.pendingFeedback, row, col, text, color);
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
        soundEngine.play('uiClick');
        return { status: 'cleared_failure', collected: false, text, color };
      }

      const usedNow = getUsedStorage(state.filament, state.finishedInventory);
      let nextCoins = state.coins;
      let nextGems = state.gems;
      let nextFilament = state.filament;
      let nextInventory = state.finishedInventory;
      let nextBlueprints = state.customBlueprints;
      let feedback: { text: string; color: string };
      let earnedXp = 0;

      if (job.kind === 'cad') {
        // Digital .STL blueprints consume 0 Barn slots — always collectible even when Barn is full!
        const bpId: CustomBlueprintId =
          job.blueprintId && isCustomBlueprintId(job.blueprintId)
            ? job.blueprintId
            : 'stl_bracket';
        const bp = CUSTOM_BLUEPRINT_MAP[bpId];
        const prevEntry = state.customBlueprints[bpId] ?? { count: 0, meshMultipliers: [] };
        const meshMult = job.meshFailMultiplier ?? 1.0;
        const nextMults = [...prevEntry.meshMultipliers, meshMult].sort((a, b) => a - b);
        nextBlueprints = {
          ...state.customBlueprints,
          [bpId]: {
            count: prevEntry.count + 1,
            meshMultipliers: nextMults,
          },
        };
        earnedXp = XP_REWARDS.cadDesign;
        feedback = {
          text: `+1 ${bp.shortName}`,
          color: bp.accentColor,
        };
      } else if (job.kind === 'recycle') {
        const material: FilamentMaterial = isFilamentMaterial(job.material) ? job.material : 'pla';
        const meta = MATERIAL_META[material];
        // Locked to 1 Spool per cycle across all Extruder Tech levels
        const spoolGain = 1;

        // Strict-fit Barn capacity check: block collection unless the FULL spool yield fits
        if (usedNow + spoolGain > state.maxStorage) {
          const msg = `Storage Full! (${usedNow}/${state.maxStorage})`;
          const pendingFeedback = queueFeedback(state.pendingFeedback, row, col, msg, '#f87171');
          soundEngine.play('errorBuzz');
          set({ pendingFeedback, storagePulseAt: Date.now() });
          get().triggerContextualTip('barn_full');
          return {
            status: 'storage_full',
            collected: false,
            reason: 'storage_full',
            needed: spoolGain,
            text: msg,
            color: '#f87171',
          };
        }

        nextFilament = {
          ...state.filament,
          [material]: (state.filament[material] ?? 0) + spoolGain,
        };
        earnedXp = XP_REWARDS.spoolCollect;
        feedback = {
          text: `+1 ${meta.label} Spool`,
          color: meta.color,
        };
      } else {
        // Strict-fit Barn capacity check for Finished Prints (1 Print = 1 Slot)
        if (usedNow + 1 > state.maxStorage) {
          const msg = `Storage Full! (${usedNow}/${state.maxStorage})`;
          const pendingFeedback = queueFeedback(state.pendingFeedback, row, col, msg, '#f87171');
          soundEngine.play('errorBuzz');
          set({ pendingFeedback, storagePulseAt: Date.now() });
          get().triggerContextualTip('barn_full');
          return {
            status: 'storage_full',
            collected: false,
            reason: 'storage_full',
            needed: 1,
            text: msg,
            color: '#f87171',
          };
        }

        const orderId: OrderId = job.orderId && isOrderId(job.orderId) ? job.orderId : 'cable_clip';
        const orderCfg = PRINT_ORDER_MAP[orderId];
        nextInventory = {
          ...state.finishedInventory,
          [orderId]: (state.finishedInventory[orderId] ?? 0) + 1,
        };
        earnedXp = XP_REWARDS.printCollect;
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

      const xpRes = applyXpGain(state.level, state.xp, earnedXp);
      nextCoins += xpRes.bonusCoins;
      nextGems += xpRes.bonusGems;
      const nextRecentLevelUp = xpRes.levelUp ?? state.recentLevelUp;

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
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        finishedInventory: nextInventory,
        customBlueprints: nextBlueprints,
        grid: nextGrid,
        pendingFeedback,
      };
      const savedAt = writePersistedState(updated);
      set({
        level: xpRes.nextLevel,
        xp: xpRes.nextXp,
        recentLevelUp: nextRecentLevelUp,
        coins: nextCoins,
        gems: nextGems,
        filament: nextFilament,
        finishedInventory: nextInventory,
        customBlueprints: nextBlueprints,
        grid: nextGrid,
        pendingFeedback,
        lastSavedAt: savedAt,
      });
      if (job.kind === 'cad') {
        soundEngine.play('cadComplete');
      } else {
        get().advanceTutorialStep(job.kind === 'recycle' ? 'collect_spool' : 'collect_print');
      }
      triggerStoryBeatsForLevelGain(state.level, xpRes.nextLevel, get().triggerStoryBeat);
      if (xpRes.nextLevel >= 5 && state.level < 5) {
        get().triggerContextualTip('cad_unlocked');
      }
      return { status: 'collected', collected: true, ...feedback };
    },

    collectMachineById: (machineId) => {
      const entity = findMachineById(get().grid, machineId);
      if (!entity) return { status: 'none' };
      return get().collectMachine(entity.row, entity.col);
    },

    handleTileTap: (row, col) => {
      const state = get();
      if (!isValidCoord(row, col)) return { action: 'none' };
      const unlocked = isTileUnlocked(row, col, state.unlockedTiles);

      if (state.frontierConfirmTile) {
        set({ frontierConfirmTile: null });
      }

      if (state.movingMachineCoords) {
        if (!unlocked) return { action: 'error' };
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
        if (!unlocked) return { action: 'error' };
        if (state.grid[row][col] === null) {
          const ok = get().placeMachine(row, col);
          return ok ? { action: 'placed' } : { action: 'error' };
        }
        return { action: 'error' };
      }

      if (!unlocked) {
        if (state.selectedMachineCoords) {
          get().closeInspector();
        }
        return { action: 'none' };
      }

      const cell = state.grid[row][col];
      if (!cell) {
        if (state.selectedMachineCoords) {
          get().closeInspector();
        }
        return { action: 'none' };
      }

      // Direct timestamp check so finished/failed machines resolve even on the exact frame they finish
      if (isJobComplete(cell.job)) {
        const res = get().collectMachine(row, col);
        if (res.status === 'cleared_failure') {
          return {
            action: 'cleared_failure',
            feedback: { text: res.text ?? 'Cleared!', color: res.color ?? '#f87171' },
          };
        }
        if (res.status === 'storage_full') {
          get().selectMachine(row, col, 'upgrade');
          return {
            action: 'storage_full',
            feedback: { text: res.text ?? 'Storage Full!', color: res.color ?? '#f87171' },
          };
        }
        if (res.status === 'collected') {
          return {
            action: 'collected',
            feedback: { text: res.text ?? '', color: res.color ?? '#38bdf8' },
          };
        }
      }

      if (cell.job) {
        get().selectMachine(row, col, 'upgrade');
        return { action: 'busy' };
      }

      // Clicking an idle Recycler opens its Inspector Drawer ONLY (drag-and-sweep loads bags!)
      if (cell.type === 'recycler') {
        get().selectMachine(row, col, 'upgrade');
        return { action: 'selected_machine' };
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
        appPhase: 'title',
        pendingFeedback: [],
        deliveredReactions: {},
      };
      const savedAt = writePersistedState(nextState);
      set({
        ...nextState,
        lastSavedAt: savedAt,
      });
    },
  };
});
