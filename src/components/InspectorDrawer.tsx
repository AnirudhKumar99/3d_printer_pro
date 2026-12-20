import { useEffect, useState } from 'react';
import {
  AUTO_HOPPER_COST_GEMS,
  MAX_MACHINE_LEVEL,
  PRINT_ORDERS,
  getNextUpgradeCost,
  getOrderStatsForLevel,
  getPrinterLevelConfig,
  getRecyclerLevelConfig,
} from '../config/gameConfig';
import {
  formatDurationCompact,
  getJobRemainingMs,
  getMachineStatus,
  useGameStore,
} from '../store/gameStore';
import { CoinIcon, GemIcon, PrinterIcon, RecyclerIcon, SpoolIcon } from './Icons';

export function InspectorDrawer() {
  const selectedCoords = useGameStore((s) => s.selectedMachineCoords);
  const grid = useGameStore((s) => s.grid);
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const inspectorTab = useGameStore((s) => s.inspectorTab);
  const setInspectorTab = useGameStore((s) => s.setInspectorTab);
  const closeInspector = useGameStore((s) => s.closeInspector);
  const startPrintOrder = useGameStore((s) => s.startPrintOrder);
  const upgradeMachine = useGameStore((s) => s.upgradeMachine);
  const unlockAutoHopper = useGameStore((s) => s.unlockAutoHopper);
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
  const isMaxLevel = machine.level >= MAX_MACHINE_LEVEL;
  const upgradeCost = getNextUpgradeCost(machine.type, machine.level);
  const canAffordUpgrade = upgradeCost !== null && coins >= upgradeCost;
  const storageFull = filament >= maxFilament;
  const remainingMs = machine.job ? getJobRemainingMs(machine.job, now) : 0;

  return (
    <aside
      className="pointer-events-auto absolute top-[58px] right-3 bottom-[88px] z-30 w-[min(324px,92vw)] bg-slate-900/96 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-drawer-in"
      aria-label="Machine Inspector"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {isRecycler ? (
            <RecyclerIcon className="w-8 h-8 shrink-0" />
          ) : (
            <PrinterIcon className="w-8 h-8 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-slate-100 truncate">
                {isRecycler ? 'Filament Recycler' : 'Basic 3D Printer'}
              </h2>
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                  isMaxLevel
                    ? 'bg-amber-400 text-slate-950'
                    : isRecycler
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      : 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                }`}
              >
                Lv.{machine.level}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>Tile ({machine.row}, {machine.col})</span>
              <span>•</span>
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
                    ? 'Paused (Full)'
                    : 'Ready!'
                  : status === 'working'
                    ? `Running (${formatDurationCompact(remainingMs)})`
                    : 'Idle'}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={closeInspector}
          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-lg font-bold active:scale-95 transition shrink-0"
          aria-label="Close inspector"
        >
          ×
        </button>
      </div>

      {/* Tabs for 3D Printer */}
      {!isRecycler && (
        <div className="px-4 pt-3 pb-1">
          <div className="grid grid-cols-2 gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setInspectorTab('orders')}
              className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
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
              className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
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
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
        {/* RECYCLER INSPECTOR */}
        {isRecycler && (() => {
          const cur = getRecyclerLevelConfig(machine.level);
          const next = isMaxLevel ? null : getRecyclerLevelConfig(machine.level + 1);
          const canAffordHopper = gems >= AUTO_HOPPER_COST_GEMS;

          return (
            <>
              {/* Quick Action Pill */}
              {status === 'idle' && (
                <button
                  type="button"
                  onClick={() => startRecycler(machine.row, machine.col)}
                  className="w-full py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold transition active:scale-[0.98]"
                >
                  Start Recycle Cycle ({formatDurationCompact(cur.cycleDurationMs)})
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
                    ? 'Storage Full — Free Space to Collect'
                    : `Collect +${machine.job?.rewardFilament ?? cur.yieldFilament}g PLA`}
                </button>
              )}

              {/* Stats Card */}
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 flex flex-col gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Machine Stats
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Yield / Cycle</span>
                  <span className="font-extrabold text-sky-300 tabular-nums">
                    {cur.yieldFilament}g
                    {next && (
                      <span className="text-emerald-400 ml-1">→ {next.yieldFilament}g</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Cycle Time</span>
                  <span className="font-extrabold text-slate-100 tabular-nums">
                    {(cur.cycleDurationMs / 1000).toFixed(1)}s
                    {next && (
                      <span className="text-emerald-400 ml-1">
                        → {(next.cycleDurationMs / 1000).toFixed(1)}s
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Upgrade Button */}
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-100">
                    {isMaxLevel ? 'Max Level Reached' : `Upgrade to Lv.${machine.level + 1}`}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Lv.{machine.level} / {MAX_MACHINE_LEVEL}
                  </span>
                </div>

                {!isMaxLevel && upgradeCost !== null && (
                  <button
                    type="button"
                    disabled={!canAffordUpgrade}
                    onClick={() => upgradeMachine(machine.row, machine.col)}
                    className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                      canAffordUpgrade
                        ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>Upgrade</span>
                    <span className={canAffordUpgrade ? 'text-slate-950' : 'text-rose-400'}>
                      ({upgradeCost}
                    </span>
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span className={canAffordUpgrade ? 'text-slate-950' : 'text-rose-400'}>)</span>
                  </button>
                )}
              </div>

              {/* Auto-Hopper Unlock Card (Gem Sink) */}
              <div className="bg-slate-800/90 border border-cyan-500/35 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        machine.autoHopper
                          ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
                          : 'bg-slate-600'
                      }`}
                    />
                    <span className="text-xs font-extrabold text-cyan-200">Auto-Hopper</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/80">
                    {machine.autoHopper ? 'Active' : 'Automation'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {machine.autoHopper
                    ? storageFull
                      ? 'Paused at 100% because filament storage is full. Auto-resumes once space frees up.'
                      : 'Auto-collects finished PLA and restarts cycles automatically.'
                    : 'Automatically collects finished filament and restarts the next cycle whenever storage has room.'}
                </p>

                {!machine.autoHopper && (
                  <button
                    type="button"
                    disabled={!canAffordHopper}
                    onClick={() => unlockAutoHopper(machine.row, machine.col)}
                    className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                      canAffordHopper
                        ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 border-cyan-200'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>Unlock Auto-Hopper</span>
                    <span className={canAffordHopper ? 'text-slate-950' : 'text-rose-400'}>
                      ({AUTO_HOPPER_COST_GEMS}
                    </span>
                    <GemIcon className="w-3.5 h-3.5" />
                    <span className={canAffordHopper ? 'text-slate-950' : 'text-rose-400'}>)</span>
                  </button>
                )}
              </div>
            </>
          );
        })()}

        {/* PRINTER — PRINT ORDERS TAB */}
        {!isRecycler && inspectorTab === 'orders' && (
          <>
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-slate-400 font-semibold">Filament Stock</span>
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
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition active:scale-[0.98]"
              >
                Collect Finished Print (+{machine.job?.rewardCoins ?? 0}c +{machine.job?.rewardGems ?? 0}◆)
              </button>
            )}

            {status === 'working' && (
              <div className="bg-slate-800/90 border border-orange-500/35 rounded-2xl p-3 text-xs text-slate-300">
                Printer is currently busy. Finish current print in{' '}
                <span className="font-extrabold text-amber-300 tabular-nums">
                  {formatDurationCompact(remainingMs)}
                </span>{' '}
                before starting a new order.
              </div>
            )}

            <div className="flex flex-col gap-2">
              {PRINT_ORDERS.map((order) => {
                const scaled = getOrderStatsForLevel(order, machine.level);
                const missingFilament = filament < order.filamentCost;
                const canStart = status === 'idle' && !missingFilament;

                return (
                  <button
                    key={order.id}
                    type="button"
                    disabled={!canStart}
                    onClick={() => startPrintOrder(machine.row, machine.col, order.id)}
                    className={`w-full flex items-center justify-between gap-2.5 p-3 rounded-2xl border text-left transition active:scale-[0.98] ${
                      canStart
                        ? 'bg-slate-800 hover:bg-slate-700/90 border-slate-600/80'
                        : 'bg-slate-800/75 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: order.accentColor }}
                        />
                        <span
                          className={`text-sm font-extrabold truncate ${
                            canStart ? 'text-slate-100' : 'text-slate-400'
                          }`}
                        >
                          {order.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 text-xs font-semibold">
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            missingFilament ? 'text-rose-400' : 'text-sky-300'
                          }`}
                        >
                          <SpoolIcon className="w-3.5 h-3.5" />
                          {order.filamentCost}g
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className={canStart ? 'text-slate-300' : 'text-slate-500'}>
                          {formatDurationCompact(scaled.durationMs)}
                        </span>
                      </div>
                    </div>

                    <div className={`shrink-0 flex flex-col items-end gap-1 ${canStart ? '' : 'opacity-60'}`}>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300">
                        <CoinIcon className="w-3.5 h-3.5" />+{scaled.rewardCoins}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-cyan-300">
                        <GemIcon className="w-3.5 h-3.5" />+{scaled.rewardGems}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* PRINTER — UPGRADE TAB */}
        {!isRecycler && inspectorTab === 'upgrade' && (() => {
          const cur = getPrinterLevelConfig(machine.level);
          const next = isMaxLevel ? null : getPrinterLevelConfig(machine.level + 1);
          const curSpeedPct = Math.round((1 - cur.durationMultiplier) * 100);
          const nextSpeedPct = next ? Math.round((1 - next.durationMultiplier) * 100) : null;
          const curCoinPct = Math.round((cur.coinMultiplier - 1) * 100);
          const nextCoinPct = next ? Math.round((next.coinMultiplier - 1) * 100) : null;

          return (
            <>
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 flex flex-col gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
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
                  <span className="text-slate-300">Coin Payout Bonus</span>
                  <span className="font-extrabold text-amber-300 tabular-nums">
                    +{curCoinPct}%
                    {nextCoinPct !== null && (
                      <span className="text-emerald-400 ml-1">→ +{nextCoinPct}%</span>
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 pt-1">
                  Each level cuts print time by 15% and boosts Coin payout by 20%.
                </p>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-100">
                    {isMaxLevel ? 'Max Level Reached' : `Upgrade to Lv.${machine.level + 1}`}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Lv.{machine.level} / {MAX_MACHINE_LEVEL}
                  </span>
                </div>

                {!isMaxLevel && upgradeCost !== null && (
                  <button
                    type="button"
                    disabled={!canAffordUpgrade}
                    onClick={() => upgradeMachine(machine.row, machine.col)}
                    className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                      canAffordUpgrade
                        ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-300/80'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>Upgrade</span>
                    <span className={canAffordUpgrade ? 'text-slate-950' : 'text-rose-400'}>
                      ({upgradeCost}
                    </span>
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span className={canAffordUpgrade ? 'text-slate-950' : 'text-rose-400'}>)</span>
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
