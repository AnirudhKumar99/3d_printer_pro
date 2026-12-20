import { useEffect, useState } from 'react';
import {
  MAX_MACHINE_LEVEL,
  MAX_RECYCLER_TECH_LEVEL,
  PRINT_ORDERS,
  RECYCLER_PLA_CYCLE_MS,
  clampMachineLevel,
  getNextPrinterUpgradeCost,
  getNextRecyclerTechCost,
  getOrderStatsForLevel,
  getPrinterLevelConfig,
  getRecyclerYieldForTech,
} from '../config/gameConfig';
import {
  formatDurationCompact,
  getJobRemainingMs,
  getMachineStatus,
  useGameStore,
} from '../store/gameStore';
import { CoinIcon, PrinterIcon, RecyclerIcon, SpoolIcon } from './Icons';

function MoveIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="5 9 2 12 5 15" />
      <polyline points="9 5 12 2 15 5" />
      <polyline points="15 19 12 22 9 19" />
      <polyline points="19 9 22 12 19 15" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="12" y1="2" x2="12" y2="22" />
    </svg>
  );
}

export function InspectorDrawer() {
  const selectedCoords = useGameStore((s) => s.selectedMachineCoords);
  const grid = useGameStore((s) => s.grid);
  const coins = useGameStore((s) => s.coins);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const inspectorTab = useGameStore((s) => s.inspectorTab);
  const setInspectorTab = useGameStore((s) => s.setInspectorTab);
  const closeInspector = useGameStore((s) => s.closeInspector);
  const startMoveMode = useGameStore((s) => s.startMoveMode);
  const startPrintOrder = useGameStore((s) => s.startPrintOrder);
  const upgradeMachine = useGameStore((s) => s.upgradeMachine);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const startRecycler = useGameStore((s) => s.startRecycler);
  const collectMachine = useGameStore((s) => s.collectMachine);

  // Local clock tick solely for live countdown display inside the drawer
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!selectedCoords) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [selectedCoords]);

  if (!selectedCoords) return null;
  const machine = grid[selectedCoords.row]?.[selectedCoords.col];
  if (!machine) return null;

  const isRecycler = machine.type === 'recycler';
  const status = getMachineStatus(machine, now);
  const printerLevel = clampMachineLevel(machine.level);
  const isMaxPrinterLevel = printerLevel >= MAX_MACHINE_LEVEL;
  const printerUpgradeCost = getNextPrinterUpgradeCost(printerLevel);
  const canAffordPrinterUpgrade = printerUpgradeCost !== null && coins >= printerUpgradeCost;
  const storageFull = filament >= maxFilament;
  const remainingMs = machine.job ? getJobRemainingMs(machine.job, now) : 0;

  return (
    <aside
      className="pointer-events-auto absolute top-[58px] right-3 bottom-[88px] z-30 w-[clamp(236px,26vw,310px)] bg-slate-900/96 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-drawer-in"
      aria-label="Machine Inspector"
    >
      {/* Header (2 crisp rows so titles & coordinates never truncate) */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-slate-800 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isRecycler ? (
              <RecyclerIcon className="w-6 h-6 shrink-0" />
            ) : (
              <PrinterIcon className="w-6 h-6 shrink-0" />
            )}
            <h2 className="text-xs font-extrabold text-slate-100 truncate">
              {isRecycler ? 'Filament Recycler' : 'Basic 3D Printer'}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeInspector}
            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold active:scale-95 transition shrink-0"
            aria-label="Close inspector"
          >
            ×
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {!isRecycler && (
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${
                  isMaxPrinterLevel
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                }`}
              >
                Lv.{printerLevel}
              </span>
            )}
            {isRecycler && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 bg-teal-500/20 text-teal-300 border border-teal-500/40">
                Global Lv.{recyclerTechLevel}
              </span>
            )}
            <p className="text-[10px] text-slate-400 whitespace-nowrap truncate">
              <span>({machine.row},{machine.col})</span>
              <span className="mx-1">•</span>
              <span
                className={
                  status === 'ready'
                    ? storageFull && isRecycler
                      ? 'text-rose-400 font-bold'
                      : 'text-emerald-400 font-bold'
                    : status === 'working'
                      ? 'text-amber-300 font-semibold'
                      : 'text-slate-300'
                }
              >
                {status === 'ready'
                  ? storageFull && isRecycler
                    ? 'Full'
                    : 'Ready!'
                  : status === 'working'
                    ? formatDurationCompact(remainingMs)
                    : 'Idle'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => startMoveMode(machine.row, machine.col)}
            className="h-6 px-2 rounded-md bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-slate-700 hover:border-sky-400/60 flex items-center gap-1 text-[10px] font-extrabold active:scale-95 transition shrink-0"
            title="Move machine to an empty tile"
          >
            <MoveIcon className="w-3 h-3" />
            <span>Move</span>
          </button>
        </div>
      </div>

      {/* Tabs for 3D Printer */}
      {!isRecycler && (
        <div className="px-3.5 pt-2.5 pb-1">
          <div className="grid grid-cols-2 gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setInspectorTab('orders')}
              className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                inspectorTab === 'orders'
                  ? 'bg-orange-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Print Orders
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('upgrade')}
              className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                inspectorTab === 'upgrade'
                  ? 'bg-orange-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Upgrade
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-2.5 flex flex-col gap-2.5">
        {/* RECYCLER INSPECTOR (Global Extruder Tech) */}
        {isRecycler && (() => {
          const curYield = getRecyclerYieldForTech(recyclerTechLevel, 'pla');
          const isTechMax = recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL;
          const nextYield = isTechMax ? null : getRecyclerYieldForTech(recyclerTechLevel + 1, 'pla');
          const techCost = getNextRecyclerTechCost(recyclerTechLevel);
          const canAffordTech = techCost !== null && coins >= techCost;

          return (
            <>
              {status === 'idle' && (
                <button
                  type="button"
                  onClick={() => startRecycler(machine.row, machine.col)}
                  className="w-full py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold transition active:scale-[0.98]"
                >
                  Start Recycle ({formatDurationCompact(RECYCLER_PLA_CYCLE_MS)})
                </button>
              )}
              {status === 'ready' && (
                <button
                  type="button"
                  onClick={() => collectMachine(machine.row, machine.col)}
                  disabled={storageFull}
                  className={`w-full py-2 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
                    storageFull
                      ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40 cursor-not-allowed'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {storageFull
                    ? 'Storage Full — Free Space'
                    : `Collect +${machine.job?.rewardFilament ?? curYield}g PLA`}
                </button>
              )}

              {/* Global Stats Card */}
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Global Recycler Stats
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">PLA Yield / Cycle</span>
                  <span className="font-extrabold text-sky-300 tabular-nums">
                    {curYield}g
                    {nextYield !== null && (
                      <span className="text-emerald-400 ml-1">→ {nextYield}g</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Synced Cycle Time</span>
                  <span className="font-extrabold text-slate-100 tabular-nums">
                    {(RECYCLER_PLA_CYCLE_MS / 1000).toFixed(1)}s
                  </span>
                </div>
              </div>

              {/* Shortcut to Global Extruder Tech */}
              <div className="bg-slate-800/90 border border-teal-500/35 rounded-xl p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-teal-200">
                    Extruder Tech Lv.{recyclerTechLevel}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {recyclerTechLevel}/{MAX_RECYCLER_TECH_LEVEL}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Global upgrade in the Top Bar — boosts filament yield for <strong className="text-slate-200">all Recyclers</strong> while keeping timers synced at 5.0s.
                </p>
                {!isTechMax && techCost !== null && (
                  <button
                    type="button"
                    disabled={!canAffordTech}
                    onClick={() => upgradeRecyclerTech()}
                    className={`w-full flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-extrabold border transition active:scale-[0.98] ${
                      canAffordTech
                        ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>Upgrade Global Tech</span>
                    <span className={canAffordTech ? 'text-slate-950' : 'text-rose-400'}>
                      ({techCost}
                    </span>
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span className={canAffordTech ? 'text-slate-950' : 'text-rose-400'}>)</span>
                  </button>
                )}
              </div>
            </>
          );
        })()}

        {/* PRINTER — PRINT ORDERS TAB */}
        {!isRecycler && inspectorTab === 'orders' && (
          <>
            <div className="flex items-center justify-between text-[11px] px-0.5">
              <span className="text-slate-400 font-semibold">Prints to Order Board stock</span>
              <span
                className={`font-extrabold tabular-nums ${
                  storageFull ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                {filament}g / {maxFilament}g
              </span>
            </div>

            {status === 'ready' && (
              <button
                type="button"
                onClick={() => collectMachine(machine.row, machine.col)}
                className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition active:scale-[0.98]"
              >
                Collect to Stock
                {(machine.job?.tipCoins ?? 0) > 0 ? ` (+${machine.job?.tipCoins}c Tip)` : ''}
              </button>
            )}

            {status === 'working' && (
              <div className="bg-slate-800/90 border border-orange-500/35 rounded-xl p-2.5 text-[11px] text-slate-300">
                Printing finishes in{' '}
                <span className="font-extrabold text-amber-300 tabular-nums">
                  {formatDurationCompact(remainingMs)}
                </span>
                .
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              {PRINT_ORDERS.map((order) => {
                const scaled = getOrderStatsForLevel(order, printerLevel);
                const missingFilament = filament < order.filamentCost;
                const canStart = status === 'idle' && !missingFilament;

                return (
                  <button
                    key={order.id}
                    type="button"
                    disabled={!canStart}
                    onClick={() => startPrintOrder(machine.row, machine.col, order.id)}
                    className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition active:scale-[0.98] ${
                      canStart
                        ? 'bg-slate-800 hover:bg-slate-700/90 border-slate-600/80'
                        : 'bg-slate-800/75 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: order.accentColor }}
                        />
                        <span
                          className={`text-xs font-extrabold truncate ${
                            canStart ? 'text-slate-100' : 'text-slate-400'
                          }`}
                        >
                          {order.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold">
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            missingFilament ? 'text-rose-400' : 'text-sky-300'
                          }`}
                        >
                          <SpoolIcon className="w-3 h-3" />
                          {order.filamentCost}g
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className={canStart ? 'text-slate-300' : 'text-slate-500'}>
                          {formatDurationCompact(scaled.durationMs)}
                        </span>
                      </div>
                    </div>

                    <div className={`shrink-0 flex flex-col items-end gap-0.5 ${canStart ? '' : 'opacity-60'}`}>
                      <span className="text-[11px] font-extrabold text-slate-200">+1 Stock</span>
                      {scaled.tipCoins > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-300">
                          <CoinIcon className="w-3 h-3" />+{scaled.tipCoins} tip
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* PRINTER — UPGRADE TAB */}
        {!isRecycler && inspectorTab === 'upgrade' && (() => {
          const cur = getPrinterLevelConfig(printerLevel);
          const next = isMaxPrinterLevel ? null : getPrinterLevelConfig(printerLevel + 1);
          const curSpeedPct = Math.round((1 - cur.durationMultiplier) * 100);
          const nextSpeedPct = next ? Math.round((1 - next.durationMultiplier) * 100) : null;
          const curTipPct = Math.round((cur.coinMultiplier - 1) * 100);
          const nextTipPct = next ? Math.round((next.coinMultiplier - 1) * 100) : null;

          return (
            <>
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Printer Performance
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Print Time Saved</span>
                  <span className="font-extrabold text-slate-100 tabular-nums">
                    -{curSpeedPct}%
                    {nextSpeedPct !== null && (
                      <span className="text-emerald-400 ml-1">→ -{nextSpeedPct}%</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Quality Coin Tip</span>
                  <span className="font-extrabold text-amber-300 tabular-nums">
                    +{curTipPct}%
                    {nextTipPct !== null && (
                      <span className="text-emerald-400 ml-1">→ +{nextTipPct}%</span>
                    )}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug pt-0.5">
                  Upgrades cut print time by 15%/level and pay an instant Quality Coin Tip when you collect each finished print to stock.
                </p>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-100">
                    {isMaxPrinterLevel ? 'Max Level Reached' : `Upgrade to Lv.${printerLevel + 1}`}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {printerLevel}/{MAX_MACHINE_LEVEL}
                  </span>
                </div>

                {!isMaxPrinterLevel && printerUpgradeCost !== null && (
                  <button
                    type="button"
                    disabled={!canAffordPrinterUpgrade}
                    onClick={() => upgradeMachine(machine.row, machine.col)}
                    className={`w-full flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                      canAffordPrinterUpgrade
                        ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-300/80'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>Upgrade</span>
                    <span className={canAffordPrinterUpgrade ? 'text-slate-950' : 'text-rose-400'}>
                      ({printerUpgradeCost}
                    </span>
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span className={canAffordPrinterUpgrade ? 'text-slate-950' : 'text-rose-400'}>)</span>
                  </button>
                )}
              </div>
            </>
          );
        })()}
      </div>
    </aside>
  );
}
