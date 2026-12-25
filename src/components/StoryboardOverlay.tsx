import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  CHARACTER_META,
  INTRO_STORYBOARD_PANELS,
  SEASON_1_BEAT_MAP,
  type StoryBubble,
} from '../config/storyConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon } from './Icons';
import { ExpoTrophyIcon, IntroPanelArtwork, StoryPortrait } from './StoryPortrait';

const TYPEWRITER_MS_PER_CHAR = 30;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

export function StoryboardOverlay() {
  const appPhase = useGameStore((s) => s.appPhase);
  const activeStoryId = useGameStore((s) => s.activeStoryId);
  const storyReplayId = useGameStore((s) => s.storyReplayId);
  const completeIntroStoryboard = useGameStore((s) => s.completeIntroStoryboard);
  const completeStoryBeat = useGameStore((s) => s.completeStoryBeat);
  const closeStoryReplay = useGameStore((s) => s.closeStoryReplay);

  const reducedMotion = usePrefersReducedMotion();

  const isIntroMode = appPhase === 'intro_storyboard' || storyReplayId === 'intro';
  const activeBeatId =
    !isIntroMode ? (storyReplayId ?? activeStoryId) : null;
  const activeBeat = activeBeatId ? SEASON_1_BEAT_MAP[activeBeatId] : null;
  const isReplay = storyReplayId !== null;

  const [panelIdx, setPanelIdx] = useState(0);
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const nonSpaceCounterRef = useRef(0);

  // Reset indices whenever the active story scene changes
  const sceneKey = isIntroMode ? `intro:${storyReplayId ?? 'live'}` : activeBeat ? `beat:${activeBeat.id}:${isReplay ? 'r' : 'l'}` : 'none';

  useEffect(() => {
    setPanelIdx(0);
    setBubbleIdx(0);
    setCharCount(0);
    nonSpaceCounterRef.current = 0;
  }, [sceneKey]);

  const currentPanel = isIntroMode ? INTRO_STORYBOARD_PANELS[panelIdx] ?? INTRO_STORYBOARD_PANELS[0] : null;
  const bubbles: StoryBubble[] = useMemo(() => {
    if (isIntroMode && currentPanel) return currentPanel.bubbles;
    if (activeBeat) return activeBeat.bubbles;
    return [];
  }, [isIntroMode, currentPanel, activeBeat]);

  const currentBubble = bubbles[bubbleIdx] ?? bubbles[0] ?? null;
  const fullText = currentBubble?.text ?? '';
  const speakerMeta = currentBubble ? CHARACTER_META[currentBubble.speaker] : CHARACTER_META.gus;

  // Typewriter reveal
  useEffect(() => {
    if (!currentBubble) return;
    if (reducedMotion) {
      setCharCount(fullText.length);
      return;
    }
    setCharCount(0);
    nonSpaceCounterRef.current = 0;

    const timer = window.setInterval(() => {
      setCharCount((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(timer);
          return prev;
        }
        const nextCount = prev + 1;
        const ch = fullText[nextCount - 1];
        if (ch && ch.trim().length > 0) {
          nonSpaceCounterRef.current += 1;
          if (nonSpaceCounterRef.current % 3 === 1) {
            soundEngine.play('dialogueBlip', { pitch: speakerMeta.voicePitch });
          }
        }
        return nextCount;
      });
    }, TYPEWRITER_MS_PER_CHAR);

    return () => window.clearInterval(timer);
  }, [currentBubble, fullText, reducedMotion, speakerMeta.voicePitch]);

  const isTypingComplete = charCount >= fullText.length;

  const finishScene = useCallback(() => {
    if (isReplay) {
      closeStoryReplay();
      soundEngine.play('uiClick');
      return;
    }
    if (isIntroMode) {
      completeIntroStoryboard();
      return;
    }
    if (activeBeat) {
      completeStoryBeat(activeBeat.id);
      soundEngine.play('uiClick');
    }
  }, [isReplay, isIntroMode, activeBeat, closeStoryReplay, completeIntroStoryboard, completeStoryBeat]);

  const handleAdvance = useCallback(() => {
    if (!currentBubble) return;
    // Stage 1: finish typing current sentence immediately
    if (!isTypingComplete) {
      setCharCount(fullText.length);
      return;
    }
    // Stage 2: advance bubble or panel
    if (bubbleIdx + 1 < bubbles.length) {
      setBubbleIdx((i) => i + 1);
      soundEngine.play('uiClick');
      return;
    }
    if (isIntroMode && panelIdx + 1 < INTRO_STORYBOARD_PANELS.length) {
      setPanelIdx((p) => p + 1);
      setBubbleIdx(0);
      soundEngine.play('panelFlip');
      return;
    }
    finishScene();
  }, [currentBubble, isTypingComplete, fullText.length, bubbleIdx, bubbles.length, isIntroMode, panelIdx, finishScene]);

  // Keyboard shortcuts (Space / Enter / Escape)
  useEffect(() => {
    if (!isIntroMode && !activeBeat) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finishScene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isIntroMode, activeBeat, handleAdvance, finishScene]);

  if (!isIntroMode && !activeBeat) return null;
  if (!currentBubble) return null;

  const displayedText = fullText.slice(0, charCount);
  const isVeryLastIntroBubble =
    isIntroMode &&
    panelIdx === INTRO_STORYBOARD_PANELS.length - 1 &&
    bubbleIdx === bubbles.length - 1;
  const isVeryLastBeatBubble = !isIntroMode && bubbleIdx === bubbles.length - 1;

  // MODE A: Full 4-Panel Comic Intro Storyboard (New Game or Replay)
  if (isIntroMode && currentPanel) {
    return (
      <div
        className="absolute inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 select-none touch-none overscroll-none animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label={`Story Panel: ${currentPanel.title}`}
      >
        <div
          onClick={handleAdvance}
          className="relative w-full max-w-xl max-h-[calc(100dvh-16px)] overflow-y-auto bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl p-3 sm:p-5 flex flex-col gap-2 sm:gap-3 cursor-pointer"
        >
          {/* Top bar: panel title, progress dots, Skip Intro */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shrink-0">
                Panel {panelIdx + 1}/{INTRO_STORYBOARD_PANELS.length}
              </span>
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-100 truncate">
                {currentPanel.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                {INTRO_STORYBOARD_PANELS.map((p, i) => (
                  <span
                    key={p.panelId}
                    className={`h-1.5 rounded-full transition-all ${
                      i === panelIdx
                        ? 'w-5 bg-cyan-400'
                        : i < panelIdx
                          ? 'w-2 bg-cyan-700'
                          : 'w-2 bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  finishScene();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-bold transition cursor-pointer"
              >
                {isReplay ? 'Close' : 'Skip Intro'}
              </button>
            </div>
          </div>

          {/* SVG Comic Scene Vignette */}
          <IntroPanelArtwork
            sceneVisual={currentPanel.sceneVisual}
            className="w-full h-28 sm:h-40 max-h-[30dvh] shrink-0"
          />

          {/* Animated Speech Bubble */}
          <div
            className={`relative rounded-2xl bg-slate-950/90 border ${speakerMeta.borderColor} p-2.5 sm:p-3 flex items-start gap-2.5 sm:gap-3`}
          >
            <StoryPortrait
              speaker={currentBubble.speaker}
              mood={currentBubble.mood}
              className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${speakerMeta.badgeBg}`}
                >
                  {speakerMeta.name}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold truncate">
                  {speakerMeta.role}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed min-h-[3.2em]">
                {displayedText}
                {!isTypingComplete && (
                  <span className="inline-block w-1.5 h-3.5 bg-cyan-400 ml-0.5 align-middle animate-pulse" />
                )}
              </p>
            </div>

            {isTypingComplete && !isVeryLastIntroBubble && (
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-cyan-300 shrink-0 self-end animate-bounce"
                fill="currentColor"
                aria-hidden="true"
              >
                <polygon points="6,9 18,9 12,17" />
              </svg>
            )}
          </div>

          {/* Bottom CTA / Prompt */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10px] text-slate-400 font-medium">
              {!isTypingComplete
                ? 'Tap to finish line'
                : isVeryLastIntroBubble
                  ? 'Ready to open the garage!'
                  : 'Tap anywhere for next'}
            </span>

            {isVeryLastIntroBubble && isTypingComplete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  finishScene();
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-cyan-500/25 active:scale-95 transition cursor-pointer"
              >
                {isReplay ? 'Done' : currentPanel.ctaLabel ?? 'Start Printing'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // MODE B: Compact In-Game Milestone Story Beat Banner (or Beat Replay)
  if (!activeBeat) return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-16 sm:bottom-20 z-45 flex justify-center px-3 touch-none overscroll-none animate-fade-in"
      role="dialog"
      aria-label={activeBeat.title}
    >
      <div
        onClick={handleAdvance}
        className={`pointer-events-auto relative w-full max-w-[min(540px,calc(100vw-24px))] rounded-2xl bg-slate-900/96 backdrop-blur-lg border ${speakerMeta.borderColor} shadow-[0_14px_40px_rgba(2,6,23,0.82)] p-3 flex items-start gap-3 cursor-pointer select-none`}
      >
        <StoryPortrait
          speaker={currentBubble.speaker}
          mood={currentBubble.mood}
          className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${speakerMeta.badgeBg}`}
              >
                {speakerMeta.name}
              </span>
              <span className="text-[11px] font-extrabold text-slate-200 truncate">
                {activeBeat.title}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                finishScene();
              }}
              className="shrink-0 px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[10px] font-bold transition cursor-pointer"
            >
              Skip
            </button>
          </div>

          <p className="text-xs text-slate-100 leading-snug min-h-[2.6em]">
            {displayedText}
            {!isTypingComplete && (
              <span className="inline-block w-1.5 h-3 bg-cyan-400 ml-0.5 align-middle animate-pulse" />
            )}
          </p>

          <div className="flex items-center justify-between gap-2 mt-1.5">
            {activeBeat.grantsExpoTrophy && !isReplay ? (
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-amber-300">
                <ExpoTrophyIcon className="w-4 h-4 shrink-0" />
                <span>Maker Expo Trophy!</span>
                {activeBeat.rewardCoins && (
                  <span className="inline-flex items-center gap-0.5 text-amber-200">
                    <CoinIcon className="w-3 h-3" />+{activeBeat.rewardCoins}
                  </span>
                )}
                {activeBeat.rewardGems && (
                  <span className="inline-flex items-center gap-0.5 text-cyan-300">
                    <GemIcon className="w-3 h-3" />+{activeBeat.rewardGems}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[10px] text-slate-400">
                {bubbles.length > 1 ? `${bubbleIdx + 1} / ${bubbles.length}` : 'Season 1'}
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-cyan-300">
              <span>
                {!isTypingComplete
                  ? 'Tap to reveal'
                  : isVeryLastBeatBubble
                    ? 'Tap to continue'
                    : 'Next'}
              </span>
              {isTypingComplete && (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 animate-bounce" fill="currentColor" aria-hidden="true">
                  <polygon points="6,9 18,9 12,17" />
                </svg>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
