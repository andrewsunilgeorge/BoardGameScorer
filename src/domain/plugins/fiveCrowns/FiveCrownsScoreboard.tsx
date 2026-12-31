import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Crown,
  Flag,
  History,
  RotateCcw,
  ScrollText,
  Sparkles,
  Trophy,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScoreHistoryModal } from '../../../features/game/ScoreHistoryModal';
import type { GameSession, ScoreEntry } from '../../models';
import {
  getDealerPlayerId,
  getNextRoundNumber,
  getWinnerIds,
  rankPlayers,
} from '../../ranking';
import type { ScoreboardProps } from '../types';
import { FiveCrownsCalculatorModal } from './FiveCrownsCalculatorModal';
import {
  checkFiveCrownsEndGame,
  getCardsForFiveCrownsRound,
  getFiveCrownsConfig,
  getFiveCrownsSchedule,
  getRankTranslationKey,
  type FiveCrownsCardRank,
  type FiveCrownsEntryMetadata,
} from './scoring';

interface StagedPlayerScore {
  points: number;
  wentOut: boolean;
  cards?: FiveCrownsCardRank[];
}

export function FiveCrownsScoreboard({
  session,
  onUpdateSession,
  onFinishGame,
  onAbandonGame,
}: ScoreboardProps) {
  const { t } = useTranslation();
  const config = getFiveCrownsConfig(session.modeConfig);
  const schedule = getFiveCrownsSchedule(config);
  const currentRound = getNextRoundNumber(session);
  const cardsInRound = getCardsForFiveCrownsRound(config, currentRound);
  const wildRank = cardsInRound;
  const dealerPlayerId = getDealerPlayerId(session.players, currentRound);

  const [staged, setStaged] = useState<Record<string, StagedPlayerScore>>({});
  const [calcTarget, setCalcTarget] = useState<{ playerId: string; playerName: string } | null>(
    null,
  );
  const [historyTarget, setHistoryTarget] = useState<{ open: boolean; playerId?: string }>({
    open: false,
  });
  const [noOutWarningOpen, setNoOutWarningOpen] = useState(false);
  const [dismissedEndBanner, setDismissedEndBanner] = useState(false);

  const formatRank = (rank: number) => {
    const key = getRankTranslationKey(rank as 3);
    return key.startsWith('fiveCrowns.') ? t(key) : key;
  };

  const hasAnyStaged = Object.keys(staged).length > 0;
  const hasSomeoneOut = session.players.some((p) => {
    const s = staged[p.playerId];
    return s ? s.wentOut || s.points === 0 : false;
  });

  const markPlayerOut = (playerId: string) => {
    setStaged((prev) => ({
      ...prev,
      [playerId]: { points: 0, wentOut: true, cards: [] },
    }));
  };

  const setPlayerCalculatedScore = (
    playerId: string,
    points: number,
    cards?: FiveCrownsCardRank[],
  ) => {
    setStaged((prev) => ({
      ...prev,
      [playerId]: { points: Math.max(0, points), wentOut: points === 0, cards },
    }));
  };

  const commitRound = async () => {
    const now = new Date().toISOString();
    const newEntries: ScoreEntry[] = session.players.map((p) => {
      const s = staged[p.playerId];
      const points = s?.points ?? 0;
      const wentOut = s ? s.wentOut || points === 0 : true;
      const metadata: FiveCrownsEntryMetadata = {
        cardsInRound,
        wildRank,
        wentOut,
        cards: s?.cards && s.cards.length > 0 ? s.cards : undefined,
      };
      return {
        id: crypto.randomUUID(),
        roundNumber: currentRound,
        playerId: p.playerId,
        delta: points,
        metadata: metadata as unknown as Record<string, unknown>,
        createdAt: now,
      };
    });

    await onUpdateSession({
      ...session,
      entries: [...session.entries, ...newEntries],
    });
    setStaged({});
  };

  const handleFinalizeClick = async () => {
    if (!hasSomeoneOut) {
      setNoOutWarningOpen(true);
      return;
    }
    await commitRound();
  };

  const handleUndo = async () => {
    if (session.entries.length === 0) return;
    const lastEntry = session.entries[session.entries.length - 1];
    const nextEntries = session.entries.filter((e) => e.createdAt !== lastEntry.createdAt);
    await onUpdateSession({ ...session, entries: nextEntries });
    setStaged({});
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
  const endCheck = checkFiveCrownsEndGame(session);
  const showEndBanner = endCheck.shouldPromptEnd && !dismissedEndBanner;

  return (
    <div className="space-y-3.5">
      {/* Compact Header */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight break-words leading-tight">
            {session.title || t('modes.fiveCrowns.name')}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-medium">
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold tabular-nums">
              {t('fiveCrowns.roundHeader', {
                round: currentRound,
                total: schedule.length,
                cards: cardsInRound,
              })}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 font-bold">
              <Sparkles className="h-3 w-3 shrink-0" />
              {t('fiveCrowns.wildPill', { rank: formatRank(wildRank) })}
            </span>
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

      {/* Scheduled Rounds Completed Banner */}
      {showEndBanner && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-amber-900 dark:text-amber-200">
                {t('fiveCrowns.allRoundsTitle')}
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/80">
                {t('fiveCrowns.allRoundsCompleted', { count: schedule.length })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDismissedEndBanner(true)}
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

      {/* Action Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleFinalizeClick()}
          className="flex-1 min-h-11 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t('game.finalizeRound', { round: currentRound })}</span>
        </button>
        {hasAnyStaged && (
          <button
            type="button"
            onClick={() => setStaged({})}
            aria-label={t('game.clearRound')}
            title={t('game.clearRound')}
            className="min-h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center"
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

      {/* Compact Live Auto-Sorted Player Cards (Lowest Score #1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ranked.map(({ player, score, rank, isTied }) => {
          const playerStaged = staged[player.playerId];
          const isLeader = rank === 1 && session.entries.length > 0;
          const isDealer = player.playerId === dealerPlayerId;
          const isOut = Boolean(playerStaged && (playerStaged.wentOut || playerStaged.points === 0));
          const stagedPts = playerStaged?.points ?? 0;

          return (
            <motion.div
              key={player.playerId}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={`rounded-xl bg-white dark:bg-slate-900 border px-3 py-2 shadow-xs transition-colors space-y-1.5 ${
                playerStaged
                  ? isOut
                    ? 'border-emerald-400 dark:border-emerald-600/80 ring-1 ring-emerald-400/30'
                    : 'border-indigo-400 dark:border-indigo-500/80 ring-1 ring-indigo-400/30'
                  : isLeader
                    ? 'border-amber-400/80 dark:border-amber-500/60 ring-1 ring-amber-400/30'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Row 1: Rank + Full Unwrapped Name + Dealer Badge + History */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalcTarget({ playerId: player.playerId, playerName: player.nameSnapshot })
                  }
                  className="flex-1 min-w-0 text-left flex items-start gap-1.5 flex-wrap rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <span
                    className={`h-6 min-w-6 px-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5 ${
                      isLeader
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isTied ? t('game.tiedBadge', { rank }) : t('game.rankBadge', { rank })}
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

              {/* Row 2: Total Score + Staged Delta on left; Out (0) & Calculator button on right */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalcTarget({ playerId: player.playerId, playerName: player.nameSnapshot })
                  }
                  className="flex items-baseline gap-2 px-1.5 py-0.5 -ml-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="text-2xl font-extrabold tabular-nums tracking-tight leading-none">
                    {score}
                  </span>
                  {playerStaged && (
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        isOut
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {isOut ? t('fiveCrowns.outBadge') : `+${stagedPts}`}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => markPlayerOut(player.playerId)}
                    className={`h-9 px-2.5 rounded-lg text-xs font-bold border flex items-center gap-1 transition-colors ${
                      isOut
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900/70 dark:text-emerald-300'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('fiveCrowns.outButton')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCalcTarget({ playerId: player.playerId, playerName: player.nameSnapshot })
                    }
                    className="h-9 px-2.5 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70 flex items-center gap-1"
                  >
                    <Calculator className="h-3.5 w-3.5 shrink-0" />
                    <span>{stagedPts > 0 ? `+${stagedPts}` : t('fiveCrowns.cardsButton')}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Card Calculator + Numpad Modal */}
      {calcTarget && (
        <FiveCrownsCalculatorModal
          playerName={calcTarget.playerName}
          wildRank={wildRank}
          initialPoints={staged[calcTarget.playerId]?.points ?? 0}
          initialCards={staged[calcTarget.playerId]?.cards}
          onApply={(pts, cards) => {
            setPlayerCalculatedScore(calcTarget.playerId, pts, cards);
            setCalcTarget(null);
          }}
          onClose={() => setCalcTarget(null)}
        />
      )}

      {/* No Player Went Out Warning Modal */}
      {noOutWarningOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setNoOutWarningOpen(false)}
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
                  {t('fiveCrowns.noOutWarningTitle', { round: currentRound })}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t('fiveCrowns.noOutWarningBody')}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNoOutWarningOpen(false)}
                className="min-h-10 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoOutWarningOpen(false);
                  void commitRound();
                }}
                className="min-h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold"
              >
                {t('skullKing.finalizeAnyway')}
              </button>
            </div>
          </div>
        </div>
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
