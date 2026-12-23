/**
 * Centralized Season 1 Story Config for Fine Print.
 * All cast metadata, 4-panel comic intro storyboard, milestone beats (Lv. 1-10),
 * and customer order micro-flavor live here so future seasons append cleanly.
 */

export type CharacterId = 'gus' | 'nora' | 'hank' | 'bea' | 'sterling';

export type DialogueMood = 'neutral' | 'happy' | 'smug' | 'shock';

export type IntroSceneVisualKey =
  | 'keys_to_garage'
  | 'the_setup'
  | 'the_rival_flyer'
  | 'fine_print';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  role: string;
  accentColor: string;
  badgeBg: string;
  borderColor: string;
  /** Pitch multiplier passed to dialogueBlip SFX */
  voicePitch: number;
}

export interface StoryBubble {
  speaker: CharacterId;
  text: string;
  mood?: DialogueMood;
}

export interface IntroPanelConfig {
  panelId: IntroSceneVisualKey;
  title: string;
  sceneVisual: IntroSceneVisualKey;
  bubbles: StoryBubble[];
  ctaLabel?: string;
}

export type StoryBeatId =
  | 'first_failure'
  | 'level_2'
  | 'level_3'
  | 'level_4'
  | 'level_5'
  | 'first_custom_stl'
  | 'level_7'
  | 'level_9'
  | 'level_10_finale';

export interface StoryBeatConfig {
  id: StoryBeatId;
  season: number;
  title: string;
  unlockHint: string;
  bubbles: StoryBubble[];
  rewardCoins?: number;
  rewardGems?: number;
  grantsExpoTrophy?: boolean;
}

export const CHARACTER_META: Record<CharacterId, CharacterMeta> = {
  gus: {
    id: 'gus',
    name: 'Uncle Gus',
    role: 'Retired Tinkerer',
    accentColor: '#fbbf24',
    badgeBg: 'bg-amber-950/80 text-amber-200',
    borderColor: 'border-amber-400/60',
    voicePitch: 0.86,
  },
  nora: {
    id: 'nora',
    name: 'Nora',
    role: 'Robotics Club Captain',
    accentColor: '#22d3ee',
    badgeBg: 'bg-cyan-950/80 text-cyan-200',
    borderColor: 'border-cyan-400/60',
    voicePitch: 1.22,
  },
  hank: {
    id: 'hank',
    name: 'Hank',
    role: 'Block Electrician',
    accentColor: '#fb923c',
    badgeBg: 'bg-orange-950/80 text-orange-200',
    borderColor: 'border-orange-400/60',
    voicePitch: 0.78,
  },
  bea: {
    id: 'bea',
    name: 'Nana Bea',
    role: 'Neighborhood Regular',
    accentColor: '#34d399',
    badgeBg: 'bg-emerald-950/80 text-emerald-200',
    borderColor: 'border-emerald-400/60',
    voicePitch: 1.08,
  },
  sterling: {
    id: 'sterling',
    name: 'Sterling',
    role: 'MegaPrint CEO',
    accentColor: '#818cf8',
    badgeBg: 'bg-indigo-950/85 text-indigo-200',
    borderColor: 'border-indigo-400/65',
    voicePitch: 1.14,
  },
};

export const INTRO_STORYBOARD_PANELS: IntroPanelConfig[] = [
  {
    panelId: 'keys_to_garage',
    title: 'Keys to the Garage',
    sceneVisual: 'keys_to_garage',
    bubbles: [
      {
        speaker: 'gus',
        mood: 'happy',
        text: "Kid, I retired to the coast. The garage is yours—oh, and don't toss those mystery crates. I definitely lost spare spools and coins under there.",
      },
    ],
  },
  {
    panelId: 'the_setup',
    title: 'The Setup',
    sceneVisual: 'the_setup',
    bubbles: [
      {
        speaker: 'gus',
        mood: 'neutral',
        text: 'One rattling printer, a fuse box older than my flip phone, and… literally one spool left.',
      },
    ],
  },
  {
    panelId: 'the_rival_flyer',
    title: 'The Rival Flyer',
    sceneVisual: 'the_rival_flyer',
    bubbles: [
      {
        speaker: 'sterling',
        mood: 'smug',
        text: 'Why wait five minutes for a neighbor when MegaPrint ships in 7–10 business days? (*fees & small-part surcharges apply).',
      },
    ],
  },
  {
    panelId: 'fine_print',
    title: 'Fine Print',
    sceneVisual: 'fine_print',
    bubbles: [
      {
        speaker: 'gus',
        mood: 'happy',
        text: "Nobody reads their fine print—so let's give the block ours. Show 'em what one garage can build.",
      },
    ],
    ctaLabel: 'Start Printing',
  },
];

