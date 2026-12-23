/**
 * Tiny zero-Phaser-import bridge allowing React UI & pointer drags to query
 * the isometric grid, resolve tutorial machine anchors, and drive camera zoom/reset controls.
 */
export type ClientToGridFn = (
  clientX: number,
  clientY: number,
) => { row: number; col: number } | null;

export interface TutorialAnchorRect {
  x: number;
  y: number;
  w: number;
  h: number;
  pickupY?: number;
  isReady?: boolean;
  isWorking?: boolean;
}

export type MachineAnchorFn = (type: 'recycler' | 'printer') => TutorialAnchorRect | null;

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
let activeMachineAnchor: MachineAnchorFn | null = null;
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

export function registerMachineAnchorResolver(fn: MachineAnchorFn): () => void {
  activeMachineAnchor = fn;
  return () => {
    if (activeMachineAnchor === fn) {
      activeMachineAnchor = null;
    }
  };
}

export function resolveMachineAnchor(type: 'recycler' | 'printer'): TutorialAnchorRect | null {
  return activeMachineAnchor ? activeMachineAnchor(type) : null;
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
