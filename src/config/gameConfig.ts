export type MachineType = 'recycler' | 'printer';

export type OrderId = 'cable_clip' | 'mini_planter' | 'phone_stand';

export interface MachineConfig {
  type: MachineType;
  label: string;
  shortLabel: string;
  costCoins: number;
  accentColor: string;
  /** Optional fixed cycle for machines like the recycler */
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

export const SELL_FILAMENT_BUNDLE = {
  grams: 20,
  coins: 15,
} as const;

export const STARTING_STATE = {
  coins: 100,
  gems: 0,
  filament: 20,
  placements: [
    { row: 1, col: 1, type: 'recycler' as MachineType },
    { row: 2, col: 2, type: 'printer' as MachineType },
  ],
} as const;

export const MACHINES: Record<MachineType, MachineConfig> = {
  recycler: {
    type: 'recycler',
    label: 'Filament Recycler',
    shortLabel: 'Recycler',
    costCoins: 50,
    accentColor: '#14b8a6',
    cycleDurationMs: 5000,
    yieldFilament: 20,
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
