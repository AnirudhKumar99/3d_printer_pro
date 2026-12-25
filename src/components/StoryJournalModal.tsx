import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CUSTOMER_PERSONA_LIST,
  getPersonaUnlockLabel,
  isPersonaEligible,
} from '../config/customerPersonas';
import {
  CHARACTER_META,
  SEASON_1_BEATS,
} from '../config/storyConfig';
import { useGameStore } from '../store/gameStore';
import { CloseXIcon } from './Icons';
import { ExpoTrophyIcon, StoryPortrait } from './StoryPortrait';

type JournalTab = 'chapters' | 'neighborhood';

export function StoryJournalModal() {
  const open = useGameStore((s) => s.storyJournalOpen);
  const level = useGameStore((s) => s.level);
  const grid = useGameStore((s) => s.grid);
  const seenStoryBeats = useGameStore((s) => s.seenStoryBeats);
  const expoTrophyEarned = useGameStore((s) => s.expoTrophyEarned);
  const closeStoryJournal = useGameStore((s) => s.closeStoryJournal);
  const openStoryReplay = useGameStore((s) => s.openStoryReplay);
  const [activeTab, setActiveTab] = useState<JournalTab>('chapters');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeStoryJournal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeStoryJournal]);

  if (!open) return null;

  const unlockedCount = seenStoryBeats.length;
  const cadPlaced = grid.some((row) => row.some((cell) => cell?.type === 'cad_workstation'));
  const unlockedNeighbors = CUSTOMER_PERSONA_LIST.filter((p) =>
    isPersonaEligible(p, level, cadPlaced),
  ).length;

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] pointer-events-auto touch-none overscroll-none bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={closeStoryJournal}
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="Season 1 Story Journal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto w-full max-w-lg max-h-[min(86dvh,540px)] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center shrink-0">
              {expoTrophyEarned ? (
                <ExpoTrophyIcon className="w-5 h-5" />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-cyan-300" aria-hidden="true">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-100 leading-tight">
                Story Journal · Season 1
              </h2>
              <p className="text-[11px] text-slate-400">
                {unlockedCount} / {SEASON_1_BEATS.length} chapters unlocked
                {expoTrophyEarned ? ' · Maker Expo Trophy Earned!' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeStoryJournal}
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center active:scale-95 transition shrink-0"
            aria-label="Close Story Journal"
          >
            <CloseXIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-950/45 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('chapters')}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'chapters'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                : 'bg-slate-800/70 text-slate-400 border border-slate-700/70 hover:text-slate-200'
            }`}
          >
            Chapters ({unlockedCount}/{SEASON_1_BEATS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('neighborhood')}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'neighborhood'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                : 'bg-slate-800/70 text-slate-400 border border-slate-700/70 hover:text-slate-200'
            }`}
          >
            Neighborhood ({unlockedNeighbors}/{CUSTOMER_PERSONA_LIST.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2">
          {activeTab === 'chapters' ? (
            <>
              {/* Intro Comic Card (Always Replayable) */}
              <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/25 p-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <StoryPortrait speaker="gus" mood="happy" className="w-11 h-11 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                      Prologue Comic
                    </div>
                    <div className="text-xs font-extrabold text-slate-100 truncate">
                      Keys to the Garage (4 Panels)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openStoryReplay('intro')}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-extrabold transition active:scale-95 cursor-pointer"
                >
                  Replay
                </button>
              </div>

              {/* Season 1 Beats */}
              {SEASON_1_BEATS.map((beat, index) => {
                const unlocked = seenStoryBeats.includes(beat.id);
                const leadSpeaker = beat.bubbles[0]?.speaker ?? 'gus';
                const speakerMeta = CHARACTER_META[leadSpeaker];

                if (!unlocked) {
                  return (
                    <div
                      key={beat.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/55 p-2.5 flex items-center justify-between gap-3 opacity-70"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 text-slate-600 font-black text-sm">
                          ?
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Chapter {index + 1} · Locked
                          </div>
                          <div className="text-xs font-bold text-slate-400 truncate">
                            {beat.unlockHint}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={beat.id}
                    className={`rounded-xl border ${speakerMeta.borderColor} bg-slate-800/75 p-2.5 flex items-center justify-between gap-3`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StoryPortrait
                        speaker={leadSpeaker}
                        mood={beat.bubbles[0]?.mood}
                        className="w-11 h-11 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded ${speakerMeta.badgeBg}`}
                          >
                            {speakerMeta.name}
                          </span>
                          {beat.grantsExpoTrophy && expoTrophyEarned && (
                            <ExpoTrophyIcon className="w-3.5 h-3.5 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs font-extrabold text-slate-100 truncate mt-0.5">
                          {beat.title}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openStoryReplay(beat.id)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 border border-slate-600 text-[11px] font-extrabold transition active:scale-95 cursor-pointer"
                    >
                      Replay
                    </button>
                  </div>
                );
              })}
            </>
          ) : (
            <>
              <div className="text-[11px] text-slate-400 px-0.5 pb-1">
                Neighbors stop by as your garage levels up—each with their own workshop projects.
              </div>
              {CUSTOMER_PERSONA_LIST.map((persona) => {
                const eligible = isPersonaEligible(persona, level, cadPlaced);
                if (!eligible) {
                  return (
                    <div
                      key={persona.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 flex items-center gap-3 opacity-80"
                    >
                      <div className="relative w-12 h-12 shrink-0">
                        <StoryPortrait
                          characterId={persona.id}
                          mood="neutral"
                          className="w-12 h-12 rounded-full grayscale brightness-[0.2] contrast-125 opacity-60"
                        />
                        <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-2.5 h-2.5 text-slate-400"
                            aria-hidden="true"
                          >
                            <rect x="4" y="11" width="16" height="10" rx="2" />
                            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                          </svg>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="text-xs font-extrabold text-slate-400">
                            {persona.name}
                          </span>
                          <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">
                            {getPersonaUnlockLabel(persona)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Keep expanding and leveling up your garage to meet {persona.name}.
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={persona.id}
                    className={`rounded-xl border ${persona.borderColor} bg-slate-800/75 p-2.5 flex items-start gap-3`}
                  >
                    <StoryPortrait
                      characterId={persona.id}
                      mood="happy"
                      className="w-12 h-12 rounded-full shrink-0 mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-xs font-extrabold text-slate-100">
                          {persona.name}
                        </span>
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded ${persona.badgeBg}`}
                        >
                          {persona.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                        {persona.shortBio}
                      </p>
                      <div className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-slate-900/80 border border-slate-700/80 text-[10px] font-bold text-slate-300">
                        <span className="text-slate-400">Prefers:</span>
                        <span className="text-slate-100">{persona.prefersLabel}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
