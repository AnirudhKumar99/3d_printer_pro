import { useEffect, useState } from 'react';
import { CORE_TUTORIAL_STEPS } from '../config/tutorialConfig';
import { resolveMachineAnchor, type TutorialAnchorRect } from '../game/gridBridge';
import { useGameStore } from '../store/gameStore';

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface OverlayGeometry {
  kind: 'drag' | 'tap';
  color: string;
  start?: RectBox;
  end: RectBox;
  /** Suppresses aggressive bounce while a machine is still mid-cycle */
  softWait?: boolean;
}

function domRectToBox(el: Element | null): RectBox | null {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  if (typeof window !== 'undefined') {
    if (
      r.bottom <= 0 ||
      r.top >= window.innerHeight ||
      r.right <= 0 ||
      r.left >= window.innerWidth
    ) {
      return null;
    }
  }
  return {
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
    w: r.width,
    h: r.height,
  };
}

function machineAnchorToBox(anchor: TutorialAnchorRect | null, usePickup = false): RectBox | null {
  if (!anchor) return null;
  if (usePickup && anchor.isReady && anchor.pickupY !== undefined) {
    return {
      x: anchor.x,
      y: anchor.pickupY,
      w: Math.max(46, Math.min(82, anchor.w * 0.72)),
      h: Math.max(46, Math.min(82, anchor.w * 0.72)),
    };
  }
  return {
    x: anchor.x,
    y: anchor.y,
    w: anchor.w,
    h: anchor.h,
  };
}

function findMatchingRecipeElement(): Element | null {
  const { activeContracts, tutorialRewardClaimed } = useGameStore.getState();
  // During initial onboarding, lock directly onto the Cable Clip recipe for the 1x Cable Clip starter order
  if (!tutorialRewardClaimed) {
    const cableClipEl = document.querySelector(
      '[data-tutorial-target="recipe-cable_clip"]:not([disabled])',
    );
    if (cableClipEl) return cableClipEl;
  }
  // Prefer an enabled recipe matching an active Customer Order requirement
  for (const slot of activeContracts) {
    if (slot.kind !== 'active') continue;
    for (const req of slot.contract.items) {
      if (!req.orderId) continue;
      const el = document.querySelector(
        `[data-tutorial-target="recipe-${req.orderId}"]:not([disabled])`,
      );
      if (el) return el;
    }
  }
  // Fallback: first craftable recipe button
  return document.querySelector('[data-tutorial-target^="recipe-"]:not([disabled])');
}

function computeOverlayGeometry(stepId: string): OverlayGeometry | null {
  switch (stepId) {
    case 'load_raw': {
      const plaEl = document.querySelector('[data-tutorial-target="pla-bag"]');
      const start = domRectToBox(plaEl);
      const endAnchor = resolveMachineAnchor('recycler');
      const end = machineAnchorToBox(endAnchor, false);
      if (!start || !end) return null;
      return { kind: 'drag', color: '#22d3ee', start, end };
    }
    case 'collect_spool': {
      const anchor = resolveMachineAnchor('recycler');
      const end = machineAnchorToBox(anchor, true);
      if (!end) return null;
      return {
        kind: 'tap',
        color: '#22d3ee',
        end,
        softWait: Boolean(anchor?.isWorking && !anchor?.isReady),
      };
    }
    case 'select_printer': {
      const anchor = resolveMachineAnchor('printer');
      const end = machineAnchorToBox(anchor, false);
      if (!end) return null;
      return { kind: 'tap', color: '#fbbf24', end };
    }
    case 'pick_recipe': {
      const recipeEl = findMatchingRecipeElement();
      const end = domRectToBox(recipeEl);
      if (!end) return null;
      return { kind: 'tap', color: '#fbbf24', end };
    }
    case 'collect_print': {
      const anchor = resolveMachineAnchor('printer');
      const end = machineAnchorToBox(anchor, true);
      if (!end) return null;
      return {
        kind: 'tap',
        color: '#fbbf24',
        end,
        softWait: Boolean(anchor?.isWorking && !anchor?.isReady),
      };
    }
    case 'deliver_order': {
      const sendEl =
        document.querySelector('[data-tutorial-target="order-send-starter_cable_clip_order"]') ??
        document.querySelector('[data-tutorial-starter="true"]') ??
        document.querySelector('[data-tutorial-cable-clip-single="true"][data-tutorial-deliverable="true"]') ??
        document.querySelector('[data-tutorial-cable-clip-single="true"]') ??
        document.querySelector('[data-tutorial-deliverable="true"]') ??
        document.querySelector('[data-tutorial-target="orders-toggle"]');
      const end = domRectToBox(sendEl);
      if (!end) return null;
      return { kind: 'tap', color: '#34d399', end };
    }
    default:
      return null;
  }
}

