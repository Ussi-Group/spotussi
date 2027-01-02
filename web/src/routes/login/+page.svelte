<!--
	Sign in with the owner password (D13, password mode). After signing in,
	return to the page that sent you here (`next`, same-origin paths only).
-->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import AuthFrame from '#lib/components/auth/auth-frame.svelte';
	import { field, primary } from '#lib/components/onboarding/ui.js';
	import { api, type Schemas } from '#lib/api/client.js';
	import { m } from '#lib/paraglide/messages.js';
	import RichText from '#lib/components/common/rich-text.svelte';
	import { setSession, session } from '#lib/state/session.svelte.js';

	let password = $state('');
	let busy = $state(false);
	let error = $state('');
	let input = $state<HTMLInputElement>();

	const next = $derived.by(() => {
		const n = page.url.searchParams.get('next') ?? '/';
		// Only same-origin paths; never //host or a scheme.
		return n.startsWith('/') && !n.startsWith('//') ? n : '/';
	});

	// Sent here by a 401 mid-session (expired, signed out elsewhere).
	const ended = $derived(page.url.searchParams.get('ended') === '1');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!password) {
			error = m.login_error_empty();
			input?.focus();
			return;
		}
		busy = true;
		error = '';
		try {
			const { data, error: err, response } = await api.POST('/auth/login', { body: { password } });
			if (data) {
				setSession(data);
				// eslint-disable-next-line svelte/no-navigation-without-resolve
				await goto(next, { replace: true });
				return;
			}
			const code = (err as Schemas['Error'] | undefined)?.error.code;
			if (response.status === 429) {
				const wait = Number(response.headers.get('Retry-After')) || 60;
				error =
					wait < 90
						? m.login_error_wait_seconds({ count: wait })
						: m.login_error_wait_minutes({ count: Math.ceil(wait / 60) });
			} else if (response.status === 401) {
				error = m.login_error_wrong();
			} else if (code === 'wrong_auth_mode') {
				error = m.login_error_mode();
			} else {
				error =
					(err as Schemas['Error'] | undefined)?.error.message ??
					m.login_error_failed({ status: response.status });
			}
			password = '';
			input?.focus();
		} catch {
			error = m.error_unreachable();
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.login_page_title()}</title></svelte:head>

<AuthFrame>
	<h1 class="headline text-2xl sm:mt-6 sm:text-3xl">{m.login_heading()}</h1>
	{#if ended}
		<p role="status" class="mt-3 text-muted-foreground">
			{m.login_ended()}
		</p>
	{/if}
	{#if session.current?.mode === 'proxy'}
		<p class="mt-3 text-muted-foreground">{m.login_proxy()}</p>
	{:else}
		<form onsubmit={submit} class="mt-7 grid gap-4" novalidate>
			<!-- Lets password managers store the entry against a username. -->
			<input type="text" name="username" value="owner" autocomplete="username" hidden readonly />
			<label class="grid gap-1.5 text-sm font-medium">
				{m.login_password()}
				<input
					bind:this={input}
					bind:value={password}
					type="password"
					name="password"
					autocomplete="current-password"
					required
					aria-invalid={error ? 'true' : undefined}
					aria-describedby={error ? 'login-error' : undefined}
					class={field}
				/>
			</label>
			{#if error}<p id="login-error" role="alert" class="text-sm text-destructive">{error}</p>{/if}
			<button type="submit" disabled={busy} class="{primary} sm:w-full"
				>{busy ? m.login_busy() : m.login_submit()}</button
			>
		</form>
		<p class="mt-8 text-xs text-muted-foreground">
			<RichText parts={m.login_forgot.parts()} />
		</p>
	{/if}
</AuthFrame>
