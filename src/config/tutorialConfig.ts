/**
 * Centralized, data-driven tutorial & contextual tip registry for PrintFarm.
 * All onboarding steps and one-time feature tips MUST be registered here
 * and rendered strictly via `src/components/TutorialPopup.tsx` and
 * `src/components/TutorialOverlay.tsx`.
 */
export type CoreTutorialStepId =
  | 'load_raw'
  | 'collect_spool'
  | 'select_printer'
  | 'pick_recipe'
  | 'collect_print'
  | 'deliver_order';

export type ContextualTipId =
  | 'first_failure'
  | 'frontier_tile'
  | 'power_cap'
  | 'barn_full'
  | 'cad_unlocked'
  | 'custom_order_tip';

export type TutorialIconId =
  | 'pla_bag'
  | 'spool'
  | 'printer'
  | 'print_part'
  | 'send_order'
  | 'warning_fail'
  | 'frontier_tile'
  | 'power_bolt'
  | 'storage_box'
  | 'cad_station'
  | 'stl_badge';

export type TutorialTargetHint =
  | 'pla_bag'
  | 'extruder'
  | 'printer'
  | 'recipe'
  | 'deliver_order'
  | 'frontier_tile'
  | 'power_gauge'
  | 'storage_pill'
  | 'failed_machine'
  | 'cad_card';

export interface CoreTutorialStep {
  id: CoreTutorialStepId;
  title: string;
  instruction: string;
  iconId: TutorialIconId;
  targetHint: TutorialTargetHint;
  gesture: 'drag' | 'tap';
}

export interface ContextualTipConfig {
  id: ContextualTipId;
  title: string;
  instruction: string;
  iconId: TutorialIconId;
  targetHint: TutorialTargetHint;
}

/** One-time XP bonus awarded on finishing the final core step so fresh players hit Level 2 cleanly */
export const TUTORIAL_COMPLETION_BONUS_XP = 25;

export const CORE_TUTORIAL_STEPS: CoreTutorialStep[] = [
  {
    id: 'load_raw',
    title: 'Drag PLA Bag → Extruder',
    instruction: 'Drag the PLA bag onto the Extruder.',
    iconId: 'pla_bag',
    targetHint: 'pla_bag',
    gesture: 'drag',
  },
  {
    id: 'collect_spool',
    title: 'Collect Finished Spool',
    instruction: 'Once ready, tap or sweep the finished spool into your Barn.',
    iconId: 'spool',
    targetHint: 'extruder',
    gesture: 'tap',
  },
  {
    id: 'select_printer',
    title: 'Open 3D Printer',
    instruction: 'Tap your 3D Printer to open Print Orders.',
    iconId: 'printer',
    targetHint: 'printer',
    gesture: 'tap',
  },
  {
    id: 'pick_recipe',
    title: 'Print Cable Clip',
    instruction: 'Tap Cable Clip to start printing your first part.',
    iconId: 'print_part',
    targetHint: 'recipe',
    gesture: 'tap',
  },
  {
    id: 'collect_print',
    title: 'Collect Finished Print',
    instruction: 'Once ready, tap or sweep the finished print into your Barn.',
    iconId: 'print_part',
    targetHint: 'printer',
    gesture: 'tap',
  },
  {
    id: 'deliver_order',
    title: 'Deliver First Order',
    instruction: 'Tap Send on the 1× Cable Clip order to earn your first Coins and XP!',
    iconId: 'send_order',
    targetHint: 'deliver_order',
    gesture: 'tap',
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
  cad_unlocked: {
    id: 'cad_unlocked',
    title: 'CAD Workstation Unlocked!',
    instruction: 'Open Build to place a CAD Workstation—design .STL blueprints for 0 filament & 0 Barn slots!',
    iconId: 'cad_station',
    targetHint: 'cad_card',
  },
  custom_order_tip: {
    id: 'custom_order_tip',
    title: 'Custom .STL & Print Orders',
    instruction: 'Sell .STL files directly or pair them with filament on a 3D Printer for 2.5x custom payouts!',
    iconId: 'stl_badge',
    targetHint: 'deliver_order',
  },
};

export function getCoreTutorialStepIndex(stepId: CoreTutorialStepId): number {
  return CORE_TUTORIAL_STEPS.findIndex((s) => s.id === stepId);
}

export function isContextualTipId(value: unknown): value is ContextualTipId {
  return typeof value === 'string' && value in CONTEXTUAL_TIPS;
}
