import { PRINT_ORDERS } from '../config/gameConfig';
import { formatDurationCompact, useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon, SpoolIcon, TrophyCubeIcon } from './Icons';

export function OrderModal() {
  const selectedCoords = useGameStore((s) => s.selectedPrinterCoords);
  const filament = useGameStore((s) => s.filament);
  const startPrintOrder = useGameStore((s) => s.startPrintOrder);
  const closeOrderModal = useGameStore((s) => s.closeOrderModal);

  if (!selectedCoords) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] animate-fade-in"
      onClick={closeOrderModal}
      role="dialog"
      aria-modal="true"
      aria-label="Choose a print order"
    >
      <div
        className="w-full max-w-md bg-slate-900 border-t sm:border-x border-slate-700 rounded-t-3xl px-4 pt-3 safe-bottom shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-3" />

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrophyCubeIcon className="w-6 h-6" />
            <div>
              <h2 className="text-base font-extrabold text-slate-100 leading-tight">
                Select Print Order
              </h2>
              <p className="text-xs text-slate-400">
                Stock:{' '}
                <span className="font-bold text-sky-300 tabular-nums">{filament}g PLA</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeOrderModal}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-lg font-bold active:scale-95 transition"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {PRINT_ORDERS.map((order) => {
            const affordable = filament >= order.filamentCost;
            return (
              <button
                key={order.id}
                type="button"
                disabled={!affordable}
                onClick={() => startPrintOrder(selectedCoords.row, selectedCoords.col, order.id)}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition active:scale-[0.98] ${
                  affordable
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-600/80'
                    : 'bg-slate-800/95 border-slate-800 cursor-not-allowed'
                }`}
              >
                <div className={`min-w-0 ${affordable ? '' : 'opacity-50'}`}>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: order.accentColor }}
                    />
                    <span className="text-sm font-extrabold text-slate-100 truncate">
                      {order.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mt-1.5 text-xs font-semibold text-slate-300">
                    <span className="inline-flex items-center gap-1 text-sky-300">
                      <SpoolIcon className="w-3.5 h-3.5" />
                      {order.filamentCost}g
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-300">
                      {formatDurationCompact(order.durationMs)}
                    </span>
                  </div>
                </div>

                <div className={`shrink-0 flex flex-col items-end gap-1 ${affordable ? '' : 'opacity-50'}`}>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300">
                    <CoinIcon className="w-3.5 h-3.5" />+{order.rewardCoins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-cyan-300">
                    <GemIcon className="w-3.5 h-3.5" />+{order.rewardGems}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
