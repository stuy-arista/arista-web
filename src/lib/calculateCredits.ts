import type {
	RecievedCredit,
	ExpandedCredit,
	RecievedCreditRequirement,
	RecievedEvent,
	RecievedUser
} from "$lib/db_types";
import { earnedCredits, requiredCredits, roundCredits } from "$lib/creditRules";

// The rules themselves live in creditRules.ts, shared with the server's emails.
export { roundCredits };

export function calculateCredits(
	credits: RecievedCredit[] | ExpandedCredit[] | undefined,
	type: RecievedCredit["type"]
): number {
	return earnedCredits(credits ?? [], type);
}

/**
 * Credits of one type a member needs in a semester. 0 when no requirement row
 * covers their class: set requirements for every class on the Credits &
 * semesters page.
 */
export function calculateRequiredCredits(
	user:
		| RecievedUser
		| { member?: boolean; graduationYear: number; committees?: string[]; creditChoice?: boolean },
	type: RecievedCredit["type"],
	requirements: RecievedCreditRequirement[] | undefined,
	semesterId: string | undefined
): number {
	if (!user.member) {
		throw new Error("Cannot calculate required credits for a user who is not an ARISTA member.");
	}
	if (!semesterId) return 0;
	return requiredCredits(user, type, requirements ?? [], semesterId) ?? 0;
}

export function calculateEventCredits(event: RecievedEvent): number {
	const end_time = new Date(event.end_time.valueOf());
	const start_time = new Date(event.start_time.valueOf());
	end_time.setSeconds(0); // prevent issues with old events having non zero seconds
	start_time.setSeconds(0); // prevent issues with old events having non zero seconds

	const diff_in_ms = Number(end_time) - Number(start_time);
	const half_hours = Math.floor(diff_in_ms / 1000 / 60 / 30);
	const credits = (half_hours / 2) * event.multiplier; // halves are possible here
	return credits;
}
