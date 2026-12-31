import { useTranslation } from 'react-i18next';
import type { ModeConfigProps } from '../types';
import {
  FIVE_CROWNS_NUMBER_RANKS,
  getFiveCrownsConfig,
  getFiveCrownsSchedule,
  getRankTranslationKey,
} from './scoring';

export function FiveCrownsConfigComponent({ config, onChange }: ModeConfigProps) {
  const { t } = useTranslation();
  const parsed = getFiveCrownsConfig(config);
  const totalRounds = getFiveCrownsSchedule(parsed).length;

  const formatRank = (rank: number) => {
    const key = getRankTranslationKey(rank as 3);
    return key.startsWith('fiveCrowns.') ? t(key) : key;
  };

  return (
    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{t('fiveCrowns.config.roundRange')}</p>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 tabular-nums">
          {t('common.rounds', { count: totalRounds })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t('fiveCrowns.config.startCard')}
          </label>
          <select
            value={parsed.startCard}
            onChange={(e) => {
              const startCard = parseInt(e.target.value, 10);
              const endCard = Math.max(startCard, parsed.endCard);
              onChange({ startCard, endCard });
            }}
            className="w-full min-h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
          >
            {FIVE_CROWNS_NUMBER_RANKS.map((r) => (
              <option key={r} value={r}>
                {formatRank(r)} ({r})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t('fiveCrowns.config.endCard')}
          </label>
          <select
            value={parsed.endCard}
            onChange={(e) => {
              const endCard = parseInt(e.target.value, 10);
              onChange({ startCard: parsed.startCard, endCard });
            }}
            className="w-full min-h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
          >
            {FIVE_CROWNS_NUMBER_RANKS.filter((r) => r >= parsed.startCard).map((r) => (
              <option key={r} value={r}>
                {formatRank(r)} ({r})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
