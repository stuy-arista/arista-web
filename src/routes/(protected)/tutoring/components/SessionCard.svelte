<script lang="ts">
	import { untrack } from "svelte";
	import type { SuperForm } from "sveltekit-superforms";

	import { enhance } from "$app/forms";
	import ErrorComponent from "$lib/components/ErrorComponent.svelte";
	import InputField from "$lib/components/InputField.svelte";
	import type { ExpandedTutoringSession } from "$lib/db_types";
	import { currentUser } from "$lib/pocketbase";
	import type { PageData } from "../$types";
	import { confirmBeforeSubmit, type EnhanceFactory } from "../helpers";
	import SessionChat from "./SessionChat.svelte";

	interface Props {
		tutoringSession: ExpandedTutoringSession;
		/** Shared by every session card, like the single form object it came from. */
		finishTutoringFormObj: SuperForm<PageData["finishTutoringSessionForm"]["data"]>;
		canceling: boolean;
		uploadingVerification: boolean;
		sendingMessage: boolean;
		cancelEnhance: EnhanceFactory;
		verificationEnhance: EnhanceFactory;
		messageEnhance: EnhanceFactory;
	}

	let {
		tutoringSession,
		finishTutoringFormObj,
		canceling,
		uploadingVerification,
		sendingMessage,
		cancelEnhance,
		verificationEnhance,
		messageEnhance
	}: Props = $props();

	const { errors: finishTutoringFormErrors } = untrack(() => finishTutoringFormObj);

	const req = $derived(tutoringSession.expand.tutoringRequest);
	const amTutee = $derived(tutoringSession.tutee === $currentUser?.id);
	const contact = $derived(amTutee ? tutoringSession.tutor_contact : tutoringSession.tutee_contact);
</script>

