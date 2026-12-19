import { error, fail, type RequestEvent } from "@sveltejs/kit";
import { canAccess, isAdmin } from "$lib/adminAccess";
import type { RecievedUser } from "$lib/db_types";

// Admins can flag a session for review (or clear the flag) by hand, on top of
// the automatic duration warnings.
export const tutoringReviewActions = {
	set_flag: async ({ locals, request }: RequestEvent) => {
		const user = locals.user as RecievedUser | undefined;
		if (!user || !canAccess(user, "tutoring")) {
			error(403, "You don't have access to tutoring review.");
		}
		const form = await request.formData();
		const id = String(form.get("id") ?? "");
		const flagged = form.get("flagged") === "true";
		const reason = String(form.get("reason") ?? "")
			.trim()
			.slice(0, 256);
		if (!id) return fail(400, { flagError: "Missing session." });
		if (flagged && !reason)
			return fail(400, { flagError: "Add a reason for the flag.", flagId: id });
		try {
			await locals.pb.collection("tutoringSessions").update(id, {
				durationWarning: flagged,
				durationWarningReason: flagged ? reason : "",
				flaggedBy: flagged ? user.id : "",
				flaggedAt: flagged ? new Date().toISOString() : ""
			});
		} catch (updateError) {
			console.error(updateError);
			return fail(400, { flagError: "Couldn't update the flag. Try again.", flagId: id });
		}
		return { flagUpdated: id };
	},
	// Final step (admins only): removes the session's tutoring credits (done by a server hook)
	// and keeps a permanent record of the decision.
	mark_fraud: async ({ locals, request }: RequestEvent) => {
		const user = locals.user as RecievedUser | undefined;
		if (!user || !isAdmin(user)) {
			error(403, "Only admins can mark a session fraudulent.");
		}
		const id = String((await request.formData()).get("id") ?? "");
		if (!id) return fail(400, { fraudError: "Missing session.", fraudId: id });
		try {
			await locals.pb
				.collection("tutoringSessions")
				.update(id, { fraud: true }, { requestKey: null });
		} catch (updateError) {
			console.error(updateError);
			return fail(400, {
				fraudError: "Couldn't mark the session fraudulent. Try again.",
				fraudId: id
			});
		}
		return { fraudMarked: id };
	},
	// Admins only: closes a session the tutee never logged and credits the tutor.
	// The server gives at most one credit per session, so it can't double-credit.
	close_session: async ({ locals, request }: RequestEvent) => {
		const user = locals.user as RecievedUser | undefined;
		if (!user || !isAdmin(user)) {
			error(403, "Only admins can close a session by hand.");
		}
		const form = await request.formData();
		const id = String(form.get("id") ?? "");
		const hours = Number(form.get("hours"));
		const note = String(form.get("note") ?? "")
			.trim()
			.slice(0, 256);
		if (!id) return fail(400, { closeError: "Missing session.", closeId: id });
		if (!Number.isFinite(hours) || hours < 0 || hours > 10) {
			return fail(400, { closeError: "Credits must be between 0 and 10.", closeId: id });
		}
		if (!note) return fail(400, { closeError: "Add a reason for closing it.", closeId: id });
		try {
			await locals.pb.send(`/api/arista/tutoring-sessions/${encodeURIComponent(id)}/close`, {
				method: "POST",
				body: { hours, note },
				requestKey: null
			});
		} catch (closeError) {
			const message = (closeError as { response?: { message?: string } }).response?.message;
			return fail(400, {
				closeError: message || "Couldn't close the session. Try again.",
				closeId: id
			});
		}
		return { sessionClosed: id };
	},
	// Admins only: clears the fraud mark and gives the removed credits back.
	undo_fraud: async ({ locals, request }: RequestEvent) => {
		const user = locals.user as RecievedUser | undefined;
		if (!user || !isAdmin(user)) {
			error(403, "Only admins can undo a fraud mark.");
		}
		const id = String((await request.formData()).get("id") ?? "");
		if (!id) return fail(400, { fraudError: "Missing session.", fraudId: id });
		try {
			await locals.pb
				.collection("tutoringSessions")
				.update(id, { fraud: false }, { requestKey: null });
		} catch (updateError) {
			console.error(updateError);
			return fail(400, { fraudError: "Couldn't undo the fraud mark. Try again.", fraudId: id });
		}
		return { fraudUndone: id };
	}
} satisfies Record<string, (event: RequestEvent) => unknown>;
