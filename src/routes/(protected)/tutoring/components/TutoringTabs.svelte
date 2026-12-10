<script lang="ts">
	import type { TutoringTab } from "../helpers";

	interface Props {
		activeTab: TutoringTab;
		sessionCount: number;
		openRequestCount: number;
		isMember: boolean;
	}

	let { activeTab = $bindable(), sessionCount, openRequestCount, isMember }: Props = $props();
</script>

<div class="tabs" role="group" aria-label="Tutoring">
	<button
		type="button"
		aria-pressed={activeTab === "sessions"}
		class:active={activeTab === "sessions"}
		onclick={() => (activeTab = "sessions")}
		>Your sessions{#if sessionCount}<span class="tabs__count">{sessionCount}</span>{/if}</button
	>
	<button
		type="button"
		aria-pressed={activeTab === "request"}
		class:active={activeTab === "request"}
		onclick={() => (activeTab = "request")}>Request help</button
	>
	{#if isMember}
		<button
			type="button"
			aria-pressed={activeTab === "queue"}
			class:active={activeTab === "queue"}
			onclick={() => (activeTab = "queue")}
			>Open requests{#if openRequestCount}<span class="tabs__count">{openRequestCount}</span
				>{/if}</button
		>
	{/if}
</div>

<style>
	.tabs {
		display: flex;
		gap: 0.25rem;
		margin-bottom: 1.5rem;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		border-bottom: 1px solid var(--line);
	}
	.tabs button {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.9rem;
		border: 0;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition: color var(--dur-2) var(--ease-out);
	}
	.tabs button:hover,
	.tabs button.active {
		color: var(--ink);
	}
	/* All three tabs fit on a phone instead of the last one scrolling away. */
	@media (max-width: 520px) {
		.tabs {
			gap: 0;
			overflow: visible;
		}
		.tabs button {
			flex: 1 1 auto;
			justify-content: center;
			gap: 0.3rem;
			padding: 0.5rem 0.3rem;
			font-size: var(--text-sm);
		}
		.tabs button.active::after {
			right: 0.3rem !important;
			left: 0.3rem !important;
		}
	}
	.tabs button.active::after {
		position: absolute;
		right: 0.9rem;
		bottom: -1px;
		left: 0.9rem;
		height: 2px;
		border-radius: 2px;
		background: var(--flame);
		content: "";
	}
	.tabs__count {
		display: inline-grid;
		place-items: center;
		min-width: 1.4rem;
		height: 1.4rem;
		padding: 0 0.35rem;
		border-radius: var(--radius-pill);
		background: var(--wash);
		color: var(--ink);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
</style>
