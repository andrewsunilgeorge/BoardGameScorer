import { describe, expect, it } from 'vitest';
import type { GameSession } from '../../models';
import {
  calculateSkullKingRoundScore,
  checkSkullKingEndGame,
  getCardsSchedule,
  getDealerPlayerId,
  getSkullKingConfig,
} from './scoring';

describe('Skull King scoring engine', () => {
  it('calculates Standard scoring for positive bids (exact hit + bonus vs miss)', () => {
    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'standard',
        cardsInRound: 5,
        bid: 3,
        tricks: 3,
        rawBonus: 40,
      }),
    ).toEqual({ basePoints: 60, appliedBonus: 40, total: 100 });

    // Missed bid silently ignores bonus
    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'standard',
        cardsInRound: 5,
        bid: 3,
        tricks: 1,
        rawBonus: 50,
      }),
    ).toEqual({ basePoints: -20, appliedBonus: 0, total: -20 });
  });

  it('calculates Standard scoring for zero bids (exact hit + bonus vs miss)', () => {
    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'standard',
        cardsInRound: 7,
        bid: 0,
        tricks: 0,
        rawBonus: 20,
      }),
    ).toEqual({ basePoints: 70, appliedBonus: 20, total: 90 });

    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'standard',
        cardsInRound: 7,
        bid: 0,
        tricks: 1,
        rawBonus: 20,
      }),
    ).toEqual({ basePoints: -70, appliedBonus: 0, total: -70 });
  });

  it('calculates Rascal scoring (direct hit, glancing blow with half bonus, complete miss)', () => {
    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'rascal',
        cardsInRound: 6,
        bid: 2,
        tricks: 2,
        rawBonus: 30,
      }),
    ).toEqual({ basePoints: 60, appliedBonus: 30, total: 90 });

    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'rascal',
        cardsInRound: 6,
        bid: 2,
        tricks: 3,
        rawBonus: 30,
      }),
    ).toEqual({ basePoints: 30, appliedBonus: 15, total: 45 });

    expect(
      calculateSkullKingRoundScore({
        scoringSystem: 'rascal',
        cardsInRound: 6,
        bid: 2,
        tricks: 4,
        rawBonus: 40,
      }),
    ).toEqual({ basePoints: 0, appliedBonus: 0, total: 0 });
  });

  it('rotates dealer strictly by seatOrder across rounds', () => {
    const players = [
      { playerId: 'p2', nameSnapshot: 'Bob', isGuest: false, seatOrder: 1 },
      { playerId: 'p1', nameSnapshot: 'Alice', isGuest: false, seatOrder: 0 },
      { playerId: 'p3', nameSnapshot: 'Charlie', isGuest: false, seatOrder: 2 },
    ];
    expect(getDealerPlayerId(players, 1)).toBe('p1');
    expect(getDealerPlayerId(players, 2)).toBe('p2');
    expect(getDealerPlayerId(players, 3)).toBe('p3');
    expect(getDealerPlayerId(players, 4)).toBe('p1');
  });

  it('builds round schedules and detects end of game accurately', () => {
    const shortConfig = getSkullKingConfig({ roundPreset: 'short5_odd' });
    expect(getCardsSchedule(shortConfig)).toEqual([1, 3, 5, 7, 9]);

    const session: GameSession = {
      id: 'sk-1',
      gameModeId: 'skull-king',
      status: 'active',
      rules: { winCondition: 'highest', startingScore: 0, targetScore: null },
      modeConfig: { roundPreset: 'short5_odd', scoringSystem: 'standard' },
      players: [
        { playerId: 'p1', nameSnapshot: 'Alice', isGuest: false, seatOrder: 0 },
        { playerId: 'p2', nameSnapshot: 'Bob', isGuest: false, seatOrder: 1 },
      ],
      entries: [
        { id: 'e1', roundNumber: 5, playerId: 'p1', delta: 90, createdAt: 't5' },
        { id: 'e2', roundNumber: 5, playerId: 'p2', delta: 40, createdAt: 't5' },
      ],
      winnerIds: [],
      startedAt: 't0',
      updatedAt: 't5',
    };

    const endCheck = checkSkullKingEndGame(session);
    expect(endCheck.shouldPromptEnd).toBe(true);
    expect(endCheck.leadingPlayerIds).toEqual(['p1']);
  });
});
