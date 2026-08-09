export type Locale = (typeof locales)[number];

export const locales = ['vi', 'en'] as const;
export const defaultLocale: Locale = 'vi';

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
