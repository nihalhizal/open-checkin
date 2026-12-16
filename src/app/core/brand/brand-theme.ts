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
