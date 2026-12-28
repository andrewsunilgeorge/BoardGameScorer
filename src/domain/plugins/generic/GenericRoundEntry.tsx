import { ArrowLeft, ArrowRight, Check, Delete, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoundEntryProps } from '../types';
import { computePlayerScore } from '../../ranking';

export function GenericRoundEntry({
  session,
  roundNumber,
  onCommitRound,
  onCancel,
}: RoundEntryProps) {
  const { t } = useTranslation();
  const orderedPlayers = [...session.players].sort((a, b) => a.seatOrder - b.seatOrder);

  const [stepIndex, setStepIndex] = useState(0); // 0..N-1 = players, N = review
  const [deltas, setDeltas] = useState<Record<string, number>>(() =>
    Object.fromEntries(orderedPlayers.map((p) => [p.playerId, 0])),
  );
  const [sign, setSign] = useState<1 | -1>(1);
  const [digits, setDigits] = useState<string>('');

  const isReview = stepIndex >= orderedPlayers.length;
  const currentPlayer = !isReview ? orderedPlayers[stepIndex] : null;

  const loadPlayerValue = (playerId: string) => {
    const val = deltas[playerId] ?? 0;
    setSign(val < 0 ? -1 : 1);
    setDigits(val === 0 ? '' : String(Math.abs(val)));
  };

  const currentDelta = digits === '' ? 0 : sign * parseInt(digits, 10);

  const saveCurrentAndMove = (nextIndex: number) => {
    if (currentPlayer) {
      setDeltas((prev) => ({ ...prev, [currentPlayer.playerId]: currentDelta }));
    }
    setStepIndex(nextIndex);
    if (nextIndex < orderedPlayers.length) {
      const nextPlayer = orderedPlayers[nextIndex];
      const nextVal =
        currentPlayer && nextPlayer.playerId === currentPlayer.playerId
          ? currentDelta
          : (deltas[nextPlayer.playerId] ?? 0);
      setSign(nextVal < 0 ? -1 : 1);
      setDigits(nextVal === 0 ? '' : String(Math.abs(nextVal)));
    }
  };

  const handleCommit = () => {
    const entries = orderedPlayers.map((p) => ({
      roundNumber,
      playerId: p.playerId,
      delta: deltas[p.playerId] ?? 0,
    }));
    onCommitRound(entries);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 md:p-4">
      <div className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {isReview
                ? t('game.roundFlow.reviewTitle', { round: roundNumber })
                : t('game.roundFlow.title', { round: roundNumber })}
            </p>
            {currentPlayer && (
              <h2 className="text-xl font-bold mt-0.5">
                {currentPlayer.nameSnapshot}{' '}
                <span className="text-sm font-normal text-slate-500">
                  ({t('game.roundFlow.stepOf', { current: stepIndex + 1, total: orderedPlayers.length })})
                </span>
              </h2>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('common.close')}
            className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isReview && currentPlayer ? (
          <>
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">{t('game.numpad.current')}</p>
                <p className="text-xl font-bold tabular-nums">
                  {computePlayerScore(session, currentPlayer.playerId)}
                </p>
              </div>
              <p
                className={`text-3xl font-extrabold tabular-nums ${
                  currentDelta > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : currentDelta < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-400'
                }`}
              >
                {currentDelta >= 0 ? `+${currentDelta}` : currentDelta}
              </p>
              <div className="text-right">
                <p className="text-xs text-slate-500">{t('game.numpad.newTotal')}</p>
                <p className="text-xl font-bold tabular-nums">
                  {computePlayerScore(session, currentPlayer.playerId) + currentDelta}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSign(1)}
                className={`min-h-11 rounded-xl font-bold flex items-center justify-center gap-1 border ${
                  sign === 1
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Plus className="h-4 w-4" /> +
              </button>
              <button
                type="button"
                onClick={() => setSign(-1)}
                className={`min-h-11 rounded-xl font-bold flex items-center justify-center gap-1 border ${
                  sign === -1
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Minus className="h-4 w-4" /> -
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDigits((prev) => (prev.length >= 6 ? prev : prev === '0' ? d : prev + d))}
                  className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xl font-bold tabular-nums"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDigits('');
                  setSign(1);
                }}
                className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-sm font-semibold"
              >
                {t('game.roundFlow.skipZero')}
              </button>
              <button
                type="button"
                onClick={() => setDigits((prev) => (prev.length >= 6 ? prev : prev === '0' ? '0' : prev + '0'))}
                className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xl font-bold tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setDigits((prev) => prev.slice(0, -1))}
                aria-label="Backspace"
                className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 flex items-center justify-center"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => saveCurrentAndMove(stepIndex - 1)}
                  className="min-h-12 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 font-semibold flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t('common.back')}
                </button>
              )}
              <button
                type="button"
                onClick={() => saveCurrentAndMove(stepIndex + 1)}
                className="flex-1 min-h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2"
              >
                <span>{t('common.next')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {orderedPlayers.map((p, idx) => {
                const d = deltas[p.playerId] ?? 0;
                const prevScore = computePlayerScore(session, p.playerId);
                return (
                  <li key={p.playerId} className="py-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStepIndex(idx);
                        loadPlayerValue(p.playerId);
                      }}
                      className="text-left font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {p.nameSnapshot}
                    </button>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span
                        className={`font-bold ${
                          d > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : d < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {d >= 0 ? `+${d}` : d}
                      </span>
                      <span className="text-sm text-slate-500">→ {prevScore + d}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const lastIdx = orderedPlayers.length - 1;
                  setStepIndex(lastIdx);
                  loadPlayerValue(orderedPlayers[lastIdx].playerId);
                }}
                className="min-h-12 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 font-semibold flex items-center gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('common.back')}
              </button>
              <button
                type="button"
                onClick={handleCommit}
                className="flex-1 min-h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2"
              >
                <Check className="h-5 w-5" />
                <span>{t('game.roundFlow.commitRound')}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
