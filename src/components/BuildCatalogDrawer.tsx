import {
  BUILDABLE_MACHINE_TYPES,
  MACHINES,
  getFacilityConfig,
  getNextGarageExpansion,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon, PrinterIcon, RecyclerIcon } from './Icons';

export function BuildCatalogDrawer() {
  const open = useGameStore((s) => s.buildCatalogOpen);
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const facilityTier = useGameStore((s) => s.facilityTier);
  const unlockedGridSize = useGameStore((s) => s.unlockedGridSize);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const expandGarage = useGameStore((s) => s.expandGarage);
  const closeBuildCatalog = useGameStore((s) => s.closeBuildCatalog);

  if (!open) return null;

  const facility = getFacilityConfig(facilityTier);
  const nextExpansion = getNextGarageExpansion(facilityTier, unlockedGridSize);
  const canAffordCoins = nextExpansion ? coins >= nextExpansion.costCoins : false;
  const canAffordGems = nextExpansion ? gems >= nextExpansion.costGems : false;
  const canExpand = Boolean(nextExpansion && canAffordCoins && canAffordGems);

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
        {/* Garage Expansion Section */}
        <div className="rounded-xl p-2.5 border border-emerald-500/35 bg-emerald-950/25 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1.5">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
                Garage Expansion
              </div>
              <div className="text-xs font-extrabold text-slate-100 mt-0.5">
                {facility.name} · {unlockedGridSize}×{unlockedGridSize}
              </div>
            </div>
            <span className="shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-900/80 text-slate-300 border border-slate-700/80">
              Tier {facility.tier}
            </span>
          </div>

          {nextExpansion ? (
            <button
              type="button"
              disabled={!canExpand}
              onClick={() => expandGarage()}
              className={`w-full flex flex-col items-center gap-1 py-2 px-2.5 rounded-lg border text-center transition active:scale-[0.98] ${
                canExpand
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-400 border-slate-700/80 cursor-not-allowed'
              }`}
            >
              <span className="text-[11px] font-extrabold">
                Expand to {nextExpansion.toSize}×{nextExpansion.toSize} (+{nextExpansion.addedTiles} tiles)
              </span>
              <span className="flex items-center gap-2 text-[10px] font-extrabold">
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    canExpand ? 'text-slate-950' : canAffordCoins ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  <CoinIcon className="w-3 h-3" />
                  {nextExpansion.costCoins}c
                </span>
                <span className={canExpand ? 'text-emerald-950/60' : 'text-slate-600'}>+</span>
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    canExpand ? 'text-slate-950' : canAffordGems ? 'text-cyan-300' : 'text-rose-400'
                  }`}
                >
                  <GemIcon className="w-3 h-3" />
                  {nextExpansion.costGems}
                </span>
              </span>
            </button>
          ) : (
            <div className="rounded-lg bg-slate-900/80 border border-amber-500/35 px-2.5 py-2 text-[10px] font-bold text-amber-300 text-center">
              Home Garage Maxed (9×9) — Next Facility Coming Soon
            </div>
          )}
        </div>

        {/* Divider Label */}
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-0.5 pt-1">
          Machines
        </div>

        {/* Machine Cards */}
        {BUILDABLE_MACHINE_TYPES.map((type) => {
          const cfg = MACHINES[type];
          const affordable = coins >= cfg.costCoins;

          return (
            <button
              key={type}
              type="button"
              disabled={!affordable}
              onClick={() => setBuildMode(type)}
              className={`w-full flex items-start gap-2.5 p-3 rounded-xl border text-left transition active:scale-[0.98] ${
                affordable
                  ? type === 'recycler'
                    ? 'bg-slate-800/95 hover:bg-slate-700/90 border-teal-500/50'
                    : 'bg-slate-800/95 hover:bg-slate-700/90 border-orange-500/50'
                  : 'bg-slate-800/45 border-slate-800 cursor-not-allowed opacity-70'
              }`}
            >
              {type === 'recycler' ? (
                <RecyclerIcon className="w-10 h-10 shrink-0 mt-0.5" />
              ) : (
                <PrinterIcon className="w-10 h-10 shrink-0 mt-0.5" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-xs font-extrabold truncate ${
                      affordable ? 'text-slate-100' : 'text-slate-400'
                    }`}
                  >
                    {cfg.label}
                  </span>
                </div>

                <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                  {cfg.description}
                </p>

                <div
                  className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                    affordable
                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                      : 'bg-rose-950/60 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cfg.costCoins}c</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
