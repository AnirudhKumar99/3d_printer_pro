/**
 * Tiny zero-Phaser-import bridge allowing React pointer drags (raw material bags)
 * to query the exact isometric (row, col) tile inside the active Phaser scene,
 * accounting for container bounds, DPR, and camera scroll/zoom.
 */
export type ClientToGridFn = (
  clientX: number,
  clientY: number,
) => { row: number; col: number } | null;

let activeResolver: ClientToGridFn | null = null;

export function registerClientToGrid(fn: ClientToGridFn): () => void {
  activeResolver = fn;
  return () => {
    if (activeResolver === fn) {
      activeResolver = null;
    }
  };
}

export function resolveClientToGrid(
  clientX: number,
  clientY: number,
): { row: number; col: number } | null {
  return activeResolver ? activeResolver(clientX, clientY) : null;
}
