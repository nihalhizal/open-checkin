import { BrandTheme } from './brand-config';

/** Turns `colorInk` into `--color-ink`. */
export function toCssVariableName(token: string): string {
  return `--${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

export function applyBrandTheme(target: HTMLElement, theme: BrandTheme): void {
  for (const [token, value] of Object.entries(theme)) {
    target.style.setProperty(toCssVariableName(token), value);
  }
}

/** Shows the airline's logo mark as the tab icon, replacing the neutral app icon. */
export function applyBrandFavicon(document: Document, href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.append(link);
  }
  link.type = 'image/svg+xml';
  link.setAttribute('href', href);
}
