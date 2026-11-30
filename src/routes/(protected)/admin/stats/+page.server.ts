import { error } from "@sveltejs/kit";
import { canAccess } from "$lib/adminAccess";
import type { RecievedCreditSemester, RecievedUser } from "$lib/db_types";
import { newsletterStats, type StatsCredit } from "$lib/newsletterStats";

export const load = async ({ locals, url }) => {
	const user = locals.user as RecievedUser | undefined;
	if (!user || !canAccess(user, "stats")) error(403, "You don't have access to this page.");

	const semesters = (await locals.pb
		.collection("creditSemesters")
		.getFullList({ sort: "key", requestKey: null })) as unknown as RecievedCreditSemester[];
	if (!semesters.length) error(404, "There are no credit semesters yet.");

	// Options: each semester, plus each school year (Fall Y and Spring Y+1 together).
	const options = semesters.map((s) => ({ id: s.id, name: s.name, semesterIds: [s.id] }));
	for (const fall of semesters) {
		const year = fall.key.match(/^fall(\d{4})$/)?.[1];
		if (!year) continue;
		const spring = semesters.find((s) => s.key === `spring${Number(year) + 1}`);
		options.push({
			id: `year-${year}`,
			name: `${year}–${Number(year) + 1}`,
			semesterIds: spring ? [fall.id, spring.id] : [fall.id]
		});
	}
	const active = semesters.find((s) => s.active) ?? semesters[0];
	const selected =
		options.find((o) => o.id === url.searchParams.get("semester")) ??
		options.find((o) => o.id === active.id)!;

	const credits = (await locals.pb.collection("credits").getFullList({
		filter: selected.semesterIds
			.map((id) => locals.pb.filter("semester = {:id}", { id }))
			.join(" || "),
		fields: "credits,type,event,session,manualExplanation,created",
		batch: 1000,
		requestKey: null
	})) as unknown as StatsCredit[];

	// Website event names, so hand-entered credits for the same event aren't counted twice.
	const eventIds = [...new Set(credits.map((c) => c.event).filter(Boolean))];
	const eventNames: string[] = [];
	for (let i = 0; i < eventIds.length; i += 50) {
		const ids = eventIds.slice(i, i + 50);
		const events = await locals.pb.collection("events").getFullList({
			filter: ids.map((id) => locals.pb.filter("id = {:id}", { id })).join(" || "),
			fields: "name",
			requestKey: null
		});
		eventNames.push(...events.map((event) => String(event.name)));
	}

	return {
		options: options.map(({ id, name }) => ({ id, name })),
		selected: { id: selected.id, name: selected.name },
		stats: newsletterStats(credits, eventNames)
	};
};
