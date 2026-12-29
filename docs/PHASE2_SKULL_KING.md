# Phase 2 Specification — Skull King Game Mode

> **Status:** v1.0  
> **Plugin ID:** `skull-king`  
> **Parent Spec:** [SPEC.md](./SPEC.md)

---

## 1. Overview

**Skull King** is the first Phase 2 specific board/card game mode built on top of the `GameModePlugin` architecture. It provides a dedicated, mobile-friendly two-step round workflow (**Bidding → Tricks Won & Bonuses**), automatic score calculation for both **Standard** and **Rascal's** scoring, a **Kraken played** toggle for accurate trick counting, a guided **Skull King Bonus Picker**, a rotating **Dealer** indicator driven by physical table `seatOrder`, and full **English (`en`) & French (`fr`)** localization.

---

## 2. Game Setup & Configuration

### 2.1 Seat Order UI (Shared Enhancement in `NewGameSetup`)
To ensure accurate dealer rotation around the physical table:
- The selected players list in **New Game Setup** is a compact **numbered Seat Order list** (`1, 2, 3, …`) representing clockwise table order.
- Each row provides **Move Up (`↑`)** and **Move Down (`↓`)** buttons (reliable on mobile touchscreens) plus a remove (`×`) button.
- A one-tap **Shuffle** button randomizes seat order (and first dealer).
- **Seat #1 (`seatOrder = 0`)** is tagged as **1st Dealer** during setup.
- **Dealer Rotation Formula:** For Round `R` (1-indexed), the dealer is the player with `seatOrder === (R - 1) % players.length`.

### 2.2 Skull King Mode Options (`modeConfig`)

```ts
export type SkullKingScoringSystem = 'standard' | 'rascal';
export type SkullKingRoundPreset = 'standard10' | 'short5_odd' | 'short5_high' | 'custom';

export interface SkullKingConfig {
  scoringSystem: SkullKingScoringSystem; // Default: 'standard'
  roundPreset: SkullKingRoundPreset;     // Default: 'standard10'
  customRoundsCount: number;             // Used when roundPreset === 'custom' (1..15, default 10)
}
```

#### Round Schedule Presets (`cardsPerRound[]`)
| Preset | Rounds | Cards per Round |
| :--- | :--- | :--- |
| **Standard (10 Rounds)** *(default)* | 10 | `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]` |
| **Skirmish (5 Rounds: 1–9)** | 5 | `[1, 3, 5, 7, 9]` |
| **Avoid the Fight (5 Rounds: 6–10)** | 5 | `[6, 7, 8, 9, 10]` |
| **Custom** | `N` (`1–15`) | `[1, 2, …, N]` |

- **Fixed Core Rules:** `winCondition: 'highest'`, `startingScore: 0`, `targetScore: null`. Game completion is prompted automatically once all scheduled rounds are finalized.

---

## 3. Scoring Rules

### 3.1 Standard Skull King Scoring (Default)
Let `cards` be the number of cards dealt in the current round, `bid` the player's bid (`0..cards`), `tricks` the tricks won (`0..cards`), and `bonus` the player's entered bonus points (`>= 0`).

- **If `bid > 0`:**
  - Exact hit (`tricks === bid`): `+(20 × bid) + bonus`
  - Missed (`tricks !== bid`): `-10 × |bid - tricks|` *(bonus silently ignored)*
- **If `bid === 0`:**
  - Exact hit (`tricks === 0`): `+(10 × cards) + bonus`
  - Missed (`tricks > 0`): `-(10 × cards)` *(bonus silently ignored)*

### 3.2 Rascal's Scoring (Optional)
Let `diff = |bid - tricks|`:
- **Direct Hit (`diff === 0`):** `+(10 × cards) + bonus`
- **Glancing Blow (`diff === 1`):** `+(5 × cards) + Math.floor(bonus / 2)`
- **Complete Miss (`diff >= 2`):** `0` *(bonus silently ignored)*

---

## 4. Two-Step Round Workflow & Mobile UI

