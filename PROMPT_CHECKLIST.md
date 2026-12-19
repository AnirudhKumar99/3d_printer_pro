# PrintFarm MVP — Prompt & Execution Checklist

> Build a playable, mobile-first 2D isometric 3D-printing tycoon MVP web game called "PrintFarm MVP".

## 1. Tech Stack & Project Setup
- [x] **Stack:** Vite + React + TypeScript + Tailwind CSS + Zustand + Phaser 3 (latest stable).
- [x] **Orientation & Aspect Ratio:** **16:9 landscape mode** (updated from portrait per user request). On desktop/tablet screens, center the game inside a responsive landscape container (`aspect-[16/9]`, constrained cleanly to viewport width and height, dark outer background) with a zoomed-out workspace for extra breathing room. All buttons and tap targets remain touch-friendly.
- [x] **Persistence:** Auto-save game state to `localStorage` every few seconds and on every user action. Include a small "Reset" button in the corner for testing.

## 2. Core Architecture Rules
- [x] **Decoupled Simulation:** Keep all game state, economy math, and grid logic in a pure TypeScript/Zustand store (`src/store/gameStore.ts`) with ZERO Phaser imports.
- [x] **Timestamp-Driven Timers:** Never use frame-tick counters for production timers. Store `startedAt` and `durationMs` using `Date.now()` so timers stay accurate when switching tabs or reopening the browser.
- [x] **Data-Driven Configs:** Define machines and print orders in `src/config/gameConfig.ts` so they are easy to balance later.

## 3. Procedural Low-Poly Geometric Sprites (Stored Assets + Boot Generation)
Do NOT use external image URLs or placeholder boxes. Programmatically generate all sprites at boot using Phaser `Graphics.generateTexture()` (and inline SVGs for React HUD icons) AND store crisp standalone low-poly sprite files (SVG + PNG) locally in `src/assets/sprites/` in a clean **low-poly, flat-shaded geometric style** with distinct top, left, and right shaded faces:
- [x] **Floor Tile:** 2:1 isometric diamond (`128x64` px) styled like a clean light-gray garage floor with subtle bevel edges.
- [x] **Filament Recycler Machine (1x1):** Faceted isometric teal/green hopper prism with a small dark intake chute on top.
- [x] **Basic 3D Printer (1x1):** Faceted isometric slate/orange gantry frame, build plate base, and a small nozzle block.
- [x] **Icons / Floating Pickups:**
  - [x] **Filament Spool:** Low-poly geometric cylinder/ring (blue/cyan).
  - [x] **Coin:** Faceted gold octagon.
  - [x] **Gem:** Faceted purple/cyan diamond polygon.
  - [x] **Finished Print:** Small low-poly geometric cube/trophy.

## 4. Isometric Grid & Visual Feedback (Phaser Layer)
- [x] **Grid:** A 5x5 isometric garage grid centered in the upper-middle of the portrait canvas (leaving clear room for top HUD and bottom controls).
- [x] **Math:** Store logic in a flat 2D array `grid[row][col]` and convert to screen coordinates using standard 2:1 isometric projection (`TILE_W = 128`, `TILE_H = 64`, scaled dynamically to fit the portrait width cleanly).
- [x] **Depth Sorting:** Apply `sprite.setDepth(row + col)` so front machines properly overlap back machines.
- [x] **Fake Animation & Juice:**
  - [x] Active machines play a subtle 2% vertical squash-and-stretch hum tween and show a tiny hovering progress bar.
  - [x] Completed machines show a bobbing floating pickup icon (spool or finished print) above them. Tapping the machine collects the reward with a brief floating "+20g" or "+30 Coins" text pop.

## 5. Bare-Minimum Gameplay Loop (Tier 1 Garage)
- [x] **Starting State:** 100 Coins, 0 Gems, 20g PLA Filament. Pre-place 1 Filament Recycler at `(1, 1)` and 1 Basic 3D Printer at `(2, 2)`.
- [x] **Filament Recycler (The Fast Loop):**
  - [x] Tap an idle recycler to start a **5-second** cycle (or tap when ready to collect **20g PLA Filament**).
- [x] **Sell Filament (Quick Cash):**
  - [x] Include a quick button in the HUD to sell `20g Filament` -> `15 Coins` so the player always has an immediate coin loop.
- [x] **Basic 3D Printer (The Print Loop):**
  - [x] Tapping an idle printer opens a compact bottom-sheet modal with 3 starter print orders:
    1. **Cable Clip:** Costs `20g` filament | `20s` print time | Pays `35 Coins` + `1 Gem`
    2. **Mini Planter:** Costs `40g` filament | `45s` print time | Pays `80 Coins` + `3 Gems`
    3. **Phone Stand:** Costs `60g` filament | `90s` print time | Pays `175 Coins` + `6 Gems`
  - [x] Selecting an order deducts filament and starts the print timer.
- [x] **Build Mode:**
  - [x] Bottom bar has two compact buttons: **Buy Recycler (50 Coins)** and **Buy 3D Printer (120 Coins)**.
  - [x] Tapping either highlights empty isometric floor tiles; tapping a highlighted tile places the machine and deducts coins.

## 6. Bare-Minimum UI Layout (React Overlay)
Keep the HUD ultra-clean with zero clutter:
- [x] **Top Bar:** Coins count, Gems count, Filament stock (in grams), and the quick "Sell 20g (+15c)" button.
- [x] **Bottom Bar:** "Build Recycler (50c)" and "Build Printer (120c)" buttons (plus a "Cancel" state when placing).
- [x] **Modal:** A single slide-up bottom sheet for choosing a print order when an idle 3D printer is tapped.

## 7. Deliverable
- [x] Scaffold the complete project.
- [x] Ensure `npm run build` passes with zero TypeScript errors.
- [x] Verify the portrait layout, isometric click detection, timers, and procedural low-poly sprites all work smoothly.
