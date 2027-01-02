<!--
	Interface language, for Settings and the pages outside the app shell
	(sign-in, setup), where Settings can't be reached yet.
-->
<script lang="ts">
	import { LANGUAGES, locale, setLanguage, type Locale } from '#lib/i18n.js';
	import { m } from '#lib/paraglide/messages.js';

	let { class: className = '' }: { class?: string } = $props();

	const options = Object.entries(LANGUAGES) as [Locale, (typeof LANGUAGES)[Locale]][];
</script>

<select
	aria-label={m.language_label()}
	value={locale}
	onchange={(e) => setLanguage(e.currentTarget.value as Locale)}
	class={className}
>
	{#each options as [value, l] (value)}
		<option {value} lang={value}>{l.name}{l.beta ? ` (${m.language_beta()})` : ''}</option>
	{/each}
</select>
