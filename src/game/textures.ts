import type Phaser from 'phaser';

/** High-DPI texture oversampling factor for razor-sharp procedural geometry */
export const TEX_SCALE = 2;

export const TEXTURE_KEYS = {
  floorTile: 'floor_tile',
  floorHighlight: 'floor_tile_highlight',
  recycler: 'machine_recycler',
  printer: 'machine_printer',
  spool: 'icon_spool',
  spoolPetg: 'icon_spool_petg',
  bagPla: 'bag_pla',
  bagPetg: 'bag_petg',
  coin: 'icon_coin',
  gem: 'icon_gem',
  finishedPrint: 'icon_finished_print',
  cableClip: 'icon_cable_clip',
  miniPlanter: 'icon_mini_planter',
  phoneStand: 'icon_phone_stand',
  carMount: 'icon_car_mount',
  droneFrame: 'icon_drone_frame',
  clutterBoxes: 'clutter_boxes',
  clutterPallet: 'clutter_pallet',
  clutterBarrel: 'clutter_barrel',
  spark: 'fx_spark',
} as const;

type Pt = [number, number];

function fillPoly(
  g: Phaser.GameObjects.Graphics,
  pts: Pt[],
  color: number,
  alpha = 1,
): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(pts[0][0] * TEX_SCALE, pts[0][1] * TEX_SCALE);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i][0] * TEX_SCALE, pts[i][1] * TEX_SCALE);
  }
  g.closePath();
  g.fillPath();
}

function strokePoly(
  g: Phaser.GameObjects.Graphics,
  pts: Pt[],
  color: number,
  width = 1,
  alpha = 1,
): void {
  g.lineStyle(width * TEX_SCALE, color, alpha);
  g.beginPath();
  g.moveTo(pts[0][0] * TEX_SCALE, pts[0][1] * TEX_SCALE);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i][0] * TEX_SCALE, pts[i][1] * TEX_SCALE);
  }
  g.closePath();
  g.strokePath();
}

function drawLine(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: number,
  width = 1,
  alpha = 1,
): void {
  g.lineStyle(width * TEX_SCALE, color, alpha);
  g.beginPath();
  g.moveTo(x1 * TEX_SCALE, y1 * TEX_SCALE);
  g.lineTo(x2 * TEX_SCALE, y2 * TEX_SCALE);
  g.strokePath();
}

function bakeTexture(
  scene: Phaser.Scene,
  key: string,
  logicalW: number,
  logicalH: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, logicalW * TEX_SCALE, logicalH * TEX_SCALE);
  g.destroy();
}

function octPts(cx: number, cy: number, radius: number, dx = 0, dy = 0): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = ((22.5 + i * 45) * Math.PI) / 180;
    pts.push([cx + dx + Math.cos(angle) * radius, cy + dy + Math.sin(angle) * radius]);
  }
  return pts;
}

/**
 * Programmatically generates all low-poly isometric sprites at boot using
 * Phaser Graphics.generateTexture(). Matches src/assets/sprites/*.svg geometry.
 */
