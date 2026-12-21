import { useEffect, useState } from 'react';
import {
  resetCameraView,
  subscribeCameraSnapshot,
  zoomCameraIn,
  zoomCameraOut,
  type CameraSnapshot,
} from '../game/gridBridge';
import { useGameStore } from '../store/gameStore';

function FitFrameIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 9V5a1 1 0 0 1 1-1h4" />
      <path d="M20 9V5a1 1 0 0 0-1-1h-4" />
      <path d="M4 15v4a1 1 0 0 0 1 1h4" />
      <path d="M20 15v4a1 1 0 0 1-1 1h-4" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

export function ZoomControls() {
  const [camera, setCamera] = useState<CameraSnapshot>({
    zoom: 1,
    minZoom: 0.5,
    maxZoom: 2.2,
    isDefault: true,
  });

  const hasRightDrawerOpen = useGameStore(
    (s) => s.selectedMachineCoords !== null || s.buildCatalogOpen,
  );

  useEffect(() => {
    return subscribeCameraSnapshot(setCamera);
  }, []);

  const canZoomIn = camera.zoom < camera.maxZoom - 0.02;
  const canZoomOut = camera.zoom > camera.minZoom + 0.02;
  const zoomPct = Math.round(camera.zoom * 100);

  return (
    <div
      className={`hud-zoom-controls pointer-events-auto absolute z-20 flex items-center gap-0.5 bg-slate-900/88 backdrop-blur-md border border-slate-700/80 rounded-xl p-1 shadow-xl transition-[right] duration-200 ${
        hasRightDrawerOpen ? 'right-[clamp(254px,calc(26vw+18px),328px)]' : 'right-3'
      }`}
      role="group"
      aria-label="Camera zoom controls"
    >
      <button
        type="button"
        onClick={zoomCameraOut}
        disabled={!canZoomOut}
        className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-black transition active:scale-90 ${
          canZoomOut
            ? 'text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer'
            : 'text-slate-600 cursor-not-allowed'
        }`}
        aria-label="Zoom out"
        title="Zoom out"
      >
        −
      </button>

      <button
        type="button"
        onClick={resetCameraView}
        className={`h-7 px-2 rounded-lg flex items-center gap-1 text-[10px] font-extrabold tabular-nums transition active:scale-95 cursor-pointer ${
          camera.isDefault
            ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            : 'bg-sky-500/20 text-sky-200 border border-sky-400/50 hover:bg-sky-500/30'
        }`}
        aria-label="Fit garage to screen"
        title={`Fit garage view (Current: ${zoomPct}%)`}
      >
        <FitFrameIcon className="w-3 h-3 shrink-0" />
        <span>Fit</span>
      </button>

      <button
        type="button"
        onClick={zoomCameraIn}
        disabled={!canZoomIn}
        className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-black transition active:scale-90 ${
          canZoomIn
            ? 'text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer'
            : 'text-slate-600 cursor-not-allowed'
        }`}
        aria-label="Zoom in"
        title="Zoom in"
      >
        +
      </button>
    </div>
  );
}
