/**
 * Tiny zero-Phaser-import bridge allowing React UI & pointer drags to query
 * the isometric grid and drive camera zoom/reset controls cleanly.
 */
export type ClientToGridFn = (
  clientX: number,
  clientY: number,
) => { row: number; col: number } | null;

export interface CameraSnapshot {
  zoom: number;
  minZoom: number;
  maxZoom: number;
  isDefault: boolean;
}

export interface CameraControls {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  getSnapshot: () => CameraSnapshot;
}

const DEFAULT_CAMERA_SNAPSHOT: CameraSnapshot = {
  zoom: 1,
  minZoom: 0.5,
  maxZoom: 2.2,
  isDefault: true,
};

let activeResolver: ClientToGridFn | null = null;
let activeCameraControls: CameraControls | null = null;
const cameraListeners = new Set<(snapshot: CameraSnapshot) => void>();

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

export function registerCameraControls(controls: CameraControls): () => void {
  activeCameraControls = controls;
  notifyCameraListeners(controls.getSnapshot());
  return () => {
    if (activeCameraControls === controls) {
      activeCameraControls = null;
      notifyCameraListeners(DEFAULT_CAMERA_SNAPSHOT);
    }
  };
}

export function notifyCameraListeners(snapshot: CameraSnapshot): void {
  cameraListeners.forEach((listener) => listener(snapshot));
}

export function subscribeCameraSnapshot(
  listener: (snapshot: CameraSnapshot) => void,
): () => void {
  cameraListeners.add(listener);
  listener(activeCameraControls ? activeCameraControls.getSnapshot() : DEFAULT_CAMERA_SNAPSHOT);
  return () => {
    cameraListeners.delete(listener);
  };
}

export function zoomCameraIn(): void {
  activeCameraControls?.zoomIn();
}

export function zoomCameraOut(): void {
  activeCameraControls?.zoomOut();
}

export function resetCameraView(): void {
  activeCameraControls?.resetView();
}
