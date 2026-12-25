# Fine Print

> **Small Garage. Big Layers.**  
> A cozy, landscape-first 2D isometric 3D-printing shop tycoon built with React, TypeScript, Phaser, Zustand, Tailwind CSS, SVG-first visuals, and procedural Web Audio.

Turn Uncle Gus's starter garage into a buzzing neighborhood maker studio: load raw plastic bags into extruders, spool up PLA and PETG, keep prints running reliably under a shared breaker (`⚡` Watts) and Barn storage cap, design digital `.STL` blueprints on CAD Workstations, and fulfill orders for a cast of 9 local regulars.

---

## Screenshots & Character Art

| Title Screen | Intro Storyboard Comic |
| :---: | :---: |
| ![Title screen over the live 9x9 isometric garage](docs/screenshots/title-screen.png) | ![Interactive Season 1 intro comic panel](docs/screenshots/intro-storyboard.png) |

| Active Desktop Garage (`1280×720`) | Barn Storage & Inventory Modal |
| :---: | :---: |
| ![Active 9x9 garage, Customer Orders board, HUD, and live extruder progress](docs/screenshots/gameplay-desktop.png) | ![Barn Storage and Inventory modal with shared slot cap and quick-sell controls](docs/screenshots/barn-or-cad.png) |

| Mobile Landscape (`844×390`) |
| :---: |
| ![Mobile landscape layout with collapsible Customer Orders drawer and touch HUD](docs/screenshots/gameplay-mobile.png) |

### Neighborhood Cast Sprite Sheet (`9 Characters × 4 Moods`)

All 36 circular vector portraits (`neutral`, `happy`, `smug`, `shock`) live in a single `<symbol>` sheet at [`src/assets/sprites/charactersSprite.svg`](src/assets/sprites/charactersSprite.svg) and export to this auto-generated visual contact sheet:

![Fine Print 9x4 SVG character sprite contact sheet](docs/assets/character-sprite-sheet.svg)

---

## Gameplay & Core Features

- **Drag-to-Load Recyclers & PLA/PETG Loop:** Drag raw material bags from the bottom tray onto idle Recyclers (**PLA**: `5s` cycle, **Free** so you can never softlock; **PETG**: `20s` cycle, `2c` per load, unlocked at **Lv. 3** for `15` Gems). Recyclers always output `1 Spool` per cycle, while global **Extruder Tech Lv.1–4** speeds up cycles and cuts clog risk.
- **3D Printing & Failure Mitigation:** Print standard PLA parts (`Cable Clip`, `Mini Planter`, `Phone Stand`) or Lv. 2+ printer PETG parts (`Car Phone Mount`, `Drone Frame`). Upgrading **3D Printers (Lv.1–5)** speeds up printing, grants bonus quality coin tips on finish, and reduces spaghetti failure risk (with guaranteed-safe first 3 extrusions, first 3 prints, and no back-to-back machine failures).
- **Unified Barn Storage (`1 Spool = 1 Print = 1 Slot`):** Starts at **15 slots** and scales progressively (`15 → 25 → 40 → 60 → 85 → 120`) inside the Barn Storage modal. Strict-fit collection keeps finished rewards safely on machines when full, and per-item **Sell 1** controls (`10c` PLA, `25c` PETG, or finished prints) keep storage deadlock-free.
- **9×9 Frontier Garage Clearing & Bonus Loot:** Begin on a centered `5×5` (`25`-tile) floor inside the `9×9` (`81`-tile) Home Garage. ~35% of locked outer tiles hold deterministic garage clutter; tap adjacent orthogonal frontier tiles to clear space and uncover surprise **Coins** (`+8c` to `+20c`) or **free Spools** (auto-converted to `+15c` if the Barn is full).
- **Garage Breaker Capacity (`⚡`) & Level Gates:** Machines draw continuous wattage (**Recycler:** `200W`, **CAD Workstation:** `250W`, **3D Printer:** `300W`) against a level-scaled breaker (`800W` at Lv. 1 + `400W` per level). Earning XP from spools, blueprints, prints, cleared tiles, and delivered orders unlocks higher upgrade tiers and new shop capabilities.
- **CAD Workstation & `.STL` Blueprints (Lv. 5+):** Place CAD Workstations (`250c`, scaling `+125c` per additional station) to design digital `.STL` blueprints (`Custom Bracket`, `Planetary Gearbox`, `Sensor Enclosure`, `Aero Drone Pod`) using **0 filament** and **0 Barn slots**. Station upgrades (`Lv.1–3`) accelerate CAD time and embed an **Optimized Mesh** multiplier that lowers printer failure risk on custom prints, unlocking `.STL`-only contracts and `2.5×` `CAD → Print` orders.
- **Season 1 Story & 9-Neighbor Customer Board:** Opens with an animated boot sequence and 4-panel intro comic (*Keys to the Garage*), unlocks Season 1 milestone scenes through the **Level 10 Maker Expo Finale** trophy, and rotates contracts across 9 progression-gated regulars (`Nana Bea`, `Uncle Gus`, `Hank`, `Nora`, `Mina`, `Iris` at Lv.2, `Marco` at Lv.3, `Theo` at Lv.4, and `Sterling` at Lv.5 + CAD) with non-blocking **Send** reactions and guilt-free `✕` skipping. Browse unlocked chapters and the cast roster anytime in the Top Bar **Story Journal**.
- **Non-Blocking Tutorial & Procedural Audio:** Includes a 6-step SVG spotlight onboarding flow, one-time contextual tips, persistent *"Don't show tutorials again"* opt-out (`?` button to replay), and zero-dependency synthesized Web Audio SFX + subtle workshop ambience with Top Bar mute persistence.

