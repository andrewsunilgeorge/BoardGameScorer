# Board Game Scorer — Product & Technical Specification

> **Status:** v1.4.0 (Phase 1 & Phase 2 Skull King Implemented & Deployed)  
> **Scope:** Phase 1 (Generic Board Game Scorer, Multi-Language Support, Settings, PWA) & Phase 2 Extensible Game Mode Architecture

---

## 1. Overview & Vision

**Board Game Scorer** is a responsive, offline-first Progressive Web App (PWA) designed for both **mobile and desktop** use around the gaming table.

- **Phase 1 (Core / Generic Mode):** A fast, zero-friction generic scoring app for any board or card game. Users can manage minimalist player lists and reusable player groups, stage points per player via inline `+/-` controls or a numeric pad and finalize each round together, see live auto-sorted rankings on compact full-name player cards, abandon or finish games, and track match history.
- **Phase 2 (Specific Game Modes):** An extensible plugin architecture built into the core from Day 1 so game-specific scoring interfaces and rule engines (such as *Flip 7*, *Skyjo*, and *Uno*) can be added cleanly without refactoring core storage, state, or UI shells. Detailed rule specifications for individual Phase 2 games will be defined in a separate follow-up document.

---

## 2. Platform, Tech Stack & Architecture

### 2.1 Technology Choices

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | React 19 + TypeScript | Strong typing for plugin contracts, fast ecosystem, maintainable component architecture. |
| **Build Tool** | Vite | Fast dev server, optimized production bundles, native PWA plugin support. |
| **Styling** | Tailwind CSS v4 | Utility-first responsive design, class-based Light/Dark theming, consistent spacing/typography. |
| **Animations** | Framer Motion | Smooth animated layout reordering when finalized rounds change player ranks. |
| **Local Storage** | Dexie.js (IndexedDB) | Structured, reactive, offline-first local storage with schema versioning and zero login friction. |
| **PWA / Offline** | `vite-plugin-pwa` (Workbox) | Installable on iOS, Android, and Desktop; full offline asset caching. |
| **Internationalization** | `i18next` + `react-i18next` + `i18next-browser-languagedetector` | Industry-standard i18n with namespace support (ideal for Phase 2 game plugins) and instant locale switching. |
| **Routing** | React Router (`BrowserRouter`) | Clean root-level client-side navigation across Play, Players & Groups, History, and Settings. |
| **Hosting / Deployment** | Vercel (`vercel.json`) | Auto-deploys `main` and PR previews at root `/` with SPA rewrites and PWA `sw.js` cache headers. |

### 2.2 High-Level Module Structure

```text
src/
├── app/                    # App shell, router, providers (Theme, i18n, Storage)
├── domain/                 # Pure TypeScript types, ranking & scoring engine
│   ├── models.ts           # Player, PlayerGroup, GameSession, ScoreEntry, AppSettings
│   ├── ranking.ts          # Live rank calculation & tie handling
│   └── plugins/            # Phase 2 GameModePlugin contracts & registry
│       ├── types.ts
│       ├── registry.ts
│       └── generic/        # Built-in default Generic mode plugin
├── storage/                # Local-first repository abstraction (cloud-sync ready)
│   ├── interfaces.ts       # Repository contracts
│   └── dexie/              # IndexedDB implementation via Dexie.js
├── i18n/                   # i18next config & locale bundles
│   ├── index.ts
│   └── locales/
│       ├── en/             # English translations (common, settings, generic, ...)
│       └── fr/             # French translations (common, settings, generic, ...)
├── features/
│   ├── game/               # New game setup, active scoreboard, numpad, Score Round flow
│   ├── players/            # Players & Groups management
│   ├── history/            # Match History & simple win counts
│   └── settings/           # Modular Settings page (Language, Theme, extensible sections)
└── components/             # Shared UI primitives (buttons, modals, sheets, cards)
```

---

## 3. Data Model & Storage Layer

### 3.1 Local-First, Cloud-Sync-Ready Design

All data is persisted locally in IndexedDB so the app works immediately offline with no account required. To prepare for optional cloud sync in the future:

