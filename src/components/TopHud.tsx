import { useEffect, useRef, useState } from 'react';
import {
  MATERIAL_META,
  MAX_RECYCLER_TECH_LEVEL,
  PETG_UNLOCK_COST_GEMS,
  getFilamentSellQuote,
  getNextRecyclerTechCost,
  getRackUpgradeCost,
  getTotalFilament,
  type FilamentMaterial,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon, PetgSpoolIcon, SpoolIcon } from './Icons';

export function TopHud() {
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const rackLevel = useGameStore((s) => s.rackLevel);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const sellFilament = useGameStore((s) => s.sellFilament);
  const upgradeStorageRack = useGameStore((s) => s.upgradeStorageRack);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const unlockPetg = useGameStore((s) => s.unlockPetg);
  const resetGame = useGameStore((s) => s.resetGame);

  const [sellMenuOpen, setSellMenuOpen] = useState(false);
  const sellMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sellMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (sellMenuRef.current && !sellMenuRef.current.contains(e.target as Node)) {
        setSellMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSellMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [sellMenuOpen]);

  const totalFilament = getTotalFilament(filament);
  const plaQuote = getFilamentSellQuote('pla', filament.pla);
  const petgQuote = getFilamentSellQuote('petg', filament.petg);
  const plaAllQuote = getFilamentSellQuote('pla', filament.pla, filament.pla);
  const petgAllQuote = getFilamentSellQuote('petg', filament.petg, filament.petg);
  const hasAnyFilament = totalFilament > 0;

  const rackCost = getRackUpgradeCost(rackLevel);
  const canUpgradeRack = coins >= rackCost;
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

  const renderSellRow = (
    material: FilamentMaterial,
    bundleQuote: { grams: number; coins: number },
    allQuote: { grams: number; coins: number },
  ) => {
    const stock = filament[material] ?? 0;
    const disabled = stock <= 0;
    const isPetg = material === 'petg';
    return (
      <div
        key={material}
        className={`rounded-xl p-2 border flex flex-col gap-1.5 ${
          disabled
            ? 'bg-slate-900/50 border-slate-800 opacity-55'
            : isPetg
              ? 'bg-purple-950/35 border-purple-500/45'
              : 'bg-slate-800/85 border-slate-700/80'
        }`}
      >
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1 font-extrabold">
            {isPetg ? <PetgSpoolIcon className="w-3.5 h-3.5" /> : <SpoolIcon className="w-3.5 h-3.5" />}
            <span className={isPetg ? 'text-purple-200' : 'text-sky-200'}>
              {MATERIAL_META[material].label}
            </span>
          </span>
          <span className="font-bold tabular-nums text-slate-300">{stock}g in rack</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => sellFilament(material, bundleQuote.grams)}
            className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-extrabold transition active:scale-95 ${
              disabled
                ? 'bg-slate-900 text-slate-500 cursor-not-allowed'
                : isPetg
                  ? 'bg-purple-500 hover:bg-purple-400 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            Sell {bundleQuote.grams > 0 ? bundleQuote.grams : MATERIAL_META[material].sellGrams}g (+
            {bundleQuote.grams > 0 ? bundleQuote.coins : MATERIAL_META[material].sellCoins}c)
          </button>
          {stock > MATERIAL_META[material].sellGrams && (
            <button
              type="button"
              onClick={() => sellFilament(material, allQuote.grams)}
              className="py-1 px-2 rounded-lg text-[10px] font-bold bg-slate-900 hover:bg-slate-700 text-amber-300 border border-slate-700 transition active:scale-95 whitespace-nowrap"
              title={`Clear all ${stock}g ${MATERIAL_META[material].label}`}
            >
              All (+{allQuote.coins}c)
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <header className="pointer-events-none absolute top-0 inset-x-0 z-20 px-3 safe-top flex items-center justify-between gap-1.5 flex-wrap">
      {/* Resource Pills + Global Upgrades */}
      <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
        <div className="flex items-center gap-1 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2 py-1 shadow-lg">
          <CoinIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold tabular-nums text-amber-300">{coins}</span>
        </div>

        <div className="flex items-center gap-1 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2 py-1 shadow-lg">
          <GemIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold tabular-nums text-cyan-200">{gems}</span>
        </div>

        {/* Shared Multi-Filament Storage Readout */}
        <div
          className={`flex items-center gap-1.5 backdrop-blur-md border rounded-full px-2.5 py-1 shadow-lg transition ${
            isFull
              ? 'bg-rose-950/90 border-rose-500/80'
              : isNearFull
                ? 'bg-amber-950/85 border-amber-500/70'
                : 'bg-slate-900/88 border-slate-700/80'
          }`}
        >
          <SpoolIcon className="w-4 h-4 shrink-0" />
          <span className="text-[11px] font-bold tabular-nums text-sky-300">
            {filament.pla}g
            {petgUnlocked && <span className="text-sky-400/80 ml-0.5">PLA</span>}
          </span>
          {petgUnlocked && (
            <>
              <span className="text-slate-600 text-[10px]">·</span>
              <PetgSpoolIcon className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-bold tabular-nums text-purple-300">
                {filament.petg}g
                <span className="text-purple-400/80 ml-0.5">PETG</span>
              </span>
            </>
          )}
          <span
            className={`text-[11px] font-extrabold tabular-nums ml-0.5 ${
              isFull ? 'text-rose-300' : isNearFull ? 'text-amber-300' : 'text-slate-300'
            }`}
          >
            ({totalFilament}/{maxFilament}g)
          </span>
        </div>

        <button
          type="button"
          onClick={() => upgradeStorageRack()}
          disabled={!canUpgradeRack}
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 whitespace-nowrap ${
            canUpgradeRack
              ? 'bg-sky-500/90 hover:bg-sky-400 text-slate-950 border-sky-300/80'
              : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
          }`}
          title="Expand shared filament storage by 50g"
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
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 whitespace-nowrap ${
            isTechMax
              ? 'bg-teal-950/90 text-teal-300 border-teal-500/60 cursor-default'
              : canUpgradeTech
                ? 'bg-teal-500/90 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
          }`}
          title="Upgrade global filament yield for ALL Recyclers (PLA 5s / PETG 20s)"
        >
          <span>Extruder Lv.{recyclerTechLevel}</span>
          {isTechMax ? (
            <span className="text-amber-300">MAX</span>
          ) : (
            <span className={canUpgradeTech ? 'text-teal-950/90' : 'text-rose-400'}>
              ({techCost}c)
            </span>
          )}
        </button>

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
            <span className={`inline-flex items-center gap-0.5 ${canUnlockPetg ? 'text-amber-200' : 'text-rose-400'}`}>
              ({PETG_UNLOCK_COST_GEMS}
              <GemIcon className="w-3 h-3" />)
            </span>
          </button>
        )}
      </div>

      {/* Quick Cash + Reset */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        {!petgUnlocked ? (
          <button
            type="button"
            onClick={() => sellFilament('pla', plaQuote.grams)}
            disabled={plaQuote.grams <= 0}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md border transition active:scale-95 whitespace-nowrap ${
              plaQuote.grams > 0
                ? 'bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 border-emerald-300/80'
                : 'bg-slate-800/70 text-slate-500 border-slate-700/60 cursor-not-allowed'
            }`}
            title="Sell PLA filament (proportional payout if under 20g)"
          >
            <span>
              Sell {plaQuote.grams > 0 ? plaQuote.grams : MATERIAL_META.pla.sellGrams}g PLA
            </span>
            <span className={plaQuote.grams > 0 ? 'text-emerald-950/90' : 'text-slate-500'}>
              (+{plaQuote.grams > 0 ? plaQuote.coins : MATERIAL_META.pla.sellCoins}c)
            </span>
          </button>
        ) : (
          <div className="relative" ref={sellMenuRef}>
            <button
              type="button"
              onClick={() => setSellMenuOpen((open) => !open)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md border transition active:scale-95 whitespace-nowrap ${
                sellMenuOpen
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                  : hasAnyFilament
                    ? 'bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 border-emerald-300/80'
                    : 'bg-slate-800/75 text-slate-400 border-slate-700/70'
              }`}
              aria-expanded={sellMenuOpen}
              aria-haspopup="true"
            >
              <span>Sell ▾</span>
            </button>

            {sellMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-56 bg-slate-900/98 backdrop-blur-xl border border-slate-700/90 rounded-2xl p-2.5 shadow-2xl flex flex-col gap-2 z-50 animate-fade-in">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                  Sell Filament (Anti-Deadlock)
                </div>
                {renderSellRow('pla', plaQuote, plaAllQuote)}
                {renderSellRow('petg', petgQuote, petgAllQuote)}
              </div>
            )}
          </div>
        )}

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
