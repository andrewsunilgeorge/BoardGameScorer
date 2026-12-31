import type { GameSession } from '../../models';
import { rankPlayers } from '../../ranking';
import type { EndGameCheckResult } from '../types';

export type FiveCrownsCardRank = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 'joker';

export const FIVE_CROWNS_NUMBER_RANKS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export const FIVE_CROWNS_ALL_CARDS: FiveCrownsCardRank[] = [
  ...FIVE_CROWNS_NUMBER_RANKS,
  'joker',
];

export interface FiveCrownsConfig {
  startCard: number; // 3..13 (default 3)
  endCard: number;   // startCard..13 (default 13)
}

export interface FiveCrownsEntryMetadata {
  cardsInRound: number;
  wildRank: number;
  wentOut: boolean;
  cards?: FiveCrownsCardRank[];
}

export const DEFAULT_FIVE_CROWNS_CONFIG: FiveCrownsConfig = {
  startCard: 3,
  endCard: 13,
};

export function getFiveCrownsConfig(raw: Record<string, unknown> | undefined): FiveCrownsConfig {
  const rawStart = typeof raw?.startCard === 'number' ? raw.startCard : 3;
  const rawEnd = typeof raw?.endCard === 'number' ? raw.endCard : 13;
  const startCard = Math.max(3, Math.min(13, Math.round(rawStart)));
  const endCard = Math.max(startCard, Math.min(13, Math.round(rawEnd)));
  return { startCard, endCard };
}

export function getFiveCrownsSchedule(config: FiveCrownsConfig): number[] {
  const list: number[] = [];
  for (let c = config.startCard; c <= config.endCard; c++) {
    list.push(c);
  }
  return list;
}

export function getCardsForFiveCrownsRound(config: FiveCrownsConfig, roundNumber: number): number {
  const schedule = getFiveCrownsSchedule(config);
  if (roundNumber >= 1 && roundNumber <= schedule.length) {
    return schedule[roundNumber - 1];
  }
  return Math.min(13, config.startCard + roundNumber - 1);
}

/**
 * Returns the point value of a single leftover card in Five Crowns.
 * - Joker = 50
 * - Current round's Wild Card (rank === wildRank) = 20
 * - All other cards (3..10, J=11, Q=12, K=13) = face value
 */
export function getCardPoints(card: FiveCrownsCardRank, wildRank: number): number {
  if (card === 'joker') return 50;
  if (card === wildRank) return 20;
  return card;
}

export function sumFiveCrownsCards(cards: FiveCrownsCardRank[], wildRank: number): number {
  return cards.reduce((sum, card) => sum + getCardPoints(card, wildRank), 0);
}

export function getRankTranslationKey(rank: FiveCrownsCardRank): string {
  if (rank === 'joker') return 'fiveCrowns.ranks.joker';
  if (rank === 11) return 'fiveCrowns.ranks.11';
  if (rank === 12) return 'fiveCrowns.ranks.12';
  if (rank === 13) return 'fiveCrowns.ranks.13';
  return String(rank);
}

export function getCompletedFiveCrownsRounds(session: GameSession): number {
  let maxRound = 0;
  for (const entry of session.entries) {
    if (entry.roundNumber > maxRound) maxRound = entry.roundNumber;
  }
  return maxRound;
}

export function checkFiveCrownsEndGame(session: GameSession): EndGameCheckResult {
  const config = getFiveCrownsConfig(session.modeConfig);
  const totalScheduled = getFiveCrownsSchedule(config).length;
  const completed = getCompletedFiveCrownsRounds(session);
  const ranked = rankPlayers(session);
  const leadingPlayerIds = ranked
    .filter((r) => r.rank === 1)
    .map((r) => r.player.playerId);

  const shouldPromptEnd = completed >= totalScheduled;
  return {
    shouldPromptEnd,
    reasonKey: shouldPromptEnd ? 'fiveCrowns.allRoundsCompleted' : undefined,
    leadingPlayerIds,
  };
}