1. **UUID Primary Keys:** All entities use client-generated UUID v4 identifiers (`crypto.randomUUID()`).
2. **Timestamps:** Entities track `createdAt` and `updatedAt` (ISO-8601 UTC strings).
3. **Repository Abstraction:** UI and domain logic interact exclusively with async repository interfaces (`PlayerRepository`, `GroupRepository`, `GameSessionRepository`, `SettingsRepository`), never directly with IndexedDB calls.

### 3.2 Core Entities

```ts
export type WinCondition = 'highest' | 'lowest';
export type GameStatus = 'active' | 'completed';
export type ThemePreference = 'system' | 'light' | 'dark';
export type SupportedLocale = 'en' | 'fr';

export interface Player {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerGroup {
  id: string;
  name: string;
  playerIds: string[];        // Ordered list of saved Player IDs
  createdAt: string;
  updatedAt: string;
}

export interface GamePlayer {
  playerId: string;           // References Player.id (or ephemeral UUID for a one-off guest)
  nameSnapshot: string;       // Preserved so Match History remains intact if a player is renamed/deleted
  isGuest: boolean;
  seatOrder: number;          // Original order (used in "Score Round" flow & tie-breaking fallback)
}

export interface ScoreEntry {
  id: string;
  roundNumber: number;        // 1-indexed round number (increments per round or ad-hoc entry)
  playerId: string;
  delta: number;              // Positive or negative point change
  note?: string;              // Optional short label
  metadata?: Record<string, unknown>; // Phase 2: structured breakdown (e.g., cards, bonuses, penalties)
  createdAt: string;
}

export interface GameRules {
  winCondition: WinCondition; // 'highest' (default) | 'lowest'
  startingScore: number;      // Default: 0
  targetScore: number | null; // Optional threshold that triggers end-of-game prompt
}

export interface GameSession {
  id: string;
  gameModeId: string;         // Default: 'generic'; Phase 2: 'flip7', 'skyjo', 'uno', etc.
  title?: string;             // Optional session label (defaults to game mode name)
  groupId?: string | null;    // Optional reference if started from a saved PlayerGroup
  groupNameSnapshot?: string; // Preserved for group win stats in Match History
  status: GameStatus;
  rules: GameRules;
  modeConfig: Record<string, unknown>; // Phase 2: game-specific rule options
  players: GamePlayer[];
  entries: ScoreEntry[];      // Source of truth for scores; totals are derived from startingScore + sum(delta)
  winnerIds: string[];        // Populated on completion (supports ties)
  playedDate?: string;        // Selected local date (YYYY-MM-DD, defaults to current date)
  startedAt: string;
  completedAt?: string | null;
  updatedAt: string;
}

export interface AppSettings {
  id: 'default';
  locale: SupportedLocale | 'auto'; // 'auto' detects browser language with fallback to 'en'
  theme: ThemePreference;           // Default: 'system'
  updatedAt: string;
}
```

> **Single Source of Truth for Scores:** A player's current total is always computed as `rules.startingScore + sum(entries where entry.playerId === id)`. Editing or deleting a past `ScoreEntry` immediately and deterministically updates totals and rankings.

---

## 4. Phase 1: Generic Board Game Scorer

### 4.1 Players & Groups (Minimalist)

- **Players:**
  - Minimalist model: **Name only** (trimmed, non-empty, case-insensitive duplicate warning).
  - CRUD operations: create, rename, and delete players.
  - Deleting a saved player does **not** erase past match history (historical sessions rely on `nameSnapshot`).
- **Groups:**
  - A named, reusable list of saved players (e.g., *"Family"*, *"Friday Night"*).
  - CRUD operations: create group, rename group, add/remove players in group, delete group.
  - **One-Tap Load:** Selecting a group during New Game setup populates all its players automatically.
  - **Session-Only Tweaks:** Users can toggle individual group members off or add a quick one-off guest player for that specific game without modifying the saved group.

### 4.2 New Game Setup

