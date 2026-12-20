import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  MACHINES,
  RECYCLER_CYCLE_MS,
  getRecyclerYieldForTech,
  type FilamentMaterial,
} from '../config/gameConfig';
import { resolveClientToGrid } from '../game/gridBridge';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, PetgBagIcon, PlaBagIcon, PrinterIcon, RecyclerIcon } from './Icons';

interface DragPos {
  x: number;
  y: number;
}

export function BottomBar() {
  const coins = useGameStore((s) => s.coins);
  const buildMode = useGameStore((s) => s.buildMode);
  const movingCoords = useGameStore((s) => s.movingMachineCoords);
  const draggingMaterial = useGameStore((s) => s.draggingMaterial);
  const recyclerTechLevel = useGameStore((s) => s.recyclerTechLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const grid = useGameStore((s) => s.grid);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const setDraggingMaterial = useGameStore((s) => s.setDraggingMaterial);
  const cancelMoveMode = useGameStore((s) => s.cancelMoveMode);

  const [dragPos, setDragPos] = useState<DragPos | null>(null);

  const recyclerCfg = MACHINES.recycler;
  const printerCfg = MACHINES.printer;

  const canBuyRecycler = coins >= recyclerCfg.costCoins;
  const canBuyPrinter = coins >= printerCfg.costCoins;
  const isPlacingRecycler = buildMode === 'recycler';
  const isPlacingPrinter = buildMode === 'printer';

  const movingEntity = movingCoords ? grid[movingCoords.row]?.[movingCoords.col] : null;
  const plaYield = getRecyclerYieldForTech(recyclerTechLevel, 'pla');
  const petgYield = getRecyclerYieldForTech(recyclerTechLevel, 'petg');

  // Township-style drag-and-sweep global pointer tracking
  useEffect(() => {
    if (!draggingMaterial) {
      setDragPos(null);
      return;
    }

    const tryLoadAt = (clientX: number, clientY: number) => {
      const store = useGameStore.getState();
      // Check exact floor tile first, then slightly below (so sweeping over a tall hopper chute also loads!)
      const candidates = [
        resolveClientToGrid(clientX, clientY),
        resolveClientToGrid(clientX, clientY + 26),
      ];
      for (const coords of candidates) {
        if (!coords) continue;
        const cell = store.grid[coords.row]?.[coords.col];
        if (cell && cell.type === 'recycler' && cell.job === null) {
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
      <footer className="pointer-events-none absolute bottom-0 inset-x-0 z-20 px-3 safe-bottom flex flex-col gap-2">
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
          <div className="pointer-events-auto mx-auto px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 backdrop-blur-md text-xs font-semibold text-emerald-200 shadow-lg animate-fade-in">
            Tap a glowing empty floor tile to place {MACHINES[buildMode].shortLabel}
          </div>
        )}

        {!movingEntity && (
          <div className="pointer-events-auto mx-auto flex items-stretch gap-2 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2 shadow-2xl">
            {/* Raw Material Bag Tray (Township-style drag-and-sweep) */}
            <div className="flex items-center gap-1.5 pr-2 border-r border-slate-700/80">
              <button
                type="button"
                onPointerDown={(e) => handleBagPointerDown('pla', e)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition select-none touch-none min-h-[50px] cursor-grab active:cursor-grabbing ${
                  draggingMaterial === 'pla'
                    ? 'bg-cyan-500/30 border-cyan-300 ring-2 ring-cyan-400/50 scale-95'
                    : 'bg-slate-800/95 hover:bg-slate-700/90 border-cyan-500/45'
                }`}
                title="Drag across idle Recyclers to load PLA (5s cycle)"
              >
                <PlaBagIcon className="w-7 h-7 shrink-0 pointer-events-none" />
                <div className="leading-tight pointer-events-none">
                  <div className="text-[11px] font-extrabold text-cyan-200">PLA Bag</div>
                  <div className="text-[10px] font-bold text-slate-400">
                    {RECYCLER_CYCLE_MS.pla / 1000}s · +{plaYield}g
                  </div>
                </div>
              </button>

              {petgUnlocked && (
                <button
                  type="button"
                  onPointerDown={(e) => handleBagPointerDown('petg', e)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition select-none touch-none min-h-[50px] cursor-grab active:cursor-grabbing ${
                    draggingMaterial === 'petg'
                      ? 'bg-purple-500/30 border-purple-300 ring-2 ring-purple-400/50 scale-95'
                      : 'bg-slate-800/95 hover:bg-slate-700/90 border-purple-500/50'
                  }`}
                  title="Drag across idle Recyclers to load PETG (20s cycle)"
                >
                  <PetgBagIcon className="w-7 h-7 shrink-0 pointer-events-none" />
                  <div className="leading-tight pointer-events-none">
                    <div className="text-[11px] font-extrabold text-purple-200">PETG Bag</div>
                    <div className="text-[10px] font-bold text-amber-300/90">
                      {RECYCLER_CYCLE_MS.petg / 1000}s · +{petgYield}g
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Build Buttons */}
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setBuildMode(isPlacingRecycler ? null : 'recycler')}
                disabled={!canBuyRecycler && !isPlacingRecycler}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition active:scale-[0.97] min-h-[50px] ${
                  isPlacingRecycler
                    ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
                    : canBuyRecycler
                      ? 'bg-slate-800/95 hover:bg-slate-700/95 text-slate-100 border-teal-500/50'
                      : 'bg-slate-800/45 text-slate-500 border-slate-700/50 cursor-not-allowed'
                }`}
              >
                <RecyclerIcon className="w-6 h-6 shrink-0" />
                <div className="leading-tight">
                  <div className="text-[11px] font-extrabold whitespace-nowrap">
                    {isPlacingRecycler ? 'Cancel' : 'Build Recycler'}
                  </div>
                  <div
                    className={`flex items-center gap-0.5 text-[10px] font-bold mt-0.5 ${
                      isPlacingRecycler
                        ? 'text-emerald-950'
                        : canBuyRecycler
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    {isPlacingRecycler ? (
                      <span>Placing…</span>
                    ) : (
                      <>
                        <CoinIcon className="w-3 h-3 shrink-0" />
                        <span>{recyclerCfg.costCoins}c</span>
                      </>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBuildMode(isPlacingPrinter ? null : 'printer')}
                disabled={!canBuyPrinter && !isPlacingPrinter}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition active:scale-[0.97] min-h-[50px] ${
                  isPlacingPrinter
                    ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg shadow-emerald-500/25'
                    : canBuyPrinter
                      ? 'bg-slate-800/95 hover:bg-slate-700/95 text-slate-100 border-orange-500/50'
                      : 'bg-slate-800/45 text-slate-500 border-slate-700/50 cursor-not-allowed'
                }`}
              >
                <PrinterIcon className="w-6 h-6 shrink-0" />
                <div className="leading-tight">
                  <div className="text-[11px] font-extrabold whitespace-nowrap">
                    {isPlacingPrinter ? 'Cancel' : 'Build Printer'}
                  </div>
                  <div
                    className={`flex items-center gap-0.5 text-[10px] font-bold mt-0.5 ${
                      isPlacingPrinter
                        ? 'text-emerald-950'
                        : canBuyPrinter
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    {isPlacingPrinter ? (
                      <span>Placing…</span>
                    ) : (
                      <>
                        <CoinIcon className="w-3 h-3 shrink-0" />
                        <span>{printerCfg.costCoins}c</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            </div>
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
