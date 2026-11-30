// Semester totals for the weekly newsletter: credits by category, how many
// different events and tutoring sessions they came from, and week-by-week change.
// Credits entered by hand (no website event or session) are sorted into events
// and tutoring from their explanation, the same way the old tally script did.

import { roundCredits } from "$lib/calculateCredits";

export type StatsCredit = {
	credits: number;
	type: "event" | "tutoring" | "other";
	event: string;
	session: string;
	manualExplanation?: string;
	created: string;
};

export type OffSiteEvent = { name: string; entries: string[] };

type Totals = { event: number; tutoring: number; other: number; total: number };

// Words that mark a hand-entered credit as something other than an event.
const NOT_EVENT = [
	"tutor",
	"piste",
	"sst",
	"nhd",
	"empower",
	"t-shirt",
	"t shirt",
	"transfer",
	"undo",
	"accidental",
	"study guide",
	"advice"
];
// Hand-entered credits that are tutoring done outside the website.
const TUTORING = ["tutor", "piste", "sst", "nhd", "empower"];
// Words that don't change which event an entry is about.
const FILLER = new Set(
	"a an and as at day emergency event for from in late addition make makeup of on participated shift supervisor the up volunteer volunteering volunteers with 1st 2nd 3rd".split(
		" "
	)
);

function words(name: string): string[] {
	return name
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/[^a-z0-9/ ]+/g, " ")
		.split(/\s+/)
		.filter((word) => word && !FILLER.has(word))
		.map((word) => (word === "sq" ? "square" : word))
		.map((word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word));
}

const isDate = (word: string) => /^\d{1,2}\/\d{1,2}$/.test(word);

// A hand-entered name repeats a website event when at least two of its words,
// and most of them, appear in that event's name ("open league 11/14" and
// "Open League November Tournament Volunteering").
function repeatsWebsiteEvent(list: string[], website: Set<string>[]) {
	const named = [...new Set(list.filter((word) => !isDate(word)))];
	return website.some((event) => {
		const shared = named.filter((word) => event.has(word)).length;
		return shared >= 2 && shared / named.length >= 0.6;
	});
}

/**
 * Groups hand-entered event names that describe the same event ("shsat 11/15",
 * "shsat day 11/15 supervisor"), and drops ones that repeat a website event.
 */
export function groupOffSiteEvents(names: string[], websiteEventNames: string[]): OffSiteEvent[] {
	const website = websiteEventNames.map((name) => new Set(words(name)));
	const groups = new Map<string, OffSiteEvent>();
	for (const raw of names) {
		const name = raw.trim();
		const list = words(name);
		if (!list.length) continue;
		if (repeatsWebsiteEvent(list, website)) continue;
		const key = [...new Set(list)].sort().join(" ");
		const group = groups.get(key);
		if (group) group.entries.push(name);
		else groups.set(key, { name, entries: [name] });
	}
	return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function totals(credits: StatsCredit[]): Totals {
	const sum = (type: StatsCredit["type"]) =>
		roundCredits(credits.filter((c) => c.type === type).reduce((n, c) => n + c.credits, 0));
	const event = sum("event");
	const tutoring = sum("tutoring");
	const other = sum("other");
	return { event, tutoring, other, total: roundCredits(event + tutoring + other) };
}

const lower = (credit: StatsCredit) => (credit.manualExplanation ?? "").trim().toLowerCase();
const isManual = (credit: StatsCredit) => !credit.event && !credit.session;

function isManualTutoring(credit: StatsCredit) {
	const text = lower(credit);
	return (
		isManual(credit) &&
		credit.credits > 0 &&
		!text.includes("transfer") &&
		(credit.type === "tutoring" || TUTORING.some((word) => text.includes(word)))
	);
}

function manualEventNames(credits: StatsCredit[]) {
	return [
		...new Set(
			credits
				.filter(
					(c) =>
						isManual(c) &&
						c.credits > 0 &&
						c.type !== "tutoring" &&
						lower(c) &&
						!NOT_EVENT.some((word) => lower(c).includes(word))
				)
				.map(lower)
		)
	];
}

function sessionCounts(credits: StatsCredit[]) {
	const website = new Set(credits.filter((c) => c.session).map((c) => c.session)).size;
	const byHand = credits.filter(isManualTutoring).length;
	return { website, byHand, total: website + byHand };
}

// The Sunday that starts the New York week a timestamp falls in, as YYYY-MM-DD.
function weekOf(timestamp: string) {
	const day = new Date(timestamp.replace(" ", "T")).toLocaleDateString("en-CA", {
		timeZone: "America/New_York"
	});
	const date = new Date(`${day}T12:00:00Z`);
	date.setUTCDate(date.getUTCDate() - date.getUTCDay());
	return date.toISOString().slice(0, 10);
}

export function newsletterStats(
	credits: StatsCredit[],
	websiteEventNames: string[],
	now = new Date()
) {
	const websiteEvents = new Set(credits.filter((c) => c.event).map((c) => c.event)).size;
	const offSite = groupOffSiteEvents(manualEventNames(credits), websiteEventNames);
	const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
	const lastWeek = credits.filter(
		(c) => new Date(c.created.replace(" ", "T")).getTime() >= weekAgo
	);

	const weeks = new Map<string, StatsCredit[]>();
	for (const credit of credits) {
		const week = weekOf(credit.created);
		weeks.set(week, [...(weeks.get(week) ?? []), credit]);
	}

	return {
		totals: totals(credits),
		events: {
			website: websiteEvents,
			offSite: offSite.length,
			total: websiteEvents + offSite.length
		},
		offSite,
		sessions: sessionCounts(credits),
		lastWeek: { ...totals(lastWeek), sessions: sessionCounts(lastWeek) },
		weeks: [...weeks.entries()]
			.sort(([a], [b]) => b.localeCompare(a))
			.map(([start, list]) => ({ start, ...totals(list), sessions: sessionCounts(list).total }))
	};
}

export type NewsletterStats = ReturnType<typeof newsletterStats>;
