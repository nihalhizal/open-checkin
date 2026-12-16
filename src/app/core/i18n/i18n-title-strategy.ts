import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { BRANDS } from '../brand/brands';
import { I18n } from './i18n';
import { MessageKey, en } from './messages/en';

/**
 * Route titles are message keys. The document title is translated and kept in sync
 * when the language changes, which matters for screen reader users.
 */
@Injectable({ providedIn: 'root' })
export class I18nTitleStrategy extends TitleStrategy {
  private readonly i18n = inject(I18n);
  private readonly title = inject(Title);
  private readonly current = signal<{ key: MessageKey | null; airline: string }>({
    key: null,
    airline: '',
  });

  constructor() {
    super();
    effect(() => {
      const { key, airline } = this.current();
      const suffix = this.i18n.t('app.titleSuffix', { airline });
      this.title.setTitle(key ? `${this.i18n.t(key)} · ${suffix}` : suffix);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const rawTitle = this.buildTitle(snapshot);
    const brandId = snapshot.root.firstChild?.routeConfig?.path;
    const airline = BRANDS.find((brand) => brand.id === brandId)?.name ?? 'open-checkin';
    this.current.set({ key: isMessageKey(rawTitle) ? rawTitle : null, airline });
  }
}

function isMessageKey(value: string | undefined): value is MessageKey {
  return value !== undefined && value in en;
}
