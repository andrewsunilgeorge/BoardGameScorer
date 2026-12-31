import { Delete, RotateCcw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FIVE_CROWNS_ALL_CARDS,
  getCardPoints,
  getRankTranslationKey,
  sumFiveCrownsCards,
  type FiveCrownsCardRank,
} from './scoring';

interface FiveCrownsCalculatorModalProps {
  playerName: string;
  wildRank: number;
  initialPoints: number;
  initialCards?: FiveCrownsCardRank[];
  onApply: (points: number, cards?: FiveCrownsCardRank[]) => void;
  onClose: () => void;
}

export function FiveCrownsCalculatorModal({
  playerName,
  wildRank,
  initialPoints,
  initialCards,
  onApply,
  onClose,
}: FiveCrownsCalculatorModalProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'cards' | 'numpad'>(
    initialCards && initialCards.length > 0 ? 'cards' : initialPoints > 0 ? 'numpad' : 'cards',
  );
  const [selectedCards, setSelectedCards] = useState<FiveCrownsCardRank[]>(initialCards ?? []);
  const [digits, setDigits] = useState<string>(initialPoints > 0 ? String(initialPoints) : '');

  const formatRank = (card: FiveCrownsCardRank) => {
    const key = getRankTranslationKey(card);
    return key.startsWith('fiveCrowns.') ? t(key) : key;
  };

  const cardsTotal = sumFiveCrownsCards(selectedCards, wildRank);
  const numpadTotal = digits === '' ? 0 : parseInt(digits, 10);
  const activeTotal = tab === 'cards' ? cardsTotal : numpadTotal;

  const addCard = (card: FiveCrownsCardRank) => {
    setSelectedCards((prev) => [...prev, card]);
  };

  const removeCardAt = (index: number) => {
    setSelectedCards((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConfirm = () => {
    if (tab === 'cards') {
      onApply(cardsTotal, selectedCards);
    } else {
      onApply(numpadTotal, undefined);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              {t('fiveCrowns.wildPill', { rank: formatRank(wildRank as 3) })}
            </p>
            <h2 className="text-lg font-bold break-words">{playerName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs: Cards vs Numpad */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === 'cards'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t('fiveCrowns.calculator.cardsTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (tab === 'cards' && cardsTotal > 0 && digits === '') {
                setDigits(String(cardsTotal));
              }
              setTab('numpad');
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === 'numpad'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t('fiveCrowns.calculator.numpadTab')}
          </button>
        </div>

        {/* Total Display */}
        <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('fiveCrowns.calculator.roundPenalty')}
          </span>
          <span
            className={`text-3xl font-extrabold tabular-nums ${
              activeTotal === 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {activeTotal === 0 ? t('fiveCrowns.outBadge') : `+${activeTotal}`}
          </span>
        </div>

        {tab === 'cards' ? (
          <div className="space-y-3">
            {/* Selected Cards Tray (tap chip to remove) */}
            {selectedCards.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80">
                {selectedCards.map((card, idx) => {
                  const isWild = card === wildRank;
                  const isJoker = card === 'joker';
                  return (
                    <button
                      key={`${card}-${idx}`}
                      type="button"
                      onClick={() => removeCardAt(idx)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                        isJoker
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300'
                          : isWild
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{formatRank(card)}</span>
                      <span className="opacity-60">×</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 4x3 Card Grid */}
            <div className="grid grid-cols-4 gap-2">
              {FIVE_CROWNS_ALL_CARDS.map((card) => {
                const isWild = card === wildRank;
                const isJoker = card === 'joker';
                const pts = getCardPoints(card, wildRank);

                return (
                  <button
                    key={String(card)}
                    type="button"
                    onClick={() => addCard(card)}
                    className={`min-h-13 rounded-xl border flex flex-col items-center justify-center transition-transform active:scale-95 ${
                      isJoker
                        ? 'bg-purple-50 hover:bg-purple-100 border-purple-300 text-purple-900 dark:bg-purple-950/50 dark:border-purple-800 dark:text-purple-200'
                        : isWild
                          ? 'bg-amber-50 hover:bg-amber-100 border-amber-400 text-amber-950 dark:bg-amber-950/50 dark:border-amber-600 dark:text-amber-200 ring-1 ring-amber-400/50'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700'
                    }`}
                  >
                    <span className="text-base font-extrabold leading-none">
                      {formatRank(card)}
                    </span>
                    <span className="text-[10px] font-bold opacity-75 mt-1 tabular-nums">
                      {isWild ? `${t('fiveCrowns.wildShort')} · 20` : `${pts} pts`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() =>
                  setDigits((prev) => (prev.length >= 4 ? prev : prev === '0' ? d : prev + d))
                }
                className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xl font-bold tabular-nums"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDigits('')}
              className="min-h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-sm font-semibold"
            >
              {t('common.clear')}
            </button>
            <button
              type="button"
              onClick={() =>
                setDigits((prev) => (prev.length >= 4 ? prev : prev === '0' ? '0' : prev + '0'))
              }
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
        )}

        {/* Footer Actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCards([]);
              setDigits('');
            }}
            className="min-h-12 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>0</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm transition-colors"
          >
            {t('game.numpad.apply')}
          </button>
        </div>
      </div>
    </div>
  );
}
