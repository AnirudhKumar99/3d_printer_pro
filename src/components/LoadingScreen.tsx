import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { GAME_TAGLINE, GAME_TITLE } from '../config/gameConfig';
import { BOOT_LOADING_LINES } from '../config/storyConfig';
import { useGameStore } from '../store/gameStore';

const LOADING_DURATION_MS = 1900;

export function LoadingScreen() {
  const appPhase = useGameStore((s) => s.appPhase);
  const finishLoading = useGameStore((s) => s.finishLoading);

  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    if (appPhase !== 'loading') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      setFadingOut(true);
      const t = window.setTimeout(() => {
        if (!doneRef.current) {
          doneRef.current = true;
          finishLoading();
        }
      }, 220);
      return () => window.clearTimeout(t);
    }

    const startedAt = performance.now();
    let rafId = 0;
    let fadeTimer: number | null = null;

    const step = (now: number) => {
      if (doneRef.current) return;
      const elapsed = now - startedAt;
      const ratio = Math.min(1, elapsed / LOADING_DURATION_MS);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - ratio, 2.1);
      setProgress(Math.min(100, Math.round(eased * 100)));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setFadingOut(true);
        if (soundEngine.isUnlocked()) {
          soundEngine.play('loadingReady');
        }
        fadeTimer = window.setTimeout(() => {
          if (!doneRef.current) {
            doneRef.current = true;
            finishLoading();
          }
        }, 280);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, [appPhase, finishLoading]);

  if (appPhase !== 'loading') return null;

  const handleFastForward = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    soundEngine.unlock();
    setProgress(100);
    setFadingOut(true);
    soundEngine.play('loadingReady');
    window.setTimeout(() => {
      finishLoading();
    }, 140);
  };

  const lineIndex = Math.min(
    BOOT_LOADING_LINES.length - 1,
    Math.floor((progress / 100) * BOOT_LOADING_LINES.length),
  );
  const bootLine = BOOT_LOADING_LINES[lineIndex];

  // Nozzle carriage X sweeps left-to-right across the build plate as layers fill
  const layerCount = 4;
  const activeLayer = Math.min(layerCount - 1, Math.floor((progress / 100) * layerCount));
  const sweepProgress = ((progress / 100) * layerCount) % 1;
  const nozzleX =
    activeLayer % 2 === 0 ? 36 + sweepProgress * 68 : 104 - sweepProgress * 68;

  return (
    <div
      onClick={handleFastForward}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleFastForward();
      }}
      role="button"
      tabIndex={0}
      aria-label={`Loading ${GAME_TITLE}, tap to skip`}
      className={`absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center px-6 cursor-pointer select-none touch-none overscroll-none transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle blueprint grid glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(34, 211, 238, 0.25), transparent 62%)',
        }}
      />

      <div className="relative flex flex-col items-center gap-4 max-w-xs w-full">
        {/* Animated SVG 3D Nozzle & Layer-Fill Indicator */}
        <svg viewBox="0 0 140 84" className="w-32 h-20" aria-hidden="true">
          {/* Gantry rail */}
          <rect x="20" y="14" width="100" height="5" rx="2.5" fill="#334155" />
          <rect x="20" y="14" width="100" height="2" rx="1" fill="#64748b" />

          {/* Build plate */}
          <polygon points="24,68 116,68 122,74 18,74" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
          <line x1="28" y1="68" x2="112" y2="68" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.65" />

          {/* Stacked printed layers filling bottom-to-top */}
          {[0, 1, 2, 3].map((layer) => {
            const y = 62 - layer * 6;
            const threshold = (layer / layerCount) * 100;
            const layerRatio = Math.max(0, Math.min(1, (progress - threshold) / (100 / layerCount)));
            const w = Math.round(68 * layerRatio);
            if (w <= 0) return null;
            return (
              <rect
                key={layer}
                x={36}
                y={y}
                width={w}
                height={4.5}
                rx={1.8}
                fill={layer === 3 ? '#fbbf24' : layer % 2 === 0 ? '#22d3ee' : '#38bdf8'}
              />
            );
          })}

          {/* Moving extruder carriage & glowing nozzle */}
          <g transform={`translate(${Math.round(nozzleX - 70)}, 0)`}>
            <rect x="61" y="9" width="18" height="14" rx="3" fill="#f97316" stroke="#fdba74" strokeWidth="1" />
            <polygon points="66,23 74,23 70,32" fill="#fbbf24" />
            <circle cx="70" cy="34" r="2.2" fill="#67e8f9" />
          </g>
        </svg>

        {/* Fine Print SVG Wordmark */}
        <div className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 260 44" className="w-52 h-9" role="img" aria-label={GAME_TITLE}>
            <text
              x="130"
              y="31"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="30"
              fontWeight="900"
              letterSpacing="1.5"
              fontFamily="Inter, system-ui, sans-serif"
            >
              FINE <tspan fill="#22d3ee">PRINT</tspan>
            </text>
            <line x1="38" y1="40" x2="222" y2="40" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
          </svg>
          <span className="text-[11px] font-bold tracking-widest uppercase text-slate-400">
            {GAME_TAGLINE}
          </span>
        </div>

        {/* Progress Bar + Rotating Boot Lines */}
        <div className="w-full flex flex-col gap-1.5 mt-1">
          <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-700/80 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span className="truncate">{bootLine}</span>
            <span className="tabular-nums font-extrabold text-cyan-300 ml-2">{progress}%</span>
          </div>
        </div>

        <span className="text-[10px] text-slate-500 font-medium mt-1">
          Tap anywhere to continue
        </span>
      </div>
    </div>
  );
}
