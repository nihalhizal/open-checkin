import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/core';
import { I18n, interpolate } from './i18n';
import { en } from './messages/en';
import { tr } from './messages/tr';

describe('I18n', () => {
  beforeEach(() => localStorage.clear());

  function create(): I18n {
    TestBed.configureTestingModule({});
    return TestBed.inject(I18n);
  }

  it('translates with the brand fallback until the user picks a language', () => {
    const i18n = create();
    i18n.setFallbackLocale('tr');
    expect(i18n.t('find.submit')).toBe('Rezervasyonumu bul');

    i18n.setLocale('en');
    i18n.setFallbackLocale('tr');
    expect(i18n.t('find.submit')).toBe('Find my booking');
  });

  it('remembers the chosen language and sets the document language', () => {
    const i18n = create();
    i18n.setLocale('tr');
    TestBed.tick();

    expect(localStorage.getItem('open-checkin.locale')).toBe('tr');
    expect(TestBed.inject(DOCUMENT).documentElement.lang).toBe('tr');
  });

  it('formats money with locale-specific symbols and separators', () => {
    const i18n = create();
    const price = { amountMinor: 123456, currency: 'EUR' } as const;

    i18n.setLocale('en');
    expect(i18n.formatMoney(price)).toBe('€1,234.56');

    i18n.setLocale('tr');
    expect(i18n.formatMoney(price)).toBe('€1.234,56');
  });

  it('formats times in the given time zone, not the browser one', () => {
    const i18n = create();
    i18n.setLocale('en');

    const istanbul = i18n.formatDateTime('2026-12-17T08:10:00Z', 'Europe/Istanbul');
    const amsterdam = i18n.formatDateTime('2026-12-17T08:10:00Z', 'Europe/Amsterdam');

    expect(istanbul).toContain('11:10');
    expect(amsterdam).toContain('09:10');
  });

  it('has the same keys in every dictionary', () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
  });
});

describe('interpolate', () => {
  it('replaces known placeholders and keeps unknown ones visible', () => {
    expect(interpolate('{a} to {b} via {c}', { a: 'IST', b: 'AMS' })).toBe('IST to AMS via {c}');
  });
});
