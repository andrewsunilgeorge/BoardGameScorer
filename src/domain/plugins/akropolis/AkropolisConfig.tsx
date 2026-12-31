import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModeConfigProps } from '../types';
import {
  AKROPOLIS_DISTRICTS,
  getAkropolisConfig,
  type AkropolisDistrictKey,
} from './scoring';

const DISTRICT_BADGE_STYLES: Record<AkropolisDistrictKey, string> = {
  houses: 'bg-blue-600 border-blue-600 text-white',
  markets: 'bg-amber-500 border-amber-500 text-slate-950',
  barracks: 'bg-rose-600 border-rose-600 text-white',
  temples: 'bg-purple-600 border-purple-600 text-white',
  gardens: 'bg-emerald-600 border-emerald-600 text-white',
};

export function AkropolisConfigComponent({ config, onChange }: ModeConfigProps) {
  const { t } = useTranslation();
  const parsed = getAkropolisConfig(config);

  const allVariantsEnabled = AKROPOLIS_DISTRICTS.every((d) => parsed.variants[d]);

  const toggleAthena = () => {
    onChange({ ...parsed, athenaExpansion: !parsed.athenaExpansion });
  };

  const toggleVariant = (district: AkropolisDistrictKey) => {
    onChange({
      ...parsed,
      variants: {
        ...parsed.variants,
        [district]: !parsed.variants[district],
      },
    });
  };

  const toggleAllVariants = () => {
    const nextVal = !allVariantsEnabled;
    onChange({
      ...parsed,
      variants: {
        houses: nextVal,
        markets: nextVal,
        barracks: nextVal,
        temples: nextVal,
        gardens: nextVal,
      },
    });
  };

  return (
    <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
      {/* Athena Expansion Toggle */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={toggleAthena}
          className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
            parsed.athenaExpansion
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">{t('akropolis.config.athenaTitle')}</p>
              <p
                className={`text-xs mt-0.5 ${
                  parsed.athenaExpansion
                    ? 'text-indigo-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t('akropolis.config.athenaHint')}
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-bold uppercase px-2 py-0.5 rounded-md shrink-0 ${
              parsed.athenaExpansion
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {parsed.athenaExpansion ? t('akropolis.config.on') : t('akropolis.config.off')}
          </span>
        </button>
      </div>

      {/* 5 Individual Base Variant Toggles + All/None */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{t('akropolis.config.variantsTitle')}</p>
          <button
            type="button"
            onClick={toggleAllVariants}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400"
          >
            {allVariantsEnabled
              ? t('akropolis.config.disableAll')
              : t('akropolis.config.enableAll')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {AKROPOLIS_DISTRICTS.map((district) => {
            const active = parsed.variants[district];
            return (
              <button
                key={district}
                type="button"
                onClick={() => toggleVariant(district)}
                className={`min-h-10 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? DISTRICT_BADGE_STYLES[district]
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {t(`akropolis.categories.${district}`)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
