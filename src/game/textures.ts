import type Phaser from 'phaser';
import bagPetgSvg from '../assets/sprites/bag_petg.svg?raw';
import bagPlaSvg from '../assets/sprites/bag_pla.svg?raw';
import clutterBarrelSvg from '../assets/sprites/clutter_barrel.svg?raw';
import clutterBoxesSvg from '../assets/sprites/clutter_boxes.svg?raw';
import clutterPalletSvg from '../assets/sprites/clutter_pallet.svg?raw';
import floorTileHighlightSvg from '../assets/sprites/floor_tile_highlight.svg?raw';
import floorTileSvg from '../assets/sprites/floor_tile.svg?raw';
import fxSparkSvg from '../assets/sprites/fx_spark.svg?raw';
import iconCableClipSvg from '../assets/sprites/icon_cable_clip.svg?raw';
import iconCarMountSvg from '../assets/sprites/icon_car_mount.svg?raw';
import iconCoinSvg from '../assets/sprites/icon_coin.svg?raw';
import iconCustomBracketSvg from '../assets/sprites/icon_custom_bracket.svg?raw';
import iconCustomDronePodSvg from '../assets/sprites/icon_custom_drone_pod.svg?raw';
import iconCustomEnclosureSvg from '../assets/sprites/icon_custom_enclosure.svg?raw';
import iconCustomGearboxSvg from '../assets/sprites/icon_custom_gearbox.svg?raw';
import iconDroneFrameSvg from '../assets/sprites/icon_drone_frame.svg?raw';
import iconFinishedPrintSvg from '../assets/sprites/icon_finished_print.svg?raw';
import iconGemSvg from '../assets/sprites/icon_gem.svg?raw';
import iconMiniPlanterSvg from '../assets/sprites/icon_mini_planter.svg?raw';
import iconPhoneStandSvg from '../assets/sprites/icon_phone_stand.svg?raw';
import iconSpoolPetgSvg from '../assets/sprites/icon_spool_petg.svg?raw';
import iconSpoolSvg from '../assets/sprites/icon_spool.svg?raw';
import iconStlBracketSvg from '../assets/sprites/icon_stl_bracket.svg?raw';
import iconStlDronePodSvg from '../assets/sprites/icon_stl_drone_pod.svg?raw';
import iconStlEnclosureSvg from '../assets/sprites/icon_stl_enclosure.svg?raw';
import iconStlGearboxSvg from '../assets/sprites/icon_stl_gearbox.svg?raw';
import machineCadWorkstationSvg from '../assets/sprites/machine_cad_workstation.svg?raw';
import machinePrinterSvg from '../assets/sprites/machine_printer.svg?raw';
import machineRecyclerSvg from '../assets/sprites/machine_recycler.svg?raw';

/**
 * High-DPI SVG rasterization factor (3x covers up to MAX_CAMERA_ZOOM 2.2x crisply).
 */
export const TEX_SCALE = 3;

export const TEXTURE_KEYS = {
  floorTile: 'floor_tile',
  floorHighlight: 'floor_tile_highlight',
  recycler: 'machine_recycler',
  printer: 'machine_printer',
  cadWorkstation: 'machine_cad_workstation',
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
  customBracket: 'icon_custom_bracket',
  customGearbox: 'icon_custom_gearbox',
  customEnclosure: 'icon_custom_enclosure',
  customDronePod: 'icon_custom_drone_pod',
  stlBracket: 'icon_stl_bracket',
  stlGearbox: 'icon_stl_gearbox',
  stlEnclosure: 'icon_stl_enclosure',
  stlDronePod: 'icon_stl_drone_pod',
  clutterBoxes: 'clutter_boxes',
  clutterPallet: 'clutter_pallet',
  clutterBarrel: 'clutter_barrel',
  spark: 'fx_spark',
} as const;

interface SvgSpriteSpec {
  key: string;
  rawSvg: string;
  width: number;
  height: number;
}

const SVG_SPRITE_SPECS: SvgSpriteSpec[] = [
  { key: TEXTURE_KEYS.floorTile, rawSvg: floorTileSvg, width: 128, height: 64 },
  { key: TEXTURE_KEYS.floorHighlight, rawSvg: floorTileHighlightSvg, width: 128, height: 64 },
  { key: TEXTURE_KEYS.recycler, rawSvg: machineRecyclerSvg, width: 128, height: 112 },
  { key: TEXTURE_KEYS.printer, rawSvg: machinePrinterSvg, width: 128, height: 124 },
  { key: TEXTURE_KEYS.cadWorkstation, rawSvg: machineCadWorkstationSvg, width: 128, height: 124 },
  { key: TEXTURE_KEYS.spool, rawSvg: iconSpoolSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.spoolPetg, rawSvg: iconSpoolPetgSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.bagPla, rawSvg: bagPlaSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.bagPetg, rawSvg: bagPetgSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.coin, rawSvg: iconCoinSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.gem, rawSvg: iconGemSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.finishedPrint, rawSvg: iconFinishedPrintSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.cableClip, rawSvg: iconCableClipSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.miniPlanter, rawSvg: iconMiniPlanterSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.phoneStand, rawSvg: iconPhoneStandSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.carMount, rawSvg: iconCarMountSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.droneFrame, rawSvg: iconDroneFrameSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.customBracket, rawSvg: iconCustomBracketSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.customGearbox, rawSvg: iconCustomGearboxSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.customEnclosure, rawSvg: iconCustomEnclosureSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.customDronePod, rawSvg: iconCustomDronePodSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.stlBracket, rawSvg: iconStlBracketSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.stlGearbox, rawSvg: iconStlGearboxSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.stlEnclosure, rawSvg: iconStlEnclosureSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.stlDronePod, rawSvg: iconStlDronePodSvg, width: 64, height: 64 },
  { key: TEXTURE_KEYS.clutterBoxes, rawSvg: clutterBoxesSvg, width: 128, height: 96 },
  { key: TEXTURE_KEYS.clutterPallet, rawSvg: clutterPalletSvg, width: 128, height: 96 },
  { key: TEXTURE_KEYS.clutterBarrel, rawSvg: clutterBarrelSvg, width: 128, height: 96 },
  { key: TEXTURE_KEYS.spark, rawSvg: fxSparkSvg, width: 16, height: 16 },
];

function svgToBase64DataUrl(rawSvg: string): string {
  const bytes = new TextEncoder().encode(rawSvg);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

/**
 * Queues all SVG sprites (floors, machines, product pickups, spools, and locked-tile clutter)
 * via `scene.load.svg()` at 3x oversampled dimensions for crisp rendering up to max zoom.
 */
export function preloadSvgTextures(scene: Phaser.Scene): void {
  for (const spec of SVG_SPRITE_SPECS) {
    if (scene.textures.exists(spec.key)) continue;
    scene.load.svg(spec.key, svgToBase64DataUrl(spec.rawSvg), {
      width: spec.width * TEX_SCALE,
      height: spec.height * TEX_SCALE,
    });
  }
}
