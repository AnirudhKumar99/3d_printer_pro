import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { PrintFarmScene } from './PrintFarmScene';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent,
      backgroundColor: '#0f172a',
      antialias: true,
      pixelArt: false,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: parent.clientWidth || 960,
        height: parent.clientHeight || 540,
      },
      scene: [PrintFarmScene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      id="phaser-root"
      ref={containerRef}
      className="absolute inset-0 z-0 w-full h-full overflow-hidden touch-none select-none"
      style={{ touchAction: 'none' }}
    />
  );
}
