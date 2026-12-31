import { useLiveQuery } from 'dexie-react-hooks';
import { ScrollText, Trash2, Trophy, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameSession } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';
import { rankPlayers } from '../../domain/ranking';
import { db } from '../../storage/dexie/db';
import { storage } from '../../storage/dexie/repositories';
import { ScoreHistoryModal } from '../game/ScoreHistoryModal';

export function HistoryPage() {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<'matches' | 'stats'>('matches');
  const [inspectSession, setInspectSession] = useState<GameSession | null>(null);

  const completed =
    useLiveQuery(async () => {
      const list = await db.sessions.where('status').equals('completed').toArray();
      return list.sort((a, b) =>
        (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt),
      );
    }, []) ?? [];

  const stats = useMemo(() => {
    const playerStats = new Map<string, { name: string; wins: number; games: number }>();
    const groupStats = new Map<string, { name: string; games: number; topWinner: Map<string, number> }>();

    for (const session of completed) {
      const winnerSet = new Set(session.winnerIds);
      for (const p of session.players) {
        const key = p.isGuest ? `guest:${p.nameSnapshot.toLowerCase()}` : p.playerId;
        const curr = playerStats.get(key) ?? { name: p.nameSnapshot, wins: 0, games: 0 };
        curr.games += 1;
        if (winnerSet.has(p.playerId)) curr.wins += 1;
        playerStats.set(key, curr);
      }

      if (session.groupId && session.groupNameSnapshot) {
        const gCurr = groupStats.get(session.groupId) ?? {
          name: session.groupNameSnapshot,
          games: 0,
          topWinner: new Map<string, number>(),
        };
        gCurr.games += 1;
        for (const p of session.players) {
          if (winnerSet.has(p.playerId)) {
            gCurr.topWinner.set(p.nameSnapshot, (gCurr.topWinner.get(p.nameSnapshot) ?? 0) + 1);
          }
        }
        groupStats.set(session.groupId, gCurr);
      }
    }

    const sortedPlayers = Array.from(playerStats.values()).sort(
      (a, b) => b.wins - a.wins || b.games - a.games || a.name.localeCompare(b.name),
    );
    const sortedGroups = Array.from(groupStats.values()).sort(
      (a, b) => b.games - a.games || a.name.localeCompare(b.name),
    );

    return { sortedPlayers, sortedGroups };
  }, [completed]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [i18n.language],
  );

  const dateOnlyFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
      }),
    [i18n.language],
  );

  const formatSessionDate = (session: GameSession): string => {
    if (session.playedDate) {
      const [y, m, d] = session.playedDate.split('-').map(Number);
      if (y && m && d) {
        return dateOnlyFormatter.format(new Date(y, m - 1, d));
      }
    }
    return dateFormatter.format(new Date(session.completedAt ?? session.updatedAt));
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('history.deleteMatchConfirm'))) return;
    await storage.sessions.delete(id);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('history.title')}</h1>
      </header>

      <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setTab('matches')}
          className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'matches'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('history.matchesTab')} ({completed.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('stats')}
          className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'stats'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('history.statsTab')}
        </button>
      </div>

      {completed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-slate-500 dark:text-slate-400">
          {t('history.empty')}
        </div>
      ) : tab === 'matches' ? (
        <ul className="space-y-3">
          {completed.map((session) => {
            const mode = gameModeRegistry.getOrDefault(session.gameModeId);
            const ranked = mode.rankPlayers ? mode.rankPlayers(session) : rankPlayers(session);
            const winners = ranked.filter((r) => r.rank === 1);
            const dateStr = formatSessionDate(session);

            return (
              <li
                key={session.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-bold text-base truncate">
                      {session.title || t(mode.nameKey)}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dateStr}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectSession(session)}
                      aria-label={t('game.roundLog')}
                      className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                    >
                      <ScrollText className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(session.id)}
                      aria-label={t('common.delete')}
                      className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />
                    {t('history.winnerLabel', {
                      names: winners.map((w) => w.player.nameSnapshot).join(' & '),
                    })}
                  </span>
                  {session.groupNameSnapshot && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      <Users className="h-3.5 w-3.5" />
                      {session.groupNameSnapshot}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {ranked.map(({ player, score, rank }) => (
                    <span key={player.playerId} className="tabular-nums">
                      <span className="text-slate-400 mr-1">#{rank}</span>
                      <span className="font-medium">{player.nameSnapshot}</span>{' '}
                      <span className="font-bold">{score}</span>
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('history.playerWins')}
            </h2>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.sortedPlayers.map((item) => (
                <li key={item.name} className="py-2.5 flex items-center justify-between">
                  <span className="font-semibold">{item.name}</span>
                  <div className="text-sm tabular-nums flex items-center gap-3">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {t('common.winsCount', { count: item.wins })}
                    </span>
                    <span className="text-slate-400">
                      {t('common.gamesCount', { count: item.games })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('history.groupWins')}
            </h2>
            {stats.sortedGroups.length === 0 ? (
              <p className="text-sm text-slate-500">{t('history.noGroupStats')}</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.sortedGroups.map((g) => {
                  const leaders = Array.from(g.topWinner.entries()).sort((a, b) => b[1] - a[1]);
                  return (
                    <li key={g.name} className="py-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{g.name}</span>
                        <span className="text-sm text-slate-500 tabular-nums">
                          {t('common.gamesCount', { count: g.games })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {leaders.map(([name, wins]) => `${name} (${wins})`).join(' · ')}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {inspectSession && (
        <ScoreHistoryModal
          session={inspectSession}
          readOnly
          onClose={() => setInspectSession(null)}
        />
      )}
    </div>
  );
}
