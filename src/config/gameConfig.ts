export type MachineType = 'recycler' | 'printer';

export type FilamentMaterial = 'pla' | 'petg';

export type FutureFilamentMaterial = FilamentMaterial | 'abs';

export type FilamentStock = Record<FilamentMaterial, number>;

export type OrderId =
  | 'cable_clip'
  | 'mini_planter'
  | 'phone_stand'
  | 'car_phone_mount'
  | 'drone_frame';

export type FinishedInventory = Record<OrderId, number>;

export interface RecyclerTechLevelConfig {
  level: number;
  /** Output multiplier applied to any material's base recycler yield */
  yieldMultiplier: number;
  /** Pre-tuned PLA yield in grams for clarity */
  plaYieldGrams: number;
  upgradeCostCoins: number;
}

export interface PrinterLevelConfig {
  level: number;
  durationMultiplier: number;
  /** Coin quality tip multiplier above 1.0 (e.g., 1.2 => +20% instant tip on print finish) */
  coinMultiplier: number;
  upgradeCostCoins: number;
}

export interface MachineConfig {
  type: MachineType;
  label: string;
  shortLabel: string;
  description: string;
  costCoins: number;
  accentColor: string;
}

export interface PrintOrderConfig {
  id: OrderId;
  name: string;
  shortName: string;
  material: FilamentMaterial;
  filamentCost: number;
  durationMs: number;
  minPrinterLevel: number;
  /** Base value used to compute Quality Coin Tips on upgraded printers */
  rewardCoins: number;
  /** Lower-value quick-sell price for clearing excess stock (contracts pay much more) */
  quickSellCoins: number;
  /** Optional custom PNG override path (e.g., '/icons/cable_clip.png') */
  iconUrl?: string;
  accentColor: string;
  tagline: string;
}

export interface ContractRequirement {
  orderId: OrderId;
  qty: number;
}

export interface ContractTemplate {
  id: string;
  customer: string;
  items: ContractRequirement[];
  rewardCoins: number;
  rewardGems: number;
  /** When true, only spawns once PETG is unlocked */
  requiresPetg?: boolean;
}

export type GridSize = 5 | 7 | 9;

export interface GridExpansionTier {
  fromSize: GridSize;
  toSize: GridSize;
  addedTiles: number;
  costCoins: number;
  costGems: number;
}

export interface FacilityConfig {
  tier: number;
  name: string;
  maxGridSize: number;
  startingGridSize: GridSize;
  expansions: GridExpansionTier[];
}

export const SAVE_VERSION = 2;

export const FACILITIES: FacilityConfig[] = [
  {
    tier: 1,
    name: 'Home Garage',
    maxGridSize: 9,
    startingGridSize: 5,
    expansions: [
      { fromSize: 5, toSize: 7, addedTiles: 24, costCoins: 400, costGems: 15 },
      { fromSize: 7, toSize: 9, addedTiles: 32, costCoins: 1200, costGems: 40 },
    ],
  },
];

export const LEGACY_V1_GRID_SIZE = 5;
export const GRID_ROWS = FACILITIES[0].maxGridSize;
export const GRID_COLS = FACILITIES[0].maxGridSize;
export const TILE_W = 128;
export const TILE_H = 64;

export const STORAGE_KEY = 'printfarm_mvp_save_v1';
export const AUTO_SAVE_INTERVAL_MS = 3000;
export const SIM_TICK_MS = 250;

export const MAX_MACHINE_LEVEL = 5;
export const MAX_RECYCLER_TECH_LEVEL = 5;
export const PETG_UNLOCK_COST_GEMS = 15;

export const ACTIVE_MATERIALS: FilamentMaterial[] = ['pla', 'petg'];

/** Locked per-material cycle durations so same-material Recyclers stay perfectly synchronized */
export const RECYCLER_CYCLE_MS: Record<FilamentMaterial, number> = {
  pla: 5000,
  petg: 20000,
};

/** Backwards-compatible alias for PLA 5s cycle */
export const RECYCLER_PLA_CYCLE_MS = RECYCLER_CYCLE_MS.pla;

