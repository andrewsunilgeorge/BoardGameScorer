import { motion } from 'framer-motion';
import {
  Flag,
  History,
  Layers,
  Minus,
  Plus,
  ScrollText,
  Trophy,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
}

const INLINE_DEBOUNCE_MS = 800;

export function ActiveScoreboard({
  session,
  onUpdateSession,
  onFinishGame,
}: ActiveScoreboardProps) {
  const { t } = useTranslation();
  const plugin = gameModeRegistry.getOrDefault(session.gameModeId);
  const RoundEntryComponent = plugin.RoundEntryComponent;

  const [numpadPlayerId, setNumpadPlayerId] = useState<string | null>(null);
  const [roundFlowOpen, setRoundFlowOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<{ open: boolean; playerId?: string }>({
    open: false,
  });
  const [dismissedTargetBanner, setDismissedTargetBanner] = useState(false);

  // Pending inline +/- deltas with debounce so cards don't jump mid-tap
  const [pendingDeltas, setPendingDeltas] = useState<Record<string, number>>({});
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const commitEntries = useCallback(
    async (rawEntries: Omit<ScoreEntry, 'id' | 'createdAt'>[]) => {
      const current = sessionRef.current;
      const processed = plugin.computeRoundEntries
        ? plugin.computeRoundEntries(rawEntries, current)
        : rawEntries;

      const now = new Date().toISOString();
      const newEntries: ScoreEntry[] = processed.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
        createdAt: now,
      }));

      await onUpdateSession({
        ...current,
        entries: [...current.entries, ...newEntries],
      });
    },
    [onUpdateSession, plugin],
  );

  const flushPendingPlayer = useCallback(
    async (playerId: string, delta: number) => {
      if (delta === 0) return;
      const roundNumber = getNextRoundNumber(sessionRef.current);
      await commitEntries([{ roundNumber, playerId, delta }]);
    },
    [commitEntries],
  );

  const handleInlineAdjust = (playerId: string, step: number) => {
    setPendingDeltas((prev) => {
      const nextVal = (prev[playerId] ?? 0) + step;

      if (timersRef.current[playerId]) {
        clearTimeout(timersRef.current[playerId]);
      }

      timersRef.current[playerId] = setTimeout(() => {
        delete timersRef.current[playerId];
        setPendingDeltas((curr) => {
          const toCommit = curr[playerId] ?? 0;
          const rest = { ...curr };
          delete rest[playerId];
          if (toCommit !== 0) {
            void flushPendingPlayer(playerId, toCommit);
          }
          return rest;
        });
      }, INLINE_DEBOUNCE_MS);

      return { ...prev, [playerId]: nextVal };
    });
  };

  // Cleanup debounce timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const handleUndo = async () => {
    if (session.entries.length === 0) return;
    const lastEntry = session.entries[session.entries.length - 1];
    // If multiple entries share the exact same createdAt timestamp (from Score Round), undo the batch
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

  const ranked = rankPlayers(session);
  const endCheck = plugin.checkEndGame ? plugin.checkEndGame(session) : null;
  const showTargetBanner = Boolean(endCheck?.shouldPromptEnd && !dismissedTargetBanner);
  const numpadTarget = numpadPlayerId
    ? ranked.find((r) => r.player.playerId === numpadPlayerId)
    : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight truncate">
            {session.title || t(plugin.nameKey)}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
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

        <button
          type="button"
          onClick={() => void handleFinish()}
          className="min-h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-sm font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Flag className="h-4 w-4" />
          <span>{t('game.finishGame')}</span>
        </button>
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

      {/* Action Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRoundFlowOpen(true)}
          className="flex-1 min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <Layers className="h-5 w-5" />
          <span>{t('game.scoreRound')}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={session.entries.length === 0}
          aria-label={t('game.undo')}
          className="min-h-12 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-40 font-medium flex items-center gap-1.5"
        >
          <Undo2 className="h-5 w-5" />
          <span className="hidden sm:inline">{t('game.undo')}</span>
        </button>
        <button
          type="button"
          onClick={() => setHistoryTarget({ open: true })}
          aria-label={t('game.roundLog')}
          className="min-h-12 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-medium flex items-center gap-1.5"
        >
          <ScrollText className="h-5 w-5" />
          <span className="hidden sm:inline">{t('game.roundLog')}</span>
        </button>
      </div>

      {/* Live Auto-Sorted Player Cards */}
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
              className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 shadow-xs transition-colors ${
                isLeader
                  ? 'border-amber-400/80 dark:border-amber-500/60 ring-1 ring-amber-400/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                {/* Left: Rank + Name + Tap-for-Numpad area */}
                <button
                  type="button"
                  onClick={() => setNumpadPlayerId(player.playerId)}
                  className="flex-1 min-w-0 text-left flex items-center gap-3 py-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span
                    className={`h-9 min-w-9 px-2 rounded-xl text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                      isLeader
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isTied
                      ? t('game.tiedBadge', { rank })
                      : t('game.rankBadge', { rank })}
                  </span>

                  <div className="min-w-0">
                    <p className="font-bold text-lg truncate">{player.nameSnapshot}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {pending !== 0 ? (
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {t('game.pendingDelta', {
                            delta: pending > 0 ? `+${pending}` : pending,
                          })}
                        </span>
                      ) : lastDelta !== null ? (
                        <span className="tabular-nums">
                          {lastDelta >= 0 ? `+${lastDelta}` : lastDelta}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>

                {/* Right: Score + Inline +/- + History */}
                <div className="flex items-center gap-2 shrink-0">
                  {plugin.allowInlineQuickAdjust && (
                    <button
                      type="button"
                      onClick={() => handleInlineAdjust(player.playerId, -1)}
                      aria-label={`-1 ${player.nameSnapshot}`}
                      className="h-11 w-11 rounded-xl bg-rose-50 hover:bg-rose-100 active:scale-95 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-transform"
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setNumpadPlayerId(player.playerId)}
                    className="min-w-16 px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-center"
                  >
                    <span className="text-3xl font-extrabold tabular-nums tracking-tight">
                      {displayScore}
                    </span>
                  </button>

                  {plugin.allowInlineQuickAdjust && (
                    <button
                      type="button"
                      onClick={() => handleInlineAdjust(player.playerId, 1)}
                      aria-label={`+1 ${player.nameSnapshot}`}
                      className="h-11 w-11 rounded-xl bg-emerald-50 hover:bg-emerald-100 active:scale-95 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setHistoryTarget({ open: true, playerId: player.playerId })}
                    aria-label={t('game.historyModal.playerTitle', { name: player.nameSnapshot })}
                    className="h-10 w-10 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 flex items-center justify-center"
                  >
                    <History className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {session.entries.length === 0 && (
        <p className="text-center text-sm text-slate-500 dark:text-slate-400 pt-2">
          {t('game.noEntriesYet')}
        </p>
      )}

      {/* Numpad Modal */}
      {numpadTarget && (
        <NumpadModal
          playerName={numpadTarget.player.nameSnapshot}
          currentScore={numpadTarget.score}
          onApply={(delta) => {
            const roundNumber = getNextRoundNumber(session);
            void commitEntries([{ roundNumber, playerId: numpadTarget.player.playerId, delta }]);
            setNumpadPlayerId(null);
          }}
          onClose={() => setNumpadPlayerId(null)}
        />
      )}

      {/* Score Round Flow (delegated to active GameModePlugin) */}
      {roundFlowOpen && (
        <RoundEntryComponent
          session={session}
          roundNumber={getNextRoundNumber(session)}
          onCommitRound={(entries) => {
            void commitEntries(entries);
            setRoundFlowOpen(false);
          }}
          onCancel={() => setRoundFlowOpen(false)}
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
