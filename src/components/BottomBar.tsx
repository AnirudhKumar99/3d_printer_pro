import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  MACHINES,
  MATERIAL_META,
  formatCycleSeconds,
  formatFailPercent,
  getRecyclerCycleMsForTech,
  getRecyclerFailRate,
  type FilamentMaterial,
} from '../config/gameConfig';
import { CORE_TUTORIAL_STEPS } from '../config/tutorialConfig';
import { resolveClientToGrid } from '../game/gridBridge';
import { useGameStore } from '../store/gameStore';
import { PetgBagIcon, PlaBagIcon } from './Icons';

interface DragPos {
  x: number;
  y: number;
}

function BuildGridIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <line x1="17.5" y1="14" x2="17.5" y2="21" />
      <line x1="14" y1="17.5" x2="21" y2="17.5" />
    </svg>
  );
}

export function BottomBar() {
  const coins = useGameStore((s) => s.coins);
  const buildMode = useGameStore((s) => s.buildMode);
  const buildCatalogOpen = useGameStore((s) => s.buildCatalogOpen);
  const highlightPlaBag = useGameStore(
    (s) =>
      !s.tutorialDismissed &&
      !s.tutorialCompleted &&
      CORE_TUTORIAL_STEPS[s.tutorialStepIndex]?.targetHint === 'pla_bag',
  );
  const movingCoords = useGameStore((s) => s.movingMachineCoords);
  const draggingMaterial = useGameStore((s) => s.draggingMaterial);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const grid = useGameStore((s) => s.grid);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const toggleBuildCatalog = useGameStore((s) => s.toggleBuildCatalog);
  const setDraggingMaterial = useGameStore((s) => s.setDraggingMaterial);
  const cancelMoveMode = useGameStore((s) => s.cancelMoveMode);

  const [dragPos, setDragPos] = useState<DragPos | null>(null);

  const movingEntity = movingCoords ? grid[movingCoords.row]?.[movingCoords.col] : null;
  const plaCycleMs = getRecyclerCycleMsForTech(recyclerTechLevel, 'pla');
  const petgCycleMs = getRecyclerCycleMsForTech(recyclerTechLevel, 'petg');
  const plaFailRate = getRecyclerFailRate(recyclerTechLevel, 'pla');
  const petgFailRate = getRecyclerFailRate(recyclerTechLevel, 'petg');
  const canAffordPetg = coins >= MATERIAL_META.petg.rawCost;

  // Township-style drag-and-sweep global pointer tracking (with debounced cost warnings)
  useEffect(() => {
    if (!draggingMaterial) {
      setDragPos(null);
      return;
    }

    const warnedBlockedIds = new Set<string>();

    const tryLoadAt = (clientX: number, clientY: number) => {
      const store = useGameStore.getState();
      const candidates = [
        resolveClientToGrid(clientX, clientY),
        resolveClientToGrid(clientX, clientY + 26),
      ];
      for (const coords of candidates) {
        if (!coords) continue;
        const cell = store.grid[coords.row]?.[coords.col];
        if (cell && cell.type === 'recycler' && cell.job === null) {
          const rawCost = MATERIAL_META[draggingMaterial].rawCost;
          if (rawCost > 0 && store.coins < rawCost) {
            if (!warnedBlockedIds.has(cell.id)) {
              warnedBlockedIds.add(cell.id);
              store.startRecycler(coords.row, coords.col, draggingMaterial);
            }
            return;
          }
          store.startRecycler(coords.row, coords.col, draggingMaterial);
          return;
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        setDraggingMaterial(null);
        setDragPos(null);
        return;
      }
      setDragPos({ x: e.clientX, y: e.clientY });
      tryLoadAt(e.clientX, e.clientY);
    };

    const onUp = () => {
      setDraggingMaterial(null);
      setDragPos(null);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [draggingMaterial, setDraggingMaterial]);

  const handleBagPointerDown = (
    material: FilamentMaterial,
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    setDragPos({ x: e.clientX, y: e.clientY });
    setDraggingMaterial(material);
  };

  return (
    <>
      <footer className="hud-bottom pointer-events-none absolute bottom-0 inset-x-0 z-20 safe-bottom flex flex-col gap-1.5">
        {/* Move Mode Banner */}
        {movingEntity && (
          <div className="pointer-events-auto mx-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-sky-950/95 border border-sky-400/70 backdrop-blur-md shadow-2xl animate-fade-in">
            <span className="text-xs font-extrabold text-sky-200">
              Select an empty tile to move {MACHINES[movingEntity.type].shortLabel}
              {movingEntity.type === 'printer' ? ` (Lv.${movingEntity.level ?? 1})` : ''}
            </span>
            <button
              type="button"
              onClick={cancelMoveMode}
              className="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold active:scale-95 transition"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Drag-and-Sweep Hint Banner */}
        {!movingEntity && draggingMaterial && (
          <div className="pointer-events-none mx-auto px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-cyan-400/70 backdrop-blur-md text-xs font-extrabold text-cyan-200 shadow-lg animate-fade-in">
            Sweep {draggingMaterial.toUpperCase()} bag across idle Recyclers!
          </div>
        )}

        {/* Build Mode Banner */}
        {!movingEntity && !draggingMaterial && buildMode && (
          <div className="pointer-events-auto mx-auto flex items-center gap-3 px-4 py-1.5 rounded-full bg-emerald-950/95 border border-emerald-400/70 backdrop-blur-md shadow-xl animate-fade-in">
            <span className="text-xs font-bold text-emerald-200">
              Tap a glowing empty floor tile to place {MACHINES[buildMode].shortLabel}
            </span>
            <button
              type="button"
              onClick={() => setBuildMode(null)}
              className="px-2.5 py-0.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold active:scale-95 transition"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Scalable Bottom Tray: Scrollable Raw Material Bags + Single Build Button */}
        {!movingEntity && (
          <div className="hud-bar-card pointer-events-auto mx-auto max-w-[min(560px,calc(100vw-24px))] flex items-stretch gap-2 bg-slate-900/92 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2 shadow-2xl">
            {/* Horizontally Scrollable Raw Material Bag Tray */}
            <div className="flex-1 flex items-center gap-2 overflow-x-auto pr-2 border-r border-slate-700/80">
              <button
                type="button"
                data-tutorial-target="pla-bag"
                onPointerDown={(e) => handleBagPointerDown('pla', e)}
                className={`hud-bar-btn shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition select-none touch-none min-h-[50px] cursor-grab active:cursor-grabbing ${
                  draggingMaterial === 'pla'
                    ? 'bg-cyan-500/30 border-cyan-300 ring-2 ring-cyan-400/50 scale-95'
                    : highlightPlaBag
                      ? 'bg-cyan-950/75 border-cyan-300 ring-2 ring-cyan-400/90 animate-tutorial-ring'
                      : 'bg-slate-800/95 hover:bg-slate-700/90 border-cyan-500/45'
                }`}
                title={`Drag across idle Recyclers to load PLA (${formatCycleSeconds(plaCycleMs)} · 1 Spool · Free · ${formatFailPercent(plaFailRate)} fail)`}
              >
                <PlaBagIcon className="w-7 h-7 shrink-0 pointer-events-none" />
                <div className="leading-tight pointer-events-none whitespace-nowrap">
                  <div className="text-[11px] font-extrabold text-cyan-200">PLA Bag</div>
                  <div className="text-[10px] font-bold text-slate-400">
                    {formatCycleSeconds(plaCycleMs)} ·{' '}
                    <span className="text-emerald-400">Free</span> ·{' '}
                    <span className={plaFailRate === 0 ? 'text-emerald-400' : 'text-amber-300'}>
                      {formatFailPercent(plaFailRate)} fail
                    </span>
                  </div>
                </div>
              </button>

              {petgUnlocked && (
                <button
                  type="button"
                  onPointerDown={(e) => handleBagPointerDown('petg', e)}
                  className={`hud-bar-btn shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition select-none touch-none min-h-[50px] cursor-grab active:cursor-grabbing ${
                    draggingMaterial === 'petg'
                      ? 'bg-purple-500/30 border-purple-300 ring-2 ring-purple-400/50 scale-95'
                      : canAffordPetg
                        ? 'bg-slate-800/95 hover:bg-slate-700/90 border-purple-500/50'
                        : 'bg-slate-800/45 border-slate-700/60 opacity-65'
                  }`}
                  title={`Drag across idle Recyclers to load PETG (${formatCycleSeconds(petgCycleMs)} · 1 Spool · ${MATERIAL_META.petg.rawCost}c · ${formatFailPercent(petgFailRate)} fail)`}
                >
                  <PetgBagIcon className="w-7 h-7 shrink-0 pointer-events-none" />
                  <div className="leading-tight pointer-events-none whitespace-nowrap">
                    <div
                      className={`text-[11px] font-extrabold ${
                        canAffordPetg ? 'text-purple-200' : 'text-slate-400'
                      }`}
                    >
                      PETG Bag
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {formatCycleSeconds(petgCycleMs)} ·{' '}
                      <span className={canAffordPetg ? 'text-amber-300' : 'text-rose-400'}>
                        {MATERIAL_META.petg.rawCost}c
                      </span>{' '}
                      ·{' '}
                      <span className={petgFailRate === 0 ? 'text-emerald-400' : 'text-amber-300'}>
                        {formatFailPercent(petgFailRate)} fail
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Single Prominent Build Button -> Opens Build Catalog Drawer */}
            <button
              type="button"
              onClick={() => (buildMode ? setBuildMode(null) : toggleBuildCatalog())}
              className={`hud-bar-btn shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-extrabold transition active:scale-[0.97] min-h-[50px] whitespace-nowrap ${
                buildMode
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
                  : buildCatalogOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg shadow-amber-400/20'
                    : 'bg-slate-800/95 hover:bg-slate-700 text-amber-300 border-amber-500/50'
              }`}
              aria-expanded={buildCatalogOpen}
            >
              <BuildGridIcon className="w-4 h-4 shrink-0" />
              <span>{buildMode ? 'Cancel' : 'Build'}</span>
            </button>
          </div>
        )}
      </footer>

      {/* Floating bag cursor sprite while dragging (pointer-events-none so canvas stays responsive) */}
      {draggingMaterial && dragPos && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)] scale-110"
          style={{ left: dragPos.x, top: dragPos.y }}
        >
          {draggingMaterial === 'petg' ? (
            <PetgBagIcon className="w-11 h-11" />
          ) : (
            <PlaBagIcon className="w-11 h-11" />
          )}
        </div>
      )}
    </>
  );
}