/** Base per-cycle yield by material (scales automatically with recyclerTechLevel) */
export const MATERIAL_BASE_RECYCLE_YIELD: Record<FutureFilamentMaterial, number> = {
  pla: 20,
  petg: 16,
  abs: 14,
};

/**
 * Filament Economy & Scaling Rule:
 * - PLA is ALWAYS free (`rawCost: 0`) so players can never economically softlock.
 * - Every future filament tier (e.g., ABS, TPU, Nylon, Carbon Fiber) MUST progressively
 *   increase in `rawCost` alongside longer cycle times and higher profit margins.
 */
export const MATERIAL_META: Record<
  FilamentMaterial,
  {
    label: string;
    color: string;
    hex: number;
    rawCost: number;
    sellGrams: number;
    sellCoins: number;
  }
> = {
  pla: {
    label: 'PLA',
    color: '#38bdf8',
    hex: 0x14b8a6,
    rawCost: 0,
    sellGrams: 20,
    sellCoins: 15,
  },
  petg: {
    label: 'PETG',
    color: '#c084fc',
    hex: 0xa855f7,
    rawCost: 2,
    sellGrams: 20,
    sellCoins: 35,
  },
};

export const SELL_FILAMENT_BUNDLE = {
  grams: MATERIAL_META.pla.sellGrams,
  coins: MATERIAL_META.pla.sellCoins,
} as const;

export const CONTRACT_SLOT_COUNT = 3;
export const CONTRACT_SKIP_COOLDOWN_MS = 15_000;

export const STORAGE_RACK_CONFIG = {
  baseMaxFilament: 100,
  bonusPerLevel: 50,
  baseCostCoins: 40,
  costGrowthFactor: 1.75,
} as const;

export const STARTING_STATE = {
  coins: 100,
  gems: 0,
  filament: { pla: 20, petg: 0 } as FilamentStock,
  rackLevel: 0,
  recyclerTechLevel: 1,
  petgUnlocked: false,
  facilityTier: 1,
  unlockedGridSize: 5 as GridSize,
  // Centered inside the 9x9 Home Garage (unlocked 5x5 occupies rows 2..6, cols 2..6)
  placements: [
    { row: 3, col: 3, type: 'recycler' as MachineType },
    { row: 4, col: 4, type: 'printer' as MachineType },
  ],
} as const;

/**
 * Global Extruder Tech upgrades (applies to ALL Recyclers simultaneously across
 * PLA, PETG, and future ABS tiers). Per-material cycle durations stay locked.
 */
export const RECYCLER_TECH_LEVELS: RecyclerTechLevelConfig[] = [
  { level: 1, yieldMultiplier: 1.0, plaYieldGrams: 20, upgradeCostCoins: 0 },
  { level: 2, yieldMultiplier: 1.4, plaYieldGrams: 28, upgradeCostCoins: 60 },
  { level: 3, yieldMultiplier: 1.9, plaYieldGrams: 38, upgradeCostCoins: 130 },
  { level: 4, yieldMultiplier: 2.5, plaYieldGrams: 50, upgradeCostCoins: 240 },
  { level: 5, yieldMultiplier: 3.25, plaYieldGrams: 65, upgradeCostCoins: 420 },
];

export const PRINTER_LEVELS: PrinterLevelConfig[] = [
  { level: 1, durationMultiplier: 1.0, coinMultiplier: 1.0, upgradeCostCoins: 0 },
  { level: 2, durationMultiplier: 0.85, coinMultiplier: 1.2, upgradeCostCoins: 100 },
  { level: 3, durationMultiplier: 0.7225, coinMultiplier: 1.44, upgradeCostCoins: 220 },
  { level: 4, durationMultiplier: 0.6141, coinMultiplier: 1.728, upgradeCostCoins: 400 },
  { level: 5, durationMultiplier: 0.522, coinMultiplier: 2.0736, upgradeCostCoins: 680 },
];

