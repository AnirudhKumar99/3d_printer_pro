import { SELL_FILAMENT_BUNDLE } from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon, SpoolIcon } from './Icons';

export function TopHud() {
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const sellFilament = useGameStore((s) => s.sellFilament);
  const resetGame = useGameStore((s) => s.resetGame);

  const canSell = filament >= SELL_FILAMENT_BUNDLE.grams;

  const handleReset = () => {
    if (window.confirm('Reset PrintFarm progress back to starter garage?')) {
      resetGame();
    }
  };

  return (
    <header className="pointer-events-none absolute top-0 inset-x-0 z-20 px-4 safe-top flex items-center justify-between gap-2 flex-wrap">
      {/* Title + Resource Pills */}
      <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
        <div className="hidden sm:flex items-center gap-1.5 mr-1">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300/90">
            PrintFarm · Tier 1
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <CoinIcon className="w-4.5 h-4.5 shrink-0" />
          <span className="text-sm font-bold tabular-nums text-amber-300">{coins}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <GemIcon className="w-4.5 h-4.5 shrink-0" />
          <span className="text-sm font-bold tabular-nums text-cyan-200">{gems}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <SpoolIcon className="w-4.5 h-4.5 shrink-0" />
          <span className="text-sm font-bold tabular-nums text-sky-300">{filament}g</span>
        </div>
      </div>

      {/* Quick Cash + Reset */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => sellFilament()}
          disabled={!canSell}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-md border transition active:scale-95 ${
            canSell
              ? 'bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 border-emerald-300/80'
              : 'bg-slate-800/70 text-slate-500 border-slate-700/60 cursor-not-allowed'
          }`}
        >
          <span>Sell {SELL_FILAMENT_BUNDLE.grams}g</span>
          <span className={canSell ? 'text-emerald-950/90' : 'text-slate-500'}>
            (+{SELL_FILAMENT_BUNDLE.coins}c)
          </span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="shrink-0 text-[11px] font-semibold tracking-wide text-slate-400 hover:text-rose-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full px-2.5 py-1 transition"
          title="Reset saved game"
        >
          Reset
        </button>
      </div>
    </header>
  );
}
