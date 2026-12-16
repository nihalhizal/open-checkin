import { Component, inject } from '@angular/core';
import { I18n } from '../../core/i18n/i18n';
import { Locale, SUPPORTED_LOCALES } from '../../core/i18n/locale';

const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', tr: 'Türkçe' };

@Component({
  selector: 'app-language-switcher',
  template: `
    <div class="switcher" role="group" [attr.aria-label]="i18n.t('app.languageSwitcher')">
      @for (locale of locales; track locale) {
        <button
          type="button"
          [attr.lang]="locale"
          [attr.aria-pressed]="i18n.locale() === locale"
          (click)="i18n.setLocale(locale)"
        >
          {{ locale.toUpperCase() }}
          <!-- Visible text stays part of the accessible name (WCAG 2.5.3). -->
          <span class="visually-hidden">– {{ names[locale] }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .switcher {
      display: inline-flex;
      gap: var(--space-1);
    }
    button {
      min-inline-size: 2.75rem;
      min-block-size: 2.75rem;
      border: 1px solid currentColor;
      border-radius: var(--radius-control);
      background: transparent;
      color: inherit;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    button[aria-pressed='true'] {
      background: var(--color-on-band);
      color: var(--color-band);
    }
  `,
})
export class LanguageSwitcher {
  protected readonly i18n = inject(I18n);
  protected readonly locales = SUPPORTED_LOCALES;
  protected readonly names = LANGUAGE_NAMES;
}