export const SEASON_1_BEATS: StoryBeatConfig[] = [
  {
    id: 'first_failure',
    season: 1,
    title: "Classic Bird's Nest",
    unlockHint: 'Triggers on your first spaghetti print or extruder clog',
    bubbles: [
      {
        speaker: 'gus',
        mood: 'shock',
        text: "Ah, a classic plastic bird's nest. Happens to all of us. Clear it, sigh dramatically, and keep going.",
      },
    ],
  },
  {
    id: 'level_2',
    season: 1,
    title: 'Breaker Swap',
    unlockHint: 'Unlocks at Player Lv. 2',
    bubbles: [
      {
        speaker: 'hank',
        mood: 'neutral',
        text: "Surprised you haven't tripped the whole street yet. Swapped you up to a 1,200W breaker—please don't plug in a waffle iron.",
      },
    ],
  },
  {
    id: 'level_3',
    season: 1,
    title: 'Melted in the Sun',
    unlockHint: 'Unlocks at Player Lv. 3',
    bubbles: [
      {
        speaker: 'nora',
        mood: 'shock',
        text: 'My PLA dashboard clip melted into modern art in the afternoon sun! Got anything tougher? Say… PETG?',
      },
    ],
  },
  {
    id: 'level_4',
    season: 1,
    title: 'Ask the Garage',
    unlockHint: 'Unlocks at Player Lv. 4',
    bubbles: [
      {
        speaker: 'bea',
        mood: 'happy',
        text: "Half the block stopped waiting a week for MegaPrint and just says, 'Ask the garage.' My 1998 blender still lives because of you!",
      },
    ],
  },
  {
    id: 'level_5',
    season: 1,
    title: 'CAD Engineering',
    unlockHint: 'Unlocks at Player Lv. 5',
    bubbles: [
      {
        speaker: 'sterling',
        mood: 'smug',
        text: 'Cute hobby floor. Call me when a tiny garage can handle real CAD engineering.',
      },
      {
        speaker: 'gus',
        mood: 'happy',
        text: "Funny timing—I just dug out my CAD Workstation key. Let's make Sterling regret that flyer.",
      },
    ],
  },
  {
    id: 'first_custom_stl',
    season: 1,
    title: 'Zero Waste Engineering',
    unlockHint: 'Deliver your first custom .STL or CAD Print order',
    bubbles: [
      {
        speaker: 'nora',
        mood: 'happy',
        text: 'Wait—you sent a custom .STL with zero wasted plastic and zero shelf space? Take my tip, you legend.',
      },
    ],
  },
  {
    id: 'level_7',
    season: 1,
    title: 'Humid Forecast',
    unlockHint: 'Unlocks at Player Lv. 7',
    bubbles: [
      {
        speaker: 'gus',
        mood: 'neutral',
        text: 'Humid week ahead… raw filament gets grumpy fast. Remind me to tell you about dryer extruders next.',
      },
    ],
  },
  {
    id: 'level_9',
    season: 1,
    title: 'Maker Expo Invite',
    unlockHint: 'Unlocks at Player Lv. 9',
    bubbles: [
      {
        speaker: 'nora',
        mood: 'happy',
        text: "Big news! The town nominated our garage for the Local Maker Expo—right across the aisle from MegaPrint's glossy booth.",
      },
    ],
  },
  {
    id: 'level_10_finale',
    season: 1,
    title: 'Season 1 Finale: The Maker Expo',
    unlockHint: 'Unlocks at Player Lv. 10',
    rewardCoins: 500,
    rewardGems: 25,
    grantsExpoTrophy: true,
    bubbles: [
      {
        speaker: 'sterling',
        mood: 'shock',
        text: "Lucky streak! Just wait till the city sees MegaPrint's subscription plans…",
      },
      {
        speaker: 'gus',
        mood: 'happy',
        text: "Season One's in the bag, kid. The neighborhood voted for the fine print. Grab your Expo trophy—bigger commissions are coming.",
      },
    ],
  },
];

export const SEASON_1_BEAT_MAP: Record<StoryBeatId, StoryBeatConfig> = SEASON_1_BEATS.reduce(
  (acc, beat) => {
    acc[beat.id] = beat;
    return acc;
  },
  {} as Record<StoryBeatId, StoryBeatConfig>,
);

export const STORY_BEAT_IDS: StoryBeatId[] = SEASON_1_BEATS.map((b) => b.id);

export function isStoryBeatId(value: unknown): value is StoryBeatId {
  return typeof value === 'string' && value in SEASON_1_BEAT_MAP;
}

/**
 * Compact 4-6 word neighborhood flavor notes shown occasionally on Customer Order cards.
 */
export const CHARACTER_ORDER_FLAVOR: string[] = [
  'Before robotics finals!',
  'Blender lid died again.',
  'Fuse box bracket #4',
  'No MegaPrint wait, please!',
  'Check the tolerances twice.',
  'Shelves need neat clips.',
  'Uncle Gus said ask you.',
  'Needs to survive summer heat.',
  'Spare part for club demo!',
];

export function getOrderFlavorLine(contractId: string): string | null {
  // Deterministic ~60% attach rate based on contractId so cards feel varied and uncluttered
  let hash = 0;
  for (let i = 0; i < contractId.length; i++) {
    hash = (hash * 31 + contractId.charCodeAt(i)) >>> 0;
  }
  if (hash % 10 >= 6) return null;
  return CHARACTER_ORDER_FLAVOR[hash % CHARACTER_ORDER_FLAVOR.length];
}

export const BOOT_LOADING_LINES: string[] = [
  'Heating nozzle…',
  "Checking Uncle Gus's mystery crates…",
  'Checking breaker wattage…',
  'Untangling spools…',
  'Leveling build plate…',
];
