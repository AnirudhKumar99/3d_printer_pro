import Phaser from 'phaser';
import {
  GRID_COLS,
  GRID_ROWS,
  MAX_MACHINE_LEVEL,
  TILE_H,
  TILE_W,
  type MachineType,
} from '../config/gameConfig';
import {
  formatDurationCompact,
  getJobProgress,
  getJobRemainingMs,
  getMachineStatus,
  useGameStore,
  type MachineEntity,
  type MachineStatus,
} from '../store/gameStore';
import { generateProceduralTextures, TEX_SCALE, TEXTURE_KEYS } from './textures';

interface MachineVisual {
  id: string;
  type: MachineType;
  row: number;
  col: number;
  level: number;
  autoHopper: boolean;
  sprite: Phaser.GameObjects.Image;
  statusDot: Phaser.GameObjects.Graphics;
  autoBeacon: Phaser.GameObjects.Graphics;
  autoRing: Phaser.GameObjects.Ellipse;
  levelBadgeBg: Phaser.GameObjects.Graphics;
  levelBadgeText: Phaser.GameObjects.Text;
  fullTag: Phaser.GameObjects.Text;
  barBg: Phaser.GameObjects.Graphics;
  barFill: Phaser.GameObjects.Graphics;
  barText: Phaser.GameObjects.Text;
  pickup: Phaser.GameObjects.Image;
  pickupGlow: Phaser.GameObjects.Ellipse;
  humTween: Phaser.Tweens.Tween | null;
  bobTween: Phaser.Tweens.Tween | null;
  glowTween: Phaser.Tweens.Tween | null;
  idleDotTween: Phaser.Tweens.Tween | null;
  autoTween: Phaser.Tweens.Tween | null;
  lastStatus: MachineStatus;
  baseScale: number;
}

export class PrintFarmScene extends Phaser.Scene {
  private originX = 0;
  private originY = 0;
  private gridScale = 1;

  private backdrop!: Phaser.GameObjects.Graphics;
  private slabGraphics!: Phaser.GameObjects.Graphics;
  private floorTiles: Phaser.GameObjects.Image[][] = [];
  private highlightTiles: Phaser.GameObjects.Image[][] = [];
  private highlightPulseTween: Phaser.Tweens.Tween | null = null;
  private hoverDiamond!: Phaser.GameObjects.Graphics;
  private selectionDiamond!: Phaser.GameObjects.Graphics;

  private machineVisuals = new Map<string, MachineVisual>();
  private spawnedFeedbackIds = new Set<number>();
  private unsubscribeStore: (() => void) | null = null;
  private isDestroyed = false;
  private lastBuildMode: MachineType | 'move' | null = null;
  private hoveredTile: { row: number; col: number } | null = null;

  constructor() {
    super('PrintFarmScene');
  }

  create(): void {
    this.isDestroyed = false;
    generateProceduralTextures(this);

    this.backdrop = this.add.graphics().setDepth(-300);
    this.slabGraphics = this.add.graphics().setDepth(-200);
    this.selectionDiamond = this.add.graphics().setDepth(-45);
    this.hoverDiamond = this.add.graphics().setDepth(-40);

    this.createFloorGrid();
    this.computeLayout();
    this.drawBackdropAndSlab();
    this.layoutFloorGrid();

    // Sync initial store state
    this.syncFromStore();
    this.unsubscribeStore = useGameStore.subscribe(() => {
      this.syncFromStore();
    });

    // Pointer handlers for crisp isometric tile & machine picking
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coords = this.screenToIso(pointer.x, pointer.y);
      if (coords) {
        this.onTilePressed(coords.row, coords.col);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const coords = this.screenToIso(pointer.x, pointer.y);
      this.hoveredTile = coords;
      this.drawHoverHighlight();
    });

    this.input.on('pointerout', () => {
      this.hoveredTile = null;
      this.hoverDiamond.clear();
    });

