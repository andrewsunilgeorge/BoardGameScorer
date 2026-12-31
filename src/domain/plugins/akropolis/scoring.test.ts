import { describe, expect, it } from 'vitest';
import type { GameSession } from '../../models';
import {
  buildAkropolisEntries,
  computeDistrictScore,
  computeStonesScore,
  createEmptyPlayerDraft,
  getAkropolisWinnerIds,
  rankAkropolisPlayers,
  type AkropolisConfig,
} from './scoring';

describe('Akropolis scoring engine', () => {
  it('computes district score and auto-doubles Houses when variant is enabled and value >= 10', () => {
    expect(
      computeDistrictScore({
        district: 'houses',
        value: 10,
        stars: 3,
        housesVariantEnabled: false,
      }),
    ).toEqual({ points: 30, housesDoubled: false });

    expect(
      computeDistrictScore({
        district: 'houses',
        value: 10,
        stars: 3,
        housesVariantEnabled: true,
      }),
    ).toEqual({ points: 60, housesDoubled: true });

    expect(
      computeDistrictScore({
        district: 'houses',
        value: 9,
        stars: 3,
        housesVariantEnabled: true,
      }),
    ).toEqual({ points: 27, housesDoubled: false });
  });

  it('computes Stones score for base game (1 pt/stone) and Athena Statue (5 pts/stone)', () => {
    expect(
      computeStonesScore({ stones: 4, athenaExpansion: false, athenaStatueCompleted: true }),
    ).toEqual({ points: 4, pointsPerStone: 1 });

    expect(
      computeStonesScore({ stones: 4, athenaExpansion: true, athenaStatueCompleted: false }),
    ).toEqual({ points: 4, pointsPerStone: 1 });

    expect(
      computeStonesScore({ stones: 4, athenaExpansion: true, athenaStatueCompleted: true }),
    ).toEqual({ points: 20, pointsPerStone: 5 });
  });

  it('breaks ties by most leftover Stones', () => {
    const config: AkropolisConfig = {
      athenaExpansion: false,
      variants: { houses: false, markets: false, barracks: false, temples: false, gardens: false },
    };

    const baseSession: GameSession = {
      id: 'ak-1',
      gameModeId: 'akropolis',
      status: 'completed',
      rules: { winCondition: 'highest', startingScore: 0, targetScore: null },
      modeConfig: config as unknown as Record<string, unknown>,
      players: [
        { playerId: 'p1', nameSnapshot: 'Alice', isGuest: false, seatOrder: 0 },
        { playerId: 'p2', nameSnapshot: 'Bob', isGuest: false, seatOrder: 1 },
      ],
      entries: [],
      winnerIds: [],
      startedAt: 't0',
      updatedAt: 't1',
    };

    const d1 = createEmptyPlayerDraft();
    d1.houses = { value: 10, stars: 2 }; // 20
    d1.stones = 2; // 2 -> total 22

    const d2 = createEmptyPlayerDraft();
    d2.houses = { value: 9, stars: 2 }; // 18
    d2.stones = 4; // 4 -> total 22 (more stones!)

    const entries = buildAkropolisEntries(baseSession, { p1: d1, p2: d2 }, config, 't1');
    const session = { ...baseSession, entries };

    const ranked = rankAkropolisPlayers(session);
    expect(ranked.map((r) => [r.player.playerId, r.score, r.rank, r.isTied])).toEqual([
      ['p2', 22, 1, false],
      ['p1', 22, 2, false],
    ]);
    expect(getAkropolisWinnerIds(session)).toEqual(['p2']);
  });
});
