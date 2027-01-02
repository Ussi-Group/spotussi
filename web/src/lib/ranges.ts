// Range presets from the API contract (RangePreset) with their labels, plus the
// URL vocabulary every view shares: `range`, `from`, `to` (custom) and `metric`.
import { m } from '#lib/paraglide/messages.js';
import type { Schemas } from '#lib/api/client.js';

export type Preset = Schemas['RangePreset'];
export type Metric = Schemas['Metric'];

/** The contract default when no range is given. */
export const DEFAULT_PRESET: Preset = 'last_4w';

export const PRESET_LABEL: Record<Preset, string> = {
	today: m.range_today(),
	this_week: m.range_this_week(),
	this_month: m.range_this_month(),
	this_year: m.range_this_year(),
	last_7d: m.range_last_7d(),
	last_4w: m.range_last_4w(),
	last_6m: m.range_last_6m(),
	last_12m: m.range_last_12m(),
	prev_day: m.range_prev_day(),
	prev_week: m.range_prev_week(),
	prev_month: m.range_prev_month(),
	prev_year: m.range_prev_year(),
	all: m.range_all(),
	custom: m.range_custom()
};

/** Short labels for the segmented quick picks. */
export const QUICK_PRESETS: { preset: Preset; short: string }[] = [
	{ preset: 'today', short: m.range_today() },
	{ preset: 'last_7d', short: m.range_short_last_7d() },
	{ preset: 'last_4w', short: m.range_short_last_4w() },
	{ preset: 'last_6m', short: m.range_short_last_6m() },
	{ preset: 'last_12m', short: m.range_short_last_12m() },
	{ preset: 'all', short: m.range_short_all() }
];

/** Every preset, grouped the way people think about them. */
export const PRESET_GROUPS: { label: string; presets: Preset[] }[] = [
	{ label: m.range_group_rolling(), presets: ['last_7d', 'last_4w', 'last_6m', 'last_12m'] },
	{ label: m.range_group_so_far(), presets: ['today', 'this_week', 'this_month', 'this_year'] },
	{
		label: m.range_group_completed(),
		presets: ['prev_day', 'prev_week', 'prev_month', 'prev_year']
	},
	{ label: m.range_group_everything(), presets: ['all'] }
];

const COMPARE_LABEL: Partial<Record<Preset, string>> = {
	today: m.compare_today(),
	this_week: m.compare_this_week(),
	this_month: m.compare_this_month(),
	this_year: m.compare_this_year(),
	last_7d: m.compare_last_7d(),
	last_4w: m.compare_last_4w(),
	last_6m: m.compare_last_6m(),
	last_12m: m.compare_last_12m(),
	prev_day: m.compare_prev_day(),
	prev_week: m.compare_prev_week(),
	prev_month: m.compare_prev_month(),
	prev_year: m.compare_prev_year()
};

const PRESETS = new Set<string>(Object.keys(PRESET_LABEL));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type RangeSel =
	| { preset: Exclude<Preset, 'custom'>; from?: undefined; to?: undefined }
	| { preset: 'custom'; from: string; to: string };

/** Reads the range selection from URL search params (invalid values fall back). */
export function rangeFromParams(params: { get(name: string): string | null }): RangeSel {
	const from = params.get('from');
	const to = params.get('to');
	if (from && to && DATE_RE.test(from) && DATE_RE.test(to)) {
		return from <= to ? { preset: 'custom', from, to } : { preset: 'custom', from: to, to: from };
	}
	const r = params.get('range');
	if (r && PRESETS.has(r) && r !== 'custom') return { preset: r as Exclude<Preset, 'custom'> };
	return { preset: DEFAULT_PRESET as Exclude<Preset, 'custom'> };
}

export function metricFromParams(params: { get(name: string): string | null }): Metric | null {
	const v = params.get('metric');
	return v === 'plays' || v === 'time' ? v : null;
}

/** API query parameters for a range selection. */
export function rangeQuery(sel: RangeSel): { range?: Preset; from?: string; to?: string } {
	return sel.preset === 'custom' ? { from: sel.from, to: sel.to } : { range: sel.preset };
}

/** Writes a range selection into search params (the default preset is omitted). */
export function writeRange(params: URLSearchParams, sel: RangeSel) {
	params.delete('range');
	params.delete('from');
	params.delete('to');
	if (sel.preset === 'custom') {
		params.set('from', sel.from);
		params.set('to', sel.to);
	} else if (sel.preset !== DEFAULT_PRESET) {
		params.set('range', sel.preset);
	}
}

export function sameRange(a: RangeSel, b: RangeSel) {
	return a.preset === b.preset && a.from === b.from && a.to === b.to;
}

export function compareLabel(sel: RangeSel, days?: number): string | null {
	if (sel.preset === 'all') return null;
	if (sel.preset === 'custom') {
		return days ? m.compare_days({ count: days }) : m.compare_period();
	}
	return COMPARE_LABEL[sel.preset] ?? null;
}

/** Inclusive day count between two local dates. */
export function daySpan(from: string, to: string) {
	const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
	const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
	return Math.round((b - a) / 86_400_000) + 1;
}
