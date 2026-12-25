import Phaser from 'phaser';
import {
  BLUEPRINT_PHASER_TEXTURE_KEYS,
  ITEM_PHASER_TEXTURE_KEYS,
} from '../assets/itemIcons';
import {
  GRID_COLS,
  GRID_ROWS,
  MATERIAL_META,
  MAX_CAD_STATION_LEVEL,
  MAX_MACHINE_LEVEL,
  TILE_H,
  TILE_W,
  getUnlockedBoundingBox,
  getUsedStorage,
  isFrontierTile,
  isTileUnlocked,
  parseTileKey,
  tileHasClutter,
  type CustomBlueprintId,
  type FilamentMaterial,
  type MachineType,
  type OrderId,
} from '../config/gameConfig';
import {
  formatDurationCompact,
  getJobProgress,
  getJobRemainingMs,
  isJobComplete,
  useGameStore,
  type MachineEntity,
  type MachineStatus,
} from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { CORE_TUTORIAL_STEPS } from '../config/tutorialConfig';
import {
  notifyCameraListeners,
  registerCameraControls,
  registerClientToGrid,
  registerMachineAnchorResolver,
  type CameraSnapshot,
  type TutorialAnchorRect,
} from './gridBridge';
import { preloadSvgTextures, TEX_SCALE, TEXTURE_KEYS } from './textures';

const MIN_CAMERA_ZOOM = 0.5;
const MAX_CAMERA_ZOOM = 2.2;
const CAMERA_ZOOM_STEP = 0.25;
const PINCH_COOLDOWN_MS = 160;
const PAN_DEADZONE_PX = 8;
const SWEEP_COMBO_WINDOW_MS = 600;

interface MachineVisual {
  id: string;
  type: MachineType;
  row: number;
  col: number;
  level: number;
  sprite: Phaser.GameObjects.Image;
  statusDot: Phaser.GameObjects.Graphics;
  levelBadgeBg: Phaser.GameObjects.Graphics;
  levelBadgeText: Phaser.GameObjects.Text;
  fullTag: Phaser.GameObjects.Text;
  barBg: Phaser.GameObjects.Graphics;
  barFill: Phaser.GameObjects.Graphics;
  barText: Phaser.GameObjects.Text;
  pickup: Phaser.GameObjects.Image;
  pickupGlow: Phaser.GameObjects.Ellipse;
  failBubbleRing: Phaser.GameObjects.Graphics;
  failXBadge: Phaser.GameObjects.Graphics;
  spaghettiGfx: Phaser.GameObjects.Graphics;
  workingGfx: Phaser.GameObjects.Graphics;
  lastSmokeAt: number;
  currentPickupTex: string;
  humTween: Phaser.Tweens.Tween | null;
  bobTween: Phaser.Tweens.Tween | null;
  glowTween: Phaser.Tweens.Tween | null;
  idleDotTween: Phaser.Tweens.Tween | null;
  lastStatus: MachineStatus;
  baseScale: number;
}

function getPickupTextureKey(entity: MachineEntity): string {
  if (entity.type === 'recycler') {
    return entity.job?.material === 'petg' ? TEXTURE_KEYS.spoolPetg : TEXTURE_KEYS.spool;
  }
  if (entity.type === 'cad_workstation') {
    const bpId: CustomBlueprintId | undefined = entity.job?.blueprintId;
    return bpId ? BLUEPRINT_PHASER_TEXTURE_KEYS[bpId] : TEXTURE_KEYS.stlBracket;
  }
  const orderId: OrderId | undefined = entity.job?.orderId;
  return orderId ? ITEM_PHASER_TEXTURE_KEYS[orderId] : TEXTURE_KEYS.finishedPrint;
}

export class PrintFarmScene extends Phaser.Scene {
  private originX = 0;
  private originY = 0;
  private gridScale = 1;

  private backdrop!: Phaser.GameObjects.Graphics;
  private slabGraphics!: Phaser.GameObjects.Graphics;
  private floorTiles: Phaser.GameObjects.Image[][] = [];
  private clutterSprites: Phaser.GameObjects.Image[][] = [];
  private highlightTiles: Phaser.GameObjects.Image[][] = [];
  private highlightPulseTween: Phaser.Tweens.Tween | null = null;
  private frontierGraphics!: Phaser.GameObjects.Graphics;
  private hoverDiamond!: Phaser.GameObjects.Graphics;
  private selectionDiamond!: Phaser.GameObjects.Graphics;
  private tutorialRingGfx!: Phaser.GameObjects.Graphics;

  private machineVisuals = new Map<string, MachineVisual>();
  private spawnedFeedbackIds = new Set<number>();
  private unsubscribeStore: (() => void) | null = null;
  private unregisterGridBridge: (() => void) | null = null;
  private unregisterAnchorBridge: (() => void) | null = null;
  private unregisterCameraBridge: (() => void) | null = null;
  private cameraTween: Phaser.Tweens.Tween | null = null;
  private targetCameraZoom: number | null = null;
  private isDestroyed = false;

  // Multi-touch pinch-to-zoom + midpoint pan state
  private isPinching = false;
  private pinchCooldownUntil = 0;
  private suppressedPointerIds = new Set<number>();
  private lastPinchDist = 0;
  private lastPinchMidX = 0;
  private lastPinchMidY = 0;
  private lastModeKey: string | null = null;
  private lastUnlockedTilesKey = '';
  private lastUnlockedSet = new Set<string>();
  private hoveredTile: { row: number; col: number } | null = null;

  // Single-finger / mouse pan & Sweep-to-Collect state
  private pointerGestureMode: 'none' | 'pan' | 'sweep' = 'none';
  private pointerDownScreenX = 0;
  private pointerDownScreenY = 0;
  private pointerPrevScreenX = 0;
  private pointerPrevScreenY = 0;
  private pointerDownMovedPastDeadzone = false;
  private sweepActive = false;
  private sweepStartX = 0;
  private sweepStartY = 0;
  private sweepExceededThreshold = false;
  private sweepCollectedAny = false;
  private sweepBlockedFullIds = new Set<string>();
  private sweepTrail: { x: number; y: number; at: number }[] = [];
  private sweepTrailGraphics!: Phaser.GameObjects.Graphics;
  private sweepComboIndex = 0;
  private lastSweepPopAt = 0;

  constructor() {
    super('PrintFarmScene');
  }

  preload(): void {
    preloadSvgTextures(this);
  }

  create(): void {
    this.isDestroyed = false;
    this.input.addPointer(2);

    this.backdrop = this.add.graphics().setDepth(-300).setScrollFactor(0);
    this.slabGraphics = this.add.graphics().setDepth(-200);
    this.frontierGraphics = this.add.graphics().setDepth(-46);
    this.selectionDiamond = this.add.graphics().setDepth(-45);
    this.hoverDiamond = this.add.graphics().setDepth(-40);
    this.tutorialRingGfx = this.add.graphics().setDepth(-35);
    this.sweepTrailGraphics = this.add.graphics().setDepth(1300);

    this.createFloorGrid();
    const initialTiles = useGameStore.getState().unlockedTiles;
    this.lastUnlockedSet = new Set(initialTiles);
    this.lastUnlockedTilesKey = initialTiles.join('|');
    this.computeLayout();
    this.drawBackdropAndSlab();
    this.layoutFloorGrid();
    this.applyFloorTileStates();

    // Register React-to-Phaser client coordinate resolver for drag-and-sweep bag loading
    this.unregisterGridBridge = registerClientToGrid((clientX, clientY) => {
      if (this.isDestroyed || !this.game?.canvas) return null;
      const rect = this.game.canvas.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const scaleX = this.scale.width / rect.width;
      const scaleY = this.scale.height / rect.height;
      const localX = (clientX - rect.left) * scaleX;
      const localY = (clientY - rect.top) * scaleY;
      const worldPt = this.cameras.main.getWorldPoint(localX, localY);
      return this.screenToGrid(worldPt.x, worldPt.y);
    });

    this.unregisterCameraBridge = registerCameraControls({
      zoomIn: () => this.stepCameraZoom(CAMERA_ZOOM_STEP),
      zoomOut: () => this.stepCameraZoom(-CAMERA_ZOOM_STEP),
      resetView: () => this.resetCameraView(),
      getSnapshot: () => this.getCameraSnapshot(),
    });

    this.unregisterAnchorBridge = registerMachineAnchorResolver((type) =>
      this.getMachineScreenAnchor(type),
    );

    // Sync initial store state
    this.syncFromStore();
    this.unsubscribeStore = useGameStore.subscribe(() => {
      this.syncFromStore();
    });

    // Floor-plane isometric tile picking + Sweep-to-Collect + Drag-to-Pan + Multi-touch pinch isolation
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isOverlayBlockingCanvas() || !this.isEventFromCanvas(pointer)) {
        this.cancelActivePointerGesture();
        return;
      }
      if (this.getActiveTouchPointers()) {
        this.startOrUpdatePinch();
        return;
      }
      if (this.isPinching || Date.now() < this.pinchCooldownUntil) {
        this.cancelActivePointerGesture();
        return;
      }
      // Fresh single-finger touch down clears any stale suppression on this pooled pointer ID
      this.suppressedPointerIds.delete(pointer.id);

      // Ignore non-primary mouse buttons when mouse is used
      if (pointer.button !== undefined && pointer.button !== 0 && !pointer.wasTouch) {
        return;
      }

      const state = useGameStore.getState();
      // Raw material bag drag takes priority over camera panning
      if (state.draggingMaterial) {
        this.cancelActivePointerGesture();
        return;
      }

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const coords = this.screenToGrid(worldPt.x, worldPt.y);

      this.pointerDownScreenX = pointer.x;
      this.pointerDownScreenY = pointer.y;
      this.pointerPrevScreenX = pointer.x;
      this.pointerPrevScreenY = pointer.y;
      this.pointerDownMovedPastDeadzone = false;

      // Sweep-to-Collect priority if pointerdown starts on a finished/failed machine or pickup
      if (
        !state.buildMode &&
        !state.movingMachineCoords &&
        this.isPointOnCollectibleMachine(worldPt.x, worldPt.y, coords)
      ) {
        this.pointerGestureMode = 'sweep';
        this.beginSweep(pointer.x, pointer.y, worldPt.x, worldPt.y);
        return;
      }