Before starting a game, the user configures:
1. **Game Mode & Date:**
   - **Game Mode Dropdown (`<select>`):** Defaults to **Generic Scorer** and lists all registered Phase 2 modes (e.g., **Skull King**), with the selected mode's description shown below.
   - **Date Selector (`<input type="date">`):** Defaults to the current local date (`YYYY-MM-DD`), saved as `playedDate` on `GameSession` and displayed in Match History.
   - **Game Name (Optional):** Custom session title (defaults to the game mode name).
   - **Mode-Specific Options:** Rendered dynamically via `plugin.ConfigComponent` when provided.
2. **Players & Table Seat Order:**
   - Pick a saved **Group** (one tap) and/or select individual **Players** or quick-add a **Guest** player by name. Minimum 1 player (typically 2+).
   - Selected players appear in a **numbered clockwise Seat Order list** (`1, 2, 3, …`) with **Move Up (`↑`) / Move Down (`↓`)** controls, a one-tap **Shuffle** button, and a **1st Dealer** badge on Seat #1.
3. **Game Rules** *(shown when allowed by `plugin.allowRuleOverrides`)*:
   - **Win Condition:** Highest score wins (default) or Lowest score wins.
   - **Starting Score:** Default `0` (supports positive or negative starting values).
   - **Target Score:** Optional numeric threshold (empty = no target / play until manually ended).
4. **Active Game Guard:** Because the app maintains **one active game at a time**, an active session resumes automatically until finished or abandoned.

### 4.3 Active Game Scoreboard & Live Ordering

#### Always-On Live Auto-Sorting & Compact Full-Name Cards
- Player cards are **always sorted live by current rank** according to `rules.winCondition`:
  - `highest`: descending score (highest at top).
  - `lowest`: ascending score (lowest at top).
- **Tie Handling:** Standard competition ranking (`1, 1, 3`). Tied players share the same rank badge and remain in stable `seatOrder` relative to each other.
- **Compact 2-Row Card Layout (Mobile-Optimized):**
  - Designed to fit as many players on screen as possible without scrolling while guaranteeing the **full player name is always visible** (never truncated, even on narrow mobile viewports):
    - **Row 1:** Compact rank pill (`#1`, `Tied #2`), full unwrapped player name (`break-words`), and player history button.
    - **Row 2:** Large tabular score + staged round delta badge (tappable to open the Numeric Pad) on the left, and compact `-1` / `+1` buttons on the right.
  - Uses a single-column stack on mobile and a responsive 2-column grid on tablets/desktops.
- **Smooth Reordering:** Cards stay stable while staging scores during a round, then animate smoothly into their new ranked positions when the round is finalized.

#### Staged Per-Player Scoring & Finalize Round Workflow
Rather than a sequential step-by-step wizard, scoring works directly on the player cards:

1. **Adjust Scores for the Current Round (Staged):**
   - **Inline Quick `+/-` Buttons:** `-1` and `+1` buttons on each card adjust that player's staged delta for the current round.
   - **Tap-to-Open Numeric Pad (modal / mobile bottom sheet):** Tapping a player's name or score opens a thumb-friendly numeric pad pre-filled with their current staged round delta:
     - Sign toggle (`+` / `-`), digits `0–9`, Backspace, Clear (allowing reset back to `0`).
     - Quick preset chips (`+1`, `+5`, `+10`, `-1`, `-5`, `-10`).
     - Live preview of `Current Score ± Delta = New Total` and full desktop keyboard support (`0–9`, `+`, `-`, `Backspace`, `Enter`, `Esc`).
   - A quick **Reset** button appears in the action bar whenever staged changes exist so the current round's inputs can be cleared in one tap.
2. **Finalize Round (`Finalize Round N`):**
   - The **Finalize Round N** button is **always enabled**:
     - **With score changes:** Immediately commits all changed players' entries together under Round `N` (no popup), persists to IndexedDB, clears staged deltas, and animates the cards into their updated live ranks.
     - **With zero score changes:** Displays an in-app **Zero-Change Round Warning** modal (*"No score changes in Round N"*) offering **Cancel** or **Finalize with 0 pts**. Confirming logs a `0`-point round for Round `N`, advances the round counter to `N+1`, and remains undoable in one tap.

