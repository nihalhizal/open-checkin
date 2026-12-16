export const SUPPORTED_LOCALES = ['en', 'tr'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** BCP 47 tags passed to the Intl APIs for each UI language. */
export const INTL_LOCALE: Record<Locale, string> = {
  en: 'en-GB',
  tr: 'tr-TR',
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
