import type {
	ExpandedCredit,
	RecievedCredit,
	RecievedCreditRequirement,
	RecievedCreditSemester,
	RecievedUser
} from "$lib/db_types";
import { roundCredits } from "$lib/calculateCredits";
import { semesterProgress } from "$lib/creditRules";
import { semesterForDate } from "$lib/semesterDates";

export const creditCategories = ["event", "tutoring", "other"] as const;
export type CreditCategory = (typeof creditCategories)[number];

export type SemesterCreditCategorySummary = {
	type: CreditCategory;
	earned: number;
	rollover: number;
	required: number;
};

export function creditSummaryForSemester(
	credits: Array<RecievedCredit | ExpandedCredit>,
	user: RecievedUser,
	semester: RecievedCreditSemester,
	previousSemester?: RecievedCreditSemester,
	requirements?: RecievedCreditRequirement[]
): SemesterCreditCategorySummary[] {
	// Rollover comes from the semester's own rolloverFrom, which is how every
	// caller picks previousSemester.
	const semesters = previousSemester ? [semester, previousSemester] : [semester];
	return semesterProgress(credits, user, semester, semesters, requirements ?? []).map(
		(category) => ({ ...category, required: category.required ?? 0 })
	);
}

export type SemesterCreditTotals = Record<CreditCategory, { have: number; required: number }>;

// One semester's totals, rollover included: the same numbers a member sees on
// their dashboard for that semester.
export function semesterCreditTotals(
	credits: Array<RecievedCredit | ExpandedCredit>,
	user: RecievedUser,
	semesters: RecievedCreditSemester[],
	semesterId: string | undefined,
	requirements?: RecievedCreditRequirement[]
): SemesterCreditTotals {
	const semester = semesters.find((entry) => entry.id === semesterId);
	const previous = semester?.rolloverFrom
		? semesters.find((entry) => entry.id === semester.rolloverFrom)
		: undefined;
	const summary =
		semester && user.member
			? creditSummaryForSemester(credits, user, semester, previous, requirements)
			: creditCategories.map((type) => ({ type, earned: 0, rollover: 0, required: 0 }));
	return Object.fromEntries(
		summary.map((category) => [
			category.type,
			{ have: roundCredits(category.earned + category.rollover), required: category.required }
		])
	) as SemesterCreditTotals;
}

// The active semester's totals. Admin views and exports use this so they
// agree with the member's dashboard.
export function activeSemesterCreditTotals(
	credits: Array<RecievedCredit | ExpandedCredit>,
	user: RecievedUser,
	semesters: RecievedCreditSemester[],
	requirements?: RecievedCreditRequirement[]
): SemesterCreditTotals {
	const active = semesters.find((semester) => semester.active);
	return semesterCreditTotals(credits, user, semesters, active?.id, requirements);
}

export async function getActiveCreditSemester(pb: {
	collection: (name: string) => {
		getFirstListItem: (filter: string, options?: object) => Promise<unknown>;
	};
}): Promise<RecievedCreditSemester> {
	return (await pb.collection("creditSemesters").getFirstListItem("active=true", {
		sort: "key",
		requestKey: null
	})) as RecievedCreditSemester;
}

// The semester a crediting form picked: the "semester" field when it names a
// real semester. Otherwise the semester covering `when` (default now), or the
// active one. Throws if a picked id doesn't exist.
export async function chosenCreditSemester(
	pb: {
		collection: (name: string) => {
			getOne: (id: string, options?: object) => Promise<unknown>;
			getFullList: (options?: object) => Promise<unknown[]>;
		};
	},
	value: unknown,
	when: string | Date = new Date()
): Promise<RecievedCreditSemester> {
	const id = typeof value === "string" ? value.trim() : "";
	if (id) {
		return (await pb
			.collection("creditSemesters")
			.getOne(id, { requestKey: null })) as RecievedCreditSemester;
	}
	const semesters = (await pb
		.collection("creditSemesters")
		.getFullList({ requestKey: null })) as RecievedCreditSemester[];
	const semester = semesterForDate(semesters, when);
	if (!semester) throw new Error("No credit semester is set up.");
	return semester;
}
