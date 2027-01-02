<!--
	Instance-wide states every page shares, above the header (M8):
	- the server can't be reached: one banner instead of every section
	  failing on its own; probes /health and refetches everything once it
	  answers again;
	- Spotify needs reconnecting (refresh token revoked or expired, D12):
	  live capture has stopped, so this stays until it's fixed;
	- Spotify isn't connected yet but there's history to look at.
	Banners are not dismissible: each one describes something still true.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Unplug from '@lucide/svelte/icons/unplug';
	import { api, type Schemas } from '#lib/api/client.js';
	import { refreshAll } from '#lib/data/resource.svelte.js';
	import { link, serverAnswered, serverDegraded } from '#lib/state/link.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { ago } from '#lib/format.js';

	let { status }: { status: Schemas['SystemStatus'] | undefined } = $props();

	// ---------- server unreachable ----------
	let probing = $state(false);
	let attempt = 0;
	let recoveredAt = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let due = Infinity; // when the pending probe runs

	function cancel() {
		clearTimeout(timer);
		due = Infinity;
	}
	async function probe() {
		cancel();
		probing = true;
		try {
			const r = await api.GET('/health');
			// A degraded server still counts once other requests get through:
			// they work, so the rest of the page can recover too.
			if (
				serverAnswered(r.response.status, r.error) ||
				(link.answered && serverDegraded(r.response.status, r.error))
			) {
				link.down = false;
				recoveredAt = Date.now();
				refreshAll();
				return;
			}
		} catch {
			// still down
		} finally {
			probing = false;
		}
		schedule();
	}
	function schedule() {
		if (!link.down || probing) return; // a running probe schedules the next one
		// 2 s, 4 s, 8 s … capped at 30 s. A probe due sooner stays.
		const wait = Math.min(30_000, 2000 * 2 ** attempt);
		if (due <= Date.now() + wait) return;
		cancel();
		attempt++;
		due = Date.now() + wait;
		timer = setTimeout(probe, wait);
	}
	$effect(() => {
		// A new outage, or something getting through, starts again from the
		// shortest wait. Not right after a recovery: when the server is up but
		// one route keeps failing at the gateway, each recovery refetches the
		// page and fails again, so those have to back off.
		void link.answered;
		if (Date.now() - recoveredAt > 60_000) attempt = 0;
		if (link.down) untrack(schedule);
		else cancel();
	});
	onMount(() => {
		const online = () => link.down && probe();
		window.addEventListener('online', online);
		return () => {
			window.removeEventListener('online', online);
			cancel();
		};
	});

	// ---------- Spotify ----------
	const spotify = $derived(status?.spotify.state);
	const here = $derived(page.url.pathname + page.url.search);
	const reconnectHref = $derived(
		`${resolve('/welcome')}?step=connect&reconnect=1&next=${encodeURIComponent(here)}`
	);
	const hasHistory = $derived((status?.data.rows ?? 0) > 0);
	const onSettings = $derived(page.url.pathname.startsWith('/settings'));
</script>

{#if link.down}
	<aside
		aria-label={m.banner_down_label()}
		class="border-b border-destructive/25 bg-destructive/8 text-sm"
	>
		<div
			class="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-10"
		>
			<Unplug class="size-4 shrink-0 text-destructive" aria-hidden="true" />
			<p class="min-w-0 flex-1" role="status">
				<span class="font-semibold">{m.banner_down_title()}</span>
				<span class="text-muted-foreground"
					>{probing ? m.banner_down_checking() : m.banner_down_retrying()}</span
				>
			</p>
			<button
				type="button"
				onclick={() => {
					attempt = 0;
					probe();
				}}
				disabled={probing}
				class="h-8 rounded-lg border bg-card px-3 text-sm font-medium hover:bg-muted disabled:opacity-60"
				>{m.banner_down_retry()}</button
			>
		</div>
	</aside>
{/if}

{#if spotify === 'reconnect_required'}
	<aside aria-label={m.banner_spotify_label()} class="reconnect border-b text-sm">
		<div
			class="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-10"
		>
			<span class="beacon relative grid size-[7px] shrink-0 place-items-center" aria-hidden="true">
				<span class="size-[7px] rounded-full bg-signal"></span>
			</span>
			<p class="min-w-0 flex-1">
				<span class="font-semibold">{m.banner_reconnect_title()}</span>
				<span class="text-muted-foreground"
					>{status?.capture.last_play_at
						? m.banner_reconnect_body_since({ ago: ago(status.capture.last_play_at) })
						: m.banner_reconnect_body()}</span
				>
			</p>
			<a
				href={reconnectHref}
				class="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
				>{m.banner_reconnect_action()}</a
			>
		</div>
	</aside>
{:else if spotify === 'not_configured' && hasHistory && !onSettings}
	<aside aria-label={m.banner_spotify_label()} class="border-b bg-muted/40 text-sm">
		<div
			class="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6 lg:px-10"
		>
			<span class="size-[5px] shrink-0 rounded-full bg-grille" aria-hidden="true"></span>
			<p class="min-w-0 flex-1 text-muted-foreground">
				<span class="font-medium text-foreground">{m.banner_connect_title()}</span>
				{m.banner_connect_body()}
			</p>
			<a href="{resolve('/welcome')}?step=app" class="inline-link hit text-sm font-medium"
				>{m.banner_connect_action()}</a
			>
		</div>
	</aside>
{/if}

<style>
	.reconnect {
		background: var(--signal-soft);
		border-color: color-mix(in oklab, var(--signal) 40%, transparent);
	}
	/* One beacon on the screen: the only lamp that pulses. */
	.beacon::after {
		content: '';
		position: absolute;
		inset: -4px;
		border-radius: 999px;
		background: var(--signal);
		opacity: 0;
		animation: beacon 1.8s var(--ease-out-quart) infinite;
	}
	@media (prefers-reduced-motion: reduce) {
		.beacon::after {
			animation: none;
		}
	}
	@keyframes beacon {
		0% {
			transform: scale(0.4);
			opacity: 0.55;
		}
		100% {
			transform: scale(1.6);
			opacity: 0;
		}
	}
</style>
