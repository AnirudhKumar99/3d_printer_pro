import { useEffect, useState } from 'react';
import { PRINT_ORDER_MAP, PRINT_ORDERS } from '../config/gameConfig';
import {
  canDeliverContract,
  formatDurationCompact,
  useGameStore,
} from '../store/gameStore';
import { CoinIcon, GemIcon, TrophyCubeIcon } from './Icons';

function SkipIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

export function OrderBoard() {
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const activeContracts = useGameStore((s) => s.activeContracts);
  const deliverContract = useGameStore((s) => s.deliverContract);
  const skipContract = useGameStore((s) => s.skipContract);

  // Local clock solely for smooth cooldown progress & countdown rendering
  const [now, setNow] = useState(() => Date.now());
  const hasCooldown = activeContracts.some((s) => s.kind === 'cooldown');
  useEffect(() => {
    if (!hasCooldown) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [hasCooldown]);

  return (
    <aside
      className="pointer-events-auto absolute top-[58px] left-3 bottom-[88px] z-20 w-[clamp(220px,24vw,290px)] bg-slate-900/94 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-board-in"
      aria-label="Customer Order Board"
    >
      {/* Header */}
      <div className="px-3 pt-3 pb-2 border-b border-slate-800 flex items-center gap-2">
        <TrophyCubeIcon className="w-5 h-5 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 leading-none">
            Customer Orders
          </h2>
          <p className="text-[10px] text-slate-400 mt-0.5 truncate">
            Deliver prints for Coins + Gems
          </p>
        </div>
      </div>

      {/* Finished Goods Stock Strip */}
      <div className="px-2.5 py-2 border-b border-slate-800/80 bg-slate-950/40">
        <div className="grid grid-cols-3 gap-1.5">
          {PRINT_ORDERS.map((order) => {
            const count = finishedInventory[order.id] ?? 0;
            return (
              <div
                key={order.id}
                className={`flex flex-col items-center rounded-lg px-1.5 py-1 border text-center transition ${
                  count > 0
                    ? 'bg-slate-800/95 border-slate-600/80'
                    : 'bg-slate-900/60 border-slate-800/80 opacity-65'
                }`}
                title={`${order.name} in stock`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: order.accentColor }}
                  />
                  <span
                    className={`text-xs font-extrabold tabular-nums ${
                      count > 0 ? 'text-slate-100' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <span className="text-[9px] font-bold text-slate-400 truncate max-w-full">
                  {order.shortName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Contract Slots */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5 flex flex-col gap-2">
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
          const deliverable = canDeliverContract(contract, finishedInventory);

          return (
            <div
              key={contract.id}
              className={`rounded-xl border p-2.5 flex flex-col gap-2 transition ${
                deliverable
                  ? 'bg-emerald-950/35 border-emerald-500/60 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                  : 'bg-slate-800/85 border-slate-700/80'
              }`}
            >
              {/* Customer & Reward */}
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-extrabold text-slate-100 leading-tight">
                  {contract.customer}
                </div>
                <div className="shrink-0 flex items-center gap-1.5 text-[10px] font-extrabold">
                  <span className="inline-flex items-center gap-0.5 text-amber-300">
                    <CoinIcon className="w-3 h-3" />+{contract.rewardCoins}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-cyan-300">
                    <GemIcon className="w-3 h-3" />+{contract.rewardGems}
                  </span>
                </div>
              </div>

              {/* Required Items */}
              <div className="flex flex-col gap-1">
                {contract.items.map((req) => {
                  const cfg = PRINT_ORDER_MAP[req.orderId];
                  const have = finishedInventory[req.orderId] ?? 0;
                  const met = have >= req.qty;
                  return (
                    <div
                      key={req.orderId}
                      className="flex items-center justify-between text-[11px] bg-slate-900/65 rounded-lg px-2 py-1"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.accentColor }}
                        />
                        <span className="text-slate-200 font-semibold truncate">
                          {cfg.name}
                        </span>
                      </span>
                      <span
                        className={`font-extrabold tabular-nums shrink-0 ${
                          met ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {Math.min(have, req.qty)} / {req.qty}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Actions: Deliver + Skip */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!deliverable}
                  onClick={() => deliverContract(idx)}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-extrabold transition active:scale-[0.97] ${
                    deliverable
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-900/80 text-slate-500 border border-slate-700/70 cursor-not-allowed'
                  }`}
                >
                  {deliverable ? 'Deliver Order' : 'In Progress'}
                </button>
                <button
                  type="button"
                  onClick={() => skipContract(idx)}
                  className="shrink-0 w-7 h-7 rounded-lg bg-slate-900/80 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 border border-slate-700/70 hover:border-rose-500/50 flex items-center justify-center transition active:scale-95"
                  title="Skip contract (15s cooldown)"
                  aria-label="Skip contract"
                >
                  <SkipIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
