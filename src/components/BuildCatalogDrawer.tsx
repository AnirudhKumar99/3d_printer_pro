import {
  BUILDABLE_MACHINE_TYPES,
  GRID_COLS,
  GRID_ROWS,
  MACHINES,
  getFacilityConfig,
  getMachineBuildCost,
  getMaxPowerForLevel,
  getRequiredLevelForPower,
  getUsedPower,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { BoltIcon, CadWorkstationIcon, CoinIcon, PrinterIcon, RecyclerIcon } from './Icons';

export function BuildCatalogDrawer() {
  const open = useGameStore((s) => s.buildCatalogOpen);
  const coins = useGameStore((s) => s.coins);
  const level = useGameStore((s) => s.level);
  const grid = useGameStore((s) => s.grid);
  const facilityTier = useGameStore((s) => s.facilityTier);
  const unlockedTiles = useGameStore((s) => s.unlockedTiles);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const closeBuildCatalog = useGameStore((s) => s.closeBuildCatalog);

  if (!open) return null;

  const facility = getFacilityConfig(facilityTier);
  const totalTiles = GRID_ROWS * GRID_COLS;
  const unlockedCount = unlockedTiles.length;
  const isMaxed = unlockedCount >= totalTiles;
  const pct = Math.min(100, Math.round((unlockedCount / totalTiles) * 100));
  const usedPower = getUsedPower(grid);
  const maxPower = getMaxPowerForLevel(level);
  const powerFull = usedPower >= maxPower;

  return (
    <aside
      className="hud-side-panel pointer-events-auto absolute right-3 z-30 w-[clamp(236px,26vw,310px)] bg-slate-900/96 backdrop-blur-lg border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-drawer-in"
      style={{ right: 'max(0.75rem, env(safe-area-inset-right))' }}
      aria-label="Build Catalog"
    >
      {/* Header */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 leading-tight">
            Build Catalog
          </h2>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Expand your floor or place new machines
          </p>
        </div>

        <button
          type="button"
          onClick={closeBuildCatalog}
          className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold active:scale-95 transition shrink-0"
          aria-label="Close build catalog"
        >
          ×
        </button>
      </div>

      {/* Scrollable Catalog */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 flex flex-col gap-2">
        {/* Compact Garage Floor Progress */}
        <div className="rounded-xl p-2.5 border border-emerald-500/35 bg-emerald-950/25 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1.5">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
                Garage Floor Progress
              </div>
              <div className="text-xs font-extrabold text-slate-100 mt-0.5 tabular-nums">
                {facility.name} · {unlockedCount} / {totalTiles} Tiles
              </div>
            </div>
            <span className="shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-900/80 text-slate-300 border border-slate-700/80">
              Tier {facility.tier}
            </span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-emerald-400 transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>

          {isMaxed ? (
            <div className="rounded-lg bg-slate-900/80 border border-amber-500/35 px-2.5 py-1.5 text-[10px] font-bold text-amber-300 text-center">
              Home Garage Maxed (81 / 81) — Next Facility Coming Soon
            </div>
          ) : (
            <p className="text-[10px] text-emerald-200/85 leading-snug">
              Tap any adjacent locked tile on the floor to clear space.
            </p>
          )}
        </div>

        {/* Divider Label + Power Capacity */}
        <div className="flex items-center justify-between px-0.5 pt-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Machines
          </span>
          <span
            className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold tabular-nums ${
              powerFull ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            <BoltIcon className="w-3 h-3 shrink-0 text-amber-400" />
            <span>
              {usedPower} / {maxPower}W
            </span>
          </span>
        </div>

        {/* Machine Cards */}
        {BUILDABLE_MACHINE_TYPES.map((type) => {
          const cfg = MACHINES[type];
          let existingCount = 0;
          for (const row of grid) {
            for (const cell of row) {
              if (cell?.type === type) existingCount += 1;
            }
          }
          const buildCost = getMachineBuildCost(type, existingCount);
          const minLv = cfg.minLevel ?? 1;
          const levelLocked = level < minLv;
          const affordable = coins >= buildCost;
          const powerNeeded = usedPower + cfg.powerDraw;
          const powerBlocked = powerNeeded > maxPower;
          const reqPowerLevel = getRequiredLevelForPower(powerNeeded);
          const canBuild = !levelLocked && affordable && !powerBlocked;

          return (
            <button
              key={type}
              type="button"
              data-tutorial-target={type === 'cad_workstation' ? 'cad-workstation-card' : undefined}
              disabled={!canBuild}
              onClick={() => setBuildMode(type)}
              className={`w-full flex items-start gap-2.5 p-3 rounded-xl border text-left transition active:scale-[0.98] ${
                canBuild
                  ? type === 'recycler'
                    ? 'bg-slate-800/95 hover:bg-slate-700/90 border-teal-500/50'
                    : type === 'cad_workstation'
                      ? 'bg-slate-800/95 hover:bg-slate-700/90 border-cyan-500/55'
                      : 'bg-slate-800/95 hover:bg-slate-700/90 border-orange-500/50'
                  : 'bg-slate-800/45 border-slate-800 cursor-not-allowed opacity-75'
              }`}
            >
              {type === 'recycler' ? (
                <RecyclerIcon className="w-10 h-10 shrink-0 mt-0.5" />
              ) : type === 'cad_workstation' ? (
                <CadWorkstationIcon className="w-10 h-10 shrink-0 mt-0.5" />
              ) : (
                <PrinterIcon className="w-10 h-10 shrink-0 mt-0.5" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-xs font-extrabold truncate ${
                      canBuild ? 'text-slate-100' : 'text-slate-400'
                    }`}
                  >
                    {cfg.label}
                  </span>
                </div>

                <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                  {cfg.description}
                </p>

                <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                      affordable
                        ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                        : 'bg-rose-950/60 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{buildCost}c</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums border ${
                      powerBlocked
                        ? 'bg-rose-950/60 text-rose-400 border-rose-500/35'
                        : 'bg-slate-900/80 text-amber-300 border-slate-700/80'
                    }`}
                  >
                    <BoltIcon className="w-2.5 h-2.5 shrink-0 text-amber-400" />
                    <span>{cfg.powerDraw}W</span>
                  </span>

                  {levelLocked ? (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                      Req. Lv. {minLv}
                    </span>
                  ) : powerBlocked ? (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-950/80 text-amber-300 border border-amber-500/40">
                      Needs Lv. {reqPowerLevel} Power
                    </span>
                  ) : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
