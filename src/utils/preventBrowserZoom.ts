/**
 * Global browser visual-viewport pinch-zoom guard.
 * Blocks desktop trackpad pinch (ctrl+wheel), Safari gesture* events, and
 * multi-touch touchmove zoom on overlays/HUD without calling stopPropagation(),
 * so Phaser canvas pinch & wheel zoom still work smoothly during gameplay.
 */
export function installBrowserZoomGuard(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
    }
  };

  const onGesture = (e: Event) => {
    e.preventDefault();
  };

  const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length > 1) {
      e.preventDefault();
    }
  };

  const nonPassive: AddEventListenerOptions = { passive: false };
  window.addEventListener('wheel', onWheel, nonPassive);
  window.addEventListener('touchmove', onTouchMove, nonPassive);
  document.addEventListener('gesturestart', onGesture, nonPassive);
  document.addEventListener('gesturechange', onGesture, nonPassive);
  document.addEventListener('gestureend', onGesture, nonPassive);

  return () => {
    window.removeEventListener('wheel', onWheel, nonPassive);
    window.removeEventListener('touchmove', onTouchMove, nonPassive);
    document.removeEventListener('gesturestart', onGesture, nonPassive);
    document.removeEventListener('gesturechange', onGesture, nonPassive);
    document.removeEventListener('gestureend', onGesture, nonPassive);
  };
}