---

## How to Play & Controls

### First-Run Flow
1. Launch the app and wait (or tap) past the animated nozzle boot screen to reach the **Title Screen**, then press **Play**.
2. Read or skip the 4-panel **Intro Storyboard** comic to enter your garage with Uncle Gus's deterministic **`1× Cable Clip` (`+25` Coins)** starter order waiting on the left Order Board.
3. Follow the non-blocking walkthrough: drag a **PLA Bag** onto the Recycler → sweep/tap the finished spool → open the **3D Printer** and print a **Cable Clip** → sweep/tap the finished print → press **Send** on Uncle Gus's card for Coins & XP (completing the walkthrough awards a `+25 XP` bonus to hit **Level 2** cleanly).

### Desktop & Trackpad Controls
- **Drag Raw Bags:** Click and drag a `PLA Bag` (or `PETG Bag`) from the bottom tray over one or more idle Recyclers to load them in one motion.
- **Sweep-to-Collect / Clear Failures:** Press and drag across finished spools, completed prints, or failed machines (`✕`) to collect or clear in a single sweep.
- **Inspect / Upgrade / Print:** Click a Recycler, 3D Printer, or CAD Workstation to open its right-hand Inspector Drawer. Click an adjacent glowing frontier tile to clear garage space.
- **Camera Pan & Zoom:** Drag empty canvas space (past an `8px` deadzone) to pan; use the **mouse wheel** or top-right **− / Fit / +** buttons (`0.5×`–`2.2×`) to zoom.

### Mobile Landscape Controls
- Designed for **landscape orientation** (includes an automatic portrait rotate guard plus an Android Chrome fullscreen toggle in the Top Bar).
- **Single-Finger Pan / Tap / Drag:** Drag the garage to pan, tap machines or frontier tiles to interact, sweep across ready pickups to collect, or drag raw bags from the bottom tray.
- **Two-Finger Pinch-to-Zoom:** Pinch anywhere on the canvas to zoom smoothly while panning around the two-finger midpoint (touch actions prevent unintended browser visual-viewport zoom on HUD overlays).
- **Collapsible Orders Drawer:** On compact landscape viewports, Customer Orders collapse into an **`Orders (3)`** pill on the left edge (pulsing green when a contract is ready to send).

---

## Tech Stack

Verified against [`package.json`](package.json):

| Layer | Technology |
| :--- | :--- |
| UI Framework | React (`^19.3.1`), React DOM (`^19.3.1`) |
| Language & Build | TypeScript (`^7.1.2`), Vite (`^8.4.4`), `@vitejs/plugin-react` (`^6.3.1`) |
| Game Canvas Engine | Phaser (`^4.3.0`) — 2:1 isometric projection (`128×64` px tiles) |
| State & Persistence | Zustand (`^5.1.0`) decoupled store + versioned JSON `localStorage` |
| Styling | Tailwind CSS v4 (`^4.3.5`) + `@tailwindcss/vite` (`^4.3.5`) |
| Visuals & Audio | Inline SVG UI + 3× oversampled Phaser SVG textures; procedural Web Audio API synth bank |

---

## Getting Started & Scripts

### Prerequisites
- **Node.js:** `v20+` recommended (`package.json` does not pin an `engines` field; verified with Node `v20.19.2`) and `npm`.
- **Python 3** (optional): only needed if re-running `npm run sprites` (`scripts/generate_sprites.py`).

### Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:5173/` (Vite is configured with `host: true` in `vite.config.ts` so devices on your local Wi-Fi can also test mobile landscape directly).

