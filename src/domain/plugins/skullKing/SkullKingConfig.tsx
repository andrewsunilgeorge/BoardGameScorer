import { useTranslation } from 'react-i18next';
import type { ModeConfigProps } from '../types';
import {
  getSkullKingConfig,
  type SkullKingRoundPreset,
  type SkullKingScoringSystem,
} from './scoring';

export function SkullKingConfigComponent({ config, onChange }: ModeConfigProps) {
  const { t } = useTranslation();
  const parsed = getSkullKingConfig(config);

  const update = (patch: Partial<typeof parsed>) => {
    onChange({ ...parsed, ...patch });
  };

  const scoringOptions: { value: SkullKingScoringSystem; label: string; hint: string }[] = [
    {
      value: 'standard',
      label: t('skullKing.config.standardScoring'),
      hint: t('skullKing.config.standardHint'),
    },
    {
      value: 'rascal',
      label: t('skullKing.config.rascalScoring'),
      hint: t('skullKing.config.rascalHint'),
    },
  ];

  const presetOptions: { value: SkullKingRoundPreset; label: string }[] = [
    { value: 'standard10', label: t('skullKing.config.presetStandard10') },
    { value: 'short5_odd', label: t('skullKing.config.presetShort5Odd') },
    { value: 'short5_high', label: t('skullKing.config.presetShort5High') },
    { value: 'custom', label: t('skullKing.config.presetCustom') },
  ];

  return (
    <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
      {/* Scoring System */}
      <div className="space-y-1.5">
        <p className="text-sm font-medium">{t('skullKing.config.scoringSystem')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {scoringOptions.map((opt) => {
            const active = parsed.scoringSystem === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => update({ scoringSystem: opt.value })}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <p className="font-semibold text-sm">{opt.label}</p>
                <p
                  className={`text-xs mt-0.5 ${
                    active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {opt.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Round Preset */}
      <div className="space-y-1.5">
        <p className="text-sm font-medium">{t('skullKing.config.roundPreset')}</p>
        <div className="grid grid-cols-2 gap-2">
          {presetOptions.map((opt) => {
            const active = parsed.roundPreset === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => update({ roundPreset: opt.value })}
                className={`min-h-10 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border text-center transition-colors ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {parsed.roundPreset === 'custom' && (
          <div className="pt-1 flex items-center gap-3">
            <label className="text-sm font-medium shrink-0">
              {t('skullKing.config.customRoundsLabel')}
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={parsed.customRoundsCount}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!Number.isNaN(v)) {
                  update({ customRoundsCount: Math.max(1, Math.min(15, v)) });
                }
              }}
              className="w-24 min-h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold tabular-nums"
            />
          </div>
        )}
      </div>
    </div>
  );
}
