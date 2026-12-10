import type { RecievedEvent } from "$lib/db_types";

export type CalendarState = {
	month?: string | null;
	view?: string | null;
	place?: string | null;
	open?: string | null;
	day?: string | null;
};

const monthPattern = /^(\d{4})-(\d{2})$/;

export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Each place keeps one hue everywhere it appears (legend, chips, badges).
// The values live in CSS as --place-* so dark mode can lift them.
export const placeLegend = [
	{ place: "In Stuy", label: "Stuy" },
	{ place: "Queens", label: "Queens" },
	{ place: "Manhattan", label: "Manhattan" },
	{ place: "Brooklyn", label: "Brooklyn" },
	{ place: "Bronx", label: "Bronx" },
	{ place: "Staten Island", label: "Staten Is." },
	{ place: "Other", label: "Other" }
];

export function parseMonth(value?: string | null) {
	const match = value?.match(monthPattern);
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	if (month < 1 || month > 12) return null;
	return new Date(year, month - 1, 1);
}

export function isDateKey(value?: string | null) {
	return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export function eventDate(event: RecievedEvent) {
	return new Date(event.start_time);
}

export function dateKey(date: Date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function eventState(event: RecievedEvent) {
	if (event.isComplete) return "complete";
	// Over once its end time passes, even before an organizer marks it complete.
	if (new Date(event.end_time) < new Date()) return "ended";
	return event.signupStatus ? "closed" : "open";
}

export function eventTime(event: RecievedEvent) {
	const timeOptions: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
	const start = eventDate(event);
	const end = new Date(event.end_time);
	return `${start.toLocaleTimeString(undefined, timeOptions)}–${end.toLocaleTimeString(undefined, timeOptions)}`;
}

export function placeClass(place: string) {
	return (place || "Other").toLowerCase().replaceAll(" ", "-");
}

export function placeLabel(place: string) {
	return placeLegend.find((item) => item.place === place)?.label ?? place;
}

export function stateLabel(event: RecievedEvent) {
	const state = eventState(event);
	if (state === "complete") return "Complete";
	if (state === "ended") return "Ended";
	return state === "closed" ? "Sign-ups closed" : "Open";
}

/** Events (already filtered to one month) that start on the given day. */
export function eventsOn(events: RecievedEvent[], date: Date) {
	const key = dateKey(date);
	return events.filter((event) => dateKey(eventDate(event)) === key);
}

/** The 6-week (42-day) grid that covers the given month, starting on a Sunday. */
export function monthGridDays(month: Date) {
	const start = new Date(month.getFullYear(), month.getMonth(), 1);
	start.setDate(start.getDate() - start.getDay());
	return Array.from(
		{ length: 42 },
		(_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
	);
}
