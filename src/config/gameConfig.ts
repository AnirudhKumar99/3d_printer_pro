export type MachineType = 'recycler' | 'printer' | 'cad_workstation';

export type FilamentMaterial = 'pla' | 'petg';

export type FutureFilamentMaterial = FilamentMaterial | 'abs';

export type FilamentStock = Record<FilamentMaterial, number>;

export type CustomBlueprintId =
  | 'stl_bracket'
  | 'stl_gearbox'
  | 'stl_enclosure'
  | 'stl_drone_pod';

export type CustomPrintId =
  | 'custom_bracket'
  | 'custom_gearbox'
  | 'custom_enclosure'
  | 'custom_drone_pod';

export type OrderId =
  | 'cable_clip'
  | 'mini_planter'
  | 'phone_stand'
  | 'car_phone_mount'
  | 'drone_frame'
  | CustomPrintId;

export type FinishedInventory = Record<OrderId, number>;

export interface CustomBlueprintEntry {
  count: number;
  /** Per-copy printer failure multiplier from the CAD station that designed it */
  meshMultipliers: number[];
}

export type CustomBlueprintsStock = Record<CustomBlueprintId, CustomBlueprintEntry>;

export interface CustomBlueprintConfig {
  id: CustomBlueprintId;
  name: string;
  shortName: string;
  material: FilamentMaterial;
  designDurationMs: number;
  outputPrintId: CustomPrintId;
  accentColor: string;
  tagline: string;
}

export interface CadStationLevelConfig {
  level: number;
  minLevel: number;
  /** Design time multiplier (1.0 => base, 0.75 => 25% faster, 0.55 => 45% faster) */
  designSpeedMultiplier: number;
  /** Optimized Mesh multiplier applied to 3D Printer fail rate when printing this .STL */
  meshFailMultiplier: number;
  upgradeCostCoins: number;
}

export interface RecyclerTechLevelConfig {
  level: number;
  /** Minimum player level required to research this tier */
  minLevel: number;
  /** Cycle duration multiplier applied across all materials (e.g., 0.85 => 15% faster) */
  cycleSpeedMultiplier: number;
  /** Failure probability multiplier (1.0 => full base fail rate, 0.0 => perfect reliability) */
  failMultiplier: number;
  /** Locked to 1 Spool per cycle across all levels */
  spoolYield: number;
  upgradeCostCoins: number;
}

export interface PrinterLevelConfig {
  level: number;
  /** Minimum player level required to upgrade a printer to this tier */
  minLevel: number;
  durationMultiplier: number;
  /** Failure probability multiplier (1.0 => full base fail rate, 0.0 => perfect reliability) */
  failMultiplier: number;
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
  /** Minimum player level required to build this machine */
  minLevel?: number;
  /** Continuous electrical load in Watts when placed in the garage */
  powerDraw: number;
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
  /** Base probability (0..1) of a spaghetti print failure before printer reliability multiplier */
  baseFailRate: number;
  accentColor: string;
  tagline: string;
  /** True for custom parts printed from a CAD .STL blueprint */
  isCustom?: boolean;
  requiredBlueprintId?: CustomBlueprintId;
}

export interface ContractRequirement {
  orderId?: OrderId;
  blueprintId?: CustomBlueprintId;
  qty: number;
}

export type ContractOrderKind = 'standard' | 'stl_only' | 'custom_print';

export interface ContractTemplate {
  id: string;
  customer: string;
  items: ContractRequirement[];
  rewardCoins: number;
  rewardGems: number;
  /** When true, only spawns once PETG is unlocked */
  requiresPetg?: boolean;
  /** When true, only spawns once at least 1 CAD Workstation is placed */
  requiresCad?: boolean;
  orderKind?: ContractOrderKind;
}

export interface FacilityConfig {
  tier: number;
  name: string;
  maxGridSize: number;
  startingGridSize: number;
}

export interface StorageTierConfig {
  tier: number;
  slots: number;
  costCoins: number;
  costGems: number;
}

export interface StorageUpgradeInfo {
  fromSlots: number;
  toSlots: number;
  addedSlots: number;
  costCoins: number;
  costGems: number;
}

