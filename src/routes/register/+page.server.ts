import { fail, redirect } from "@sveltejs/kit";
import type { Actions } from "./$types";
import { setError, superValidate } from "sveltekit-superforms";
import { z } from "zod";
import { zod4 as zod } from "sveltekit-superforms/adapters";
import { UserSchema, type RecievedUser } from "$lib/db_types";
import handleError from "$lib/handleError";
import { signupClassYears } from "$lib/schoolYear";
import { getSafeRedirectTarget } from "$lib/safeRedirect";

const RegisterPageSchema = UserSchema.merge(
	z.object({
		// Current students' class years, give or take one: no made-up years.
		graduationYear: z
			.number({ message: "Enter your graduation year." })
			.int()
			.refine((year) => signupClassYears().includes(year), {
				error: () =>
					`Enter your graduation year, from ${signupClassYears()[0]} to ${signupClassYears().at(-1)}.`
			})
			.default("" as unknown as number),
		osis: z
			.number({ message: "Enter your 9-digit OSIS number." })
			.int("Enter your 9-digit OSIS number.")
			.min(100000000, "OSIS numbers are 9 digits.")
			.max(999999999, "OSIS numbers are 9 digits.")
			.default("" as unknown as number),
		homeroom: z
			.string()
			.trim()
			.toUpperCase()
			.regex(/^[0-9][A-Z]{2}$/, "Enter your homeroom as a number and two letters, like 5JA."),
		preferredName: z
			.string()
			.trim()
			.max(32, "Keep your preferred name under 32 characters.")
			.optional(),
		password: z.string().min(8, "Use at least 8 characters.").max(64),
		passwordConfirm: z.string().min(8, "Use at least 8 characters.").max(64)
	})
)
	.omit({ committees: true })
	.refine((data) => data.password === data.passwordConfirm, {
		message: "Passwords don't match.",
		path: ["passwordConfirm"]
	});

// Turns PocketBase's reason for rejecting a field into plain words.
function fieldMessage(detail: { code?: string; message?: string }) {
	switch (detail.code) {
		case "validation_min_text_constraint":
			return (
				detail.message?.replace(
					/^Must be at least (\d+) character\(s\)\.?$/,
					"Use at least $1 characters."
				) ?? "This is too short."
			);
		case "validation_max_text_constraint":
			return "This is too long.";
		case "validation_required":
			return "Fill this in.";
		case "validation_not_unique":
			return "Someone already signed up with this.";
		case "validation_is_email":
		case "validation_invalid_email":
			return "Enter a valid email address.";
		default:
			return detail.message || "This wasn't accepted. Check it and try again.";
	}
}

// The fields the sign-up form shows, so a rejected one can be marked in place.
const FORM_FIELDS = [
	"name",
	"preferredName",
	"homeroom",
	"graduationYear",
	"osis",
	"email",
	"password",
	"passwordConfirm"
] as const;
type FormField = (typeof FORM_FIELDS)[number];
const isFormField = (field: string): field is FormField =>
	(FORM_FIELDS as readonly string[]).includes(field);

export const load = async ({ locals, request, url }) => {
	// Server API:
	const form = await superValidate(zod(RegisterPageSchema));

	if (locals.user) {
		// if logged in, redirect to home
		throw redirect(303, "/");
	}

	// Unless you throw, always return { form } in load and form actions.
	return { form };
};

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		// Accept OSIS numbers typed with spaces, dashes, or full-width digits.
		const data = await request.formData();
		const osis = data.get("osis");
		if (typeof osis === "string") data.set("osis", osis.normalize("NFKC").replace(/\D/g, ""));
		const form = await superValidate(data, zod(RegisterPageSchema));
		// Convenient validation check:
		if (!form.valid) {
			// Again, return { form } and things will just work.
			return fail(400, { form });
		}

		form.data.member = false; // New sign-ups begin as tutees.

		try {
			await locals.pb.collection<RecievedUser>("users").create(form.data);
		} catch (error: unknown) {
			const data = (
				error as { response?: { data?: Record<string, { code?: string; message?: string }> } }
			)?.response?.data;
			const message = (error as { response?: { message?: string } })?.response?.message ?? "";
			if (data?.email?.code === "validation_not_unique" || /already exists/i.test(message)) {
				return handleError("An account with that email already exists. Try signing in.", form);
			}
			// Put each rejected detail under its own field so the student can see what to fix.
			const fields = Object.entries(data ?? {}).filter(([field]) => isFormField(field));
			if (fields.length > 0) {
				for (const [field, detail] of fields) {
					setError(form, field as FormField, fieldMessage(detail));
				}
				return handleError("Fix the highlighted field and try again.", form);
			}
			if (data && Object.keys(data).length > 0) {
				return handleError("Some details weren't accepted. Check the form and try again.", form);
			}
			return handleError("We couldn't create your account right now. Try again in a minute.", form);
		}
		try {
			await locals.pb.collection("users").authWithPassword(form.data.email, form.data.password);
		} catch {
			// The account exists now, so send them to sign in rather than signing up again.
			throw redirect(
				303,
				"/login?message=" + encodeURIComponent("Your account was created. Sign in to continue.")
			);
		}
		const redirectTo = url.searchParams.get("redirectTo");
		throw redirect(303, getSafeRedirectTarget(redirectTo, url.origin));
	}
};
