import type { GameSession, RankedPlayer, ScoreEntry } from '../../models';
import { rankPlayers as defaultRankPlayers } from '../../ranking';

export type AkropolisDistrictKey = 'houses' | 'markets' | 'barracks' | 'temples' | 'gardens';
export type AkropolisCategoryKey = AkropolisDistrictKey | 'stones';

export const AKROPOLIS_DISTRICTS: AkropolisDistrictKey[] = [
  'houses',
  'markets',
  'barracks',
  'temples',
  'gardens',
];

export const AKROPOLIS_CATEGORIES: AkropolisCategoryKey[] = [...AKROPOLIS_DISTRICTS, 'stones'];

export interface AkropolisVariantsConfig {
  houses: boolean;
  markets: boolean;
  barracks: boolean;
  temples: boolean;
  gardens: boolean;
}

export interface AkropolisDistrictInput {
  value: number;
  stars: number;
  l1?: number;
  l2?: number;
  l3?: number;
}

export interface AkropolisPlayerDraft {
  houses: AkropolisDistrictInput;
  markets: AkropolisDistrictInput;
  barracks: AkropolisDistrictInput;
  temples: AkropolisDistrictInput;
  gardens: AkropolisDistrictInput;
  stones: number;
  athenaStatueCompleted: boolean;
}

export interface AkropolisConfig {
  athenaExpansion: boolean;
  variants: AkropolisVariantsConfig;
  draftScores?: Record<string, AkropolisPlayerDraft>;
}

export interface AkropolisEntryMetadata {
  category: AkropolisCategoryKey;
  districtValue?: number;
  stars?: number;
  housesDoubled?: boolean;
  stonesCount?: number;
  athenaStatueCompleted?: boolean;
  pointsPerStone?: number;
}

export const DEFAULT_AKROPOLIS_VARIANTS: AkropolisVariantsConfig = {
  houses: false,
  markets: false,
  barracks: false,
  temples: false,
  gardens: false,
};

export const DEFAULT_AKROPOLIS_CONFIG: AkropolisConfig = {
  athenaExpansion: false,
  variants: { ...DEFAULT_AKROPOLIS_VARIANTS },
};

export function createEmptyPlayerDraft(): AkropolisPlayerDraft {
  return {
    houses: { value: 0, stars: 0 },
    markets: { value: 0, stars: 0 },
    barracks: { value: 0, stars: 0 },
    temples: { value: 0, stars: 0 },
    gardens: { value: 0, stars: 0 },
    stones: 0,
    athenaStatueCompleted: false,
  };
}

export function getAkropolisConfig(raw: Record<string, unknown> | undefined): AkropolisConfig {
  const rawVariants = (raw?.variants ?? {}) as Partial<AkropolisVariantsConfig>;
  return {
    athenaExpansion: Boolean(raw?.athenaExpansion),
    variants: {
      houses: Boolean(rawVariants.houses),
      markets: Boolean(rawVariants.markets),
      barracks: Boolean(rawVariants.barracks),
      temples: Boolean(rawVariants.temples),
      gardens: Boolean(rawVariants.gardens),
    },
    draftScores: raw?.draftScores as Record<string, AkropolisPlayerDraft> | undefined,
  };
}

export function computeDistrictScore(params: {
  district: AkropolisDistrictKey;
  value: number;
  stars: number;
  housesVariantEnabled: boolean;
}): { points: number; housesDoubled: boolean } {
  const value = Math.max(0, Math.round(params.value));
  const stars = Math.max(0, Math.round(params.stars));
  const base = value * stars;
  const housesDoubled =
    params.district === 'houses' && params.housesVariantEnabled && value >= 10 && base > 0;
  return {
    points: housesDoubled ? base * 2 : base,
    housesDoubled,
  };
}

export function computeStonesScore(params: {
  stones: number;
  athenaExpansion: boolean;
  athenaStatueCompleted: boolean;
}): { points: number; pointsPerStone: number } {
  const stones = Math.max(0, Math.round(params.stones));
  const pointsPerStone = params.athenaExpansion && params.athenaStatueCompleted ? 5 : 1;
  return {
    points: stones * pointsPerStone,
    pointsPerStone,
  };
}

