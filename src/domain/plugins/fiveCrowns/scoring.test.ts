import { describe, expect, it } from 'vitest';
import type { GameSession } from '../../models';
import {
  checkFiveCrownsEndGame,
  getCardPoints,
  getFiveCrownsConfig,
  getFiveCrownsSchedule,
  sumFiveCrownsCards,
} from './scoring';

describe('Five Crowns scoring engine', () => {
  it('scores regular cards, rotating wild card (20 pts), and Jokers (50 pts)', () => {
    // Round 1: 3s are wild
    expect(getCardPoints(3, 3)).toBe(20);
    expect(getCardPoints(7, 3)).toBe(7);
    expect(getCardPoints(11, 3)).toBe(11);
    expect(getCardPoints(13, 3)).toBe(13);
    expect(getCardPoints('joker', 3)).toBe(50);

    // Round 11: Kings (13) are wild
    expect(getCardPoints(13, 13)).toBe(20);
    expect(getCardPoints(3, 13)).toBe(3);

    // Mixed hand when Jacks (11) are wild: 11 (20) + 12 (12) + 5 (5) + Joker (50) = 87
    expect(sumFiveCrownsCards([11, 12, 5, 'joker'], 11)).toBe(87);
  });

  it('builds default 11-round schedule (3..13) and custom shorter ranges', () => {
    const standard = getFiveCrownsConfig(undefined);
    expect(getFiveCrownsSchedule(standard)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);

    const short = getFiveCrownsConfig({ startCard: 5, endCard: 10 });
    expect(getFiveCrownsSchedule(short)).toEqual([5, 6, 7, 8, 9, 10]);
  });

  it('detects end-of-game after final scheduled round with lowest score leading', () => {
    const session: GameSession = {
      id: 'fc-1',
      gameModeId: 'five-crowns',
      status: 'active',
      rules: { winCondition: 'lowest', startingScore: 0, targetScore: null },
      modeConfig: { startCard: 11, endCard: 13 }, // 3 rounds
      players: [
        { playerId: 'p1', nameSnapshot: 'Alice', isGuest: false, seatOrder: 0 },
        { playerId: 'p2', nameSnapshot: 'Bob', isGuest: false, seatOrder: 1 },
      ],
      entries: [
        { id: 'e1', roundNumber: 3, playerId: 'p1', delta: 45, createdAt: 't3' },
        { id: 'e2', roundNumber: 3, playerId: 'p2', delta: 12, createdAt: 't3' },
      ],
      winnerIds: [],
      startedAt: 't0',
      updatedAt: 't3',
    };

    const endCheck = checkFiveCrownsEndGame(session);
    expect(endCheck.shouldPromptEnd).toBe(true);
    expect(endCheck.leadingPlayerIds).toEqual(['p2']);
  });
});
