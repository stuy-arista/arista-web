// The one copy of ARISTA's credit rules: what a member needs, what they've
// earned, and how rollover works. The website imports this file, and
// `npm run build:hooks` compiles it to local_pb/pb_hooks/creditRules.js for
// the server's emails. Change rules here, then run that script and deploy the
// hook, so the site and emails always agree.
//
// Only imports other dependency-free files: this has to run inside PocketBase
// too. Inputs are plain data.

import { REQUIREMENT_COMMITTEES } from "./committees.ts";

export type CreditType = "event" | "tutoring" | "other";
export const CREDIT_TYPES: CreditType[] = ["event", "tutoring", "other"];

export type RuleCredit = { type: string; credits: number; semester?: string };
export type RuleRequirement = {
	semester: string;
	graduationYear: number;
	committee: string;
	eventCredits: number;
	tutoringCredits: number;
	otherCredits: number;
};
export type RuleSemester = { id: string; rolloverFrom?: string; rolloverPercent: number };
export type RuleUser = {
	graduationYear: number;
	committees?: string[];
	creditChoice?: boolean;
};

export { REQUIREMENT_COMMITTEES };

// Adding decimals like 2 + 4.4 + 0.9 gives 7.300000000000001 in floating
// point, so credit totals are rounded to the hundredths place.
export function roundCredits(value: number): number {
	return Math.round(value * 100) / 100;
}

/** The requirement row's committee for a member: their first listed committee, or general. */
export function requirementCommittee(committees: string[] | undefined): string {
	const list = committees ?? [];
	for (const committee of REQUIREMENT_COMMITTEES) {
		if (list.indexOf(committee) !== -1) return committee;
	}
	return "general";
}

/**
 * Credits of one type a member needs in a semester, or null when no
 * requirement row covers their class. Credit focus ("more tutoring") swaps
 * the event and tutoring numbers.
 */
export function requiredCredits(
	user: RuleUser,
	type: CreditType,
	requirements: RuleRequirement[],
	semesterId: string
): number | null {
	const rows = requirements.filter(
		(row) => row.semester === semesterId && row.graduationYear === user.graduationYear
	);
	const committee = requirementCommittee(user.committees);
	const row =
		rows.find((entry) => entry.committee === committee) ??
		rows.find((entry) => entry.committee === "general");
	if (!row) return null;
	let key: CreditType = type;
	if (user.creditChoice === true && type === "event") key = "tutoring";
	else if (user.creditChoice === true && type === "tutoring") key = "event";
	return row[`${key}Credits` as const];
}

/** Credits of one type earned, optionally only in one semester. */
export function earnedCredits(
	credits: RuleCredit[],
	type: CreditType,
	semesterId?: string
): number {
	let total = 0;
	for (const credit of credits) {
		if (credit.type !== type) continue;
		if (semesterId !== undefined && credit.semester !== semesterId) continue;
		total += credit.credits;
	}
	return roundCredits(total);
}

export type CategoryProgress = {
	type: CreditType;
	earned: number;
	rollover: number;
	/** Null when no requirement row covers this member's class. */
	required: number | null;
};

/**
 * A member's standing in one semester for each credit type: credits earned
 * there, plus rollover (the surplus over last semester's requirement, times
 * the semester's rollover percent).
 */
export function semesterProgress(
	credits: RuleCredit[],
	user: RuleUser,
	semester: RuleSemester,
	semesters: RuleSemester[],
	requirements: RuleRequirement[]
): CategoryProgress[] {
	const previous = semester.rolloverFrom
		? semesters.find((entry) => entry.id === semester.rolloverFrom)
		: undefined;
	return CREDIT_TYPES.map((type) => {
		let rollover = 0;
		if (previous) {
			const previousNeeded = requiredCredits(user, type, requirements, previous.id) ?? 0;
			const surplus = earnedCredits(credits, type, previous.id) - previousNeeded;
			rollover = roundCredits(Math.max(0, surplus) * semester.rolloverPercent);
		}
		return {
			type,
			earned: earnedCredits(credits, type, semester.id),
			rollover,
			required: requiredCredits(user, type, requirements, semester.id)
		};
	});
}