export const GAME_TITLE = 'Fine Print';
export const GAME_TAGLINE = 'Small Garage. Big Layers.';

export const SAVE_VERSION = 8;

export const FACILITIES: FacilityConfig[] = [
  {
    tier: 1,
    name: 'Home Garage',
    maxGridSize: 9,
    startingGridSize: 5,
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
export const MAX_RECYCLER_TECH_LEVEL = 4;
export const PETG_UNLOCK_COST_GEMS = 15;
export const PETG_UNLOCK_MIN_LEVEL = 3;

/** First N extrusions and first N prints are guaranteed to succeed (onboarding fairness) */
export const GUARANTEED_SAFE_EXTRUSIONS = 3;
export const GUARANTEED_SAFE_PRINTS = 3;

export const ACTIVE_MATERIALS: FilamentMaterial[] = ['pla', 'petg'];

/** Base per-material cycle durations (scaled globally by recyclerTechLevel speed multiplier) */
export const RECYCLER_CYCLE_MS: Record<FilamentMaterial, number> = {
  pla: 5000,
  petg: 20000,
};

/**
 * Filament Economy & Scaling Rule:
 * - Discrete Spools: 1 Spool = 1 Inventory Slot = 1 Finished Print.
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
    /** Base probability (0..1) of an extrusion clog failure before extruder reliability multiplier */
    baseFailRate: number;
    /** Quick-sell payout for 1 Spool */
    sellCoins: number;
  }
> = {
  pla: {
    label: 'PLA',
    color: '#38bdf8',
    hex: 0x14b8a6,
    rawCost: 0,
    baseFailRate: 0.20,
    sellCoins: 10,
  },
  petg: {
    label: 'PETG',
    color: '#c084fc',
    hex: 0xa855f7,
    rawCost: 2,
    baseFailRate: 0.25,
    sellCoins: 25,
  },
};

export const CONTRACT_SLOT_COUNT = 3;
export const CONTRACT_SKIP_COOLDOWN_MS = 15_000;

/**
 * Progressive unified Barn storage capacity tiers (1 Spool = 1 Finished Print = 1 Slot).
 * Tier 0 is the starting capacity of 15 slots.
 */
export const STORAGE_TIERS: StorageTierConfig[] = [
  { tier: 0, slots: 15, costCoins: 0, costGems: 0 },
  { tier: 1, slots: 25, costCoins: 100, costGems: 0 },
  { tier: 2, slots: 40, costCoins: 250, costGems: 5 },
  { tier: 3, slots: 60, costCoins: 500, costGems: 15 },
  { tier: 4, slots: 85, costCoins: 1000, costGems: 30 },
  { tier: 5, slots: 120, costCoins: 2000, costGems: 60 },
];

export function tileKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseTileKey(key: string, maxGridSize = GRID_ROWS): { row: number; col: number } | null {
  const parts = key.split(',');
  if (parts.length !== 2) return null;
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  if (row < 0 || row >= maxGridSize || col < 0 || col >= maxGridSize) return null;
  return { row, col };
}

export function buildCenteredSquareTiles(gridSize: number, maxGridSize = GRID_ROWS): string[] {
  const clamped = Math.max(1, Math.min(maxGridSize, Math.floor(gridSize)));
  const pad = Math.floor((maxGridSize - clamped) / 2);
  const keys: string[] = [];
  for (let r = pad; r < pad + clamped; r++) {
    for (let c = pad; c < pad + clamped; c++) {
      keys.push(tileKey(r, c));
    }
  }
  return keys;
}

export const STARTING_STATE = {
  coins: 100,
  gems: 0,
  filament: { pla: 2, petg: 0 } as FilamentStock,
  storageTier: 0,
  recyclerTechLevel: 1,
  petgUnlocked: false,
  facilityTier: 1,
  // Centered 5x5 inside the 9x9 Home Garage (rows 2..6, cols 2..6 = 25 tiles)
  unlockedTiles: buildCenteredSquareTiles(5, GRID_ROWS),
  placements: [
    { row: 3, col: 3, type: 'recycler' as MachineType },
    { row: 4, col: 4, type: 'printer' as MachineType },
  ],
} as const;

/**
 * Global Extruder Tech upgrades (Lv.1 -> Lv.4, applies to ALL Recyclers simultaneously).
 * Output is ALWAYS 1 Spool per cycle; upgrades strictly improve speed and reliability.
 */
export const RECYCLER_TECH_LEVELS: RecyclerTechLevelConfig[] = [
  { level: 1, minLevel: 1, cycleSpeedMultiplier: 1.0, failMultiplier: 1.0, spoolYield: 1, upgradeCostCoins: 0 },
  { level: 2, minLevel: 2, cycleSpeedMultiplier: 0.85, failMultiplier: 0.6, spoolYield: 1, upgradeCostCoins: 60 },
  { level: 3, minLevel: 3, cycleSpeedMultiplier: 0.70, failMultiplier: 0.3, spoolYield: 1, upgradeCostCoins: 150 },
  { level: 4, minLevel: 4, cycleSpeedMultiplier: 0.55, failMultiplier: 0.0, spoolYield: 1, upgradeCostCoins: 300 },
];

export const PRINTER_LEVELS: PrinterLevelConfig[] = [
  { level: 1, minLevel: 1, durationMultiplier: 1.0, failMultiplier: 1.0, coinMultiplier: 1.0, upgradeCostCoins: 0 },
  { level: 2, minLevel: 2, durationMultiplier: 0.85, failMultiplier: 0.6, coinMultiplier: 1.2, upgradeCostCoins: 100 },
  { level: 3, minLevel: 3, durationMultiplier: 0.7225, failMultiplier: 0.3, coinMultiplier: 1.44, upgradeCostCoins: 220 },
  { level: 4, minLevel: 4, durationMultiplier: 0.6141, failMultiplier: 0.0, coinMultiplier: 1.728, upgradeCostCoins: 400 },
  { level: 5, minLevel: 5, durationMultiplier: 0.522, failMultiplier: 0.0, coinMultiplier: 2.0736, upgradeCostCoins: 680 },
];

export const MACHINES: Record<MachineType, MachineConfig> = {
  recycler: {
    type: 'recycler',
    label: 'Filament Recycler',
    shortLabel: 'Recycler',
    description: 'Turns raw plastic bags into PLA (5s) or PETG (20s) filament.',
    costCoins: 50,
    powerDraw: 200,
    accentColor: '#14b8a6',
  },
  printer: {
    type: 'printer',
    label: 'Basic 3D Printer',
    shortLabel: 'Printer',
    description: 'Prints goods for contracts. Upgrade to Lv.2+ for PETG prints.',
    costCoins: 120,
    minLevel: 1,
    powerDraw: 300,
    accentColor: '#f97316',
  },
  cad_workstation: {
    type: 'cad_workstation',
    label: 'CAD Workstation',
    shortLabel: 'CAD Station',
    description: 'Designs .STL blueprints (0 filament, 0 Barn slots) for 2.5x custom orders.',
    costCoins: 250,
    minLevel: 5,
    powerDraw: 250,
    accentColor: '#06b6d4',
  },
};

export const BUILDABLE_MACHINE_TYPES: MachineType[] = [
  'recycler',
  'printer',
  'cad_workstation',
];

export function getMachineBuildCost(type: MachineType, existingCount: number): number {
  const base = MACHINES[type].costCoins;
  if (type === 'cad_workstation') {
    return base + Math.max(0, existingCount) * 125;
  }
  return base;
}

export const CAD_STATION_LEVELS: CadStationLevelConfig[] = [
  { level: 1, minLevel: 5, designSpeedMultiplier: 1.0, meshFailMultiplier: 1.0, upgradeCostCoins: 0 },
  { level: 2, minLevel: 5, designSpeedMultiplier: 0.75, meshFailMultiplier: 0.75, upgradeCostCoins: 350 },
  { level: 3, minLevel: 6, designSpeedMultiplier: 0.55, meshFailMultiplier: 0.5, upgradeCostCoins: 650 },
];

export const MAX_CAD_STATION_LEVEL = CAD_STATION_LEVELS.length;

export const CUSTOM_BLUEPRINTS: CustomBlueprintConfig[] = [
  {
    id: 'stl_bracket',
    name: 'Custom Bracket .STL',
    shortName: 'Bracket .STL',
    material: 'pla',
    designDurationMs: 12_000,
    outputPrintId: 'custom_bracket',
    accentColor: '#22d3ee',
    tagline: 'Precision mounting flange',
  },
  {
    id: 'stl_gearbox',
    name: 'Planetary Gearbox .STL',
    shortName: 'Gearbox .STL',
    material: 'pla',
    designDurationMs: 16_000,
    outputPrintId: 'custom_gearbox',
    accentColor: '#38bdf8',
    tagline: 'High-torque gear assembly',
  },
  {
    id: 'stl_enclosure',
    name: 'Sensor Enclosure .STL',
    shortName: 'Enclosure .STL',
    material: 'petg',
    designDurationMs: 20_000,
    outputPrintId: 'custom_enclosure',
    accentColor: '#f59e0b',
    tagline: 'Weather-sealed PETG housing',
  },
  {
    id: 'stl_drone_pod',
    name: 'Aero Drone Pod .STL',
    shortName: 'Drone Pod .STL',
    material: 'petg',
    designDurationMs: 24_000,
    outputPrintId: 'custom_drone_pod',
    accentColor: '#fb7185',
    tagline: 'Lightweight racing canopy',
  },
];

export const CUSTOM_BLUEPRINT_IDS: CustomBlueprintId[] = CUSTOM_BLUEPRINTS.map((b) => b.id);

export const CUSTOM_BLUEPRINT_MAP: Record<CustomBlueprintId, CustomBlueprintConfig> =
  CUSTOM_BLUEPRINTS.reduce(
    (acc, bp) => {
      acc[bp.id] = bp;
      return acc;
    },
    {} as Record<CustomBlueprintId, CustomBlueprintConfig>,
  );

export const PRINT_ORDERS: PrintOrderConfig[] = [
  {
    id: 'cable_clip',
    name: 'Cable Clip',
    shortName: 'Clips',
    material: 'pla',
    filamentCost: 1,
    durationMs: 20_000,
    minPrinterLevel: 1,
    rewardCoins: 35,
    quickSellCoins: 18,
    baseFailRate: 0.067,
    accentColor: '#38bdf8',
    tagline: 'Quick desk staple',
  },
  {
    id: 'mini_planter',
    name: 'Mini Planter',
    shortName: 'Planters',
    material: 'pla',
    filamentCost: 2,
    durationMs: 45_000,
    minPrinterLevel: 1,
    rewardCoins: 80,
    quickSellCoins: 38,
    baseFailRate: 0.10,
    accentColor: '#34d399',
    tagline: 'Faceted succulent pot',
  },
  {
    id: 'phone_stand',
    name: 'Phone Stand',
    shortName: 'Stands',
    material: 'pla',
    filamentCost: 3,
    durationMs: 90_000,
    minPrinterLevel: 1,
    rewardCoins: 175,
    quickSellCoins: 60,
    baseFailRate: 0.125,
    accentColor: '#818cf8',
    tagline: 'High-margin bestseller',
  },
  {
    id: 'car_phone_mount',
    name: 'Car Phone Mount',
    shortName: 'Mounts',
    material: 'petg',
    filamentCost: 1,
    durationMs: 45_000,
    minPrinterLevel: 2,
    rewardCoins: 115,
    quickSellCoins: 62,
    baseFailRate: 0.15,
    accentColor: '#fbbf24',
    tagline: 'Heat-resistant PETG',
  },
  {
    id: 'drone_frame',
    name: 'Drone Frame',
    shortName: 'Drones',
    material: 'petg',
    filamentCost: 2,
    durationMs: 90_000,
    minPrinterLevel: 2,
    rewardCoins: 220,
    quickSellCoins: 100,
    baseFailRate: 0.20,
    accentColor: '#fb7185',
    tagline: 'Tough FPV quad chassis',
  },
  // Custom CAD -> 3D Print Parts
  {
    id: 'custom_bracket',
    name: 'Custom Bracket',
    shortName: 'Brackets',
    material: 'pla',
    filamentCost: 1,
    durationMs: 12_000,
    minPrinterLevel: 1,
    rewardCoins: 85,
    quickSellCoins: 42,
    baseFailRate: 0.08,
    accentColor: '#22d3ee',
    tagline: 'CAD-fitted PLA mount',
    isCustom: true,
    requiredBlueprintId: 'stl_bracket',
  },
  {
    id: 'custom_gearbox',
    name: 'Planetary Gearbox',
    shortName: 'Gearboxes',
    material: 'pla',
    filamentCost: 1,
    durationMs: 16_000,
    minPrinterLevel: 1,
    rewardCoins: 125,
    quickSellCoins: 60,
    baseFailRate: 0.12,
    accentColor: '#38bdf8',
    tagline: 'Multi-gear CAD assembly',
    isCustom: true,
    requiredBlueprintId: 'stl_gearbox',
  },
  {
    id: 'custom_enclosure',
    name: 'Sensor Enclosure',
    shortName: 'Enclosures',
    material: 'petg',
    filamentCost: 1,
    durationMs: 18_000,
    minPrinterLevel: 2,
    rewardCoins: 185,
    quickSellCoins: 90,
    baseFailRate: 0.15,
    accentColor: '#f59e0b',
    tagline: 'Sealed PETG housing',
    isCustom: true,
    requiredBlueprintId: 'stl_enclosure',
  },
  {
    id: 'custom_drone_pod',
    name: 'Aero Drone Pod',
    shortName: 'Drone Pods',
    material: 'petg',
    filamentCost: 1,
    durationMs: 22_000,
    minPrinterLevel: 2,
    rewardCoins: 260,
    quickSellCoins: 125,
    baseFailRate: 0.18,
    accentColor: '#fb7185',
    tagline: 'Aerodynamic PETG shell',
    isCustom: true,
    requiredBlueprintId: 'stl_drone_pod',
  },
];

export const STANDARD_PRINT_ORDERS: PrintOrderConfig[] = PRINT_ORDERS.filter((o) => !o.isCustom);
export const CUSTOM_PRINT_ORDERS: PrintOrderConfig[] = PRINT_ORDERS.filter((o) => o.isCustom);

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
  'custom_bracket',
  'custom_gearbox',
  'custom_enclosure',
  'custom_drone_pod',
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
  // CAD .STL-Only Orders (0 filament, 0 Barn slots)
  {
    id: 'cad_freelance_bracket',
    customer: 'Robotics Lab (.STL)',
    items: [{ blueprintId: 'stl_bracket', qty: 1 }],
    rewardCoins: 140,
    rewardGems: 4,
    requiresCad: true,
    orderKind: 'stl_only',
  },
  {
    id: 'cad_freelance_gearbox',
    customer: 'RC Modder (.STL)',
    items: [{ blueprintId: 'stl_gearbox', qty: 1 }],
    rewardCoins: 195,
    rewardGems: 6,
    requiresCad: true,
    orderKind: 'stl_only',
  },
  {
    id: 'cad_freelance_enclosure',
    customer: 'IoT Startup (.STL)',
    items: [{ blueprintId: 'stl_enclosure', qty: 1 }],
    rewardCoins: 245,
    rewardGems: 8,
    requiresCad: true,
    orderKind: 'stl_only',
  },
  // Custom Design + Print Orders (2x-3x payouts + bonus Gems)
  {
    id: 'custom_robotics_bracket',
    customer: 'Prototype Studio',
    items: [{ orderId: 'custom_bracket', qty: 2 }],
    rewardCoins: 390,
    rewardGems: 11,
    requiresCad: true,
    orderKind: 'custom_print',
  },
  {
    id: 'custom_gearbox_run',
    customer: 'Automation Shop',
    items: [{ orderId: 'custom_gearbox', qty: 1 }],
    rewardCoins: 295,
    rewardGems: 9,
    requiresCad: true,
    orderKind: 'custom_print',
  },
  {
    id: 'custom_sensor_batch',
    customer: 'WeatherTech Co.',
    items: [{ orderId: 'custom_enclosure', qty: 1 }],
    rewardCoins: 420,
    rewardGems: 14,
    requiresPetg: true,
    requiresCad: true,
    orderKind: 'custom_print',
  },
  {
    id: 'custom_drone_team',
    customer: 'FPV Racing Team',
    items: [{ orderId: 'custom_drone_pod', qty: 1 }],
    rewardCoins: 580,
    rewardGems: 20,
    requiresPetg: true,
    requiresCad: true,
    orderKind: 'custom_print',
  },
];

