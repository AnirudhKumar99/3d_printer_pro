import {
  ACTIVE_MATERIALS,
  MATERIAL_META,
  PRINT_ORDERS,
  formatRolls,
  getFilamentSellQuote,
  getRackUpgradeCost,
  getTotalFilament,
} from '../config/gameConfig';
import { ItemIcon } from '../assets/itemIcons';
import { useGameStore } from '../store/gameStore';
import {
  CoinIcon,
  PetgSpoolIcon,
  SpoolIcon,
} from './Icons';

export function StorageModal() {
  const open = useGameStore((s) => s.storageModalOpen);
  const tab = useGameStore((s) => s.storageModalTab);
  const coins = useGameStore((s) => s.coins);
  const filament = useGameStore((s) => s.filament);
  const maxFilament = useGameStore((s) => s.maxFilament);
  const rackLevel = useGameStore((s) => s.rackLevel);
  const petgUnlocked = useGameStore((s) => s.petgUnlocked);
  const finishedInventory = useGameStore((s) => s.finishedInventory);
  const closeStorageModal = useGameStore((s) => s.closeStorageModal);
  const setStorageModalTab = useGameStore((s) => s.setStorageModalTab);
  const upgradeStorageRack = useGameStore((s) => s.upgradeStorageRack);
  const sellFilament = useGameStore((s) => s.sellFilament);
  const sellFinishedPrint = useGameStore((s) => s.sellFinishedPrint);

  if (!open) return null;

  const totalFilament = getTotalFilament(filament);
  const capacityPct = maxFilament > 0 ? Math.min(100, (totalFilament / maxFilament) * 100) : 0;
  const isFull = totalFilament >= maxFilament;
  const isNearFull = !isFull && capacityPct >= 85;
  const rackCost = getRackUpgradeCost(rackLevel);
  const canUpgradeRack = coins >= rackCost;

  const visibleMaterials = ACTIVE_MATERIALS.filter((m) => m === 'pla' || petgUnlocked || (filament[m] ?? 0) > 0);
  const visiblePrints = PRINT_ORDERS.filter(
    (o) => o.material === 'pla' || petgUnlocked || (finishedInventory[o.id] ?? 0) > 0,
  );

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-[2px] animate-fade-in"
      onClick={closeStorageModal}
      role="dialog"
      aria-modal="true"
      aria-label="Storage & Inventory"
    >
      <div
        className="w-full max-w-md max-h-[82vh] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SpoolIcon className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-100 leading-tight">
                Storage &amp; Inventory
              </h2>
              <p className="text-[11px] text-slate-400">
                Manage filament capacity and finished prints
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

        {/* Tabs */}
        <div className="px-4 pt-3 pb-1">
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
              Filaments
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
              Finished Prints
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {tab === 'filaments' && (
            <>
              {/* Shared Capacity Bar + Rack Upgrade */}
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Shared Rack Capacity</span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      isFull ? 'text-rose-400' : isNearFull ? 'text-amber-300' : 'text-sky-300'
                    }`}
                    title={`${totalFilament}g / ${maxFilament}g (1 roll = 10g)`}
                  >
                    {formatRolls(totalFilament)} / {formatRolls(maxFilament)} rolls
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
                <button
                  type="button"
                  disabled={!canUpgradeRack}
                  onClick={() => upgradeStorageRack()}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold border transition active:scale-[0.98] ${
                    canUpgradeRack
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-300/80'
                      : 'bg-slate-900/80 text-slate-500 border-slate-700 cursor-not-allowed'
                  }`}
                  title="Adds +5 rolls (+50g) shared storage capacity"
                >
                  <span>Upgrade Rack +5 rolls</span>
                  <span className={canUpgradeRack ? 'text-sky-950' : 'text-rose-400'}>
                    ({rackCost}
                  </span>
                  <CoinIcon className="w-3.5 h-3.5" />
                  <span className={canUpgradeRack ? 'text-sky-950' : 'text-rose-400'}>)</span>
                </button>
              </div>

              {/* Per-Material Filament List */}
              {visibleMaterials.map((material) => {
                const stock = filament[material] ?? 0;
                const meta = MATERIAL_META[material];
                const bundleQuote = getFilamentSellQuote(material, stock);
                const allQuote = getFilamentSellQuote(material, stock, stock);
                const isPetg = material === 'petg';
                const empty = stock <= 0;

                return (
                  <div
                    key={material}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                      empty
                        ? 'bg-slate-800/50 border-slate-800'
                        : isPetg
                          ? 'bg-purple-950/30 border-purple-500/45'
                          : 'bg-slate-800/90 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isPetg ? (
                        <PetgSpoolIcon className="w-8 h-8 shrink-0" />
                      ) : (
                        <SpoolIcon className="w-8 h-8 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-extrabold ${
                            isPetg ? 'text-purple-200' : 'text-sky-200'
                          }`}
                        >
                          {meta.label} Filament
                        </div>
                        <div
                          className="text-[11px] font-bold tabular-nums text-slate-300"
                          title={`${stock}g in stock (1 roll = 10g)`}
                        >
                          {formatRolls(stock)} rolls
                          <span className="text-slate-500 font-semibold ml-1.5">
                            (×{formatRolls(meta.sellGrams)} → {meta.sellCoins}c)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={empty}
                        onClick={() => sellFilament(material, bundleQuote.grams)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition active:scale-95 whitespace-nowrap ${
                          empty
                            ? 'bg-slate-900 text-slate-500 cursor-not-allowed'
                            : isPetg
                              ? 'bg-purple-500 hover:bg-purple-400 text-white'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                        title={`Sell ${bundleQuote.grams > 0 ? bundleQuote.grams : meta.sellGrams}g ${meta.label}`}
                      >
                        Sell ×{formatRolls(bundleQuote.grams > 0 ? bundleQuote.grams : meta.sellGrams)} (+
                        {bundleQuote.grams > 0 ? bundleQuote.coins : meta.sellCoins}c)
                      </button>
                      {stock > meta.sellGrams && (
                        <button
                          type="button"
                          onClick={() => sellFilament(material, allQuote.grams)}
                          className="px-2 py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 hover:bg-slate-700 text-amber-300 border border-slate-700 transition active:scale-95"
                          title={`Sell all ${stock}g ${meta.label}`}
                        >
                          All
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'prints' && (
            <>
              <div className="text-[11px] text-slate-400 bg-slate-950/50 border border-slate-800 rounded-xl px-3 py-2">
                Quick-selling excess prints clears stock for Coins. <strong className="text-emerald-300">Customer Orders</strong> pay much more + Gems!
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
                        Sell (+{order.quickSellCoins}c)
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
}
