export type MachineType = 'recycler' | 'printer';

export type FilamentMaterial = 'pla' | 'petg' | 'abs';

export type OrderId = 'cable_clip' | 'mini_planter' | 'phone_stand';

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
  costCoins: number;
  accentColor: string;
  cycleDurationMs?: number;
  yieldFilament?: number;
}

export interface PrintOrderConfig {
  id: OrderId;
  name: string;
  shortName: string;
  filamentCost: number;
  durationMs: number;
  rewardCoins: number;
  rewardGems: number;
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
}

export const GRID_ROWS = 5;
export const GRID_COLS = 5;
export const TILE_W = 128;
export const TILE_H = 64;

export const STORAGE_KEY = 'printfarm_mvp_save_v1';
export const AUTO_SAVE_INTERVAL_MS = 3000;
export const SIM_TICK_MS = 250;

export const MAX_MACHINE_LEVEL = 5;
export const MAX_RECYCLER_TECH_LEVEL = 5;

/** Flat synchronized PLA cycle duration across all Recyclers and tech levels */
export const RECYCLER_PLA_CYCLE_MS = 5000;

/** Base per-cycle yield by material (scales automatically with recyclerTechLevel) */
export const MATERIAL_BASE_RECYCLE_YIELD: Record<FilamentMaterial, number> = {
  pla: 20,
  petg: 16,
  abs: 14,
};

export const CONTRACT_SLOT_COUNT = 3;
export const CONTRACT_SKIP_COOLDOWN_MS = 15_000;

export const STORAGE_RACK_CONFIG = {
  baseMaxFilament: 100,
  bonusPerLevel: 50,
  baseCostCoins: 40,
  costGrowthFactor: 1.75,
} as const;

export const SELL_FILAMENT_BUNDLE = {
  grams: 20,
  coins: 15,
} as const;

export const STARTING_STATE = {
  coins: 100,
  gems: 0,
  filament: 20,
  rackLevel: 0,
  recyclerTechLevel: 1,
  placements: [
    { row: 1, col: 1, type: 'recycler' as MachineType },
    { row: 2, col: 2, type: 'printer' as MachineType },
  ],
} as const;

/**
 * Global Extruder Tech upgrades (applies to ALL Recyclers simultaneously across
 * PLA now and future PETG / ABS tiers). Cycle duration remains locked at 5s.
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
    costCoins: 50,
    accentColor: '#14b8a6',
    cycleDurationMs: RECYCLER_PLA_CYCLE_MS,
    yieldFilament: RECYCLER_TECH_LEVELS[0].plaYieldGrams,
  },
  printer: {
    type: 'printer',
    label: 'Basic 3D Printer',
    shortLabel: 'Printer',
    costCoins: 120,
    accentColor: '#f97316',
  },
};

export const PRINT_ORDERS: PrintOrderConfig[] = [
  {
    id: 'cable_clip',
    name: 'Cable Clip',
    shortName: 'Clips',
    filamentCost: 20,
    durationMs: 20_000,
    rewardCoins: 35,
    rewardGems: 1,
    accentColor: '#38bdf8',
    tagline: 'Quick desk staple',
  },
  {
    id: 'mini_planter',
    name: 'Mini Planter',
    shortName: 'Planters',
    filamentCost: 40,
    durationMs: 45_000,
    rewardCoins: 80,
    rewardGems: 3,
    accentColor: '#34d399',
    tagline: 'Faceted succulent pot',
  },
  {
    id: 'phone_stand',
    name: 'Phone Stand',
    shortName: 'Stands',
    filamentCost: 60,
    durationMs: 90_000,
    rewardCoins: 175,
    rewardGems: 6,
    accentColor: '#a78bfa',
    tagline: 'High-margin bestseller',
  },
];

export const PRINT_ORDER_MAP: Record<OrderId, PrintOrderConfig> = PRINT_ORDERS.reduce(
  (acc, order) => {
    acc[order.id] = order;
    return acc;
  },
  {} as Record<OrderId, PrintOrderConfig>,
);

/**
 * Customer order contract templates. Rewards are tuned well above raw filament
 * sell value (0.75c/g) plus Gems to make fulfilling print contracts the core engine.
 */
export const CONTRACT_TEMPLATES: ContractTemplate[] = [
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
  {
    id: 'streamer_studio',
    customer: 'Streamer Studio',
    items: [
      { orderId: 'cable_clip', qty: 2 },
      { orderId: 'phone_stand', qty: 1 },
    ],
    rewardCoins: 290,
    rewardGems: 8,
  },
  {
    id: 'gift_shop',
    customer: 'Gift Shop Buyer',
    items: [
      { orderId: 'mini_planter', qty: 2 },
      { orderId: 'cable_clip', qty: 1 },
    ],
    rewardCoins: 255,
    rewardGems: 7,
  },
];

export const ORDER_IDS: OrderId[] = ['cable_clip', 'mini_planter', 'phone_stand'];

export function createEmptyInventory(): FinishedInventory {
  return {
    cable_clip: 0,
    mini_planter: 0,
    phone_stand: 0,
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
  material: FilamentMaterial = 'pla',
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
