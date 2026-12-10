import { error, type RequestEvent } from "@sveltejs/kit";
import { createPlannedCredits, type CreditChoice } from "$lib/server/planCredit";
import { chosenCreditSemester } from "$lib/creditSemesters";
import { canAccess } from "$lib/adminAccess";
import { fail, superValidate } from "sveltekit-superforms";
import { zod4 as zod } from "sveltekit-superforms/adapters";
import { z } from "zod";
import type { RecievedCreditSemester, RecievedUser } from "$lib/db_types";

export const MassCreditorSchema = z.object({
	csv_string: z.string(),
	semester: z.string().default("")
});

export function parseCsvRows(input: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = "";
	let inQuotes = false;

	for (let index = 0; index < input.length; index += 1) {
		const character = input[index];
		if (character === '"') {
			if (inQuotes && input[index + 1] === '"') {
				field += '"';
				index += 1;
			} else {
				inQuotes = !inQuotes;
			}
			continue;
		}
		if (character === "," && !inQuotes) {
			row.push(field.trim());
			field = "";
			continue;
		}
		if ((character === "\n" || character === "\r") && !inQuotes) {
			if (character === "\r" && input[index + 1] === "\n") index += 1;
			row.push(field.trim());
			if (row.some(Boolean)) rows.push(row);
			row = [];
			field = "";
			continue;
		}
		field += character;
	}

	row.push(field.trim());
	if (row.some(Boolean)) rows.push(row);
	return rows;
}

export function toCsvRow(fields: string[]) {
	return fields.map((field) => `"${field.replaceAll('"', '""')}"`).join(",");
}

// Bulk lines use dashes for the split choices: other-event, other-tutoring.
const BULK_TYPES = ["event", "tutoring", "other", "other-event", "other-tutoring"] as const;

function isLineValid(fields: string[]): boolean {
	// email, credit_num, credit_type, manual_explanation
	if (fields.length !== 4) return false;
	const [email, credit_num, credit_type, manual_explanation] = fields;

	if (!email) return false;
	// Same limits as crediting one person: 0.01 to 100, at most two decimals.
	if (!/^\d+(\.\d{1,2})?$/.test(credit_num)) return false;
	const amount = Number(credit_num);
	if (!(amount > 0 && amount <= 100)) return false;
	if (!(BULK_TYPES as readonly string[]).includes(credit_type)) {
		return false;
	}
	// manual explanation can be anything but min 3 chars
	if (manual_explanation.length <= 3) {
		return false;
	}
	return true;
}

// Bulk crediting from pasted lines (the Crediting tab).
export async function massCredit({ request, locals }: RequestEvent) {
	if (!locals.user) {
		error(401, "User not logged in.");
	}

	if (!canAccess(locals.user as RecievedUser, "crediting")) {
		error(401, "You don't have access to crediting.");
	}

	const form = await superValidate(request, zod(MassCreditorSchema));
	if (!form.valid) {
		return fail(400, { form });
	}

	const rows = parseCsvRows(form.data.csv_string.trim());

	// Look up only the people named in the pasted lines. Emails live on the
	// public view; membership lives on users.
	const emails = [
		...new Set(rows.filter(isLineValid).map(([email]) => email.trim().toLowerCase()))
	];
	const quote = (value: string) => value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
	const idByEmail = new Map<string, string>();
	const memberIds = new Set<string>();
	for (let index = 0; index < emails.length; index += 50) {
		const batch = emails.slice(index, index + 50);
		const people = (await locals.pb.collection("publicUsers").getFullList({
			filter: batch.map((email) => `email="${quote(email)}"`).join(" || "),
			fields: "id,email",
			requestKey: null
		})) as unknown as { id: string; email: string }[];
		for (const person of people) idByEmail.set(person.email.toLowerCase(), person.id);
		if (people.length) {
			const members = await locals.pb.collection("users").getFullList({
				filter: `member=true && (${people.map((person) => `id="${person.id}"`).join(" || ")})`,
				fields: "id",
				requestKey: null
			});
			for (const member of members) memberIds.add(member.id);
		}
	}
	let creditSemester: RecievedCreditSemester;
	try {
		creditSemester = await chosenCreditSemester(locals.pb, form.data.semester);
	} catch {
		return fail(400, { form, massCreditError: "Choose a term that exists." });
	}

	const invalid_lines: string[] = [];
	const pending: { fields: string[]; request: Promise<unknown> }[] = [];
	let sequential: Promise<unknown> = Promise.resolve();

	for (const fields of rows) {
		const [email, credit_num, credit_type, manual_explanation] = fields;
		const userId = isLineValid(fields) ? idByEmail.get(email.trim().toLowerCase()) : undefined;
		// Bad format, unknown email, or not a member: hand the line back to fix.
		if (!userId || !memberIds.has(userId)) {
			invalid_lines.push(toCsvRow(fields));
			continue;
		}
		const choice = credit_type.replace("-", "_then_") as CreditChoice;
		// Split lines need the person's current totals, so they run one at a time.
		const run = () =>
			createPlannedCredits(
				locals.pb,
				userId,
				Number(credit_num),
				choice,
				manual_explanation,
				creditSemester.id
			);
		pending.push({
			fields,
			request: choice.includes("_then_") ? (sequential = sequential.then(run, run)) : run()
		});
	}

	// Lines that fail to save also go back into the box instead of vanishing.
	const results = await Promise.allSettled(pending.map((entry) => entry.request));
	results.forEach((result, index) => {
		if (result.status === "rejected") {
			console.error(result.reason);
			invalid_lines.push(toCsvRow(pending[index].fields));
		}
	});

	form.data.csv_string = invalid_lines.join("\n");

	return { mass_credit_form: form };
}
