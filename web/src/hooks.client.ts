// Runs before the first render: the page declares the language it is shown in
// (app.html ships as English), so screen readers pronounce it correctly.
import { locale } from '#lib/i18n.js';
import { getTextDirection } from '#lib/paraglide/runtime.js';

document.documentElement.lang = locale;
document.documentElement.dir = getTextDirection(locale);
