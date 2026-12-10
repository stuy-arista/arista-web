<script lang="ts">
	import type { RecievedEvent } from "$lib/db_types";
	import {
		dateKey,
		eventState,
		eventTime,
		eventsOn,
		placeClass,
		placeLegend,
		stateLabel,
		weekdays
	} from "./calendar";

	interface Props {
		monthLabel: string;
		calendarDays: Date[];
		displayedMonth: Date;
		monthEvents: RecievedEvent[];
		selectedDay: Date;
		selectedDateKey: string;
		today: Date;
		onEventClick: () => void;
	}

	let {
		monthLabel,
		calendarDays,
		displayedMonth,
		monthEvents,
		selectedDay,
		selectedDateKey = $bindable(),
		today,
		onEventClick
	}: Props = $props();

	function isToday(date: Date) {
		return dateKey(date) === dateKey(today);
	}

	function selectDayFromBox(event: MouseEvent) {
		const target = event.target as HTMLElement;
		if (target.closest("a, button")) return;
		const key = target.closest<HTMLElement>(".day")?.dataset.date;
		if (key) selectedDateKey = key;
	}
</script>

<!-- .place--* (legend/chip colours) are defined in the parent EventsCalendar.svelte. -->
<section class="month" aria-label={`${monthLabel} calendar`}>
	<div class="legend" aria-label="Places">
		{#each placeLegend as item}
			<span class="legend__item place--{placeClass(item.place)}"><i></i>{item.label}</span>
		{/each}
	</div>
	<div class="month__weekdays" aria-hidden="true">
		{#each weekdays as weekday}<span>{weekday}</span>{/each}
	</div>
	<!-- Clicking anywhere in a day's box selects it. The number button stays
	     the keyboard-accessible way to do the same thing. -->
	<div class="month__days" role="presentation" onclick={selectDayFromBox}>
		{#each calendarDays.map( (day) => ({ day, dayEvents: eventsOn(monthEvents, day) }) ) as { day, dayEvents }}
			<div
				data-date={dateKey(day)}
				class="day"
				class:outside={day.getMonth() !== displayedMonth.getMonth()}
				class:selected={dateKey(day) === dateKey(selectedDay)}
				class:today={isToday(day)}
			>
				<button
					type="button"
					class="day__number"
					aria-label={`${day.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}`}
					aria-pressed={dateKey(day) === dateKey(selectedDay)}
					onclick={() => (selectedDateKey = dateKey(day))}><span>{day.getDate()}</span></button
				>
				{#each dayEvents.slice(0, 2) as event}
					<a
						class="chip place--{placeClass(event.place)}"
						class:is-muted={eventState(event) !== "open"}
						href={"/events/view/" + event.id}
						onclick={onEventClick}
						title={`${event.name}, ${stateLabel(event).toLowerCase()}`}
						><span>{event.name}</span><time>{eventTime(event)}</time></a
					>
				{/each}
				{#if dayEvents.length > 2}
					<button type="button" class="more" onclick={() => (selectedDateKey = dateKey(day))}
						>+{dayEvents.length - 2} more</button
					>
				{/if}
			</div>
		{/each}
	</div>
</section>

<style>
	.month {
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--surface);
	}
	.month__weekdays,
	.month__days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
	}
	.month__weekdays {
		border-bottom: 1px solid var(--line);
	}
	.month__weekdays span {
		padding: 0.6rem 0.5rem;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.day {
		display: grid;
		align-content: start;
		gap: 0.25rem;
		min-height: 7.25rem;
		padding: 0.35rem;
		overflow: hidden;
		border-right: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
		transition: background-color var(--dur-1) ease;
	}
	.day:nth-child(7n) {
		border-right: 0;
	}
	.day:nth-last-child(-n + 7) {
		border-bottom: 0;
	}
	.day {
		cursor: pointer;
	}
	.day:hover:not(.selected) {
		background: color-mix(in srgb, var(--wash) 55%, transparent);
	}
	.day.outside {
		background: var(--surface-sunken);
	}
	.day.selected {
		background: var(--wash);
	}
	.day__number {
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		min-height: 0;
		min-width: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: var(--text-sm);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.day__number:hover {
		background: var(--seal-soft);
	}
	.day.outside .day__number {
		color: var(--subtle);
	}
	.day.today .day__number {
		background: var(--flame);
		color: #2a1a00;
	}
	.day.selected:not(.today) .day__number {
		background: var(--ink);
		color: var(--paper);
	}
	.chip {
		display: grid;
		/* minmax(0, 1fr) lets long names shrink and end in "…" instead of
		   overflowing the cell and getting cut off on the left. */
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		min-width: 0;
		gap: 0.05rem;
		padding: 0.2rem 0.35rem 0.2rem 0.45rem;
		overflow: hidden;
		border-left: 3px solid var(--place);
		border-radius: 6px;
		background: color-mix(in srgb, var(--place) 13%, var(--surface));
		color: var(--ink);
		font-size: 0.7rem;
		font-weight: 600;
		line-height: 1.2;
		text-decoration: none;
		transition: background-color var(--dur-1) ease;
	}
	.chip:hover {
		background: color-mix(in srgb, var(--place) 24%, var(--surface));
	}
	.chip span,
	.chip time {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chip time {
		color: var(--muted);
		font-size: 0.65rem;
		font-weight: 500;
	}
	.chip.is-muted {
		opacity: 0.55;
	}
	.more {
		justify-self: start;
		min-height: 0;
		padding: 0.1rem 0.25rem;
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--link);
		font: inherit;
		font-size: 0.7rem;
		font-weight: 600;
		cursor: pointer;
	}
	.more:hover {
		text-decoration: underline;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--line);
		color: var(--muted);
		font-size: var(--text-xs);
	}
	.legend__item {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.legend__item i {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: var(--place);
	}

	@media (max-width: 640px) {
		.day {
			min-height: 4.5rem;
			padding: 0.2rem;
		}
		.chip time {
			display: none;
		}
		.chip {
			font-size: 0.625rem;
		}
	}
</style>
