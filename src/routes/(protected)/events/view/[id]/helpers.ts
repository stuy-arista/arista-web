import type { PageData } from "./$types";

export type EventData = PageData["event"];
export type Volunteer = NonNullable<EventData["expand"]>["signed_up"][number];

// Volunteer order for the organizer tables. The server sends them in
// sign-up order; names sort by the legal name shown on these screens.
export type VolunteerSort = "earliest" | "latest" | "first" | "last";

// Turn pasted links into short, clickable ones ("themmrf.org/…") so a long
// tracking URL doesn't stretch the page.
export function linkifyDescription(description: string | undefined | null) {
	return (description ?? "").split(/(https?:\/\/[^\s<>"]+)/g).map((text, index) => {
		if (index % 2 === 0) return { text };
		const url = text.replace(/[).,!?;:]+$/, "");
		const trailing = text.slice(url.length);
		let label = url;
		try {
			const parsed = new URL(url);
			const rest = `${parsed.pathname}${parsed.search}`.replace(/^\/$/, "");
			label =
				parsed.hostname.replace(/^www\./, "") +
				(rest ? (rest.length > 24 ? `${rest.slice(0, 24)}…` : rest) : "");
		} catch {
			return { text };
		}
		return { url, label, trailing };
	});
}

const nameParts = (volunteer: { name?: string }) => (volunteer.name ?? "").trim().split(/\s+/);

export function sortVolunteers<T extends { name?: string }>(
	volunteers: T[],
	sort: VolunteerSort
): T[] {
	const list = [...volunteers];
	const byName =
		(pick: (parts: string[]) => string) => (a: { name?: string }, b: { name?: string }) =>
			pick(nameParts(a)).localeCompare(pick(nameParts(b)), "en", { sensitivity: "base" }) ||
			(a.name ?? "").localeCompare(b.name ?? "", "en", { sensitivity: "base" });
	if (sort === "latest") list.reverse();
	else if (sort === "first") list.sort(byName((parts) => parts[0] ?? ""));
	else if (sort === "last") list.sort(byName((parts) => parts.at(-1) ?? ""));
	return list;
}
