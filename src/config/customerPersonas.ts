import type {
  ContractOrderKind,
  ContractRequirement,
  CustomBlueprintId,
  FilamentMaterial,
  OrderId,
  PrintOrderConfig,
} from './gameConfig';

/**
 * Single source of truth for all 9 neighborhood characters (story cast + order regulars).
 * Note: Star ratings, loyalty meters, and tip multipliers are intentionally deferred;
 * orders persist `customerId` so loyalty can layer on later without a rewrite.
 */
export type CharacterId =
  | 'gus'
  | 'nora'
  | 'hank'
  | 'bea'
  | 'sterling'
  | 'mina'
  | 'marco'
  | 'iris'
  | 'theo';

export type PortraitMood = 'neutral' | 'happy' | 'smug' | 'shock';

export type OrderFlavorTag =
  | 'cable_clip'
  | 'pla'
  | 'petg'
  | 'stl_only'
  | 'custom_print'
  | 'bundle'
  | 'default';

export interface DeliveryReaction {
  text: string;
  mood: Exclude<PortraitMood, 'neutral'>;
}

export interface CustomerOrderAffinity {
  orderKinds: ContractOrderKind[];
  preferredMaterials: FilamentMaterial[];
  preferredOrderIds: OrderId[];
  preferredBlueprintIds?: CustomBlueprintId[];
  preferBundle?: boolean;
  /** Gentle optional coin scaling kept strictly within existing curve */
  rewardMultiplier?: number;
}

export interface CustomerPersona {
  id: CharacterId;
  name: string;
  role: string;
  shortBio: string;
  accentColor: string;
  badgeBg: string;
  borderColor: string;
  voicePitch: number;
  unlockLevel: number;
  requiresCad?: boolean;
  prefersLabel: string;
  /** Relative selection weight when choosing next customer */
  spawnWeight: number;
  orderAffinity: CustomerOrderAffinity;
  flavorByTag: Partial<Record<OrderFlavorTag, string[]>> & { default: string[] };
  deliveryReactions: DeliveryReaction[];
}

export const CUSTOMER_IDS: CharacterId[] = [
  'bea',
  'gus',
  'hank',
  'nora',
  'mina',
  'iris',
  'marco',
  'theo',
  'sterling',
];