### 4.1 Card Layout & Live Standings
- Player cards remain in **live auto-sorted ranked order** (re-sorting smoothly with Framer Motion when each round is finalized).
- Uses the same **compact 2-row full-name card layout** (no name truncation on mobile; 1-column on mobile, 2-column grid on tablets/desktops).
- The current round's dealer displays a subtle **Dealer** badge on Row 1.
- Header shows **Round `R` / `Total` · `cards` cards**.

### 4.2 Step 1 — Bidding Phase
- Each player card displays a compact **`-` / `value` / `+`** stepper (`0` to `cardsInRound`, starting at `0`).
- Tapping the bid number opens a compact **`0..cardsInRound` quick-pick pill modal** for one-tap selection.
- Action bar displays a live **`Total Bids: X / Y`** pill alongside a primary **Lock Bids / Start Round** button.
- Bids remain editable even after moving to Step 2 (via a **"Back to Bids"** button or tapping the player's bid badge) in case of a mis-tap.

### 4.3 Step 2 — Tricks Won & Bonuses Phase
- Each player card displays:
  - Locked **Bid** badge (`Bid: B`) — tappable to adjust if needed.
  - Compact **`-` / `value` / `+`** stepper for **Tricks Won** (`0` to `cardsInRound`, with tap-for-quick-picker).
  - **`+ Bonus`** button (always visible on every card; shows `+N` when bonus > 0).
  - **Live calculated round score preview** (e.g., `+60`, `-20`, `0`) right next to the player's current score.
- **Tricks Counter & Kraken Toggle:**
  - Live **`Tricks: X / Y`** indicator in the action bar where `Y = krakenPlayed ? Math.max(0, cardsInRound - 1) : cardsInRound`.
  - Turns **green** when `X === Y` and **amber** when `X !== Y`.
  - Explicit **"Kraken"** toggle button decrements the expected trick count `Y` by 1 for accurate round validation.
  - Clicking **Finalize Round `R`** when `X !== Y` opens an in-app warning modal noting the mismatch (e.g., *"4 of 5 tricks assigned — did you forget the Kraken toggle?"*) with **Cancel** or **Finalize Anyway**. When `X === Y`, finalization happens immediately with no popup.

### 4.4 Guided Skull King Bonus Picker
Tapping **`+ Bonus`** on any player card opens a compact modal/bottom sheet with quick-tap counters and a manual `+/-` override:
- **Standard 14** (Yellow / Purple / Green): `+10` each
- **Black (Jolly Roger) 14**: `+20`
- **Mermaid captured by Pirate**: `+20` each
- **Loot Alliance**: `+20` each
- **Pirate captured by Skull King**: `+30` each
- **Skull King captured by Mermaid**: `+40`
- **Manual Adjustment**: `-10` / `+10` (or direct adjustment) + **Clear** button.
- *Eligibility rule:* Bonuses are stored in metadata for transparency, and silently ignored (0 applied) in score calculation whenever the player misses their bid (or receives half in Rascal's glancing blow).

---

## 5. Data Storage & Round Log Integration

Each finalized round writes one `ScoreEntry` per player with structured `metadata`:

```ts
export interface SkullKingEntryMetadata {
  cardsInRound: number;
  bid: number;
  tricks: number;
  rawBonus: number;
  appliedBonus: number;
  krakenPlayed: boolean;
  scoringSystem: SkullKingScoringSystem;
}
```

- **Round Log (`ScoreHistoryModal`):** Uses `plugin.formatEntrySummary` to render a crisp summary line per entry (e.g., `Bid 2 · Tricks 2 · Bonus +30`).
- **Undo:** Reverses the entire last finalized round batch cleanly in one tap.
- **Auto-End Prompt:** Once `completedRounds >= cardsSchedule.length`, `plugin.checkEndGame` triggers the completion banner prompting **Finish Game** (while still allowing **Keep Playing** if desired).

---

## 6. Internationalization (EN & FR)

All Skull King labels, presets, bonus names, phase buttons, Kraken toggle, dealer badge, and warnings are localized in both **English (`en`)** and **French (`fr`)**.