export function createEmptyFilament(): FilamentStock {
  return { pla: 0, petg: 0 };
}

export function getTotalSpools(stock: FilamentStock): number {
  return Math.max(0, Math.floor(stock.pla ?? 0)) + Math.max(0, Math.floor(stock.petg ?? 0));
}

export function getTotalFinishedPrints(inventory: FinishedInventory): number {
  let total = 0;
  for (const id of ORDER_IDS) {
    total += Math.max(0, Math.floor(inventory[id] ?? 0));
  }
  return total;
}

/** Unified Barn slot usage: 1 Spool = 1 Finished Print = 1 Slot */
export function getUsedStorage(stock: FilamentStock, inventory: FinishedInventory): number {
  return getTotalSpools(stock) + getTotalFinishedPrints(inventory);
}

/** Per-spool quick-sell quote so players can always sell 1 spool (or more) to clear Barn space */
export function getFilamentSellQuote(
  material: FilamentMaterial,
  stockAmount: number,
  requestedSpools = 1,
): { spools: number; coins: number } {
  const safeStock = Math.max(0, Math.floor(stockAmount));
  if (safeStock <= 0) return { spools: 0, coins: 0 };
  const target = Math.max(1, Math.floor(requestedSpools));
  const spools = Math.min(safeStock, target);
  const coins = spools * MATERIAL_META[material].sellCoins;
  return { spools, coins };
}