export function buildAkropolisEntries(
  session: GameSession,
  drafts: Record<string, AkropolisPlayerDraft>,
  config: AkropolisConfig,
  timestampIso: string,
): ScoreEntry[] {
  const entries: ScoreEntry[] = [];

  for (const player of session.players) {
    const draft = drafts[player.playerId] ?? createEmptyPlayerDraft();

    AKROPOLIS_DISTRICTS.forEach((district, idx) => {
      const input = draft[district] ?? { value: 0, stars: 0 };
      const { points, housesDoubled } = computeDistrictScore({
        district,
        value: input.value,
        stars: input.stars,
        housesVariantEnabled: config.variants.houses,
      });

      const metadata: AkropolisEntryMetadata = {
        category: district,
        districtValue: Math.max(0, Math.round(input.value)),
        stars: Math.max(0, Math.round(input.stars)),
        housesDoubled,
      };

      entries.push({
        id: crypto.randomUUID(),
        roundNumber: idx + 1,
        playerId: player.playerId,
        delta: points,
        metadata: metadata as unknown as Record<string, unknown>,
        createdAt: timestampIso,
      });
    });

    const { points: stonePoints, pointsPerStone } = computeStonesScore({
      stones: draft.stones,
      athenaExpansion: config.athenaExpansion,
      athenaStatueCompleted: draft.athenaStatueCompleted,
    });

    const stoneMeta: AkropolisEntryMetadata = {
      category: 'stones',
      stonesCount: Math.max(0, Math.round(draft.stones)),
      athenaStatueCompleted: config.athenaExpansion && draft.athenaStatueCompleted,
      pointsPerStone,
    };

    entries.push({
      id: crypto.randomUUID(),
      roundNumber: 6,
      playerId: player.playerId,
      delta: stonePoints,
      metadata: stoneMeta as unknown as Record<string, unknown>,
      createdAt: timestampIso,
    });
  }

  return entries;
}

function getStonesCountFromEntries(session: GameSession, playerId: string): number {
  let stones = 0;
  for (const entry of session.entries) {
    if (entry.playerId !== playerId) continue;
    const meta = entry.metadata as Partial<AkropolisEntryMetadata> | undefined;
    if (meta?.category === 'stones' && typeof meta.stonesCount === 'number') {
      stones += meta.stonesCount;
    }
  }
  return stones;
}

/**
 * Ranks Akropolis players by total score descending, breaking ties by most leftover Stones.
 */
export function rankAkropolisPlayers(session: GameSession): RankedPlayer[] {
  const base = defaultRankPlayers(session);
  const stonesByPlayer = new Map<string, number>(
    session.players.map((p) => [p.playerId, getStonesCountFromEntries(session, p.playerId)]),
  );

  const sorted = [...base].sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    const stonesA = stonesByPlayer.get(a.player.playerId) ?? 0;
    const stonesB = stonesByPlayer.get(b.player.playerId) ?? 0;
    if (stonesA !== stonesB) return stonesB - stonesA;
    return a.player.seatOrder - b.player.seatOrder;
  });

  const ranked: RankedPlayer[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    const prev = i > 0 ? ranked[i - 1] : null;
    const currStones = stonesByPlayer.get(item.player.playerId) ?? 0;
    const prevStones = prev ? (stonesByPlayer.get(prev.player.playerId) ?? 0) : -1;
    const exactTie = prev !== null && prev.score === item.score && prevStones === currStones;
    const rank = exactTie ? prev.rank : i + 1;

    ranked.push({
      ...item,
      rank,
      isTied: false,
    });
  }

  const rankCounts = new Map<number, number>();
  for (const item of ranked) {
    rankCounts.set(item.rank, (rankCounts.get(item.rank) ?? 0) + 1);
  }
  for (const item of ranked) {
    item.isTied = (rankCounts.get(item.rank) ?? 0) > 1;
  }

  return ranked;
}

export function getAkropolisWinnerIds(session: GameSession): string[] {
  return rankAkropolisPlayers(session)
    .filter((r) => r.rank === 1)
    .map((r) => r.player.playerId);
}
