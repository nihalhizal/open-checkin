import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { EnvironmentProviders, Provider } from '@angular/core';
import { BrandConfig, provideBrand } from '../../core/brand/brand-config';
import { ORVENNA } from '../../core/brand/brands';
import { MOCK_API_LATENCY, mockApiInterceptor } from '../../core/http/mock-api.interceptor';
import { CheckinStore } from './checkin-store';

/** Providers a check-in screen needs in tests: brand, store and the mock backend without latency. */
export function provideCheckinTesting(
  brand: BrandConfig = ORVENNA,
): (Provider | EnvironmentProviders)[] {
  return [
    provideBrand(brand),
    CheckinStore,
    provideHttpClient(withInterceptors([mockApiInterceptor])),
    { provide: MOCK_API_LATENCY, useValue: { minMs: 0, maxMs: 0 } },
  ];
}