/** Smooth SVG pointing hand icon (crisp at any DPR, zero emoji/raster) */
function PointerHandSvg({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {/* Crisp dark drop shadow silhouette */}
      <path
        d="M15.5 5.5c0-1.9 1.5-3.2 3.2-3.2 1.8 0 3.2 1.3 3.2 3.2v10.2l2.1-.6c1.4-.4 2.8.3 3.2 1.7l.7 1.1 1.6-.4c1.3-.3 2.7.5 3.1 1.8l1.6 5.8c.9 3.4-1.2 8.2-4.6 10.2-2.7 1.6-6.2 2-9.5 1.1-3.1-.8-5.5-2.6-7.3-5.3L6.9 25.1c-1-1.6-.6-3.7 1-4.7 1.5-.9 3.5-.5 4.6 1l3 4.2V5.5Z"
        fill="#020617"
        fillOpacity="0.45"
        transform="translate(1.2, 2)"
      />
      {/* Main white pointing hand */}
      <path
        d="M15.5 5.5c0-1.9 1.5-3.2 3.2-3.2 1.8 0 3.2 1.3 3.2 3.2v10.2l2.1-.6c1.4-.4 2.8.3 3.2 1.7l.7 1.1 1.6-.4c1.3-.3 2.7.5 3.1 1.8l1.6 5.8c.9 3.4-1.2 8.2-4.6 10.2-2.7 1.6-6.2 2-9.5 1.1-3.1-.8-5.5-2.6-7.3-5.3L6.9 25.1c-1-1.6-.6-3.7 1-4.7 1.5-.9 3.5-.5 4.6 1l3 4.2V5.5Z"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Knuckle accent lines */}
      <path
        d="M21.9 15.7v4.8M26.8 17.5v3.8"
        stroke="#64748b"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Evaluates a cubic Bezier curve at parameter t in [0, 1] */
function cubicBezierPoint(
  t: number,
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
): { x: number; y: number } {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * x0 + 3 * uu * t * cx1 + 3 * u * tt * cx2 + ttt * x1,
    y: uuu * y0 + 3 * uu * t * cy1 + 3 * u * tt * cy2 + ttt * y1,
  };
}

