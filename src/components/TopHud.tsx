import {
  MAX_RECYCLER_TECH_LEVEL,
  PETG_UNLOCK_COST_GEMS,
  getNextRecyclerTechCost,
  getTotalFilament,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon } from './Icons';

function StorageBoxIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

export function TopHud() {
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const openStorageModal = useGameStore((s) => s.openStorageModal);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const unlockPetg = useGameStore((s) => s.unlockPetg);
  const resetGame = useGameStore((s) => s.resetGame);

  const totalFilament = getTotalFilament(filament);
  const isFull = totalFilament >= maxFilament;
  const isNearFull = !isFull && totalFilament >= maxFilament * 0.85;

  const isTechMax = recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL;
  const techCost = getNextRecyclerTechCost(recyclerTechLevel);
  const canUpgradeTech = techCost !== null && coins >= techCost;
  const canUnlockPetg = gems >= PETG_UNLOCK_COST_GEMS;

  const handleReset = () => {
    if (window.confirm('Reset PrintFarm progress back to starter garage?')) {
      resetGame();
    }
  };

  return (
    <header className="pointer-events-none absolute top-0 inset-x-0 z-20 px-4 safe-top flex items-center justify-between gap-2 flex-wrap">
      {/* Ultra-clean Resource Pills */}
      <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <CoinIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums text-amber-300">{coins}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <GemIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums text-cyan-200">{gems}</span>
        </div>

        {/* Clickable Storage Pill -> Opens Two-Tab Inventory Modal */}
        <button
          type="button"
          onClick={() => openStorageModal('filaments')}
          className={`flex items-center gap-1.5 backdrop-blur-md border rounded-full px-3 py-1 shadow-lg transition active:scale-95 whitespace-nowrap ${
            isFull
              ? 'bg-rose-950/95 hover:bg-rose-900/95 border-rose-500/85 text-rose-200'
              : isNearFull
                ? 'bg-amber-950/90 hover:bg-amber-900/90 border-amber-500/80 text-amber-200'
                : 'bg-slate-900/88 hover:bg-slate-800 border-slate-700/85 hover:border-sky-400/60 text-sky-200'
          }`}
          title="Open Storage & Inventory (upgrade rack, sell filaments & excess prints)"
        >
          <StorageBoxIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums">
            {totalFilament} / {maxFilament}g
          </span>
        </button>

        {/* Global Extruder Tech Upgrade */}
        <button
          type="button"
          onClick={() => upgradeRecyclerTech()}
          disabled={isTechMax || !canUpgradeTech}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 whitespace-nowrap ${
            isTechMax
              ? 'bg-teal-950/90 text-teal-300 border-teal-500/60 cursor-default'
              : canUpgradeTech
                ? 'bg-teal-500/90 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
          }`}
          title="Upgrade global filament yield for ALL Recyclers (PLA 5s / PETG 20s)"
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

        {/* Unlock PETG Tech */}
        {!petgUnlocked && (
          <button
            type="button"
            onClick={() => unlockPetg()}
            disabled={!canUnlockPetg}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border shadow-md transition active:scale-95 whitespace-nowrap ${
              canUnlockPetg
                ? 'bg-purple-500 hover:bg-purple-400 text-white border-purple-300 shadow-purple-500/30'
                : 'bg-slate-900/75 text-slate-500 border-purple-900/60 cursor-not-allowed'
            }`}
            title="Unlock PETG filament bags, Lv.2+ prints, and high-value contracts"
          >
            <span>Unlock PETG</span>
            <span
              className={`inline-flex items-center gap-0.5 ${
                canUnlockPetg ? 'text-amber-200' : 'text-rose-400'
              }`}
            >
              ({PETG_UNLOCK_COST_GEMS}
              <GemIcon className="w-3 h-3" />)
            </span>
          </button>
        )}
      </div>

      {/* Reset */}
      <button
        type="button"
        onClick={handleReset}
        className="pointer-events-auto shrink-0 text-[11px] font-semibold tracking-wide text-slate-400 hover:text-rose-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full px-2.5 py-1 transition"
        title="Reset saved game"
      >
        Reset
      </button>
    </header>
  );
}
