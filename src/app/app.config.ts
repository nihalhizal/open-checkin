import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { routes } from './app.routes';
import { mockApiInterceptor } from './core/http/mock-api.interceptor';
import { I18nTitleStrategy } from './core/i18n/i18n-title-strategy';
import { provideSeatFeed } from './data/seat-feed/provide-seat-feed';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: TitleStrategy, useClass: I18nTitleStrategy },
    // The mock backend is the last interceptor so it sees requests exactly as a server would.
    provideHttpClient(withFetch(), withInterceptors([mockApiInterceptor])),
    provideSeatFeed(),
  ],
};
