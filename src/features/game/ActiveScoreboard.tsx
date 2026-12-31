import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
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
import {
  getDealerPlayerId,
  getNextRoundNumber,
  getWinnerIds,
  rankPlayers,
} from '../../domain/ranking';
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
  const [zeroRoundWarningOpen, setZeroRoundWarningOpen] = useState(false);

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

  const handleFinalizeRoundClick = async () => {
    if (!hasPendingChanges) {
      setZeroRoundWarningOpen(true);
      return;
    }

    const entries = session.players
      .map((p) => ({
        roundNumber: nextRoundNumber,
        playerId: p.playerId,
        delta: pendingDeltas[p.playerId] ?? 0,
      }))
      .filter((e) => e.delta !== 0);

    await commitEntries(entries);
    setPendingDeltas({});
  };

  const handleConfirmZeroRound = async () => {
    const entries = session.players.map((p) => ({
      roundNumber: nextRoundNumber,
      playerId: p.playerId,
      delta: 0,
    }));
    setZeroRoundWarningOpen(false);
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
  const dealerPlayerId = getDealerPlayerId(session.players, nextRoundNumber);
  const endCheck = plugin.checkEndGame ? plugin.checkEndGame(session) : null;
  const showTargetBanner = Boolean(endCheck?.shouldPromptEnd && !dismissedTargetBanner);
  const numpadTarget = numpadPlayerId
    ? ranked.find((r) => r.player.playerId === numpadPlayerId)
    : null;

  return (
    <div className="space-y-3.5">
      {/* Compact Header */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight break-words leading-tight">
            {session.title || t(plugin.nameKey)}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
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

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleAbandon()}
            className="min-h-9 px-2.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <XCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{t('game.abandonGame')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleFinish()}
            className="min-h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <Flag className="h-3.5 w-3.5 shrink-0" />
            <span>{t('game.finishGame')}</span>
          </button>
        </div>
      </header>

      {/* Target Score Reached Banner */}
      {showTargetBanner && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-amber-900 dark:text-amber-200">
                {t('game.targetReachedTitle')}
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/80">
                {t('game.targetReachedReason', { score: session.rules.targetScore })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDismissedTargetBanner(true)}
              className="min-h-9 px-3 rounded-lg bg-white/80 dark:bg-slate-900 text-xs font-semibold"
            >
              {t('game.keepPlaying')}
            </button>
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="min-h-9 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
            >
              {t('game.finishGame')}
            </button>
          </div>
        </div>
      )}

      {/* Action Bar: Always-enabled Finalize Round + Reset + Undo + Round Log */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleFinalizeRoundClick()}
          className="flex-1 min-h-11 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t('game.finalizeRound', { round: nextRoundNumber })}</span>
        </button>
        {hasPendingChanges && (
          <button
            type="button"
            onClick={() => setPendingDeltas({})}
            aria-label={t('game.clearRound')}
            title={t('game.clearRound')}
            className="min-h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium flex items-center justify-center"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={session.entries.length === 0}
          aria-label={t('game.undo')}
          title={t('game.undo')}
          className="min-h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-sm font-medium flex items-center gap-1.5"
        >
          <Undo2 className="h-4 w-4" />
          <span className="hidden sm:inline">{t('game.undo')}</span>
        </button>
        <button
          type="button"
          onClick={() => setHistoryTarget({ open: true })}
          aria-label={t('game.roundLog')}
          title={t('game.roundLog')}
          className="min-h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium flex items-center gap-1.5"
        >
          <ScrollText className="h-4 w-4" />
          <span className="hidden sm:inline">{t('game.roundLog')}</span>
        </button>
      </div>

      {/* Compact Live Auto-Sorted Player Cards (fits more players without scrolling) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ranked.map(({ player, score, rank, isTied, lastDelta }) => {
          const pending = pendingDeltas[player.playerId] ?? 0;
          const displayScore = score + pending;
          const isLeader = rank === 1 && session.entries.length > 0;
          const isDealer = player.playerId === dealerPlayerId;

          return (
            <motion.div
              key={player.playerId}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={`rounded-xl bg-white dark:bg-slate-900 border px-3 py-2 shadow-xs transition-colors space-y-1 ${
                pending !== 0
                  ? 'border-indigo-400 dark:border-indigo-500/80 ring-1 ring-indigo-400/30'
                  : isLeader
                    ? 'border-amber-400/80 dark:border-amber-500/60 ring-1 ring-amber-400/30'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Row 1: Compact Rank + Full Player Name (no truncation) + Dealer Badge + History */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setNumpadPlayerId(player.playerId)}
                  className="flex-1 min-w-0 text-left flex items-start gap-2 flex-wrap rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span
                    className={`h-6 min-w-6 px-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5 ${
                      isLeader
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isTied
                      ? t('game.tiedBadge', { rank })
                      : t('game.rankBadge', { rank })}
                  </span>

                  <span className="font-semibold text-[15px] leading-snug break-words">
                    {player.nameSnapshot}
                  </span>

                  {isDealer && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 mt-0.5 shrink-0">
                      <Crown className="h-3 w-3" />
                      {t('game.dealerBadge')}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setHistoryTarget({ open: true, playerId: player.playerId })}
                  aria-label={t('game.historyModal.playerTitle', { name: player.nameSnapshot })}
                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
                >
                  <History className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Row 2: Compact Score + Round Delta Pill (tap for Numpad) & Inline +/- controls */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setNumpadPlayerId(player.playerId)}
                  className="flex items-baseline gap-2 px-1.5 py-0.5 -ml-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="text-2xl font-extrabold tabular-nums tracking-tight leading-none">
                    {displayScore}
                  </span>
                  {pending !== 0 ? (
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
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
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustPendingDelta(player.playerId, -1)}
                      aria-label={`-1 ${player.nameSnapshot}`}
                      className="h-9 w-10 rounded-lg bg-rose-50 hover:bg-rose-100 active:scale-95 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-transform"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPendingDelta(player.playerId, 1)}
                      aria-label={`+1 ${player.nameSnapshot}`}
                      className="h-9 w-10 rounded-lg bg-emerald-50 hover:bg-emerald-100 active:scale-95 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {session.entries.length === 0 && !hasPendingChanges && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 pt-1">
          {t('game.noEntriesYet')}
        </p>
      )}

      {/* Zero-Change Round Warning Modal */}
      {zeroRoundWarningOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setZeroRoundWarningOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">
                  {t('game.zeroRoundWarningTitle', { round: nextRoundNumber })}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t('game.zeroRoundWarningBody', { round: nextRoundNumber })}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setZeroRoundWarningOpen(false)}
                className="min-h-10 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmZeroRound()}
                className="min-h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold"
              >
                {t('game.recordZeroRound')}
              </button>
            </div>
          </div>
        </div>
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