#### Score History, Editing & Undo
- **Quick Undo:** Top-bar Undo button reverses the entire most recently finalized round batch (all entries sharing the same commit timestamp) in one tap.
- **Per-Player & Full Game History:**
  - Tapping a player's history icon opens their chronological score log (`Round #`, `Delta`, `Running Total`).
  - A game-level **Round Log** view displays all rounds across players.
  - Users can **edit** or **delete** any past entry, automatically recalculating totals and re-sorting ranks.

#### Target Score, Finish & Abandon Game
- **Target Score Banner:** If `targetScore` is configured and one or more players reach or cross it (`>= targetScore` when counting up, or `<= targetScore` when counting down), a non-blocking banner highlights the trigger with **Finish** and **Keep Playing** actions.
- **Finish Game:** Saves the completed session (with final `winnerIds`) to Match History and displays the **Game Summary Screen** (final ranked podium, **Play Again** with same players/group/rules, **New Game**, and **View History**).
- **Abandon Game:** Dedicated **Abandon** button in the active game header prompts for confirmation and deletes the active session without saving it to Match History, returning directly to New Game Setup.

### 4.4 Auto-Save & Match History

- **Continuous Auto-Save:** Every score commit, edit, undo, or rule change writes immediately to IndexedDB. Refreshing or closing the browser/PWA resumes the exact active session automatically.
- **Match History:**
  - Lists all completed `GameSession` records (most recent first) showing date, game mode, group/players, and winner(s).
  - Tapping a past match opens its read-only final standings and round log.
  - **Simple Win Counts:** Displays total wins and games played per **Player** and per **Group** (accessible from History and/or the Players & Groups views).

---

## 5. Multi-Language Support (i18n) & Settings Page

### 5.1 Multi-Language Support

- **Initial Languages:** **English (`en`)** and **French (`fr`)**.
- **Detection & Persistence:**
  - On first launch (`locale: 'auto'`), detect the browser's preferred language (`navigator.languages`). If French (`fr*`), select French; otherwise default to English (`en`).
  - Users can override the language at any time in **Settings**; the choice is persisted in `AppSettings` and applied immediately without a page reload.
- **Formatting & Standards:**
  - All user-visible strings (UI labels, buttons, empty states, validation messages, game rules, and Phase 2 plugin strings) must live in translation bundles—no hardcoded UI copy in components.
  - Numbers and dates use `Intl.NumberFormat` and `Intl.DateTimeFormat` aligned with the active locale.
  - HTML `<html lang="...">` attribute updates dynamically when the locale changes.
- **Extensibility:** Adding a new language requires only adding a new locale folder (`src/i18n/locales/<lang>/`) and registering it in the supported locales list.

### 5.2 Settings Page

A dedicated **Settings** page is included in the primary navigation and structured as a modular list of sections so new capabilities can be added cleanly over time.

#### Phase 1 Settings Sections
1. **Language (`Langue`):**
   - Selector for **English** / **Français** (plus optional *System Default*).
2. **Appearance (`Apparence`):**
   - Theme selector: **System** (default), **Light**, **Dark**.
3. **About / App Info:**
   - App version, offline/PWA install status.

#### Planned / Extensible Settings Slots (Future-Ready)
The Settings page layout is intentionally organized into pluggable section groups so future features drop in without redesign:
- **Scoring Preferences** (e.g., customizable numpad quick presets, auto-sort debounce timing, keep screen awake / Wake Lock toggle).
- **Data & Backup** (JSON export/import, clear history).
- **Cloud Sync / Account** (when optional remote sync is added).

---

## 6. UI/UX & Responsive Design

### 6.1 Tabletop-First Visual Design

- **Theme:** System-matched **Light** and **Dark** modes with manual toggle in Settings.
- **Readability:** High-contrast palette (WCAG AA+), bold `tabular-nums` typography for scores so numbers stay aligned and legible from across a table.
- **Touch Ergonomics:** Minimum `44×44px` tap targets for all scoring buttons, numpad keys, and navigation controls.

### 6.2 Responsive Layouts