<article class="session panel">
	<div class="session__info">
		<div class="session__who">
			<span class="badge">{amTutee ? "Your tutor" : "Your tutee"}</span>
			<h2>{amTutee ? tutoringSession.tutor_name : tutoringSession.tutee_name}</h2>
			<a
				class="text-link"
				href="mailto:{amTutee ? tutoringSession.tutor_email : tutoringSession.tutee_email}"
				>{amTutee ? tutoringSession.tutor_email : tutoringSession.tutee_email}</a
			>
		</div>

		<div class="session__contact">
			<h3>Contact</h3>
			{#if contact}
				<p>{contact}</p>
			{:else}
				<p class="muted">They haven't added contact info yet. Use the chat or email.</p>
			{/if}
		</div>

		<dl class="session__facts">
			<div>
				<dt>Class</dt>
				<dd>{req.class}</dd>
			</div>
			<div>
				<dt>Subject</dt>
				<dd>{req.subject}</dd>
			</div>
			<div>
				<dt>Teacher</dt>
				<dd>{req.teacher}</dd>
			</div>
			<div>
				<dt>Free</dt>
				<dd>{req.general_time}</dd>
			</div>
			<div class="session__facts-wide">
				<dt>Topic</dt>
				<dd>{req.topic}</dd>
			</div>
		</dl>

		{#if tutoringSession.tuteeMarkedComplete}
			<p class="notice notice--warning">
				{amTutee ? "You logged" : "Your tutee logged"}
				{tutoringSession.durationInHours} hour{tutoringSession.durationInHours === 1 ? "" : "s"}.
				{amTutee
					? "The session closes once your tutor uploads a photo or screenshot."
					: "Upload a photo or screenshot from the session to close it out."}
			</p>
		{/if}

		{#if tutoringSession.verificationImage}
			<a
				class="text-link"
				href={"/tutoring/proof/" + tutoringSession.id}
				target="_blank"
				rel="noreferrer">View the uploaded proof</a
			>
		{/if}

		{#if amTutee}
			{#if !tutoringSession.tuteeMarkedComplete}
				<form
					method="POST"
					class="session__task"
					action={"?/finish_tutoring_session&id=" + tutoringSession.id}
					use:enhance
				>
					<h3>Done with your session?</h3>
					<ErrorComponent errors={$finishTutoringFormErrors} />
					<InputField
						form={finishTutoringFormObj}
						field="durationInHours"
						label="How long did you meet, in hours?"
						hint="For example 1, 1.25 or 1.5."
						placeholder="1"
						type="number"
						inputmode="decimal"
						step="any"
						min="0.1"
						max="10"
					/>
					<button type="submit" class="btn btn-primary">Log hours</button>
				</form>
			{/if}
		{:else}
			<form
				method="POST"
				enctype="multipart/form-data"
				class="session__task"
				action={"?/upload_tutoring_verification&id=" + tutoringSession.id}
				use:enhance={verificationEnhance(tutoringSession.id)}
			>
				<h3>Proof of session</h3>
				<label for={"proof-" + tutoringSession.id} class="field-label">
					Photo or screenshot from your session
				</label>
				<input
					id={"proof-" + tutoringSession.id}
					name="verificationImage"
					type="file"
					accept="image/*,.heic,.heif"
					class="file-input"
					required
				/>
				<button
					type="submit"
					class="btn btn-primary"
					disabled={uploadingVerification}
					aria-busy={uploadingVerification}
				>
					{uploadingVerification
						? "Uploading…"
						: tutoringSession.tuteeMarkedComplete
							? "Upload and close session"
							: "Upload proof"}
				</button>
			</form>
		{/if}

		<form
			class="session__cancel"
			method="POST"
			action={"?/cancel_tutoring_session&id=" + tutoringSession.id}
			use:enhance={cancelEnhance(tutoringSession.id)}
		>
			<button
				type="submit"
				class="btn btn-ghost btn-sm"
				disabled={canceling || tutoringSession.tuteeMarkedComplete}
				aria-busy={canceling}
				onclick={(event) =>
					confirmBeforeSubmit(event, {
						title: "Cancel this session?",
						body: amTutee
							? "Your tutor will be released and your request will be deleted. You can always ask again."
							: "Your request goes back into the open queue so another member can pick it up.",
						confirmLabel: "Cancel session",
						danger: true
					})}
			>
				{canceling ? "Canceling…" : "Cancel session"}
			</button>
		</form>
	</div>

	<SessionChat
		{tutoringSession}
		partnerName={amTutee ? tutoringSession.tutor_name : tutoringSession.tutee_name}
		sending={sendingMessage}
		{messageEnhance}
	/>
</article>

<style>
	.session {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(1.25rem, 3vw, 2.5rem);
		align-items: start;
	}
	.session__info {
		display: grid;
		gap: 1.25rem;
	}
	.session__who {
		display: grid;
		justify-items: start;
		gap: 0.35rem;
	}
	.session__who h2 {
		font-size: var(--text-xl);
	}
	.session__who .text-link {
		font-size: var(--text-sm);
		font-weight: 500;
	}
	.session__facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.85rem 1.25rem;
		margin: 0;
		padding: 1rem 0;
		border-block: 1px solid var(--line);
	}
	.session__facts-wide {
		grid-column: 1 / -1;
	}
	.session__facts dt {
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.session__facts dd {
		margin: 0.15rem 0 0;
		font-weight: 500;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.session__task {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
		padding: 1rem;
		border-radius: var(--radius-field);
		background: var(--surface-sunken);
	}
	.session__task > :global(.field) {
		width: 100%;
	}
	.session__task h3 {
		font-family: var(--font-text);
		font-size: var(--text-base);
		font-weight: 650;
		letter-spacing: 0;
	}
	.session__task .field-label {
		display: grid;
		gap: 0.2rem;
	}
	.file-input {
		width: 100%;
		font-size: var(--text-sm);
	}
	.file-input::file-selector-button {
		margin-right: 0.75rem;
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.session__cancel .btn {
		margin-left: -0.85rem;
		color: var(--danger);
	}
	.session__contact {
		padding: 0.85rem 1rem;
		border-radius: var(--radius-field);
		background: var(--wash);
	}
	.session__contact h3 {
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-xs);
		font-weight: 600;
		letter-spacing: 0;
	}
	.session__contact p {
		margin: 0.2rem 0 0;
		line-height: 1.5;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	@media (max-width: 900px) {
		.session {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 560px) {
		.session__facts {
			grid-template-columns: 1fr;
		}
	}
</style>