export function TutorialOverlay() {
  const tutorialStepIndex = useGameStore((s) => s.tutorialStepIndex);
  const tutorialCompleted = useGameStore((s) => s.tutorialCompleted);
  const tutorialDismissed = useGameStore((s) => s.tutorialDismissed);
  const appPhase = useGameStore((s) => s.appPhase);
  const storageModalOpen = useGameStore((s) => s.storageModalOpen);
  const activeStoryId = useGameStore((s) => s.activeStoryId);
  const storyReplayId = useGameStore((s) => s.storyReplayId);
  const storyJournalOpen = useGameStore((s) => s.storyJournalOpen);
  const draggingMaterial = useGameStore((s) => s.draggingMaterial);

  const isActive =
    appPhase === 'playing' &&
    !storageModalOpen &&
    activeStoryId === null &&
    storyReplayId === null &&
    !storyJournalOpen &&
    !tutorialDismissed &&
    !tutorialCompleted &&
    tutorialStepIndex >= 0 &&
    tutorialStepIndex < CORE_TUTORIAL_STEPS.length;
  const activeStep = isActive ? CORE_TUTORIAL_STEPS[tutorialStepIndex] : null;

  const [geo, setGeo] = useState<OverlayGeometry | null>(null);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!activeStep) {
      setGeo(null);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      setGeo(computeOverlayGeometry(activeStep.id));
      // 2.2s smooth drag loop
      setPhase(((now - startTs) % 2200) / 2200);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeStep?.id]);

  if (!activeStep || !geo) return null;
  // Hide the animated drag trail while the player is actively dragging a bag
  const hideDragTrail = geo.kind === 'drag' && draggingMaterial !== null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  if (geo.kind === 'drag' && geo.start) {
    const x0 = geo.start.x;
    const y0 = geo.start.y;
    const x1 = geo.end.x;
    const y1 = geo.end.y;

    // Arch gracefully to the left/top so it doesn't obscure the 3D Printer center
    const dx = x1 - x0;
    const dy = y1 - y0;
    const curveLift = Math.max(70, Math.min(130, Math.hypot(dx, dy) * 0.35));
    const cx1 = x0 - curveLift * 0.65;
    const cy1 = y0 - Math.abs(dy) * 0.35;
    const cx2 = x1 - curveLift * 0.5;
    const cy2 = y1 + Math.abs(dy) * 0.15;
    const pathD = `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;

    // Smooth pause at start (0..0.14), glide (0.14..0.76), pause at end (0.76..0.9), fade (0.9..1)
    let glideT = 0;
    let handOpacity = 0.94;
    if (phase < 0.14) {
      glideT = 0;
      handOpacity = 0.72 + (phase / 0.14) * 0.22;
    } else if (phase < 0.76) {
      const raw = (phase - 0.14) / 0.62;
      glideT = raw * raw * (3 - 2 * raw);
    } else if (phase < 0.9) {
      glideT = 1;
      handOpacity = 0.94;
    } else {
      glideT = 1;
      handOpacity = Math.max(0, 0.94 * (1 - (phase - 0.9) / 0.1));
    }
    const handPos = cubicBezierPoint(glideT, x0, y0, cx1, cy1, cx2, cy2, x1, y1);

    return (
      <div
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden touch-none overscroll-none"
        aria-hidden="true"
      >
        <svg className="w-full h-full">
          <defs>
            <marker
              id="tut-arrow-cyan"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#67e8f9" />
            </marker>
          </defs>

          {/* Subtle start ring around PLA Bag */}
          <rect
            x={geo.start.x - geo.start.w / 2 - 4}
            y={geo.start.y - geo.start.h / 2 - 4}
            width={geo.start.w + 8}
            height={geo.start.h + 8}
            rx="14"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.5"
            className="animate-tut-svg-pulse"
          />

          {/* Subtle target ellipse around Extruder */}
          <ellipse
            cx={x1}
            cy={y1}
            rx={geo.end.w * 0.44}
            ry={geo.end.h * 0.36}
            fill="#22d3ee"
            fillOpacity="0.1"
            stroke="#67e8f9"
            strokeWidth="2"
            strokeDasharray="6 5"
            className="animate-tut-svg-pulse"
          />

          {/* Curved marching dashed drag trail */}
          {!hideDragTrail && (
            <>
              <path
                d={pathD}
                fill="none"
                stroke="#0f172a"
                strokeWidth="7"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#67e8f9"
                strokeWidth="3.2"
                strokeDasharray="8 7"
                strokeLinecap="round"
                markerEnd="url(#tut-arrow-cyan)"
                className="animate-tut-dash"
              />
            </>
          )}
        </svg>

        {/* Sliding translucent SVG hand gliding from PLA Bag to Extruder */}
        {!hideDragTrail && (
          <div
            className="absolute will-change-transform drop-shadow-[0_6px_12px_rgba(2,6,23,0.65)]"
            style={{
              left: `${handPos.x}px`,
              top: `${handPos.y}px`,
              transform: 'translate(-44%, -10%)',
              opacity: handOpacity,
            }}
          >
            <PointerHandSvg className="w-9 h-9" />
          </div>
        )}
      </div>
    );
  }

  // Tap target ring + edge-aware bouncing SVG pointing hand
  const { end, color, softWait } = geo;
  const nearRightEdge = end.x + end.w / 2 + 52 > vw;
  const nearBottomEdge = end.y + end.h / 2 + 54 > vh;
  const handOffsetX = nearRightEdge ? -end.w * 0.45 - 12 : end.w * 0.42 + 6;
  const handOffsetY = nearBottomEdge ? -end.h * 0.45 - 24 : end.h * 0.25 + 6;
  const handLeft = Math.max(22, Math.min(vw - 22, end.x + handOffsetX));
  const handTop = Math.max(22, Math.min(vh - 22, end.y + handOffsetY));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden touch-none overscroll-none"
      aria-hidden="true"
    >
      <svg className="w-full h-full">
        <rect
          x={end.x - end.w / 2 - 4}
          y={end.y - end.h / 2 - 4}
          width={end.w + 8}
          height={end.h + 8}
          rx={Math.min(18, Math.min(end.w, end.h) * 0.35)}
          fill={color}
          fillOpacity={softWait ? '0.05' : '0.11'}
          stroke={color}
          strokeWidth={softWait ? '2' : '2.8'}
          strokeDasharray={softWait ? '6 5' : undefined}
          className={softWait ? 'opacity-70' : 'animate-tut-svg-pulse'}
        />
      </svg>

      {!softWait && (
        <div
          className="absolute animate-tut-hand-bounce drop-shadow-[0_6px_12px_rgba(2,6,23,0.65)]"
          style={{
            left: `${handLeft}px`,
            top: `${handTop}px`,
            transform: `translate(-40%, -12%) ${nearRightEdge ? 'scaleX(-1)' : ''}`,
          }}
        >
          <PointerHandSvg className="w-9 h-9" />
        </div>
      )}
    </div>
  );
}
