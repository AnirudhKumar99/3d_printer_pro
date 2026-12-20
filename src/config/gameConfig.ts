export type MachineType = 'recycler' | 'printer';

export type OrderId = 'cable_clip' | 'mini_planter' | 'phone_stand';

export interface RecyclerLevelConfig {
  level: number;
  yieldFilament: number;
  cycleDurationMs: number;
  upgradeCostCoins: number;
}

export interface PrinterLevelConfig {
  level: number;
  durationMultiplier: number;
  coinMultiplier: number;
  upgradeCostCoins: number;
}

export interface MachineConfig {
  type: MachineType;
  label: string;
  shortLabel: string;
  costCoins: number;
  accentColor: string;
  /** Default Lv.1 fixed cycle for machines like the recycler */
  cycleDurationMs?: number;
  yieldFilament?: number;
}

export interface PrintOrderConfig {
  id: OrderId;
  name: string;
  filamentCost: number;
  durationMs: number;
  rewardCoins: number;
  rewardGems: number;
  accentColor: string;
  tagline: string;
}

export const GRID_ROWS = 5;
export const GRID_COLS = 5;
export const TILE_W = 128;
export const TILE_H = 64;

export const STORAGE_KEY = 'printfarm_mvp_save_v1';
export const AUTO_SAVE_INTERVAL_MS = 3000;
export const AUTO_HOPPER_TICK_MS = 250;

export const MAX_MACHINE_LEVEL = 5;
export const AUTO_HOPPER_COST_GEMS = 5;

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
  placements: [
    { row: 1, col: 1, type: 'recycler' as MachineType },
    { row: 2, col: 2, type: 'printer' as MachineType },
  ],
} as const;

export const RECYCLER_LEVELS: RecyclerLevelConfig[] = [
  { level: 1, yieldFilament: 20, cycleDurationMs: 5000, upgradeCostCoins: 0 },
  { level: 2, yieldFilament: 28, cycleDurationMs: 4500, upgradeCostCoins: 60 },
  { level: 3, yieldFilament: 38, cycleDurationMs: 4000, upgradeCostCoins: 130 },
  { level: 4, yieldFilament: 50, cycleDurationMs: 3600, upgradeCostCoins: 240 },
  { level: 5, yieldFilament: 65, cycleDurationMs: 3200, upgradeCostCoins: 420 },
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
    cycleDurationMs: RECYCLER_LEVELS[0].cycleDurationMs,
    yieldFilament: RECYCLER_LEVELS[0].yieldFilament,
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

export function clampMachineLevel(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  return Math.max(1, Math.min(MAX_MACHINE_LEVEL, Math.floor(level)));
}

export function getRecyclerLevelConfig(level: number): RecyclerLevelConfig {
  const safe = clampMachineLevel(level);
  return RECYCLER_LEVELS[safe - 1];
}

export function getPrinterLevelConfig(level: number): PrinterLevelConfig {
  const safe = clampMachineLevel(level);
  return PRINTER_LEVELS[safe - 1];
}

export function getNextUpgradeCost(type: MachineType, currentLevel: number): number | null {
  const safe = clampMachineLevel(currentLevel);
  if (safe >= MAX_MACHINE_LEVEL) return null;
  if (type === 'recycler') {
    return RECYCLER_LEVELS[safe].upgradeCostCoins;
  }
  return PRINTER_LEVELS[safe].upgradeCostCoins;
}

export function getOrderStatsForLevel(order: PrintOrderConfig, printerLevel: number): {
  durationMs: number;
  rewardCoins: number;
  rewardGems: number;
} {
  const cfg = getPrinterLevelConfig(printerLevel);
  return {
    durationMs: Math.max(1000, Math.round(order.durationMs * cfg.durationMultiplier)),
    rewardCoins: Math.max(1, Math.round(order.rewardCoins * cfg.coinMultiplier)),
    rewardGems: order.rewardGems,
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