    // Handle container resize cleanly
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
    this.computeLayout();
    this.drawBackdropAndSlab();
    this.layoutFloorGrid();
    this.machineVisuals.forEach((v) => this.positionMachineVisual(v, false));
    this.drawSelectionHighlight();
    this.drawHoverHighlight();
  }

  private computeLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const totalGridW = GRID_COLS * TILE_W;
    const totalGridH = GRID_ROWS * TILE_H;

    // Zoomed-out 16:9 landscape fit with room for Left Order Board, Right Inspector, Top & Bottom bars
    const maxW = w * 0.50;
    const maxH = h * 0.54;
    this.gridScale = Math.min(maxW / totalGridW, maxH / (totalGridH + 125));

    // Place grid centered vertically between the top HUD and bottom bar
    const visualSpanH = (GRID_ROWS - 1) * (TILE_H * this.gridScale);
    const desiredCenterY = h * 0.51;
    this.originX = w * 0.5;
    this.originY = desiredCenterY - visualSpanH * 0.5;
  }

  private isoToScreen(row: number, col: number): { x: number; y: number } {
    return {
      x: this.originX + (col - row) * (TILE_W * 0.5) * this.gridScale,
      y: this.originY + (col + row) * (TILE_H * 0.5) * this.gridScale,
    };
  }

  private screenToIso(x: number, y: number): { row: number; col: number } | null {
    const dx = (x - this.originX) / this.gridScale;
    const dy = (y - this.originY) / this.gridScale;
    const col = Math.floor((dx / (TILE_W * 0.5) + dy / (TILE_H * 0.5)) * 0.5 + 0.5);
    const row = Math.floor((dy / (TILE_H * 0.5) - dx / (TILE_W * 0.5)) * 0.5 + 0.5);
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
    this.backdrop.fillRect(0, 0, w, h);

    // Subtle geometric grid dots in the background
    this.backdrop.fillStyle(0x334155, 0.25);
    const step = 36;
    for (let gx = step / 2; gx < w; gx += step) {
      for (let gy = step / 2; gy < h; gy += step) {
        this.backdrop.fillRect(gx - 1, gy - 1, 2, 2);
      }
    }

    // Soft ambient radial highlight proportional to the isometric diorama
    const center = this.isoToScreen(2, 2);
    const dioramaW = GRID_COLS * TILE_W * this.gridScale;
    this.backdrop.fillStyle(0x38bdf8, 0.055);
    this.backdrop.fillCircle(center.x, center.y, dioramaW * 0.62);
    this.backdrop.fillStyle(0x0f172a, 0.16);
    this.backdrop.fillEllipse(
      center.x,
      center.y + TILE_H * 2.65 * this.gridScale,
      dioramaW * 0.96,
      dioramaW * 0.34,
    );

    // Draw raised 3D concrete garage slab skirt under the 5x5 diamond floor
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
    // Soft ground shadow beneath slab
    this.slabGraphics.fillStyle(0x020617, 0.42);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(leftCorner.x, leftCorner.y + thickness + 10);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness + 14);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness + 10);
    this.slabGraphics.lineTo(topCorner.x, topCorner.y + thickness + 8);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    // Left slab wall
    this.slabGraphics.fillStyle(0x64748b, 1);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(leftCorner.x, leftCorner.y);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.lineTo(leftCorner.x, leftCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    // Right slab wall (darker shaded side)
    this.slabGraphics.fillStyle(0x475569, 1);
    this.slabGraphics.beginPath();
    this.slabGraphics.moveTo(bottomCorner.x, bottomCorner.y);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y);
    this.slabGraphics.lineTo(rightCorner.x, rightCorner.y + thickness);
    this.slabGraphics.lineTo(bottomCorner.x, bottomCorner.y + thickness);
    this.slabGraphics.closePath();
    this.slabGraphics.fillPath();

    // Safety stripe accent along bottom slab rim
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
    this.highlightTiles = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const fRow: Phaser.GameObjects.Image[] = [];
      const hRow: Phaser.GameObjects.Image[] = [];
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.add.image(0, 0, TEXTURE_KEYS.floorTile);
        tile.setOrigin(0.5, 0.5);
        tile.setDepth(-100 + (r + c) * 0.01);
        fRow.push(tile);

        const hl = this.add.image(0, 0, TEXTURE_KEYS.floorHighlight);
        hl.setOrigin(0.5, 0.5);
        hl.setDepth(-50 + (r + c) * 0.01);
        hl.setVisible(false);
        hRow.push(hl);
      }
      this.floorTiles.push(fRow);
      this.highlightTiles.push(hRow);
    }

    this.highlightPulseTween = this.tweens.add({
      targets: this.highlightTiles.flat(),
      alpha: { from: 0.65, to: 1 },
      duration: 700,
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
        this.highlightTiles[r][c].setPosition(pos.x, pos.y).setScale(tileDrawScale);
      }
    }
  }

  private drawSelectionHighlight(): void {
    this.selectionDiamond.clear();
    const state = useGameStore.getState();
    const sel = state.movingMachineCoords ?? state.selectedMachineCoords;
    if (!sel) return;
    const pos = this.isoToScreen(sel.row, sel.col);
    const hw = TILE_W * 0.49 * this.gridScale;
    const hh = TILE_H * 0.49 * this.gridScale;
    const entity = state.grid[sel.row]?.[sel.col];
    const color = state.movingMachineCoords
      ? 0x38bdf8
      : entity?.type === 'recycler'
        ? 0x2dd4bf
        : 0xfb923c;

    this.selectionDiamond.fillStyle(color, 0.2);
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

    const showEmptyTargets = state.buildMode !== null || state.movingMachineCoords !== null;
    if (!showEmptyTargets && !cell) return;
    if (showEmptyTargets && cell) return;

    const pos = this.isoToScreen(row, col);
    const hw = TILE_W * 0.48 * this.gridScale;
    const hh = TILE_H * 0.48 * this.gridScale;
    const color = state.movingMachineCoords ? 0xbae6fd : state.buildMode ? 0xecfdf5 : 0x38bdf8;

    this.hoverDiamond.lineStyle(2, color, 0.85);
    this.hoverDiamond.beginPath();
    this.hoverDiamond.moveTo(pos.x, pos.y - hh);
    this.hoverDiamond.lineTo(pos.x + hw, pos.y);
    this.hoverDiamond.lineTo(pos.x, pos.y + hh);
    this.hoverDiamond.lineTo(pos.x - hw, pos.y);
    this.hoverDiamond.closePath();
    this.hoverDiamond.strokePath();
  }

  private onTilePressed(row: number, col: number): void {
    const result = useGameStore.getState().handleTileTap(row, col);
    const cell = useGameStore.getState().grid[row][col];

    if (result.action === 'collected' && cell) {
      this.spawnBurst(row, col, cell.type === 'recycler' ? 0x38bdf8 : 0xfbbf24);
      this.popMachineBounce(cell.id);
    } else if (result.action === 'storage_full' && cell) {
      this.popMachineBounce(cell.id, 1.07);
    } else if (result.action === 'started_recycle' && cell) {
      this.popMachineBounce(cell.id);
    } else if (result.action === 'placed' && cell) {
      this.spawnBurst(row, col, 0x34d399);
    } else if (result.action === 'moved' && cell) {
      this.spawnBurst(row, col, 0x38bdf8);
    } else if (result.action === 'selected_machine' && cell) {
      this.popMachineBounce(cell.id);
    } else if (result.action === 'busy' && cell) {
      this.popMachineBounce(cell.id, 1.05);
    }
  }

  private syncFromStore(): void {
    if (this.isDestroyed || !this.sys || !this.add) return;
    const state = useGameStore.getState();

    // Update build-mode / move-mode empty tile highlights
    const isMoveMode = state.movingMachineCoords !== null;
    const showHighlights = state.buildMode !== null || isMoveMode;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const hl = this.highlightTiles[r][c];
        hl.setVisible(showHighlights && state.grid[r][c] === null);
        if (isMoveMode) {
          hl.setTint(0x38bdf8);
        } else {
          hl.clearTint();
        }
      }
    }
    const modeKey: MachineType | 'move' | null = state.movingMachineCoords
      ? 'move'
      : state.buildMode;
    if (this.lastBuildMode !== modeKey) {
      this.lastBuildMode = modeKey;
      this.drawHoverHighlight();
    }

    this.drawSelectionHighlight();

    // Reconcile machine sprites (including relocated row/col updates!)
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
        this.applyMachineState(visual, entity, now, state.filament >= state.maxFilament);
      }
    }

    // Remove deleted machines (e.g. after Reset)
    for (const [id, visual] of this.machineVisuals.entries()) {
      if (!activeIds.has(id)) {
        this.destroyMachineVisual(visual);
        this.machineVisuals.delete(id);
      }
    }

    // Drain any queued floating feedback texts without duplicate recursive spawns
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
    const texKey = isRecycler ? TEXTURE_KEYS.recycler : TEXTURE_KEYS.printer;
    const pickupKey = isRecycler ? TEXTURE_KEYS.spool : TEXTURE_KEYS.finishedPrint;
    const originY = isRecycler ? 80 / 112 : 92 / 124;

    const baseScale = this.gridScale / TEX_SCALE;
    const sprite = this.add.image(0, 0, texKey);
    sprite.setOrigin(0.5, originY);
    sprite.setScale(baseScale);
    sprite.setDepth(entity.row + entity.col);

    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', (
      _pointer: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      const current = this.machineVisuals.get(entity.id);
      if (current) this.onTilePressed(current.row, current.col);
    });

    const statusDot = this.add.graphics();
    statusDot.setDepth(115 + entity.row + entity.col);

    const autoRing = this.add.ellipse(0, 0, 14, 14, 0x22d3ee, 0.35);
    autoRing.setDepth(104 + entity.row + entity.col);
    autoRing.setVisible(false);

    const autoBeacon = this.add.graphics();
    autoBeacon.setDepth(105 + entity.row + entity.col);
    autoBeacon.setVisible(false);

    const levelBadgeBg = this.add.graphics();
    levelBadgeBg.setDepth(106 + entity.row + entity.col);
    levelBadgeBg.setVisible(false);

    const levelBadgeText = this.add.text(0, 0, '', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '9px',
      fontStyle: '800',
      color: '#f8fafc',
    });
    levelBadgeText.setOrigin(0.5, 0.5);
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
      fontSize: `${Math.max(10, Math.round(11 * Math.max(0.85, this.gridScale * 1.15)))}px`,
      fontStyle: 'bold',
      color: '#f8fafc',
      stroke: '#0f172a',
      strokeThickness: 3,
    });
    barText.setOrigin(0.5, 1);
    barText.setDepth(112 + entity.row + entity.col);
    barText.setVisible(false);

    const pickupGlow = this.add.ellipse(
      0,
      0,
      44 * this.gridScale,
      44 * this.gridScale,
      isRecycler ? 0x22d3ee : 0xfbbf24,
      0.24,
    );
    pickupGlow.setDepth(119 + entity.row + entity.col);
    pickupGlow.setVisible(false);

    const pickup = this.add.image(0, 0, pickupKey);
    pickup.setOrigin(0.5, 0.5);
    pickup.setDepth(120 + entity.row + entity.col);
    pickup.setVisible(false);
    pickup.setInteractive({ useHandCursor: true });
    pickup.on('pointerdown', (
      _pointer: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      const current = this.machineVisuals.get(entity.id);
      if (current) this.onTilePressed(current.row, current.col);
    });

    const fullTag = this.add.text(0, 0, 'FULL', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '9px',
      fontStyle: '800',
      color: '#fef2f2',
      backgroundColor: '#dc2626',
      padding: { x: 4, y: 1 },
    });
    fullTag.setOrigin(0.5, 1);
    fullTag.setDepth(122 + entity.row + entity.col);
    fullTag.setVisible(false);

    const visual: MachineVisual = {
      id: entity.id,
      type: entity.type,
      row: entity.row,
      col: entity.col,
      level: entity.level,
      autoHopper: entity.autoHopper,
      sprite,
      statusDot,
      autoBeacon,
      autoRing,
      levelBadgeBg,
      levelBadgeText,
      fullTag,
      barBg,
      barFill,
      barText,
      pickup,
      pickupGlow,
      humTween: null,
      bobTween: null,
      glowTween: null,
      idleDotTween: null,
      autoTween: null,
      lastStatus: 'idle',
      baseScale,
    };

    this.positionMachineVisual(visual, true);
    return visual;
  }

  private drawLevelBadge(v: MachineVisual): void {
    v.levelBadgeBg.clear();
    if (v.level < 2) {
      v.levelBadgeBg.setVisible(false);
      v.levelBadgeText.setVisible(false);
      return;
    }
    const pos = this.isoToScreen(v.row, v.col);
    const bx = pos.x + 28 * this.gridScale;
    const by = pos.y + 8 * this.gridScale;
    const isMax = v.level >= MAX_MACHINE_LEVEL;
    const bgHex = isMax ? 0xf59e0b : v.type === 'recycler' ? 0x0f766e : 0xc2410c;
    const borderHex = isMax ? 0xfef08a : v.type === 'recycler' ? 0x5eead4 : 0xfdba74;
    const w = 28;
    const h = 15;

    v.levelBadgeBg.fillStyle(bgHex, 0.96);
    v.levelBadgeBg.fillRoundedRect(bx - w * 0.5, by - h * 0.5, w, h, 4);
    v.levelBadgeBg.lineStyle(1.2, borderHex, 0.95);
    v.levelBadgeBg.strokeRoundedRect(bx - w * 0.5, by - h * 0.5, w, h, 4);
    v.levelBadgeBg.setVisible(true);

    v.levelBadgeText.setPosition(bx, by);
    v.levelBadgeText.setText(`Lv.${v.level}`);
    v.levelBadgeText.setColor(isMax ? '#0f172a' : '#f8fafc');
    v.levelBadgeText.setVisible(true);
  }

  private drawAutoBeacon(v: MachineVisual): void {
    v.autoBeacon.clear();
    if (v.type !== 'recycler' || !v.autoHopper) {
      v.autoBeacon.setVisible(false);
      v.autoRing.setVisible(false);
      v.autoTween?.stop();
      v.autoTween = null;
      return;
    }
    const pos = this.isoToScreen(v.row, v.col);
    const ax = pos.x - 28 * this.gridScale;
    const ay = pos.y + 6 * this.gridScale;

    v.autoRing.setPosition(ax, ay);
    v.autoRing.setVisible(true);
    v.autoBeacon.fillStyle(0x0f172a, 0.9);
    v.autoBeacon.fillCircle(ax, ay, 5.5);
    v.autoBeacon.fillStyle(0x22d3ee, 1);
    v.autoBeacon.fillCircle(ax, ay, 3.6);
    v.autoBeacon.setVisible(true);

    if (!v.autoTween) {
      v.autoTween = this.tweens.add({
        targets: v.autoRing,
        scale: { from: 0.7, to: 1.55 },
        alpha: { from: 0.6, to: 0.05 },
        duration: 1100,
        repeat: -1,
        ease: 'Sine.easeOut',
      });
    }
  }

  private updateVisualDepths(v: MachineVisual): void {
    const d = v.row + v.col;
    v.sprite.setDepth(d);
    v.autoRing.setDepth(104 + d);
    v.autoBeacon.setDepth(105 + d);
    v.levelBadgeBg.setDepth(106 + d);
    v.levelBadgeText.setDepth(107 + d);
    v.barBg.setDepth(110 + d);
    v.barFill.setDepth(111 + d);
    v.barText.setDepth(112 + d);
    v.statusDot.setDepth(115 + d);
    v.pickupGlow.setDepth(119 + d);
    v.pickup.setDepth(120 + d);
    v.fullTag.setDepth(122 + d);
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
    const pickupY = pos.y - headOffsetY - 12 * this.gridScale;
    visual.pickup.setPosition(pos.x, pickupY);
    visual.pickup.setScale((0.72 * this.gridScale) / TEX_SCALE);
    visual.pickupGlow.setPosition(pos.x, pickupY);
    visual.pickupGlow.setSize(46 * this.gridScale, 46 * this.gridScale);
    visual.fullTag.setPosition(pos.x, pickupY - 22 * this.gridScale);

    // Re-anchor bobbing tween when a ready machine is moved or resized
    if (visual.bobTween) {
      visual.bobTween.stop();
      visual.bobTween = this.tweens.add({
        targets: [visual.pickup, visual.pickupGlow],
        y: pickupY - 10 * this.gridScale,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    visual.statusDot.clear();
    const dotColor = visual.type === 'recycler' ? 0x2dd4bf : 0xfb923c;
    visual.statusDot.fillStyle(0x0f172a, 0.75);
    visual.statusDot.fillCircle(pos.x, pos.y - headOffsetY + 2, 7.5);
    visual.statusDot.fillStyle(dotColor, 1);
    visual.statusDot.fillCircle(pos.x, pos.y - headOffsetY + 2, 4.8);

    visual.barText.setPosition(pos.x, pos.y - headOffsetY - 10 * this.gridScale);
    visual.barText.setFontSize(
      `${Math.max(10, Math.round(11 * Math.max(0.85, this.gridScale * 1.15)))}px`,
    );

    this.drawLevelBadge(visual);
    this.drawAutoBeacon(visual);
  }

  private destroyMachineVisual(v: MachineVisual): void {
    v.humTween?.stop();
    v.bobTween?.stop();
    v.glowTween?.stop();
    v.idleDotTween?.stop();
    v.autoTween?.stop();
    v.sprite.destroy();
    v.statusDot.destroy();
    v.autoBeacon.destroy();
    v.autoRing.destroy();
    v.levelBadgeBg.destroy();
    v.levelBadgeText.destroy();
    v.fullTag.destroy();
    v.barBg.destroy();
    v.barFill.destroy();
    v.barText.destroy();
    v.pickup.destroy();
    v.pickupGlow.destroy();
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
    v.sprite.setScale(v.baseScale);
  }

  private applyMachineState(
    v: MachineVisual,
    entity: MachineEntity,
    now: number,
    storageFull: boolean,
  ): void {
    // Keep level badge & auto-hopper beacon synced
    if (v.level !== entity.level) {
      v.level = entity.level;
      this.drawLevelBadge(v);
      this.popMachineBounce(v.id, 1.13);
      this.spawnBurst(v.row, v.col, entity.type === 'recycler' ? 0x2dd4bf : 0xfbbf24);
    }
    if (v.autoHopper !== entity.autoHopper) {
      v.autoHopper = entity.autoHopper;
      this.drawAutoBeacon(v);
      this.spawnBurst(v.row, v.col, 0x22d3ee);
    }

    const status = getMachineStatus(entity, now);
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
        v.fullTag.setVisible(false);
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
        v.fullTag.setVisible(false);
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
      } else {
        v.statusDot.setVisible(false);
        v.barBg.setVisible(false);
        v.barFill.setVisible(false);
        v.barText.setVisible(false);
        v.pickup.setVisible(true);
        v.pickupGlow.setVisible(true);

        const basePickupY = pos.y - headOffsetY - 12 * this.gridScale;
        v.pickup.y = basePickupY;
        v.pickupGlow.y = basePickupY;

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
          alpha: { from: 0.18, to: 0.42 },
          duration: 620,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // Show crisp "FULL" tag when a ready recycler is blocked by storage capacity
    const isBlockedFull = status === 'ready' && entity.type === 'recycler' && storageFull;
    v.fullTag.setVisible(isBlockedFull);
    if (isBlockedFull) {
      v.fullTag.setPosition(pos.x, v.pickup.y - 20 * this.gridScale);
    }

    if (status === 'working' && entity.job) {
      const progress = getJobProgress(entity.job, now);
      const remaining = getJobRemainingMs(entity.job, now);
      const barW = Math.max(46, 56 * this.gridScale);
      const barH = Math.max(7, 9 * this.gridScale);
      const bx = pos.x - barW * 0.5;
      const by = pos.y - headOffsetY - barH * 0.5;
      const fillHex = entity.type === 'recycler' ? 0x14b8a6 : 0xf97316;

      v.barBg.clear();
      v.barBg.fillStyle(0x0f172a, 0.92);
      v.barBg.fillRoundedRect(bx - 1.5, by - 1.5, barW + 3, barH + 3, 4);
      v.barBg.lineStyle(1, 0x475569, 0.9);
      v.barBg.strokeRoundedRect(bx - 1.5, by - 1.5, barW + 3, barH + 3, 4);

      v.barFill.clear();
      v.barFill.fillStyle(fillHex, 1);
      v.barFill.fillRoundedRect(bx, by, Math.max(3, barW * progress), barH, 3);

      v.barText.setPosition(pos.x, by - 5);
      v.barText.setText(formatDurationCompact(remaining));
    }
  }

  private spawnFloatingText(row: number, col: number, text: string, color: string): void {
    const pos = this.isoToScreen(row, col);
    const startY = pos.y - 104 * this.gridScale;
    const label = this.add.text(pos.x, startY, text, {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: `${Math.max(15, Math.round(17 * Math.max(0.9, this.gridScale * 1.15)))}px`,
      fontStyle: '800',
      color,
      stroke: '#0f172a',
      strokeThickness: 4,
    });
    label.setOrigin(0.5, 0.5);
    label.setDepth(220);

    this.tweens.add({
      targets: label,
      y: startY - 46 * this.gridScale,
      alpha: { from: 1, to: 0 },
      scale: { from: 0.85, to: 1.1 },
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
      spark.setScale(0.45 * this.gridScale + 0.15);
      spark.setDepth(210);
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
    const now = Date.now();
    const state = useGameStore.getState();
    const storageFull = state.filament >= state.maxFilament;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const entity = state.grid[r][c];
        if (!entity) continue;
        const visual = this.machineVisuals.get(entity.id);
        if (visual) {
          this.applyMachineState(visual, entity, now, storageFull);
        }
      }
    }
  }
}
