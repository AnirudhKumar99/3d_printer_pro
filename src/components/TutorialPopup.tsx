import { useState } from 'react';
import {
  CONTEXTUAL_TIPS,
  CORE_TUTORIAL_STEPS,
  type TutorialIconId,
} from '../config/tutorialConfig';
import { useGameStore } from '../store/gameStore';
import {
  BoltIcon,
  CadWorkstationIcon,
  PlaBagIcon,
  PrinterIcon,
  SpoolIcon,
  StlBadgeIcon,
  TrophyCubeIcon,
} from './Icons';

function TutorialBadgeIcon({ iconId }: { iconId: TutorialIconId }) {
  switch (iconId) {
    case 'pla_bag':
      return <PlaBagIcon className="w-7 h-7 shrink-0" />;
    case 'spool':
      return <SpoolIcon className="w-7 h-7 shrink-0" />;
    case 'printer':
      return <PrinterIcon className="w-7 h-7 shrink-0" />;
    case 'print_part':
      return <TrophyCubeIcon className="w-6 h-6 shrink-0" />;
    case 'send_order':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-emerald-300 shrink-0" aria-hidden="true">
          <path d="M22 2 11 13" />
          <path d="M22 2 15 22 11 13 2 9 22 2Z" />
        </svg>
      );
    case 'warning_fail':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true">
          <path d="M12 3 2.5 20h19L12 3Z" fill="#7f1d1d" fillOpacity="0.45" />
          <line x1="12" y1="9.5" x2="12" y2="14" />
          <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'frontier_tile':
      return (
        <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
          <polygon points="12,3 22,8.5 12,14 2,8.5" fill="#10b981" fillOpacity="0.3" stroke="#34d399" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="2,8.5 12,14 12,20.5 2,15" fill="#0f766e" fillOpacity="0.55" stroke="#34d399" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="12,14 22,8.5 22,15 12,20.5" fill="#065f46" fillOpacity="0.7" stroke="#34d399" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'power_bolt':
      return <BoltIcon className="w-5 h-5 text-amber-300 shrink-0" />;
    case 'storage_box':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      );
    case 'cad_station':
      return <CadWorkstationIcon className="w-7 h-7 shrink-0" />;
    case 'stl_badge':
      return <StlBadgeIcon className="w-6 h-6 shrink-0" />;
  }
}

export function TutorialPopup() {
  const tutorialStepIndex = useGameStore((s) => s.tutorialStepIndex);
  const tutorialCompleted = useGameStore((s) => s.tutorialCompleted);
  const tutorialDismissed = useGameStore((s) => s.tutorialDismissed);
  const appPhase = useGameStore((s) => s.appPhase);
  const storageModalOpen = useGameStore((s) => s.storageModalOpen);
  const activeStoryId = useGameStore((s) => s.activeStoryId);
  const storyReplayId = useGameStore((s) => s.storyReplayId);
  const storyJournalOpen = useGameStore((s) => s.storyJournalOpen);
  const activeTipId = useGameStore((s) => s.activeTipId);
  const recentLevelUp = useGameStore((s) => s.recentLevelUp);
  const skipTutorial = useGameStore((s) => s.skipTutorial);
  const dismissActiveTip = useGameStore((s) => s.dismissActiveTip);
  const setTutorialDismissed = useGameStore((s) => s.setTutorialDismissed);

  const [dontShowChecked, setDontShowChecked] = useState(false);

  if (
    tutorialDismissed ||
    appPhase !== 'playing' ||
    storageModalOpen ||
    activeStoryId !== null ||
    storyReplayId !== null ||
    storyJournalOpen
  ) {
    return null;
  }

  const isCoreActive =
    !tutorialCompleted &&
    tutorialStepIndex >= 0 &&
    tutorialStepIndex < CORE_TUTORIAL_STEPS.length;
  const activeCoreStep = isCoreActive ? CORE_TUTORIAL_STEPS[tutorialStepIndex] : null;
  const activeTip = !isCoreActive && activeTipId ? CONTEXTUAL_TIPS[activeTipId] : null;

  const entry = activeCoreStep ?? activeTip;
  if (!entry) return null;

  const handleAction = () => {
    if (dontShowChecked) {
      setTutorialDismissed(true);
      setDontShowChecked(false);
    }
    if (activeCoreStep) {
      skipTutorial();
    } else {
      dismissActiveTip();
    }
  };

  const handleCheckboxChange = (checked: boolean) => {
    setDontShowChecked(checked);
    if (checked) {
      setTutorialDismissed(true);
      setDontShowChecked(false);
    }
  };

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-50 flex justify-center px-3 transition-[top] duration-200 ${
        recentLevelUp ? 'top-[88px]' : 'hud-tutorial-top'
      }`}
    >
      <div
        role="status"
        aria-live="polite"
        className={`hud-tutorial-card pointer-events-auto flex flex-col gap-1.5 max-w-[min(450px,calc(100vw-24px))] w-full px-3 py-2 rounded-2xl backdrop-blur-md border shadow-[0_12px_32px_rgba(2,6,23,0.72)] animate-fade-in ${
          activeCoreStep
            ? 'bg-slate-900/92 border-cyan-400/55'
            : 'bg-slate-900/94 border-amber-400/55'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-950/75 border border-slate-700/80 flex items-center justify-center shrink-0 mt-0.5">
            <TutorialBadgeIcon iconId={entry.iconId} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${
                  activeCoreStep
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                }`}
              >
                {activeCoreStep
                  ? `Step ${tutorialStepIndex + 1} / ${CORE_TUTORIAL_STEPS.length}`
                  : 'Tip'}
              </span>
              <span className="text-xs font-extrabold text-slate-100 truncate">
                {entry.title}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
              {entry.instruction}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAction}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/70 text-[10px] font-extrabold transition active:scale-95 cursor-pointer"
          >
            {activeCoreStep ? 'Skip' : 'Got it'}
          </button>
        </div>

        <label className="flex items-center gap-1.5 self-end text-[10px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer select-none leading-none">
          <input
            type="checkbox"
            checked={dontShowChecked}
            onChange={(e) => handleCheckboxChange(e.target.checked)}
            className="w-3 h-3 rounded border-slate-600 bg-slate-950 accent-cyan-400 cursor-pointer"
          />
          <span>Don&apos;t show tutorials again</span>
        </label>
      </div>
    </div>
  );
}
