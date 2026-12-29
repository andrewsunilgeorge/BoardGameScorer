import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface SkullKingBonusModalProps {
  playerName: string;
  initialBonus: number;
  onApply: (totalBonus: number) => void;
  onClose: () => void;
}

const BONUS_CHIPS = [
  { key: 'skullKing.bonus.standard14', value: 10 },
  { key: 'skullKing.bonus.black14', value: 20 },
  { key: 'skullKing.bonus.mermaidCaptured', value: 20 },
  { key: 'skullKing.bonus.lootAlliance', value: 20 },
  { key: 'skullKing.bonus.pirateCaptured', value: 30 },
  { key: 'skullKing.bonus.skullKingCaptured', value: 40 },
] as const;

export function SkullKingBonusModal({
  playerName,
  initialBonus,
  onApply,
  onClose,
}: SkullKingBonusModalProps) {
  const { t } = useTranslation();
  const [total, setTotal] = useState<number>(Math.max(0, initialBonus));

  const addAmount = (amount: number) => {
    setTotal((prev) => Math.max(0, prev + amount));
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
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {t('skullKing.bonus.title')}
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

        {/* Live Total Bonus Display + Manual +/-10 */}
        <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => addAmount(-10)}
            disabled={total === 0}
            aria-label="-10"
            className="h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 font-bold text-sm flex items-center gap-1"
          >
            <Minus className="h-4 w-4" />
            <span>10</span>
          </button>

          <div className="text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('skullKing.bonus.totalLabel')}
            </p>
            <p className="text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{total}
            </p>
          </div>

          <button
            type="button"
            onClick={() => addAmount(10)}
            aria-label="+10"
            className="h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-sm flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            <span>10</span>
          </button>
        </div>

        {/* Guided Quick-Tap Bonus Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {BONUS_CHIPS.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => addAmount(chip.value)}
              className="min-h-11 px-3 py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800/80 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-left transition-colors"
            >
              <span className="text-xs font-medium leading-tight">{t(chip.key)}</span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums shrink-0">
                +{chip.value}
              </span>
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('skullKing.bonus.missedBidNote')}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setTotal(0)}
            disabled={total === 0}
            className="min-h-12 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('common.clear')}</span>
          </button>
          <button
            type="button"
            onClick={() => onApply(total)}
            className="flex-1 min-h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm transition-colors"
          >
            {t('game.numpad.apply')}
          </button>
        </div>
      </div>
    </div>
  );
}