export function createEmptyInventory(): FinishedInventory {
  return {
    cable_clip: 0,
    mini_planter: 0,
    phone_stand: 0,
    car_phone_mount: 0,
    drone_frame: 0,
    custom_bracket: 0,
    custom_gearbox: 0,
    custom_enclosure: 0,
    custom_drone_pod: 0,
  };
}

export function createEmptyCustomBlueprints(): CustomBlueprintsStock {
  return {
    stl_bracket: { count: 0, meshMultipliers: [] },
    stl_gearbox: { count: 0, meshMultipliers: [] },
    stl_enclosure: { count: 0, meshMultipliers: [] },
    stl_drone_pod: { count: 0, meshMultipliers: [] },
  };
}

export function getTotalCustomBlueprints(blueprints: CustomBlueprintsStock): number {
  let total = 0;
  for (const id of CUSTOM_BLUEPRINT_IDS) {
    total += Math.max(0, Math.floor(blueprints[id]?.count ?? 0));
  }
  return total;
}

export function clampCadStationLevel(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  return Math.max(1, Math.min(MAX_CAD_STATION_LEVEL, Math.floor(level)));
}

export function getCadStationLevelConfig(level: number): CadStationLevelConfig {
  const safe = clampCadStationLevel(level);
  return CAD_STATION_LEVELS[safe - 1];
}

