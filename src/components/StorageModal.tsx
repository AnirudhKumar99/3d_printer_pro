import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ACTIVE_MATERIALS,
  MATERIAL_META,
  PRINT_ORDERS,
  getFilamentSellQuote,
  getNextStorageTier,
  getTotalFinishedPrints,
  getTotalSpools,
  getUsedStorage,
} from '../config/gameConfig';
import { ItemIcon } from '../assets/itemIcons';
import { useGameStore } from '../store/gameStore';
import {
  CoinIcon,
  GemIcon,
  PetgSpoolIcon,
  SpoolIcon,
} from './Icons';

export function StorageModal() {
  const open = useGameStore((s) => s.storageModalOpen);
  const tab = useGameStore((s) => s.storageModalTab);
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const filament = useGameStore((s) => s.filament);
  const storageTier = useGameStore((s) => s.storageTier);
  const maxStorage = useGameStore((s) => s.maxStorage);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const closeStorageModal = useGameStore((s) => s.closeStorageModal);
  const setStorageModalTab = useGameStore((s) => s.setStorageModalTab);
  const upgradeStorage = useGameStore((s) => s.upgradeStorage);
  const sellFilament = useGameStore((s) => s.sellFilament);
  const sellFinishedPrint = useGameStore((s) => s.sellFinishedPrint);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeStorageModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeStorageModal]);

  if (!open) return null;

  const totalSpools = getTotalSpools(filament);
  const totalPrints = getTotalFinishedPrints(finishedInventory);
  const usedStorage = getUsedStorage(filament, finishedInventory);
  const capacityPct = maxStorage > 0 ? Math.min(100, (usedStorage / maxStorage) * 100) : 0;
  const isFull = usedStorage >= maxStorage;
  const isNearFull = !isFull && capacityPct >= 85;
  const nextUpgrade = getNextStorageTier(storageTier);
  const canAffordUpgrade =
    nextUpgrade !== null && coins >= nextUpgrade.costCoins && gems >= nextUpgrade.costGems;

  const visibleMaterials = ACTIVE_MATERIALS.filter((m) => m === 'pla' || petgUnlocked || (filament[m] ?? 0) > 0);
  const visiblePrints = PRINT_ORDERS.filter(
    (o) => o.material === 'pla' || petgUnlocked || (finishedInventory[o.id] ?? 0) > 0,
  );

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] pointer-events-auto touch-none overscroll-none flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-[2px] animate-fade-in"
      onClick={closeStorageModal}
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="Barn Storage & Inventory"
    >
      <div
        className="pointer-events-auto w-full max-w-md max-h-[84dvh] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SpoolIcon className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-100 leading-tight">
                Barn Storage &amp; Inventory
              </h2>
              <p className="text-[11px] text-slate-400">
                1 Spool = 1 Finished Print = 1 Slot
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeStorageModal}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-lg font-bold active:scale-95 transition"
            aria-label="Close storage modal"
          >
            ×
          </button>
        </div>

        {/* Unified Capacity Bar + Upgrade (Shared across both tabs) */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-800/80 bg-slate-950/35 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">
              {usedStorage} / {maxStorage} Slots Used
            </span>
            <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
              {totalSpools} Spools • {totalPrints} Prints
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-700/70">
            <div
              className={`h-full transition-[width] duration-200 ${
                isFull ? 'bg-rose-500' : isNearFull ? 'bg-amber-400' : 'bg-sky-400'
              }`}
              style={{ width: `${capacityPct}%` }}
            />
          </div>
          {nextUpgrade ? (
            <button
              type="button"
              disabled={!canAffordUpgrade}
              onClick={() => upgradeStorage()}
              className={`w-full flex items-center justify-center flex-wrap gap-1.5 py-2 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                canAffordUpgrade
                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-300/80'
                  : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
              }`}
            >
              <span>Upgrade Storage (+{nextUpgrade.addedSlots} Slots ·</span>
              <span
                className={`inline-flex items-center gap-0.5 ${
                  coins >= nextUpgrade.costCoins
                    ? canAffordUpgrade
                      ? 'text-sky-950'
                      : 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {nextUpgrade.costCoins}
                <CoinIcon className="w-3.5 h-3.5" />
              </span>
              {nextUpgrade.costGems > 0 && (
                <span
                  className={`inline-flex items-center gap-0.5 ${
                    gems >= nextUpgrade.costGems
                      ? canAffordUpgrade
                        ? 'text-sky-950'
                        : 'text-cyan-300'
                      : 'text-rose-400'
                  }`}
                >
                  + {nextUpgrade.costGems}
                  <GemIcon className="w-3.5 h-3.5" />
                </span>
              )}
              <span>)</span>
            </button>
          ) : (
            <div className="w-full py-1.5 rounded-xl text-center text-[11px] font-extrabold bg-emerald-950/50 text-emerald-300 border border-emerald-500/40">
              Storage Maxed ({maxStorage} Slots)
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="px-4 pt-2.5 pb-1">
          <div className="grid grid-cols-2 gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setStorageModalTab('filaments')}
              className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                tab === 'filaments'
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Filament Spools ({totalSpools})
            </button>
            <button
              type="button"
              onClick={() => setStorageModalTab('prints')}
              className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                tab === 'prints'
                  ? 'bg-orange-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Finished Prints ({totalPrints})
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {tab === 'filaments' && (
            <>
              <div className="text-[11px] text-slate-400 bg-slate-950/50 border border-slate-800 rounded-xl px-3 py-2">
                Sell excess spools to free up Barn slots immediately for prints or higher-tier filament.
              </div>

              <div className="grid grid-cols-3 gap-2">
                {visibleMaterials.map((material) => {
                  const stock = filament[material] ?? 0;
                  const meta = MATERIAL_META[material];
                  const quote = getFilamentSellQuote(material, stock, 1);
                  const isPetg = material === 'petg';
                  const empty = stock <= 0;

                  return (
                    <div
                      key={material}
                      className={`rounded-xl p-1.5 border flex flex-col items-center gap-1.5 transition ${
                        empty
                          ? 'bg-slate-800/45 border-slate-800'
                          : isPetg
                            ? 'bg-purple-950/30 border-purple-500/45'
                            : 'bg-slate-800/90 border-slate-700/80'
                      }`}
                    >
                      <div
                        className={`group relative w-full aspect-square p-2 rounded-lg border flex items-center justify-center overflow-hidden ${
                          isPetg
                            ? 'bg-purple-950/55 border-purple-500/35'
                            : 'bg-slate-900/85 border-slate-700/75'
                        } ${empty ? 'opacity-60' : ''}`}
                        title={`${meta.label} Spool — ${stock} in stock`}
                        aria-label={`${meta.label} Spool: ${stock} in stock`}
                      >
                        {isPetg ? (
                          <PetgSpoolIcon className="w-full h-full" />
                        ) : (
                          <SpoolIcon className="w-full h-full" />
                        )}
                        <span
                          className={`absolute bottom-1 right-1 px-1 py-0.5 rounded-md text-[9px] leading-none font-extrabold tabular-nums border z-20 ${
                            empty
                              ? 'bg-slate-950/85 text-slate-500 border-slate-800'
                              : isPetg
                                ? 'bg-purple-500/90 text-white border-purple-300/70'
                                : 'bg-slate-950/90 text-slate-100 border-slate-600/80'
                          }`}
                        >
                          ×{stock}
                        </span>
                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute inset-0 rounded-[7px] bg-slate-950/88 backdrop-blur-[2px] flex items-center justify-center p-1 pb-4 text-center z-10">
                          <span className="text-[10px] font-extrabold leading-tight text-white">
                            {meta.label} Spool
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={empty}
                        onClick={() => sellFilament(material, 1)}
                        className={`w-full py-1 rounded-lg text-[10px] font-extrabold transition active:scale-95 whitespace-nowrap ${
                          empty
                            ? 'bg-slate-900 text-slate-500 cursor-not-allowed'
                            : isPetg
                              ? 'bg-purple-500 hover:bg-purple-400 text-white'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        Sell 1 (+{quote.coins > 0 ? quote.coins : meta.sellCoins}c)
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'prints' && (
            <>
              <div className="text-[11px] text-slate-400 bg-slate-950/50 border border-slate-800 rounded-xl px-3 py-2">
                Quick-selling excess prints clears Barn slots for Coins. <strong className="text-emerald-300">Customer Orders</strong> pay much more + Gems!
              </div>

              <div className="grid grid-cols-3 gap-2">
                {visiblePrints.map((order) => {
                  const count = finishedInventory[order.id] ?? 0;
                  const empty = count <= 0;
                  const isPetg = order.material === 'petg';
                  return (
                    <div
                      key={order.id}
                      className={`rounded-xl p-1.5 border flex flex-col items-center gap-1.5 transition ${
                        empty
                          ? 'bg-slate-800/45 border-slate-800'
                          : isPetg
                            ? 'bg-purple-950/30 border-purple-500/45'
                            : 'bg-slate-800/90 border-slate-700/80'
                      }`}
                    >
                      <div
                        className={`group relative w-full aspect-square p-1 rounded-lg border flex items-center justify-center overflow-hidden ${
                          isPetg
                            ? 'bg-purple-950/55 border-purple-500/35'
                            : 'bg-slate-900/85 border-slate-700/75'
                        } ${empty ? 'opacity-65' : ''}`}
                        title={`${order.name} (${order.material.toUpperCase()})`}
                        aria-label={`${order.name}: ${count} in stock`}
                      >
                        <ItemIcon itemId={order.id} />
                        <span
                          className={`absolute bottom-1 right-1 px-1 py-0.5 rounded-md text-[9px] leading-none font-extrabold tabular-nums border z-20 ${
                            empty
                              ? 'bg-slate-950/85 text-slate-500 border-slate-800'
                              : isPetg
                                ? 'bg-purple-500/90 text-white border-purple-300/70'
                                : 'bg-slate-950/90 text-slate-100 border-slate-600/80'
                          }`}
                        >
                          ×{count}
                        </span>
                        {/* Hover name popup directly on the card image */}
                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute inset-0 rounded-[7px] bg-slate-950/88 backdrop-blur-[2px] flex items-center justify-center p-1 pb-4 text-center z-10">
                          <span className="text-[10px] font-extrabold leading-tight text-white">
                            {order.name}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={empty}
                        onClick={() => sellFinishedPrint(order.id)}
                        className={`w-full py-1 rounded-lg text-[10px] font-extrabold transition active:scale-95 whitespace-nowrap ${
                          empty
                            ? 'bg-slate-900 text-slate-500 cursor-not-allowed'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                      >
                        Sell 1 (+{order.quickSellCoins}c)
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
