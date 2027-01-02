// Interface language: a per-browser choice, like the theme. Texts live in
// web/messages/<locale>.json and compile to typed functions (Paraglide);
// a text missing from a translation falls back to English. Changing the
// language reloads the page, so labels and formatters can be built once.
import {
	baseLocale,
	isLocale,
	localStorageKey,
	overwriteGetLocale,
	setLocale,
	type Locale
} from '#lib/paraglide/runtime.js';

export type { Locale };

/** Each language under its own name. `beta`: only partly translated. */
export const LANGUAGES: Record<Locale, { name: string; beta?: boolean }> = {
	en: { name: 'English' },
	fr: { name: 'Français', beta: true }
};

function read(): Locale {
	try {
		const l = localStorage.getItem(localStorageKey);
		return isLocale(l) ? l : baseLocale;
	} catch {
		return baseLocale;
	}
}

/**
 * The language this page loaded with. Pinned, because Paraglide's own
 * getLocale reads storage on every text, so a change in another tab would mix
 * languages here; it also stores the default on first use, as if it had been
 * chosen. hooks.client.ts imports this file before any text is built.
 */
export const locale = read();
overwriteGetLocale(() => locale);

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
