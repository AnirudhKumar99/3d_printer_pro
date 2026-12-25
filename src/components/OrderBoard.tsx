import { useEffect, useState } from 'react';
import {
  CUSTOM_BLUEPRINT_MAP,
  PRINT_ORDER_MAP,
  STANDARD_PRINT_ORDERS,
} from '../config/gameConfig';
import { CORE_TUTORIAL_STEPS } from '../config/tutorialConfig';
import { CUSTOMER_PERSONAS } from '../config/customerPersonas';
import { BlueprintIcon, ItemIcon } from '../assets/itemIcons';
import {
  canDeliverContract,
  formatDurationCompact,
  useGameStore,
} from '../store/gameStore';
import { CloseXIcon, CoinIcon, GemIcon, StlBadgeIcon, TrophyCubeIcon } from './Icons';
import { StoryPortrait } from './StoryPortrait';

function SendIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22 11 13 2 9 22 2Z" />
    </svg>
  );
}

function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 1024 || window.innerHeight <= 520;
}

export function OrderBoard() {
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const customBlueprints = useGameStore((s) => s.customBlueprints);
  const activeContracts = useGameStore((s) => s.activeContracts);
  const deliveredReactions = useGameStore((s) => s.deliveredReactions);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const tutorialCompleted = useGameStore((s) => s.tutorialCompleted);
  const tutorialDismissed = useGameStore((s) => s.tutorialDismissed);
  const deliverContract = useGameStore((s) => s.deliverContract);
  const clearDeliveredReaction = useGameStore((s) => s.clearDeliveredReaction);
  const skipContract = useGameStore((s) => s.skipContract);
  const highlightDeliver = useGameStore(
    (s) =>
      !s.tutorialDismissed &&
      !s.tutorialCompleted &&
      CORE_TUTORIAL_STEPS[s.tutorialStepIndex]?.targetHint === 'deliver_order',
  );

  const [isCompact, setIsCompact] = useState(isCompactViewport);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      const compact = isCompactViewport();
      setIsCompact(compact);
      if (!compact) setMobileOpen(false);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const [now, setNow] = useState(() => Date.now());
  const hasCooldown = activeContracts.some((s) => s.kind === 'cooldown');
  useEffect(() => {
    if (!hasCooldown) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [hasCooldown]);

  // Auto-clear transient non-blocking Send reactions after ~1s (shorter for reduced motion)
  useEffect(() => {
    const entries = Object.entries(deliveredReactions);
    if (entries.length === 0) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timers = entries.map(([slotKey, reaction]) => {
      const slotIdx = Number(slotKey);
      const rawDelay = Math.max(0, reaction.expiresAt - Date.now());
      const delay = reducedMotion ? Math.min(250, rawDelay) : rawDelay;
      return window.setTimeout(() => {
        clearDeliveredReaction(slotIdx);
      }, delay);
    });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [deliveredReactions, clearDeliveredReaction]);

  const visibleOrders = STANDARD_PRINT_ORDERS.filter((o) => petgUnlocked || o.material === 'pla');
  const activeCount = activeContracts.filter((s) => s.kind === 'active').length;
  const anyDeliverable = activeContracts.some(
    (s) => s.kind === 'active' && canDeliverContract(s.contract, finishedInventory, customBlueprints),
  );

  // Collapsed floating toggle pill on mobile/compact screens
  if (isCompact && !mobileOpen) {
    return (
      <button
        type="button"
        data-tutorial-target="orders-toggle"
        onClick={() => setMobileOpen(true)}
        className="pointer-events-auto absolute left-3 z-20 flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-900/92 hover:bg-slate-800 backdrop-blur-md border border-slate-700/90 shadow-xl text-xs font-extrabold text-slate-100 active:scale-95 transition"
        style={{
          top: '50%',
          transform: 'translateY(-50%)',
          left: 'max(0.75rem, env(safe-area-inset-left))',
        }}
        aria-label={`Open Customer Orders (${activeCount})`}
      >
        <TrophyCubeIcon className="w-4 h-4 shrink-0" />
        <span>Orders ({activeCount})</span>
        {anyDeliverable && (
          <span
            className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)] animate-pulse"
            aria-label="Order ready to deliver"
          />
        )}
      </button>
    );
  }

  return (
    <>
      {/* Tap-outside backdrop when opened as overlay on compact screens */}
      {isCompact && mobileOpen && (
        <div
          className="absolute inset-0 z-25 bg-slate-950/50 backdrop-blur-[1px] animate-fade-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`hud-side-panel pointer-events-auto absolute left-3 w-[clamp(224px,25vw,290px)] bg-slate-900/95 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-board-in ${
          isCompact ? 'z-30' : 'z-20'
        }`}
        style={{ left: 'max(0.75rem, env(safe-area-inset-left))' }}
        aria-label="Customer Order Board"
      >
        {/* Header */}
        <div className="px-3 pt-2.5 pb-2 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <TrophyCubeIcon className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 leading-none">
                Customer Orders
              </h2>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Earn Coins + Gems
              </p>
            </div>
          </div>

          {isCompact && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold active:scale-95 transition shrink-0"
              aria-label="Collapse Customer Orders"
            >
              ×
            </button>
          )}
        </div>

        {/* Finished Goods Stock Strip */}
        <div className="px-2.5 py-2 border-b border-slate-800/80 bg-slate-950/40">
          <div className={`grid gap-1 ${petgUnlocked ? 'grid-cols-5' : 'grid-cols-3'}`}>
            {visibleOrders.map((order) => {
              const count = finishedInventory[order.id] ?? 0;
              return (
                <div
                  key={order.id}
                  className={`group relative flex flex-col items-center rounded-lg px-1 py-1 border text-center transition ${
                    count > 0
                      ? order.material === 'petg'
                        ? 'bg-purple-950/45 border-purple-500/50'
                        : 'bg-slate-800/95 border-slate-600/80'
                      : 'bg-slate-900/60 border-slate-800/80 opacity-65'
                  }`}
                  title={`${order.name} (${order.material.toUpperCase()}) in stock`}
                  aria-label={`${order.name}: ${count} in stock`}
                >
                  <div className="flex items-center justify-center gap-0.5 w-full">
                    <span className="w-5 h-5 shrink-0 flex items-center justify-center">
                      <ItemIcon itemId={order.id} />
                    </span>
                    <span
                      className={`text-[11px] font-extrabold tabular-nums ${
                        count > 0 ? 'text-slate-100' : 'text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <span className="text-[8px] font-bold text-slate-400 truncate max-w-full">
                    {order.shortName}
                  </span>
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute inset-0 rounded-lg bg-slate-950/92 backdrop-blur-[2px] flex items-center justify-center px-0.5 text-center z-10">
                    <span className="text-[8px] font-extrabold leading-tight text-slate-100">
                      {order.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Contract Slots */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 flex flex-col gap-2">
          {activeContracts.map((slot, idx) => {
            if (slot.kind === 'cooldown') {
              const remaining = Math.max(0, slot.readyAt - now);
              const pct = Math.max(0, Math.min(100, (1 - remaining / slot.durationMs) * 100));
              return (
                <div
                  key={`cd_${idx}`}
                  className="rounded-xl bg-slate-950/60 border border-dashed border-slate-700/80 p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                    <span>Searching for buyer…</span>
                    <span className="tabular-nums text-amber-300 font-bold">
                      {formatDurationCompact(remaining)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400/80 transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            }

            const contract = slot.contract;
            const deliverable = canDeliverContract(contract, finishedInventory, customBlueprints);
            const reaction = deliveredReactions[idx];
            const personaMeta = CUSTOMER_PERSONAS[contract.customerId] ?? CUSTOMER_PERSONAS.gus;
            const isStlOnly = contract.orderKind === 'stl_only';
            const isCustomPrint = contract.orderKind === 'custom_print';
            const isSingleCableClip =
              contract.items.length === 1 &&
              contract.items[0]?.orderId === 'cable_clip' &&
              contract.items[0]?.qty === 1;
            const isTutorialLockedStarter =
              Boolean(contract.isStarterOrder) && !tutorialCompleted && !tutorialDismissed;
            const flavorLine = contract.flavorText;
            const hasPetgItem = contract.items.some((req) =>
              req.blueprintId
                ? CUSTOM_BLUEPRINT_MAP[req.blueprintId]?.material === 'petg'
                : req.orderId
                  ? PRINT_ORDER_MAP[req.orderId]?.material === 'petg'
                  : false,
            );

            return (
              <div
                key={`slot_${idx}`}
                className={`relative rounded-xl border p-2.5 flex flex-col gap-2 transition select-none ${
                  deliverable
                    ? 'bg-emerald-950/40 border-emerald-500/80 shadow-[0_0_18px_rgba(16,185,129,0.18)]'
                    : isStlOnly
                      ? 'bg-cyan-950/25 border-cyan-500/45'
                      : isCustomPrint
                        ? 'bg-sky-950/25 border-sky-400/50'
                        : hasPetgItem
                          ? 'bg-purple-950/25 border-purple-500/45'
                          : 'bg-slate-800/85 border-slate-700/80'
                }`}
              >
                {/* Non-blocking Send reaction state after delivering an order */}
                {reaction && (
                  <div
                    className="pointer-events-none absolute inset-0 z-30 rounded-xl bg-slate-900/95 border border-emerald-400/85 backdrop-blur-sm p-2.5 flex items-center gap-2.5 shadow-[0_0_20px_rgba(16,185,129,0.28)] animate-fade-in"
                    aria-live="polite"
                    data-order-reaction="true"
                  >
                    <StoryPortrait
                      characterId={reaction.contract.customerId}
                      mood={reaction.reactionMood}
                      className="w-11 h-11 rounded-full shrink-0 ring-2 ring-emerald-400/75 shadow-md"
                    />
                    <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11px] font-extrabold text-slate-100 truncate">
                          {reaction.contract.customer}
                        </span>
                        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-300 whitespace-nowrap">
                          <CoinIcon className="w-3 h-3" />+{reaction.contract.rewardCoins}
                          {reaction.contract.rewardGems > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-cyan-300 ml-0.5">
                              <GemIcon className="w-3 h-3" />+{reaction.contract.rewardGems}
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="inline-flex items-center self-start px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-[10px] font-extrabold text-emerald-200 max-w-full truncate">
                        “{reaction.reactionText}”
                      </span>
                    </div>
                  </div>
                )}

                {/* Top-Right Cancel Order Button (hidden on starter order while tutorial runs) */}
                {!isTutorialLockedStarter && (
                  <button
                    type="button"
                    onClick={() => skipContract(idx)}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-rose-950/75 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/45 hover:border-rose-300 flex items-center justify-center transition active:scale-90 z-10"
                    title="Cancel Order"
                    aria-label="Cancel Order"
                  >
                    <CloseXIcon className="w-3 h-3" />
                  </button>
                )}

                {/* Circular Persona Portrait + Customer Name, Rewards & Flavor */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 pr-6">
                    <StoryPortrait
                      characterId={contract.customerId}
                      mood="neutral"
                      className={`w-8 h-8 rounded-full shrink-0 ring-1 ${personaMeta.borderColor} drop-shadow-sm`}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        title={`${contract.customer} · ${personaMeta.role}`}
                        className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-extrabold text-slate-100 leading-tight"
                      >
                        {contract.customer}
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5 mt-0.5 text-[10px] font-extrabold whitespace-nowrap leading-none">
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          <CoinIcon className="w-3 h-3" />+{contract.rewardCoins}
                        </span>
                        {contract.rewardGems > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-cyan-300">
                            <GemIcon className="w-3 h-3" />+{contract.rewardGems}
                          </span>
                        )}
                        {isStlOnly && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] font-extrabold uppercase tracking-wider px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/45">
                            <StlBadgeIcon className="w-2.5 h-2.5 shrink-0" />
                            <span>.STL · 0 Barn</span>
                          </span>
                        )}
                        {isCustomPrint && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] font-extrabold uppercase tracking-wider px-1 py-0.2 rounded bg-sky-500/20 text-sky-200 border border-sky-400/45">
                            <span>CAD → Print · 2.5×</span>
                          </span>
                        )}
                        {hasPetgItem && !isStlOnly && (
                          <span className="inline-block text-[8px] font-extrabold uppercase tracking-wider px-1 py-0.2 rounded bg-purple-500/25 text-purple-300 border border-purple-500/40">
                            PETG
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {flavorLine && (
                    <div
                      title={flavorLine}
                      className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-[9.5px] italic text-slate-400 leading-tight"
                    >
                      “{flavorLine}”
                    </div>
                  )}
                </div>

                {/* Required Items (3-col icon tiles) + Dedicated Send Button */}
                <div className="flex items-stretch gap-1.5">
                  <div className="flex-1 min-w-0 grid grid-cols-3 gap-1.5">
                    {contract.items.map((req) => {
                      if (req.blueprintId) {
                        const bp = CUSTOM_BLUEPRINT_MAP[req.blueprintId];
                        const have = customBlueprints[req.blueprintId]?.count ?? 0;
                        const met = have >= req.qty;
                        return (
                          <div
                            key={req.blueprintId}
                            title={`${bp.name} — ${have} / ${req.qty}`}
                            aria-label={`${bp.name}: ${have} of ${req.qty}`}
                            className={`group relative aspect-square rounded-xl border flex items-center justify-center p-1 transition overflow-hidden ${
                              met
                                ? 'bg-emerald-950/55 border-emerald-500/75 shadow-[inset_0_0_12px_rgba(16,185,129,0.16)]'
                                : 'bg-slate-900/80 border-cyan-700/60 hover:border-cyan-400/90'
                            }`}
                          >
                            <BlueprintIcon blueprintId={req.blueprintId} />
                            <span
                              className={`absolute bottom-1 right-1 px-1 py-0.5 rounded-md text-[9px] leading-none font-extrabold tabular-nums border z-20 ${
                                met
                                  ? 'bg-emerald-500/95 text-slate-950 border-emerald-300/80'
                                  : 'bg-slate-950/90 text-cyan-200 border-cyan-700/90'
                              }`}
                            >
                              {Math.min(have, req.qty)}/{req.qty}
                            </span>
                            <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute inset-0 rounded-[11px] bg-slate-950/88 backdrop-blur-[2px] flex items-center justify-center p-1 pb-4 text-center z-10">
                              <span className="text-[9px] font-extrabold leading-tight text-cyan-100">
                                {bp.shortName}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      if (!req.orderId) return null;
                      const cfg = PRINT_ORDER_MAP[req.orderId];
                      const have = finishedInventory[req.orderId] ?? 0;
                      const met = have >= req.qty;
                      return (
                        <div
                          key={req.orderId}
                          title={`${cfg.name} — ${have} / ${req.qty}`}
                          aria-label={`${cfg.name}: ${have} of ${req.qty}`}
                          className={`group relative aspect-square rounded-xl border flex items-center justify-center p-1 transition overflow-hidden ${
                            met
                              ? 'bg-emerald-950/55 border-emerald-500/75 shadow-[inset_0_0_12px_rgba(16,185,129,0.16)]'
                              : 'bg-slate-900/80 border-slate-700/80 hover:border-slate-500/90'
                          }`}
                        >
                          <ItemIcon itemId={req.orderId} />
                          <span
                            className={`absolute bottom-1 right-1 px-1 py-0.5 rounded-md text-[9px] leading-none font-extrabold tabular-nums border z-20 ${
                              met
                                ? 'bg-emerald-500/95 text-slate-950 border-emerald-300/80'
                                : 'bg-slate-950/90 text-slate-200 border-slate-700/90'
                            }`}
                          >
                            {Math.min(have, req.qty)}/{req.qty}
                          </span>
                          {/* Hover name popup directly on the card image */}
                          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute inset-0 rounded-[11px] bg-slate-950/88 backdrop-blur-[2px] flex items-center justify-center p-1 pb-4 text-center z-10">
                            <span className="text-[9px] font-extrabold leading-tight text-white">
                              {cfg.name}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    data-tutorial-target={`order-send-${contract.id}`}
                    data-tutorial-starter={contract.isStarterOrder ? 'true' : undefined}
                    data-tutorial-cable-clip-single={isSingleCableClip ? 'true' : undefined}
                    data-tutorial-deliverable={deliverable ? 'true' : 'false'}
                    disabled={!deliverable}
                    onClick={() => deliverContract(idx)}
                    title={deliverable ? 'Deliver Order' : 'Order in progress'}
                    aria-label={deliverable ? 'Deliver Order' : 'Order in progress'}
                    className={`w-8 sm:w-9 shrink-0 rounded-xl border flex items-center justify-center transition ${
                      deliverable
                        ? highlightDeliver &&
                          (contract.isStarterOrder ||
                            isSingleCableClip ||
                            !activeContracts.some(
                              (s) =>
                                s.kind === 'active' &&
                                (s.contract.isStarterOrder ||
                                  (s.contract.items.length === 1 &&
                                    s.contract.items[0]?.orderId === 'cable_clip' &&
                                    s.contract.items[0]?.qty === 1)),
                            ))
                          ? 'cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-white border-amber-200 ring-2 ring-amber-300/95 animate-tutorial-ring shadow-md shadow-emerald-500/35 active:scale-95'
                          : 'cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-300/85 shadow-md shadow-emerald-500/25 active:scale-95'
                        : 'cursor-not-allowed bg-slate-900/75 text-slate-600 border-slate-700/60 opacity-75'
                    }`}
                  >
                    <SendIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
