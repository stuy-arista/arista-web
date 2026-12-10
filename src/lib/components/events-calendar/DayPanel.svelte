<script lang="ts">
	import type { RecievedEvent } from "$lib/db_types";
	import { calculateEventCredits } from "$lib/calculateCredits";
	import { eventState, eventTime, placeClass, stateLabel } from "./calendar";

	interface Props {
		selectedDay: Date;
		selectedEvents: RecievedEvent[];
		/** True when the place or "open only" filter is narrowing the events. */
		filtersActive: boolean;
		onEventClick: () => void;
		onCreate?: (day: Date) => void;
	}

	let { selectedDay, selectedEvents, filtersActive, onEventClick, onCreate }: Props = $props();
</script>

<!-- Shared styles (.place--*, .state--*, .event-list__count, .event-list__credits)
     live in the parent EventsCalendar.svelte. -->
<aside class="day-panel" aria-live="polite" aria-label="Events on the selected day">
	<h3>
		{selectedDay.toLocaleDateString(undefined, {
			weekday: "long",
			month: "long",
			day: "numeric"
		})}
	</h3>
	{#if selectedEvents.length}
		<ul>
			{#each selectedEvents as event (event.id)}
				{@const credits = calculateEventCredits(event)}
				<li>
					<a
						href={"/events/view/" + event.id}
						onclick={onEventClick}
						class="place--{placeClass(event.place)}"
						class:is-muted={eventState(event) !== "open"}
					>
						<div class="day-panel__info">
							<strong>{event.name}</strong>
							<span>{eventTime(event)}</span>
							{#if event.location}<span>{event.location}</span>{/if}
							<span class="day-panel__meta">
								<span class="badge state--{eventState(event)}">{stateLabel(event)}</span>
								<span class="event-list__count"
									><svg viewBox="0 0 24 24" aria-hidden="true"
										><circle cx="9" cy="8" r="3.5" /><path
											d="M2.5 20v-.5a5.5 5.5 0 0 1 11 0v.5"
										/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a5.5 5.5 0 0 1 3.5 5.3v.5" /></svg
									>{event.signed_up.length}/{event.intendedVolunteers} signed up</span
								>
							</span>
						</div>
						{#if credits > 0}
							<div class="event-list__credits">
								<b>{credits}</b>
								<span>{credits === 1 ? "credit" : "credits"}</span>
							</div>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="day-panel__empty">
			No events this day{filtersActive ? " with these filters" : ""}.
		</p>
	{/if}
	{#if onCreate}
		<button type="button" class="btn btn-sm day-panel__create" onclick={() => onCreate(selectedDay)}
			>Create an event on this day</button
		>
	{/if}
</aside>

<style>
	.day-panel {
		position: sticky;
		top: 5.5rem;
		padding: 1.15rem;
		border-radius: var(--radius-panel);
		background: var(--surface-sunken);
	}
	.day-panel h3 {
		font-size: var(--text-lg);
	}
	.day-panel ul {
		display: grid;
		gap: 0.5rem;
		margin: 0.85rem 0 0;
		padding: 0;
		list-style: none;
	}
	.day-panel a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 0.75rem;
		padding: 0.75rem 0.85rem;
		border-left: 3px solid var(--place);
		border-radius: var(--radius-field);
		background: var(--surface);
		color: var(--ink);
		text-decoration: none;
		transition: background-color var(--dur-2) var(--ease-out);
	}
	.day-panel a:hover {
		background: var(--wash);
	}
	.day-panel__info strong {
		font-weight: 650;
		line-height: 1.35;
	}
	.day-panel__info {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}
	.day-panel__info > span {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.day-panel__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.35rem;
		color: var(--muted);
		font-size: var(--text-xs) !important;
	}
	.day-panel__create {
		margin-top: 0.85rem;
	}
	.day-panel__empty {
		margin: 0.6rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	@media (max-width: 980px) {
		.day-panel {
			position: static;
		}
	}
</style>