export const CUSTOMER_PERSONAS: Record<CharacterId, CustomerPersona> = {
  bea: {
    id: 'bea',
    name: 'Nana Bea',
    role: 'Neighborhood Regular',
    shortBio: 'Keeps her 1998 blender, garden latch, and reading lamp running cleanly.',
    accentColor: '#34d399',
    badgeBg: 'bg-emerald-950/80 text-emerald-200',
    borderColor: 'border-emerald-400/60',
    voicePitch: 1.08,
    unlockLevel: 1,
    prefersLabel: 'Household PLA',
    spawnWeight: 1.15,
    orderAffinity: {
      orderKinds: ['standard'],
      preferredMaterials: ['pla'],
      preferredOrderIds: ['cable_clip', 'mini_planter'],
      preferBundle: false,
    },
    flavorByTag: {
      cable_clip: ['Tidy up my lamp cord.', 'One neat clip, dear.'],
      pla: ['Blender lid died again.', 'Much faster than mail order!'],
      default: ['Simple fix for the kitchen.', 'No MegaPrint wait, please!'],
    },
    deliveryReactions: [
      { text: 'Fits like a glove!', mood: 'happy' },
      { text: 'Bless this garage!', mood: 'happy' },
      { text: 'Right on time!', mood: 'happy' },
    ],
  },

  gus: {
    id: 'gus',
    name: 'Uncle Gus',
    role: 'Retired Tinkerer',
    shortBio: 'Passed down the garage keys and still invents odd multi-part errands.',
    accentColor: '#fbbf24',
    badgeBg: 'bg-amber-950/80 text-amber-200',
    borderColor: 'border-amber-400/60',
    voicePitch: 0.86,
    unlockLevel: 1,
    prefersLabel: 'Bundles & Oddballs',
    spawnWeight: 1.0,
    orderAffinity: {
      orderKinds: ['standard'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['cable_clip', 'mini_planter', 'phone_stand'],
      preferBundle: true,
    },
    flavorByTag: {
      cable_clip: ['Quick bench clip test!', 'Keep the shop bench tidy.'],
      bundle: ['Odd little shop combo!', 'Workshop drawer needs both.'],
      petg: ['Coastal air eats weak plastic.', 'Tougher batch for the porch!'],
      default: ['Just a hunch—print this!', 'Uncle Gus approves!'],
    },
    deliveryReactions: [
      { text: "Chef's kiss, kid!", mood: 'happy' },
      { text: 'Just like old times!', mood: 'happy' },
      { text: 'Wait—that actually fit!', mood: 'shock' },
    ],
  },

  hank: {
    id: 'hank',
    name: 'Hank',
    role: 'Block Electrician',
    shortBio: 'Upgrades neighborhood fuse boxes and trusts heat-resistant parts.',
    accentColor: '#fb923c',
    badgeBg: 'bg-orange-950/80 text-orange-200',
    borderColor: 'border-orange-400/60',
    voicePitch: 0.78,
    unlockLevel: 1,
    prefersLabel: 'Utility & PETG Mounts',
    spawnWeight: 1.0,
    orderAffinity: {
      orderKinds: ['standard'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['cable_clip', 'car_phone_mount'],
      preferBundle: false,
    },
    flavorByTag: {
      cable_clip: ['Fuse box clip #4', 'Hold the trunk conduit down.'],
      petg: ['Dashboard cab gets 140F hot.', 'Needs tough PETG for the van.'],
      default: ['Keep the wiring clean.', 'Don’t skimp on infill.'],
    },
    deliveryReactions: [
      { text: 'Breaker survived. Nice.', mood: 'happy' },
      { text: 'Solid tolerance.', mood: 'happy' },
      { text: 'Good enough for code.', mood: 'smug' },
    ],
  },

  nora: {
    id: 'nora',
    name: 'Nora',
    role: 'Robotics Club Captain',
    shortBio: 'Lives on tight deadlines before scrimmages and loves custom .STL meshes.',
    accentColor: '#22d3ee',
    badgeBg: 'bg-cyan-950/80 text-cyan-200',
    borderColor: 'border-cyan-400/60',
    voicePitch: 1.22,
    unlockLevel: 1,
    prefersLabel: 'Robotics & .STL Parts',
    spawnWeight: 1.15,
    orderAffinity: {
      orderKinds: ['stl_only', 'custom_print', 'standard'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['cable_clip', 'phone_stand', 'custom_gearbox', 'custom_bracket'],
      preferredBlueprintIds: ['stl_gearbox', 'stl_bracket'],
      preferBundle: false,
    },
    flavorByTag: {
      stl_only: ['Need CAD mesh before finals!', 'Digital file—zero wasted plastic!'],
      custom_print: ['Robot arm needs custom fit!', 'Check the tolerances twice.'],
      cable_clip: ['Harness clips for chassis!', 'Spare wires dragging everywhere.'],
      default: ['Before robotics finals!', 'Spare part for club demo!'],
    },
    deliveryReactions: [
      { text: 'Faster than MegaPrint!', mood: 'happy' },
      { text: 'Sub-millimeter clean!', mood: 'happy' },
      { text: 'Club finals saved!', mood: 'shock' },
    ],
  },

  mina: {
    id: 'mina',
    name: 'Mina',
    role: 'Corner Café Owner',
    shortBio: 'Keeps the espresso counter organized with custom stands and cord clips.',
    accentColor: '#f59e0b',
    badgeBg: 'bg-amber-950/80 text-amber-200',
    borderColor: 'border-amber-500/60',
    voicePitch: 1.16,
    unlockLevel: 1,
    prefersLabel: 'Café Holders & Stands',
    spawnWeight: 1.05,
    orderAffinity: {
      orderKinds: ['standard'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['cable_clip', 'mini_planter', 'phone_stand', 'car_phone_mount'],
      preferBundle: true,
    },
    flavorByTag: {
      cable_clip: ['Drip-tray cord needs taming.', 'Cleaner POS counter cables!'],
      pla: ['Succulent pot for window sill!', 'Stand for tablet register.'],
      petg: ['Near the espresso steam wand!', 'Heat-safe holder for delivery.'],
      default: ['Before the morning rush!', 'Fresh coffee on your tab!'],
    },
    deliveryReactions: [
      { text: 'Espresso’s on me!', mood: 'happy' },
      { text: 'Counter looks spotless!', mood: 'happy' },
      { text: 'Way quicker than shipping!', mood: 'happy' },
    ],
  },

  iris: {
    id: 'iris',
    name: 'Iris',
    role: 'Balcony Gardener',
    shortBio: 'Fills every sunny railing with succulents, trellises, and weather clips.',
    accentColor: '#84cc16',
    badgeBg: 'bg-lime-950/80 text-lime-200',
    borderColor: 'border-lime-500/60',
    voicePitch: 1.05,
    unlockLevel: 2,
    prefersLabel: 'Planters & Sun Clips',
    spawnWeight: 1.0,
    orderAffinity: {
      orderKinds: ['standard'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['mini_planter', 'cable_clip', 'car_phone_mount'],
      preferBundle: false,
    },
    flavorByTag: {
      petg: ['Needs to survive summer sun.', 'UV-tough mount for balcony rail.'],
      pla: ['Propagating new jade cuttings!', 'Match the sage railing pots.'],
      default: ['Before the seedlings sprout!', 'Balcony shelf needs another pot.'],
    },
    deliveryReactions: [
      { text: 'Plants love it!', mood: 'happy' },
      { text: 'So crisp and tidy!', mood: 'happy' },
      { text: 'Even greener balcony!', mood: 'happy' },
    ],
  },

  marco: {
    id: 'marco',
    name: 'Marco',
    role: 'Bike Mechanic',
    shortBio: 'Builds rugged commuter racks and brackets that shrug off potholes.',
    accentColor: '#14b8a6',
    badgeBg: 'bg-teal-950/80 text-teal-200',
    borderColor: 'border-teal-400/60',
    voicePitch: 0.94,
    unlockLevel: 3,
    prefersLabel: 'Rugged PETG & Brackets',
    spawnWeight: 1.0,
    orderAffinity: {
      orderKinds: ['standard', 'custom_print'],
      preferredMaterials: ['petg', 'pla'],
      preferredOrderIds: ['car_phone_mount', 'cable_clip', 'custom_bracket'],
      preferredBlueprintIds: ['stl_bracket'],
      preferBundle: false,
    },
    flavorByTag: {
      petg: ['Commuter clamp sees rain!', 'Tough PETG for trail vibes.'],
      custom_print: ['Custom rack flange spacing.', 'CAD bracket for touring fork.'],
      cable_clip: ['Route brake housing neatly.', 'Clean bar tape cable clip.'],
      default: ['Built to eat potholes.', 'Lock it tight, zero rattle!'],
    },
    deliveryReactions: [
      { text: 'Bombproof tolerances!', mood: 'happy' },
      { text: 'Zero rattle. Clean!', mood: 'happy' },
      { text: 'Better than OEM!', mood: 'smug' },
    ],
  },

  theo: {
    id: 'theo',
    name: 'Theo',
    role: 'Weekend Drone Hobbyist',
    shortBio: 'Crashes micro-quads in the park every Sunday and prints replacements Monday.',
    accentColor: '#38bdf8',
    badgeBg: 'bg-sky-950/80 text-sky-200',
    borderColor: 'border-sky-400/60',
    voicePitch: 1.12,
    unlockLevel: 4,
    prefersLabel: 'Drone Frames & .STL',
    spawnWeight: 1.0,
    orderAffinity: {
      orderKinds: ['custom_print', 'stl_only', 'standard'],
      preferredMaterials: ['petg', 'pla'],
      preferredOrderIds: ['drone_frame', 'custom_drone_pod', 'cable_clip'],
      preferredBlueprintIds: ['stl_drone_pod', 'stl_enclosure'],
      preferBundle: false,
    },
    flavorByTag: {
      stl_only: ['Need low-drag canopy .STL!', 'Send mesh before Sunday pack!'],
      custom_print: ['Shed 4 grams off the pod!', 'FPV canopy clipped a goalpost.'],
      petg: ['Clipped another oak branch…', 'Spare PETG quad chassis ASAP!'],
      default: ['Park test flight at noon!', 'Keep it light and stiff!'],
    },
    deliveryReactions: [
      { text: 'Ready for takeoff!', mood: 'happy' },
      { text: 'So featherweight!', mood: 'shock' },
      { text: 'Back in the air!', mood: 'happy' },
    ],
  },

  sterling: {
    id: 'sterling',
    name: 'Sterling',
    role: 'MegaPrint CEO',
    shortBio: 'Sends smug "stress-test" CAD orders from across town to test your shop.',
    accentColor: '#818cf8',
    badgeBg: 'bg-indigo-950/85 text-indigo-200',
    borderColor: 'border-indigo-400/65',
    voicePitch: 1.14,
    unlockLevel: 5,
    requiresCad: true,
    prefersLabel: 'Rare Custom Stress Tests',
    spawnWeight: 0.45,
    orderAffinity: {
      orderKinds: ['custom_print'],
      preferredMaterials: ['pla', 'petg'],
      preferredOrderIds: ['custom_enclosure', 'custom_gearbox', 'custom_drone_pod', 'custom_bracket'],
      preferredBlueprintIds: ['stl_enclosure', 'stl_gearbox', 'stl_drone_pod', 'stl_bracket'],
      rewardMultiplier: 1.1,
    },
    flavorByTag: {
      custom_print: ['Let’s stress-test your tiny CAD.', 'Doubt a garage hits this spec.'],
      stl_only: ['Show me your mesh topology.'],
      default: ['7-day shipping beats you. Surely.', 'Corporate QC awaits.'],
    },
    deliveryReactions: [
      { text: 'Barely acceptable.', mood: 'smug' },
      { text: 'Wait—that worked?', mood: 'shock' },
      { text: 'Hmph. Clean surface.', mood: 'smug' },
    ],
  },
};

export const CUSTOMER_PERSONA_LIST: CustomerPersona[] = CUSTOMER_IDS.map(
  (id) => CUSTOMER_PERSONAS[id],
);

/** Alias exported so storyConfig.ts shares the single unified cast registry */
export const CHARACTER_META = CUSTOMER_PERSONAS;

export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && value in CUSTOMER_PERSONAS;
}

export function isPortraitMood(value: unknown): value is PortraitMood {
  return value === 'neutral' || value === 'happy' || value === 'smug' || value === 'shock';
}

export function isPersonaEligible(
  persona: CustomerPersona,
  playerLevel: number,
  cadPlaced: boolean,
): boolean {
  if (playerLevel < persona.unlockLevel) return false;
  if (persona.requiresCad && !cadPlaced) return false;
  return true;
}

export function getPersonaUnlockLabel(persona: CustomerPersona): string {
  if (persona.requiresCad) {
    return `Shows up at Lv. ${persona.unlockLevel} + CAD`;
  }
  return `Shows up at Lv. ${persona.unlockLevel}`;
}

export function getOrderFlavorTags(
  orderKind: ContractOrderKind | undefined,
  items: ContractRequirement[],
  printOrderMap: Record<OrderId, PrintOrderConfig>,
): OrderFlavorTag[] {
  const tags: OrderFlavorTag[] = [];
  if (orderKind === 'stl_only') tags.push('stl_only');
  if (orderKind === 'custom_print') tags.push('custom_print');
  const totalQty = items.reduce((sum, req) => sum + req.qty, 0);
  if (items.length > 1 || totalQty >= 2) {
    tags.push('bundle');
  }
  if (items.some((req) => req.orderId === 'cable_clip')) {
    tags.push('cable_clip');
  }
  const hasPetg = items.some((req) => {
    if (req.orderId) return printOrderMap[req.orderId]?.material === 'petg';
    return req.blueprintId === 'stl_enclosure' || req.blueprintId === 'stl_drone_pod';
  });
  tags.push(hasPetg ? 'petg' : 'pla');
  tags.push('default');
  return tags;
}

export function pickPersonaFlavorLine(
  customerId: CharacterId,
  tags: OrderFlavorTag[],
): string {
  const persona = CUSTOMER_PERSONAS[customerId];
  for (const tag of tags) {
    const pool = persona.flavorByTag[tag];
    if (pool && pool.length > 0) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }
  const fallback = persona.flavorByTag.default;
  return fallback[Math.floor(Math.random() * fallback.length)] ?? 'Fresh off the bed!';
}

export function pickPersonaDeliveryReaction(customerId: CharacterId): DeliveryReaction {
  const pool = CUSTOMER_PERSONAS[customerId].deliveryReactions;
  return pool[Math.floor(Math.random() * pool.length)] ?? { text: 'Awesome print!', mood: 'happy' };
}

/** Backfills missing customerId safely on saveVersion <= 8 migrations */
export function matchLegacyCustomerId(
  customerName: string,
  playerLevel: number,
  cadPlaced: boolean,
): CharacterId {
  const lower = customerName.toLowerCase();
  if (lower.includes('gus')) return 'gus';
  if (lower.includes('bea')) return 'bea';
  if (lower.includes('hank')) return 'hank';
  if (lower.includes('nora') || lower.includes('robotics')) return 'nora';
  if (lower.includes('sterling') || lower.includes('megaprint')) return 'sterling';
  if (lower.includes('mina') || lower.includes('cafe') || lower.includes('café')) return 'mina';
  if (lower.includes('marco') || lower.includes('bike')) return 'marco';
  if (lower.includes('iris') || lower.includes('plant')) return 'iris';
  if (lower.includes('theo') || lower.includes('drone') || lower.includes('fpv')) return 'theo';
  if (lower.includes('office') || lower.includes('desk') || lower.includes('indie')) return 'nora';
  if (lower.includes('cozy') || lower.includes('apartment')) return 'bea';
  if (lower.includes('driver') || lower.includes('road')) return 'hank';

  const eligible = CUSTOMER_PERSONA_LIST.filter((p) => isPersonaEligible(p, playerLevel, cadPlaced));
  let hash = 0;
  for (let i = 0; i < customerName.length; i++) {
    hash = (hash * 31 + customerName.charCodeAt(i)) >>> 0;
  }
  return (eligible[hash % Math.max(1, eligible.length)] ?? CUSTOMER_PERSONAS.bea).id;
}
