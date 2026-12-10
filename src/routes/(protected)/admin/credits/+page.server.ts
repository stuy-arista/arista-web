import { error, fail } from "@sveltejs/kit";
import { z } from "zod";
import { canAccess } from "$lib/adminAccess";
import { newYorkDayBoundary } from "$lib/semesterDates";
import { isOnCommittee } from "$lib/isOnCommittee";
import { REQUIREMENT_GROUPS } from "$lib/committees";
import { schoolYearEnd } from "$lib/schoolYear";
import type {
	RecievedCreditRequirement,
	RecievedCreditSemester,
	RecievedUser
} from "$lib/db_types";

const ActiveCreditSemesterSchema = z.object({ semester: z.string().min(1) });
const CreateCreditSemesterSchema = z.object({
	name: z.string().trim().min(3).max(64),
	rolloverFrom: z.string().optional(),
	rolloverPercent: z.coerce.number().min(0).max(100).default(100),
	startsOn: z.string().trim().default(""),
	endsOn: z.string().trim().default("")
});
const SemesterDatesSchema = z.object({
	semester: z.string().min(1),
	startsOn: z.string().trim().default(""),
	endsOn: z.string().trim().default("")
});

// Date inputs ("2027-01-31") → stored moments: the start of the first day and
// the last instant of the final day, New York time. Blank stays blank.
function semesterDates(startsOn: string, endsOn: string) {
	const startsAt = startsOn ? newYorkDayBoundary(startsOn, "start") : "";
	const endsAt = endsOn ? newYorkDayBoundary(endsOn, "end") : "";
	if (startsAt === null || endsAt === null) return { error: "Enter dates like 2027-01-31." };
	if (startsAt && endsAt && endsAt < startsAt)
		return { error: "The end date has to be on or after the start date." };
	return { startsAt, endsAt };
}
const CreditRequirementSchema = z.object({
	semester: z.string().min(1),
	graduationYear: z.coerce.number().int().min(2023).max(2999),
	committee: z.enum(REQUIREMENT_GROUPS),
	eventCredits: z.coerce.number().min(0),
	tutoringCredits: z.coerce.number().min(0),
	otherCredits: z.coerce.number().min(0)
});

function assertCreditAdmin(user: RecievedUser | undefined) {
	if (!user || !canAccess(user, "credits")) {
		error(403, "You don't have access to do that.");
	}
}

