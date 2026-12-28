import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Flag,
  History,
  Minus,
  Plus,
  RotateCcw,
  ScrollText,
  Trophy,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameSession, ScoreEntry } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';
import { getNextRoundNumber, getWinnerIds, rankPlayers } from '../../domain/ranking';
import { NumpadModal } from './NumpadModal';
import { ScoreHistoryModal } from './ScoreHistoryModal';

interface ActiveScoreboardProps {
  session: GameSession;
  onUpdateSession: (next: GameSession) => Promise<void>;
  onFinishGame: (completed: GameSession) => Promise<void>;
  onAbandonGame: (sessionId: string) => Promise<void>;
}

export function ActiveScoreboard({
  session,
  onUpdateSession,
  onFinishGame,
  onAbandonGame,
}: ActiveScoreboardProps) {
  const { t } = useTranslation();
  const plugin = gameModeRegistry.getOrDefault(session.gameModeId);

  const [numpadPlayerId, setNumpadPlayerId] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ open: boolean; playerId?: string }>({
    open: false,
  });
  const [dismissedTargetBanner, setDismissedTargetBanner] = useState(false);

  // Staged deltas for the current round before clicking "Finalize Round"
  const [pendingDeltas, setPendingDeltas] = useState<Record<string, number>>({});

  const nextRoundNumber = getNextRoundNumber(session);
  const hasPendingChanges = Object.values(pendingDeltas).some((v) => v !== 0);

  const commitEntries = useCallback(
    async (rawEntries: Omit<ScoreEntry, 'id' | 'createdAt'>[]) => {
      const processed = plugin.computeRoundEntries
        ? plugin.computeRoundEntries(rawEntries, session)
        : rawEntries;

      const now = new Date().toISOString();
      const newEntries: ScoreEntry[] = processed.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
        createdAt: now,
      }));

      await onUpdateSession({
        ...session,
        entries: [...session.entries, ...newEntries],
      });
    },
    [onUpdateSession, plugin, session],
  );

  const adjustPendingDelta = (playerId: string, step: number) => {
    setPendingDeltas((prev) => {
      const nextVal = (prev[playerId] ?? 0) + step;
      if (nextVal === 0) {
        const rest = { ...prev };
        delete rest[playerId];
        return rest;
      }
      return { ...prev, [playerId]: nextVal };
    });
  };

  const setPendingDelta = (playerId: string, delta: number) => {
    setPendingDeltas((prev) => {
      if (delta === 0) {
        const rest = { ...prev };
        delete rest[playerId];
        return rest;
      }
      return { ...prev, [playerId]: delta };
    });
  };

  const handleFinalizeRound = async () => {
    const entries = session.players
      .map((p) => ({
        roundNumber: nextRoundNumber,
        playerId: p.playerId,
        delta: pendingDeltas[p.playerId] ?? 0,
      }))
      .filter((e) => e.delta !== 0);

    if (entries.length === 0) return;

    await commitEntries(entries);
    setPendingDeltas({});
  };

  const handleUndo = async () => {
    if (session.entries.length === 0) return;
    const lastEntry = session.entries[session.entries.length - 1];
    // Reverses the entire last finalized round batch (matching createdAt)
    const nextEntries = session.entries.filter((e) => e.createdAt !== lastEntry.createdAt);
    await onUpdateSession({ ...session, entries: nextEntries });
  };

  const handleEditEntry = async (entryId: string, newDelta: number) => {
    const nextEntries = session.entries.map((e) =>
      e.id === entryId ? { ...e, delta: newDelta } : e,
    );
    await onUpdateSession({ ...session, entries: nextEntries });
  };

  const handleDeleteEntry = async (entryId: string) => {
    const nextEntries = session.entries.filter((e) => e.id !== entryId);
    await onUpdateSession({ ...session, entries: nextEntries });
  };

  const handleFinish = async () => {
    if (!window.confirm(t('game.confirmFinish'))) return;
    const now = new Date().toISOString();
    const completed: GameSession = {
      ...session,
      status: 'completed',
      winnerIds: getWinnerIds(session),
      completedAt: now,
      updatedAt: now,
    };
    await onFinishGame(completed);
  };

  const handleAbandon = async () => {
    if (!window.confirm(t('game.confirmDiscard'))) return;
    await onAbandonGame(session.id);
  };

  const ranked = rankPlayers(session);
  const endCheck = plugin.checkEndGame ? plugin.checkEndGame(session) : null;
  const showTargetBanner = Boolean(endCheck?.shouldPromptEnd && !dismissedTargetBanner);
  const numpadTarget = numpadPlayerId
    ? ranked.find((r) => r.player.playerId === numpadPlayerId)
    : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight break-words">
              {session.title || t(plugin.nameKey)}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800">
                {session.rules.winCondition === 'highest'
                  ? t('setup.highestWins')
                  : t('setup.lowestWins')}
              </span>
              {session.rules.targetScore !== null && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  {t('game.targetLabel', { score: session.rules.targetScore })}
                </span>
              )}
              {session.groupNameSnapshot && (
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800">
                  {session.groupNameSnapshot}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleAbandon()}
              className="min-h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{t('game.abandonGame')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="min-h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Flag className="h-4 w-4 shrink-0" />
              <span>{t('game.finishGame')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Target Score Reached Banner */}
      {showTargetBanner && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900 dark:text-amber-200">
                {t('game.targetReachedTitle')}
              </p>
              <p className="text-sm text-amber-800/90 dark:text-amber-300/80">
                {t('game.targetReachedReason', { score: session.rules.targetScore })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDismissedTargetBanner(true)}
              className="min-h-10 px-3 rounded-xl bg-white/80 dark:bg-slate-900 text-sm font-semibold"
            >
              {t('game.keepPlaying')}
            </button>
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="min-h-10 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold"
            >
              {t('game.finishGame')}
            </button>
          </div>
        </div>
      )}

      {/* Action Bar: Finalize Round + Reset + Undo + Round Log */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleFinalizeRound()}
          disabled={!hasPendingChanges}
          className="flex-1 min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:hover:bg-indigo-600 text-white font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{t('game.finalizeRound', { round: nextRoundNumber })}</span>
        </button>
        {hasPendingChanges && (
          <button
            type="button"
            onClick={() => setPendingDeltas({})}
            aria-label={t('game.clearRound')}
            title={t('game.clearRound')}
            className="min-h-12 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium flex items-center justify-center"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={session.entries.length === 0}
          aria-label={t('game.undo')}
          title={t('game.undo')}
          className="min-h-12 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-40 font-medium flex items-center gap-1.5"
        >
          <Undo2 className="h-5 w-5" />
          <span className="hidden sm:inline">{t('game.undo')}</span>
        </button>
        <button
          type="button"
          onClick={() => setHistoryTarget({ open: true })}
          aria-label={t('game.roundLog')}
          title={t('game.roundLog')}
          className="min-h-12 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-medium flex items-center gap-1.5"
        >
          <ScrollText className="h-5 w-5" />
          <span className="hidden sm:inline">{t('game.roundLog')}</span>
        </button>
      </div>

      {/* Live Auto-Sorted Player Cards (2-row layout so full names are always readable on mobile) */}
      <div className="space-y-3">
        {ranked.map(({ player, score, rank, isTied, lastDelta }) => {
          const pending = pendingDeltas[player.playerId] ?? 0;
          const displayScore = score + pending;
          const isLeader = rank === 1 && session.entries.length > 0;

          return (
            <motion.div
              key={player.playerId}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 shadow-xs transition-colors space-y-3 ${
                pending !== 0
                  ? 'border-indigo-400 dark:border-indigo-500/80 ring-1 ring-indigo-400/30'
                  : isLeader
                    ? 'border-amber-400/80 dark:border-amber-500/60 ring-1 ring-amber-400/30'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Row 1: Rank badge + Full Player Name (no truncation) + History */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setNumpadPlayerId(player.playerId)}
                  className="flex-1 min-w-0 text-left flex items-start gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span
                    className={`h-8 min-w-8 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5 ${
                      isLeader
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isTied
                      ? t('game.tiedBadge', { rank })
                      : t('game.rankBadge', { rank })}
                  </span>

                  <span className="font-bold text-lg leading-snug break-words">
                    {player.nameSnapshot}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setHistoryTarget({ open: true, playerId: player.playerId })}
                  aria-label={t('game.historyModal.playerTitle', { name: player.nameSnapshot })}
                  className="h-9 w-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
                >
                  <History className="h-4 w-4" />
                </button>
              </div>

              {/* Row 2: Score + Round Delta Pill (tap for Numpad) & Inline +/- controls */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setNumpadPlayerId(player.playerId)}
                  className="flex items-baseline gap-2.5 px-2 py-1 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="text-3xl font-extrabold tabular-nums tracking-tight">
                    {displayScore}
                  </span>
                  {pending !== 0 ? (
                    <span
                      className={`text-sm font-bold px-2 py-0.5 rounded-lg tabular-nums ${
                        pending > 0
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {pending > 0 ? `+${pending}` : pending}
                    </span>
                  ) : lastDelta !== null ? (
                    <span className="text-xs font-medium text-slate-400 tabular-nums">
                      ({lastDelta >= 0 ? `+${lastDelta}` : lastDelta})
                    </span>
                  ) : null}
                </button>

                {plugin.allowInlineQuickAdjust && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustPendingDelta(player.playerId, -1)}
                      aria-label={`-1 ${player.nameSnapshot}`}
                      className="h-11 w-12 rounded-xl bg-rose-50 hover:bg-rose-100 active:scale-95 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-transform"
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPendingDelta(player.playerId, 1)}
                      aria-label={`+1 ${player.nameSnapshot}`}
                      className="h-11 w-12 rounded-xl bg-emerald-50 hover:bg-emerald-100 active:scale-95 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {session.entries.length === 0 && !hasPendingChanges && (
        <p className="text-center text-sm text-slate-500 dark:text-slate-400 pt-2">
          {t('game.noEntriesYet')}
        </p>
      )}

      {/* Numpad Modal (stages pending delta for current round) */}
      {numpadTarget && (
        <NumpadModal
          playerName={numpadTarget.player.nameSnapshot}
          currentScore={numpadTarget.score}
          initialDelta={pendingDeltas[numpadTarget.player.playerId] ?? 0}
          onApply={(delta) => {
            setPendingDelta(numpadTarget.player.playerId, delta);
            setNumpadPlayerId(null);
          }}
          onClose={() => setNumpadPlayerId(null)}
        />
      )}

      {/* Score History Modal */}
      {historyTarget.open && (
        <ScoreHistoryModal
          session={session}
          playerId={historyTarget.playerId}
          onEditEntry={(entryId, newDelta) => void handleEditEntry(entryId, newDelta)}
          onDeleteEntry={(entryId) => void handleDeleteEntry(entryId)}
          onClose={() => setHistoryTarget({ open: false })}
        />
      )}
    </div>
  );
}