export const MACHINES: Record<MachineType, MachineConfig> = {
  recycler: {
    type: 'recycler',
    label: 'Filament Recycler',
    shortLabel: 'Recycler',
    description: 'Turns raw plastic bags into PLA (5s) or PETG (20s) filament.',
    costCoins: 50,
    accentColor: '#14b8a6',
  },
  printer: {
    type: 'printer',
    label: 'Basic 3D Printer',
    shortLabel: 'Printer',
    description: 'Prints goods for contracts. Upgrade to Lv.2+ for PETG prints.',
    costCoins: 120,
    accentColor: '#f97316',
  },
};

export const BUILDABLE_MACHINE_TYPES: MachineType[] = ['recycler', 'printer'];

export const PRINT_ORDERS: PrintOrderConfig[] = [
  {
    id: 'cable_clip',
    name: 'Cable Clip',
    shortName: 'Clips',
    material: 'pla',
    filamentCost: 20,
    durationMs: 20_000,
    minPrinterLevel: 1,
    rewardCoins: 35,
    quickSellCoins: 18,
    accentColor: '#38bdf8',
    tagline: 'Quick desk staple',
  },
  {
    id: 'mini_planter',
    name: 'Mini Planter',
    shortName: 'Planters',
    material: 'pla',
    filamentCost: 40,
    durationMs: 45_000,
    minPrinterLevel: 1,
    rewardCoins: 80,
    quickSellCoins: 38,
    accentColor: '#34d399',
    tagline: 'Faceted succulent pot',
  },
  {
    id: 'phone_stand',
    name: 'Phone Stand',
    shortName: 'Stands',
    material: 'pla',
    filamentCost: 60,
    durationMs: 90_000,
    minPrinterLevel: 1,
    rewardCoins: 175,
    quickSellCoins: 60,
    accentColor: '#818cf8',
    tagline: 'High-margin bestseller',
  },
  {
    id: 'car_phone_mount',
    name: 'Car Phone Mount',
    shortName: 'Mounts',
    material: 'petg',
    filamentCost: 30,
    durationMs: 45_000,
    minPrinterLevel: 2,
    rewardCoins: 115,
    quickSellCoins: 62,
    accentColor: '#fbbf24',
    tagline: 'Heat-resistant PETG',
  },
  {
    id: 'drone_frame',
    name: 'Drone Frame',
    shortName: 'Drones',
    material: 'petg',
    filamentCost: 50,
    durationMs: 90_000,
    minPrinterLevel: 2,
    rewardCoins: 220,
    quickSellCoins: 100,
    accentColor: '#fb7185',
    tagline: 'Tough FPV quad chassis',
  },
];

export const PRINT_ORDER_MAP: Record<OrderId, PrintOrderConfig> = PRINT_ORDERS.reduce(
  (acc, order) => {
    acc[order.id] = order;
    return acc;
  },
  {} as Record<OrderId, PrintOrderConfig>,
);

export const ORDER_IDS: OrderId[] = [
  'cable_clip',
  'mini_planter',
  'phone_stand',
  'car_phone_mount',
  'drone_frame',
];

/**
 * Customer order contract templates. PETG/mixed contracts unlock automatically
 * once PETG is researched, paying significantly higher Coins + Gems.
 */