function semesterKeyFromName(name: string): string | undefined {
	const normalized = name.trim().toLowerCase().replace(/['’]/g, "");
	const match = normalized.match(/^(fall|spring)\s+(\d{2}|\d{4})$/);
	if (!match) return undefined;
	return `${match[1]}${match[2].length === 2 ? `20${match[2]}` : match[2]}`;
}

export const actions = {
	set_active_credit_semester: async ({ request, locals }) => {
		assertCreditAdmin(locals.user as RecievedUser | undefined);
		const parsed = ActiveCreditSemesterSchema.safeParse(
			Object.fromEntries(await request.formData())
		);
		if (!parsed.success) return fail(400, { semesterError: "Choose a valid credit semester." });

		const semesters = (await locals.pb
			.collection("creditSemesters")
			.getFullList({ requestKey: null })) as unknown as RecievedCreditSemester[];
		if (!semesters.some((semester) => semester.id === parsed.data.semester)) {
			return fail(404, { semesterError: "That credit semester no longer exists." });
		}
		// One write: the creditSemesterSingleActive hook turns every other semester off
		// in the same request, so there is no half-switched state.
		await locals.pb.collection("creditSemesters").update(parsed.data.semester, { active: true });
		return { semesterUpdated: true };
	},
	set_semester_dates: async ({ request, locals }) => {
		assertCreditAdmin(locals.user as RecievedUser | undefined);
		const parsed = SemesterDatesSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { datesError: "Choose a semester and enter dates." });
		const dates = semesterDates(parsed.data.startsOn, parsed.data.endsOn);
		if ("error" in dates)
			return fail(400, { datesError: dates.error, datesFor: parsed.data.semester });
		try {
			await locals.pb.collection("creditSemesters").update(parsed.data.semester, dates);
		} catch (updateError) {
			console.error(updateError);
			return fail(400, {
				datesError: "Couldn't save those dates. Try again.",
				datesFor: parsed.data.semester
			});
		}
		return { datesSaved: parsed.data.semester };
	},
	// End of school year: the graduating class becomes alumni. They leave member
	// lists and lose committee/admin access; their credits and history stay.
	graduate_class: async ({ request, locals }) => {
		if (!locals.user || !isOnCommittee(locals.user as RecievedUser, "admin")) {
			return fail(403, { graduateError: "Only admins can mark a class as alumni." });
		}
		const year = Number((await request.formData()).get("graduationYear"));
		const allowed = [schoolYearEnd() - 1, schoolYearEnd()];
		if (!allowed.includes(year)) {
			return fail(400, { graduateError: "Choose this year's or last year's graduating class." });
		}
		const graduates = await locals.pb.collection("users").getFullList({
			filter: `member=true && accountType="" && graduationYear=${year}`,
			fields: "id",
			requestKey: null
		});
		let failed = 0;
		for (const graduate of graduates) {
			try {
				await locals.pb
					.collection("users")
					.update(
						graduate.id,
						{ accountType: "alumni", committees: [], adminSections: [], bigSib: false },
						{ requestKey: null }
					);
			} catch (updateError) {
				console.error(updateError);
				failed++;
			}
		}
		if (failed) {
			return fail(500, {
				graduateError: `${failed} of ${graduates.length} couldn't be updated. Run it again to finish.`
			});
		}
		return { graduated: graduates.length, graduatedYear: year };
	},
	create_credit_semester: async ({ request, locals }) => {
		assertCreditAdmin(locals.user as RecievedUser | undefined);
		const parsed = CreateCreditSemesterSchema.safeParse(
			Object.fromEntries(await request.formData())
		);
		if (!parsed.success)
			return fail(400, {
				semesterError: parsed.error.issues[0]?.message ?? "Invalid semester details."
			});
		const key = semesterKeyFromName(parsed.data.name);
		if (!key) return fail(400, { semesterError: "Use a name such as Fall 2027 or Spring '27." });
		const dates = semesterDates(parsed.data.startsOn, parsed.data.endsOn);
		if ("error" in dates) return fail(400, { semesterError: dates.error });

		const semesters = (await locals.pb
			.collection("creditSemesters")
			.getFullList({ requestKey: null })) as unknown as RecievedCreditSemester[];
		if (semesters.some((semester) => semester.key === key))
			return fail(400, { semesterError: `${parsed.data.name} already exists.` });

		const semester = await locals.pb.collection("creditSemesters").create({
			name: parsed.data.name,
			key,
			...(parsed.data.rolloverFrom ? { rolloverFrom: parsed.data.rolloverFrom } : {}),
			rolloverPercent: parsed.data.rolloverPercent / 100,
			startsAt: dates.startsAt,
			endsAt: dates.endsAt,
			active: false
		});
		if (parsed.data.rolloverFrom) {
			const sourceRequirements = await locals.pb.collection("creditRequirements").getFullList({
				filter: `semester="${parsed.data.rolloverFrom}"`,
				requestKey: null
			});
			// If any copy fails, remove the half-made semester so the admin can simply retry.
			const copied: string[] = [];
			try {
				for (const requirement of sourceRequirements) {
					const created = await locals.pb.collection("creditRequirements").create({
						semester: semester.id,
						graduationYear: requirement.graduationYear,
						committee: requirement.committee,
						eventCredits: requirement.eventCredits,
						tutoringCredits: requirement.tutoringCredits,
						otherCredits: requirement.otherCredits
					});
					copied.push(created.id);
				}
			} catch {
				for (const id of copied)
					await locals.pb
						.collection("creditRequirements")
						.delete(id)
						.catch(() => undefined);
				await locals.pb
					.collection("creditSemesters")
					.delete(semester.id)
					.catch(() => undefined);
				return fail(500, {
					semesterError: `${parsed.data.name} couldn't be set up. Nothing was saved, so try again.`
				});
			}
		}
		return { createdSemester: semester };
	},
	save_credit_requirement: async ({ request, locals }) => {
		assertCreditAdmin(locals.user as RecievedUser | undefined);
		const parsed = CreditRequirementSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success)
			return fail(400, {
				requirementError: parsed.error.issues[0]?.message ?? "Enter valid requirement values."
			});

		const semesters = (await locals.pb
			.collection("creditSemesters")
			.getFullList({ requestKey: null })) as unknown as RecievedCreditSemester[];
		if (!semesters.some((semester) => semester.id === parsed.data.semester))
			return fail(404, { requirementError: "Choose an existing semester." });
		const existing = (await locals.pb.collection("creditRequirements").getFullList({
			filter: `semester="${parsed.data.semester}" && graduationYear=${parsed.data.graduationYear} && committee="${parsed.data.committee}"`,
			requestKey: null
		})) as unknown as RecievedCreditRequirement[];
		const payload = parsed.data;
		if (existing[0])
			await locals.pb.collection("creditRequirements").update(existing[0].id, payload);
		else await locals.pb.collection("creditRequirements").create(payload);
		return { requirementSaved: true };
	}
};
