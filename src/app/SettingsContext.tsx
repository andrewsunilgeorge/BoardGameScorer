import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppSettings, LocalePreference, ThemePreference } from '../domain/models';
import i18n, { resolveLocale } from '../i18n';
import { storage } from '../storage/dexie/repositories';

interface SettingsContextValue {
  settings: AppSettings;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setLocale: (locale: LocalePreference) => Promise<void>;
}

const initialSettings: AppSettings = {
  id: 'default',
  locale: 'auto',
  theme: 'system',
  updatedAt: new Date().toISOString(),
};

const SettingsContext = createContext<SettingsContextValue>({
  settings: initialSettings,
  setTheme: async () => {},
  setLocale: async () => {},
});

function applyThemeToDocument(theme: ThemePreference) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(initialSettings);

  useEffect(() => {
    let active = true;
    storage.settings.get().then((loaded) => {
      if (active) setSettings(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (settings.theme === 'system') applyThemeToDocument('system');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  useEffect(() => {
    const resolved = resolveLocale(settings.locale);
    if (i18n.language !== resolved) {
      void i18n.changeLanguage(resolved);
    }
    document.documentElement.lang = resolved;
  }, [settings.locale]);

  const setTheme = async (theme: ThemePreference) => {
    const next = await storage.settings.update({ theme });
    setSettings(next);
  };

  const setLocale = async (locale: LocalePreference) => {
    const next = await storage.settings.update({ locale });
    setSettings(next);
  };

  return (
    <SettingsContext.Provider value={{ settings, setTheme, setLocale }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