export const CONTRACT_TEMPLATES: ContractTemplate[] = [
  // Starter PLA Contracts
  {
    id: 'desk_setup',
    customer: 'Desk Setup Enthusiast',
    items: [{ orderId: 'cable_clip', qty: 2 }],
    rewardCoins: 95,
    rewardGems: 2,
  },
  {
    id: 'plant_mom',
    customer: 'Plant Mom',
    items: [{ orderId: 'mini_planter', qty: 1 }],
    rewardCoins: 110,
    rewardGems: 3,
  },
  {
    id: 'gadget_reviewer',
    customer: 'Gadget Reviewer',
    items: [{ orderId: 'phone_stand', qty: 1 }],
    rewardCoins: 205,
    rewardGems: 6,
  },
  {
    id: 'indie_maker',
    customer: 'Indie Maker',
    items: [
      { orderId: 'cable_clip', qty: 1 },
      { orderId: 'mini_planter', qty: 1 },
    ],
    rewardCoins: 155,
    rewardGems: 4,
  },
  {
    id: 'office_manager',
    customer: 'Office Manager',
    items: [{ orderId: 'cable_clip', qty: 3 }],
    rewardCoins: 145,
    rewardGems: 3,
  },
  {
    id: 'cozy_apartment',
    customer: 'Cozy Apartment',
    items: [
      { orderId: 'mini_planter', qty: 1 },
      { orderId: 'phone_stand', qty: 1 },
    ],
    rewardCoins: 300,
    rewardGems: 9,
  },
  // PETG & Mixed High-Value Contracts
  {
    id: 'rideshare_driver',
    customer: 'Rideshare Driver',
    items: [{ orderId: 'car_phone_mount', qty: 2 }],
    rewardCoins: 340,
    rewardGems: 9,
    requiresPetg: true,
  },
  {
    id: 'fpv_pilot',
    customer: 'FPV Drone Pilot',
    items: [{ orderId: 'drone_frame', qty: 1 }],
    rewardCoins: 310,
    rewardGems: 10,
    requiresPetg: true,
  },
  {
    id: 'road_trip_kit',
    customer: 'Road Tripper',
    items: [
      { orderId: 'car_phone_mount', qty: 1 },
      { orderId: 'cable_clip', qty: 2 },
    ],
    rewardCoins: 270,
    rewardGems: 7,
    requiresPetg: true,
  },
  {
    id: 'tech_youtuber',
    customer: 'Tech YouTuber',
    items: [
      { orderId: 'drone_frame', qty: 1 },
      { orderId: 'phone_stand', qty: 1 },
    ],
    rewardCoins: 495,
    rewardGems: 15,
    requiresPetg: true,
  },
  {
    id: 'maker_faire',
    customer: 'Maker Faire Booth',
    items: [
      { orderId: 'car_phone_mount', qty: 1 },
      { orderId: 'drone_frame', qty: 1 },
    ],
    rewardCoins: 520,
    rewardGems: 16,
    requiresPetg: true,
  },
];

export const FILAMENT_ROLL_GRAMS = 10;

export function gramsToRolls(grams: number): number {
  return Math.round((grams / FILAMENT_ROLL_GRAMS) * 10) / 10;
}

export function formatRolls(grams: number): string {
  const rolls = gramsToRolls(grams);
  return Number.isInteger(rolls) ? String(rolls) : rolls.toFixed(1);
}

export function createEmptyFilament(): FilamentStock {
  return { pla: 0, petg: 0 };
}

export function getTotalFilament(stock: FilamentStock): number {
  return (stock.pla ?? 0) + (stock.petg ?? 0);
}

/**
 * Computes a deadlock-proof sell quote for a material. When stock is below the
 * default 20g bundle, sells the exact remaining grams for a proportional Coin payout.
 */
export function getFilamentSellQuote(
  material: FilamentMaterial,
  stockAmount: number,
  requestedGrams?: number,
): { grams: number; coins: number } {
  const safeStock = Math.max(0, Math.floor(stockAmount));
  if (safeStock <= 0) return { grams: 0, coins: 0 };
  const meta = MATERIAL_META[material];
  const target =
    typeof requestedGrams === 'number' && Number.isFinite(requestedGrams)
      ? Math.max(1, Math.floor(requestedGrams))
      : meta.sellGrams;
  const grams = Math.min(safeStock, target);
  const coins =
    grams === meta.sellGrams
      ? meta.sellCoins
      : Math.max(1, Math.round((grams / meta.sellGrams) * meta.sellCoins));
  return { grams, coins };
}

export function createEmptyInventory(): FinishedInventory {
  return {
    cable_clip: 0,
    mini_planter: 0,
    phone_stand: 0,
    car_phone_mount: 0,
    drone_frame: 0,
  };
}

