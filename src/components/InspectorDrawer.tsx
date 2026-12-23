import { useEffect, useState } from 'react';
import {
  CUSTOM_BLUEPRINTS,
  CUSTOM_PRINT_ORDERS,
  MAX_CAD_STATION_LEVEL,
  MAX_MACHINE_LEVEL,
  MAX_RECYCLER_TECH_LEVEL,
  STANDARD_PRINT_ORDERS,
  clampCadStationLevel,
  clampMachineLevel,
  formatCycleSeconds,
  formatFailPercent,
  getCadStationLevelConfig,
  getNextCadUpgradeCost,
  getNextPrinterUpgradeCost,
  getNextRecyclerTechCost,
  getOrderStatsForLevel,
  getPrinterFailRate,
  getPrinterLevelConfig,
  getRecyclerCycleMsForTech,
  getRecyclerFailRate,
  getRecyclerTechConfig,
  getReliabilityBoostPercent,
  getUsedStorage,
} from '../config/gameConfig';
import {
  formatDurationCompact,
  getJobRemainingMs,
  getMachineStatus,
  useGameStore,
} from '../store/gameStore';
import { BlueprintIcon, ItemIcon } from '../assets/itemIcons';
import {
  CadWorkstationIcon,
  CoinIcon,
  PetgSpoolIcon,
  PrinterIcon,
  RecyclerIcon,
  SpoolIcon,
  StlBadgeIcon,
} from './Icons';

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
  const playerLevel = useGameStore((s) => s.level);
  const filament = useGameStore((s) => s.filament);
  const maxStorage = useGameStore((s) => s.maxStorage);
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const customBlueprints = useGameStore((s) => s.customBlueprints);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const inspectorTab = useGameStore((s) => s.inspectorTab);
  const setInspectorTab = useGameStore((s) => s.setInspectorTab);
  const closeInspector = useGameStore((s) => s.closeInspector);
  const startMoveMode = useGameStore((s) => s.startMoveMode);
  const startPrintOrder = useGameStore((s) => s.startPrintOrder);
  const startCadJob = useGameStore((s) => s.startCadJob);
  const upgradeMachine = useGameStore((s) => s.upgradeMachine);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const collectMachine = useGameStore((s) => s.collectMachine);

  const [orderTab, setOrderTab] = useState<'standard' | 'custom'>('standard');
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
  const isCad = machine.type === 'cad_workstation';
  const isPrinter = machine.type === 'printer';
  const status = getMachineStatus(machine, now);
  const printerLevel = clampMachineLevel(machine.level);
  const cadLevel = clampCadStationLevel(machine.level);
  const curPrinterCfg = getPrinterLevelConfig(printerLevel);
  const curCadCfg = getCadStationLevelConfig(cadLevel);
  const curTechCfg = getRecyclerTechConfig(recyclerTechLevel);
  const isMaxPrinterLevel = printerLevel >= MAX_MACHINE_LEVEL;
  const isMaxCadLevel = cadLevel >= MAX_CAD_STATION_LEVEL;
  const printerUpgradeCost = getNextPrinterUpgradeCost(printerLevel);
  const cadUpgradeCost = getNextCadUpgradeCost(cadLevel);
  const canAffordPrinterUpgrade = printerUpgradeCost !== null && coins >= printerUpgradeCost;
  const canAffordCadUpgrade = cadUpgradeCost !== null && coins >= cadUpgradeCost;
  const usedStorage = getUsedStorage(filament, finishedInventory);
  const storageFull = usedStorage >= maxStorage;
  const remainingMs = machine.job ? getJobRemainingMs(machine.job, now) : 0;

  return (
    <aside
      className="hud-side-panel pointer-events-auto absolute right-3 z-30 w-[clamp(236px,26vw,310px)] bg-slate-900/96 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-drawer-in"
      style={{ right: 'max(0.75rem, env(safe-area-inset-right))' }}
      aria-label="Machine Inspector"
    >
      {/* Header (2 crisp rows so titles & coordinates never truncate) */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-slate-800 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isRecycler ? (
              <RecyclerIcon className="w-6 h-6 shrink-0" />
            ) : isCad ? (
              <CadWorkstationIcon className="w-6 h-6 shrink-0" />
            ) : (
              <PrinterIcon className="w-6 h-6 shrink-0" />
            )}
            <h2 className="text-xs font-extrabold text-slate-100 truncate">
              {isRecycler
                ? 'Filament Recycler'
                : isCad
                  ? 'CAD Workstation'
                  : 'Basic 3D Printer'}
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
            {isPrinter && (
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
                  isMaxPrinterLevel
                    ? 'bg-amber-400 text-slate-950'
                    : curPrinterCfg.failMultiplier === 0
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                }`}
              >
                Lv.{printerLevel} · {curPrinterCfg.failMultiplier.toFixed(1)}× risk
              </span>
            )}
            {isCad && (
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
                  isMaxCadLevel
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                }`}
              >
                Lv.{cadLevel} · {curCadCfg.meshFailMultiplier.toFixed(2)}× mesh
              </span>
            )}
            {isRecycler && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap bg-teal-500/20 text-teal-300 border border-teal-500/40">
                Lv.{recyclerTechLevel} · {curTechCfg.failMultiplier.toFixed(1)}× risk
              </span>
            )}
            <p className="text-[10px] text-slate-400 whitespace-nowrap truncate">
              <span>({machine.row},{machine.col})</span>
              <span className="mx-1">•</span>
              <span
                className={
                  status === 'failed'
                    ? 'text-rose-400 font-bold'
                    : status === 'ready'
                      ? !isCad && storageFull
                        ? 'text-rose-400 font-bold'
                        : 'text-emerald-400 font-bold'
                      : status === 'working'
                        ? isCad
                          ? 'text-cyan-300 font-semibold'
                          : 'text-amber-300 font-semibold'
                        : 'text-slate-300'
                }
              >
                {status === 'failed'
                  ? isRecycler
                    ? 'Clogged!'
                    : 'Spaghetti!'
                  : status === 'ready'
                    ? !isCad && storageFull
                      ? 'Full'
                      : 'Ready!'
                    : status === 'working'
                      ? isCad
                        ? `.STL ${formatDurationCompact(remainingMs)}`
                        : `${(machine.job?.material ?? 'pla').toUpperCase()} ${formatDurationCompact(remainingMs)}`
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

      {/* Tabs for 3D Printer & CAD Workstation */}
      {!isRecycler && (
        <div className="px-3.5 pt-2.5 pb-1">
          <div className="grid grid-cols-2 gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setInspectorTab('orders')}
              className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                inspectorTab === 'orders'
                  ? isCad
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'bg-orange-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isCad ? 'Design .STL' : 'Print Orders'}
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('upgrade')}
              className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                inspectorTab === 'upgrade'
                  ? isCad
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'bg-orange-500 text-slate-950 shadow'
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
        {/* RECYCLER INSPECTOR */}
        {isRecycler && (() => {
          const plaCycleMs = getRecyclerCycleMsForTech(recyclerTechLevel, 'pla');
          const petgCycleMs = getRecyclerCycleMsForTech(recyclerTechLevel, 'petg');
          const plaFail = getRecyclerFailRate(recyclerTechLevel, 'pla');
          const petgFail = getRecyclerFailRate(recyclerTechLevel, 'petg');
          const isTechMax = recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL;
          const nextTechCfg = isTechMax ? null : getRecyclerTechConfig(recyclerTechLevel + 1);
          const nextPlaMs = isTechMax ? null : getRecyclerCycleMsForTech(recyclerTechLevel + 1, 'pla');
          const nextPetgMs = isTechMax ? null : getRecyclerCycleMsForTech(recyclerTechLevel + 1, 'petg');
          const nextPlaFail = isTechMax ? null : getRecyclerFailRate(recyclerTechLevel + 1, 'pla');
          const nextPetgFail = isTechMax ? null : getRecyclerFailRate(recyclerTechLevel + 1, 'petg');
          const failBoostPct = nextTechCfg
            ? getReliabilityBoostPercent(curTechCfg.failMultiplier, nextTechCfg.failMultiplier)
            : 0;
          const techCost = getNextRecyclerTechCost(recyclerTechLevel);
          const techLevelLocked = Boolean(nextTechCfg && playerLevel < nextTechCfg.minLevel);
          const canAffordTech = techCost !== null && !techLevelLocked && coins >= techCost;
          const activeMat = machine.job?.material === 'petg' ? 'petg' : 'pla';

          return (
            <>
              {status === 'failed' && (
                <button
                  type="button"
                  onClick={() => collectMachine(machine.row, machine.col)}
                  className="w-full py-2 rounded-xl text-xs font-extrabold bg-rose-500 hover:bg-rose-400 text-white shadow-md shadow-rose-500/20 transition active:scale-[0.98]"
                >
                  Clear Extruder Clog
                </button>
              )}
              {status === 'idle' && (
                <div className="rounded-xl bg-cyan-950/35 border border-cyan-500/35 px-2.5 py-2 text-[11px] text-cyan-200/90 leading-snug">
                  Drag a <strong className="text-sky-300">PLA</strong>
                  {petgUnlocked ? (
                    <>
                      {' '}or <strong className="text-purple-300">PETG</strong>
                    </>
                  ) : null}{' '}
                  bag from the bottom tray over this Recycler to start.
                </div>
              )}
              {status === 'ready' && (() => {
                const readyYield = 1;
                const wouldOverflow = usedStorage + readyYield > maxStorage;
                return (
                  <button
                    type="button"
                    onClick={() => collectMachine(machine.row, machine.col)}
                    disabled={wouldOverflow}
                    className={`w-full py-2 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
                      wouldOverflow
                        ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40 cursor-not-allowed'
                        : activeMat === 'petg'
                          ? 'bg-purple-500 hover:bg-purple-400 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {wouldOverflow
                      ? `Storage Full! (${usedStorage}/${maxStorage})`
                      : `Collect +1 ${activeMat.toUpperCase()} Spool`}
                  </button>
                );
              })()}

              {/* Global Stats Card */}
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Extruder Output</span>
                  <span className="text-slate-200 inline-flex items-center gap-1 normal-case">
                    <SpoolIcon className="w-3 h-3" /> 1 Spool / cycle
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-sky-300 font-semibold">
                    PLA ({formatCycleSeconds(plaCycleMs)}
                    {nextPlaMs !== null && nextPlaMs < plaCycleMs
                      ? ` → ${formatCycleSeconds(nextPlaMs)}`
                      : ''}
                    )
                  </span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      plaFail === 0 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {formatFailPercent(plaFail)} fail
                    {nextPlaFail !== null && (
                      <span className="text-emerald-400 ml-1">→ {formatFailPercent(nextPlaFail)}</span>
                    )}
                  </span>
                </div>
                {petgUnlocked && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-purple-300 font-semibold">
                      PETG ({formatCycleSeconds(petgCycleMs)}
                      {nextPetgMs !== null && nextPetgMs < petgCycleMs
                        ? ` → ${formatCycleSeconds(nextPetgMs)}`
                        : ''}
                      )
                    </span>
                    <span
                      className={`font-extrabold tabular-nums ${
                        petgFail === 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {formatFailPercent(petgFail)} fail
                      {nextPetgFail !== null && (
                        <span className="text-emerald-400 ml-1">→ {formatFailPercent(nextPetgFail)}</span>
                      )}
                    </span>
                  </div>
                )}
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
                  Global upgrade in the Top Bar — speeds up cycles and reduces clog failures for <strong className="text-slate-200">all Recyclers</strong>.
                  {failBoostPct > 0 && (
                    <span className="text-emerald-400 font-bold ml-1">
                      Next: -{failBoostPct}% fail risk
                    </span>
                  )}
                </p>
                {!isTechMax && techCost !== null && nextTechCfg && (
                  <button
                    type="button"
                    disabled={!canAffordTech}
                    onClick={() => upgradeRecyclerTech()}
                    className={`w-full flex items-center justify-center flex-wrap gap-1 py-2 rounded-xl text-[11px] font-extrabold border transition active:scale-[0.98] ${
                      canAffordTech
                        ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                        : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      Upgrade Tech
                      {failBoostPct > 0 ? ` (-${failBoostPct}% risk)` : ''}
                    </span>
                    {techLevelLocked ? (
                      <span className="px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[10px]">
                        Req. Lv. {nextTechCfg.minLevel}
                      </span>
                    ) : (
                      <>
                        <span className={canAffordTech ? 'text-slate-950' : 'text-rose-400'}>
                          ({techCost}
                        </span>
                        <CoinIcon className="w-3.5 h-3.5" />
                        <span className={canAffordTech ? 'text-slate-950' : 'text-rose-400'}>)</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </>
          );
        })()}

        {/* CAD WORKSTATION — DESIGN .STL TAB */}
        {isCad && inspectorTab === 'orders' && (
          <>
            <div className="rounded-xl bg-cyan-950/35 border border-cyan-500/35 px-2.5 py-2 flex items-center gap-2 text-[10px] text-cyan-200 leading-snug">
              <StlBadgeIcon className="w-5 h-5 shrink-0" />
              <span>
                Digital <strong className="text-cyan-300">.STL</strong> files use{' '}
                <strong className="text-emerald-300">0 filament</strong> and{' '}
                <strong className="text-emerald-300">0 Barn slots</strong>.
              </span>
            </div>

            {status === 'ready' && (
              <button
                type="button"
                onClick={() => collectMachine(machine.row, machine.col)}
                className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold transition active:scale-[0.98]"
              >
                Collect .STL Blueprint (+2 XP)
              </button>
            )}

            {status === 'working' && (
              <div className="bg-slate-800/90 border border-cyan-500/35 rounded-xl p-2.5 text-[11px] text-slate-300">
                CAD modeling finishes in{' '}
                <span className="font-extrabold text-cyan-300 tabular-nums">
                  {formatDurationCompact(remainingMs)}
                </span>
                .
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              {CUSTOM_BLUEPRINTS.map((bp) => {
                const durationMs = Math.max(
                  1000,
                  Math.round(bp.designDurationMs * curCadCfg.designSpeedMultiplier),
                );
                const stockCount = customBlueprints[bp.id]?.count ?? 0;
                const canStart = status === 'idle';
                const petgNote = bp.material === 'petg' && !petgUnlocked;

                return (
                  <button
                    key={bp.id}
                    type="button"
                    disabled={!canStart}
                    onClick={() => startCadJob(machine.row, machine.col, bp.id)}
                    title={`${bp.name} — ${formatDurationCompact(durationMs)} • ${bp.tagline}`}
                    className={`group relative w-full flex items-center gap-2 p-1.5 pr-2 rounded-xl border text-left transition active:scale-[0.98] ${
                      canStart
                        ? 'bg-slate-800 hover:bg-cyan-950/45 border-cyan-600/45 hover:border-cyan-400/70'
                        : 'bg-slate-800/75 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <div className="w-11 h-11 p-0.5 rounded-xl border border-cyan-500/35 bg-slate-950/90 flex items-center justify-center shrink-0 overflow-hidden">
                      <BlueprintIcon blueprintId={bp.id} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold text-slate-100 truncate">
                        {bp.shortName}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-bold">
                        <span className="text-cyan-300 tabular-nums">
                          {formatDurationCompact(durationMs)}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span
                          className={
                            bp.material === 'petg' ? 'text-purple-300' : 'text-sky-300'
                          }
                        >
                          {bp.material.toUpperCase()}
                        </span>
                        {petgNote && (
                          <span className="text-[9px] text-amber-300">(Sell .STL)</span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md border ${
                        stockCount > 0
                          ? 'bg-cyan-950/80 text-cyan-200 border-cyan-500/50'
                          : 'bg-slate-900/60 text-slate-400 border-slate-800'
                      }`}
                    >
                      {stockCount > 0 ? `×${stockCount}` : '+1'}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* CAD WORKSTATION — UPGRADE TAB */}
        {isCad && inspectorTab === 'upgrade' && (() => {
          const next = isMaxCadLevel ? null : getCadStationLevelConfig(cadLevel + 1);
          const curSpeedPct = Math.round((1 - curCadCfg.designSpeedMultiplier) * 100);
          const nextSpeedPct = next ? Math.round((1 - next.designSpeedMultiplier) * 100) : null;
          const failBoostPct = next
            ? getReliabilityBoostPercent(curCadCfg.meshFailMultiplier, next.meshFailMultiplier)
            : 0;

          return (
            <>
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Workstation Performance
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Design Time Saved</span>
                  <span className="font-extrabold text-slate-100 tabular-nums">
                    -{curSpeedPct}%
                    {nextSpeedPct !== null && (
                      <span className="text-emerald-400 ml-1">→ -{nextSpeedPct}%</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Optimized Mesh</span>
                  <span className="font-extrabold text-cyan-300 tabular-nums">
                    {curCadCfg.meshFailMultiplier.toFixed(2)}× fail
                    {next && (
                      <span className="text-emerald-400 ml-1">
                        → {next.meshFailMultiplier.toFixed(2)}×
                      </span>
                    )}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug pt-0.5">
                  Higher-tier CAD stations generate <strong className="text-cyan-300">Optimized Mesh</strong> .STL files that reduce spaghetti failure on 3D Printers.
                </p>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-100">
                    {isMaxCadLevel ? 'Max Level Reached' : `Upgrade to Lv.${cadLevel + 1}`}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {cadLevel}/{MAX_CAD_STATION_LEVEL}
                  </span>
                </div>

                {!isMaxCadLevel && cadUpgradeCost !== null && next && (() => {
                  const cadLevelLocked = playerLevel < next.minLevel;
                  const canClickUpgrade = canAffordCadUpgrade && !cadLevelLocked;
                  return (
                    <button
                      type="button"
                      disabled={!canClickUpgrade}
                      onClick={() => upgradeMachine(machine.row, machine.col)}
                      className={`w-full flex items-center justify-center flex-wrap gap-1 py-2 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                        canClickUpgrade
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-300/80'
                          : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <span>
                        Upgrade
                        {failBoostPct > 0 ? ` (-${failBoostPct}% print risk)` : ''}
                      </span>
                      {cadLevelLocked ? (
                        <span className="px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[10px]">
                          Req. Lv. {next.minLevel}
                        </span>
                      ) : (
                        <>
                          <span className={canClickUpgrade ? 'text-slate-950' : 'text-rose-400'}>
                            ({cadUpgradeCost}
                          </span>
                          <CoinIcon className="w-3.5 h-3.5" />
                          <span className={canClickUpgrade ? 'text-slate-950' : 'text-rose-400'}>)</span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            </>
          );
        })()}

        {/* PRINTER — PRINT ORDERS TAB */}
        {isPrinter && inspectorTab === 'orders' && (
          <>
            <div className="flex items-center justify-between text-[10px] px-0.5 font-semibold">
              <span className="text-slate-400">Prints to Barn</span>
              <span className="tabular-nums flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 text-sky-300"
                  title={`${filament.pla} PLA Spools`}
                >
                  <SpoolIcon className="w-3.5 h-3.5" />×{filament.pla}
                </span>
                {petgUnlocked && (
                  <span
                    className="inline-flex items-center gap-1 text-purple-300"
                    title={`${filament.petg} PETG Spools`}
                  >
                    <PetgSpoolIcon className="w-3.5 h-3.5" />×{filament.petg}
                  </span>
                )}
              </span>
            </div>

            {status === 'failed' && (
              <button
                type="button"
                onClick={() => collectMachine(machine.row, machine.col)}
                className="w-full py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold shadow-md shadow-rose-500/20 transition active:scale-[0.98]"
              >
                Clear Spaghetti Jam
              </button>
            )}

            {status === 'ready' && (() => {
              const wouldOverflow = usedStorage + 1 > maxStorage;
              return (
                <button
                  type="button"
                  disabled={wouldOverflow}
                  onClick={() => collectMachine(machine.row, machine.col)}
                  className={`w-full py-2 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
                    wouldOverflow
                      ? 'bg-rose-950/70 text-rose-300 border border-rose-500/40 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {wouldOverflow
                    ? `Storage Full! (${usedStorage}/${maxStorage})`
                    : `Collect to Barn${(machine.job?.tipCoins ?? 0) > 0 ? ` (+${machine.job?.tipCoins}c Tip)` : ''}`}
                </button>
              );
            })()}

            {status === 'working' && (
              <div className="bg-slate-800/90 border border-orange-500/35 rounded-xl p-2.5 text-[11px] text-slate-300">
                Printing finishes in{' '}
                <span className="font-extrabold text-amber-300 tabular-nums">
                  {formatDurationCompact(remainingMs)}
                </span>
                .
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 mt-1">
              <button
                type="button"
                onClick={() => setOrderTab('standard')}
                className={`py-1 rounded-lg text-[10px] font-extrabold transition ${
                  orderTab === 'standard'
                    ? 'bg-slate-700 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setOrderTab('custom')}
                className={`py-1 rounded-lg text-[10px] font-extrabold transition ${
                  orderTab === 'custom'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-cyan-200'
                }`}
              >
                Custom (.STL)
              </button>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {(orderTab === 'standard' ? STANDARD_PRINT_ORDERS : CUSTOM_PRINT_ORDERS)
                .filter((o) => petgUnlocked || o.material === 'pla')
                .map((order) => {
                const scaled = getOrderStatsForLevel(order, printerLevel);
                const bpEntry = order.requiredBlueprintId
                  ? customBlueprints[order.requiredBlueprintId]
                  : undefined;
                const stlCount = bpEntry?.count ?? 0;
                const bestMeshMult = bpEntry && bpEntry.count > 0 ? (bpEntry.meshMultipliers[0] ?? 1.0) : 1.0;
                const failRate = getPrinterFailRate(printerLevel, order) * bestMeshMult;
                const failPctLabel = `${formatFailPercent(failRate)} fail`;
                const levelLocked = printerLevel < order.minPrinterLevel;
                const stockForMat = filament[order.material] ?? 0;
                const currentStock = finishedInventory[order.id] ?? 0;
                const missingFilament = stockForMat < order.filamentCost;
                const missingStl = Boolean(order.isCustom && stlCount < 1);
                const canStart = status === 'idle' && !levelLocked && !missingFilament && !missingStl;

                return (
                  <button
                    key={order.id}
                    type="button"
                    data-tutorial-target={`recipe-${order.id}`}
                    disabled={!canStart}
                    onClick={() => startPrintOrder(machine.row, machine.col, order.id)}
                    title={`${order.name} — ${order.filamentCost} ${order.material.toUpperCase()} ${order.filamentCost === 1 ? 'Spool' : 'Spools'}${order.isCustom ? ' + 1 .STL' : ''} • ${formatDurationCompact(scaled.durationMs)} • ${failPctLabel}`}
                    aria-label={`${order.name}, requires ${order.filamentCost} ${order.material.toUpperCase()} ${order.filamentCost === 1 ? 'spool' : 'spools'}, ${formatDurationCompact(scaled.durationMs)}, ${failPctLabel}`}
                    className={`group relative w-full flex items-center gap-2 p-1.5 pr-2 rounded-xl border text-left transition active:scale-[0.98] ${
                      canStart
                        ? order.material === 'petg'
                          ? 'bg-purple-950/35 hover:bg-purple-900/45 border-purple-500/50'
                          : 'bg-slate-800 hover:bg-slate-700/90 border-slate-600/80'
                        : 'bg-slate-800/75 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 p-0.5 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
                        order.material === 'petg'
                          ? 'bg-purple-950/60 border-purple-500/40'
                          : 'bg-slate-900/90 border-slate-700/80'
                      } ${canStart ? '' : 'opacity-75'}`}
                    >
                      <ItemIcon itemId={order.id} />
                    </div>

                    {/* Filament Spool Cost, .STL Cost, Duration & Live Fail Rate */}
                    <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      {levelLocked ? (
                        <div className="inline-block text-[10px] font-extrabold text-amber-300 bg-amber-950/70 border border-amber-500/40 rounded px-1.5 py-0.5">
                          Requires Printer Lv.{order.minPrinterLevel}
                        </div>
                      ) : (
                        <>
                          {order.isCustom && (
                            <span
                              className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                                missingStl ? 'text-rose-400' : 'text-cyan-300'
                              }`}
                            >
                              <StlBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                              {stlCount}/1
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold tabular-nums whitespace-nowrap ${
                              missingFilament
                                ? 'text-rose-400'
                                : order.material === 'petg'
                                  ? 'text-purple-300'
                                  : 'text-sky-300'
                            }`}
                          >
                            {order.material === 'petg' ? (
                              <PetgSpoolIcon className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <SpoolIcon className="w-3.5 h-3.5 shrink-0" />
                            )}
                            ×{order.filamentCost}
                          </span>
                          <span className="text-slate-600 text-[10px]">•</span>
                          <span
                            className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                              canStart ? 'text-slate-200' : 'text-slate-500'
                            }`}
                          >
                            {formatDurationCompact(scaled.durationMs)}
                          </span>
                          <span className="text-slate-600 text-[10px]">•</span>
                          <span
                            className={`text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                              failRate === 0 ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {failPctLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <div className={`shrink-0 flex flex-col items-end gap-0.5 ${canStart ? '' : 'opacity-65'}`}>
                      <span
                        className={`text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md border ${
                          currentStock > 0
                            ? 'bg-slate-900/90 text-slate-200 border-slate-600/80'
                            : 'bg-slate-900/60 text-slate-400 border-slate-800'
                        }`}
                        title={`${currentStock} currently in stock`}
                      >
                        {currentStock > 0 ? `×${currentStock}` : '+1'}
                      </span>
                      {scaled.tipCoins > 0 && !levelLocked && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-300">
                          <CoinIcon className="w-2.5 h-2.5" />+{scaled.tipCoins}
                        </span>
                      )}
                    </div>

                    {/* Hover name popup floating cleanly above the card (never obscures icon or roll count) */}
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-2.5 left-2 px-2 py-0.5 rounded-md bg-slate-950 border border-slate-500/90 text-[10px] font-extrabold text-white shadow-xl whitespace-nowrap z-30">
                      {order.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* PRINTER — UPGRADE TAB */}
        {isPrinter && inspectorTab === 'upgrade' && (() => {
          const cur = getPrinterLevelConfig(printerLevel);
          const next = isMaxPrinterLevel ? null : getPrinterLevelConfig(printerLevel + 1);
          const curSpeedPct = Math.round((1 - cur.durationMultiplier) * 100);
          const nextSpeedPct = next ? Math.round((1 - next.durationMultiplier) * 100) : null;
          const curTipPct = Math.round((cur.coinMultiplier - 1) * 100);
          const nextTipPct = next ? Math.round((next.coinMultiplier - 1) * 100) : null;
          const failBoostPct = next
            ? getReliabilityBoostPercent(cur.failMultiplier, next.failMultiplier)
            : 0;

          return (
            <>
              {status === 'failed' && (
                <button
                  type="button"
                  onClick={() => collectMachine(machine.row, machine.col)}
                  className="w-full py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold shadow-md shadow-rose-500/20 transition active:scale-[0.98]"
                >
                  Clear Spaghetti Jam
                </button>
              )}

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
                  <span className="text-slate-300">Failure Risk</span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      cur.failMultiplier === 0 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {cur.failMultiplier.toFixed(1)}×
                    {next && next.failMultiplier !== cur.failMultiplier && (
                      <span className="text-emerald-400 ml-1">
                        → {next.failMultiplier.toFixed(1)}×
                      </span>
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
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">PETG Capability</span>
                  <span className={`font-extrabold ${printerLevel >= 2 ? 'text-purple-300' : 'text-amber-300'}`}>
                    {printerLevel >= 2 ? 'Unlocked' : 'Lv.2 Required'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug pt-0.5">
                  Lv.2+ unlocks <strong className="text-purple-300">PETG prints</strong>; Lv.4 reaches <strong className="text-emerald-300">0% spaghetti failure</strong>!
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

                {!isMaxPrinterLevel && printerUpgradeCost !== null && next && (() => {
                  const printerLevelLocked = playerLevel < next.minLevel;
                  const canClickUpgrade = canAffordPrinterUpgrade && !printerLevelLocked;
                  return (
                    <button
                      type="button"
                      disabled={!canClickUpgrade}
                      onClick={() => upgradeMachine(machine.row, machine.col)}
                      className={`w-full flex items-center justify-center flex-wrap gap-1 py-2 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                        canClickUpgrade
                          ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-300/80'
                          : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <span>
                        Upgrade
                        {failBoostPct > 0 ? ` (-${failBoostPct}% fail risk)` : ''}
                      </span>
                      {printerLevelLocked ? (
                        <span className="px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[10px]">
                          Req. Lv. {next.minLevel}
                        </span>
                      ) : (
                        <>
                          <span className={canClickUpgrade ? 'text-slate-950' : 'text-rose-400'}>
                            ({printerUpgradeCost}
                          </span>
                          <CoinIcon className="w-3.5 h-3.5" />
                          <span className={canClickUpgrade ? 'text-slate-950' : 'text-rose-400'}>)</span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            </>
          );
        })()}
      </div>
    </aside>
  );
}
