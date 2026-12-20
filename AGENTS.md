# AGENTS.md — PrintFarm MVP

Guide for AI coding agents and contributors working in this repository.

## 1. Game Overview
**PrintFarm MVP** is a **landscape-first** (16:9 responsive desktop & tablet), 2D isometric 3D-printing tycoon web game with crisp flat-shaded low-poly geometric visuals and zero external image dependencies.

## 2. Core Loop
- **Raw Material Bags (Drag-Only Loading):** Starting a Recycler happens **exclusively** via dragging a **PLA Bag (5s)** or **PETG Bag (20s)** from the horizontally scrollable bottom tray and sweeping across idle Recyclers. Clicking an idle Recycler only opens its right-hand Inspector Drawer.
- **Filament Recyclers (Fast Loop):** Convert raw plastic into **PLA** (`5.0s` flat) or **PETG** (`20.0s` flat) filament. Output yield scales globally via **Extruder Tech Lv.1–5** (`20g → 28g → 38g → 50g → 65g` for PLA and proportionally for PETG/future ABS).
- **Shared Filament Storage Cap (Bottleneck):** `filament.pla + filament.petg` share a single `maxFilament` cap (starts at `100g`). Recyclers pause at 100% when full; open the two-tab **Storage & Inventory Modal** from the Top Bar Storage Pill to expand via **Upgrade Rack +50g** (Coins) or sell individual materials/excess prints.
- **3D Printers (Value Loop):** Consume PLA (`Cable Clip`, `Mini Planter`, `Phone Stand`) or PETG (`Car Phone Mount`, `Drone Frame` — require **Printer Lv.2+**) to stock finished goods for high-value customer contracts (+ instant Quality Coin Tip on Lv.2+ printers).
- **Inventory Quick-Sell (Anti-Deadlock):** Inside the **Storage & Inventory Modal**, the **Filaments** tab provides proportional per-material selling (`20g PLA -> 15c`, `20g PETG -> 35c`, or remaining scraps if `< 20g`) and the **Finished Prints** tab offers lower-value quick-selling for excess stock.
- **Sweep-to-Collect Harvesting:** Press and drag across the canvas (outside Build/Move/Bag modes) to sweep-harvest finished Recycler spools and 3D prints in one smooth stroke with a glowing trail and debounced `"Storage Full!"` feedback.