export function getNextCadUpgradeCost(currentLevel: number): number | null {
  const safe = clampCadStationLevel(currentLevel);
  if (safe >= MAX_CAD_STATION_LEVEL) return null;
  return CAD_STATION_LEVELS[safe].upgradeCostCoins;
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
  _techLevel: number,
  _material: FutureFilamentMaterial = 'pla',
): number {
  return 1;
}

export function getFinalFailRate(baseFailRate: number, failMultiplier: number): number {
  return Math.max(0, Math.min(1, baseFailRate * failMultiplier));
}

export function getRecyclerFailRate(techLevel: number, material: FilamentMaterial): number {
  return getFinalFailRate(
    MATERIAL_META[material].baseFailRate,
    getRecyclerTechConfig(techLevel).failMultiplier,
  );
}

export function getPrinterFailRate(printerLevel: number, order: PrintOrderConfig): number {
  return getFinalFailRate(order.baseFailRate, getPrinterLevelConfig(printerLevel).failMultiplier);
}

export function formatFailPercent(rate: number): string {
  return `${Math.round(Math.max(0, Math.min(1, rate)) * 100)}%`;
}

/** Returns percentage reduction in fail risk from current to next multiplier (e.g. 1.0 -> 0.6 => 40) */
export function getReliabilityBoostPercent(curMult: number, nextMult: number): number {
  if (curMult <= 0) return 0;
  return Math.round((1 - nextMult / curMult) * 100);
}

