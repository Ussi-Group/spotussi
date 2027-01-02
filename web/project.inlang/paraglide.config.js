// Compiler options for Paraglide, shared by the Vite plugin and `pnpm i18n`.
// The language is a per-browser choice, like the theme: no localized URLs,
// no cookie, nothing for the Go server to do.
export default {
	outdir: './src/lib/paraglide',
	emitTsDeclarations: true,
	strategy: ['localStorage', 'baseLocale'],
	localStorageKey: 'spotussi:locale'
};
