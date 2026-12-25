import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CHARACTER_META,
  SEASON_1_BEATS,
} from '../config/storyConfig';
import { useGameStore } from '../store/gameStore';
import { CloseXIcon } from './Icons';
import { ExpoTrophyIcon, StoryPortrait } from './StoryPortrait';

export function StoryJournalModal() {
  const open = useGameStore((s) => s.storyJournalOpen);
  const seenStoryBeats = useGameStore((s) => s.seenStoryBeats);
  const expoTrophyEarned = useGameStore((s) => s.expoTrophyEarned);
  const closeStoryJournal = useGameStore((s) => s.closeStoryJournal);
  const openStoryReplay = useGameStore((s) => s.openStoryReplay);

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

        {/* Scrollable Chapters */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2">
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
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
