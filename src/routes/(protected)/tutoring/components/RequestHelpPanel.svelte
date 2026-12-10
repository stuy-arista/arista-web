<script lang="ts">
	import { untrack } from "svelte";
	import type { SuperForm } from "sveltekit-superforms";

	import { enhance } from "$app/forms";
	import ErrorComponent from "$lib/components/ErrorComponent.svelte";
	import InputField from "$lib/components/InputField.svelte";
	import type { RecievedTutoringRequest } from "$lib/db_types";
	import type { PageData } from "../$types";
	import {
		confirmBeforeSubmit,
		subjects,
		VAGUE_TOPIC_WORDS,
		waitingFor,
		type EnhanceFactory
	} from "../helpers";
	import type { PendingIds } from "../pending.svelte";

	interface Props {
		requestTutoringFormObj: SuperForm<PageData["requestTutoringForm"]["data"]>;
		myTutoringRequests: RecievedTutoringRequest[];
		deletingRequestIds: PendingIds;
		deleteRequestEnhance: EnhanceFactory;
	}

	let {
		requestTutoringFormObj,
		myTutoringRequests,
		deletingRequestIds,
		deleteRequestEnhance
	}: Props = $props();

	// The page owns the superForm so typed values survive switching tabs.
	const { errors: requestTutoringFormErrors, form: requestTutoringForm } = untrack(
		() => requestTutoringFormObj
	);

	const topicIsVague = $derived.by(() => {
		const words = ($requestTutoringForm.topic ?? "").toLowerCase().match(/[a-z]+/g) ?? [];
		return words.length > 0 && words.every((word) => VAGUE_TOPIC_WORDS.has(word));
	});
</script>

<form method="POST" class="panel ask__form" action="?/request_tutoring" use:enhance>
	<h2 id="ask-title" class="section-title">What do you need help with?</h2>
	<ErrorComponent errors={$requestTutoringFormErrors} />
	<div class="ask__grid">
		<div class="ask__field">
			<label for="subjectSelect">Subject</label>
			<select id="subjectSelect" name="subject" required>
				<option value="" disabled selected>Choose a subject</option>
				{#each subjects as subject}<option value={subject}>{subject}</option>{/each}
			</select>
		</div>
		<InputField
			form={requestTutoringFormObj}
			field="class"
			label="Class"
			placeholder="Geometry, Intro to CS"
		/>
		<InputField
			form={requestTutoringFormObj}
			field="teacher"
			label="Your teacher"
			placeholder="Ms. Smith"
		/>
		<InputField
			form={requestTutoringFormObj}
			field="general_time"
			label="When are you free?"
			hint="List every time that works. Weekends and Zoom are fine."
			placeholder="Mon, Wed after school, Fri period 6, Sat on Zoom"
		/>
		<div class="ask__wide">
			<InputField
				form={requestTutoringFormObj}
				field="topic"
				label="What topic(s) do you need help on?"
				hintIsNudge={topicIsVague}
				hint={topicIsVague
					? 'Which skills are in it? Name them, like "solving systems by substitution" or "writing a DBQ thesis".'
					: "Name the exact skills, not just the unit."}
				placeholder="Factoring quadratics, preterite vs. imperfect, DBQ thesis writing"
			/>
		</div>
	</div>
	<button type="submit" class="btn btn-primary btn-lg">Send request</button>
</form>

<aside class="ask__mine" aria-labelledby="mine-title">
	<h2 id="mine-title" class="section-title">Your open requests</h2>
	{#if myTutoringRequests.length > 0}
		<ul>
			{#each myTutoringRequests as tutoringRequest (tutoringRequest.id)}
				<li>
					<div>
						<strong>{tutoringRequest.class}</strong>
						<span>{tutoringRequest.topic}</span>
						<span class="ask__waiting"
							>Waiting for a tutor, sent {waitingFor(tutoringRequest.created).toLowerCase()}</span
						>
					</div>
					<form
						method="POST"
						action={"?/delete_tutoring_request&id=" + tutoringRequest.id}
						use:enhance={deleteRequestEnhance(tutoringRequest.id)}
					>
						<button
							class="btn btn-ghost btn-sm"
							type="submit"
							disabled={deletingRequestIds.has(tutoringRequest.id)}
							onclick={(event) =>
								confirmBeforeSubmit(event, {
									title: "Withdraw this request?",
									body: `Your ${tutoringRequest.class} request will be taken out of the queue.`,
									confirmLabel: "Withdraw request",
									danger: true
								})}>Withdraw</button
						>
					</form>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">Nothing waiting. Requests you send show up here until a tutor claims them.</p>
	{/if}
</aside>

<style>
	.ask__form {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
	}
	.ask__form > :global(*) {
		width: 100%;
	}
	.ask__form > .btn {
		width: auto;
	}
	.ask__grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.1rem;
	}
	.ask__wide {
		grid-column: 1 / -1;
	}
	.ask__field {
		display: grid;
		align-content: start;
		gap: 0.4rem;
	}
	.ask__field label {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.ask__mine ul {
		display: grid;
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}
	.ask__mine li {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.85rem 0;
		border-top: 1px solid var(--line);
	}
	.ask__mine li div {
		display: grid;
		gap: 0.1rem;
	}
	.ask__mine li span {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.ask__mine .ask__waiting {
		color: var(--flame-text);
		font-size: var(--text-xs);
	}
	.ask__mine .muted {
		margin: 0.5rem 0 0;
	}

	@media (max-width: 560px) {
		.ask__grid {
			grid-template-columns: 1fr;
		}
	}
</style>
