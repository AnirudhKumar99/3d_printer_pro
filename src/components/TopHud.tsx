import { useEffect, useState } from 'react';
import {
  GAME_TITLE,
  MAX_RECYCLER_TECH_LEVEL,
  PETG_UNLOCK_COST_GEMS,
  PETG_UNLOCK_MIN_LEVEL,
  getMaxPowerForLevel,
  getNextRecyclerTechCost,
  getRecyclerTechConfig,
  getReliabilityBoostPercent,
  getUsedPower,
  getUsedStorage,
  getXpForNextLevel,
} from '../config/gameConfig';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import {
  BoltIcon,
  CoinIcon,
  GemIcon,
  HelpIcon,
  JournalIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
} from './Icons';

function StorageBoxIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

function FullscreenIcon({ active, className = 'w-3.5 h-3.5' }: { active: boolean; className?: string }) {
  return active ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 3v3a2 2 0 0 1-2 2H3" />
      <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
      <path d="M3 16h3a2 2 0 0 1 2 2v3" />
      <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 8V5a2 2 0 0 1 2-2h3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
    </svg>
  );
}

export function TopHud() {
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const recentLevelUp = useGameStore((s) => s.recentLevelUp);
  const dismissLevelUp = useGameStore((s) => s.dismissLevelUp);
  const filament = useGameStore((s) => s.filament);
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const maxStorage = useGameStore((s) => s.maxStorage);
  const grid = useGameStore((s) => s.grid);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const storagePulseAt = useGameStore((s) => s.storagePulseAt);
  const openStorageModal = useGameStore((s) => s.openStorageModal);
  const upgradeRecyclerTech = useGameStore((s) => s.upgradeRecyclerTech);
  const unlockPetg = useGameStore((s) => s.unlockPetg);
  const openStoryJournal = useGameStore((s) => s.openStoryJournal);
  const expoTrophyEarned = useGameStore((s) => s.expoTrophyEarned);
  const replayTutorial = useGameStore((s) => s.replayTutorial);
  const resetGame = useGameStore((s) => s.resetGame);

  const [isPulsing, setIsPulsing] = useState(false);
  useEffect(() => {
    if (!storagePulseAt) return;
    setIsPulsing(true);
    const t = window.setTimeout(() => setIsPulsing(false), 680);
    return () => window.clearTimeout(t);
  }, [storagePulseAt]);

  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );
  const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => {
    return soundEngine.subscribeMute(setIsMuted);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!recentLevelUp) return;
    soundEngine.play('levelUp');
    const t = window.setTimeout(() => dismissLevelUp(), 3500);
    return () => window.clearTimeout(t);
  }, [recentLevelUp, dismissLevelUp]);

  const xpNeeded = getXpForNextLevel(level);
  const xpPct = Math.max(0, Math.min(100, Math.round((xp / xpNeeded) * 100)));

  const usedStorage = getUsedStorage(filament, finishedInventory);
  const isFull = usedStorage >= maxStorage;
  const isNearFull = !isFull && usedStorage >= maxStorage * 0.85;

  const usedPower = getUsedPower(grid);
  const maxPower = getMaxPowerForLevel(level);
  const isPowerAtCap = usedPower >= maxPower;
  const isPowerNearCap = !isPowerAtCap && (usedPower >= maxPower * 0.85 || maxPower - usedPower < 200);

  const isTechMax = recyclerTechLevel >= MAX_RECYCLER_TECH_LEVEL;
  const curTech = getRecyclerTechConfig(recyclerTechLevel);
  const nextTech = isTechMax ? null : getRecyclerTechConfig(recyclerTechLevel + 1);
  const techLevelLocked = Boolean(nextTech && level < nextTech.minLevel);
  const techFailBoostPct = nextTech
    ? getReliabilityBoostPercent(curTech.failMultiplier, nextTech.failMultiplier)
    : 0;
  const techCost = getNextRecyclerTechCost(recyclerTechLevel);
  const canUpgradeTech = techCost !== null && !techLevelLocked && coins >= techCost;
  const petgLevelLocked = level < PETG_UNLOCK_MIN_LEVEL;
  const canUnlockPetg = !petgLevelLocked && gems >= PETG_UNLOCK_COST_GEMS;

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        // Opportunistic landscape lock (supported on Android Chrome; safely ignored on iOS/desktop)
        const orient = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
        if (orient?.lock) {
          try {
            await orient.lock('landscape');
          } catch {
            // Safely ignore unsupported orientation lock
          }
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Safely ignore fullscreen rejection
    }
  };

  const handleReset = () => {
    if (window.confirm(`Reset ${GAME_TITLE} progress back to starter garage?`)) {
      resetGame();
    }
  };

  return (
    <>
      <header className="hud-top pointer-events-none absolute top-0 inset-x-0 z-20 safe-top flex items-center justify-between gap-1 sm:gap-1.5 flex-wrap">
        {/* Ultra-clean Resource Pills */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 flex-wrap">
          {/* Player Level & XP Pill */}
          <div
            className="hud-pill flex flex-col justify-center bg-slate-900/90 backdrop-blur-md border border-indigo-400/50 rounded-full px-2.5 py-0.5 shadow-lg whitespace-nowrap min-w-[54px]"
            title={`${xp} / ${xpNeeded} XP (${xpPct}%)`}
            aria-label={`Player Level ${level}: ${xp} of ${xpNeeded} XP`}
          >
            <div className="flex items-center justify-center gap-1 leading-none">
              <span className="text-[11px] font-extrabold tabular-nums text-indigo-200">
                Lv. {level}
              </span>
            </div>
            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden mt-0.5">
              <div
                className="h-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-[width] duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <div className="hud-pill flex items-center gap-1 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <CoinIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums text-amber-300">{coins}</span>
        </div>

        <div className="hud-pill flex items-center gap-1 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-full px-2.5 py-1 shadow-lg">
          <GemIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums text-cyan-200">{gems}</span>
        </div>

        {/* Clickable Storage Pill -> Opens Two-Tab Inventory Modal */}
        <button
          type="button"
          onClick={() => openStorageModal('filaments')}
          className={`hud-pill flex items-center gap-1.5 backdrop-blur-md border rounded-full px-3 py-1 shadow-lg transition active:scale-95 whitespace-nowrap ${
            isPulsing ? 'animate-storage-pulse ring-2 ring-rose-400/90 border-rose-400 text-rose-100 bg-rose-900/95' :
            isFull
              ? 'bg-rose-950/95 hover:bg-rose-900/95 border-rose-500/85 text-rose-200'
              : isNearFull
                ? 'bg-amber-950/90 hover:bg-amber-900/90 border-amber-500/80 text-amber-200'
                : 'bg-slate-900/88 hover:bg-slate-800 border-slate-700/85 hover:border-sky-400/60 text-sky-200'
          }`}
          title={`Open Barn Storage (${usedStorage} / ${maxStorage} slots — 1 Spool = 1 Print = 1 Slot)`}
        >
          <StorageBoxIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="text-xs font-extrabold tabular-nums">
            {usedStorage} / {maxStorage}
          </span>
        </button>

          {/* Power Capacity Pill */}
          <div
            className={`hud-pill flex items-center gap-1 backdrop-blur-md border rounded-full px-2.5 py-1 shadow-lg whitespace-nowrap ${
              isPowerAtCap || isPowerNearCap
                ? 'bg-amber-950/92 border-amber-500/80 text-amber-200'
                : 'bg-slate-900/88 border-slate-700/85 text-amber-300'
            }`}
            title={`Garage Power: ${usedPower}W / ${maxPower}W (+400W per Player Level)`}
            aria-label={`Garage Power ${usedPower} of ${maxPower} Watts`}
          >
            <BoltIcon className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span className="text-xs font-extrabold tabular-nums">
              {usedPower}/{maxPower}W
            </span>
          </div>

          {/* Global Extruder Tech Upgrade */}
          <button
            type="button"
            onClick={() => upgradeRecyclerTech()}
            disabled={isTechMax || !canUpgradeTech}
            className={`hud-pill flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-md transition active:scale-95 whitespace-nowrap ${
              isTechMax
                ? 'bg-teal-950/90 text-teal-300 border-teal-500/60 cursor-default'
                : canUpgradeTech
                  ? 'bg-teal-500/90 hover:bg-teal-400 text-slate-950 border-teal-300/80'
                  : 'bg-slate-900/75 text-slate-500 border-slate-700/70 cursor-not-allowed'
            }`}
            title={
              isTechMax
                ? 'Extruder Tech MAX — fastest cycles & 0% fail rate (always 1 Spool/cycle)'
                : techLevelLocked && nextTech
                  ? `Requires Player Lv. ${nextTech.minLevel} (Cost: ${techCost}c)`
                  : `Upgrade Extruder Lv.${recyclerTechLevel} → Lv.${recyclerTechLevel + 1}: faster cycles & -${techFailBoostPct}% fail risk (always 1 Spool/cycle)`
            }
          >
            <span>Extruder Lv.{recyclerTechLevel}</span>
            {isTechMax ? (
              <span className="text-amber-300">MAX</span>
            ) : techLevelLocked && nextTech ? (
              <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40">
                Req. Lv. {nextTech.minLevel}
              </span>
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
              className={`hud-pill flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border shadow-md transition active:scale-95 whitespace-nowrap ${
                canUnlockPetg
                  ? 'bg-purple-500 hover:bg-purple-400 text-white border-purple-300 shadow-purple-500/30'
                  : 'bg-slate-900/75 text-slate-500 border-purple-900/60 cursor-not-allowed'
              }`}
              title={
                petgLevelLocked
                  ? `Unlock PETG Filament at Player Lv. ${PETG_UNLOCK_MIN_LEVEL} (Cost: ${PETG_UNLOCK_COST_GEMS} Gems)`
                  : 'Unlock PETG filament bags, Lv.2+ prints, and high-value contracts'
              }
            >
              <span>Unlock PETG</span>
              {petgLevelLocked ? (
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-300 border border-amber-500/40">
                  Req. Lv. {PETG_UNLOCK_MIN_LEVEL}
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    canUnlockPetg ? 'text-amber-200' : 'text-rose-400'
                  }`}
                >
                  ({PETG_UNLOCK_COST_GEMS}
                  <GemIcon className="w-3 h-3" />)
                </span>
              )}
            </button>
          )}
      </div>

      {/* Right Controls: Story Journal + Help + Mute + Fullscreen + Reset */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => openStoryJournal()}
          className="hud-pill relative shrink-0 flex items-center justify-center text-slate-300 hover:text-amber-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full p-1.5 transition"
          title="Season 1 Story Journal"
          aria-label="Open Story Journal"
        >
          <JournalIcon className="w-3.5 h-3.5" />
          {expoTrophyEarned && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 border border-slate-950" />
          )}
        </button>

        <button
          type="button"
          onClick={() => replayTutorial()}
          className="hud-pill shrink-0 flex items-center justify-center text-slate-300 hover:text-cyan-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full p-1.5 transition"
          title="Replay tutorial & re-enable tips"
          aria-label="Replay tutorial"
        >
          <HelpIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => soundEngine.toggleMute()}
          className={`hud-pill shrink-0 flex items-center justify-center active:scale-95 bg-slate-900/75 border rounded-full p-1.5 transition ${
            isMuted
              ? 'text-slate-500 hover:text-slate-300 border-slate-700/70'
              : 'text-emerald-300 hover:text-emerald-200 border-emerald-500/40'
          }`}
          title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          aria-pressed={isMuted}
        >
          {isMuted ? (
            <SoundOffIcon className="w-3.5 h-3.5" />
          ) : (
            <SoundOnIcon className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          className="hud-pill shrink-0 flex items-center justify-center text-slate-300 hover:text-sky-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full p-1.5 transition"
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen landscape'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          <FullscreenIcon active={isFullscreen} className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="hud-pill shrink-0 text-[11px] font-semibold tracking-wide text-slate-400 hover:text-rose-300 active:scale-95 bg-slate-900/75 border border-slate-700/70 rounded-full px-2.5 py-1 transition"
          title="Reset saved game"
        >
          Reset
        </button>
      </div>
    </header>

      {/* Non-blocking Level-Up Celebration Toast */}
      {recentLevelUp && (
        <div className="pointer-events-none fixed top-12 inset-x-0 z-40 flex justify-center px-4 animate-fade-in">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-950/95 via-slate-900/95 to-emerald-950/95 border border-emerald-400/70 shadow-[0_10px_30px_rgba(16,185,129,0.28)] backdrop-blur-md text-xs font-extrabold whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1 text-amber-300">
              <StarIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Level {recentLevelUp.level} Reached!</span>
            </span>
            <span className="text-amber-200 tabular-nums">+{recentLevelUp.bonusCoins}c</span>
            <span className="text-slate-500">·</span>
            <span className="inline-flex items-center gap-0.5 text-cyan-300 tabular-nums">
              +{recentLevelUp.bonusGems} Gems
            </span>
            <span className="text-slate-500">·</span>
            <span className="inline-flex items-center gap-0.5 text-amber-300">
              <BoltIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Breaker Upgraded!</span>
            </span>
            {recentLevelUp.milestone && (
              <>
                <span className="text-slate-500 hidden sm:inline">·</span>
                <span className="text-emerald-300 hidden sm:inline">{recentLevelUp.milestone}</span>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
