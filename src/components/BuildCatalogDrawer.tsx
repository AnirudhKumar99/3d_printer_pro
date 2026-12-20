import { BUILDABLE_MACHINE_TYPES, MACHINES } from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, PrinterIcon, RecyclerIcon } from './Icons';

export function BuildCatalogDrawer() {
  const open = useGameStore((s) => s.buildCatalogOpen);
  const coins = useGameStore((s) => s.coins);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const closeBuildCatalog = useGameStore((s) => s.closeBuildCatalog);

  if (!open) return null;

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
            Select a machine to place on the floor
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

      {/* Machine List */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 flex flex-col gap-2">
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
