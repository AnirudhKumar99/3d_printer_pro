/**
 * Centralized, data-driven tutorial & contextual tip registry for PrintFarm.
 * All onboarding steps and one-time feature tips MUST be registered here
 * and rendered strictly via `src/components/TutorialPopup.tsx`.
 */
export type CoreTutorialStepId =
  | 'load_raw'
  | 'collect_spool'
  | 'start_print'
  | 'collect_print'
  | 'deliver_order';

export type ContextualTipId =
  | 'first_failure'
  | 'frontier_tile'
  | 'power_cap'
  | 'barn_full';

export type TutorialIconId =
  | 'pla_bag'
  | 'spool'
  | 'printer'
  | 'print_part'
  | 'send_order'
  | 'warning_fail'
  | 'frontier_tile'
  | 'power_bolt'
  | 'storage_box';

export type TutorialTargetHint =
  | 'pla_bag'
  | 'extruder'
  | 'printer'
  | 'deliver_order'
  | 'frontier_tile'
  | 'power_gauge'
  | 'storage_pill'
  | 'failed_machine';

export interface CoreTutorialStep {
  id: CoreTutorialStepId;
  title: string;
  instruction: string;
  iconId: TutorialIconId;
  targetHint: TutorialTargetHint;
}

export interface ContextualTipConfig {
  id: ContextualTipId;
  title: string;
  instruction: string;
  iconId: TutorialIconId;
  targetHint: TutorialTargetHint;
}

export const CORE_TUTORIAL_STEPS: CoreTutorialStep[] = [
  {
    id: 'load_raw',
    title: 'Load Raw Material',
    instruction: 'Drag the PLA bag onto the Extruder.',
    iconId: 'pla_bag',
    targetHint: 'pla_bag',
  },
  {
    id: 'collect_spool',
    title: 'Collect Spool',
    instruction: 'Once ready, tap or sweep the finished spool into your Barn.',
    iconId: 'spool',
    targetHint: 'extruder',
  },
  {
    id: 'start_print',
    title: 'Start a Print',
    instruction: 'Tap your 3D Printer and pick a part matching a Customer Order.',
    iconId: 'printer',
    targetHint: 'printer',
  },
  {
    id: 'collect_print',
    title: 'Collect Print',
    instruction: 'Once finished, sweep the printed part into your Barn.',
    iconId: 'print_part',
    targetHint: 'printer',
  },
  {
    id: 'deliver_order',
    title: 'Deliver Order',
    instruction: 'Tap the Send button on a Customer Order card for Coins, Gems & XP.',
    iconId: 'send_order',
    targetHint: 'deliver_order',
  },
];

export const CONTEXTUAL_TIPS: Record<ContextualTipId, ContextualTipConfig> = {
  first_failure: {
    id: 'first_failure',
    title: 'Print or Extrusion Failed',
    instruction: 'Oops—print failed! Tap or sweep the red-bordered icon to clear it (filament is lost).',
    iconId: 'warning_fail',
    targetHint: 'failed_machine',
  },
  frontier_tile: {
    id: 'frontier_tile',
    title: 'Expand Your Garage',
    instruction: 'Need more space? Tap a glowing dark border tile to expand—you may uncover bonus Coins or Spools!',
    iconId: 'frontier_tile',
    targetHint: 'frontier_tile',
  },
  power_cap: {
    id: 'power_cap',
    title: 'Breaker Full',
    instruction: 'Breaker full! Level up by delivering orders to raise your Watt capacity.',
    iconId: 'power_bolt',
    targetHint: 'power_gauge',
  },
  barn_full: {
    id: 'barn_full',
    title: 'Barn Storage Full',
    instruction: 'Barn full! Deliver orders or upgrade storage before collecting more items.',
    iconId: 'storage_box',
    targetHint: 'storage_pill',
  },
};

export function getCoreTutorialStepIndex(stepId: CoreTutorialStepId): number {
  return CORE_TUTORIAL_STEPS.findIndex((s) => s.id === stepId);
}

export function isContextualTipId(value: unknown): value is ContextualTipId {
  return typeof value === 'string' && value in CONTEXTUAL_TIPS;
}
