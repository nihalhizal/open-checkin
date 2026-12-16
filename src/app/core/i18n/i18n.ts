import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { CurrencyCode, Money } from '../../domain/models';
import { INTL_LOCALE, Locale, isLocale } from './locale';
import { MessageKey, Messages, en } from './messages/en';
import { tr } from './messages/tr';

const DICTIONARIES: Record<Locale, Messages> = { en, tr };
const STORAGE_KEY = 'open-checkin.locale';

export type MessageParams = Readonly<Record<string, string | number>>;

/**
 * Runtime-switchable translations backed by a signal.
 * Templates call `t('key')`; because `t` reads the `locale` signal, Angular re-renders
 * exactly the bindings that used it when the language changes.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly document = inject(DOCUMENT);

  private readonly selected = signal<Locale | null>(readStoredLocale());
  private readonly fallback = signal<Locale>('en');

  /** The user's explicit choice wins over the brand default. */
  readonly locale = computed<Locale>(() => this.selected() ?? this.fallback());
  private readonly messages = computed(() => DICTIONARIES[this.locale()]);
  private readonly intlLocale = computed(() => INTL_LOCALE[this.locale()]);

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.locale();
    });
  }

  readonly t = (key: MessageKey, params?: MessageParams): string =>
    interpolate(this.messages()[key], params);

  setLocale(locale: Locale): void {
    this.selected.set(locale);
    writeStoredLocale(locale);
  }

  /** Used by a brand to set its default language when the user has not chosen one. */
  setFallbackLocale(locale: Locale): void {
    this.fallback.set(locale);
  }

  formatMoney(money: Money): string {
    return new Intl.NumberFormat(this.intlLocale(), {
      style: 'currency',
      currency: money.currency,
    }).format(money.amountMinor / minorUnitsPerMajor(money.currency));
  }

  /** Short form for tight spaces such as a seat: no decimals when the amount is whole. */
  formatMoneyShort(money: Money): string {
    const major = money.amountMinor / minorUnitsPerMajor(money.currency);
    return new Intl.NumberFormat(this.intlLocale(), {
      style: 'currency',
      currency: money.currency,
      maximumFractionDigits: Number.isInteger(major) ? 0 : 2,
    }).format(major);
  }

  /** Localized country name for an ISO 3166-1 alpha-2 code, e.g. "TR" → "Türkiye". */
  regionName(code: string): string {
    return new Intl.DisplayNames([this.intlLocale()], { type: 'region' }).of(code) ?? code;
  }

  /** Formats a calendar date (YYYY-MM-DD or an instant) without a time. */
  formatDate(isoDateOrInstant: string, timeZone = 'UTC'): string {
    return new Intl.DateTimeFormat(this.intlLocale(), {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(isoDateOrInstant));
  }

  /** Hours and minutes of an instant in a given time zone, e.g. "07:35". */
  formatTime(isoInstant: string, timeZone: string): string {
    return new Intl.DateTimeFormat(this.intlLocale(), {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoInstant));
  }

  /** Formats an instant in the time zone of the place it happens (e.g. departure airport). */
  formatDateTime(isoInstant: string, timeZone: string): string {
    return new Intl.DateTimeFormat(this.intlLocale(), {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoInstant));
  }
}

export function interpolate(template: string, params?: MessageParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

function minorUnitsPerMajor(_currency: CurrencyCode): number {
  // EUR and TRY both use 2 decimals. A real app would read this from Intl or ISO data.
  return 100;
}

function readStoredLocale(): Locale | null {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

function writeStoredLocale(locale: Locale): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for the session.
  }
}
