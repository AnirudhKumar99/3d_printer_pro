import {
  GRID_ROWS,
  getNextTileUnlockCost,
  isFrontierTile,
} from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';
import { CoinIcon, GemIcon } from './Icons';

export function TileUnlockPopover() {
  const frontierTile = useGameStore((s) => s.frontierConfirmTile);
  const unlockedTiles = useGameStore((s) => s.unlockedTiles);
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const unlockTile = useGameStore((s) => s.unlockTile);
  const closeFrontierConfirm = useGameStore((s) => s.closeFrontierConfirm);

  if (!frontierTile) return null;
  if (!isFrontierTile(frontierTile.row, frontierTile.col, unlockedTiles, GRID_ROWS)) {
    return null;
  }

  const cost = getNextTileUnlockCost(unlockedTiles.length);
  const canAffordCoins = coins >= cost.coins;
  const canAffordGems = gems >= cost.gems;
  const canAfford = canAffordCoins && canAffordGems;

  return (
    <div
      className="pointer-events-auto absolute z-35 -translate-x-1/2 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/96 backdrop-blur-md border border-emerald-400/75 shadow-[0_12px_28px_rgba(2,6,23,0.75)] animate-fade-in whitespace-nowrap"
      style={{
        left: `clamp(112px, ${Math.round(frontierTile.screenX)}px, calc(100% - 112px))`,
        top: `clamp(56px, ${Math.round(frontierTile.screenY - 56)}px, calc(100% - 86px))`,
      }}
      role="dialog"
      aria-label={`Clear tile (${frontierTile.row}, ${frontierTile.col})`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
        <span className="text-slate-100">Clear Tile</span>
        <span className="text-slate-600">·</span>
        <span
          className={`inline-flex items-center gap-0.5 tabular-nums ${
            canAffordCoins ? 'text-amber-300' : 'text-rose-400'
          }`}
        >
          {cost.coins}c
          <CoinIcon className="w-3 h-3 shrink-0" />
        </span>
        {cost.gems > 0 && (
          <span
            className={`inline-flex items-center gap-0.5 tabular-nums ${
              canAffordGems ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            + {cost.gems}
            <GemIcon className="w-3 h-3 shrink-0" />
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={!canAfford}
        onClick={() => unlockTile(frontierTile.row, frontierTile.col)}
        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition active:scale-95 ${
          canAfford
            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 cursor-pointer'
            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
        }`}
      >
        Clear
      </button>

      <button
        type="button"
        onClick={closeFrontierConfirm}
        className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs font-bold active:scale-90 transition"
        aria-label="Cancel clearing tile"
        title="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
