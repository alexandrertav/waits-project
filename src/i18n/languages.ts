export const languageCookie = 'waits-language';
export const languageTags = { en: 'en', pt: 'pt-BR' };

export type Language = keyof typeof languageTags;

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(languageTags, value);
}

export function preferredLanguage(header: string | null = null): Language {
  const preferences = (header ?? '').split(',').flatMap(preference => {
    const [tag, weight] = preference.trim().toLowerCase().split(/\s*;\s*q=/);
    const language = tag.split('-')[0];
    const quality = weight === undefined ? 1 : Number(weight);
    return isLanguage(language) && quality > 0 ? [{ language, quality }] : [];
  });
  return preferences
    .sort((first, second) => second.quality - first.quality)[0]?.language ?? 'en';
}
