<!--
	"Catalog still loading" (D9, D27): a fresh import knows tracks by name
	only, and Spotify lookups can take days on a large history (daily quota).
	Until most listening has details, data pages say so once, in one line:
	how far along it is, why it is slow when it is, and that provisional
	details fill in meanwhile. Hideable; Settings, System keeps the detail.
-->
<script lang="ts">
	import type { Schemas } from '#lib/api/client.js';
	import { settingsHref } from '#lib/components/settings/tabs.js';
	import { m } from '#lib/paraglide/messages.js';
	import { ago, clockTime, int, percent } from '#lib/format.js';
	import X from '@lucide/svelte/icons/x';

	let { catalog }: { catalog: Schemas['SystemStatus']['catalog'] } = $props();

	const KEY = 'spotussi:catalog-strip-hidden';
	let hidden = $state(read());
	function read() {
		try {
			return localStorage.getItem(KEY) === '1';
		} catch {
			return false;
		}
	}
	function hide() {
		hidden = true;
		try {
			localStorage.setItem(KEY, '1');
		} catch {
			// private window: hidden for this visit only
		}
	}

	const total = $derived(catalog.tracks_total);
	const spotify = $derived(catalog.tracks_hydrated);
	/** Tracks the fallback sources matched (a track can match several; take the best). */
	const provisional = $derived(
		Math.min(
			Math.max(0, total - spotify),
			Math.max(
				0,
				...catalog.fallbacks
					.filter((f) => f.source !== 'musicbrainz' && f.source !== 'listenbrainz')
					.map((f) => f.matched)
			)
		)
	);
	const share = $derived(total ? spotify / total : 1);
	const active = $derived(
		['hydrating', 'waiting', 'backing_off', 'quota_exceeded'].includes(catalog.state)
	);
	const show = $derived(!hidden && active && total > 0 && share < 0.97);

	const DOTS = 24;
	const lit = $derived(Math.round(share * DOTS));
	const dim = $derived(Math.min(DOTS - lit, Math.round((provisional / (total || 1)) * DOTS)));

	const why = $derived.by(() => {
		switch (catalog.state) {
			case 'quota_exceeded':
				return catalog.resumes_at
					? m.catalog_quota_resumes({ when: ago(catalog.resumes_at).replace(/\.$/, '') })
					: m.catalog_quota();
			case 'backing_off':
				return m.catalog_retrying();
			case 'waiting':
				return m.catalog_waiting();
			default:
				return catalog.eta_at
					? m.catalog_running_eta({ time: clockTime(catalog.eta_at) })
					: m.catalog_running();
		}
	});
</script>

{#if show}
	<aside aria-label={m.catalog_label()} class="border-b bg-card/60 text-sm">
		<div
			class="mx-auto flex max-w-[90rem] items-start gap-3 px-4 py-2 sm:items-center sm:px-6 lg:px-10"
		>
			<span
				class="mt-1.5 hidden shrink-0 gap-[3px] sm:mt-0 sm:inline-flex"
				aria-hidden="true"
				title={m.catalog_counts({
					spotify: int(spotify),
					provisional: int(provisional),
					total: int(total)
				})}
			>
				{#each { length: DOTS } as _, i (i)}
					<span
						class="size-[5px] rounded-full {i < lit
							? 'bg-signal'
							: i < lit + dim
								? 'bg-signal-dim'
								: 'bg-grille'}"
					></span>
				{/each}
			</span>
			<p class="min-w-0 flex-1 text-muted-foreground">
				<span class="tnum font-medium text-foreground"
					>{m.catalog_progress({ percent: percent(Math.floor(share * 100) / 100) })}</span
				>
				{why}{provisional > 0
					? ` ${m.catalog_provisional({ count: provisional, formatted: int(provisional) })}`
					: ''}
				<a href={settingsHref('system')} class="inline-link hit whitespace-nowrap"
					>{m.catalog_details()}</a
				>
			</p>
			<button
				type="button"
				onclick={hide}
				aria-label={m.catalog_hide_label()}
				title={m.catalog_hide()}
				class="-m-1 grid size-7 shrink-0 place-items-center rounded-md text-faint hover:bg-muted hover:text-foreground"
			>
				<X class="size-4" aria-hidden="true" />
			</button>
		</div>
	</aside>
{/if}
