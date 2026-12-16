import { applyBrandFavicon, applyBrandTheme, toCssVariableName } from './brand-theme';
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

  describe('favicon', () => {
    afterEach(() => document.head.querySelectorAll('link[rel="icon"]').forEach((l) => l.remove()));

    it('points the existing tab icon at the brand logo', () => {
      const existing = document.createElement('link');
      existing.rel = 'icon';
      existing.href = 'favicon.svg';
      document.head.append(existing);

      applyBrandFavicon(document, 'brands/pikko.svg');

      const icons = document.head.querySelectorAll('link[rel="icon"]');
      expect(icons).toHaveLength(1);
      expect(icons.item(0).getAttribute('href')).toBe('brands/pikko.svg');
      expect(icons.item(0).getAttribute('type')).toBe('image/svg+xml');
    });

    it('adds a tab icon when the page has none', () => {
      applyBrandFavicon(document, 'brands/orvenna.svg');

      expect(document.head.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
        'brands/orvenna.svg',
      );
    });
  });
});
