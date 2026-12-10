import type { PageServerLoad } from "./$types";
import type { RecievedCreditRequirement, RecievedCreditSemester } from "$lib/db_types";

// The FAQ's requirements table comes from the current semester's general
// requirements, so it never drifts from what members actually need.
// Only members see that FAQ, and reading requirements needs a signed-in user.
export const load = (async ({ locals }) => {
	if (!locals.user?.member) return { creditTable: null };
	try {
		const semester = (await locals.pb
			.collection("creditSemesters")
			.getFirstListItem("active=true", {
				fields: "id,name,endsAt",
				requestKey: null
			})) as unknown as Pick<RecievedCreditSemester, "id" | "name" | "endsAt">;
		const requirements = (await locals.pb.collection("creditRequirements").getFullList({
			filter: `semester="${semester.id}" && committee="general"`,
			sort: "graduationYear",
			fields: "graduationYear,eventCredits,tutoringCredits,otherCredits",
			requestKey: null
		})) as unknown as Pick<
			RecievedCreditRequirement,
			"graduationYear" | "eventCredits" | "tutoringCredits" | "otherCredits"
		>[];
		return {
			creditTable: {
				semesterName: semester.name,
				semesterEndsAt: semester.endsAt ?? "",
				requirements
			}
		};
	} catch (loadError) {
		console.error(loadError);
		return { creditTable: null };
	}
}) satisfies PageServerLoad;
