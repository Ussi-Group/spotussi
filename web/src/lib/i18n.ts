// Interface language: a per-browser choice, like the theme. Texts live in
// web/messages/<locale>.json and compile to typed functions (Paraglide);
// a text missing from a translation falls back to English. Changing the
// language reloads the page, so labels and formatters can be built once.
import { getLocale, setLocale, type Locale } from '#lib/paraglide/runtime.js';

export type { Locale };

/** Each language under its own name. `beta`: only partly translated. */
export const LANGUAGES: Record<Locale, { name: string; beta?: boolean }> = {
	en: { name: 'English' },
	fr: { name: 'Français', beta: true }
};

export const locale = getLocale();

export function setLanguage(l: Locale) {
	setLocale(l);
}

/**
 * Locale for Intl formatters. English follows the browser's own locale; a
 * translation uses the browser's regional variant of that language
 * (fr-CA, fr-CH) when it lists one, so dates and numbers match the text.
 */
export const formatLocale: string | undefined =
	locale === 'en'
		? undefined
		: (navigator.languages.find((l) => l.toLowerCase().split('-')[0] === locale) ?? locale);