| Viewport | Navigation | Active Scoreboard Layout | Numpad / Round Entry |
| :--- | :--- | :--- | :--- |
| **Mobile (`< 768px`)** | Fixed bottom tab bar (`Play`, `Players`, `History`, `Settings`) | Single-column full-width player cards with large score & inline `+/-` | Slide-up bottom sheet |
| **Desktop / Tablet (`>= 768px`)** | Persistent left sidebar or clean top nav bar | Centered readable column or responsive 2-column grid (preserving clear rank order `#1`, `#2`, ...) | Centered modal dialog + full keyboard support (`0–9`, `+`, `-`, `Enter`, `Esc`) |

---

## 7. Phase 2: Extensible Game Mode Plugin Architecture

To ensure Phase 2 specific board games (such as *Flip 7*, *Skyjo*, and *Uno*) integrate seamlessly without rewriting Phase 1 code, the scoring engine and UI are built around a **Game Mode Plugin** contract from Day 1.

The Phase 1 **Generic** scorer is itself implemented as the default plugin (`id: 'generic'`).

### 7.1 Plugin Contract

```ts
import type { ComponentType } from 'react';
import type { GameRules, GameSession, ScoreEntry } from '../models';

export interface RoundEntryProps {
  session: GameSession;
  roundNumber: number;
  onCommitRound: (entries: Omit<ScoreEntry, 'id' | 'createdAt'>[]) => void;
  onCancel: () => void;
}

export interface ModeConfigProps {
  config: Record<string, unknown>;
  onChange: (nextConfig: Record<string, unknown>) => void;
}

export interface EndGameCheckResult {
  shouldPromptEnd: boolean;
  reasonKey?: string;               // i18n key explaining why end-of-game triggered
  leadingPlayerIds: string[];
}

export interface GameModePlugin {
  /** Unique stable identifier (e.g., 'generic', 'flip7', 'skyjo', 'uno') */
  id: string;

  /** i18n namespace & keys (supports 'en', 'fr', and future locales) */
  i18nNamespace: string;
  nameKey: string;
  descriptionKey: string;

  /** Default rules pre-filled in New Game Setup */
  defaultRules: GameRules;
  defaultModeConfig: Record<string, unknown>;

  /** Whether users may override winCondition / targetScore / startingScore in setup */
  allowRuleOverrides?: {
    winCondition?: boolean;
    startingScore?: boolean;
    targetScore?: boolean;
  };

  /** Whether inline quick +/- buttons on player cards are enabled in this mode */
  allowInlineQuickAdjust: boolean;

  /** Optional custom setup controls for game-specific variants (e.g., Uno scoring variant) */
  ConfigComponent?: ComponentType<ModeConfigProps>;

  /**
   * Custom Round Entry / Calculator UI.
   * For Generic mode, this is the sequential numeric pad round entry.
   * For Phase 2 modes, this can be a card picker, modifier calculator, or cross-player round form.
   */
  RoundEntryComponent: ComponentType<RoundEntryProps>;

  /**
   * Optional cross-player round validation & transformation hook.
   * Runs before committing a round to apply game rules that depend on all players' inputs
   * (e.g., doubling a player's round score if they didn't have the lowest score, or awarding
   * opponents' remaining points to the round winner).
   */
  computeRoundEntries?: (
    rawEntries: Omit<ScoreEntry, 'id' | 'createdAt'>[],
    session: GameSession
  ) => Omit<ScoreEntry, 'id' | 'createdAt'>[];

  /** Evaluates whether the game's end condition has been reached after a round/entry */
  checkEndGame?: (session: GameSession) => EndGameCheckResult;

  /** Optional custom formatter for displaying structured ScoreEntry.metadata in the round log */
  formatEntrySummary?: (entry: ScoreEntry, t: (key: string, opts?: Record<string, unknown>) => string) => string;
}
```

### 7.2 Game Mode Registry

