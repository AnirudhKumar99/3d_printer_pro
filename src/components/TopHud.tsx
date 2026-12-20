import {
  MAX_RECYCLER_TECH_LEVEL,
  SELL_FILAMENT_BUNDLE,
  getNextRecyclerTechCost,
  getRackUpgradeCost,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon, SpoolIcon } from './Icons';

export function TopHud() {
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const rackLevel = useGameStore((s) => s.rackLevel);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const sellFilament = useGameStore((s) => s.sellFilament);
  const upgradeStorageRack = useGameStore((s) => s.upgradeStorageRack);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const resetGame = useGameStore((s) => s.resetGame);

  const canSell = filament >= SELL_FILAMENT_BUNDLE.grams;
  const rackCost = getRackUpgradeCost(rackLevel);
  const canUpgradeRack = coins >= rackCost;
  const isFull = filament >= maxFilament;
  const isNearFull = !isFull && filament >= maxFilament * 0.85;

  const isTechMax = recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL;
  const techCost = getNextRecyclerTechCost(recyclerTechLevel);
  const canUpgradeTech = techCost !== null && coins >= techCost;

  const handleReset = () => {
    if (window.confirm('Reset PrintFarm progress back to starter garage?')) {
      resetGame();
    }
  };

  return (
    <header className="pointer-events-none absolute top-0 inset-x-0 z-20 px-4 safe-top flex items-center justify-between gap-2 flex-wrap">
      {/* Title + Resource Pills + Global Upgrades */}
      <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
        <div className="hidden lg:flex items-center gap-1.5 mr-1">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300/90">
            PrintFarm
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

        <div
          className={`flex items-center gap-1.5 backdrop-blur-md border rounded-full px-2.5 py-1 shadow-lg transition ${
            isFull
              ? 'bg-rose-950/90 border-rose-500/80'
              : isNearFull
                ? 'bg-amber-950/85 border-amber-500/70'
                : 'bg-slate-900/85 border-slate-700/80'
          }`}
        >
          <SpoolIcon className="w-4.5 h-4.5 shrink-0" />
          <span
            className={`text-sm font-bold tabular-nums ${
              isFull ? 'text-rose-300' : isNearFull ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            {filament}g / {maxFilament}g
          </span>
        </div>

        <button
          type="button"
          onClick={() => upgradeStorageRack()}
          disabled={!canUpgradeRack}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 ${
            canUpgradeRack
              ? 'bg-sky-500/90 hover:bg-sky-400 text-slate-950 border-sky-300/80'
              : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
          }`}
          title="Expand filament storage by 50g"
        >
          <span>Rack +50g</span>
          <span className={canUpgradeRack ? 'text-sky-950/90' : 'text-rose-400'}>
            ({rackCost}c)
          </span>
        </button>

        <button
          type="button"
          onClick={() => upgradeRecyclerTech()}
          disabled={isTechMax || !canUpgradeTech}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 ${
            isTechMax
              ? 'bg-teal-950/90 text-teal-300 border-teal-500/60 cursor-default'
              : canUpgradeTech
                ? 'bg-teal-500/90 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
          }`}
          title="Upgrade global filament yield for ALL Recyclers (5s flat cycle)"
        >
          <span>Extruder Tech Lv.{recyclerTechLevel}</span>
          {isTechMax ? (
            <span className="text-amber-300">MAX</span>
          ) : (
            <span className={canUpgradeTech ? 'text-teal-950/90' : 'text-rose-400'}>
              ({techCost}c)
            </span>
          )}
        </button>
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
