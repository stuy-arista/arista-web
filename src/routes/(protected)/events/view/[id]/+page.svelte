<script lang="ts">
	import { untrack } from "svelte";

	import type { PageData } from "./$types";
	import { isOnCommittee } from "$lib/isOnCommittee";
	import { superForm } from "sveltekit-superforms";
	import { sortVolunteers, type VolunteerSort } from "./helpers";
	import EventDetails from "./components/EventDetails.svelte";
	import SignupPanel from "./components/SignupPanel.svelte";
	import CreditPanel from "./components/CreditPanel.svelte";
	import RosterPanel from "./components/RosterPanel.svelte";
	import MarkCompleteForm from "./components/MarkCompleteForm.svelte";
	import EditEventDetails from "./components/EditEventDetails.svelte";
	import DeleteEventPanel from "./components/DeleteEventPanel.svelte";
	import CompletedCelebration from "./components/CompletedCelebration.svelte";

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	const ownerId = $derived(data.event.event_owner);

	let organizerView = $state<"credit" | "roster">("credit");

	// The organizer state below lives here, not in the tab panels, so it
	// survives switching between the "Credit volunteers" and "Roster" tabs.
	let volunteerSort: VolunteerSort = $state("earliest");
	const sortedVolunteers = $derived(
		sortVolunteers(data.event.expand?.signed_up ?? [], volunteerSort)
	);

	let rosterCopyMessage = $state("");
	let rosterCopyTimer: ReturnType<typeof setTimeout> | undefined;
	function showRosterCopyMessage(message: string) {
		rosterCopyMessage = message;
		if (rosterCopyTimer) clearTimeout(rosterCopyTimer);
		rosterCopyTimer = setTimeout(() => (rosterCopyMessage = ""), 2600);
	}

	let isCreditingAll = $state(false);
	let creditAllFeedback = $state("");
	// The term these credits count toward; defaults to the one the event is in.
	let creditTerm = $state("");
	const uncreditedVolunteerCount = $derived(
		data.event.signed_up.filter((userId) => !data.credited_user_ids.includes(userId)).length
	);

	let celebration = $state<ReturnType<typeof CompletedCelebration>>();

	const formObj = superForm(
		untrack(() => data.update_form),
		{
			invalidateAll: "force",
			resetForm: false
		}
	);
</script>

<svelte:head><title>{data.event.name} | ARISTA events</title></svelte:head>

