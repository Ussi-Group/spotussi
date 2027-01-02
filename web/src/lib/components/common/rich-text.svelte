<!--
	A translated sentence with inline code in it. Translators keep the whole
	sentence and place the {#code}…{/code} markup where their language needs it.
-->
<script lang="ts">
	import type { MessagePart } from '#lib/paraglide/runtime.js';

	let { parts }: { parts: MessagePart[] } = $props();

	const runs = $derived.by(() => {
		const out: { text: string; code: boolean }[] = [];
		let code = false;
		for (const p of parts) {
			if (p.type === 'text') out.push({ text: p.value, code });
			else if (p.name === 'code') code = p.type === 'markup-start';
		}
		return out;
	});
</script>

{#each runs as r, i (i)}{#if r.code}<code
			class="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{r.text}</code
		>{:else}{r.text}{/if}{/each}