export function getRecyclerCycleMsForTech(
  techLevel: number,
  material: FilamentMaterial = 'pla',
): number {
  const cfg = getRecyclerTechConfig(techLevel);
  return Math.max(1000, Math.round(RECYCLER_CYCLE_MS[material] * cfg.cycleSpeedMultiplier));
}

/** Exact seconds label for static cycle speeds (e.g. 4250ms -> '4.25s', 5000ms -> '5s') */
export function formatCycleSeconds(ms: number): string {
  const sec = Math.round(ms / 10) / 100;
  return `${Number.isInteger(sec) ? sec : Number(sec.toFixed(2))}s`;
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

export const MAX_STORAGE_TIER = STORAGE_TIERS.length - 1;

export function clampStorageTier(tier: number | undefined): number {
  if (typeof tier !== 'number' || !Number.isFinite(tier)) return 0;
  return Math.max(0, Math.min(MAX_STORAGE_TIER, Math.floor(tier)));
}

export function getMaxStorageForTier(tier: number): number {
  return STORAGE_TIERS[clampStorageTier(tier)].slots;
}

export function getNextStorageTier(currentTier: number): StorageUpgradeInfo | null {
  const safe = clampStorageTier(currentTier);
  if (safe >= MAX_STORAGE_TIER) return null;
  const cur = STORAGE_TIERS[safe];
  const next = STORAGE_TIERS[safe + 1];
  return {
    fromSlots: cur.slots,
    toSlots: next.slots,
    addedSlots: next.slots - cur.slots,
    costCoins: next.costCoins,
    costGems: next.costGems,
  };
}

/**
 * Progressive XP & Player Level system.
 * Lv.1 -> Lv.2 = 50 XP, scaling by 1.45x per level.
 */
export const XP_REWARDS = {
  spoolCollect: 1,
  cadDesign: 2,
  printCollect: 3,
  tileUnlock: 10,
  contractBase: 15,
  contractPerItem: 10,
} as const;

export const LEVEL_MILESTONES: Record<number, string> = {
  2: 'Machine Lv.2 Upgrades',
  3: 'PETG Filament',
  4: 'Machine Lv.4 Upgrades',
  5: 'CAD Workstation Unlocked!',
};

export const BASE_POWER_WATTS = 800;
export const POWER_PER_LEVEL_WATTS = 400;

export function getMaxPowerForLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return BASE_POWER_WATTS + (safe - 1) * POWER_PER_LEVEL_WATTS;
}

