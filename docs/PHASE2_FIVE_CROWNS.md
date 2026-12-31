# Phase 2 Specification — Five Crowns Game Mode

> **Status:** v1.0  
> **Plugin ID:** `five-crowns`  
> **Parent Spec:** [SPEC.md](./SPEC.md)

---

## 1. Overview

**Five Crowns** is a 5-suit rummy-style card game built on top of the `GameModePlugin` architecture. Players compete over 11 escalating rounds (from 3 cards to 13 cards, or a custom range) where the wild card rotates every round to match the hand size. **Lowest total score wins.**

---

## 2. Game Setup & Configuration (`modeConfig`)

```ts
export interface FiveCrownsConfig {
  startCard: number; // Default: 3 (3..13)
  endCard: number;   // Default: 13 (startCard..13; 11=J, 12=Q, 13=K)
}
```

- **Fixed Core Rules:** `winCondition: 'lowest'`, `startingScore: 0`, `targetScore: null`.
- **Table Seat Order & Rotating Dealer:** Uses the core Table Seat Order configured in New Game Setup (`getDealerPlayerId`), rotating the **Dealer** badge clockwise each round.
- **Custom Round Range:** Defaults to Standard 11 rounds (`3 → K`). Users may optionally choose a shorter range in Setup (e.g., `5 → K` or `3 → 10`).

---

## 3. Official Scoring Rules

For a round with `cardsInRound` dealt (`3..13`):
- **Current Round's Wild Card:** The rank equal to `cardsInRound` (`3` through `10`, `11 = J/V`, `12 = Q/D`, `13 = K/R`).
- **Going Out:** The player who goes out (and any other player who melds their entire hand on their final turn) scores **`0` points**.
- **Leftover Unmatched Cards:**
  - Number cards `3–10`: Face value (`3..10`), **except** when that rank is the current round's wild card (`20 pts`).
  - `Jack (11)`: `11 pts` (`20 pts` when Jacks are wild).
  - `Queen (12)`: `12 pts` (`20 pts` when Queens are wild).
  - `King (13)`: `13 pts` (`20 pts` when Kings are wild).
  - `Joker`: **`50 pts`** (always wild).

---

## 4. Scoreboard & Card Calculator UI

### 4.1 Header & Live Standings
- **Header:** Displays `Round R / Total · N cards · Wild: <Rank> (20 pts)` (localized: `J / Q / K` in English, `V / D / R` in French).
- **Compact 2-Row Full-Name Player Cards (1-col mobile, 2-col tablet/desktop):**
  - Always auto-sorted live by **lowest score first** (`#1` at top), animating smoothly on **Finalize Round**.
  - Row 1: Rank badge, full unwrapped player name, rotating **Dealer** badge, and History button.
  - Row 2: Total score + staged round score badge (`Out (0)` or `+N`), one-tap **`Out (0)`** toggle button, and a tap-to-open **Card Calculator / Numpad** button.

### 4.2 Five Crowns Card Calculator + Numpad Modal
- **Cards Tab (Default):**
  - Interactive grid of all 12 card ranks (`3–10`, `J/V`, `Q/D`, `K/R`, `Joker`).
  - The current round's **Wild Card** is highlighted in gold as **`WILD · 20`**, and **Joker** as **`50`**.
  - Tapping a card adds it to the player's leftover hand tray (removable chips) and auto-sums the round penalty.
- **Numpad Tab:**
  - Direct numeric pad (`0–9`, Backspace, Clear) for players who prefer entering a pre-summed hand total.

### 4.3 Finalize Round & Validation
- Clicking **Finalize Round `R`**:
  - If at least one player scored **`0` (Went Out)**: commits immediately with no popup, stores `cardsInRound`, `wildRank`, `wentOut`, and `cards` in `ScoreEntry.metadata`, and smoothly re-sorts standings.
  - If **no player scored `0`**: displays a soft warning modal (*"No player went out (0 pts)"*) with **Cancel** or **Finalize Anyway**.
- Auto-prompts **Finish Game** after the final scheduled round (`Keep Playing` also available). Supports **Undo**, **Round Log**, **Finish**, and **Abandon**.

---

## 5. Internationalization (EN & FR)

All Five Crowns labels, localized face-card ranks (`J/Q/K` vs `V/D/R`), Wild Card banner, Card Calculator, Numpad, and validation modals are localized in both **English (`en`)** and **French (`fr`)**.
