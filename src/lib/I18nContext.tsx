import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  getTranslations,
  loadSavedLocale,
  saveLocale,
  type AppLocale,
  type TranslationStrings,
} from './i18n';

interface I18nContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: TranslationStrings;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: getTranslations('en'),
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(() => loadSavedLocale());

  const setLocale = (next: AppLocale) => {
    setLocaleState(next);
    saveLocale(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  };

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: getTranslations(locale),
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
