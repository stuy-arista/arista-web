<script lang="ts">
	import { enhance } from "$app/forms";
	import type { RecievedTutoringRequest } from "$lib/db_types";
	import { currentUser } from "$lib/pocketbase";
	import {
		confirmBeforeSubmit,
		subjectShortNames,
		waitingFor,
		type EnhanceFactory
	} from "../helpers";

	interface Props {
		tutoringRequest: RecievedTutoringRequest;
		isPriority: boolean;
		canDelete: boolean;
		claiming: boolean;
		deleting: boolean;
		claimEnhance: EnhanceFactory;
		deleteRequestEnhance: EnhanceFactory;
	}

	let {
		tutoringRequest,
		isPriority,
		canDelete,
		claiming,
		deleting,
		claimEnhance,
		deleteRequestEnhance
	}: Props = $props();
</script>

<article class="request" class:request--priority={isPriority}>
	<div class="request__top">
		<span class="badge"
			>{subjectShortNames[tutoringRequest.subject] ?? tutoringRequest.subject}</span
		>
		<span class="request__age" class:request__age--old={isPriority}
			>{waitingFor(tutoringRequest.created)}</span
		>
	</div>
	<h3>{tutoringRequest.class}</h3>
	<p class="request__topic">{tutoringRequest.topic}</p>
	<dl>
		<div>
			<dt>Teacher</dt>
			<dd>{tutoringRequest.teacher}</dd>
		</div>
		<div>
			<dt>Free</dt>
			<dd>{tutoringRequest.general_time}</dd>
		</div>
	</dl>
	<div class="request__actions">
		<form
			method="POST"
			action={"?/claim_tutoring_request&id=" + tutoringRequest.id}
			use:enhance={claimEnhance(tutoringRequest.id)}
		>
			<button
				type="submit"
				class="btn btn-primary"
				disabled={claiming || tutoringRequest.tutee === $currentUser?.id}
				aria-busy={claiming}
			>
				{tutoringRequest.tutee === $currentUser?.id
					? "Your request"
					: claiming
						? "Claiming…"
						: "Claim request"}
			</button>
		</form>
		{#if canDelete}
			<form
				method="POST"
				action={"?/delete_tutoring_request&id=" + tutoringRequest.id}
				use:enhance={deleteRequestEnhance(tutoringRequest.id)}
			>
				<button
					type="submit"
					class="icon-btn"
					aria-label="Delete request for {tutoringRequest.class}"
					title="Delete request"
					disabled={deleting}
					aria-busy={deleting}
					onclick={(event) =>
						confirmBeforeSubmit(event, {
							title: "Delete this request?",
							body: `The ${tutoringRequest.class} request will be removed from the queue for everyone.`,
							confirmLabel: "Delete request",
							danger: true
						})}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"
						><path d="M4 7h16M9 7V4.5h6V7M18 7l-.8 12.5H6.8L6 7M10 11v5M14 11v5" /></svg
					>
				</button>
			</form>
		{/if}
	</div>
</article>

<style>
	.request {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto auto auto 1fr auto;
		gap: 0.6rem;
		padding: 1.15rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--surface);
	}
	.request--priority {
		border-color: color-mix(in srgb, var(--flame) 55%, var(--line));
	}
	.request__top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.request__age {
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.request__age--old {
		color: var(--flame-text);
	}
	.request h3 {
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}
	.request__topic {
		margin: 0;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.request dl {
		display: grid;
		align-content: start;
		gap: 0.5rem;
		margin: 0;
	}
	.request dt {
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.request dd {
		margin: 0.15rem 0 0;
		font-weight: 500;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.request__actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding-top: 0.4rem;
	}
	.icon-btn {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
		transition:
			background-color var(--dur-2) var(--ease-out),
			color var(--dur-2) var(--ease-out);
	}
	.icon-btn:hover {
		background: var(--danger-soft);
		color: var(--danger);
	}
	.icon-btn svg {
		width: 1.15rem;
		height: 1.15rem;
		fill: none;
		stroke: currentcolor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.75;
	}
</style>