export function clampMachineLevel(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  return Math.max(1, Math.min(MAX_MACHINE_LEVEL, Math.floor(level)));
}

export function clampRecyclerTechLevel(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  return Math.max(1, Math.min(MAX_RECYCLER_TECH_LEVEL, Math.floor(level)));
}

export function getRecyclerTechConfig(techLevel: number): RecyclerTechLevelConfig {
  const safe = clampRecyclerTechLevel(techLevel);
  return RECYCLER_TECH_LEVELS[safe - 1];
}

export function getRecyclerYieldForTech(
  techLevel: number,
  material: FutureFilamentMaterial = 'pla',
): number {
  const cfg = getRecyclerTechConfig(techLevel);
  if (material === 'pla') {
    return cfg.plaYieldGrams;
  }
  return Math.round(MATERIAL_BASE_RECYCLE_YIELD[material] * cfg.yieldMultiplier);
}

export function getNextRecyclerTechCost(currentTechLevel: number): number | null {
  const safe = clampRecyclerTechLevel(currentTechLevel);
  if (safe >= MAX_RECYCLER_TECH_LEVEL) return null;
  return RECYCLER_TECH_LEVELS[safe].upgradeCostCoins;
}

export function getPrinterLevelConfig(level: number): PrinterLevelConfig {
  const safe = clampMachineLevel(level);
  return PRINTER_LEVELS[safe - 1];
}

export function getNextPrinterUpgradeCost(currentLevel: number): number | null {
  const safe = clampMachineLevel(currentLevel);
  if (safe >= MAX_MACHINE_LEVEL) return null;
  return PRINTER_LEVELS[safe].upgradeCostCoins;
}

export function getOrderStatsForLevel(order: PrintOrderConfig, printerLevel: number): {
  durationMs: number;
  tipCoins: number;
  tipPercent: number;
} {
  const cfg = getPrinterLevelConfig(printerLevel);
  const tipPercent = Math.round((cfg.coinMultiplier - 1) * 100);
  const tipCoins = tipPercent > 0 ? Math.max(1, Math.round(order.rewardCoins * (cfg.coinMultiplier - 1))) : 0;
  return {
    durationMs: Math.max(1000, Math.round(order.durationMs * cfg.durationMultiplier)),
    tipCoins,
    tipPercent,
  };
}

export function getMaxFilament(rackLevel: number): number {
  const safe = Math.max(0, Math.floor(rackLevel));
  return STORAGE_RACK_CONFIG.baseMaxFilament + safe * STORAGE_RACK_CONFIG.bonusPerLevel;
}

export function getRackUpgradeCost(rackLevel: number): number {
  const safe = Math.max(0, Math.floor(rackLevel));
  const raw = STORAGE_RACK_CONFIG.baseCostCoins * Math.pow(STORAGE_RACK_CONFIG.costGrowthFactor, safe);
  return Math.round(raw / 5) * 5;
}

export function getFacilityConfig(tier: number): FacilityConfig {
  return FACILITIES.find((f) => f.tier === tier) ?? FACILITIES[0];
}

export function clampUnlockedGridSize(size: number | undefined): GridSize {
  if (size === 9) return 9;
  if (size === 7) return 7;
  return 5;
}

export function getNextGarageExpansion(
  facilityTier: number,
  unlockedGridSize: GridSize,
): GridExpansionTier | null {
  const facility = getFacilityConfig(facilityTier);
  return facility.expansions.find((e) => e.fromSize === unlockedGridSize) ?? null;
}

/**
 * Returns true if (row, col) falls inside the centered unlocked square of size
 * `unlockedGridSize` inside a facility grid of size `maxGridSize`.
 */
export function isTileUnlocked(
  row: number,
  col: number,
  unlockedGridSize: number,
  maxGridSize = GRID_ROWS,
): boolean {
  const pad = Math.floor((maxGridSize - unlockedGridSize) / 2);
  return (
    row >= pad &&
    row < pad + unlockedGridSize &&
    col >= pad &&
    col < pad + unlockedGridSize
  );
}