<main class="page page--tool event">
	<a class="event__back" href="/events">
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
		All events
	</a>

	<div class="event__layout">
		<EventDetails event={data.event} organizer={data.organizer} />
		<SignupPanel event={data.event} isSignedUp={data.is_current_user_signed_up} />
	</div>

	{#if isOnCommittee(data.user ?? undefined, "events")}
		<section class="organizer" aria-labelledby="organizer-title">
			<header>
				<h2 id="organizer-title">Run this event</h2>
			</header>

			<div class="organizer__tabs" role="group" aria-label="Organizer tools">
				<button
					type="button"
					aria-pressed={organizerView === "credit"}
					class:active={organizerView === "credit"}
					onclick={() => (organizerView = "credit")}>Credit volunteers</button
				>
				<button
					type="button"
					aria-pressed={organizerView === "roster"}
					class:active={organizerView === "roster"}
					onclick={() => (organizerView = "roster")}
					>Roster <span class="organizer__count">{data.event.signed_up.length}</span></button
				>
			</div>

			{#if organizerView === "credit"}
				<div class="organizer__panel">
					<CreditPanel
						event={data.event}
						creditSemesters={data.creditSemesters}
						creditedUserIds={data.credited_user_ids}
						creditedAmounts={data.credited_amounts}
						{uncreditedVolunteerCount}
						volunteers={sortedVolunteers}
						{ownerId}
						bind:creditTerm
						bind:volunteerSort
						bind:feedback={creditAllFeedback}
						bind:isCreditingAll
					/>
				</div>
			{:else}
				<div class="organizer__panel">
					<RosterPanel
						volunteers={sortedVolunteers}
						hasVolunteers={!!data.event.expand?.signed_up?.length}
						{ownerId}
						signupTimes={data.signup_times}
						bind:volunteerSort
						copyMessage={rosterCopyMessage}
						onCopyMessage={showRosterCopyMessage}
					/>
				</div>
			{/if}

			{#if !data.event.isComplete}
				<MarkCompleteForm onCompleted={() => celebration?.show()} />
			{/if}

			<EditEventDetails {formObj} />

			{#if data.user?.id === data.event.event_owner || isOnCommittee(data.user ?? undefined, "admin")}
				<DeleteEventPanel eventId={data.event.id} />
			{/if}
		</section>
	{/if}
	<CompletedCelebration
		bind:this={celebration}
		signedUpCount={data.event.signed_up.length}
		{uncreditedVolunteerCount}
	/>
</main>

<style>
	.event__back {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		min-height: 2.75rem;
		margin: -0.5rem 0 1rem -0.4rem;
		padding: 0 0.6rem 0 0.4rem;
		border-radius: var(--radius-pill);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color var(--dur-2) var(--ease-out),
			color var(--dur-2) var(--ease-out);
	}
	.event__back:hover {
		background: var(--wash);
		color: var(--ink);
	}
	.event__back svg {
		width: 1.1rem;
		height: 1.1rem;
		fill: none;
		stroke: currentcolor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2;
	}
	.event__layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(18rem, 22rem);
		gap: clamp(1.5rem, 4vw, 3.5rem);
		align-items: start;
	}

	.organizer {
		display: grid;
		gap: 1.25rem;
		margin-top: clamp(3rem, 6vw, 4.5rem);
		padding-top: clamp(2rem, 4vw, 3rem);
		border-top: 1px solid var(--line);
	}
	.organizer h2 {
		font-size: clamp(1.6rem, 3vw, var(--text-2xl));
	}
	.organizer__tabs {
		display: flex;
		gap: 0.25rem;
		border-bottom: 1px solid var(--line);
	}
	.organizer__tabs button {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.9rem;
		border: 0;
		background: transparent;
		color: var(--muted);
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 600;
		cursor: pointer;
	}
	.organizer__tabs button:hover,
	.organizer__tabs button.active {
		color: var(--ink);
	}
	.organizer__tabs button.active::after {
		position: absolute;
		right: 0.9rem;
		bottom: -1px;
		left: 0.9rem;
		height: 2px;
		border-radius: 2px;
		background: var(--flame);
		content: "";
	}
	.organizer__count {
		display: inline-grid;
		place-items: center;
		min-width: 1.4rem;
		height: 1.4rem;
		padding: 0 0.35rem;
		border-radius: var(--radius-pill);
		background: var(--wash);
		color: var(--ink);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.organizer__panel {
		display: grid;
		gap: 1rem;
	}
	/* On phones, the volunteer tables stack: name, email, then the credit form,
	   instead of three columns that run off the screen. The tables live in the
	   panel components, so these reach in with :global. */
	@media (max-width: 640px) {
		.organizer__panel :global(.table thead) {
			display: none;
		}
		.organizer__panel :global(.table),
		.organizer__panel :global(.table tbody) {
			display: block;
		}
		.organizer__panel :global(.table tr) {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.2rem 0.6rem;
			padding: 0.75rem 1rem;
			border-bottom: 1px solid var(--line);
		}
		.organizer__panel :global(.table tr:last-child) {
			border-bottom: 0;
		}
		.organizer__panel :global(.table td) {
			grid-column: 1 / -1;
			padding: 0;
			border: 0;
			overflow-wrap: anywhere;
		}
	}

	@media (max-width: 900px) {
		.event__layout {
			grid-template-columns: 1fr;
		}
	}
</style>
