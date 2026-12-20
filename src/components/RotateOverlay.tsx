import { useEffect, useState } from 'react';

function isTouchOrCompactPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const isPortrait = window.innerHeight > window.innerWidth;
  if (!isPortrait) return false;
  const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = navigator.maxTouchPoints > 0;
  return isCoarse || hasTouch || window.innerWidth < 768;
}

export function RotateOverlay() {
  const [showGuard, setShowGuard] = useState(isTouchOrCompactPortrait);

  useEffect(() => {
    const update = () => setShowGuard(isTouchOrCompactPortrait());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!showGuard) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/98 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none"
      role="alert"
      aria-live="polite"
    >
      <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-700/80 flex items-center justify-center shadow-2xl mb-5">
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 text-sky-400 animate-rotate-hint"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="20" y="10" width="24" height="44" rx="5" />
          <line x1="29" y1="47" x2="35" y2="47" />
        </svg>
      </div>

      <h1 className="text-xl font-extrabold text-slate-100 tracking-tight">
        Rotate Device to Landscape
      </h1>
      <p className="text-sm text-slate-400 mt-2 max-w-xs leading-relaxed">
        PrintFarm is designed for wide landscape play so your entire 3D-printing garage stays clear and easy to tap.
      </p>
    </div>
  );
}
