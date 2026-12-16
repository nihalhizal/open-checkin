import { DOCUMENT, Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, skip } from 'rxjs';
import { BRAND } from '../../../core/brand/brand-config';
import { applyBrandFavicon, applyBrandTheme } from '../../../core/brand/brand-theme';
import { BRANDS } from '../../../core/brand/brands';
import { I18n } from '../../../core/i18n/i18n';
import { LanguageSwitcher } from '../../../shared/ui/language-switcher';
import { CHECKIN_STEPS, CheckinStep, StepIndicator } from './step-indicator';

/** Layout for every check-in screen of one airline: header, progress and main region. */
@Component({
  selector: 'app-brand-shell',
  imports: [RouterOutlet, RouterLink, LanguageSwitcher, StepIndicator],
  templateUrl: './brand-shell.html',
  styleUrl: './brand-shell.scss',
})
export class BrandShell {
  protected readonly brand = inject(BRAND);
  protected readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  /** Demo-only link to the other airline. */
  protected readonly otherBrand = BRANDS.find((b) => b.id !== this.brand.id);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly currentStep = computed<CheckinStep>(() => {
    const segment = this.url().split(/[/?#]/)[2];
    return CHECKIN_STEPS.find((step) => step === segment) ?? 'find';
  });

  constructor() {
    const document = inject(DOCUMENT);
    applyBrandTheme(document.documentElement, this.brand.theme);
    applyBrandFavicon(document, this.brand.logoSrc);
    document.documentElement.dataset['brand'] = this.brand.id;
    this.i18n.setFallbackLocale(this.brand.defaultLocale);

    // After in-app navigation, move focus to the main region so screen readers start
    // at the new content instead of staying on the button that triggered navigation.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.main().nativeElement.focus());
  }
}
