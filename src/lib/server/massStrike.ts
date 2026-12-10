import { error, fail, type RequestEvent } from "@sveltejs/kit";
import { canAccess } from "$lib/adminAccess";
import type { RecievedUser } from "$lib/db_types";
import { parseCsvRows, toCsvRow } from "$lib/server/massCredit";

// Most strikes a single line can add; three strikes means removal.
const MAX_WEIGHT = 3;

/**
 * One pasted line → a strike, or null if it can't be read. Lines are
 * `email,reason` (one strike) or `email,strikes,reason`. Commas in the reason
 * are fine without quotes.
 */
function parseLine(fields: string[]): { email: string; weight: number; reason: string } | null {
	const [email, ...rest] = fields;
	if (!email || !email.includes("@") || rest.length === 0) return null;
	let weight = 1;
	// Anything number-like in the second spot is the strike count, so ".5" or
	// "-1" is rejected instead of quietly becoming part of the reason.
	if (rest.length > 1 && /^[-+]?(\d+\.?\d*|\.\d+)$/.test(rest[0].trim())) {
		weight = Number(rest.shift()!.trim());
		if (!/^\d*\.?\d{0,2}$/.test(String(weight))) return null;
	}
	const reason = rest.join(",").trim();
	if (!(weight > 0 && weight <= MAX_WEIGHT)) return null;
	if (reason.length < 3 || reason.length > 256) return null;
	return { email: email.trim().toLowerCase(), weight, reason };
}

// Bulk strikes from pasted lines (the Crediting tab). Same permission as
// striking one person: People access.
export async function massStrike({ request, locals }: RequestEvent) {
	if (!locals.user) error(401, "User not logged in.");
	if (!canAccess(locals.user as RecievedUser, "people")) {
		error(403, "You don't have access to strikes.");
	}

	const text = String((await request.formData()).get("strikes") ?? "").trim();
	if (!text) return fail(400, { strikeError: "Paste at least one line." });
	const rows = parseCsvRows(text);
	const lines = rows.map((fields) => ({ fields, strike: parseLine(fields) }));

	// Look up only the people named. Emails live on the public view; member
	// status and account type live on users.
	const emails = [...new Set(lines.flatMap((line) => (line.strike ? [line.strike.email] : [])))];
	const quote = (value: string) => value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
	const idByEmail = new Map<string, string>();
	const currentMembers = new Set<string>();
	for (let index = 0; index < emails.length; index += 50) {
		const batch = emails.slice(index, index + 50);
		const people = (await locals.pb.collection("publicUsers").getFullList({
			filter: batch.map((email) => `email="${quote(email)}"`).join(" || "),
			fields: "id,email",
			requestKey: null
		})) as unknown as { id: string; email: string }[];
		for (const person of people) idByEmail.set(person.email.toLowerCase(), person.id);
		if (people.length) {
			// Advisors, test accounts and alumni can't get strikes.
			const members = await locals.pb.collection("users").getFullList({
				filter: `member=true && accountType="" && (${people.map((person) => `id="${person.id}"`).join(" || ")})`,
				fields: "id",
				requestKey: null
			});
			for (const member of members) currentMembers.add(member.id);
		}
	}

	const leftover: string[] = [];
	let added = 0;
	// One at a time, so each email shows the right running total.
	for (const { fields, strike } of lines) {
		const userId = strike ? idByEmail.get(strike.email) : undefined;
		if (!strike || !userId || !currentMembers.has(userId)) {
			leftover.push(toCsvRow(fields));
			continue;
		}
		try {
			await locals.pb
				.collection("strikes")
				.create(
					{ strikedUser: userId, weight: strike.weight, reason: strike.reason },
					{ requestKey: null }
				);
			added += strike.weight;
		} catch (createError) {
			console.error(createError);
			leftover.push(toCsvRow(fields));
		}
	}

	return { strikesAdded: added, strikeLeftover: leftover.join("\n") };
}
