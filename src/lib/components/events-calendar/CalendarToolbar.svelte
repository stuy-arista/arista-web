<script lang="ts">
	import { placeLegend } from "./calendar";

	interface Props {
		monthLabel: string;
		listView: boolean;
		openOnly: boolean;
		selectedPlace: string;
		onChangeMonth: (offset: number) => void;
	}

	let {
		monthLabel,
		listView = $bindable(),
		openOnly = $bindable(),
		selectedPlace = $bindable(),
		onChangeMonth
	}: Props = $props();
</script>

<div class="planner__toolbar">
	<div class="month-nav">
		<button
			type="button"
			class="month-arrow"
			aria-label="Previous month"
			onclick={() => onChangeMonth(-1)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
		</button>
		<h2 aria-live="polite">{monthLabel}</h2>
		<button
			type="button"
			class="month-arrow"
			aria-label="Next month"
			onclick={() => onChangeMonth(1)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
		</button>
	</div>
	<div class="planner__filters">
		<div class="segmented" role="group" aria-label="Calendar view">
			<button
				type="button"
				class:active={!listView}
				aria-pressed={!listView}
				onclick={() => (listView = false)}>Month</button
			>
			<button
				type="button"
				class:active={listView}
				aria-pressed={listView}
				onclick={() => (listView = true)}>List</button
			>
		</div>
		<label class="switch">
			<input type="checkbox" role="switch" bind:checked={openOnly} />
			<span class="switch__track" aria-hidden="true"></span>
			<span>Open only</span>
		</label>
		<label class="place-filter">
			<span class="sr-only">Place</span>
			<select bind:value={selectedPlace}>
				<option value="All">All places</option>
				{#each placeLegend as item}<option value={item.place}>{item.place}</option>{/each}
			</select>
		</label>
	</div>
</div>

<style>
	.planner__toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.month-nav {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.month-nav h2 {
		min-width: 11ch;
		font-size: clamp(1.5rem, 2.5vw, var(--text-xl));
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.month-arrow {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		transition:
			background-color var(--dur-2) var(--ease-out),
			transform var(--dur-1) var(--ease-out);
	}
	.month-arrow:hover {
		background: var(--wash);
	}
	.month-arrow:active {
		transform: scale(0.94);
	}
	.month-arrow svg {
		width: 1.1rem;
		height: 1.1rem;
		fill: none;
		stroke: currentcolor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2;
	}
	.planner__filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
	}
	.segmented {
		display: inline-flex;
		padding: 0.25rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-pill);
		background: var(--surface-sunken);
	}
	.segmented button {
		min-height: 2.25rem;
		padding: 0.3rem 0.95rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: var(--text-sm);
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--dur-2) var(--ease-out),
			color var(--dur-2) var(--ease-out);
	}
	.segmented button.active {
		background: var(--surface);
		color: var(--ink);
		box-shadow:
			0 1px 2px rgb(22 39 90 / 12%),
			0 0 0 1px var(--line);
	}
	.switch {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 2.75rem;
		font-size: var(--text-sm);
		font-weight: 600;
		cursor: pointer;
	}
	.switch input {
		position: absolute;
		width: 1px !important;
		height: 1px !important;
		opacity: 0;
	}
	.switch__track {
		position: relative;
		width: 2.5rem;
		height: 1.5rem;
		border-radius: var(--radius-pill);
		background: var(--line-strong);
		transition: background-color var(--dur-2) var(--ease-out);
	}
	.switch__track::after {
		position: absolute;
		top: 0.1875rem;
		left: 0.1875rem;
		width: 1.125rem;
		height: 1.125rem;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 1px 2px rgb(0 0 0 / 20%);
		content: "";
		transition: transform var(--dur-3) var(--ease-out);
	}
	.switch input:checked + .switch__track {
		background: var(--action);
	}
	.switch input:checked + .switch__track::after {
		transform: translateX(1rem);
	}
	.switch input:focus-visible + .switch__track {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.place-filter select {
		width: auto !important;
		min-height: 2.5rem !important;
		border-radius: var(--radius-pill) !important;
		font-size: var(--text-sm) !important;
		font-weight: 600 !important;
	}

	@media (max-width: 640px) {
		.planner__toolbar {
			align-items: stretch;
			flex-direction: column;
		}
		.month-nav {
			justify-content: space-between;
		}
	}
</style>