export function generateProceduralTextures(scene: Phaser.Scene): void {
  // 1. Floor Tile (128x64)
  bakeTexture(scene, TEXTURE_KEYS.floorTile, 128, 64, (g) => {
    fillPoly(g, [[64, 0], [128, 32], [64, 64], [0, 32]], 0x94a3b8);
    fillPoly(g, [[64, 0], [128, 32], [124, 32], [64, 2], [4, 32], [0, 32]], 0xf8fafc);
    fillPoly(g, [[64, 2], [124, 32], [64, 62], [4, 32]], 0xe2e8f0);
    fillPoly(g, [[64, 2], [64, 62], [4, 32]], 0xdde5ee);
    fillPoly(g, [[64, 2], [124, 32], [64, 62]], 0xe8eef5);
    strokePoly(g, [[64, 9], [110, 32], [64, 55], [18, 32]], 0xcbd5e1, 1.0, 0.9);
    drawLine(g, 64, 2, 4, 32, 0xf8fafc, 1.2, 0.9);
    drawLine(g, 64, 2, 124, 32, 0xf1f5f9, 1.0, 0.8);
    drawLine(g, 4, 32, 64, 62, 0xb6c4d4, 1.2, 0.9);
    drawLine(g, 124, 32, 64, 62, 0x94a3b8, 1.2, 0.9);
  });

  // 2. Build/Move Highlight Tile (128x64)
  bakeTexture(scene, TEXTURE_KEYS.floorHighlight, 128, 64, (g) => {
    fillPoly(g, [[64, 2], [124, 32], [64, 62], [4, 32]], 0x10b981, 0.42);
    strokePoly(g, [[64, 2], [124, 32], [64, 62], [4, 32]], 0x6ee7b7, 2.2, 0.95);
    fillPoly(g, [[64, 10], [108, 32], [64, 54], [20, 32]], 0x34d399, 0.28);
    strokePoly(g, [[64, 10], [108, 32], [64, 54], [20, 32]], 0xa7f3d0, 1.2, 0.7);
    drawLine(g, 56, 32, 72, 32, 0xecfdf5, 2.8, 0.95);
    drawLine(g, 64, 26, 64, 38, 0xecfdf5, 2.8, 0.95);
  });

  // 3. Filament Recycler Machine (128x112, ground diamond center at 64,80)
  bakeTexture(scene, TEXTURE_KEYS.recycler, 128, 112, (g) => {
    fillPoly(g, [[64, 60], [106, 81], [64, 102], [22, 81]], 0x0f172a, 0.22);
    fillPoly(g, [[26, 70], [64, 89], [64, 98], [26, 79]], 0x334155);
    fillPoly(g, [[64, 89], [102, 70], [102, 79], [64, 98]], 0x1e293b);
    fillPoly(g, [[64, 51], [102, 70], [64, 89], [26, 70]], 0x475569);
    fillPoly(g, [[30, 79], [38, 83], [38, 85], [30, 81]], 0x0f172a);
    fillPoly(g, [[90, 79], [98, 75], [98, 77], [90, 81]], 0x0f172a);
    fillPoly(g, [[60, 95], [68, 95], [68, 97], [60, 97]], 0x0f172a);
    fillPoly(g, [[31, 46], [64, 62], [64, 85], [31, 69]], 0x0d9488);
    fillPoly(g, [[64, 62], [97, 46], [97, 69], [64, 85]], 0x0f766e);
    fillPoly(g, [[31, 46], [64, 62], [48, 77]], 0x14b8a6);
    fillPoly(g, [[64, 62], [97, 46], [80, 77]], 0x115e59);
    fillPoly(g, [[24, 30], [64, 50], [64, 62], [31, 46]], 0x2dd4bf);
    fillPoly(g, [[64, 50], [104, 30], [97, 46], [64, 62]], 0x0f766e);
    fillPoly(g, [[64, 10], [104, 30], [64, 50], [24, 30]], 0x5eead4);
    fillPoly(g, [[64, 16], [92, 30], [64, 44], [36, 30]], 0x0f172a);
    fillPoly(g, [[64, 16], [92, 30], [80, 36], [64, 28]], 0x1e293b);
    fillPoly(g, [[64, 16], [36, 30], [48, 36], [64, 28]], 0x334155);
    drawLine(g, 52, 31, 64, 25, 0x475569, 1.8);
    drawLine(g, 58, 35, 70, 29, 0x64748b, 1.8);
    drawLine(g, 64, 38, 76, 32, 0x475569, 1.8);
    fillPoly(g, [[38, 56], [52, 63], [52, 71], [38, 64]], 0x0f172a);
    fillPoly(g, [[40, 58], [50, 63], [50, 66], [40, 61]], 0x34d399);
    fillPoly(g, [[40, 63], [46, 66], [46, 68], [40, 65]], 0x22d3ee);
    fillPoly(g, [[76, 65], [89, 59], [89, 68], [76, 74]], 0x1e293b);
    fillPoly(g, [[79, 67], [86, 64], [86, 70], [79, 73]], 0x06b6d4);
    fillPoly(g, [[80, 66], [85, 64], [85, 66], [80, 68]], 0x67e8f9);
    drawLine(g, 24, 30, 64, 50, 0x99f6e4, 1.2);
    drawLine(g, 64, 50, 104, 30, 0x2dd4bf, 1.2);
    drawLine(g, 64, 50, 64, 85, 0x5eead4, 0.9, 0.55);
    fillPoly(g, [[54, 65], [60, 68], [60, 76], [54, 73]], 0x99f6e4);
  });

  // 4. Basic 3D Printer (128x124, ground diamond center at 64,92)
  bakeTexture(scene, TEXTURE_KEYS.printer, 128, 124, (g) => {
    fillPoly(g, [[64, 70], [108, 92], [64, 114], [20, 92]], 0x0f172a, 0.22);
    fillPoly(g, [[26, 76], [64, 95], [64, 109], [26, 90]], 0x334155);
    fillPoly(g, [[64, 95], [102, 76], [102, 90], [64, 109]], 0x1e293b);
    fillPoly(g, [[64, 57], [102, 76], [64, 95], [26, 76]], 0x475569);
    fillPoly(g, [[26, 86], [64, 105], [64, 109], [26, 90]], 0xf97316);
    fillPoly(g, [[64, 105], [102, 86], [102, 90], [64, 109]], 0xc2410c);
    fillPoly(g, [[35, 83], [50, 90], [50, 97], [35, 90]], 0x0f172a);
    fillPoly(g, [[37, 85], [48, 90], [48, 93], [37, 88]], 0x38bdf8);
    fillPoly(g, [[76, 94], [82, 91], [82, 95], [76, 98]], 0xfb923c);
    fillPoly(g, [[64, 62], [91, 75], [64, 88], [37, 75]], 0x0f172a);
    fillPoly(g, [[64, 64], [88, 75], [64, 86], [40, 75]], 0x1e293b);
    drawLine(g, 52, 69, 76, 81, 0x334155, 0.9);
    drawLine(g, 76, 69, 52, 81, 0x334155, 0.9);
    fillPoly(g, [[64, 62], [68, 64], [64, 66], [60, 64]], 0xfb923c);
    fillPoly(g, [[64, 84], [68, 86], [64, 88], [60, 86]], 0xf97316);
    fillPoly(g, [[32, 24], [64, 8], [64, 15], [32, 31]], 0x475569);
    fillPoly(g, [[64, 8], [96, 24], [96, 31], [64, 15]], 0x334155);
    fillPoly(g, [[60, 12], [64, 14], [64, 60], [60, 58]], 0x1e293b);
    fillPoly(g, [[64, 14], [68, 12], [68, 58], [64, 60]], 0x0f172a);
    fillPoly(g, [[29, 25], [35, 28], [35, 76], [29, 73]], 0x475569);
    fillPoly(g, [[35, 28], [39, 26], [39, 74], [35, 76]], 0x1e293b);
    fillPoly(g, [[29, 32], [32, 34], [32, 68], [29, 66]], 0xf97316);
    fillPoly(g, [[89, 26], [93, 28], [93, 76], [89, 74]], 0x334155);
    fillPoly(g, [[93, 28], [99, 25], [99, 73], [93, 76]], 0x1e293b);
    fillPoly(g, [[96, 32], [99, 31], [99, 66], [96, 67]], 0xea580c);
    fillPoly(g, [[24, 49], [30, 46], [30, 51], [24, 54]], 0x334155);
    fillPoly(g, [[16, 46], [24, 42], [28, 49], [20, 53]], 0x0284c7);
    fillPoly(g, [[20, 53], [28, 49], [28, 57], [20, 61]], 0x06b6d4);
    fillPoly(g, [[16, 46], [20, 53], [20, 61], [16, 54]], 0x38bdf8);
    fillPoly(g, [[34, 44], [94, 44], [94, 49], [34, 49]], 0x94a3b8);
    fillPoly(g, [[34, 44], [94, 44], [94, 46], [34, 46]], 0xf1f5f9);
    fillPoly(g, [[55, 37], [64, 41], [64, 54], [55, 50]], 0xf97316);
    fillPoly(g, [[64, 41], [73, 37], [73, 50], [64, 54]], 0xc2410c);
    fillPoly(g, [[64, 32], [73, 37], [64, 41], [55, 37]], 0xfb923c);
    fillPoly(g, [[57, 42], [62, 44], [62, 48], [57, 46]], 0x1e293b);
    fillPoly(g, [[61, 52], [67, 52], [64, 60]], 0xfbbf24);
    fillPoly(g, [[64, 52], [67, 52], [64, 60]], 0xd97706);
    fillPoly(g, [[29, 25], [64, 8], [67, 10], [35, 28]], 0xfb923c);
    fillPoly(g, [[64, 8], [99, 25], [93, 28], [61, 10]], 0xf97316);
    drawLine(g, 29, 25, 64, 8, 0xfed7aa, 1.2);
    drawLine(g, 64, 8, 99, 25, 0xfdba74, 1.0);
    drawLine(g, 26, 76, 64, 95, 0x64748b, 1.0);
    drawLine(g, 64, 95, 102, 76, 0x475569, 1.0);
  });

  // 5. PLA Filament Spool Icon (64x64)
  bakeTexture(scene, TEXTURE_KEYS.spool, 64, 64, (g) => {
    fillPoly(g, [[32, 44], [54, 53], [32, 60], [10, 53]], 0x0f172a, 0.18);
    fillPoly(g, [[10, 42], [21, 51], [43, 51], [54, 42], [54, 46], [43, 55], [21, 55], [10, 46]], 0x1e293b);
    fillPoly(g, [[10, 42], [21, 33], [43, 33], [54, 42], [43, 51], [21, 51]], 0x475569);
    fillPoly(g, [[14, 24], [23, 31], [23, 45], [14, 38]], 0x38bdf8);
    fillPoly(g, [[23, 31], [41, 31], [41, 45], [23, 45]], 0x06b6d4);
    fillPoly(g, [[41, 31], [50, 24], [50, 38], [41, 45]], 0x0284c7);
    drawLine(g, 15, 29, 23, 35, 0xbae6fd, 1.0, 0.7);
    drawLine(g, 23, 35, 41, 35, 0x67e8f9, 1.0, 0.7);
    drawLine(g, 41, 35, 49, 29, 0x38bdf8, 1.0, 0.6);
    drawLine(g, 15, 34, 23, 40, 0x7dd3fc, 1.0, 0.7);
    drawLine(g, 23, 40, 41, 40, 0x22d3ee, 1.0, 0.7);
    drawLine(g, 41, 40, 49, 34, 0x0ea5e9, 1.0, 0.6);
    fillPoly(g, [[10, 21], [21, 30], [43, 30], [54, 21], [54, 25], [43, 34], [21, 34], [10, 25]], 0x334155);
    fillPoly(g, [[10, 21], [21, 12], [43, 12], [54, 21], [43, 30], [21, 30]], 0x64748b);
    fillPoly(g, [[23, 21], [28, 17], [36, 17], [41, 21], [36, 25], [28, 25]], 0x0f172a);
    fillPoly(g, [[26, 21], [29, 19], [35, 19], [38, 21], [35, 23], [29, 23]], 0x334155);
    drawLine(g, 10, 21, 21, 12, 0xcbd5e1, 1.1, 0.8);
    drawLine(g, 21, 12, 43, 12, 0xe2e8f0, 1.1, 0.8);
  });

  // 6. PETG Filament Spool Icon (amber/purple, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.spoolPetg, 64, 64, (g) => {
    fillPoly(g, [[32, 44], [54, 53], [32, 60], [10, 53]], 0x0f172a, 0.18);
    fillPoly(g, [[10, 42], [21, 51], [43, 51], [54, 42], [54, 46], [43, 55], [21, 55], [10, 46]], 0x1e293b);
    fillPoly(g, [[10, 42], [21, 33], [43, 33], [54, 42], [43, 51], [21, 51]], 0x475569);
    fillPoly(g, [[14, 24], [23, 31], [23, 45], [14, 38]], 0xc084fc);
    fillPoly(g, [[23, 31], [41, 31], [41, 45], [23, 45]], 0x9333ea);
    fillPoly(g, [[41, 31], [50, 24], [50, 38], [41, 45]], 0x6b21a8);
    drawLine(g, 15, 29, 23, 35, 0xfde68a, 1.1, 0.85);
    drawLine(g, 23, 35, 41, 35, 0xfbbf24, 1.1, 0.85);
    drawLine(g, 41, 35, 49, 29, 0xd97706, 1.0, 0.8);
    drawLine(g, 15, 34, 23, 40, 0xe9d5ff, 1.0, 0.75);
    drawLine(g, 23, 40, 41, 40, 0xc084fc, 1.0, 0.75);
    drawLine(g, 41, 40, 49, 34, 0xa855f7, 1.0, 0.7);
    fillPoly(g, [[10, 21], [21, 30], [43, 30], [54, 21], [54, 25], [43, 34], [21, 34], [10, 25]], 0x334155);
    fillPoly(g, [[10, 21], [21, 12], [43, 12], [54, 21], [43, 30], [21, 30]], 0x64748b);
    fillPoly(g, [[23, 21], [28, 17], [36, 17], [41, 21], [36, 25], [28, 25]], 0x0f172a);
    fillPoly(g, [[26, 21], [29, 19], [35, 19], [38, 21], [35, 23], [29, 23]], 0xf59e0b);
    drawLine(g, 10, 21, 21, 12, 0xf3e8ff, 1.1, 0.8);
    drawLine(g, 21, 12, 43, 12, 0xe9d5ff, 1.1, 0.8);
  });

  // 7. PLA Pellet Bag (64x64)
  bakeTexture(scene, TEXTURE_KEYS.bagPla, 64, 64, (g) => {
    fillPoly(g, [[32, 48], [52, 55], [32, 60], [12, 55]], 0x0f172a, 0.22);
    fillPoly(g, [[20, 12], [32, 9], [44, 12], [40, 20], [24, 20]], 0xe2e8f0);
    fillPoly(g, [[20, 12], [32, 9], [32, 20], [24, 20]], 0xf8fafc);
    fillPoly(g, [[32, 9], [44, 12], [40, 20], [32, 20]], 0xcbd5e1);
    fillPoly(g, [[22, 18], [42, 18], [40, 22], [24, 22]], 0x0284c7);
    fillPoly(g, [[22, 18], [32, 18], [32, 22], [24, 22]], 0x22d3ee);
    fillPoly(g, [[24, 22], [40, 22], [49, 44], [44, 54], [20, 54], [15, 44]], 0xf1f5f9);
    fillPoly(g, [[24, 22], [32, 22], [32, 54], [20, 54], [15, 44]], 0xe2e8f0);
    fillPoly(g, [[32, 22], [40, 22], [49, 44], [44, 54], [32, 54]], 0xcbd5e1);
    fillPoly(g, [[24, 22], [32, 34], [15, 44]], 0xf8fafc);
    fillPoly(g, [[40, 22], [49, 44], [32, 34]], 0x94a3b8, 0.35);
    fillPoly(g, [[16.5, 36], [47.5, 36], [48.5, 46], [15.5, 46]], 0x0284c7);
    fillPoly(g, [[16.5, 36], [32, 36], [32, 46], [15.5, 46]], 0x06b6d4);
    fillPoly(g, [[22, 38], [42, 38], [42, 44], [22, 44]], 0x0f172a);
    fillPoly(g, [[26, 41], [28, 39], [30, 41], [28, 43]], 0x67e8f9);
    fillPoly(g, [[32, 41], [34, 39], [36, 41], [34, 43]], 0x38bdf8);
    fillPoly(g, [[38, 41], [40, 39], [42, 41], [40, 43]], 0x22d3ee);
    drawLine(g, 20, 54, 44, 54, 0x64748b, 1.5);
  });

  // 8. PETG Pellet Bag (64x64)
  bakeTexture(scene, TEXTURE_KEYS.bagPetg, 64, 64, (g) => {
    fillPoly(g, [[32, 48], [52, 55], [32, 60], [12, 55]], 0x0f172a, 0.22);
    fillPoly(g, [[20, 12], [32, 9], [44, 12], [40, 20], [24, 20]], 0x334155);
    fillPoly(g, [[20, 12], [32, 9], [32, 20], [24, 20]], 0x475569);
    fillPoly(g, [[32, 9], [44, 12], [40, 20], [32, 20]], 0x1e293b);
    fillPoly(g, [[22, 18], [42, 18], [40, 22], [24, 22]], 0x7e22ce);
    fillPoly(g, [[22, 18], [32, 18], [32, 22], [24, 22]], 0xf59e0b);
    fillPoly(g, [[24, 22], [40, 22], [49, 44], [44, 54], [20, 54], [15, 44]], 0xe2e8f0);
    fillPoly(g, [[24, 22], [32, 22], [32, 54], [20, 54], [15, 44]], 0xf3e8ff);
    fillPoly(g, [[32, 22], [40, 22], [49, 44], [44, 54], [32, 54]], 0xd8b4fe);
    fillPoly(g, [[24, 22], [32, 34], [15, 44]], 0xfaf5ff);
    fillPoly(g, [[40, 22], [49, 44], [32, 34]], 0x9333ea, 0.22);
    fillPoly(g, [[16.5, 36], [47.5, 36], [48.5, 46], [15.5, 46]], 0x7e22ce);
    fillPoly(g, [[16.5, 36], [32, 36], [32, 46], [15.5, 46]], 0xa855f7);
    fillPoly(g, [[16, 44], [48, 44], [48.5, 46.5], [15.5, 46.5]], 0xf59e0b);
    fillPoly(g, [[21, 38], [43, 38], [43, 43.5], [21, 43.5]], 0x0f172a);
    fillPoly(g, [[25, 40.7], [27, 38.7], [29, 40.7], [27, 42.7]], 0xfde047);
    fillPoly(g, [[31, 40.7], [33, 38.7], [35, 40.7], [33, 42.7]], 0xfbbf24);
    fillPoly(g, [[37, 40.7], [39, 38.7], [41, 40.7], [39, 42.7]], 0xf59e0b);
    drawLine(g, 20, 54, 44, 54, 0x6b21a8, 1.5);
  });

  // 9. Coin Icon (64x64)
  bakeTexture(scene, TEXTURE_KEYS.coin, 64, 64, (g) => {
    const outer = octPts(32, 32, 23);
    const depth = octPts(32, 32, 23, 0, 5);
    const inner = octPts(32, 32, 15);
    fillPoly(g, [outer[0], outer[1], depth[1], depth[0]], 0xb45309);
    fillPoly(g, [outer[1], outer[2], depth[2], depth[1]], 0x92400e);
    fillPoly(g, [outer[2], outer[3], depth[3], depth[2]], 0xb45309);
    fillPoly(g, [outer[3], outer[4], depth[4], depth[3]], 0xd97706);
    fillPoly(g, outer, 0xfbbf24);
    strokePoly(g, outer, 0xd97706, 1.0);
    fillPoly(g, [outer[4], outer[5], outer[6], outer[7], [32, 32]], 0xfde047);
    fillPoly(g, [outer[0], outer[1], outer[2], outer[3], [32, 32]], 0xf59e0b);
    fillPoly(g, inner, 0xfbbf24);
    strokePoly(g, inner, 0xd97706, 1.0);
    fillPoly(g, [inner[4], inner[5], inner[6], [32, 32]], 0xfef08a, 0.85);
    fillPoly(g, [[32, 25], [37, 32], [32, 39], [27, 32]], 0xfef9c3);
    fillPoly(g, [[32, 25], [37, 32], [32, 39]], 0xd97706, 0.45);
  });

  // 10. Gem Icon (64x64)
  bakeTexture(scene, TEXTURE_KEYS.gem, 64, 64, (g) => {
    fillPoly(g, [[32, 6], [52, 24], [32, 30]], 0x22d3ee);
    fillPoly(g, [[32, 6], [12, 24], [32, 30]], 0xa855f7);
    fillPoly(g, [[32, 6], [20, 14], [12, 24]], 0xc084fc);
    fillPoly(g, [[32, 6], [44, 14], [52, 24]], 0x67e8f9);
    fillPoly(g, [[12, 24], [32, 30], [22, 36]], 0x9333ea);
    fillPoly(g, [[52, 24], [32, 30], [42, 36]], 0x06b6d4);
    fillPoly(g, [[12, 24], [22, 36], [32, 58]], 0x581c87);
    fillPoly(g, [[22, 36], [32, 30], [32, 58]], 0x7e22ce);
    fillPoly(g, [[32, 30], [42, 36], [32, 58]], 0x0e7490);
    fillPoly(g, [[42, 36], [52, 24], [32, 58]], 0x164e63);
    fillPoly(g, [[32, 9], [40, 19], [32, 26], [24, 19]], 0xe0f2fe, 0.72);
    strokePoly(g, [[32, 6], [52, 24], [32, 58], [12, 24]], 0xe9d5ff, 0.9, 0.7);
  });

  // 11. Finished Print Trophy/Cube (64x64)
  bakeTexture(scene, TEXTURE_KEYS.finishedPrint, 64, 64, (g) => {
    fillPoly(g, [[32, 45], [52, 54], [32, 61], [12, 54]], 0x0f172a, 0.2);
    fillPoly(g, [[16, 46], [32, 54], [32, 58], [16, 50]], 0x334155);
    fillPoly(g, [[32, 54], [48, 46], [48, 50], [32, 58]], 0x1e293b);
    fillPoly(g, [[32, 38], [48, 46], [32, 54], [16, 46]], 0x475569);
    fillPoly(g, [[20, 42], [32, 48], [32, 51], [20, 45]], 0xf97316);
    fillPoly(g, [[32, 48], [44, 42], [44, 45], [32, 51]], 0xea580c);
    fillPoly(g, [[32, 9], [49, 18], [32, 27], [15, 18]], 0x7dd3fc);
    fillPoly(g, [[15, 18], [32, 27], [32, 44], [15, 35]], 0x0ea5e9);
    fillPoly(g, [[32, 27], [49, 18], [49, 35], [32, 44]], 0x0369a1);
    fillPoly(g, [[32, 9], [49, 18], [32, 27]], 0xbae6fd);
    fillPoly(g, [[15, 18], [32, 27], [15, 35]], 0x38bdf8);
    fillPoly(g, [[32, 27], [49, 35], [32, 44]], 0x075985);
    fillPoly(g, [[32, 13], [38, 18], [32, 23], [26, 18]], 0xfde047);
    fillPoly(g, [[32, 13], [38, 18], [32, 23]], 0xfbbf24);
    drawLine(g, 15, 18, 32, 9, 0xe0f2fe, 1.2);
    drawLine(g, 32, 9, 49, 18, 0xbae6fd, 1.0);
    drawLine(g, 32, 27, 32, 44, 0x7dd3fc, 0.9, 0.7);
  });

  // 12a. Cable Clip Icon (cyan/blue U-clamp, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.cableClip, 64, 64, (g) => {
    fillPoly(g, [[8, 44], [56, 44], [58, 52], [6, 52]], 0x0369a1);
    fillPoly(g, [[8, 44], [32, 44], [32, 52], [6, 52]], 0x0284c7);
    fillPoly(g, [[14, 44], [14, 24], [21, 14], [32, 11], [43, 14], [50, 24], [50, 44]], 0x38bdf8);
    fillPoly(g, [[14, 44], [14, 24], [21, 14], [32, 11], [32, 44]], 0x7dd3fc);
    fillPoly(g, [[23, 44], [23, 28], [26, 22], [32, 20], [38, 22], [41, 28], [41, 44]], 0x0f172a);
    fillPoly(g, [[29, 10], [35, 10], [35, 22], [29, 22]], 0x0f172a);
    drawLine(g, 17, 23, 26, 15, 0xe0f2fe, 2.2, 0.9);
  });

  // 12b. Mini Planter Icon (emerald pot + green sprout, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.miniPlanter, 64, 64, (g) => {
    drawLine(g, 32, 30, 32, 17, 0x16a34a, 3.4);
    fillPoly(g, [[32, 22], [19, 18], [16, 8], [27, 10]], 0x4ade80);
    fillPoly(g, [[32, 20], [45, 16], [48, 7], [37, 9]], 0x22c55e);
    fillPoly(g, [[16, 30], [32, 26], [48, 30], [32, 34]], 0x1e293b);
    fillPoly(g, [[13, 28], [51, 28], [49, 35], [15, 35]], 0x0d9488);
    fillPoly(g, [[13, 28], [32, 28], [32, 35], [15, 35]], 0x2dd4bf);
    fillPoly(g, [[16, 35], [48, 35], [42, 56], [22, 56]], 0x0f766e);
    fillPoly(g, [[16, 35], [32, 35], [32, 56], [22, 56]], 0x14b8a6);
    fillPoly(g, [[16, 35], [32, 43], [22, 56]], 0x34d399);
    fillPoly(g, [[48, 35], [32, 43], [42, 56]], 0x115e59);
    drawLine(g, 14, 29, 32, 29, 0x99f6e4, 1.8);
  });

  // 12c. Phone Stand Icon (purple/indigo cradle, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.phoneStand, 64, 64, (g) => {
    fillPoly(g, [[10, 48], [54, 48], [56, 55], [8, 55]], 0x3730a3);
    fillPoly(g, [[10, 48], [34, 48], [34, 55], [8, 55]], 0x4f46e5);
    fillPoly(g, [[22, 48], [38, 20], [46, 23], [31, 48]], 0x4338ca);
    fillPoly(g, [[24, 10], [44, 10], [34, 45], [14, 45]], 0x6366f1);
    fillPoly(g, [[24, 10], [36, 10], [26, 45], [14, 45]], 0x818cf8);
    fillPoly(g, [[26, 14], [40, 14], [32, 40], [18, 40]], 0x0f172a);
    fillPoly(g, [[27, 16], [38, 16], [35, 26], [24, 26]], 0xa5b4fc, 0.34);
    fillPoly(g, [[11, 42], [36, 42], [38, 48], [13, 48]], 0xa5b4fc);
    drawLine(g, 24, 11, 43, 11, 0xe0e7ff, 1.8);
  });

  // 12. Car Phone Mount (amber/orange vent-clip bracket, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.carMount, 64, 64, (g) => {
    fillPoly(g, [[25, 44], [39, 44], [42, 56], [22, 56]], 0x334155);
    fillPoly(g, [[25, 44], [32, 44], [32, 56], [22, 56]], 0x475569);
    fillPoly(g, [[28, 34], [36, 34], [36, 46], [28, 46]], 0xd97706);
    fillPoly(g, [[8, 18], [19, 18], [19, 38], [11, 42], [8, 36]], 0xfbbf24);
    fillPoly(g, [[45, 18], [56, 18], [56, 36], [53, 42], [45, 38]], 0xf97316);
    fillPoly(g, [[18, 12], [46, 12], [46, 42], [18, 42]], 0x1e293b);
    strokePoly(g, [[18, 12], [46, 12], [46, 42], [18, 42]], 0xf59e0b, 2.4);
    fillPoly(g, [[21, 15], [43, 15], [21, 36]], 0x334155);
    fillPoly(g, [[32, 21], [38, 27], [32, 33], [26, 27]], 0xf59e0b);
    fillPoly(g, [[32, 24], [35, 27], [32, 30], [29, 27]], 0x0f172a);
    fillPoly(g, [[18, 40], [27, 40], [27, 45], [18, 45]], 0xfbbf24);
    fillPoly(g, [[37, 40], [46, 40], [46, 45], [37, 45]], 0xf97316);
  });

  // 13. Drone Frame (rose/red symmetrical X-quadcopter, 64x64)
  bakeTexture(scene, TEXTURE_KEYS.droneFrame, 64, 64, (g) => {
    drawLine(g, 14, 14, 50, 50, 0x475569, 6.5);
    drawLine(g, 50, 14, 14, 50, 0x334155, 6.5);
    const rings: [number, number, number][] = [
      [14, 14, 0xfb7185],
      [50, 14, 0xf43f5e],
      [14, 50, 0xf43f5e],
      [50, 50, 0xe11d48],
    ];
    for (const [cx, cy, strokeCol] of rings) {
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(cx * TEX_SCALE, cy * TEX_SCALE, 9 * TEX_SCALE);
      g.lineStyle(3.2 * TEX_SCALE, strokeCol, 1);
      g.strokeCircle(cx * TEX_SCALE, cy * TEX_SCALE, 9 * TEX_SCALE);
      g.fillStyle(0xfda4af, 1);
      g.fillCircle(cx * TEX_SCALE, cy * TEX_SCALE, 2.8 * TEX_SCALE);
    }
    fillPoly(g, [[24, 20], [40, 20], [44, 24], [44, 40], [40, 44], [24, 44], [20, 40], [20, 24]], 0x1e293b);
    strokePoly(g, [[24, 20], [40, 20], [44, 24], [44, 40], [40, 44], [24, 44], [20, 40], [20, 24]], 0xfb7185, 2.0);
    fillPoly(g, [[32, 24], [40, 32], [32, 40], [24, 32]], 0xf43f5e);
    fillPoly(g, [[32, 24], [40, 32], [24, 32]], 0xfda4af);
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(32 * TEX_SCALE, 32 * TEX_SCALE, 2.6 * TEX_SCALE);
  });

  // 14. Garage Clutter 1: Stacked Cardboard Boxes (128x96, ground center at 64,66)
  bakeTexture(scene, TEXTURE_KEYS.clutterBoxes, 128, 96, (g) => {
    fillPoly(g, [[64, 48], [98, 65], [64, 82], [30, 65]], 0x020617, 0.25);
    // Larger rear-left crate
    fillPoly(g, [[34, 44], [58, 56], [58, 72], [34, 60]], 0xb45309);
    fillPoly(g, [[58, 56], [82, 44], [82, 60], [58, 72]], 0x92400e);
    fillPoly(g, [[58, 32], [82, 44], [58, 56], [34, 44]], 0xd97706);
    drawLine(g, 46, 38, 70, 50, 0xfde68a, 2.2, 0.85);
    // Top stacked smaller box
    fillPoly(g, [[42, 26], [58, 34], [58, 45], [42, 37]], 0xd97706);
    fillPoly(g, [[58, 34], [74, 26], [74, 37], [58, 45]], 0xb45309);
    fillPoly(g, [[58, 18], [74, 26], [58, 34], [42, 26]], 0xf59e0b);
    drawLine(g, 50, 22, 66, 30, 0xfef3c7, 1.8, 0.9);
    // Small front-right box
    fillPoly(g, [[68, 54], [82, 61], [82, 71], [68, 64]], 0xd97706);
    fillPoly(g, [[82, 61], [96, 54], [96, 64], [82, 71]], 0x78350f);
    fillPoly(g, [[82, 47], [96, 54], [82, 61], [68, 54]], 0xfbbf24);
  });

  // 15. Garage Clutter 2: Wooden Pallet + Storage Tote (128x96, ground center at 64,66)
  bakeTexture(scene, TEXTURE_KEYS.clutterPallet, 128, 96, (g) => {
    fillPoly(g, [[64, 49], [100, 67], [64, 85], [28, 67]], 0x020617, 0.25);
    // Wooden pallet deck
    fillPoly(g, [[30, 60], [64, 77], [64, 82], [30, 65]], 0x78350f);
    fillPoly(g, [[64, 77], [98, 60], [98, 65], [64, 82]], 0x451a03);
    fillPoly(g, [[64, 43], [98, 60], [64, 77], [30, 60]], 0x92400e);
    drawLine(g, 40, 55, 74, 38, 0xb45309, 2.0, 0.85);
    drawLine(g, 52, 61, 86, 44, 0xb45309, 2.0, 0.85);
    // Heavy plastic tote on top
    fillPoly(g, [[38, 38], [64, 51], [64, 68], [38, 55]], 0x334155);
    fillPoly(g, [[64, 51], [90, 38], [90, 55], [64, 68]], 0x1e293b);
    fillPoly(g, [[64, 24], [90, 38], [64, 51], [38, 38]], 0x475569);
    // Snap lid accent
    fillPoly(g, [[64, 22], [92, 36], [64, 50], [36, 36]], 0x38bdf8, 0.85);
    fillPoly(g, [[64, 26], [84, 36], [64, 46], [44, 36]], 0x1e293b);
  });

  // 16. Garage Clutter 3: Resin Drum + Crate (128x96, ground center at 64,66)
  bakeTexture(scene, TEXTURE_KEYS.clutterBarrel, 128, 96, (g) => {
    fillPoly(g, [[64, 48], [96, 64], [64, 80], [32, 64]], 0x020617, 0.25);
    // Hex-ish low-poly drum (left)
    fillPoly(g, [[38, 35], [52, 42], [52, 68], [38, 61]], 0x0284c7);
    fillPoly(g, [[52, 42], [66, 35], [66, 61], [52, 68]], 0x0369a1);
    fillPoly(g, [[52, 26], [66, 35], [52, 42], [38, 35]], 0x38bdf8);
    drawLine(g, 38, 48, 52, 55, 0x0f172a, 1.8, 0.65);
    drawLine(g, 52, 55, 66, 48, 0x0f172a, 1.8, 0.65);
    // Adjacent small crate (right-front)
    fillPoly(g, [[64, 50], [79, 57], [79, 71], [64, 64]], 0xb45309);
    fillPoly(g, [[79, 57], [92, 50], [92, 64], [79, 71]], 0x78350f);
    fillPoly(g, [[78, 43], [92, 50], [79, 57], [64, 50]], 0xf59e0b);
  });

  // 17. Low-poly diamond spark particle (16x16)
  bakeTexture(scene, TEXTURE_KEYS.spark, 16, 16, (g) => {
    fillPoly(g, [[8, 1], [15, 8], [8, 15], [1, 8]], 0xffffff, 1);
  });
}
