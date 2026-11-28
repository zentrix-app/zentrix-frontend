export type Locale = (typeof locales)[number];

export const locales = ['vi', 'en'] as const;
export const defaultLocale: Locale = 'vi';

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

export function resolveLocale(value?: string | null): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export const COOKIE_NAME = 'NEXT_LOCALE';

export const localeLabels: Record<Locale, { label: string; flag: string }> = {
  vi: {
    label: 'Tiếng Việt',
    flag: '🇻🇳'
  },
  en: {
    label: 'English',
    flag: '🇬🇧'
  }
};