## 3. Tech Stack & Folder Structure
- **Libraries:** Vite 8, React, TypeScript, Tailwind CSS v4, Zustand, Phaser 3.
- **Key Files:**
  - `src/config/gameConfig.ts` — Data-driven constants, grid dimensions, machine definitions, global Extruder Tech scaling, printer upgrade curves, rack scaling, contract templates, and print orders.
  - `src/store/gameStore.ts` — Decoupled Zustand simulation store (zero Phaser imports), timestamp-driven job helpers, global `recyclerTechLevel`, contract cooldown logic, safe `localStorage` persistence & schema migration.
  - `src/game/textures.ts` — Procedural 2x-oversampled low-poly isometric sprites baked at boot with Phaser `Graphics.generateTexture()`.
  - `src/game/gridBridge.ts` — Lightweight zero-Phaser-import coordinate bridge allowing React drag-and-sweep gestures to query Phaser's camera-aware `screenToGrid(worldX, worldY)`.
  - `src/game/PrintFarmScene.ts` — Phaser 3 isometric rendering layer, depth sorting, dual collection hitboxes (elevated floating pickup icons at `depth = 1000 + row + col` with padded hit areas + base floor-plane `screenToGrid` picking), hover reticle, PLA/PETG tinted progress bars & spools, printer level badges, floating feedback pops, and particle bursts.
  - `src/game/PhaserGame.tsx` — React wrapper mounting/resizing/destroying the Phaser instance cleanly (including `StrictMode` teardown).
  - `src/components/TopHud.tsx` — Ultra-clean single-row resource bar (`Coins`, `Gems`, clickable `Storage Pill`, `Extruder Tech Lv.X`, `Unlock PETG (15◆)`, `Reset`).
  - `src/components/StorageModal.tsx` — Two-tab centered Inventory Modal (`Filaments`: capacity bar, `Upgrade Rack +50g`, per-material proportional selling; `Finished Prints`: stock list with excess quick-sell).
  - `src/components/OrderBoard.tsx` — Left-hand Customer Order Board with finished goods Stock Strip (expands to 5 items with PETG), 3 active PLA/PETG/mixed contracts (`Deliver` / `Skip`), and 15s timestamped cooldown slots.
  - `src/components/BottomBar.tsx` — Scalable horizontally scrollable **Raw Material Bag Tray** (`PLA Bag`, `PETG Bag`, ready for 5+ future plastics) + single prominent **`Build`** button, Cancel state, and Move Mode banner.
  - `src/components/BuildCatalogDrawer.tsx` — Right-hand slide-over **Build Catalog** featuring **Garage Expansion** (`Home Garage · 5×5 → 7×7 → 9×9`) and all buildable machines from `gameConfig.ts` with descriptions and Coin costs.
  - `src/components/InspectorDrawer.tsx` — Right-hand slide-over inspector drawer for Recyclers (drag-only loading hint, global Extruder Tech stats/shortcut, Move) and 3D Printers (`Print Orders` with Lv.2+ PETG gating & `Upgrade` tabs, Move).
  - `src/assets/itemIcons.tsx` — Unified `ItemIcon` component (crisp geometric inline SVGs for all 3D prints with optional `iconUrl` override support via `gameConfig.ts`) plus `ITEM_PHASER_TEXTURE_KEYS` mapping to matching Phaser pickup textures.
  - `src/components/Icons.tsx` — Inline low-poly SVG icons matching all Phaser sprites (HUD resources, raw material bags, spools, machines).
  - `src/assets/sprites/` & `scripts/generate_sprites.py` — Stored standalone SVG/PNG copies of all 13 low-poly sprites and a visual sprite sheet preview.

## 4. Non-Negotiable Architecture Rules
1. **Orientation:** Landscape-first (`16:9` container centered on desktop/tablet, `100vw × 100dvh` on compact screens). Keep the isometric grid centered and unobstructed; use **side drawers/panels** instead of full-screen or bottom-blocking overlays.
2. **Decoupled Simulation:** All game state, economy math, upgrade curves, storage cap checks, and grid state stay inside `src/store/gameStore.ts` with **zero Phaser imports**.
3. **Timestamp-Driven Timers:** Never use frame-tick counters for production timers. Store `startedAt` and `durationMs` via `Date.now()` so timers stay accurate across tab switches and reloads.
4. **Data-Driven Configs:** Keep machines, upgrade levels, storage scaling, contract templates, and print orders in `src/config/gameConfig.ts`.
5. **Isometric & Visuals:** Use standard 2:1 isometric projection (`TILE_W = 128`, `TILE_H = 64`) from a flat 2D `grid[row][col]` array, apply `sprite.setDepth(row + col)` for proper front-to-back overlap, keep tall machine bodies non-interactive so clicks route through camera-aware `screenToGrid(worldX, worldY)` floor-plane picking, make **floating pickup icons** directly interactive at `depth = 1000 + row + col` calling `collectMachineById()`, generate all runtime sprites procedurally in a flat-shaded low-poly geometric style (no external image URLs), and use the unified **`ItemIcon`** visual-first system (`src/assets/itemIcons.tsx`) across Order Board tiles, Printer Inspector recipe boxes, Inventory Modal grids, and matching Phaser floating pickups.
6. **Safe Persistence & Migration:** Keep game state in `localStorage` as versioned JSON (`saveVersion: 2`). Always default missing fields and migrate legacy layouts safely (e.g., shifting v1 `5×5` machine coordinates by `(+2, +2)` into the centered `5×5` of the `9×9` Home Garage).
7. **Phaser Lifecycle Hygiene:** Always clean up external store subscriptions on both `SHUTDOWN` and `DESTROY` events and guard `syncFromStore()` against destroyed scenes.
8. **Filament Economy Rule:** **PLA is ALWAYS free (`rawCost: 0`)** as an anti-softlock safety net. **PETG costs `2c` per load**, and every future filament tier (ABS, TPU, Nylon, Carbon Fiber) **must** progressively increase in `rawCost`, cycle time, and profit margin.

