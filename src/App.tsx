import { useEffect } from 'react';
import { startAmbientWorkshop } from './audio/ambientWorkshop';
import { AUTO_SAVE_INTERVAL_MS, SIM_TICK_MS } from './config/gameConfig';
import { PhaserGame } from './game/PhaserGame';
import { BottomBar } from './components/BottomBar';
import { BuildCatalogDrawer } from './components/BuildCatalogDrawer';
import { InspectorDrawer } from './components/InspectorDrawer';
import { LoadingScreen } from './components/LoadingScreen';
import { OrderBoard } from './components/OrderBoard';
import { RotateOverlay } from './components/RotateOverlay';
import { SpriteDefs } from './components/SpriteDefs';
import { StorageModal } from './components/StorageModal';
import { StoryJournalModal } from './components/StoryJournalModal';
import { StoryboardOverlay } from './components/StoryboardOverlay';
import { TileUnlockPopover } from './components/TileUnlockPopover';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TutorialOverlay } from './components/TutorialOverlay';
import { TutorialPopup } from './components/TutorialPopup';
import { ZoomControls } from './components/ZoomControls';
import { useGameStore } from './store/gameStore';
import { installBrowserZoomGuard } from './utils/preventBrowserZoom';

export function App() {
  const appPhase = useGameStore((s) => s.appPhase);
  const saveGame = useGameStore((s) => s.saveGame);
  const processContractCooldowns = useGameStore((s) => s.processContractCooldowns);
  const resolveCompletedJobs = useGameStore((s) => s.resolveCompletedJobs);
  const cancelMoveMode = useGameStore((s) => s.cancelMoveMode);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const setDraggingMaterial = useGameStore((s) => s.setDraggingMaterial);
  const closeStorageModal = useGameStore((s) => s.closeStorageModal);
  const closeBuildCatalog = useGameStore((s) => s.closeBuildCatalog);
  const closeFrontierConfirm = useGameStore((s) => s.closeFrontierConfirm);

  // Prevent native browser pinch-zoom (while preserving Phaser canvas zoom & inner panel scroll)
  useEffect(() => {
    return installBrowserZoomGuard();
  }, []);

  // Ensure visual/window scroll never drifts across phase changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [appPhase]);

  // Auto-save periodically, tick contract cooldowns & failure resolution, start ambient workshop audio, handle Escape
  useEffect(() => {
    resolveCompletedJobs();
    processContractCooldowns();
    const stopAmbient = startAmbientWorkshop();

    const saveId = window.setInterval(() => {
      saveGame();
    }, AUTO_SAVE_INTERVAL_MS);

    const simId = window.setInterval(() => {
      resolveCompletedJobs();
      processContractCooldowns();
    }, SIM_TICK_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveGame();
      } else {
        resolveCompletedJobs();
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
        closeFrontierConfirm();
      }
    };

    window.addEventListener('beforeunload', saveGame);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopAmbient();
      window.clearInterval(saveId);
      window.clearInterval(simId);
      window.removeEventListener('beforeunload', saveGame);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    saveGame,
    processContractCooldowns,
    resolveCompletedJobs,
    cancelMoveMode,
    setBuildMode,
    setDraggingMaterial,
    closeStorageModal,
    closeBuildCatalog,
    closeFrontierConfirm,
  ]);

  return (
    <main className="fixed inset-0 w-full h-[100dvh] bg-slate-950 flex items-center justify-center overflow-hidden touch-none overscroll-none">
      <SpriteDefs />
      {/* Full 100dvw x 100dvh on mobile/short landscape; centered 16:9 frame on desktop */}
      <section className="game-shell relative bg-slate-900 overflow-hidden touch-none overscroll-none">
        <PhaserGame />
        {appPhase === 'playing' && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden touch-none overscroll-none">
            <TopHud />
            <TutorialOverlay />
            <TutorialPopup />
            <ZoomControls />
            <OrderBoard />
            <BottomBar />
            <BuildCatalogDrawer />
            <InspectorDrawer />
            <TileUnlockPopover />
          </div>
        )}
        <TitleScreen />
        <StoryboardOverlay />
        <StorageModal />
        <StoryJournalModal />
        <LoadingScreen />
      </section>
      <RotateOverlay />
    </main>
  );
}

export default App;