export function getRequiredLevelForPower(watts: number): number {
  if (watts <= BASE_POWER_WATTS) return 1;
  return 1 + Math.ceil((watts - BASE_POWER_WATTS) / POWER_PER_LEVEL_WATTS);
}

/** Sums the continuous Watt draw of all machines placed on the grid. */
export function getUsedPower(
  grid: readonly (readonly ({ type: MachineType } | null)[])[],
): number {
  let total = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell) {
        total += MACHINES[cell.type].powerDraw;
      }
    }
  }
  return total;
}

export function getXpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(50 * Math.pow(1.45, safe - 1));
}

export function getContractXpReward(
  items: ContractRequirement[],
  orderKind?: ContractOrderKind,
): number {
  const totalItems = items.reduce((sum, req) => sum + Math.max(0, req.qty), 0);
  const base = XP_REWARDS.contractBase + totalItems * XP_REWARDS.contractPerItem;
  if (orderKind === 'custom_print') return Math.round(base * 1.5);
  if (orderKind === 'stl_only') return Math.round(base * 1.2);
  return base;
}

/** Deterministic sparse clutter hash (~35% of locked tiles get props; ~65% stay clean dark floor) */
export function tileHasClutter(row: number, col: number): boolean {
  return (row * 31 + col * 17) % 100 < 35;
}

