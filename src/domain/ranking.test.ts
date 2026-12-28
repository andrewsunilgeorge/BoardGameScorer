import { describe, expect, it } from 'vitest';
import type { GameSession } from './models';
import {
  checkDefaultTargetScore,
  computePlayerScore,
  getNextRoundNumber,
  getWinnerIds,
  rankPlayers,
} from './ranking';

function makeSession(overrides: Partial<GameSession> = {}): GameSession {
  return {
    id: 'session-1',
    gameModeId: 'generic',
    status: 'active',
    rules: {
      winCondition: 'highest',
      startingScore: 0,
      targetScore: null,
    },
    modeConfig: {},
    players: [
      { playerId: 'p1', nameSnapshot: 'Alice', isGuest: false, seatOrder: 0 },
      { playerId: 'p2', nameSnapshot: 'Bob', isGuest: false, seatOrder: 1 },
      { playerId: 'p3', nameSnapshot: 'Charlie', isGuest: false, seatOrder: 2 },
    ],
    entries: [],
    winnerIds: [],
    startedAt: '2026-12-28T00:00:00.000Z',
    updatedAt: '2026-12-28T00:00:00.000Z',
    ...overrides,
  };
}

describe('ranking & scoring engine', () => {
  it('computes player scores from startingScore + sum(deltas)', () => {
    const session = makeSession({
      rules: { winCondition: 'highest', startingScore: 10, targetScore: null },
      entries: [
        { id: 'e1', roundNumber: 1, playerId: 'p1', delta: 5, createdAt: 't1' },
        { id: 'e2', roundNumber: 2, playerId: 'p1', delta: -3, createdAt: 't2' },
      ],
    });
    expect(computePlayerScore(session, 'p1')).toBe(12);
    expect(computePlayerScore(session, 'p2')).toBe(10);
  });

  it('ranks players descending for highest-wins and handles ties with 1, 1, 3', () => {
    const session = makeSession({
      entries: [
        { id: 'e1', roundNumber: 1, playerId: 'p1', delta: 20, createdAt: 't1' },
        { id: 'e2', roundNumber: 1, playerId: 'p2', delta: 20, createdAt: 't1' },
        { id: 'e3', roundNumber: 1, playerId: 'p3', delta: 10, createdAt: 't1' },
      ],
    });
    const ranked = rankPlayers(session);
    expect(ranked.map((r) => [r.player.playerId, r.rank, r.isTied])).toEqual([
      ['p1', 1, true],
      ['p2', 1, true],
      ['p3', 3, false],
    ]);
    expect(getWinnerIds(session)).toEqual(['p1', 'p2']);
  });

  it('ranks players ascending for lowest-wins (e.g. Skyjo style)', () => {
    const session = makeSession({
      rules: { winCondition: 'lowest', startingScore: 0, targetScore: 100 },
      entries: [
        { id: 'e1', roundNumber: 1, playerId: 'p1', delta: 45, createdAt: 't1' },
        { id: 'e2', roundNumber: 1, playerId: 'p2', delta: 12, createdAt: 't1' },
        { id: 'e3', roundNumber: 1, playerId: 'p3', delta: 104, createdAt: 't1' },
      ],
    });
    const ranked = rankPlayers(session);
    expect(ranked.map((r) => r.player.playerId)).toEqual(['p2', 'p1', 'p3']);
    expect(getWinnerIds(session)).toEqual(['p2']);

    const endCheck = checkDefaultTargetScore(session);
    expect(endCheck.shouldPromptEnd).toBe(true);
    expect(endCheck.leadingPlayerIds).toEqual(['p2']);
  });

  it('supports countdown target scores when targetScore < startingScore', () => {
    const session = makeSession({
      rules: { winCondition: 'lowest', startingScore: 500, targetScore: 0 },
      entries: [{ id: 'e1', roundNumber: 1, playerId: 'p1', delta: -500, createdAt: 't1' }],
    });
    expect(checkDefaultTargetScore(session).shouldPromptEnd).toBe(true);
  });

  it('computes next round number cleanly', () => {
    const empty = makeSession();
    expect(getNextRoundNumber(empty)).toBe(1);

    const withRounds = makeSession({
      entries: [{ id: 'e1', roundNumber: 3, playerId: 'p1', delta: 5, createdAt: 't1' }],
    });
    expect(getNextRoundNumber(withRounds)).toBe(4);
  });
});
