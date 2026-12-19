import { officerName } from "$lib/displayName";
import { error } from "@sveltejs/kit";
import { canAccess, isAdmin } from "$lib/adminAccess";
import type {
	ExpandedTutoringSession,
	RecievedCredit,
	RecievedPublicUserData,
	RecievedTutoringMessage,
	RecievedUser
} from "$lib/db_types";
import { tutoringReviewActions } from "$lib/server/tutoringReview";
import type { Actions, PageServerLoad } from "./$types";

export const load = (async ({ locals, params }) => {
	const user = locals.user as RecievedUser | undefined;
	if (!user || !canAccess(user, "tutoring")) {
		error(403, "You don't have access to tutoring review.");
	}

	let session: ExpandedTutoringSession;
	try {
		session = structuredClone(
			await locals.pb.collection("tutoringSessions").getOne(params.id, {
				expand: "tutoringRequest",
				requestKey: null
			})
		) as unknown as ExpandedTutoringSession;
	} catch {
		error(404, "This tutoring session could not be found.");
	}

	const [people, messages, credits] = await Promise.all([
		locals.pb.collection("publicUsers").getFullList({
			filter: [session.tutor, session.tutee, session.flaggedBy, session.fraudBy, session.closedBy]
				.filter(Boolean)
				.map((id) => `id="${id}"`)
				.join(" || "),
			fields: "id,name,preferredName,email",
			requestKey: null
		}) as unknown as Promise<RecievedPublicUserData[]>,
		locals.pb
			.collection("tutoringMessages")
			.getFullList({ filter: `session="${session.id}"`, sort: "sentAt,created", requestKey: null })
			.catch(() => []) as unknown as Promise<RecievedTutoringMessage[]>,
		locals.pb
			.collection("credits")
			.getFullList({ filter: `session="${session.id}"`, requestKey: null })
			.catch(() => []) as unknown as Promise<RecievedCredit[]>
	]);
	const person = (id: string) => people.find((entry) => entry.id === id);

	return {
		session,
		tutor: {
			id: session.tutor,
			name: officerName(person(session.tutor)) || "Unknown tutor",
			email: person(session.tutor)?.email ?? ""
		},
		tutee: {
			id: session.tutee,
			name: officerName(person(session.tutee)) || "Unknown tutee",
			email: person(session.tutee)?.email ?? ""
		},
		messages: messages.map((message) => ({
			id: message.id,
			sender: message.sender,
			body: message.body,
			sentAt: message.sentAt || message.created
		})),
		fraudByName: session.fraudBy ? (person(session.fraudBy)?.name ?? "") : "",
		closedByName: session.closedBy ? (person(session.closedBy)?.name ?? "") : "",
		flaggedByName: session.flaggedBy ? (person(session.flaggedBy)?.name ?? "") : "",
		creditedAmount: credits.reduce((sum, credit) => sum + credit.credits, 0),
		canViewPeople: canAccess(user, "people"),
		isAdmin: isAdmin(user)
	};
}) satisfies PageServerLoad;

export const actions: Actions = tutoringReviewActions;
