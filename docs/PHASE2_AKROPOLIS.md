# Phase 2 Specification — Akropolis Game Mode

> **Status:** v1.0  
> **Plugin ID:** `akropolis`  
> **Parent Spec:** [SPEC.md](./SPEC.md)

---

## 1. Overview

**Akropolis** (Gigamic) is an end-of-game category tally game mode built on top of the `GameModePlugin` architecture. To preserve tabletop suspense, **no live cumulative standings or running totals are displayed during score entry**—players remain in fixed Seat Order as they step through the 6 scoring categories (**Houses → Markets → Barracks → Temples → Gardens → Stones**), and final totals, rankings, and the official **Stones tie-breaker** are revealed together on the **Game Summary** podium.

---

## 2. Game Setup & Configuration (`modeConfig`)

```ts
export type AkropolisDistrictKey = 'houses' | 'markets' | 'barracks' | 'temples' | 'gardens';

export interface AkropolisVariantsConfig {
  houses: boolean;    // Houses group value >= 10 doubles Blue points (auto-applied)
  markets: boolean;   // Markets adjacent to a Market Plaza double value (rule reminder)
  barracks: boolean;  // Barracks with 3 or 4 empty adjacent spaces double value (rule reminder)
  temples: boolean;   // Temples on Level 2+ double value (rule reminder)
  gardens: boolean;   // Gardens adjacent to a lake double value (rule reminder)
}

export interface AkropolisConfig {
  athenaExpansion: boolean;          // Default: false (Statue completed = 5 pts/stone)
  variants: AkropolisVariantsConfig; // Default: all false (individual toggles + All/None)
}
```

- **Fixed Core Rules:** `winCondition: 'highest'`, `startingScore: 0`, `targetScore: null`.
- **Setup UI (`AkropolisConfigComponent`):**
  - Toggle for **Athena Expansion** (enables per-player Statue of Athena completed toggle on the Stones step).
  - Individual toggles for each of the **5 Base Variants** (Houses, Markets, Barracks, Temples, Gardens) with a quick **All / None** toggle button.

---

## 3. Official Scoring Rules & Tie-Breaker

### 3.1 Five Colored Districts
Each district scores `District Value × Plaza Stars`:
- **Houses (Blue):** Largest contiguous group of adjacent Houses.
  - *Base Variant (auto-applied when enabled):* If `districtValue >= 10`, category points are **doubled (`×2`)**.
- **Markets (Yellow):** Isolated Markets (not adjacent to any other Market).
  - *Base Variant reminder:* Markets adjacent to a Market Plaza double their value.
- **Barracks (Red):** Placed on the outer edge of the city.
  - *Base Variant reminder:* Barracks with 3 or 4 empty adjacent spaces double their value.
- **Temples (Purple):** Completely surrounded on all 6 sides.
  - *Base Variant reminder:* Temples built on Level 2+ double their value.
- **Gardens (Green):** No placement condition—all visible Gardens count.
  - *Base Variant reminder:* Gardens adjacent to a lake (enclosed empty hex) double their value.

### 3.2 Stones & Athena Expansion
- **Base Game:** `+1 pt` per leftover Stone cube.
- **Athena Expansion:** If a player completed the **Statue of Athena**, their Stones are worth **`+5 pts` per Stone** instead of `+1 pt`.

### 3.3 Official Tie-Breaker
- If two or more players finish with the exact same total score, the player with the **most leftover Stones** wins (and ranks higher). Players remain tied only if both total score and leftover Stones are equal.

---

## 4. Category-by-Category Suspense Scorecard UI

### 4.1 No Live Cumulative Totals
- No live standings bar or running totals are shown while stepping through the 6 categories.
- Players stay in fixed **Seat Order** across all 6 steps.
- Only the **active category's inputs and category subtotal** (`Value × Stars = Subtotal`) are shown on each player card.

### 4.2 Navigation & Compact Full-Name Cards
- **6 Color-Coded Category Tabs:** Jump freely between **Houses**, **Markets**, **Barracks**, **Temples**, **Gardens**, and **Stones**, or step sequentially via **Back** / **Next** buttons.
- **Compact Rule Reminder Banner:** Displays the active district's one-line placement rule (and variant doubling rule when enabled) in English or French.
- **Compact Player Cards (1-col mobile, 2-col tablet/desktop):**
  - Full unwrapped player name (no truncation).
  - **District Value** (`-1` / value / `+1` + tap-for-numpad) `×` **Plaza Stars** (`-1` / value / `+1` + tap-for-numpad) `=` category subtotal (with a `×2` badge automatically shown when the Houses variant triggers on `value >= 10`).
  - **Optional Expandable Level Helper (`L1 / L2 / L3`):** Expandable per player card to enter tile counts by height (`L1×1 + L2×2 + L3×3`) and auto-fill `District Value`.
  - **Stones Step:** Leftover stones stepper/numpad (`×1` or `×5` when **Athena Statue** toggle is checked for that player).
- **Auto-Save:** Draft category inputs persist in `session.modeConfig.draftScores` in IndexedDB so refreshing mid-scoring never loses progress.

### 4.3 Final Reveal & History
- On the final **Stones** step, tapping **Reveal Final Scores** commits one `ScoreEntry` per player per category (with structured metadata for the Round/Category Log), computes final winners using the **Stones tie-breaker**, saves the completed match to **Match History**, and transitions directly to the **Game Summary** podium.
- **Abandon** discards the active session without saving.

---

## 5. Internationalization (EN & FR)

All Akropolis labels, category names, placement rules, base variant reminders, Athena Statue toggle, Level helper labels, and **Reveal Final Scores** button are localized in both **English (`en`)** and **French (`fr`)**.
