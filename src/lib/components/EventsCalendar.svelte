<script lang="ts">
	import { onMount } from "svelte";
	import { afterNavigate, replaceState } from "$app/navigation";
	import { page } from "$app/state";
	import type { RecievedEvent } from "$lib/db_types";
	import {
		dateKey,
		eventDate,
		eventsOn,
		isDateKey,
		monthGridDays,
		parseMonth,
		type CalendarState
	} from "./events-calendar/calendar";
	import CalendarToolbar from "./events-calendar/CalendarToolbar.svelte";
	import EventListView from "./events-calendar/EventListView.svelte";
	import MonthGrid from "./events-calendar/MonthGrid.svelte";
	import DayPanel from "./events-calendar/DayPanel.svelte";

	interface Props {
		events: RecievedEvent[];
		initialState?: CalendarState;
		/** Events committee: offer "Create an event on this day" under the selected day. */
		onCreate?: (day: Date) => void;
	}

	let { events, initialState = {}, onCreate }: Props = $props();
	const returnPositionKey = "arista-events-return-position";

	let selectedPlace = $state("All");
	let openOnly = $state(false);
	let listView = $state(false);
	let displayedMonth = $state(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
	let selectedDateKey = $state("");
	let mounted = $state(false);

	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const summary = $derived.by(() => {
		const count =
			monthEvents.length === 0
				? "No events"
				: `${monthEvents.length} event${monthEvents.length === 1 ? "" : "s"}`;
		const place = selectedPlace === "All" ? "" : ` in ${selectedPlace}`;
		const open = openOnly ? " open for sign-ups" : "";
		return `${count}${place}${open} this month.`;
	});

	const monthLabel = $derived(
		displayedMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })
	);

	function changeMonth(offset: number) {
		displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + offset, 1);
		selectedDateKey = dateKey(displayedMonth);
	}

	function applyStateToUrl(url: URL) {
		const month = `${displayedMonth.getFullYear()}-${String(displayedMonth.getMonth() + 1).padStart(2, "0")}`;
		url.searchParams.set("month", month);
		url.searchParams.set("view", listView ? "list" : "month");
		selectedPlace === "All"
			? url.searchParams.delete("place")
			: url.searchParams.set("place", selectedPlace);
		openOnly ? url.searchParams.set("open", "1") : url.searchParams.delete("open");
		selectedDateKey ? url.searchParams.set("day", selectedDateKey) : url.searchParams.delete("day");
	}

	function scrollContainer() {
		const container = document.querySelector<HTMLElement>(".app-shell__scroll");
		return container;
	}

	function saveReturnPosition() {
		const url = new URL(window.location.href);
		applyStateToUrl(url);
		if (routerReady) replaceState(url, page.state);
		window.sessionStorage.setItem(
			returnPositionKey,
			JSON.stringify({
				path: `${url.pathname}${url.search}`,
				scrollY: scrollContainer()?.scrollTop ?? window.scrollY
			})
		);
	}

	const filteredEvents = $derived(
		events.filter(
			(event) =>
				(selectedPlace === "All" || event.place === selectedPlace) &&
				(!openOnly ||
					(!event.signupStatus && !event.isComplete && new Date(event.end_time) >= today))
		)
	);
	const monthEvents = $derived(
		filteredEvents
			.filter(
				(event) =>
					eventDate(event).getFullYear() === displayedMonth.getFullYear() &&
					eventDate(event).getMonth() === displayedMonth.getMonth()
			)
			.sort((first, second) => eventDate(first).getTime() - eventDate(second).getTime())
	);
	const calendarDays = $derived(monthGridDays(displayedMonth));
	const selectedDay = $derived(
		calendarDays.find((day) => dateKey(day) === selectedDateKey) ?? displayedMonth
	);
	const selectedEvents = $derived(eventsOn(monthEvents, selectedDay));

	onMount(() => {
		const restoredMonth = parseMonth(initialState.month);
		if (restoredMonth) displayedMonth = restoredMonth;
		if (initialState.place) selectedPlace = initialState.place;
		openOnly = initialState.open === "1";
		listView = initialState.view === "list";
		if (isDateKey(initialState.day)) selectedDateKey = initialState.day!;
		else if (
			displayedMonth.getFullYear() === today.getFullYear() &&
			displayedMonth.getMonth() === today.getMonth()
		)
			selectedDateKey = dateKey(today);

		const setResponsiveView = () => {
			if (!initialState.view) listView = window.innerWidth < 640;
		};
		setResponsiveView();
		mounted = true;

		try {
			const saved = JSON.parse(window.sessionStorage.getItem(returnPositionKey) ?? "null") as {
				path?: string;
				scrollY?: number;
			} | null;
			if (saved?.path === `${window.location.pathname}${window.location.search}`) {
				window.sessionStorage.removeItem(returnPositionKey);
				requestAnimationFrame(() =>
					requestAnimationFrame(() => {
						const container = scrollContainer();
						if (container) container.scrollTo({ top: saved.scrollY ?? 0 });
						else window.scrollTo(0, saved.scrollY ?? 0);
					})
				);
			}
		} catch {
			window.sessionStorage.removeItem(returnPositionKey);
		}

		window.addEventListener("resize", setResponsiveView);
		return () => window.removeEventListener("resize", setResponsiveView);
	});

	// SvelteKit's replaceState only works once the router has started.
	let routerReady = $state(false);
	afterNavigate(() => {
		routerReady = true;
	});

	$effect(() => {
		if (!mounted || !routerReady || typeof window === "undefined") return;
		const url = new URL(window.location.href);
		applyStateToUrl(url);
		if (`${url.pathname}${url.search}` !== `${window.location.pathname}${window.location.search}`) {
			replaceState(url, page.state);
		}
	});
