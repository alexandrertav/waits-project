import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { isLanguage, languageCookie, preferredLanguage } from '../src/i18n/languages';

export const requestLanguage = cache(async () => {
  const saved = (await cookies()).get(languageCookie)?.value;
  if (isLanguage(saved)) return saved;
  return preferredLanguage((await headers()).get('accept-language'));
});

export async function pageTitle(en: string, pt: string) {
  return { title: `${await requestLanguage() === 'pt' ? pt : en} | WAITS Explorer` };
}