      // Otherwise track pan vs tap (only enters pan after > PAN_DEADZONE_PX movement)
      this.pointerGestureMode = 'pan';
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isOverlayBlockingCanvas() || !this.isEventFromCanvas(pointer)) {
        if (this.isPinching) this.endPinch();
        this.cancelActivePointerGesture();
        return;
      }
      if (this.getActiveTouchPointers()) {
        this.startOrUpdatePinch();
        return;
      }
      if (this.isPinching) {
        this.endPinch();
        return;
      }
      if (this.isPinchBlocked(pointer)) {
        this.cancelActivePointerGesture();
        return;
      }

      const state = useGameStore.getState();
      if (state.draggingMaterial && this.pointerGestureMode === 'pan') {
        this.cancelActivePointerGesture();
      }

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const coords = this.screenToGrid(worldPt.x, worldPt.y);

      if (this.pointerGestureMode === 'pan' && pointer.isDown && !state.draggingMaterial) {
        const totalDist = Math.hypot(
          pointer.x - this.pointerDownScreenX,
          pointer.y - this.pointerDownScreenY,
        );
        if (!this.pointerDownMovedPastDeadzone && totalDist > PAN_DEADZONE_PX) {
          this.pointerDownMovedPastDeadzone = true;
          this.cameraTween?.stop();
          this.cameraTween = null;
          this.targetCameraZoom = null;
          useGameStore.getState().closeFrontierConfirm();
          this.hoveredTile = null;
          this.hoverDiamond.clear();
        }

        if (this.pointerDownMovedPastDeadzone) {
          const dx = pointer.x - this.pointerPrevScreenX;
          const dy = pointer.y - this.pointerPrevScreenY;
          const cam = this.cameras.main;
          this.applyClampedScroll(
            cam.scrollX - dx / cam.zoom,
            cam.scrollY - dy / cam.zoom,
          );
          this.notifyCameraState();
          if (this.input.manager?.canvas) {
            this.input.manager.canvas.style.cursor = 'grabbing';
          }
          this.pointerPrevScreenX = pointer.x;
          this.pointerPrevScreenY = pointer.y;
          return;
        }
        this.pointerPrevScreenX = pointer.x;
        this.pointerPrevScreenY = pointer.y;
      }

      this.hoveredTile = coords;
      this.drawHoverHighlight();
      if (this.input.manager?.canvas) {
        this.input.manager.canvas.style.cursor = coords ? 'pointer' : 'default';
      }

      if (this.pointerGestureMode === 'sweep' && this.sweepActive && pointer.isDown) {
        this.continueSweep(pointer.x, pointer.y, worldPt.x, worldPt.y);
      }
    });

    const handlePointerEnd = (pointer: Phaser.Input.Pointer, isOutside: boolean) => {
      const wasSuppressed = this.suppressedPointerIds.delete(pointer.id);
      if (this.isPinching && !this.getActiveTouchPointers()) {
        this.endPinch();
        this.cancelActivePointerGesture();
        return;
      }
      if (wasSuppressed || this.isPinching || Date.now() < this.pinchCooldownUntil) {
        this.cancelActivePointerGesture();
        return;
      }

      if (this.pointerGestureMode === 'pan') {
        const wasTap = !this.pointerDownMovedPastDeadzone && !isOutside;
        const startPt = this.cameras.main.getWorldPoint(
          this.pointerDownScreenX,
          this.pointerDownScreenY,
        );
        this.cancelActivePointerGesture();
        if (this.input.manager?.canvas) {
          const curWorld = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
          this.input.manager.canvas.style.cursor = this.screenToGrid(curWorld.x, curWorld.y)
            ? 'pointer'
            : 'default';
        }
        if (wasTap) {
          const coords = this.screenToGrid(startPt.x, startPt.y);
          if (coords) {
            this.onTilePressed(coords.row, coords.col);
          } else if (pointer.button === 0 || pointer.wasTouch) {
            const st = useGameStore.getState();
            if (st.selectedMachineCoords) st.closeInspector();
            if (st.frontierConfirmTile) st.closeFrontierConfirm();
          }
        }
        return;
      }

      if (this.pointerGestureMode !== 'sweep' || !this.sweepActive) return;
      const wasTap = !this.sweepExceededThreshold && !this.sweepCollectedAny && !isOutside;
      const startPt = this.cameras.main.getWorldPoint(this.sweepStartX, this.sweepStartY);
      this.cancelActivePointerGesture();

      if (wasTap) {
        const coords = this.screenToGrid(startPt.x, startPt.y);
        if (coords) {
          this.onTilePressed(coords.row, coords.col);
        } else if (pointer.button === 0 || pointer.wasTouch) {
          const st = useGameStore.getState();
          if (st.selectedMachineCoords) st.closeInspector();
          if (st.frontierConfirmTile) st.closeFrontierConfirm();
        }
      }
    };

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => handlePointerEnd(pointer, false));
    this.input.on('pointerupoutside', (pointer: Phaser.Input.Pointer) =>
      handlePointerEnd(pointer, true),
    );

    this.input.on('wheel', (
      pointer: Phaser.Input.Pointer,
      _gameObjects: Phaser.GameObjects.GameObject[],
      _deltaX: number,
      deltaY: number,
    ) => {
      if (
        this.isDestroyed ||
        deltaY === 0 ||
        this.isOverlayBlockingCanvas() ||
        !this.isEventFromCanvas(pointer)
      ) {
        return;
      }
      this.cameraTween?.stop();
      this.cameraTween = null;
      this.targetCameraZoom = null;
      useGameStore.getState().closeFrontierConfirm();
      const factor = deltaY < 0 ? 1.1 : 1 / 1.1;
      const nextZoom = Phaser.Math.Clamp(
        this.cameras.main.zoom * factor,
        MIN_CAMERA_ZOOM,
        MAX_CAMERA_ZOOM,
      );
      this.zoomAroundPoint(nextZoom, pointer.x, pointer.y);
    });

    this.input.on('pointerout', () => {
      this.hoveredTile = null;
      this.hoverDiamond.clear();
    });

    this.scale.on('resize', this.handleResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.cleanup();
    });
  }

  private cleanup(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    this.unregisterGridBridge?.();
    this.unregisterGridBridge = null;
    this.unregisterAnchorBridge?.();
    this.unregisterAnchorBridge = null;
    this.unregisterCameraBridge?.();
    this.unregisterCameraBridge = null;
    this.cameraTween?.stop();
    this.cameraTween = null;
    this.suppressedPointerIds.clear();
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
      this.unsubscribeStore = null;
    }
    this.scale?.off('resize', this.handleResize, this);
    this.highlightPulseTween?.stop();
    this.highlightPulseTween = null;
    this.machineVisuals.forEach((v) => this.destroyMachineVisual(v));
    this.machineVisuals.clear();
  }

  private handleResize(): void {
    if (this.isDestroyed) return;
    useGameStore.getState().closeFrontierConfirm();
    this.computeLayout();
    this.applyClampedScroll(this.cameras.main.scrollX, this.cameras.main.scrollY);
    this.notifyCameraState();
    this.drawBackdropAndSlab();
    this.layoutFloorGrid();
    this.applyFloorTileStates();
    this.machineVisuals.forEach((v) => this.positionMachineVisual(v, false));
    this.drawSelectionHighlight();
    this.drawHoverHighlight();
  }

  private getCameraSnapshot(): CameraSnapshot {
    const cam = this.cameras?.main;
    if (!cam) {
      return {
        zoom: 1,
        minZoom: MIN_CAMERA_ZOOM,
        maxZoom: MAX_CAMERA_ZOOM,
        isDefault: true,
      };
    }
    const isDefault =
      Math.abs(cam.zoom - 1) < 0.02 &&
      Math.abs(cam.scrollX) < 3 &&
      Math.abs(cam.scrollY) < 3;
    return {
      zoom: cam.zoom,
      minZoom: MIN_CAMERA_ZOOM,
      maxZoom: MAX_CAMERA_ZOOM,
      isDefault,
    };
  }

  private notifyCameraState(): void {
    if (this.isDestroyed) return;
    notifyCameraListeners(this.getCameraSnapshot());
  }

  private applyClampedScroll(scrollX: number, scrollY: number): void {
    const cam = this.cameras.main;
    const hw = TILE_W * 0.5 * this.gridScale;
    const hh = TILE_H * 0.5 * this.gridScale;

    // 9x9 garage world-space bounds with generous padding so corner tiles can be centered
    const garageMinX = this.originX - GRID_ROWS * hw - TILE_W * 0.9 * this.gridScale;
    const garageMaxX = this.originX + GRID_COLS * hw + TILE_W * 0.9 * this.gridScale;
    const garageMinY = this.originY - hh - TILE_H * 1.6 * this.gridScale;
    const garageMaxY = this.originY + (GRID_ROWS + GRID_COLS - 1) * hh + TILE_H * 1.0 * this.gridScale;

    const minScrollX = Math.min(0, garageMinX - cam.width * 0.5);
    const maxScrollX = Math.max(0, garageMaxX - cam.width * 0.5);
    const minScrollY = Math.min(0, garageMinY - cam.height * 0.5);
    const maxScrollY = Math.max(0, garageMaxY - cam.height * 0.5);

    cam.scrollX = Phaser.Math.Clamp(scrollX, minScrollX, maxScrollX);
    cam.scrollY = Phaser.Math.Clamp(scrollY, minScrollY, maxScrollY);
  }

  private zoomAroundPoint(targetZoom: number, screenX: number, screenY: number): void {
    const cam = this.cameras.main;
    const clampedZoom = Phaser.Math.Clamp(targetZoom, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM);
    const anchorWorld = cam.getWorldPoint(screenX, screenY);
    cam.setZoom(clampedZoom);
    const nextScrollX =
      anchorWorld.x - cam.width * 0.5 - (screenX - cam.width * 0.5) / clampedZoom;
    const nextScrollY =
      anchorWorld.y - cam.height * 0.5 - (screenY - cam.height * 0.5) / clampedZoom;
    this.applyClampedScroll(nextScrollX, nextScrollY);
    this.notifyCameraState();
  }

  private stepCameraZoom(delta: number): void {
    if (this.isDestroyed || !this.cameras?.main) return;
    const cam = this.cameras.main;
    useGameStore.getState().closeFrontierConfirm();
    const baseZoom = this.targetCameraZoom ?? cam.zoom;
    const targetZoom = Phaser.Math.Clamp(
      Math.round((baseZoom + delta) * 100) / 100,
      MIN_CAMERA_ZOOM,
      MAX_CAMERA_ZOOM,
    );
    this.targetCameraZoom = targetZoom;

    const proxy = { zoom: cam.zoom };
    this.cameraTween?.stop();
    this.cameraTween = this.tweens.add({
      targets: proxy,
      zoom: targetZoom,
      duration: 170,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        if (this.isDestroyed) return;
        this.zoomAroundPoint(proxy.zoom, cam.width * 0.5, cam.height * 0.5);
      },
      onComplete: () => {
        this.targetCameraZoom = null;
        this.cameraTween = null;
        this.notifyCameraState();
      },
    });
  }

  private resetCameraView(): void {
    if (this.isDestroyed || !this.cameras?.main) return;
    const cam = this.cameras.main;
    useGameStore.getState().closeFrontierConfirm();
    this.targetCameraZoom = 1;
    const proxy = {
      zoom: cam.zoom,
      scrollX: cam.scrollX,
      scrollY: cam.scrollY,
    };
    this.cameraTween?.stop();
    this.cameraTween = this.tweens.add({
      targets: proxy,
      zoom: 1,
      scrollX: 0,
      scrollY: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        if (this.isDestroyed) return;
        cam.setZoom(proxy.zoom);
        cam.scrollX = proxy.scrollX;
        cam.scrollY = proxy.scrollY;
        this.notifyCameraState();
      },
      onComplete: () => {
        this.targetCameraZoom = null;
        this.cameraTween = null;
        this.notifyCameraState();
      },
    });
  }

  private getActiveTouchPointers(): [Phaser.Input.Pointer, Phaser.Input.Pointer] | null {
    const downPointers = [
      this.input.pointer1,
      this.input.pointer2,
      this.input.pointer3,
      this.input.pointer4,
    ].filter((p): p is Phaser.Input.Pointer => Boolean(p && p.isDown));
    if (downPointers.length >= 2) {
      return [downPointers[0], downPointers[1]];
    }
    return null;
  }

  private isPinchBlocked(pointer: Phaser.Input.Pointer): boolean {
    return (
      this.isPinching ||
      Date.now() < this.pinchCooldownUntil ||
      this.suppressedPointerIds.has(pointer.id) ||
      this.getActiveTouchPointers() !== null
    );
  }

  private isPointOnCollectibleMachine(
    worldX: number,
    worldY: number,
    coords: { row: number; col: number } | null,
  ): boolean {
    const now = Date.now();
    const state = useGameStore.getState();

    // Check base floor tile for finished/failed machine
    if (coords) {
      const cell = state.grid[coords.row]?.[coords.col];
      if (cell?.job && isJobComplete(cell.job, now)) {
        return true;
      }
    }

    // Check floating pickup icons directly
    const camZoom = Math.max(MIN_CAMERA_ZOOM, this.cameras.main.zoom);
    const pickupHitRadius = Math.max(24 / camZoom, 34 * this.gridScale);
    for (const v of this.machineVisuals.values()) {
      if (!v.pickup.visible) continue;
      if (Math.hypot(worldX - v.pickup.x, worldY - v.pickup.y) <= pickupHitRadius) {
        return true;
      }
    }
    return false;
  }

  private cancelActivePointerGesture(): void {
    this.pointerGestureMode = 'none';
    this.pointerDownMovedPastDeadzone = false;
    this.cancelSweep();
  }

  private cancelSweep(): void {
    this.sweepActive = false;
    this.sweepExceededThreshold = false;
    this.sweepCollectedAny = false;
    this.sweepBlockedFullIds.clear();
    this.sweepTrail = [];
    this.sweepTrailGraphics?.clear();
  }

  private isEventFromCanvas(pointer?: Phaser.Input.Pointer): boolean {
    const domEvent = pointer?.event as Event | undefined;
    const target = domEvent?.target;
    if (!target || !this.game?.canvas) return true;
    return target === this.game.canvas;
  }

  private isOverlayBlockingCanvas(): boolean {
    const s = useGameStore.getState();
    return (
      s.appPhase !== 'playing' ||
      s.storyJournalOpen ||
      s.storageModalOpen ||
      s.activeStoryId !== null ||
      s.storyReplayId !== null
    );
  }

  private startOrUpdatePinch(): void {
    if (this.isOverlayBlockingCanvas()) {
      if (this.isPinching) this.endPinch();
      return;
    }
    const pair = this.getActiveTouchPointers();
    if (!pair) {
      if (this.isPinching) this.endPinch();
      return;
    }

    const [p1, p2] = pair;
    this.suppressedPointerIds.add(p1.id);
    this.suppressedPointerIds.add(p2.id);

    const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5;

    if (!this.isPinching) {
      this.isPinching = true;
      this.cameraTween?.stop();
      this.cameraTween = null;
      this.targetCameraZoom = null;
      this.cancelActivePointerGesture();
      this.hoveredTile = null;
      this.hoverDiamond.clear();
      useGameStore.getState().closeFrontierConfirm();

      this.lastPinchDist = dist;
      this.lastPinchMidX = midX;
      this.lastPinchMidY = midY;
      return;
    }

    if (this.lastPinchDist <= 0) {
      this.lastPinchDist = dist;
      this.lastPinchMidX = midX;
      this.lastPinchMidY = midY;
      return;
    }

    const cam = this.cameras.main;
    const anchorWorld = cam.getWorldPoint(this.lastPinchMidX, this.lastPinchMidY);
    const ratio = dist / this.lastPinchDist;
    const nextZoom = Phaser.Math.Clamp(cam.zoom * ratio, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM);
    cam.setZoom(nextZoom);

    const nextScrollX =
      anchorWorld.x - cam.width * 0.5 - (midX - cam.width * 0.5) / nextZoom;
    const nextScrollY =
      anchorWorld.y - cam.height * 0.5 - (midY - cam.height * 0.5) / nextZoom;
    this.applyClampedScroll(nextScrollX, nextScrollY);
    this.notifyCameraState();

    this.lastPinchDist = dist;
    this.lastPinchMidX = midX;
    this.lastPinchMidY = midY;
  }

  private endPinch(): void {
    if (!this.isPinching) return;
    this.isPinching = false;
    this.pinchCooldownUntil = Date.now() + PINCH_COOLDOWN_MS;
    this.lastPinchDist = 0;
    this.cancelActivePointerGesture();
    // Drop suppressed IDs for pointers that have already lifted
    const downIds = new Set(
      [this.input.pointer1, this.input.pointer2, this.input.pointer3, this.input.pointer4]
        .filter((p): p is Phaser.Input.Pointer => Boolean(p && p.isDown))
        .map((p) => p.id),
    );
    for (const id of Array.from(this.suppressedPointerIds)) {
      if (!downIds.has(id)) {
        this.suppressedPointerIds.delete(id);
      }
    }
  }

  private computeLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const totalGridW = GRID_COLS * TILE_W;
    const totalGridH = GRID_ROWS * TILE_H;
    const unlockedTiles = useGameStore.getState().unlockedTiles;
    const bbox = getUnlockedBoundingBox(unlockedTiles, GRID_ROWS);

    // Bounding-box auto-fit with +1 tile padding on each side so frontier tiles stay visible and tappable
    const spanW = (bbox.maxCol - bbox.minCol + bbox.maxRow - bbox.minRow + 2) * (TILE_W * 0.5);
    const spanH = (bbox.maxRow - bbox.minRow + bbox.maxCol - bbox.minCol + 2) * (TILE_H * 0.5);
    const isCompactLandscape = w < 1024 || h <= 520;
    const maxW = isCompactLandscape ? w * 0.86 : w * 0.54;
    const maxH = isCompactLandscape ? h * 0.68 : h * 0.60;
    const verticalHeadroom = isCompactLandscape ? 88 : 112;
    this.gridScale = Math.min(
      maxW / Math.min(totalGridW, spanW),
      maxH / Math.min(totalGridH + verticalHeadroom, spanH + verticalHeadroom),
    );

    const midU = (bbox.minCol + bbox.maxCol - (bbox.minRow + bbox.maxRow)) * 0.5 * (TILE_W * 0.5);
    const midV = (bbox.minRow + bbox.maxRow + bbox.minCol + bbox.maxCol) * 0.5 * (TILE_H * 0.5);
    const desiredCenterY = h * 0.50;
    this.originX = w * 0.5 - midU * this.gridScale;
    this.originY = desiredCenterY - midV * this.gridScale;
  }

  private isoToScreen(row: number, col: number): { x: number; y: number } {
    return {
      x: this.originX + (col - row) * (TILE_W * 0.5) * this.gridScale,
      y: this.originY + (col + row) * (TILE_H * 0.5) * this.gridScale,
    };
  }

  /**
   * Exact inverse 2:1 isometric floor-plane projection. Accounts for camera world
   * space so clicks map strictly to the diamond tile directly under the cursor.
   */
  private screenToGrid(worldX: number, worldY: number): { row: number; col: number } | null {
    const dx = (worldX - this.originX) / this.gridScale;
    const dy = (worldY - this.originY) / this.gridScale;
    const u = (dx / (TILE_W * 0.5) + dy / (TILE_H * 0.5)) * 0.5;
    const v = (dy / (TILE_H * 0.5) - dx / (TILE_W * 0.5)) * 0.5;
    const col = Math.floor(u + 0.5);
    const row = Math.floor(v + 0.5);
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
      return null;
    }
    return { row, col };
  }

  private drawBackdropAndSlab(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.backdrop.clear();
    this.backdrop.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e293b, 0x172033, 1);
    this.backdrop.fillRect(-w, -h, w * 3, h * 3);

    this.backdrop.fillStyle(0x334155, 0.25);
    const step = 36;
    for (let gx = -w + step / 2; gx < w * 2; gx += step) {
      for (let gy = -h + step / 2; gy < h * 2; gy += step) {
        this.backdrop.fillRect(gx - 1, gy - 1, 2, 2);
      }
    }

    const bbox = getUnlockedBoundingBox(useGameStore.getState().unlockedTiles, GRID_ROWS);
    const center = this.isoToScreen(
      (bbox.minRow + bbox.maxRow) * 0.5,
      (bbox.minCol + bbox.maxCol) * 0.5,
    );
    const spanTiles = Math.min(GRID_COLS, (bbox.maxCol - bbox.minCol + bbox.maxRow - bbox.minRow + 2) * 0.5);
    const dioramaW = spanTiles * TILE_W * this.gridScale;

    const hw = TILE_W * 0.5 * this.gridScale;
    const hh = TILE_H * 0.5 * this.gridScale;
    const thickness = Math.max(12, 22 * this.gridScale);

    const topCorner = { x: this.originX, y: this.originY - hh };
    const rightCorner = {
      x: this.originX + GRID_COLS * hw,
      y: this.originY + (GRID_COLS - 1) * hh,
    };
    const bottomCorner = {
      x: this.originX,
      y: this.originY + (GRID_ROWS + GRID_COLS - 1) * hh,
    };
    const leftCorner = {
      x: this.originX - GRID_ROWS * hw,
      y: this.originY + (GRID_ROWS - 1) * hh,
    };

    this.slabGraphics.clear();
    this.slabGraphics.fillStyle(0x38bdf8, 0.055);
    this.slabGraphics.fillCircle(center.x, center.y, dioramaW * 0.62);
    this.slabGraphics.fillStyle(0x0f172a, 0.16);
    this.slabGraphics.fillEllipse(
      center.x,
      center.y + TILE_H * 2.65 * this.gridScale,
      dioramaW * 0.96,
      dioramaW * 0.34,
    );
    this.slabGraphics.fillStyle(0x020617, 0.42);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(leftCorner.x, leftCorner.y + thickness + 10);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness + 14);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness + 10);
    this.slabGraphics.lineTo(topCorner.x, topCorner.y + thickness + 8);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    this.slabGraphics.fillStyle(0x64748b, 1);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(leftCorner.x, leftCorner.y);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.lineTo(leftCorner.x, leftCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    this.slabGraphics.fillStyle(0x475569, 1);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(bottomCorner.x, bottomCorner.y);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    const stripeH = Math.max(3, 5 * this.gridScale);
    this.slabGraphics.fillStyle(0xf97316, 0.85);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(leftCorner.x, leftCorner.y + thickness - stripeH);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness - stripeH);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.lineTo(leftCorner.x, leftCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    this.slabGraphics.fillStyle(0xc2410c, 0.85);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(bottomCorner.x, bottomCorner.y + thickness - stripeH);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness - stripeH);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();
  }

  private createFloorGrid(): void {
    this.floorTiles = [];
    this.clutterSprites = [];
    this.highlightTiles = [];
    const clutterTextures = [
      TEXTURE_KEYS.clutterBoxes,
      TEXTURE_KEYS.clutterPallet,
      TEXTURE_KEYS.clutterBarrel,
    ];
    for (let r = 0; r < GRID_ROWS; r++) {
      const fRow: Phaser.GameObjects.Image[] = [];
      const cRow: Phaser.GameObjects.Image[] = [];
      const hRow: Phaser.GameObjects.Image[] = [];
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.add.image(0, 0, TEXTURE_KEYS.floorTile);
        tile.setOrigin(0.5, 0.5);
        tile.setDepth(-100 + (r + c) * 0.01);
        fRow.push(tile);

        const clutterTex = clutterTextures[(r * 7 + c * 13) % clutterTextures.length];
        const clutter = this.add.image(0, 0, clutterTex);
        clutter.setOrigin(0.5, 66 / 96);
        clutter.setDepth(r + c);
        clutter.setVisible(false);
        cRow.push(clutter);

        const hl = this.add.image(0, 0, TEXTURE_KEYS.floorHighlight);
        hl.setOrigin(0.5, 0.5);
        hl.setDepth(-50 + (r + c) * 0.01);
        hl.setVisible(false);
        hRow.push(hl);
      }
      this.floorTiles.push(fRow);
      this.clutterSprites.push(cRow);
      this.highlightTiles.push(hRow);
    }

    this.highlightPulseTween = this.tweens.add({
      targets: this.highlightTiles.flat(),
      alpha: { from: 0.62, to: 1 },
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private layoutFloorGrid(): void {
    const tileDrawScale = this.gridScale / TEX_SCALE;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const pos = this.isoToScreen(r, c);
        this.floorTiles[r][c].setPosition(pos.x, pos.y).setScale(tileDrawScale);
        this.clutterSprites[r][c].setPosition(pos.x, pos.y).setScale(tileDrawScale);
        this.highlightTiles[r][c].setPosition(pos.x, pos.y).setScale(tileDrawScale);
      }
    }
  }

  private applyFloorTileStates(): void {
    const unlockedTiles = useGameStore.getState().unlockedTiles;
    this.frontierGraphics.clear();
    const hw = TILE_W * 0.47 * this.gridScale;
    const hh = TILE_H * 0.47 * this.gridScale;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.floorTiles[r][c];
        const clutter = this.clutterSprites[r][c];
        if (isTileUnlocked(r, c, unlockedTiles)) {
          tile.clearTint();
          tile.setAlpha(1);
          clutter.setVisible(false);
        } else if (isFrontierTile(r, c, unlockedTiles, GRID_ROWS)) {
          // Orthogonal frontier tile: slightly brighter + crisp subtle outline + tiny '+' cue (sparse clutter)
          const hasClutter = tileHasClutter(r, c);
          tile.setTint(0x64748b);
          tile.setAlpha(0.76);
          clutter.setVisible(hasClutter);
          if (hasClutter) {
            clutter.setTint(0xe2e8f0);
            clutter.setAlpha(0.95);
          }

          const pos = this.isoToScreen(r, c);
          this.frontierGraphics.lineStyle(1.4, 0x34d399, 0.48);
          this.frontierGraphics.beginPath();
          this.frontierGraphics.moveTo(pos.x, pos.y - hh);
          this.frontierGraphics.lineTo(pos.x + hw, pos.y);
          this.frontierGraphics.lineTo(pos.x, pos.y + hh);
          this.frontierGraphics.lineTo(pos.x - hw, pos.y);
          this.frontierGraphics.closePath();
          this.frontierGraphics.strokePath();

          // Subtle low-clutter '+' near front corner
          const plusY = pos.y + hh * 0.56;
          const plusR = Math.max(2.6, 3.5 * this.gridScale);
          this.frontierGraphics.lineStyle(1.5, 0x6ee7b7, 0.72);
          this.frontierGraphics.beginPath();
          this.frontierGraphics.moveTo(pos.x - plusR, plusY);
          this.frontierGraphics.lineTo(pos.x + plusR, plusY);
          this.frontierGraphics.moveTo(pos.x, plusY - plusR);
          this.frontierGraphics.lineTo(pos.x, plusY + plusR);
          this.frontierGraphics.strokePath();
        } else {
          // Deeper locked concrete garage tile (sparse clutter ~35%, plain dark floor ~65%)
          const hasClutter = tileHasClutter(r, c);
          tile.setTint(0x475569);
          tile.setAlpha(0.5);
          clutter.setVisible(hasClutter);
          if (hasClutter) {
            clutter.setTint(0x94a3b8);
            clutter.setAlpha(0.72);
          }
        }
      }
    }
  }

  private animateNewlyUnlockedTiles(addedKeys: string[]): void {
    const hw = TILE_W * 0.48 * this.gridScale;
    const hh = TILE_H * 0.48 * this.gridScale;
    for (const key of addedKeys) {
      const parsed = parseTileKey(key, GRID_ROWS);
      if (!parsed) continue;
      const { row: r, col: c } = parsed;
      const pos = this.isoToScreen(r, c);
      const flash = this.add.graphics().setDepth(-30);
      flash.fillStyle(0x34d399, 0.72);
      flash.lineStyle(2, 0xa7f3d0, 1);
      flash.beginPath();
      flash.moveTo(pos.x, pos.y - hh);
      flash.lineTo(pos.x + hw, pos.y);
      flash.lineTo(pos.x, pos.y + hh);
      flash.lineTo(pos.x - hw, pos.y);
      flash.closePath();
      flash.fillPath();
      flash.strokePath();
      this.spawnBurst(r, c, 0x34d399);

      this.tweens.add({
        targets: flash,
        alpha: { from: 0.9, to: 0 },
        duration: 550,
        ease: 'Cubic.easeOut',
        onComplete: () => flash.destroy(),
      });
    }
  }

  private drawSelectionHighlight(): void {
    this.selectionDiamond.clear();
    const state = useGameStore.getState();
    const sel = state.movingMachineCoords ?? state.selectedMachineCoords ?? state.frontierConfirmTile;
    if (!sel) return;
    const pos = this.isoToScreen(sel.row, sel.col);
    const hw = TILE_W * 0.49 * this.gridScale;
    const hh = TILE_H * 0.49 * this.gridScale;
    const entity = state.grid[sel.row]?.[sel.col];
    const color = state.movingMachineCoords
      ? 0x38bdf8
      : state.frontierConfirmTile && !state.selectedMachineCoords
        ? 0x34d399
        : entity?.type === 'recycler'
          ? 0x2dd4bf
          : 0xfb923c;

    this.selectionDiamond.fillStyle(color, 0.22);
    this.selectionDiamond.beginPath();
    this.selectionDiamond.moveTo(pos.x, pos.y - hh);
    this.selectionDiamond.lineTo(pos.x + hw, pos.y);
    this.selectionDiamond.lineTo(pos.x, pos.y + hh);
    this.selectionDiamond.lineTo(pos.x - hw, pos.y);
    this.selectionDiamond.closePath();
    this.selectionDiamond.fillPath();

    this.selectionDiamond.lineStyle(2.5, color, 0.95);
    this.selectionDiamond.strokePath();
  }

  private drawHoverHighlight(): void {
    this.hoverDiamond.clear();
    if (!this.hoveredTile) return;
    const { row, col } = this.hoveredTile;
    const state = useGameStore.getState();
    const cell = state.grid[row][col];
    const unlocked = isTileUnlocked(row, col, state.unlockedTiles);

    if (!unlocked) {
      const frontier =
        !state.buildMode &&
        !state.movingMachineCoords &&
        !state.draggingMaterial &&
        isFrontierTile(row, col, state.unlockedTiles, GRID_ROWS);
      const pos = this.isoToScreen(row, col);
      const hw = TILE_W * 0.47 * this.gridScale;
      const hh = TILE_H * 0.47 * this.gridScale;

      if (frontier) {
        this.hoverDiamond.fillStyle(0x10b981, 0.18);
        this.hoverDiamond.lineStyle(2.2, 0x34d399, 0.95);
      } else {
        this.hoverDiamond.lineStyle(1, 0x475569, 0.35);
      }
      this.hoverDiamond.beginPath();
      this.hoverDiamond.moveTo(pos.x, pos.y - hh);
      this.hoverDiamond.lineTo(pos.x + hw, pos.y);
      this.hoverDiamond.lineTo(pos.x, pos.y + hh);
      this.hoverDiamond.lineTo(pos.x - hw, pos.y);
      this.hoverDiamond.closePath();
      if (frontier) {
        this.hoverDiamond.fillPath();
      }
      this.hoverDiamond.strokePath();
      return;
    }

    const showEmptyTargets = state.buildMode !== null || state.movingMachineCoords !== null;
    const isValidTarget = state.draggingMaterial
      ? cell?.type === 'recycler' && cell.job === null
      : showEmptyTargets
        ? !cell
        : cell !== null;
    const pos = this.isoToScreen(row, col);
    const hw = TILE_W * 0.48 * this.gridScale;
    const hh = TILE_H * 0.48 * this.gridScale;

    if (isValidTarget) {
      const color = state.draggingMaterial
        ? MATERIAL_META[state.draggingMaterial].hex
        : state.movingMachineCoords
          ? 0xbae6fd
          : state.buildMode
            ? 0xecfdf5
            : 0x38bdf8;
      this.hoverDiamond.fillStyle(color, 0.16);
      this.hoverDiamond.lineStyle(2.2, color, 0.95);
    } else {
      this.hoverDiamond.lineStyle(1.4, 0x94a3b8, 0.55);
    }
    this.hoverDiamond.beginPath();
    this.hoverDiamond.moveTo(pos.x, pos.y - hh);
    this.hoverDiamond.lineTo(pos.x + hw, pos.y);
    this.hoverDiamond.lineTo(pos.x, pos.y + hh);
    this.hoverDiamond.lineTo(pos.x - hw, pos.y);
    this.hoverDiamond.closePath();
    if (isValidTarget) {
      this.hoverDiamond.fillPath();
    }
    this.hoverDiamond.strokePath();
  }

  private beginSweep(screenX: number, screenY: number, worldX: number, worldY: number): void {
    this.sweepActive = true;
    this.sweepStartX = screenX;
    this.sweepStartY = screenY;
    this.sweepExceededThreshold = false;
    this.sweepCollectedAny = false;
    this.sweepBlockedFullIds.clear();
    this.sweepTrail = [{ x: worldX, y: worldY, at: Date.now() }];
  }

  private continueSweep(screenX: number, screenY: number, worldX: number, worldY: number): void {
    const dx = screenX - this.sweepStartX;
    const dy = screenY - this.sweepStartY;
    if (!this.sweepExceededThreshold && Math.hypot(dx, dy) >= 10) {
      this.sweepExceededThreshold = true;
    }

    const now = Date.now();
    this.sweepTrail.push({ x: worldX, y: worldY, at: now });
    this.sweepTrail = this.sweepTrail.filter((pt) => now - pt.at <= 240);

    if (this.sweepExceededThreshold) {
      this.trySweepCollectAt(worldX, worldY, now);
    }
  }

  private trySweepCollectAt(worldX: number, worldY: number, now: number): void {
    const store = useGameStore.getState();
    if (store.buildMode || store.movingMachineCoords || store.draggingMaterial) return;
    let usedNow = getUsedStorage(store.filament, store.finishedInventory);
    const camZoom = Math.max(MIN_CAMERA_ZOOM, this.cameras.main.zoom);
    const pickupHitRadius = Math.max(24 / camZoom, 34 * this.gridScale);

    const candidateIds = new Set<string>();

    // 1. Check floating pickup icons directly
    this.machineVisuals.forEach((v) => {
      if (!v.pickup.visible) return;
      if (Math.hypot(worldX - v.pickup.x, worldY - v.pickup.y) <= pickupHitRadius) {
        candidateIds.add(v.id);
      }
    });

    // 2. Check base isometric floor diamond under cursor
    const coords = this.screenToGrid(worldX, worldY);
    if (coords) {
      const cell = store.grid[coords.row]?.[coords.col];
      if (cell && isJobComplete(cell.job, now)) {
        candidateIds.add(cell.id);
      }
    }

    for (const id of candidateIds) {
      const visual = this.machineVisuals.get(id);
      if (!visual) continue;
      const cell = store.grid[visual.row]?.[visual.col];
      if (!cell || !cell.job || !isJobComplete(cell.job, now)) continue;

      // First ensure any completed job resolves its fail roll once before checking outcome
      if (cell.job.outcome === undefined) {
        store.resolveCompletedJobs(now);
      }
      const latestCell = useGameStore.getState().grid[visual.row]?.[visual.col];
      if (!latestCell || !latestCell.job || !isJobComplete(latestCell.job, now)) continue;

      if (latestCell.job.outcome === 'failed') {
        const res = store.collectMachineById(id);
        if (res.status === 'cleared_failure') {
          this.sweepCollectedAny = true;
          this.spawnBurst(visual.row, visual.col, 0xf87171);
          this.popMachineBounce(id);
        }
        continue;
      }

      // Debounce "Storage Full! (X/Y)" once per blocked machine per sweep (Recyclers & Printers)
      const yieldAmt =
        latestCell.type === 'recycler'
          ? 1
          : 1;
      if (usedNow + yieldAmt > store.maxStorage) {
        if (this.sweepBlockedFullIds.has(id)) continue;
        this.sweepBlockedFullIds.add(id);
        this.popMachineBounce(id, 1.06);
        store.collectMachineById(id);
        this.sweepCollectedAny = true; // Suppress inspector drawer after sweep hits a machine
        continue;
      }

      const res = store.collectMachineById(id);
      if (res.status === 'collected') {
        usedNow += yieldAmt;
        this.sweepCollectedAny = true;
        this.playSweepPop();
        const tint =
          visual.type === 'recycler'
            ? visual.currentPickupTex === TEXTURE_KEYS.spoolPetg
              ? 0xc084fc
              : 0x38bdf8
            : 0xfbbf24;
        this.spawnBurst(visual.row, visual.col, tint);
        this.popMachineBounce(id);
      }
    }
  }

  private renderSweepTrail(now: number): void {
    this.sweepTrailGraphics.clear();
    if (!this.sweepActive || !this.sweepExceededThreshold) return;
    this.sweepTrail = this.sweepTrail.filter((pt) => now - pt.at <= 240);
    if (this.sweepTrail.length === 0) return;

    const camZoom = Math.max(MIN_CAMERA_ZOOM, this.cameras.main.zoom);
    for (let i = 1; i < this.sweepTrail.length; i++) {
      const prev = this.sweepTrail[i - 1];
      const cur = this.sweepTrail[i];
      const age = (now - cur.at) / 240;
      const alpha = Math.max(0, 0.55 * (1 - age));
      const width = Math.max(1.5, 6 * (1 - age)) / camZoom;
      this.sweepTrailGraphics.lineStyle(width, 0x67e8f9, alpha);
      this.sweepTrailGraphics.beginPath();
      this.sweepTrailGraphics.moveTo(prev.x, prev.y);
      this.sweepTrailGraphics.lineTo(cur.x, cur.y);
      this.sweepTrailGraphics.strokePath();
    }

    const head = this.sweepTrail[this.sweepTrail.length - 1];
    this.sweepTrailGraphics.lineStyle(2 / camZoom, 0xfef08a, 0.75);
    this.sweepTrailGraphics.strokeCircle(head.x, head.y, 13 * Math.max(0.85, this.gridScale));
  }

  private playSweepPop(): void {
    const now = Date.now();
    if (now - this.lastSweepPopAt <= SWEEP_COMBO_WINDOW_MS) {
      this.sweepComboIndex += 1;
    } else {
      this.sweepComboIndex = 0;
    }
    this.lastSweepPopAt = now;
    soundEngine.play('sweepPop', { comboIndex: this.sweepComboIndex });
  }

  private onPickupPressed(machineId: string): void {
    const store = useGameStore.getState();
    const res = store.collectMachineById(machineId);
    const visual = this.machineVisuals.get(machineId);
    if (!visual) return;

    if (res.status === 'collected') {
      this.sweepCollectedAny = true;
      this.playSweepPop();
      const tint =
        visual.type === 'recycler'
          ? visual.currentPickupTex === TEXTURE_KEYS.spoolPetg
            ? 0xc084fc
            : 0x38bdf8
          : 0xfbbf24;
      this.spawnBurst(visual.row, visual.col, tint);
      this.popMachineBounce(machineId);
    } else if (res.status === 'cleared_failure') {
      this.sweepCollectedAny = true;
      this.spawnBurst(visual.row, visual.col, 0xf87171);
      this.popMachineBounce(machineId);
    } else if (res.status === 'storage_full') {
      this.sweepBlockedFullIds.add(machineId);
      this.popMachineBounce(machineId, 1.07);
      store.selectMachine(visual.row, visual.col, 'upgrade');
    }
  }

  private onTilePressed(row: number, col: number): void {
    const store = useGameStore.getState();
    if (
      !store.buildMode &&
      !store.movingMachineCoords &&
      !store.draggingMaterial &&
      !isTileUnlocked(row, col, store.unlockedTiles)
    ) {
      if (isFrontierTile(row, col, store.unlockedTiles, GRID_ROWS) && this.game?.canvas) {
        const pos = this.isoToScreen(row, col);
        const cam = this.cameras.main;
        const viewX = (pos.x - cam.scrollX - cam.width * 0.5) * cam.zoom + cam.width * 0.5;
        const viewY = (pos.y - cam.scrollY - cam.height * 0.5) * cam.zoom + cam.height * 0.5;
        const rect = this.game.canvas.getBoundingClientRect();
        const cssX = (viewX / this.scale.width) * rect.width;
        const cssY = (viewY / this.scale.height) * rect.height;
        soundEngine.play('uiClick');
        store.selectFrontierTile(row, col, cssX, cssY);
      } else {
        store.closeFrontierConfirm();
        if (store.selectedMachineCoords) store.closeInspector();
      }
      return;
    }

    const result = store.handleTileTap(row, col);
    const cell = useGameStore.getState().grid[row][col];

    if (result.action === 'collected' && cell) {
      this.playSweepPop();
      this.spawnBurst(row, col, cell.type === 'recycler' ? 0x38bdf8 : 0xfbbf24);
      this.popMachineBounce(cell.id);
    } else if (result.action === 'cleared_failure' && cell) {
      this.spawnBurst(row, col, 0xf87171);
      this.popMachineBounce(cell.id);
    } else if (result.action === 'storage_full' && cell) {
      this.popMachineBounce(cell.id, 1.07);
    } else if (result.action === 'started_recycle' && cell) {
      this.popMachineBounce(cell.id);
    } else if (result.action === 'placed' && cell) {
      soundEngine.play('bagDrop');
      this.spawnBurst(row, col, 0x34d399);
    } else if (result.action === 'moved' && cell) {
      soundEngine.play('uiClick');
      this.spawnBurst(row, col, 0x38bdf8);
    } else if (result.action === 'selected_machine' && cell) {
      soundEngine.play('uiClick');
      this.popMachineBounce(cell.id);
    } else if (result.action === 'busy' && cell) {
      this.popMachineBounce(cell.id, 1.05);
    }
  }

  private syncFromStore(): void {
    if (this.isDestroyed || !this.sys || !this.add) return;
    const state = useGameStore.getState();

    // Handle tile-by-tile frontier expansion: bounding-box auto-fit + unlock pop!
    const tilesKey = state.unlockedTiles.join('|');
    if (this.lastUnlockedTilesKey !== tilesKey) {
      const addedKeys = state.unlockedTiles.filter((k) => !this.lastUnlockedSet.has(k));
      this.lastUnlockedTilesKey = tilesKey;
      this.lastUnlockedSet = new Set(state.unlockedTiles);
      this.computeLayout();
      this.applyClampedScroll(this.cameras.main.scrollX, this.cameras.main.scrollY);
      this.notifyCameraState();
      this.drawBackdropAndSlab();
      this.layoutFloorGrid();
      this.applyFloorTileStates();
      this.machineVisuals.forEach((v) => this.positionMachineVisual(v, false));
      if (addedKeys.length > 0) {
        this.animateNewlyUnlockedTiles(addedKeys);
      }
    }

    // Highlight empty unlocked tiles in Build/Move mode OR idle Recyclers while dragging a bag
    const isDragBag = state.draggingMaterial !== null;
    const isMoveMode = state.movingMachineCoords !== null;
    const isBuildMode = state.buildMode !== null;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const hl = this.highlightTiles[r][c];
        const cell = state.grid[r][c];
        const unlocked = isTileUnlocked(r, c, state.unlockedTiles);
        if (isDragBag) {
          const isValidRecycler = unlocked && cell?.type === 'recycler' && cell.job === null;
          hl.setVisible(isValidRecycler);
          hl.setTint(state.draggingMaterial === 'petg' ? 0xc084fc : 0x22d3ee);
        } else if (isMoveMode) {
          hl.setVisible(unlocked && cell === null);
          hl.setTint(0x38bdf8);
        } else if (isBuildMode) {
          hl.setVisible(unlocked && cell === null);
          hl.clearTint();
        } else {
          hl.setVisible(false);
          hl.clearTint();
        }
      }
    }

    const modeKey = isDragBag
      ? `drag_${state.draggingMaterial}`
      : isMoveMode
        ? 'move'
        : state.buildMode;
    if (this.lastModeKey !== modeKey) {
      this.lastModeKey = modeKey;
      this.drawHoverHighlight();
    }

    this.drawSelectionHighlight();

    const storageFull = getUsedStorage(state.filament, state.finishedInventory) >= state.maxStorage;
    const activeIds = new Set<string>();
    const now = Date.now();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const entity = state.grid[r][c];
        if (!entity) continue;
        activeIds.add(entity.id);
        let visual = this.machineVisuals.get(entity.id);
        if (!visual) {
          visual = this.createMachineVisual(entity);
          this.machineVisuals.set(entity.id, visual);
        } else if (visual.row !== entity.row || visual.col !== entity.col) {
          visual.row = entity.row;
          visual.col = entity.col;
          this.positionMachineVisual(visual, true);
        }
        this.applyMachineState(visual, entity, now, storageFull);
      }
    }

    for (const [id, visual] of this.machineVisuals.entries()) {
      if (!activeIds.has(id)) {
        this.destroyMachineVisual(visual);
        this.machineVisuals.delete(id);
      }
    }

    if (state.pendingFeedback.length > 0) {
      const toSpawn = state.pendingFeedback.filter((item) => !this.spawnedFeedbackIds.has(item.id));
      for (const item of toSpawn) {
        this.spawnedFeedbackIds.add(item.id);
        this.spawnFloatingText(item.row, item.col, item.text, item.color);
      }
      for (const item of toSpawn) {
        useGameStore.getState().consumeFeedback(item.id);
      }
      if (this.spawnedFeedbackIds.size > 120) {
        this.spawnedFeedbackIds.clear();
      }
    }
  }

  private createMachineVisual(entity: MachineEntity): MachineVisual {
    const isRecycler = entity.type === 'recycler';
    const texKey = isRecycler
      ? TEXTURE_KEYS.recycler
      : entity.type === 'cad_workstation'
        ? TEXTURE_KEYS.cadWorkstation
        : TEXTURE_KEYS.printer;
    const pickupKey = getPickupTextureKey(entity);
    const originY = isRecycler ? 80 / 112 : 92 / 124;

    const baseScale = this.gridScale / TEX_SCALE;
    const sprite = this.add.image(0, 0, texKey);
    sprite.setOrigin(0.5, originY);
    sprite.setScale(baseScale);
    sprite.setDepth(entity.row + entity.col);

    // Tall machine body stays non-interactive so it never steals clicks from back tiles!

    const statusDot = this.add.graphics();
    statusDot.setDepth(115 + entity.row + entity.col);

    const levelBadgeBg = this.add.graphics();
    levelBadgeBg.setDepth(106 + entity.row + entity.col);
    levelBadgeBg.setVisible(false);

    const levelBadgeText = this.add.text(0, 0, '', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: '800',
      color: '#f8fafc',
    });
    levelBadgeText.setOrigin(0.5, 0.5);
    levelBadgeText.setScale(0.5 * this.gridScale);
    levelBadgeText.setDepth(107 + entity.row + entity.col);
    levelBadgeText.setVisible(false);

    const barBg = this.add.graphics();
    barBg.setDepth(110 + entity.row + entity.col);
    barBg.setVisible(false);

    const barFill = this.add.graphics();
    barFill.setDepth(111 + entity.row + entity.col);
    barFill.setVisible(false);

    const barText = this.add.text(0, 0, '', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#f8fafc',
      stroke: '#0f172a',
      strokeThickness: 6,
    });
    barText.setOrigin(0.5, 1);
    barText.setScale(0.55 * this.gridScale);
    barText.setDepth(112 + entity.row + entity.col);
    barText.setVisible(false);

    const spaghettiGfx = this.add.graphics();
    spaghettiGfx.setDepth(108 + entity.row + entity.col);
    spaghettiGfx.setVisible(false);

    const workingGfx = this.add.graphics();
    workingGfx.setDepth(109 + entity.row + entity.col);
    workingGfx.setVisible(false);

    const pickupGlow = this.add.ellipse(
      0,
      0,
      48 * this.gridScale,
      48 * this.gridScale,
      isRecycler ? 0x22d3ee : 0xfbbf24,
      0.28,
    );
    pickupGlow.setDepth(999 + entity.row + entity.col);
    pickupGlow.setVisible(false);

    const failBubbleRing = this.add.graphics();
    failBubbleRing.setDepth(1000 + entity.row + entity.col);
    failBubbleRing.setVisible(false);

    // Floating pickup icon: ALWAYS directly interactive with high depth (1000 + r + c) and padded hit area!
    const pickup = this.add.image(0, 0, pickupKey);
    pickup.setOrigin(0.5, 0.5);
    pickup.setDepth(1000 + entity.row + entity.col);
    pickup.setVisible(false);

    const failXBadge = this.add.graphics();
    failXBadge.setDepth(1001 + entity.row + entity.col);
    failXBadge.setVisible(false);
    // Generous circular hit area in oversampled SVG texture coordinates (64x64 * TEX_SCALE)
    pickup.setInteractive(
      new Phaser.Geom.Circle(32 * TEX_SCALE, 32 * TEX_SCALE, 34 * TEX_SCALE),
      Phaser.Geom.Circle.Contains,
    );
    if (pickup.input) {
      pickup.input.cursor = 'pointer';
    }
    pickup.on('pointerdown', (
      pointer: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      if (this.getActiveTouchPointers()) {
        this.startOrUpdatePinch();
        return;
      }
      if (this.isPinching || Date.now() < this.pinchCooldownUntil) {
        this.cancelActivePointerGesture();
        return;
      }
      this.suppressedPointerIds.delete(pointer.id);
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.pointerGestureMode = 'sweep';
      this.beginSweep(pointer.x, pointer.y, worldPt.x, worldPt.y);
      this.onPickupPressed(entity.id);
    });

    const fullTag = this.add.text(0, 0, 'FULL', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: '800',
      color: '#fef2f2',
      backgroundColor: '#dc2626',
      padding: { x: 8, y: 2 },
    });
    fullTag.setOrigin(0.5, 1);
    fullTag.setScale(0.5 * this.gridScale);
    fullTag.setDepth(1002 + entity.row + entity.col);
    fullTag.setVisible(false);

    const visual: MachineVisual = {
      id: entity.id,
      type: entity.type,
      row: entity.row,
      col: entity.col,
      level: entity.level ?? 1,
      sprite,
      statusDot,
      levelBadgeBg,
      levelBadgeText,
      fullTag,
      barBg,
      barFill,
      barText,
      pickup,
      pickupGlow,
      failBubbleRing,
      failXBadge,
      spaghettiGfx,
      workingGfx,
      lastSmokeAt: 0,
      currentPickupTex: pickupKey,
      humTween: null,
      bobTween: null,
      glowTween: null,
      idleDotTween: null,
      lastStatus: 'idle',
      baseScale,
    };

    this.positionMachineVisual(visual, true);
    return visual;
  }

  private drawLevelBadge(v: MachineVisual): void {
    v.levelBadgeBg.clear();
    if ((v.type !== 'printer' && v.type !== 'cad_workstation') || v.level < 2) {
      v.levelBadgeBg.setVisible(false);
      v.levelBadgeText.setVisible(false);
      return;
    }
    const s = this.gridScale;
    const pos = this.isoToScreen(v.row, v.col);
    const bx = pos.x + 28 * s;
    const by = pos.y + 8 * s;
    const isCad = v.type === 'cad_workstation';
    const isMax = isCad ? v.level >= MAX_CAD_STATION_LEVEL : v.level >= MAX_MACHINE_LEVEL;
    const bgHex = isCad ? (isMax ? 0x06b6d4 : 0x0e7490) : isMax ? 0xf59e0b : 0xc2410c;
    const borderHex = isCad ? (isMax ? 0xa5f3fc : 0x67e8f9) : isMax ? 0xfef08a : 0xfdba74;
    const w = 28 * s;
    const h = 15 * s;
    const radius = Math.max(1.5, 4 * s);

    v.levelBadgeBg.fillStyle(bgHex, 0.96);
    v.levelBadgeBg.fillRoundedRect(bx - w * 0.5, by - h * 0.5, w, h, radius);
    v.levelBadgeBg.lineStyle(Math.max(0.8, 1.2 * s), borderHex, 0.95);
    v.levelBadgeBg.strokeRoundedRect(bx - w * 0.5, by - h * 0.5, w, h, radius);
    v.levelBadgeBg.setVisible(true);

    v.levelBadgeText.setPosition(bx, by);
    v.levelBadgeText.setScale(0.5 * s);
    v.levelBadgeText.setText(`Lv.${v.level}`);
    v.levelBadgeText.setColor(isMax ? '#0f172a' : '#f8fafc');
    v.levelBadgeText.setVisible(true);
  }

  private drawStatusDot(v: MachineVisual, isFailed: boolean): void {
    const s = this.gridScale;
    const pos = this.isoToScreen(v.row, v.col);
    const headOffsetY = (v.type === 'recycler' ? 78 : 90) * s;
    const dotY = pos.y - headOffsetY + 2 * s;
    const dotColor = isFailed
      ? 0xef4444
      : v.type === 'recycler'
        ? 0x2dd4bf
        : v.type === 'cad_workstation'
          ? 0x22d3ee
          : 0xfb923c;
    const bgR = (isFailed ? 8 : 7.5) * s;
    const fgR = (isFailed ? 5.2 : 4.8) * s;

    v.statusDot.clear();
    v.statusDot.fillStyle(0x0f172a, isFailed ? 0.85 : 0.75);
    v.statusDot.fillCircle(pos.x, dotY, bgR);
    v.statusDot.fillStyle(dotColor, 1);
    v.statusDot.fillCircle(pos.x, dotY, fgR);
  }

  private updateVisualDepths(v: MachineVisual): void {
    const d = v.row + v.col;
    v.sprite.setDepth(d);
    v.levelBadgeBg.setDepth(106 + d);
    v.levelBadgeText.setDepth(107 + d);
    v.barBg.setDepth(110 + d);
    v.barFill.setDepth(111 + d);
    v.barText.setDepth(112 + d);
    v.statusDot.setDepth(115 + d);
    v.spaghettiGfx.setDepth(108 + d);
    v.workingGfx.setDepth(109 + d);
    v.pickupGlow.setDepth(999 + d);
    v.failBubbleRing.setDepth(1000 + d);
    v.pickup.setDepth(1000 + d);
    v.failXBadge.setDepth(1001 + d);
    v.fullTag.setDepth(1002 + d);
  }

  private positionMachineVisual(visual: MachineVisual, animateDropIn: boolean): void {
    const pos = this.isoToScreen(visual.row, visual.col);
    const baseScale = this.gridScale / TEX_SCALE;
    visual.baseScale = baseScale;

    this.updateVisualDepths(visual);
    visual.sprite.setPosition(pos.x, pos.y);
    visual.sprite.setScale(baseScale);

    if (animateDropIn) {
      visual.sprite.y = pos.y - 24 * this.gridScale;
      visual.sprite.setScale(baseScale * 0.82);
      this.tweens.add({
        targets: visual.sprite,
        y: pos.y,
        scaleX: baseScale,
        scaleY: baseScale,
        duration: 280,
        ease: 'Back.easeOut',
      });
    }

    const headOffsetY = (visual.type === 'recycler' ? 78 : 90) * this.gridScale;
    const pickupY = pos.y - headOffsetY - 14 * this.gridScale;
    visual.pickup.setPosition(pos.x, pickupY);
    visual.pickup.setScale((0.78 * this.gridScale) / TEX_SCALE);
    visual.pickupGlow.setPosition(pos.x, pickupY);
    visual.pickupGlow.setSize(48 * this.gridScale, 48 * this.gridScale);
    visual.failBubbleRing.setPosition(pos.x, pickupY);
    visual.failXBadge.setPosition(pos.x, pickupY);
    visual.spaghettiGfx.setPosition(pos.x, pos.y - 26 * this.gridScale);
    visual.fullTag.setPosition(pos.x, pickupY - 22 * this.gridScale);
    visual.fullTag.setScale(0.5 * this.gridScale);

    if (visual.bobTween) {
      visual.bobTween.stop();
      const targets =
        visual.lastStatus === 'failed'
          ? [visual.pickup, visual.pickupGlow, visual.failBubbleRing, visual.failXBadge]
          : [visual.pickup, visual.pickupGlow];
      visual.bobTween = this.tweens.add({
        targets,
        y: pickupY - 10 * this.gridScale,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.drawStatusDot(visual, visual.lastStatus === 'failed');

    visual.barText.setPosition(pos.x, pos.y - headOffsetY - 8.5 * this.gridScale);
    visual.barText.setScale(0.55 * this.gridScale);

    this.drawLevelBadge(visual);
  }

  private destroyMachineVisual(v: MachineVisual): void {
    v.humTween?.stop();
    v.bobTween?.stop();
    v.glowTween?.stop();
    v.idleDotTween?.stop();
    v.sprite.destroy();
    v.statusDot.destroy();
    v.levelBadgeBg.destroy();
    v.levelBadgeText.destroy();
    v.fullTag.destroy();
    v.barBg.destroy();
    v.barFill.destroy();
    v.barText.destroy();
    v.pickup.destroy();
    v.pickupGlow.destroy();
    v.failBubbleRing.destroy();
    v.failXBadge.destroy();
    v.spaghettiGfx.destroy();
    v.workingGfx.destroy();
  }

  private popMachineBounce(id: string, strength = 1.09): void {
    const v = this.machineVisuals.get(id);
    if (!v) return;
    this.tweens.add({
      targets: v.sprite,
      scaleX: v.baseScale * strength,
      scaleY: v.baseScale * (2 - strength),
      duration: 85,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private stopStateTweens(v: MachineVisual): void {
    v.humTween?.stop();
    v.humTween = null;
    v.bobTween?.stop();
    v.bobTween = null;
    v.glowTween?.stop();
    v.glowTween = null;
    v.idleDotTween?.stop();
    v.idleDotTween = null;
    v.sprite.clearTint();
    v.sprite.setScale(v.baseScale);
  }

  private drawFailedMarkers(v: MachineVisual, entity: MachineEntity): void {
    const s = this.gridScale;
    const r = 24 * s;
    v.failBubbleRing.clear();
    v.failBubbleRing.lineStyle(Math.max(1.2, 2.4 * s), 0xef4444, 0.96);
    v.failBubbleRing.strokeCircle(0, 0, r);

    const xSize = 10 * s;
    v.failXBadge.clear();
    v.failXBadge.lineStyle(Math.max(2, 4.2 * s), 0x0f172a, 0.92);
    v.failXBadge.beginPath();
    v.failXBadge.moveTo(-xSize, -xSize);
    v.failXBadge.lineTo(xSize, xSize);
    v.failXBadge.moveTo(xSize, -xSize);
    v.failXBadge.lineTo(-xSize, xSize);
    v.failXBadge.strokePath();

    v.failXBadge.lineStyle(Math.max(1.2, 2.6 * s), 0xef4444, 1);
    v.failXBadge.beginPath();
    v.failXBadge.moveTo(-xSize, -xSize);
    v.failXBadge.lineTo(xSize, xSize);
    v.failXBadge.moveTo(xSize, -xSize);
    v.failXBadge.lineTo(-xSize, xSize);
    v.failXBadge.strokePath();

    v.spaghettiGfx.clear();
    if (entity.type === 'printer') {
      const matColor = entity.job?.material === 'petg' ? 0xc084fc : 0x38bdf8;
      v.spaghettiGfx.lineStyle(Math.max(1.2, 2.2 * s), matColor, 0.92);
      v.spaghettiGfx.beginPath();
      v.spaghettiGfx.moveTo(-14 * s, 2 * s);
      v.spaghettiGfx.lineTo(-6 * s, -6 * s);
      v.spaghettiGfx.lineTo(1 * s, 4 * s);
      v.spaghettiGfx.lineTo(9 * s, -5 * s);
      v.spaghettiGfx.lineTo(14 * s, 3 * s);
      v.spaghettiGfx.lineTo(5 * s, 7 * s);
      v.spaghettiGfx.lineTo(-8 * s, 5 * s);
      v.spaghettiGfx.lineTo(-3 * s, -2 * s);
      v.spaghettiGfx.lineTo(7 * s, 1 * s);
      v.spaghettiGfx.strokePath();
    }
  }

  private spawnSmokePuff(row: number, col: number): void {
    const pos = this.isoToScreen(row, col);
    const startX = pos.x + (Math.random() * 10 - 5) * this.gridScale;
    const startY = pos.y - 68 * this.gridScale;
    const puff = this.add.circle(startX, startY, 5.5 * Math.max(0.8, this.gridScale), 0x475569, 0.72);
    puff.setDepth(1010 + row + col);
    this.tweens.add({
      targets: puff,
      x: startX + (Math.random() * 14 - 7) * this.gridScale,
      y: startY - 26 * this.gridScale,
      scale: { from: 0.7, to: 1.75 },
      alpha: { from: 0.75, to: 0 },
      duration: 780,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  private applyMachineState(
    v: MachineVisual,
    entity: MachineEntity,
    now: number,
    storageFull: boolean,
  ): void {
    const nextLevel = entity.type === 'printer' ? (entity.level ?? 1) : 1;
    if (v.level !== nextLevel) {
      v.level = nextLevel;
      this.drawLevelBadge(v);
      this.popMachineBounce(v.id, 1.13);
      this.spawnBurst(v.row, v.col, 0xfbbf24);
    }

    // Keep pickup sprite texture & glow tint matched to PLA vs PETG, product type, or failed red ring
    const desiredTex = getPickupTextureKey(entity);
    const status: MachineStatus = !entity.job
      ? 'idle'
      : !isJobComplete(entity.job, now)
        ? 'working'
        : entity.job.outcome === 'failed'
          ? 'failed'
          : 'ready';
    const isFailed = status === 'failed';
    if (v.currentPickupTex !== desiredTex || v.lastStatus !== status) {
      v.currentPickupTex = desiredTex;
      v.pickup.setTexture(desiredTex);
      if (isFailed) {
        v.pickupGlow.setFillStyle(0xef4444, 0.28);
      } else {
        const glowHex =
          desiredTex === TEXTURE_KEYS.spoolPetg
            ? 0xc084fc
            : desiredTex === TEXTURE_KEYS.spool
              ? 0x22d3ee
              : desiredTex === TEXTURE_KEYS.cableClip
                ? 0x38bdf8
                : desiredTex === TEXTURE_KEYS.miniPlanter
                  ? 0x34d399
                  : desiredTex === TEXTURE_KEYS.phoneStand
                    ? 0x818cf8
                    : desiredTex === TEXTURE_KEYS.droneFrame
                      ? 0xfb7185
                      : 0xfbbf24;
        v.pickupGlow.setFillStyle(glowHex, 0.34);
      }
    }

    const pos = this.isoToScreen(entity.row, entity.col);
    const headOffsetY = (entity.type === 'recycler' ? 78 : 90) * this.gridScale;

    if (status !== v.lastStatus) {
      this.stopStateTweens(v);
      v.lastStatus = status;

      if (status === 'idle') {
        v.barBg.setVisible(false);
        v.barFill.setVisible(false);
        v.barText.setVisible(false);
        v.pickup.setVisible(false);
        v.pickupGlow.setVisible(false);
        v.failBubbleRing.setVisible(false);
        v.failXBadge.setVisible(false);
        v.spaghettiGfx.setVisible(false);
        v.workingGfx.setVisible(false);
        v.fullTag.setVisible(false);
        v.pickup.setAlpha(1);
        v.pickup.clearTint();
        this.drawStatusDot(v, false);
        v.statusDot.setVisible(true);
        v.statusDot.setAlpha(1);
        v.idleDotTween = this.tweens.add({
          targets: v.statusDot,
          alpha: { from: 0.45, to: 1 },
          duration: 850,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (status === 'working') {
        v.statusDot.setVisible(false);
        v.pickup.setVisible(false);
        v.pickupGlow.setVisible(false);
        v.failBubbleRing.setVisible(false);
        v.failXBadge.setVisible(false);
        v.spaghettiGfx.setVisible(false);
        v.workingGfx.setVisible(true);
        v.fullTag.setVisible(false);
        v.pickup.setAlpha(1);
        v.pickup.clearTint();
        v.barBg.setVisible(true);
        v.barFill.setVisible(true);
        v.barText.setVisible(true);

        v.humTween = this.tweens.add({
          targets: v.sprite,
          scaleY: v.baseScale * 1.02,
          scaleX: v.baseScale * 0.985,
          duration: 210,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (status === 'failed') {
        v.barBg.setVisible(false);
        v.barFill.setVisible(false);
        v.barText.setVisible(false);
        v.workingGfx.setVisible(false);
        v.fullTag.setVisible(false);

        const basePickupY = pos.y - headOffsetY - 14 * this.gridScale;
        v.pickup.setPosition(pos.x, basePickupY);
        v.pickup.setAlpha(0.55);
        v.pickup.setTint(0xfca5a5);
        v.pickup.setVisible(true);

        v.pickupGlow.setPosition(pos.x, basePickupY);
        v.pickupGlow.setVisible(true);

        this.drawFailedMarkers(v, entity);
        v.failBubbleRing.setPosition(pos.x, basePickupY);
        v.failBubbleRing.setVisible(true);
        v.failXBadge.setPosition(pos.x, basePickupY);
        v.failXBadge.setVisible(true);

        if (entity.type === 'printer') {
          v.spaghettiGfx.setPosition(pos.x, pos.y - 26 * this.gridScale);
          v.spaghettiGfx.setVisible(true);
          v.statusDot.setVisible(false);
        } else {
          v.spaghettiGfx.setVisible(false);
          v.sprite.setTint(0xfca5a5);
          this.drawStatusDot(v, true);
          v.statusDot.setVisible(true);
          v.statusDot.setAlpha(1);
          v.lastSmokeAt = 0;
        }

        v.bobTween = this.tweens.add({
          targets: [v.pickup, v.pickupGlow, v.failBubbleRing, v.failXBadge],
          y: basePickupY - 7 * this.gridScale,
          duration: 520,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        v.glowTween = this.tweens.add({
          targets: v.pickupGlow,
          scale: { from: 0.9, to: 1.28 },
          alpha: { from: 0.22, to: 0.52 },
          duration: 520,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else {
        v.statusDot.setVisible(false);
        v.barBg.setVisible(false);
        v.barFill.setVisible(false);
        v.barText.setVisible(false);
        v.failBubbleRing.setVisible(false);
        v.failXBadge.setVisible(false);
        v.spaghettiGfx.setVisible(false);
        v.workingGfx.setVisible(false);
        v.pickup.setAlpha(1);
        v.pickup.clearTint();
        v.pickup.setVisible(true);
        v.pickupGlow.setVisible(true);

        const basePickupY = pos.y - headOffsetY - 14 * this.gridScale;
        v.pickup.setPosition(pos.x, basePickupY);
        v.pickupGlow.setPosition(pos.x, basePickupY);

        v.bobTween = this.tweens.add({
          targets: [v.pickup, v.pickupGlow],
          y: basePickupY - 10 * this.gridScale,
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        v.glowTween = this.tweens.add({
          targets: v.pickupGlow,
          scale: { from: 0.85, to: 1.2 },
          alpha: { from: 0.18, to: 0.44 },
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    if (status === 'failed' && entity.type === 'recycler' && now - v.lastSmokeAt >= 700) {
      v.lastSmokeAt = now;
      this.spawnSmokePuff(entity.row, entity.col);
    }

    const barnState = useGameStore.getState();
    const usedNow = getUsedStorage(barnState.filament, barnState.finishedInventory);
    const pendingYield = entity.job ? 1 : 0;
    const isBlockedFull =
      entity.type !== 'cad_workstation' &&
      status === 'ready' &&
      (storageFull || usedNow + pendingYield > barnState.maxStorage);
    v.fullTag.setVisible(isBlockedFull);
    if (isBlockedFull) {
      v.fullTag.setPosition(pos.x, v.pickup.y - 22 * this.gridScale);
    }

    if (status === 'working' && entity.job) {
      const s = this.gridScale;
      const progress = getJobProgress(entity.job, now);
      const remaining = getJobRemainingMs(entity.job, now);
      const barW = 56 * s;
      const barH = 9 * s;
      const pad = 1.5 * s;
      const outerR = Math.max(1.5, 4 * s);
      const innerR = Math.max(1, 3 * s);
      const bx = pos.x - barW * 0.5;
      const by = pos.y - headOffsetY - barH * 0.5;
      const mat: FilamentMaterial = entity.job.material === 'petg' ? 'petg' : 'pla';
      const fillHex =
        entity.type === 'recycler'
          ? mat === 'petg'
            ? 0xa855f7
            : 0x14b8a6
          : mat === 'petg'
            ? 0xf59e0b
            : 0xf97316;

      v.barBg.clear();
      v.barBg.fillStyle(0x0f172a, 0.92);
      v.barBg.fillRoundedRect(bx - pad, by - pad, barW + pad * 2, barH + pad * 2, outerR);
      v.barBg.lineStyle(Math.max(0.75, 1 * s), mat === 'petg' ? 0xc084fc : 0x475569, 0.9);
      v.barBg.strokeRoundedRect(bx - pad, by - pad, barW + pad * 2, barH + pad * 2, outerR);

      v.barFill.clear();
      v.barFill.fillStyle(fillHex, 1);
      v.barFill.fillRoundedRect(bx, by, Math.max(2 * s, barW * progress), barH, innerR);

      v.barText.setPosition(pos.x, by - 4 * s);
      v.barText.setScale(0.55 * s);
      v.barText.setText(formatDurationCompact(remaining));

      this.drawWorkingAnimation(v, entity, now);
    }
  }

  private drawWorkingAnimation(v: MachineVisual, entity: MachineEntity, now: number): void {
    const s = this.gridScale;
    const pos = this.isoToScreen(entity.row, entity.col);
    const mat: FilamentMaterial = entity.job?.material === 'petg' ? 'petg' : 'pla';
    const phase = (entity.row * 3 + entity.col * 7) * 0.65;
    const gfx = v.workingGfx;
    gfx.clear();

    if (entity.type === 'printer') {
      // Smooth oscillating nozzle carriage along the gantry rail + glowing hotend bead
      const sweep = Math.sin(now * 0.0085 + phase);
      const railY = pos.y - 45.5 * s;
      const headX = pos.x + sweep * 14 * s;
      const bedGlowY = pos.y - 19 * s;
      const filamentColor = mat === 'petg' ? 0xc084fc : 0x38bdf8;
      const ledPulse = 0.55 + 0.45 * Math.sin(now * 0.012 + phase);

      // Moving print-head carriage block
      gfx.fillStyle(0xf97316, 1);
      gfx.fillRoundedRect(headX - 5.5 * s, railY - 5 * s, 11 * s, 8.5 * s, Math.max(1, 2 * s));
      gfx.fillStyle(0x1e293b, 0.9);
      gfx.fillRect(headX - 3 * s, railY - 2.5 * s, 6 * s, 3 * s);
      // Glowing nozzle tip
      gfx.fillStyle(0xfbbf24, 0.95);
      gfx.fillTriangle(
        headX - 2.5 * s,
        railY + 3.5 * s,
        headX + 2.5 * s,
        railY + 3.5 * s,
        headX,
        railY + 8.5 * s,
      );
      // Molten bead glow on build plate
      gfx.fillStyle(filamentColor, 0.3 + 0.4 * ledPulse);
      gfx.fillCircle(headX * 0.65 + pos.x * 0.35, bedGlowY, 4.8 * s);
      gfx.fillStyle(0xfef9c3, 0.55 + 0.35 * ledPulse);
      gfx.fillCircle(headX * 0.65 + pos.x * 0.35, bedGlowY, 2.0 * s);
    } else if (entity.type === 'cad_workstation') {
      // Active CAD Workstation: animated cyan wireframe scanline across dual monitors + pulsing PC LED
      const scanT = (Math.sin(now * 0.0055 + phase) + 1) * 0.5;
      const ledPulse = 0.45 + 0.55 * Math.sin(now * 0.011 + phase);
      const scanYLeft = pos.y - (55 - scanT * 12) * s;
      const scanYRight = pos.y - (54 - scanT * 11) * s;

      gfx.lineStyle(Math.max(1, 1.5 * s), 0x67e8f9, 0.85);
      gfx.lineBetween(pos.x - 30 * s, scanYLeft, pos.x - 12 * s, scanYLeft + 9 * s);
      gfx.lineBetween(pos.x - 3 * s, scanYRight + 8 * s, pos.x + 13 * s, scanYRight);

      // Glowing cyan PC tower power LED & activity bar
      gfx.fillStyle(0x22d3ee, 0.4 + 0.6 * ledPulse);
      gfx.fillCircle(pos.x + 22 * s, pos.y - 30 * s, 2.4 * s);
    } else {
      // Active Extruder: spinning intake indicator ring + pulsing front status LED
      const accentHex = mat === 'petg' ? 0xc084fc : 0x2dd4bf;
      const hopperY = pos.y - 50 * s;
      const angle = now * 0.006 + phase;
      const ringR = 11 * s;
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.014 + phase);

      gfx.lineStyle(Math.max(1, 2.2 * s), accentHex, 0.85);
      gfx.beginPath();
      gfx.arc(pos.x, hopperY, ringR, angle, angle + Math.PI * 1.15, false);
      gfx.strokePath();

      gfx.lineStyle(Math.max(1, 1.8 * s), 0xf8fafc, 0.55);
      gfx.beginPath();
      gfx.arc(pos.x, hopperY, ringR * 0.62, -angle * 1.3, -angle * 1.3 + Math.PI * 0.8, false);
      gfx.strokePath();

      // Pulsing active front panel LED
      gfx.fillStyle(accentHex, 0.35 + 0.55 * pulse);
      gfx.fillCircle(pos.x - 19 * s, pos.y - 17 * s, 4.2 * s);
      gfx.fillStyle(0xf8fafc, 0.65 + 0.35 * pulse);
      gfx.fillCircle(pos.x - 19 * s, pos.y - 17 * s, 1.8 * s);
    }
  }

  private spawnFloatingText(row: number, col: number, text: string, color: string): void {
    const s = this.gridScale;
    const pos = this.isoToScreen(row, col);
    const startY = pos.y - 108 * s;
    const label = this.add.text(pos.x, startY, text, {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '28px',
      fontStyle: '800',
      color,
      stroke: '#0f172a',
      strokeThickness: 7,
    });
    label.setOrigin(0.5, 0.5);
    label.setScale(0.5 * s);
    label.setDepth(1200);

    this.tweens.add({
      targets: label,
      y: startY - 46 * s,
      alpha: { from: 1, to: 0 },
      scale: { from: 0.5 * s, to: 0.64 * s },
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private spawnBurst(row: number, col: number, tint: number): void {
    const pos = this.isoToScreen(row, col);
    const cy = pos.y - 46 * this.gridScale;
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const dist = (22 + Math.random() * 20) * this.gridScale;
      const spark = this.add.image(pos.x, cy, TEXTURE_KEYS.spark);
      spark.setTint(tint);
      spark.setScale(0.55 * this.gridScale);
      spark.setDepth(1150);
      this.tweens.add({
        targets: spark,
        x: pos.x + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist - 8,
        alpha: { from: 1, to: 0 },
        scale: 0.05,
        angle: 90,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  update(): void {
    if (this.isDestroyed) return;
    if (this.getActiveTouchPointers()) {
      this.startOrUpdatePinch();
    } else if (this.isPinching) {
      this.endPinch();
    }
    const now = Date.now();
    this.renderSweepTrail(now);
    const state = useGameStore.getState();
    this.renderTutorialTargetHighlight(now, state);
    // Roll any newly completed jobs once on frame transition
    for (let r = 0; r < GRID_ROWS; r++) {
      let resolved = false;
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = state.grid[r][c];
        if (cell?.job && cell.job.outcome === undefined && isJobComplete(cell.job, now)) {
          state.resolveCompletedJobs(now);
          resolved = true;
          break;
        }
      }
      if (resolved) break;
    }
    const latestState = useGameStore.getState();
    const storageFull =
      getUsedStorage(latestState.filament, latestState.finishedInventory) >= latestState.maxStorage;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const entity = latestState.grid[r][c];
        if (!entity) continue;
        const visual = this.machineVisuals.get(entity.id);
        if (visual) {
          this.applyMachineState(visual, entity, now, storageFull);
        }
      }
    }
  }

  private renderTutorialTargetHighlight(
    now: number,
    state: ReturnType<typeof useGameStore.getState>,
  ): void {
    if (!this.tutorialRingGfx) return;
    this.tutorialRingGfx.clear();
    if (state.tutorialDismissed || state.tutorialCompleted) return;
    const step = CORE_TUTORIAL_STEPS[state.tutorialStepIndex];
    if (!step) return;

    let targetType: MachineType | null = null;
    let color = 0x22d3ee;
    if (step.id === 'load_raw' || step.id === 'collect_spool') {
      targetType = 'recycler';
      color = 0x22d3ee;
    } else if (step.id === 'select_printer' || step.id === 'collect_print') {
      targetType = 'printer';
      color = 0xfbbf24;
    }
    if (!targetType) return;

    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0065);
    const s = this.gridScale;
    const hw = TILE_W * (0.48 + pulse * 0.06) * s;
    const hh = TILE_H * (0.48 + pulse * 0.06) * s;
    const alpha = 0.45 + pulse * 0.5;
    const lineW = Math.max(1.8, (2.6 + pulse * 1.4) * s);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = state.grid[r]?.[c];
        if (!cell || cell.type !== targetType) continue;
        const pos = this.isoToScreen(r, c);
        this.tutorialRingGfx.fillStyle(color, 0.1 + pulse * 0.12);
        this.tutorialRingGfx.lineStyle(lineW, color, alpha);
        this.tutorialRingGfx.beginPath();
        this.tutorialRingGfx.moveTo(pos.x, pos.y - hh);
        this.tutorialRingGfx.lineTo(pos.x + hw, pos.y);
        this.tutorialRingGfx.lineTo(pos.x, pos.y + hh);
        this.tutorialRingGfx.lineTo(pos.x - hw, pos.y);
        this.tutorialRingGfx.closePath();
        this.tutorialRingGfx.fillPath();
        this.tutorialRingGfx.strokePath();
      }
    }
  }

  private getMachineScreenAnchor(type: MachineType): TutorialAnchorRect | null {
    if (this.isDestroyed || !this.game?.canvas || !this.cameras?.main) return null;
    const state = useGameStore.getState();
    if (state.appPhase !== 'playing') return null;
    const now = Date.now();
    let best: MachineEntity | null = null;
    let bestScore = -1;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = state.grid[r]?.[c];
        if (!cell || cell.type !== type) continue;
        const ready = Boolean(cell.job && isJobComplete(cell.job, now));
        const working = Boolean(cell.job && !isJobComplete(cell.job, now));
        const score = ready ? 3 : !cell.job ? 2 : working ? 1 : 0;
        if (score > bestScore) {
          bestScore = score;
          best = cell;
        }
      }
    }
    if (!best) return null;

    const cam = this.cameras.main;
    const rect = this.game.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || this.scale.width <= 0 || this.scale.height <= 0) {
      return null;
    }
    const scaleX = rect.width / this.scale.width;
    const scaleY = rect.height / this.scale.height;

    const toClient = (wx: number, wy: number) => ({
      x: rect.left + ((wx - cam.scrollX - cam.width * 0.5) * cam.zoom + cam.width * 0.5) * scaleX,
      y: rect.top + ((wy - cam.scrollY - cam.height * 0.5) * cam.zoom + cam.height * 0.5) * scaleY,
    });

    const pos = this.isoToScreen(best.row, best.col);
    const bodyCenterWorldY = pos.y - (type === 'recycler' ? 38 : 44) * this.gridScale;
    const bodyCenter = toClient(pos.x, bodyCenterWorldY);
    const visual = this.machineVisuals.get(best.id);
    const isReady = Boolean(best.job && isJobComplete(best.job, now));
    const isWorking = Boolean(best.job && !isReady);
    const headOffsetY = (type === 'recycler' ? 78 : 90) * this.gridScale;
    const pickupWorldY = visual?.pickup.visible
      ? visual.pickup.y
      : pos.y - headOffsetY - 14 * this.gridScale;
    const pickupClient = toClient(pos.x, pickupWorldY);

    return {
      x: bodyCenter.x,
      y: bodyCenter.y,
      w: Math.max(46, 92 * this.gridScale * cam.zoom * scaleX),
      h: Math.max(46, 86 * this.gridScale * cam.zoom * scaleY),
      pickupY: pickupClient.y,
      isReady,
      isWorking,
    };
  }
}
