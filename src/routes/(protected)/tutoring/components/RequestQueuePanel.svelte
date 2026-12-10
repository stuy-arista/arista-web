<script lang="ts">
	import type { RecievedTutoringRequest } from "$lib/db_types";
	import { subjects, type EnhanceFactory } from "../helpers";
	import type { PendingIds } from "../pending.svelte";
	import RequestCard from "./RequestCard.svelte";

	interface Props {
		selectedSubject: string;
		priorityRequests: RecievedTutoringRequest[];
		recentRequests: RecievedTutoringRequest[];
		/** Open requests across every subject, before the subject filter. */
		totalRequestCount: number;
		canDeleteTutoringRequests: boolean;
		claimingIds: PendingIds;
		deletingRequestIds: PendingIds;
		claimEnhance: EnhanceFactory;
		deleteRequestEnhance: EnhanceFactory;
	}

	let {
		selectedSubject = $bindable(),
		priorityRequests,
		recentRequests,
		totalRequestCount,
		canDeleteTutoringRequests,
		claimingIds,
		deletingRequestIds,
		claimEnhance,
		deleteRequestEnhance
	}: Props = $props();

	const openRequestCount = $derived(priorityRequests.length + recentRequests.length);
</script>

{#snippet requestCard(tutoringRequest: RecievedTutoringRequest, isPriority: boolean)}
	<RequestCard
		{tutoringRequest}
		{isPriority}
		canDelete={canDeleteTutoringRequests}
		claiming={claimingIds.has(tutoringRequest.id)}
		deleting={deletingRequestIds.has(tutoringRequest.id)}
		{claimEnhance}
		{deleteRequestEnhance}
	/>
{/snippet}

<div class="queue__filters">
	<label for="subjectFilter" class="sr-only">Subject</label>
	<select id="subjectFilter" bind:value={selectedSubject}>
		<option value="All">All subjects</option>
		{#each subjects as subject}<option value={subject}>{subject}</option>{/each}
	</select>
	<p class="muted">
		{openRequestCount === 0
			? "No open requests"
			: `${openRequestCount} open request${openRequestCount === 1 ? "" : "s"}`}{selectedSubject ===
		"All"
			? ""
			: ` in ${selectedSubject}`}.
	</p>
</div>

{#if totalRequestCount === 0}
	<div class="empty-state">
		<h2>The queue is empty.</h2>
		<p>Every request has a tutor. New ones will show up here as students ask.</p>
	</div>
{:else if openRequestCount === 0}
	<div class="empty-state">
		<h2>Nothing in {selectedSubject} right now.</h2>
		<button type="button" class="btn" onclick={() => (selectedSubject = "All")}
			>Show all subjects</button
		>
	</div>
{/if}

{#if priorityRequests.length > 0}
	<section class="queue__group" aria-labelledby="priority-title">
		<div class="queue__group-head">
			<h2 id="priority-title" class="section-title">Priority requests</h2>
			<p class="muted">These students have been waiting two days or more.</p>
		</div>
		<div class="queue__grid">
			{#each [...priorityRequests].reverse() as tutoringRequest (tutoringRequest.id)}
				{@render requestCard(tutoringRequest, true)}
			{/each}
		</div>
	</section>
{/if}

{#if recentRequests.length > 0}
	<section class="queue__group" aria-labelledby="recent-title">
		<div class="queue__group-head">
			<h2 id="recent-title" class="section-title">Newer requests</h2>
		</div>
		<div class="queue__grid">
			{#each recentRequests as tutoringRequest (tutoringRequest.id)}
				{@render requestCard(tutoringRequest, false)}
			{/each}
		</div>
	</section>
{/if}

<style>
	.queue__filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
		margin-bottom: 1.25rem;
	}
	.queue__filters select {
		width: auto !important;
		min-height: 2.5rem !important;
		border-radius: var(--radius-pill) !important;
		font-size: var(--text-sm) !important;
		font-weight: 600 !important;
	}
	.queue__filters p {
		margin: 0;
		font-size: var(--text-sm);
	}
	.queue__group + .queue__group {
		margin-top: 2.25rem;
	}
	.queue__group-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
		margin-bottom: 1rem;
	}
	.queue__group-head p {
		margin: 0;
		font-size: var(--text-sm);
	}
	.queue__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
		gap: 1rem;
	}
</style>