</script>

<section class="planner" aria-label="ARISTA events">
	<CalendarToolbar
		{monthLabel}
		bind:listView
		bind:openOnly
		bind:selectedPlace
		onChangeMonth={changeMonth}
	/>

	{#if monthEvents.length}<p class="planner__summary">{summary}</p>{/if}

	{#if listView}
		<EventListView
			{monthEvents}
			{monthLabel}
			bind:selectedPlace
			bind:openOnly
			onEventClick={saveReturnPosition}
		/>
	{:else}
		<div class="calendar-layout">
			<MonthGrid
				{monthLabel}
				{calendarDays}
				{displayedMonth}
				{monthEvents}
				{selectedDay}
				bind:selectedDateKey
				{today}
				onEventClick={saveReturnPosition}
			/>
			<DayPanel
				{selectedDay}
				{selectedEvents}
				filtersActive={openOnly || selectedPlace !== "All"}
				onEventClick={saveReturnPosition}
				{onCreate}
			/>
		</div>
	{/if}
</section>

<style>
	/* Place colours, state badges, volunteer counts and credit tiles are used by
	   several child components (events-calendar/*), so they live here and reach
	   into the children with :global(), scoped under .planner. */
	.planner {
		--place-in-stuy: #3a55a6;
		--place-queens: #2b7ea6;
		--place-manhattan: #2e7d57;
		--place-brooklyn: #ad4f78;
		--place-bronx: #b5761c;
		--place-staten-island: #b0503a;
		--place-other: #7c8092;
	}
	:global(.dark) .planner {
		--place-in-stuy: #9fb1f3;
		--place-queens: #7cc4e6;
		--place-manhattan: #78d3a5;
		--place-brooklyn: #eb9cc0;
		--place-bronx: #f2bd6a;
		--place-staten-island: #f0a08c;
		--place-other: #aab0c2;
	}
	.planner :global(.place--in-stuy) {
		--place: var(--place-in-stuy);
	}
	.planner :global(.place--queens) {
		--place: var(--place-queens);
	}
	.planner :global(.place--manhattan) {
		--place: var(--place-manhattan);
	}
	.planner :global(.place--brooklyn) {
		--place: var(--place-brooklyn);
	}
	.planner :global(.place--bronx) {
		--place: var(--place-bronx);
	}
	.planner :global(.place--staten-island) {
		--place: var(--place-staten-island);
	}
	.planner :global(.place--other) {
		--place: var(--place-other);
	}

	.planner__summary {
		margin: 0.75rem 0 1rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.calendar-layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 19rem;
		gap: 1rem;
		align-items: start;
	}

	.planner :global(.state--open) {
		background: var(--success-soft);
		color: var(--success);
	}
	.planner :global(.state--closed) {
		background: var(--flame-soft);
		color: var(--flame-text);
	}
	.planner :global(.state--ended),
	.planner :global(.state--complete) {
		background: var(--surface-sunken);
		color: var(--muted);
	}

	/* Credits tile: same size and shape as the date tile, at the other end. */
	.planner :global(.event-list__credits) {
		display: grid;
		place-items: center;
		align-content: center;
		width: 4rem;
		height: 3.25rem;
		border-radius: var(--radius-field);
		background: var(--flame-soft);
		color: var(--flame-text);
		line-height: 1;
	}
	.planner :global(.event-list__credits b) {
		font-family: var(--font-display);
		font-size: 1.35rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.planner :global(.event-list__credits span) {
		margin-top: 0.2rem;
		font-size: 0.6875rem;
		font-weight: 600;
	}
	.planner :global(.event-list__credits.is-empty) {
		background: none;
	}
	.planner :global(a.is-muted .event-list__credits:not(.is-empty)) {
		background: var(--surface-sunken);
		color: var(--muted);
	}
	.planner :global(.event-list__count) {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.planner :global(.event-list__count svg) {
		width: 0.95rem;
		height: 0.95rem;
		fill: none;
		stroke: currentcolor;
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	@media (max-width: 980px) {
		.calendar-layout {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 640px) {
		.planner :global(.event-list__credits) {
			width: 3.25rem;
		}
		.planner :global(.event-list__credits.is-empty) {
			width: 0;
		}
	}
</style>