### Available `npm` Scripts
- `npm run dev` — Start the Vite development server on port `5173`.
- `npm run build` — Run TypeScript typechecking (`tsc --noEmit`) and build production assets into `dist/`.
- `npm run preview` — Serve the built `dist/` bundle locally via Vite Preview.
- `npm run typecheck` — Run `tsc --noEmit` without emitting files.
- `npm run sprites:sheet` — Validate all 36 character `<symbol>` portraits in `src/assets/sprites/charactersSprite.svg` and regenerate `docs/assets/character-sprite-sheet.svg`.
- `npm run sprites` — Run `python3 scripts/generate_sprites.py` to regenerate standalone geometric sprite files.

---

## Project Structure & Architecture

```text
.
├── AGENTS.md                        # Contributor architecture, SVG-first, audio & Git/PR rules
├── index.html                       # Viewport lock, PWA manifest link, page title ("Fine Print")
├── package.json                     # Dependencies and npm scripts
├── vite.config.ts                   # Vite + React + Tailwind CSS v4 configuration
├── public/
│   └── manifest.json                # Landscape fullscreen PWA manifest
├── scripts/
│   ├── build-character-sheet.mjs    # Validates 36 SVG portraits & outputs contact sheet SVG
│   └── generate_sprites.py          # Standalone low-poly SVG/asset generator
├── docs/
│   ├── assets/
│   │   └── character-sprite-sheet.svg
│   └── screenshots/                 # README preview screenshots
└── src/
    ├── App.tsx                      # Root layout shell, SVG <SpriteDefs />, HUD & overlay orchestration
    ├── index.css                    # Global viewport/overscroll rules & HUD animations
    ├── assets/
    │   ├── itemIcons.tsx            # Unified SVG ItemIcon / BlueprintIcon UI + Phaser texture map
    │   └── sprites/                 # Standalone SVGs + charactersSprite.svg (9×4 symbol sheet)
    ├── audio/
    │   ├── soundBank.ts             # Centralized procedural Web Audio synth definitions
    │   ├── soundEngine.ts           # Singleton AudioContext unlock, mute persistence & limiter
    │   └── ambientWorkshop.ts       # Randomized soft stepper/extruder background workshop cues
    ├── components/                  # HUD, OrderBoard, Barn StorageModal, CAD/Printer drawers, Story & Tutorial overlays
    ├── config/
    │   ├── gameConfig.ts            # Machines, materials, recipes, Barn tiers, breaker Watts, XP & frontier costs
    │   ├── customerPersonas.ts      # 9-character cast, order affinities, flavor quotes & delivery reactions
    │   ├── storyConfig.ts           # 4-panel Intro Comic & Season 1 milestone chapters
    │   └── tutorialConfig.ts        # 6-step walkthrough & contextual tip registry
    ├── game/
    │   ├── PrintFarmScene.ts        # Phaser isometric renderer, depth sorting, sweep & pinch camera
    │   ├── gridBridge.ts            # Zero-Phaser coordinate bridge for React drag & tutorial anchors
    │   └── textures.ts              # 3× oversampled SVG loader into Phaser textures
    ├── store/
    │   └── gameStore.ts             # Decoupled Zustand simulation, Date.now() timers & save migrations (v1→v9)
    └── utils/
        └── preventBrowserZoom.ts    # Global guard stopping accidental browser pinch/ctrl-wheel zoom
```

See [`AGENTS.md`](AGENTS.md) for the non-negotiable codebase conventions (decoupled store, timestamp timers, SVG-first assets, centralized Web Audio, tutorial registry, and PR workflow).

---

## Saves & Deployment Notes

- **Local Persistence:** Game state auto-saves every `3` seconds and on user actions to `localStorage` under key `printfarm_mvp_save_v1` (`SAVE_VERSION = 9`), with backward-compatible migrations across earlier save versions.
- **Cross-Origin Iframe Caveat (itch.io & Web Portals):** Because saves use `localStorage`, cross-origin embedded iframes (such as itch.io's HTML5 player or strict third-party storage browser settings) isolate or restrict `localStorage` by iframe origin/session unless played standalone or opened in its own window.
- **Static / itch.io HTML5 Build:**
  1. Run `npm run build` to emit the standalone bundle into `dist/`.
  2. Note that `vite.config.ts` currently uses Vite's default `/` asset base and [`index.html`](index.html) links `/manifest.json`. If deploying to a subpath or bundling `dist/` as an itch.io HTML5 `.zip`, set `base: './'` in `vite.config.ts` (and make the manifest path relative in `index.html`) before running `npm run build`.

---

## License & Contributing

- **License:** No dedicated `LICENSE` file is currently checked into this repository (all rights reserved by default unless a license is added later).
- **Contributing:** Follow the conventions in [`AGENTS.md`](AGENTS.md) — keep simulation logic decoupled in `src/store/gameStore.ts`, build new assets SVG-first (run `npm run sprites:sheet` if editing character portraits), verify `npm run build` passes cleanly, and open a Pull Request rather than merging directly to `main`.
