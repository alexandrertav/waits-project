'use client';

import { createContext, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { languageCookie, languageTags, type Language } from '../src/i18n/languages';

type LocaleValue = { language: Language; changeLanguage(next: Language): void };

const Locale = createContext<LocaleValue | null>(null);

export function useLocale() {
  const locale = useContext(Locale);
  if (!locale) throw new Error('LocaleProvider is required');
  return locale;
}

export default function LocaleProvider({ initialLanguage, children }: { initialLanguage: Language; children: React.ReactNode }) {
  const router = useRouter();
  const [language, setLanguage] = useState(initialLanguage);

  function changeLanguage(next: Language) {
    document.cookie = `${languageCookie}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = languageTags[next];
    setLanguage(next);
    router.refresh();
  }

  return <Locale.Provider value={{ language, changeLanguage }}>{children}</Locale.Provider>;
}
