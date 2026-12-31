import { History, Plus, RotateCcw, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { GameSession } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';
import { rankPlayers } from '../../domain/ranking';

interface GameSummaryProps {
  session: GameSession;
  onPlayAgain: () => void;
  onNewGame: () => void;
}

export function GameSummary({ session, onPlayAgain, onNewGame }: GameSummaryProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const plugin = gameModeRegistry.getOrDefault(session.gameModeId);
  const ranked = plugin.rankPlayers ? plugin.rankPlayers(session) : rankPlayers(session);
  const winners = ranked.filter((r) => r.rank === 1);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white p-6 text-center shadow-lg space-y-2">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center">
          <Trophy className="h-8 w-8 text-amber-300" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100">
          {t('game.summary.title')}
        </p>
        <h1 className="text-2xl font-extrabold">
          {winners.map((w) => w.player.nameSnapshot).join(' & ')}
        </h1>
        <p className="text-sm text-indigo-100">
          {winners.length > 1 ? t('game.summary.winners') : t('game.summary.winner')} ·{' '}
          <span className="font-bold tabular-nums">
            {winners[0]?.score ?? 0} {t('common.pts')}
          </span>
        </p>
      </div>

      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t('game.summary.finalStandings')}
        </h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {ranked.map(({ player, score, rank }) => (
            <li key={player.playerId} className="py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className={`h-8 w-8 rounded-lg text-sm font-bold flex items-center justify-center tabular-nums ${
                    rank === 1
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  #{rank}
                </span>
                <span className="font-semibold text-base">{player.nameSnapshot}</span>
              </div>
              <span className="text-xl font-extrabold tabular-nums">{score}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2"
        >
          <RotateCcw className="h-5 w-5" />
          <span>{t('game.playAgain')}</span>
        </button>
        <button
          type="button"
          onClick={onNewGame}
          className="min-h-12 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold flex items-center justify-center gap-2"
        >
          <Plus className="h-5 w-5" />
          <span>{t('game.newGame')}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => navigate('/history')}
        className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-900"
      >
        <History className="h-4 w-4" />
        <span>{t('game.summary.backToHistory')}</span>
      </button>
    </div>
  );
}
