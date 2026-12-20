# AGENTS.md — PrintFarm MVP

Guide for AI coding agents and contributors working in this repository.

## 1. Game Overview
**PrintFarm MVP** is a **landscape-first** (16:9 responsive desktop & tablet), 2D isometric 3D-printing tycoon web game with crisp flat-shaded low-poly geometric visuals and zero external image dependencies.

## 2. Core Loop
- **Filament Recyclers (Fast Loop):** Convert scrap plastic into PLA filament on a **locked 5.0s synchronized cycle** across all Recyclers. Output yield scales globally via **Extruder Tech Lv.1–5** (`20g → 28g → 38g → 50g → 65g`), designed to scale future filament tiers (PETG, ABS) automatically.
- **Filament Storage Cap (Bottleneck):** Filament is stored up to `maxFilament` (starts at `100g`). Recyclers pause at 100% when storage is full; players expand capacity via **Rack +50g** upgrades (Coins) or free up space by selling filament or starting prints.
- **3D Printers (Value Loop):** Consume filament to fulfill print orders (`Cable Clip`, `Mini Planter`, `Phone Stand`) for Coins + Gems. Upgradeable to Levels 1–5 for faster print times (-15%/level) and higher Coin payouts (+20%/level).
- **Quick Cash:** HUD provides an instant `Sell 20g (+15c)` button so players always have a liquid coin loop.

## 3. Tech Stack & Folder Structure
- **Libraries:** Vite 8, React, TypeScript, Tailwind CSS v4, Zustand, Phaser 3.
- **Key Files:**
  - `src/config/gameConfig.ts` — Data-driven constants, grid dimensions, machine definitions, global Extruder Tech scaling, printer upgrade curves, rack scaling, contract templates, and print orders.
  - `src/store/gameStore.ts` — Decoupled Zustand simulation store (zero Phaser imports), timestamp-driven job helpers, global `recyclerTechLevel`, contract cooldown logic, safe `localStorage` persistence & schema migration.
  - `src/game/textures.ts` — Procedural 2x-oversampled low-poly isometric sprites baked at boot with Phaser `Graphics.generateTexture()`.
  - `src/game/PrintFarmScene.ts` — Phaser 3 isometric rendering layer, depth sorting, exact `screenToGrid` floor-plane click picking, hover reticle, hum/bob tweens, printer level badges, floating feedback pops, and particle bursts.
  - `src/game/PhaserGame.tsx` — React wrapper mounting/resizing/destroying the Phaser instance cleanly (including `StrictMode` teardown).
  - `src/components/TopHud.tsx` — Single-row resource bar (`Coins`, `Gems`, `Filament / Max`, `Rack +50g`, `Extruder Tech Lv.X`, `Sell 20g`, `Reset`).
  - `src/components/OrderBoard.tsx` — Left-hand Customer Order Board with finished goods Stock Strip, 3 active contracts (`Deliver` / `Skip`), and 15s timestamped cooldown slots.
  - `src/components/BottomBar.tsx` — Compact centered build bar (`Build Recycler`, `Build Printer`, Cancel state, and Move Mode banner).
  - `src/components/InspectorDrawer.tsx` — Right-hand slide-over inspector drawer for Recyclers (global Extruder Tech stats/shortcut, Move) and 3D Printers (`Print Orders` & `Upgrade` tabs, Move).
  - `src/components/Icons.tsx` — Inline low-poly SVG icons matching the Phaser sprites.
  - `src/assets/sprites/` & `scripts/generate_sprites.py` — Stored standalone SVG/PNG copies of all low-poly sprites and a visual sprite sheet preview.

## 4. Non-Negotiable Architecture Rules
1. **Orientation:** Landscape-first (`16:9` container centered on desktop/tablet, `100vw × 100dvh` on compact screens). Keep the isometric grid centered and unobstructed; use **side drawers/panels** instead of full-screen or bottom-blocking overlays.
2. **Decoupled Simulation:** All game state, economy math, upgrade curves, storage cap checks, and grid state stay inside `src/store/gameStore.ts` with **zero Phaser imports**.
3. **Timestamp-Driven Timers:** Never use frame-tick counters for production timers. Store `startedAt` and `durationMs` via `Date.now()` so timers stay accurate across tab switches and reloads.
4. **Data-Driven Configs:** Keep machines, upgrade levels, storage scaling, contract templates, and print orders in `src/config/gameConfig.ts`.
5. **Isometric & Visuals:** Use standard 2:1 isometric projection (`TILE_W = 128`, `TILE_H = 64`) from a flat 2D `grid[row][col]` array, apply `sprite.setDepth(row + col)` for proper front-to-back overlap, route **all** pointer clicks strictly through exact inverse floor-plane picking (`screenToGrid(worldX, worldY)`) — never rectangular `setInteractive()` hitboxes on tall sprites — and generate all runtime sprites procedurally in a flat-shaded low-poly geometric style (no external image URLs).
6. **Safe Persistence & Migration:** Always default missing fields when loading `localStorage` saves so older Sprint saves migrate cleanly without crashing.
7. **Phaser Lifecycle Hygiene:** Always clean up external store subscriptions on both `SHUTDOWN` and `DESTROY` events and guard `syncFromStore()` against destroyed scenes.

## 5. Roadmap Status
- **Sprint 1 — MVP (Completed):** 5×5 isometric garage grid, procedural low-poly sprites (runtime + stored SVG/PNG), Recyclers, Basic 3D Printers, 3 print orders, Build Mode, Quick Sell, `localStorage` auto-save, 16:9 landscape layout.
- **Sprint 2 — Upgrades, Storage Cap & Side-Drawer (Completed):** Right-hand slide-over inspector drawer, `maxFilament` storage cap + `Rack +50g` upgrades, global **Extruder Tech Lv.1–5** (locked 5s PLA cycle, global yield scaling across all Recyclers), Levels 1–5 Printer upgrades with canvas `Lv.X` badges, and safe `localStorage` migration.
- **Sprint 3 — Finished Goods Inventory, Order Board & Move Mode (Completed):** `finishedInventory` tracking, printer collection into stock (+ instant Quality Coin Tip for Lv.2+ printers), left-hand Customer Order Board with Stock Strip & 3 rotating contracts (Deliver / 15s timestamped Skip cooldown), Move Mode machine relocation preserving full state/timers, exact `screenToGrid` floor-plane click picking, and safe `localStorage` migration.
- **Sprint 4 — PETG Tier, Spaghetti Failures & Garage Expansion (Upcoming):** Multi-material tiering, random print failures/scrap recycling, richer print animations, and expandable floor grids.
