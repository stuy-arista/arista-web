<script lang="ts">
	import type { RecievedEvent } from "$lib/db_types";
	import { calculateEventCredits } from "$lib/calculateCredits";
	import { eventDate, eventState, eventTime, placeClass, placeLabel, stateLabel } from "./calendar";

	interface Props {
		monthEvents: RecievedEvent[];
		monthLabel: string;
		selectedPlace: string;
		openOnly: boolean;
		onEventClick: () => void;
	}

	let {
		monthEvents,
		monthLabel,
		selectedPlace = $bindable(),
		openOnly = $bindable(),
		onEventClick
	}: Props = $props();
</script>

<!-- Shared styles (.place--*, .state--*, .event-list__count, .event-list__credits)
     live in the parent EventsCalendar.svelte. -->
<section class="event-list" aria-label={`${monthLabel} events`}>
	{#if monthEvents.length}
		<ul>
			{#each monthEvents as event (event.id)}
				{@const credits = calculateEventCredits(event)}
				<li>
					<a
						href={"/events/view/" + event.id}
						onclick={onEventClick}
						class:is-muted={eventState(event) !== "open"}
					>
						<time datetime={eventDate(event).toISOString()}>
							<span>{eventDate(event).toLocaleDateString(undefined, { weekday: "short" })}</span>
							<b>{eventDate(event).getDate()}</b>
						</time>
						<div class="event-list__main">
							<strong>{event.name}</strong>
							<span>{eventTime(event)}{event.location ? `, ${event.location}` : ""}</span>
							<div class="event-list__meta">
								{#if event.place.trim()}
									<span class="place-tag place--{placeClass(event.place)}"
										>{placeLabel(event.place)}</span
									>
								{/if}
								<span class="badge state--{eventState(event)}">{stateLabel(event)}</span>
								<span
									class="event-list__count"
									aria-label="{event.signed_up
										.length} of {event.intendedVolunteers} volunteers signed up"
								>
									<svg viewBox="0 0 24 24" aria-hidden="true"
										><circle cx="9" cy="8" r="3.5" /><path
											d="M2.5 20v-.5a5.5 5.5 0 0 1 11 0v.5"
										/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a5.5 5.5 0 0 1 3.5 5.3v.5" /></svg
									>{event.signed_up.length}/{event.intendedVolunteers} signed up
								</span>
							</div>
						</div>
						<!-- Credits mirror the date tile on the left. -->
						<div class="event-list__credits" class:is-empty={credits <= 0}>
							{#if credits > 0}
								<b>{credits}</b>
								<span>{credits === 1 ? "credit" : "credits"}</span>
							{/if}
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="empty-state">
			{#if selectedPlace !== "All" || openOnly}
				<h3>Nothing matches these filters in {monthLabel}.</h3>
				<p>Try another month, or show every place and status.</p>
				<button
					type="button"
					class="btn"
					onclick={() => {
						selectedPlace = "All";
						openOnly = false;
					}}>Clear filters</button
				>
			{:else}
				<h3>No events in {monthLabel} yet.</h3>
				<p>New events show up here as soon as the events committee posts them.</p>
			{/if}
		</div>
	{/if}
</section>

<style>
	.event-list ul {
		display: grid;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--surface);
		list-style: none;
	}
	.event-list li + li {
		border-top: 1px solid var(--line);
	}
	.event-list a {
		display: grid;
		grid-template-columns: 3.25rem minmax(0, 1fr) auto;
		gap: 1rem;
		align-items: center;
		padding: 0.85rem 1rem;
		color: var(--ink);
		text-decoration: none;
		transition: background-color var(--dur-2) var(--ease-out);
	}
	.event-list a:hover {
		background: var(--wash);
	}
	.event-list a.is-muted .event-list__main {
		opacity: 0.65;
	}
	.event-list time {
		display: grid;
		place-items: center;
		height: 3.25rem;
		border-radius: var(--radius-field);
		background: var(--surface-sunken);
		line-height: 1;
	}
	.event-list time span {
		color: var(--muted);
		font-size: 0.6875rem;
		font-weight: 600;
	}
	.event-list time b {
		font-family: var(--font-display);
		font-size: 1.35rem;
		font-weight: 600;
	}
	.event-list__main {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}
	.event-list__main > strong {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.event-list__main > span {
		overflow: hidden;
		color: var(--muted);
		font-size: var(--text-sm);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.event-list__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.6rem;
		margin-top: 0.3rem;
		color: var(--muted);
		font-size: var(--text-xs);
	}
	.place-tag {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.place-tag::before {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--place);
		content: "";
	}

	@media (max-width: 640px) {
		.event-list a {
			grid-template-columns: 3rem minmax(0, 1fr) auto;
			gap: 0.75rem;
		}
	}
</style>
