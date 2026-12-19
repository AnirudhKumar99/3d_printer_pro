import { MACHINES } from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, PrinterIcon, RecyclerIcon } from './Icons';

export function BottomBar() {
  const coins = useGameStore((s) => s.coins);
  const buildMode = useGameStore((s) => s.buildMode);
  const setBuildMode = useGameStore((s) => s.setBuildMode);

  const recyclerCfg = MACHINES.recycler;
  const printerCfg = MACHINES.printer;

  const canBuyRecycler = coins >= recyclerCfg.costCoins;
  const canBuyPrinter = coins >= printerCfg.costCoins;
  const isPlacingRecycler = buildMode === 'recycler';
  const isPlacingPrinter = buildMode === 'printer';

  return (
    <footer className="pointer-events-none absolute bottom-0 inset-x-0 z-20 px-3 safe-bottom flex flex-col gap-2">
      {buildMode && (
        <div className="pointer-events-auto mx-auto px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 backdrop-blur-md text-xs font-semibold text-emerald-200 shadow-lg animate-fade-in">
          Tap a glowing empty floor tile to place {MACHINES[buildMode].shortLabel}
        </div>
      )}

      <div className="pointer-events-auto mx-auto w-full max-w-md grid grid-cols-2 gap-2.5 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2 shadow-2xl">
        {/* Recycler Button */}
        <button
          type="button"
          onClick={() => setBuildMode(isPlacingRecycler ? null : 'recycler')}
          disabled={!canBuyRecycler && !isPlacingRecycler}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition active:scale-[0.97] min-h-[58px] ${
            isPlacingRecycler
              ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
              : canBuyRecycler
                ? 'bg-slate-800/95 hover:bg-slate-700/95 text-slate-100 border-teal-500/50'
                : 'bg-slate-800/45 text-slate-500 border-slate-700/50 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <RecyclerIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight truncate">
                {isPlacingRecycler ? 'Cancel' : 'Build Recycler'}
              </div>
              <div
                className={`flex items-center gap-1 text-[11px] font-bold mt-0.5 ${
                  isPlacingRecycler
                    ? 'text-emerald-950'
                    : canBuyRecycler
                      ? 'text-amber-300'
                      : 'text-slate-500'
                }`}
              >
                {isPlacingRecycler ? (
                  <span>Placing…</span>
                ) : (
                  <>
                    <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{recyclerCfg.costCoins}c</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </button>

        {/* Printer Button */}
        <button
          type="button"
          onClick={() => setBuildMode(isPlacingPrinter ? null : 'printer')}
          disabled={!canBuyPrinter && !isPlacingPrinter}
          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition active:scale-[0.97] min-h-[58px] ${
            isPlacingPrinter
              ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
              : canBuyPrinter
                ? 'bg-slate-800/95 hover:bg-slate-700/95 text-slate-100 border-orange-500/50'
                : 'bg-slate-800/45 text-slate-500 border-slate-700/50 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <PrinterIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight truncate">
                {isPlacingPrinter ? 'Cancel' : 'Build Printer'}
              </div>
              <div
                className={`flex items-center gap-1 text-[11px] font-bold mt-0.5 ${
                  isPlacingPrinter
                    ? 'text-emerald-950'
                    : canBuyPrinter
                      ? 'text-amber-300'
                      : 'text-slate-500'
                }`}
              >
                {isPlacingPrinter ? (
                  <span>Placing…</span>
                ) : (
                  <>
                    <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{printerCfg.costCoins}c</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </button>
      </div>
    </footer>
  );
}
