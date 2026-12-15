import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { LanguageCode } from '../types/wedding';

const LOCALE_STORAGE_KEY = 'futura.locale.v1';

export function loadSavedLocale(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'id' || raw === 'en') return raw;
  } catch {
    // ignore storage failures
  }
  return 'en';
}

export function saveLocale(lang: LanguageCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, lang);
  } catch {
    // ignore storage failures
  }
}

interface I18nContextValue {
  lang: LanguageCode;
  isId: boolean;
  setLang: (next: LanguageCode) => void;
  /** Returns `idText` when Indonesian is active, otherwise `enText`. */
  L: (enText: string, idText: string) => string;
}

const defaultCtx: I18nContextValue = {
  lang: 'en',
  isId: false,
  setLang: () => {},
  L: (enText) => enText,
};

const I18nContext = createContext<I18nContextValue>(defaultCtx);

export function I18nProvider({
  initialLang,
  children,
}: {
  initialLang?: LanguageCode;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<LanguageCode>(() => initialLang ?? loadSavedLocale());

  const setLang = useCallback((next: LanguageCode) => {
    setLangState(next);
    saveLocale(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  }, []);

  useEffect(() => {
    if (initialLang && (initialLang === 'en' || initialLang === 'id') && initialLang !== lang) {
      setLangState(initialLang);
      saveLocale(initialLang);
    }
  }, [initialLang, lang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const L = useCallback(
    (enText: string, idText: string) => (lang === 'id' ? idText : enText),
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, isId: lang === 'id', setLang, L }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
