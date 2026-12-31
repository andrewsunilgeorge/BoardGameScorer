import type { GameSession, RankedPlayer } from './models';
import type { EndGameCheckResult } from './plugins/types';

export function computePlayerScore(session: GameSession, playerId: string): number {
  let total = session.rules.startingScore;
  for (const entry of session.entries) {
    if (entry.playerId === playerId) {
      total += entry.delta;
    }
  }
  return total;
}

/**
 * Sorts players live by current rank according to winCondition ('highest' | 'lowest').
 * Uses standard competition ranking (1, 1, 3) with stable seatOrder tie-breaking.
 */
export function rankPlayers(session: GameSession): RankedPlayer[] {
  const scoreMap = new Map<string, { score: number; count: number; lastDelta: number | null }>();

  for (const player of session.players) {
    scoreMap.set(player.playerId, {
      score: session.rules.startingScore,
      count: 0,
      lastDelta: null,
    });
  }

  for (const entry of session.entries) {
    const stat = scoreMap.get(entry.playerId);
    if (stat) {
      stat.score += entry.delta;
      stat.count += 1;
      stat.lastDelta = entry.delta;
    }
  }

  const sorted = [...session.players].sort((a, b) => {
    const scoreA = scoreMap.get(a.playerId)?.score ?? session.rules.startingScore;
    const scoreB = scoreMap.get(b.playerId)?.score ?? session.rules.startingScore;
    if (scoreA !== scoreB) {
      return session.rules.winCondition === 'highest' ? scoreB - scoreA : scoreA - scoreB;
    }
    return a.seatOrder - b.seatOrder;
  });

  const ranked: RankedPlayer[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const player = sorted[i];
    const stat = scoreMap.get(player.playerId)!;
    const prev = i > 0 ? ranked[i - 1] : null;
    const rank = prev && prev.score === stat.score ? prev.rank : i + 1;

    ranked.push({
      player,
      score: stat.score,
      rank,
      isTied: false,
      entryCount: stat.count,
      lastDelta: stat.lastDelta,
    });
  }

  // Mark tied players
  const rankCounts = new Map<number, number>();
  for (const item of ranked) {
    rankCounts.set(item.rank, (rankCounts.get(item.rank) ?? 0) + 1);
  }
  for (const item of ranked) {
    item.isTied = (rankCounts.get(item.rank) ?? 0) > 1;
  }

  return ranked;
}

export function getWinnerIds(session: GameSession): string[] {
  const ranked = rankPlayers(session);
  return ranked.filter((item) => item.rank === 1).map((item) => item.player.playerId);
}

export function getNextRoundNumber(session: GameSession): number {
  let maxRound = 0;
  for (const entry of session.entries) {
    if (entry.roundNumber > maxRound) {
      maxRound = entry.roundNumber;
    }
  }
  return maxRound + 1;
}

export function checkDefaultTargetScore(session: GameSession): EndGameCheckResult {
  const ranked = rankPlayers(session);
  const leadingPlayerIds = ranked
    .filter((item) => item.rank === 1)
    .map((item) => item.player.playerId);

  const { targetScore, startingScore } = session.rules;
  if (targetScore === null || session.entries.length === 0) {
    return { shouldPromptEnd: false, leadingPlayerIds };
  }

  const reached = ranked.some((item) =>
    targetScore >= startingScore ? item.score >= targetScore : item.score <= targetScore,
  );

  return {
    shouldPromptEnd: reached,
    reasonKey: reached ? 'game.targetReachedReason' : undefined,
    leadingPlayerIds,
  };
}

/**
 * Core table-order dealer rotation shared across Generic Scorer and all Phase 2 games.
 * Rotates clockwise through players sorted by seatOrder for each 1-indexed round.
 */
export function getDealerPlayerId(
  players: GameSession['players'],
  roundNumber: number,
): string | null {
  if (players.length === 0) return null;
  const ordered = [...players].sort((a, b) => a.seatOrder - b.seatOrder);
  const idx = (((roundNumber - 1) % ordered.length) + ordered.length) % ordered.length;
  return ordered[idx]?.playerId ?? null;
}