- A central `GameModeRegistry` registers available `GameModePlugin` instances at app startup.
- **New Game Setup** dynamically renders the list of registered modes (defaulting to `'generic'`).
- **Active Scoreboard** delegates round entry, end-of-game checks, and history entry summaries to the active session's plugin (`registry.get(session.gameModeId)`).
- **i18n Integration:** Each plugin registers its own translation resources under `plugin.i18nNamespace` for all supported locales (`en`, `fr`).

### 7.3 Phase 2 Scope Note

Concrete rule sets, card calculators, and variant options for specific board/card games (starting with **Flip 7**, **Skyjo**, and **Uno**) will be documented in a dedicated Phase 2 specification once Phase 1 is complete.

---

## 8. PWA, Offline & Deployment Requirements

- **Web App Manifest:** App name, short name, standalone display mode, theme colors (light/dark), and responsive app icons.
- **Service Worker (`vite-plugin-pwa`):**
  - Precaches all JS, CSS, HTML, fonts, and locale bundles so the app launches and operates 100% offline.
  - Safe update strategy (`autoUpdate`) with `Cache-Control: public, max-age=0, must-revalidate` on `/sw.js`.
- **Zero Network Dependency:** All Phase 1 functionality (players, groups, scoring, history, settings, EN/FR switching) works completely offline.
- **Deployment (Vercel):** Hosted via Vercel using `vercel.json` (Vite framework preset, `npm run build` → `dist`, SPA catch-all rewrite to `/index.html`, automatic `main` deploys and PR preview URLs).

---

## 9. Phased Delivery Roadmap

### Phase 1 — Core Generic Scorer (Completed)
1. **Project Foundation:** Vite + React + TypeScript + Tailwind CSS v4 + PWA setup, Dexie.js database & repository layer, Theme provider, `i18next` (`en` & `fr`) setup, and Vercel deployment config.
2. **Players & Groups:** Minimalist player CRUD, reusable player group CRUD, one-tap loading with per-game guest overrides.
3. **Generic Game Mode & Active Scoreboard:** New game setup, `GameModePlugin` interface + `GenericGameMode`, compact 2-row full-name player cards with animated live rank sorting, staged inline `+/-` & numeric pad scoring, always-enabled **Finalize Round** (with zero-change round warning modal), **Abandon** without saving, Undo & editable score history, target score detection, and game summary screen.
4. **Match History & Settings:** Auto-save/resume active game, completed match archive with player/group win counts, modular Settings page (Language + Theme).
5. **Polish & Verification:** Mobile + desktop responsiveness, form/button alignment, keyboard support on desktop, offline PWA build, and English & French translation coverage.

### Phase 2 — Specific Board Game Modes (In Progress)
1. **Core Base Enhancement — Table Seat Order & Rotating Dealer:** Promoted `getDealerPlayerId` and the rotating **Dealer** badge to the core engine and **Generic Scorer** so all round-based games inherit clockwise dealer tracking automatically from New Game Setup.
2. **Skull King (Completed):** See [PHASE2_SKULL_KING.md](./PHASE2_SKULL_KING.md) — Standard & Rascal's scoring, round schedules, two-step Bidding → Tricks & Bonuses scoreboard, Kraken toggle, guided Bonus Picker, rotating Dealer badge, and EN/FR translations.
3. **Akropolis (Completed):** See [PHASE2_AKROPOLIS.md](./PHASE2_AKROPOLIS.md) — Suspense-preserving category-by-category scorecard (Houses, Markets, Barracks, Temples, Gardens, Stones), optional Level 1/2/3 helper, individual Base Variants (auto-doubling Houses ≥ 10), Athena expansion (5 pts/stone), official Stones tie-breaker, and EN/FR translations.
4. **Five Crowns (Completed):** See [PHASE2_FIVE_CROWNS.md](./PHASE2_FIVE_CROWNS.md) — Standard 11 rounds (`3 → K`) or custom range, rotating wild cards (20 pts) & Jokers (50 pts), lowest-score-wins live standings, rotating Dealer badge, interactive Card Calculator + Numpad modal, one-tap `Out (0)` button, and EN/FR translations.
5. **Upcoming Modes:** Author dedicated Phase 2 specs and `GameModePlugin` implementations for **Flip 7**, **Skyjo**, and **Uno**.
