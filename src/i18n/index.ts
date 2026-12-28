import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import type { LocalePreference, SupportedLocale } from '../domain/models';
import enCommon from './locales/en/common.json';
import frCommon from './locales/fr/common.json';

export const SUPPORTED_LOCALES: SupportedLocale[] = ['en', 'fr'];

export function detectBrowserLocale(): SupportedLocale {
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const lang of candidates) {
    const base = lang?.toLowerCase().split('-')[0];
    if (base === 'fr') return 'fr';
    if (base === 'en') return 'en';
  }
  return 'en';
}

export function resolveLocale(pref: LocalePreference): SupportedLocale {
  return pref === 'auto' ? detectBrowserLocale() : pref;
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: enCommon },
      fr: { common: frCommon },
    },
    defaultNS: 'common',
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LOCALES,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['navigator'],
      caches: [],
    },
  });

export default i18n;
