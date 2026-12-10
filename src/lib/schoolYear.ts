// The school year runs July through June. "Class of" years for current
// students run from this year's seniors to this year's freshmen.

/** The calendar year the current school year ends in (June). */
export function schoolYearEnd(now = new Date()) {
	return now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
}

/** Graduation years of current students, seniors first. */
export function currentClassYears(now = new Date()) {
	const end = schoolYearEnd(now);
	return [end, end + 1, end + 2, end + 3];
}

/**
 * Graduation years accepted at sign-up: current students plus one year of
 * slack either way, so a senior signing up just after the July switch or an
 * incoming freshman signing up early still gets in.
 */
export function signupClassYears(now = new Date()) {
	const years = currentClassYears(now);
	return [years[0] - 1, ...years, years[3] + 1];
}
