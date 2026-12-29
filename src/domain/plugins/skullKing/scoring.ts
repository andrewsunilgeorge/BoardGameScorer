import type { GamePlayer, GameSession } from '../../models';
import { rankPlayers } from '../../ranking';
import type { EndGameCheckResult } from '../types';

export type SkullKingScoringSystem = 'standard' | 'rascal';
export type SkullKingRoundPreset = 'standard10' | 'short5_odd' | 'short5_high' | 'custom';

export interface SkullKingConfig {
  scoringSystem: SkullKingScoringSystem;
  roundPreset: SkullKingRoundPreset;
  customRoundsCount: number;
}

export interface SkullKingEntryMetadata {
  cardsInRound: number;
  bid: number;
  tricks: number;
  rawBonus: number;
  appliedBonus: number;
  krakenPlayed: boolean;
  scoringSystem: SkullKingScoringSystem;
}

export const DEFAULT_SKULL_KING_CONFIG: SkullKingConfig = {
  scoringSystem: 'standard',
  roundPreset: 'standard10',
  customRoundsCount: 10,
};

export function getSkullKingConfig(raw: Record<string, unknown> | undefined): SkullKingConfig {
  const scoringSystem: SkullKingScoringSystem =
    raw?.scoringSystem === 'rascal' ? 'rascal' : 'standard';

  const validPresets: SkullKingRoundPreset[] = [
    'standard10',
    'short5_odd',
    'short5_high',
    'custom',
  ];
  const roundPreset: SkullKingRoundPreset = validPresets.includes(
    raw?.roundPreset as SkullKingRoundPreset,
  )
    ? (raw?.roundPreset as SkullKingRoundPreset)
    : 'standard10';

  const rawCustom = typeof raw?.customRoundsCount === 'number' ? raw.customRoundsCount : 10;
  const customRoundsCount = Math.max(1, Math.min(15, Math.round(rawCustom)));

  return { scoringSystem, roundPreset, customRoundsCount };
}

export function getCardsSchedule(config: SkullKingConfig): number[] {
  switch (config.roundPreset) {
    case 'short5_odd':
      return [1, 3, 5, 7, 9];
    case 'short5_high':
      return [6, 7, 8, 9, 10];
    case 'custom':
      return Array.from({ length: config.customRoundsCount }, (_, idx) => idx + 1);
    case 'standard10':
    default:
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  }
}

export function getCardsForRound(config: SkullKingConfig, roundNumber: number): number {
  const schedule = getCardsSchedule(config);
  if (roundNumber >= 1 && roundNumber <= schedule.length) {
    return schedule[roundNumber - 1];
  }
  return Math.max(1, roundNumber);
}

export function getDealerPlayerId(players: GamePlayer[], roundNumber: number): string | null {
  if (players.length === 0) return null;
  const ordered = [...players].sort((a, b) => a.seatOrder - b.seatOrder);
  const idx = ((roundNumber - 1) % ordered.length + ordered.length) % ordered.length;
  return ordered[idx]?.playerId ?? null;
}

export interface SkullKingScoreCalculation {
  basePoints: number;
  appliedBonus: number;
  total: number;
}

export function calculateSkullKingRoundScore(params: {
  scoringSystem: SkullKingScoringSystem;
  cardsInRound: number;
  bid: number;
  tricks: number;
  rawBonus: number;
}): SkullKingScoreCalculation {
  const { scoringSystem, cardsInRound, bid, tricks } = params;
  const rawBonus = Math.max(0, Math.round(params.rawBonus));
  const diff = Math.abs(bid - tricks);

  if (scoringSystem === 'rascal') {
    if (diff === 0) {
      const basePoints = 10 * cardsInRound;
      return { basePoints, appliedBonus: rawBonus, total: basePoints + rawBonus };
    }
    if (diff === 1) {
      const basePoints = 5 * cardsInRound;
      const appliedBonus = Math.floor(rawBonus / 2);
      return { basePoints, appliedBonus, total: basePoints + appliedBonus };
    }
    return { basePoints: 0, appliedBonus: 0, total: 0 };
  }

  // Standard Skull King scoring
  if (bid === 0) {
    if (tricks === 0) {
      const basePoints = 10 * cardsInRound;
      return { basePoints, appliedBonus: rawBonus, total: basePoints + rawBonus };
    }
    const basePoints = -10 * cardsInRound;
    return { basePoints, appliedBonus: 0, total: basePoints };
  }

  if (diff === 0) {
    const basePoints = 20 * bid;
    return { basePoints, appliedBonus: rawBonus, total: basePoints + rawBonus };
  }

  const basePoints = -10 * diff;
  return { basePoints, appliedBonus: 0, total: basePoints };
}

export function getCompletedRoundsCount(session: GameSession): number {
  let maxRound = 0;
  for (const entry of session.entries) {
    if (entry.roundNumber > maxRound) maxRound = entry.roundNumber;
  }
  return maxRound;
}

export function checkSkullKingEndGame(session: GameSession): EndGameCheckResult {
  const config = getSkullKingConfig(session.modeConfig);
  const totalScheduledRounds = getCardsSchedule(config).length;
  const completedRounds = getCompletedRoundsCount(session);
  const ranked = rankPlayers(session);
  const leadingPlayerIds = ranked
    .filter((r) => r.rank === 1)
    .map((r) => r.player.playerId);

  const shouldPromptEnd = completedRounds >= totalScheduledRounds;
  return {
    shouldPromptEnd,
    reasonKey: shouldPromptEnd ? 'skullKing.allRoundsCompleted' : undefined,
    leadingPlayerIds,
  };
}
