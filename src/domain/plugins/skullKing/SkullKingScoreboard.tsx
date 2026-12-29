import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Crown,
  Flag,
  History,
  Lock,
  Minus,
  Plus,
  ScrollText,
  Sparkles,
  Trophy,
  Undo2,
  Waves,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameSession, ScoreEntry } from '../../models';
import { getNextRoundNumber, getWinnerIds, rankPlayers } from '../../ranking';
import type { ScoreboardProps } from '../types';
import { ScoreHistoryModal } from '../../../features/game/ScoreHistoryModal';
import { QuickCountPickerModal } from './QuickCountPickerModal';
import {
  calculateSkullKingRoundScore,
  checkSkullKingEndGame,
  getCardsForRound,
  getCardsSchedule,
  getDealerPlayerId,
  getSkullKingConfig,
  type SkullKingEntryMetadata,
} from './scoring';
import { SkullKingBonusModal } from './SkullKingBonusModal';

type RoundPhase = 'bidding' | 'tricks';

export function SkullKingScoreboard({
  session,
  onUpdateSession,
  onFinishGame,
  onAbandonGame,
}: ScoreboardProps) {
  const { t } = useTranslation();
  const config = getSkullKingConfig(session.modeConfig);
  const schedule = getCardsSchedule(config);
  const currentRound = getNextRoundNumber(session);
  const cardsInRound = getCardsForRound(config, currentRound);
  const dealerPlayerId = getDealerPlayerId(session.players, currentRound);

  const [phase, setPhase] = useState<RoundPhase>('bidding');
  const [bids, setBids] = useState<Record<string, number>>({});
  const [tricks, setTricks] = useState<Record<string, number>>({});
  const [bonuses, setBonuses] = useState<Record<string, number>>({});
  const [krakenPlayed, setKrakenPlayed] = useState(false);

  const [pickerState, setPickerState] = useState<{
    playerId: string;
    playerName: string;
    field: 'bid' | 'tricks';
  } | null>(null);
  const [bonusPlayer, setBonusPlayer] = useState<{ playerId: string; playerName: string } | null>(
    null,
  );
  const [historyTarget, setHistoryTarget] = useState<{ open: boolean; playerId?: string }>({
    open: false,
  });
  const [mismatchWarningOpen, setMismatchWarningOpen] = useState(false);
  const [dismissedEndBanner, setDismissedEndBanner] = useState(false);

  const totalBids = session.players.reduce((sum, p) => sum + (bids[p.playerId] ?? 0), 0);
  const totalTricks = session.players.reduce((sum, p) => sum + (tricks[p.playerId] ?? 0), 0);
  const expectedTricks = krakenPlayed ? Math.max(0, cardsInRound - 1) : cardsInRound;
  const tricksMatched = totalTricks === expectedTricks;

  const clampCount = (val: number) => Math.max(0, Math.min(cardsInRound, val));

  const adjustBid = (playerId: string, step: number) => {
    setBids((prev) => ({ ...prev, [playerId]: clampCount((prev[playerId] ?? 0) + step) }));
  };

  const adjustTricks = (playerId: string, step: number) => {
    setTricks((prev) => ({ ...prev, [playerId]: clampCount((prev[playerId] ?? 0) + step) }));
  };

  const resetRoundInputs = () => {
    setPhase('bidding');
    setBids({});
    setTricks({});
    setBonuses({});
    setKrakenPlayed(false);
  };

  const commitSkullKingRound = async () => {
    const now = new Date().toISOString();
    const newEntries: ScoreEntry[] = session.players.map((p) => {
      const bid = clampCount(bids[p.playerId] ?? 0);
      const tricksWon = clampCount(tricks[p.playerId] ?? 0);
      const rawBonus = Math.max(0, bonuses[p.playerId] ?? 0);
      const calc = calculateSkullKingRoundScore({
        scoringSystem: config.scoringSystem,
        cardsInRound,
        bid,
        tricks: tricksWon,
        rawBonus,
      });

      const metadata: SkullKingEntryMetadata = {
        cardsInRound,
        bid,
        tricks: tricksWon,
        rawBonus,
        appliedBonus: calc.appliedBonus,
        krakenPlayed,
        scoringSystem: config.scoringSystem,
      };

      return {
        id: crypto.randomUUID(),
        roundNumber: currentRound,
        playerId: p.playerId,
        delta: calc.total,
        metadata: metadata as unknown as Record<string, unknown>,
        createdAt: now,
      };
    });

    await onUpdateSession({
      ...session,
      entries: [...session.entries, ...newEntries],
    });
    resetRoundInputs();
  };

  const handleFinalizeClick = async () => {
    if (!tricksMatched) {
      setMismatchWarningOpen(true);
      return;
    }
    await commitSkullKingRound();
  };

  const handleUndo = async () => {
    if (session.entries.length === 0) return;
    const lastEntry = session.entries[session.entries.length - 1];
    const nextEntries = session.entries.filter((e) => e.createdAt !== lastEntry.createdAt);
    await onUpdateSession({ ...session, entries: nextEntries });
    resetRoundInputs();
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
  const endCheck = checkSkullKingEndGame(session);
  const showEndBanner = endCheck.shouldPromptEnd && !dismissedEndBanner;

  return (
    <div className="space-y-3.5">
      {/* Compact Header */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight break-words leading-tight">
            {session.title || t('modes.skullKing.name')}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold tabular-nums">
              {t('skullKing.roundHeader', {
                round: currentRound,
                total: schedule.length,
                cards: cardsInRound,
              })}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800">
              {config.scoringSystem === 'rascal'
                ? t('skullKing.config.rascalScoring')
                : t('skullKing.config.standardScoring')}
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
                {t('skullKing.allRoundsTitle')}
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/80">
                {t('skullKing.allRoundsCompleted', { count: schedule.length })}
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

      {/* Phase Status & Action Bar */}
      <div className="space-y-2">
        {/* Live Counters Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {phase === 'bidding' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold tabular-nums bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70">
              {t('skullKing.totalBids', { total: totalBids, cards: cardsInRound })}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold tabular-nums border ${
                  tricksMatched
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                }`}
              >
                {t('skullKing.tricksCounter', { total: totalTricks, expected: expectedTricks })}
              </span>

              <button
                type="button"
                onClick={() => setKrakenPlayed((prev) => !prev)}
                className={`min-h-8 px-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                  krakenPlayed
                    ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Waves className="h-3.5 w-3.5 shrink-0" />
                <span>{t('skullKing.krakenToggle')}</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleUndo()}
              disabled={session.entries.length === 0}
              aria-label={t('game.undo')}
              title={t('game.undo')}
              className="min-h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-xs font-medium flex items-center gap-1"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('game.undo')}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryTarget({ open: true })}
              aria-label={t('game.roundLog')}
              title={t('game.roundLog')}
              className="min-h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1"
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('game.roundLog')}</span>
            </button>
          </div>
        </div>

        {/* Primary Phase CTA Row */}
        <div className="flex items-center gap-2">
          {phase === 'bidding' ? (
            <button
              type="button"
              onClick={() => setPhase('tricks')}
              className="flex-1 min-h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>{t('skullKing.lockBids')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setPhase('bidding')}
                className="min-h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t('skullKing.editBids')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleFinalizeClick()}
                className="flex-1 min-h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t('game.finalizeRound', { round: currentRound })}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Compact Live Auto-Sorted Player Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ranked.map(({ player, score, rank, isTied }) => {
          const bid = bids[player.playerId] ?? 0;
          const tricksWon = tricks[player.playerId] ?? 0;
          const rawBonus = bonuses[player.playerId] ?? 0;
          const isLeader = rank === 1 && session.entries.length > 0;
          const isDealer = player.playerId === dealerPlayerId;

          const preview =
            phase === 'tricks'
              ? calculateSkullKingRoundScore({
                  scoringSystem: config.scoringSystem,
                  cardsInRound,
                  bid,
                  tricks: tricksWon,
                  rawBonus,
                })
              : null;

          return (
            <motion.div
              key={player.playerId}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className={`rounded-xl bg-white dark:bg-slate-900 border px-3 py-2 shadow-xs transition-colors space-y-1.5 ${
                isLeader
                  ? 'border-amber-400/80 dark:border-amber-500/60 ring-1 ring-amber-400/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Row 1: Rank + Full Unwrapped Name + Dealer Badge + Locked Bid (in Tricks) + History */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0 flex items-start gap-1.5 flex-wrap">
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
                      {t('skullKing.dealerBadge')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {phase === 'tricks' && (
                    <button
                      type="button"
                      onClick={() =>
                        setPickerState({
                          playerId: player.playerId,
                          playerName: player.nameSnapshot,
                          field: 'bid',
                        })
                      }
                      className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200"
                    >
                      {t('skullKing.bidShort', { bid })}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setHistoryTarget({ open: true, playerId: player.playerId })}
                    aria-label={t('game.historyModal.playerTitle', { name: player.nameSnapshot })}
                    className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
                  >
                    <History className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Row 2: Score (+ preview) on left, Bid/Tricks stepper (& Bonus button) on right */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-2xl font-extrabold tabular-nums tracking-tight leading-none">
                    {score}
                  </span>
                  {preview && (
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        preview.total > 0
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : preview.total < 0
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {preview.total > 0 ? `+${preview.total}` : preview.total}
                    </span>
                  )}
                </div>

                {phase === 'bidding' ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 mr-1">
                      {t('skullKing.bidLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustBid(player.playerId, -1)}
                      disabled={bid <= 0}
                      aria-label={`-1 bid ${player.nameSnapshot}`}
                      className="h-9 w-9 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPickerState({
                          playerId: player.playerId,
                          playerName: player.nameSnapshot,
                          field: 'bid',
                        })
                      }
                      className="h-9 min-w-10 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-base tabular-nums"
                    >
                      {bid}
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustBid(player.playerId, 1)}
                      disabled={bid >= cardsInRound}
                      aria-label={`+1 bid ${player.nameSnapshot}`}
                      className="h-9 w-9 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Always-visible + Bonus button */}
                    <button
                      type="button"
                      onClick={() =>
                        setBonusPlayer({
                          playerId: player.playerId,
                          playerName: player.nameSnapshot,
                        })
                      }
                      className={`h-9 px-2 rounded-lg text-xs font-bold border flex items-center gap-1 tabular-nums transition-colors ${
                        rawBonus > 0
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>{rawBonus > 0 ? `+${rawBonus}` : t('skullKing.bonusButton')}</span>
                    </button>

                    {/* Tricks stepper */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustTricks(player.playerId, -1)}
                        disabled={tricksWon <= 0}
                        aria-label={`-1 tricks ${player.nameSnapshot}`}
                        className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPickerState({
                            playerId: player.playerId,
                            playerName: player.nameSnapshot,
                            field: 'tricks',
                          })
                        }
                        className="h-9 min-w-9 px-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-base tabular-nums"
                      >
                        {tricksWon}
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustTricks(player.playerId, 1)}
                        disabled={tricksWon >= cardsInRound}
                        aria-label={`+1 tricks ${player.nameSnapshot}`}
                        className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Count Picker Modal (Bid or Tricks 0..cardsInRound) */}
      {pickerState && (
        <QuickCountPickerModal
          title={
            pickerState.field === 'bid'
              ? t('skullKing.bidLabel')
              : t('skullKing.tricksLabel')
          }
          playerName={pickerState.playerName}
          max={cardsInRound}
          currentValue={
            pickerState.field === 'bid'
              ? (bids[pickerState.playerId] ?? 0)
              : (tricks[pickerState.playerId] ?? 0)
          }
          onSelect={(val) => {
            if (pickerState.field === 'bid') {
              setBids((prev) => ({ ...prev, [pickerState.playerId]: val }));
            } else {
              setTricks((prev) => ({ ...prev, [pickerState.playerId]: val }));
            }
            setPickerState(null);
          }}
          onClose={() => setPickerState(null)}
        />
      )}

      {/* Guided Bonus Picker Modal */}
      {bonusPlayer && (
        <SkullKingBonusModal
          playerName={bonusPlayer.playerName}
          initialBonus={bonuses[bonusPlayer.playerId] ?? 0}
          onApply={(totalBonus) => {
            setBonuses((prev) => ({ ...prev, [bonusPlayer.playerId]: totalBonus }));
            setBonusPlayer(null);
          }}
          onClose={() => setBonusPlayer(null)}
        />
      )}

      {/* Tricks Mismatch Warning Modal */}
      {mismatchWarningOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setMismatchWarningOpen(false)}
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
                <h2 className="font-bold text-base">{t('skullKing.tricksMismatchTitle')}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t('skullKing.tricksMismatchBody', {
                    total: totalTricks,
                    expected: expectedTricks,
                  })}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMismatchWarningOpen(false)}
                className="min-h-10 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMismatchWarningOpen(false);
                  void commitSkullKingRound();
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
