import { useEffect } from 'react';
import { AUTO_SAVE_INTERVAL_MS, SIM_TICK_MS } from './config/gameConfig';
import { PhaserGame } from './game/PhaserGame';
import { BottomBar } from './components/BottomBar';
import { BuildCatalogDrawer } from './components/BuildCatalogDrawer';
import { InspectorDrawer } from './components/InspectorDrawer';
import { OrderBoard } from './components/OrderBoard';
import { StorageModal } from './components/StorageModal';
import { TopHud } from './components/TopHud';
import { useGameStore } from './store/gameStore';

export function App() {
  const saveGame = useGameStore((s) => s.saveGame);
  const processContractCooldowns = useGameStore((s) => s.processContractCooldowns);
  const cancelMoveMode = useGameStore((s) => s.cancelMoveMode);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const setDraggingMaterial = useGameStore((s) => s.setDraggingMaterial);
  const closeStorageModal = useGameStore((s) => s.closeStorageModal);
  const closeBuildCatalog = useGameStore((s) => s.closeBuildCatalog);

  // Auto-save periodically, tick contract cooldowns, handle Escape
  useEffect(() => {
    processContractCooldowns();

    const saveId = window.setInterval(() => {
      saveGame();
    }, AUTO_SAVE_INTERVAL_MS);

    const simId = window.setInterval(() => {
      processContractCooldowns();
    }, SIM_TICK_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveGame();
      } else {
        processContractCooldowns();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelMoveMode();
        setBuildMode(null);
        setDraggingMaterial(null);
        closeStorageModal();
        closeBuildCatalog();
      }
    };

    window.addEventListener('beforeunload', saveGame);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(saveId);
      window.clearInterval(simId);
      window.removeEventListener('beforeunload', saveGame);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    saveGame,
    processContractCooldowns,
    cancelMoveMode,
    setBuildMode,
    setDraggingMaterial,
    closeStorageModal,
    closeBuildCatalog,
  ]);

  return (
    <main className="w-screen h-[100dvh] bg-slate-950 flex items-center justify-center overflow-hidden">
      {/* 16:9 landscape frame centered on desktop; edge-to-edge on compact screens */}
      <section className="relative w-full h-[100dvh] sm:w-[min(100vw,calc(100dvh*16/9))] sm:h-auto sm:aspect-[16/9] sm:max-h-[100dvh] bg-slate-900 overflow-hidden sm:rounded-2xl sm:border sm:border-slate-800 sm:shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
        <PhaserGame />
        <TopHud />
        <OrderBoard />
        <BottomBar />
        <BuildCatalogDrawer />
        <InspectorDrawer />
        <StorageModal />
      </section>
    </main>
  );
}

export default App;
