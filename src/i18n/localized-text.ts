import type { Language } from './languages';

export const localizedText = (language: Language) =>
  (english: string, portuguese: string) => language === 'pt' ? portuguese : english;