## 5. Roadmap Status
- **Sprint 1 — MVP (Completed):** 5×5 isometric garage grid, procedural low-poly sprites (runtime + stored SVG/PNG), Recyclers, Basic 3D Printers, 3 print orders, Build Mode, Quick Sell, `localStorage` auto-save, 16:9 landscape layout.
- **Sprint 2 — Upgrades, Storage Cap & Side-Drawer (Completed):** Right-hand slide-over inspector drawer, `maxFilament` storage cap + `Rack +50g` upgrades, global **Extruder Tech Lv.1–5** (locked 5s PLA cycle, global yield scaling across all Recyclers), Levels 1–5 Printer upgrades with canvas `Lv.X` badges, and safe `localStorage` migration.
- **Sprint 3 — Finished Goods Inventory, Order Board & Move Mode (Completed):** `finishedInventory` tracking, printer collection into stock (+ instant Quality Coin Tip for Lv.2+ printers), left-hand Customer Order Board with Stock Strip & 3 rotating contracts (Deliver / 15s timestamped Skip cooldown), Move Mode machine relocation preserving full state/timers, exact `screenToGrid` floor-plane click picking, and safe `localStorage` migration.
- **Sprint 4 — PETG Tier, Drag-Only Loading, Sweep-to-Collect, Storage Modal & Build Catalog (Completed & Merged into `main`):** Bulletproof dual collection hitboxes (floating pickups at `depth = 1000 + row + col` + timestamp-verified `collectMachineById()` + camera-aware `screenToGrid`), Sweep-to-Collect drag harvesting with glowing pointer trail and debounced full warnings, drag-only Recycler loading with raw material bag costs (`PLA = Free`, `PETG = 2c` + debounced `"Need 2c!"` warnings), shared multi-filament storage `{ pla, petg }` with safe save migration, ultra-clean Top Bar + two-tab **Storage & Inventory Modal** (`Filaments` with rack upgrade & proportional selling, `Finished Prints` with excess quick-sell), scalable horizontally scrollable **Raw Material Bag Tray** + right-hand **Build Catalog Drawer**, `Unlock PETG (15 Gems)` tech, 5 new low-poly sprites in `src/assets/sprites/`, Lv.2+ printer-gated `Car Phone Mount` & `Drone Frame`, and mixed/PETG high-value contracts.
- **Sprint 5 — Hybrid Garage Expansion (`5×5 → 7×7 → 9×9`) & Mobile Landscape UX (Completed):** Future-ready `FACILITIES` model (`Home Garage`, `maxGridSize: 9`, centered `5×5 → 7×7 (+24 tiles, 400c + 15◆) → 9×9 (+32 tiles, 1200c + 40◆)`), `saveVersion: 2` migration shifting legacy `5×5` saves by `(+2, +2)`, full `9×9` isometric rendering with dimmed locked outer tiles and celebratory unlock flash, dynamic auto-fit camera zoom across desktop & mobile landscape, `isTileUnlocked()` enforcement across Build/Move/hover, and **Garage Expansion** card inside the Build Catalog drawer.
- **Sprint 6 — Spaghetti Failures & Juice (Upcoming):** Random print failures/scrap recycling, richer layer-by-layer print animations, sound effects, and next facility tier.

## 6. Git & PR Workflow
1. **Never merge locally into `main`.** All merges into `main` are done via Pull Requests on GitHub.
2. **Starting a new feature/fix:** Always run `git checkout main && git pull origin main` first, then create a new branch (`feat/<name>` or `fix/<name>`).
3. **Finishing a branch:** Commit all changes, verify `npm run build` passes with zero errors, push the branch to remote (`git push -u origin <branch-name>`), and **stop there** so the user can open and merge the PR on GitHub.
4. **Persistence Rule:** Keep game state persisted in `localStorage` as versioned JSON (`saveVersion`); do **not** introduce SQLite or a backend database unless cloud saves/multiplayer are explicitly requested.
