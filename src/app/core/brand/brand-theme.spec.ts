import { applyBrandTheme, toCssVariableName } from './brand-theme';
import { BRANDS } from './brands';

describe('brand theme', () => {
  it('converts token names to CSS custom property names', () => {
    expect(toCssVariableName('colorOnAccent')).toBe('--color-on-accent');
    expect(toCssVariableName('radiusControl')).toBe('--radius-control');
  });

  it.each(BRANDS.map((brand) => [brand.name, brand] as const))(
    'applies every %s token as a CSS variable',
    (_name, brand) => {
      const element = document.createElement('div');
      applyBrandTheme(element, brand.theme);

      expect(element.style.getPropertyValue('--color-accent')).toBe(brand.theme.colorAccent);
      expect(element.style.getPropertyValue('--font-display')).toBe(brand.theme.fontDisplay);
    },
  );
});
