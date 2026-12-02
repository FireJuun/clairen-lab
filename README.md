# Clairen Lab — Rivals of Aether II (Patch 1.8.0)

An **offline-first tournament prep PWA** for Clairen players in *Rivals of Aether II* (Season 2 / Patch `1.8.0`). Built to be pulled up on a phone 60 seconds before a bracket set—even in convention center dead zones or Airplane Mode.

**Live App:** [https://clairen-lab.web.app](https://clairen-lab.web.app)

---

## Features & Design Philosophy

Tournament venues have notoriously unreliable cell reception, and players between games need scannable tactical rules—not walls of wiki prose. Clairen Lab is designed around three principles:

1. **Offline-First PWA:** Uses `vite-plugin-pwa` (Workbox) to precache the entire application shell, SVG assets, and all 18 opponent JSON dossiers on first load. Firebase Hosting serves hashed `/assets/**` immutably while keeping `index.html`, `sw.js`, and `manifest.webmanifest` on `no-cache` so patch updates roll out cleanly.
2. **Mobile-First Tournament Ergonomics:**
   - **Fixed 54px Top Header:** Active opponent badge + MU rating (tap to scroll to top), mobile roster switcher, global **3-way Move Display Mode** (`Icon` | `Icon+T` | `Text`), Quick Lab Notes overlay, and `?` Reference/Settings modal.
   - **Collapsible Top Cards + Sticky Quick-Jump Bar:**
     - **Moves** (collapses `N / F / U / D` Specials while keeping `Wt / Fall / FF / Run` and `1.7.3` weight factor visible)
     - **Season 2 Stage Matrix** (5 Starters + 5 Counterpicks with custom platform silhouettes, `✕ BAN` badges, expandable Clairen/Opponent notes, and `1.8.0` blastzone notes—wrapping cleanly in 3 columns on phones)
     - **⚡ 10-Second Pre-Set Card** (Neutral, Kill/Edgeguard, and `#1 Survival / DI` rules at a glance)
     - Scrolling past the top cards reveals a compact sticky `[ Moves | Stages | 10-Sec ]` quick-jump bar directly under the header; tapping any item expands it (if collapsed) and scrolls straight back to it.
   - **Sticky Footer → Top-Docked Matchup Tabs:** `Neutral` | `Advantage` | `Disadvantage` stays anchored as a thumb-friendly bottom footer while reading the top cards, then docks cleanly below `[ Moves | Stages | 10-Sec ]` as you scroll down into matchup detail (with horizontal touch-swipe on mobile).
3. **Visual Scannability & Zero-Ambiguity Notation:**
   - **Custom SVG Move Chips (`MoveChip.tsx`):** Automatically parses move names inside prose (`Tipper F-Strong`, `WD D-Strong`, `N-Spec`, `S-Pummel`, `Floorhug`, etc.) into color-coded chips with distinct shape motifs (ground bar vs. air wing-arc for Attacks, hex for Specials, hand/dashed-ring for Grab/Throws, diamond for Strongs, cyan `✦` for Clairen Tippers).
   - **Dual-Stick SVG DI Visualizer (`DualStickVisualizer.tsx`):** Shows Left Stick (`L`, cyan Trajectory DI) and Right Stick (`R`, amber ASDI / Floorhug / SSDI) per percent window on every enemy threat card.
   - **Throw Route Lookup:** Interactive `Throw × Opponent DI` selector (`U-Throw`, `B-Throw`, `F-Throw`, `S-Pummel` × `No DI`, `DI In`, `DI Out`).
   - **Local Lab Notes & JSON Backup:** Per-rival notes auto-save to `localStorage`, stay synced between the quick overlay (`n`) and inline accordion, and can be exported/imported as JSON via the `?` modal.

---

## How to Use

### In Bracket (Mobile)
- **Install to Home Screen:** Open [clairen-lab.web.app](https://clairen-lab.web.app) in Safari (iOS → Share → *Add to Home Screen*) or Chrome (Android → *Install App*) so all 18 matchups work completely offline.
- **Pick an Opponent:** Tap the top-left 4-square grid button to open the 3–4 column roster grid, search by name/code/element, or sort by `Name`, `Element`, `MU`, `Weight`, or `Fall`.
- **Switch Tabs:** Tap `Neutral`, `Advantage`, or `Disadvantage` in the sticky footer/bar, or swipe horizontally across the tab content.
- **Deep-Link Any Matchup:** URL query parameters stay synced automatically, e.g.:
  - `https://clairen-lab.web.app/?rival=loxodont&tab=disadvantage`
  - `https://clairen-lab.web.app/?rival=zetterburn&tab=neutral`

### Desktop Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus opponent search (switches to roster grid on mobile) |
| `1` / `2` / `3` | Switch to **Neutral** / **Advantage** / **Disadvantage** tab |
| `n` | Open Quick Lab Notes overlay for the current matchup |
| `Esc` | Close active modal or blur search input |

---

## Architecture: The 3-Tier Knowledge-to-PWA Pipeline

Rather than asking an LLM to hand-code giant HTML files every patch or manually maintaining prose inside React components, this project separates **knowledge synthesis**, **typed data**, and **UI rendering** into three distinct tiers:

```text
  [Raw Tournament Docs / Discord Labs / Spreadsheets / VODs]
                              │
                              ▼
  ┌────────────────────────────────────────────────────────┐
  │  Tier 1: Ingestion & Reconciliation (Gemini Notebook)  │
  │  • Synthesizes compendiums, frame sheets & patch notes │
  │  • Spots stale tech across patches (1.6.0 → 1.8.0)     │
  │  • Exports strict JSON matching rival-matchup-schema   │
  └───────────────────────────┬────────────────────────────┘
                              │ Validated JSON payloads
                              ▼
  ┌────────────────────────────────────────────────────────┐
  │  Tier 2: The Data Contract (Git + JSON + Vitest)       │
  │  • public/rival-matchup-schema.json                    │
  │  • src/data/matchups/[rival].json (all 18 dossiers)    │
  │  • src/lib/matchupLoader.ts (Vite eager import.meta)   │
  │  • src/lib/matchupLoader.test.ts (74 integrity tests)  │
  └───────────────────────────┬────────────────────────────┘
                              │ Bundled & precached at build
                              ▼
  ┌────────────────────────────────────────────────────────┐
  │  Tier 3: The PWA Shell (Built with Antigravity)        │
  │  • Vite 6 + React 19 + TypeScript + Tailwind CSS v4    │
  │  • Zustand state + Workbox Service Worker              │
  │  • Deployed to Firebase Hosting                        │
  └────────────────────────────────────────────────────────┘
```

### Periodic Post-Patch Maintenance Workflow

When a new *Rivals of Aether II* patch drops (e.g., `1.9.0`):

1. **Ingest Patch Notes in Gemini Notebook:** Add the new patch notes and updated community lab docs/spreadsheets to the Notebook.
2. **Reconcile & Export Diffs:** Prompt the Notebook to check which matchups were affected by frame-data, knockback, grab, or stage changes and output updated JSON conforming to `public/rival-matchup-schema.json`:
   > *"Using the updated Patch 1.9.0 notes and existing lab compendiums, identify what changed for Clairen vs. [Character] (physics, OoS safety, throw routes, DI windows, stage scores) and output strictly valid JSON conforming to `rival-matchup-schema.json`."*
3. **Update Individual JSON Files:** Replace or edit only the affected `src/data/matchups/[character].json` files (single source of truth—no UI code changes needed unless new UI features are desired).
4. **Verify & Ship:**
   ```bash
   npm test        # Runs all 74 contract & schema integrity tests
   npm run deploy  # Runs tsc -b && vite build && firebase deploy --only hosting
   ```

---

## Project Structure

```text
clairen-lab/
├── public/
│   ├── rival-matchup-schema.json   # JSON Schema contract for all matchup dossiers
│   ├── favicon.svg / pwa-*.png     # PWA icons
├── src/
│   ├── components/
│   │   ├── Header.tsx              # Fixed 54px header, 3-way move toggle, modals
│   │   ├── RosterSidebar.tsx       # Desktop 260px sidebar + mobile 3–4 col grid
│   │   ├── HeroCard.tsx            # Identity, physics stats, collapsible specials
│   │   ├── StageBar.tsx            # Collapsible Season 2 stage matrix (wrapping grid)
│   │   ├── StageSilhouette.tsx     # SVG platform layouts for all 10 stages
│   │   ├── PhoneCard.tsx           # Collapsible 10-Second Pre-Set Card
│   │   ├── NeutralTab.tsx          # Gameplan, NFZ callout, avoids, tools, OoS accordion
│   │   ├── AdvantageTab.tsx        # Combo calibration, edgeguard, Throw × DI lookup, BnBs
│   │   ├── DisadvantageTab.tsx     # Enemy threat cards + percent window Dual-Stick DI
│   │   ├── DualStickVisualizer.tsx # Octagonal L-stick & R-stick SVG renderer
│   │   ├── MoveChip.tsx            # Global move SVG renderer + inline prose parser
│   │   ├── LabNotesAccordion.tsx   # Inline per-character localStorage notes
│   │   ├── CastMatrixAccordion.tsx # Sortable 18-rival physics & MU table
│   │   ├── NotesModal.tsx          # Quick Lab Notes <dialog> overlay (hotkey: n)
│   │   ├── InfoModal.tsx           # ? Modal (Icon/DI Key, Patch notes, JSON backup)
│   │   └── ModalDialog.tsx         # Accessible native <dialog> with light-dismiss fallback
│   ├── data/
│   │   ├── stages.ts               # Season 2 10-stage metadata & 1.8.0 BZ notes
│   │   └── matchups/               # Single source of truth: 18 individual JSON files
│   ├── lib/
│   │   ├── matchupLoader.ts        # Vite import.meta.glob loader
│   │   ├── matchupLoader.test.ts   # Vitest integrity suite (74 tests)
│   │   └── rosterUtils.ts          # Element themes, MU badges, sorting
│   ├── store/useLabStore.ts        # Zustand store (URL sync, localStorage, UI state)
│   ├── types/matchup.ts            # TypeScript interfaces matching the JSON schema
│   └── App.tsx                     # App shell, sticky quick-jump bar, hotkeys, touch swipe
├── firebase.json                   # Firebase Hosting SPA rewrites & PWA cache headers
├── .firebaserc                     # Firebase project mapping
└── vite.config.ts                  # Vite + Tailwind v4 + Workbox PWA config
```

---

## Local Development & Deployment

### Prerequisites
- Node.js 20+
- (Optional, for hosting) Firebase CLI (`firebase login`)

### Commands

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Run all 74 matchup contract & schema tests
npm test

# Type-check and build production PWA (outputs to dist/)
npm run build

# Preview production PWA build locally
npm run preview

# Build and deploy to Firebase Hosting
npm run deploy
```

---

## How to Recreate This App for Another Character

Because all matchup knowledge lives cleanly in JSON files and the UI shell is data-driven, you can fork this repo to build **Zetterburn Lab**, **Ranno Lab**, **Kragg Lab**, etc., in an afternoon:

1. **Fork & Rename Project Metadata**
   - Update `name` and scripts in `package.json`, the app title/icons in `index.html` and `public/`, and the PWA manifest in `vite.config.ts`.
   - Point `.firebaserc` to your own Firebase Hosting project (or deploy `dist/` to Netlify, Vercel, or Cloudflare Pages).

2. **Build Your Character's Gemini Notebook (Tier 1)**
   - Upload your character's Discord compendiums, Dragdown Wiki pages, frame-data sheets, throw/kill-confirm spreadsheets, and the latest patch notes into a new Gemini Notebook.
   - Feed `public/rival-matchup-schema.json` into the Notebook as the target output contract and prompt it to generate one JSON file per opponent.

3. **Replace `src/data/matchups/*.json` (Tier 2)**
   - Swap in your character's 18 opponent JSON dossiers (keeping the exact file slugs expected in `src/lib/matchupLoader.test.ts`).
   - Run `npm test` to verify every opponent has valid physics telemetry, 10 evaluated stages, OoS punishes, a 10-second pre-set card, and valid Dual-Stick DI directions.

4. **Customize Character-Specific UI Touches (Tier 3)**
   - **Character Gimmick Callout:** In `src/components/NeutralTab.tsx`, rename the `No-Fun Zone (NFZ) Interaction` box (`neutral.nfz` field) to match your main's signature mechanic (e.g., *Burn & Shine Interaction*, *Poison & Bubble Setup*, *Pillar & Rock Control*, *Smoke Economy*).
   - **OoS Frame Cutoffs:** Update the Clairen OoS threshold strip in `src/components/NeutralTab.tsx` and `src/components/InfoModal.tsx` (`Shield Grab f8 · WD OoS 12f · ...`) and the `WD ...` move tooltips in `src/components/MoveChip.tsx` to your character's exact frame data.
   - **Move Tokens & Accent Theme:** Adjust `MOVE_META` / `PROSE_MOVE_RE` in `src/components/MoveChip.tsx` if your character has unique move shorthand (e.g., `Shine`, `Fireball`, `Pillar`, `Tipper ✦`), and swap the cyan plasma accents in `src/index.css` and component classes to your character's elemental palette.
   - **Storage Keys & Patch Notes:** Rename `STORAGE_KEYS` in `src/store/useLabStore.ts`, update `HeroCard.tsx` (`Clairen vs ...` label and Dragdown Wiki link), and update the `Patch` tab copy in `src/components/InfoModal.tsx`.

---

## License

This project is licensed under the **Functional Source License, Version 1.1, MIT Future License (`FSL-1.1-MIT`)**. See [LICENSE.md](./LICENSE.md) for the full terms.

In short: you are free to use, study, modify, fork (including recreating this app for other characters or games), and share this software for any non-competing purpose, and each release automatically converts to the permissive **MIT License** two years after publication.
