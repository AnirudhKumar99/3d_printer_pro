import { useEffect } from 'react';
import { AUTO_HOPPER_TICK_MS, AUTO_SAVE_INTERVAL_MS } from './config/gameConfig';
import { PhaserGame } from './game/PhaserGame';
import { BottomBar } from './components/BottomBar';
import { InspectorDrawer } from './components/InspectorDrawer';
import { TopHud } from './components/TopHud';
import { useGameStore } from './store/gameStore';

export function App() {
  const saveGame = useGameStore((s) => s.saveGame);
  const processAutoHoppers = useGameStore((s) => s.processAutoHoppers);

  // Auto-save periodically, tick auto-hoppers, and flush on tab hide/close
  useEffect(() => {
    processAutoHoppers();

    const saveId = window.setInterval(() => {
      saveGame();
    }, AUTO_SAVE_INTERVAL_MS);

    const hopperId = window.setInterval(() => {
      processAutoHoppers();
    }, AUTO_HOPPER_TICK_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveGame();
      } else {
        processAutoHoppers();
      }
    };

    window.addEventListener('beforeunload', saveGame);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(saveId);
      window.clearInterval(hopperId);
      window.removeEventListener('beforeunload', saveGame);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [saveGame, processAutoHoppers]);

  return (
    <main className="w-screen h-[100dvh] bg-slate-950 flex items-center justify-center overflow-hidden">
      {/* 16:9 landscape frame centered on desktop; edge-to-edge on compact screens */}
      <section className="relative w-full h-[100dvh] sm:w-[min(100vw,calc(100dvh*16/9))] sm:h-auto sm:aspect-[16/9] sm:max-h-[100dvh] bg-slate-900 overflow-hidden sm:rounded-2xl sm:border sm:border-slate-800 sm:shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
        <PhaserGame />
        <TopHud />
        <BottomBar />
        <InspectorDrawer />
      </section>
    </main>
  );
}

export default App;