export function getFacilityConfig(tier: number): FacilityConfig {
  return FACILITIES.find((f) => f.tier === tier) ?? FACILITIES[0];
}

export const STARTING_UNLOCKED_TILE_COUNT = 25;

/** Checks if `"row,col"` is inside `unlockedTiles`. */
export function isTileUnlocked(
  row: number,
  col: number,
  unlockedTiles: readonly string[],
): boolean {
  return unlockedTiles.includes(tileKey(row, col));
}

/**
 * Returns true if (row, col) is currently locked AND shares an orthogonal
 * edge (North, South, East, or West) with at least one unlocked tile.
 */
export function isFrontierTile(
  row: number,
  col: number,
  unlockedTiles: readonly string[],
  maxGridSize = GRID_ROWS,
): boolean {
  if (row < 0 || row >= maxGridSize || col < 0 || col >= maxGridSize) return false;
  const set = new Set(unlockedTiles);
  if (set.has(tileKey(row, col))) return false;
  return (
    set.has(tileKey(row - 1, col)) ||
    set.has(tileKey(row + 1, col)) ||
    set.has(tileKey(row, col - 1)) ||
    set.has(tileKey(row, col + 1))
  );
}

/**
 * Progressive tile-by-tile clearing cost beyond the initial 25 tiles:
 * - First 16 extra tiles (`n < 16`): Coins only (`25 + 15 * n`).
 * - Remaining tiles (`n >= 16`): Coins (`265 + 25 * (n - 16)`) + Gems (`min(5, 1 + floor((n - 16) / 10))`).
 */
export function getNextTileUnlockCost(unlockedCount: number): { coins: number; gems: number } {
  const n = Math.max(0, Math.floor(unlockedCount) - STARTING_UNLOCKED_TILE_COUNT);
  if (n < 16) {
    return { coins: 25 + 15 * n, gems: 0 };
  }
  return {
    coins: 265 + 25 * (n - 16),
    gems: Math.min(5, 1 + Math.floor((n - 16) / 10)),
  };
}

/**
 * Computes min/max row & col across `unlockedTiles`, padded by +1 tile on every
 * side (clamped to `0..maxGridSize-1`) so frontier tiles stay visible and tappable.
 */
export function getUnlockedBoundingBox(
  unlockedTiles: readonly string[],
  maxGridSize = GRID_ROWS,
): { minRow: number; maxRow: number; minCol: number; maxCol: number } {
  let minR = maxGridSize - 1;
  let maxR = 0;
  let minC = maxGridSize - 1;
  let maxC = 0;
  let found = false;

  for (const key of unlockedTiles) {
    const parsed = parseTileKey(key, maxGridSize);
    if (!parsed) continue;
    found = true;
    if (parsed.row < minR) minR = parsed.row;
    if (parsed.row > maxR) maxR = parsed.row;
    if (parsed.col < minC) minC = parsed.col;
    if (parsed.col > maxC) maxC = parsed.col;
  }

  if (!found) {
    const center = Math.floor(maxGridSize / 2);
    const half = 2;
    return {
      minRow: Math.max(0, center - half - 1),
      maxRow: Math.min(maxGridSize - 1, center + half + 1),
      minCol: Math.max(0, center - half - 1),
      maxCol: Math.min(maxGridSize - 1, center + half + 1),
    };
  }

  return {
    minRow: Math.max(0, minR - 1),
    maxRow: Math.min(maxGridSize - 1, maxR + 1),
    minCol: Math.max(0, minC - 1),
    maxCol: Math.min(maxGridSize - 1, maxC + 1),
  };
}
