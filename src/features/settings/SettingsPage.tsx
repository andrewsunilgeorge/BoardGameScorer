import { Globe, Info, Monitor, Moon, Sparkles, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../app/SettingsContext';
import type { LocalePreference, ThemePreference } from '../../domain/models';

function SettingsSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="font-semibold text-base">{title}</h2>
          {description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
          )}
        </div>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const { settings, setLocale, setTheme } = useSettings();

  const localeOptions: { value: LocalePreference; label: string }[] = [
    { value: 'auto', label: t('settings.languageAuto') },
    { value: 'en', label: t('settings.languageEn') },
    { value: 'fr', label: t('settings.languageFr') },
  ];

  const themeOptions: { value: ThemePreference; label: string; icon: ReactNode }[] = [
    { value: 'system', label: t('settings.themeSystem'), icon: <Monitor className="h-4 w-4" /> },
    { value: 'light', label: t('settings.themeLight'), icon: <Sun className="h-4 w-4" /> },
    { value: 'dark', label: t('settings.themeDark'), icon: <Moon className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('settings.title')}</h1>
      </header>

      <SettingsSection
        icon={<Globe className="h-5 w-5" />}
        title={t('settings.languageSection')}
        description={t('settings.languageDescription')}
      >
        <div className="grid grid-cols-3 gap-2">
          {localeOptions.map((opt) => {
            const active = settings.locale === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => void setLocale(opt.value)}
                className={`min-h-11 px-3 rounded-xl text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        icon={<Sun className="h-5 w-5" />}
        title={t('settings.appearanceSection')}
        description={t('settings.appearanceDescription')}
      >
        <div className="grid grid-cols-3 gap-2">
          {themeOptions.map((opt) => {
            const active = settings.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => void setTheme(opt.value)}
                className={`min-h-11 px-3 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-colors ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection icon={<Info className="h-5 w-5" />} title={t('settings.aboutSection')}>
        <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="py-2 flex items-center justify-between">
            <dt className="text-slate-500 dark:text-slate-400">{t('settings.versionLabel')}</dt>
            <dd className="font-mono font-medium">v{__APP_VERSION__}</dd>
          </div>
          <div className="py-2 flex items-center justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">{t('settings.storageLabel')}</dt>
            <dd className="font-medium text-right">{t('settings.storageLocalFirst')}</dd>
          </div>
        </dl>
      </SettingsSection>

      <SettingsSection
        icon={<Sparkles className="h-5 w-5" />}
        title={t('settings.futureSection')}
        description={t('settings.futureDescription')}
      >
        <div className="h-1" />
      </SettingsSection>
    </div>
  );
}
