// Alumni keep member = true so their history stays visible, but they can't
// sign up for events, tutor, check in, or appear on the leaderboard.
type MaybeUser = { member?: boolean; accountType?: string } | null | undefined;

export function isAlumni(user: MaybeUser): boolean {
	return user?.accountType === "alumni";
}

/** A current ARISTA member: has member access and hasn't graduated. */
export function isActiveMember(user: MaybeUser): boolean {
	return Boolean(user?.member) && !isAlumni(user);
}
