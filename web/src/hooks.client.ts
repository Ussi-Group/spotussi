// Runs before the first render: the page declares the language it is shown in
// (app.html ships as English), so screen readers pronounce it correctly.
import { getLocale, getTextDirection } from '#lib/paraglide/runtime.js';

document.documentElement.lang = getLocale();
document.documentElement.dir = getTextDirection();
