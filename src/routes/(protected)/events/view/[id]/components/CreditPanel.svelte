<script lang="ts">
	import TermSelect from "$lib/components/TermSelect.svelte";
	import { officerName } from "$lib/displayName";
	import { preventDefault } from "svelte/legacy";
	import { deserialize } from "$app/forms";
	import { calculateEventCredits } from "$lib/calculateCredits";
	import { invalidateAll } from "$app/navigation";
	import { getModalStore, type ModalSettings } from "$lib/skeleton-compat";
	import type { PageData } from "../$types";
	import type { Volunteer, VolunteerSort } from "../helpers";
	import VolunteerSortSelect from "./VolunteerSortSelect.svelte";

	interface Props {
		event: PageData["event"];
		creditSemesters: PageData["creditSemesters"];
		creditedUserIds: string[];
		creditedAmounts: Record<string, number>;
		uncreditedVolunteerCount: number;
		volunteers: Volunteer[];
		ownerId: string;
		/** The term these credits count toward; defaults to the one the event is in. */
		creditTerm: string;
		volunteerSort: VolunteerSort;
		feedback: string;
		isCreditingAll: boolean;
	}

	let {
		event,
		creditSemesters,
		creditedUserIds,
		creditedAmounts,
		uncreditedVolunteerCount,
		volunteers,
		ownerId,
		creditTerm = $bindable(),
		volunteerSort = $bindable(),
		feedback = $bindable(),
		isCreditingAll = $bindable()
	}: Props = $props();

	const modalStore = getModalStore();

	async function giveCredits(event: Event, user_id: string) {
		const formEl = event.target as HTMLFormElement;
		const data = new FormData(formEl);

		data.set("user_id", user_id);
		if (creditTerm) data.set("semester", creditTerm);
		const response = await fetch(formEl.action, {
			method: "POST",
			body: data,
			headers: { "x-sveltekit-action": "true" }
		});
		const result = deserialize(await response.text());
		if (result.type !== "success") {
			feedback =
				result.type === "failure"
					? String((result.data as { message?: string })?.message ?? "Couldn't add that credit.")
					: "Couldn't add that credit. Try again.";
			return;
		}
		feedback = "";

		// reset form
		formEl.reset();

		// rerun `load` function for the page
		await invalidateAll();
	}

	function creditAllVolunteers(submitEvent: Event) {
		const formEl = submitEvent.currentTarget as HTMLFormElement;
		const credits = String(new FormData(formEl).get("credits") ?? "").trim();
		feedback = "";
		const confirmCredit: ModalSettings = {
			type: "confirm",
			title: `Credit ${uncreditedVolunteerCount} volunteer${uncreditedVolunteerCount === 1 ? "" : "s"}?`,
			body: `Each volunteer who hasn't been credited yet gets ${credits || "the entered"} event credit${credits === "1" ? "" : "s"}. Anyone already credited is skipped.`,
			confirmLabel: "Add credits",
			response: async (approved: boolean) => {
				if (!approved || isCreditingAll) return;
				isCreditingAll = true;
				try {
					const body = new FormData();
					body.set("credits", credits);
					if (creditTerm) body.set("semester", creditTerm);
					const response = await fetch(`/events/view/${event.id}?/creditAllVolunteers`, {
						method: "POST",
						body,
						headers: { "x-sveltekit-action": "true" }
					});
					const result = deserialize(await response.text());
					if (result.type !== "success") {
						feedback =
							result.type === "failure"
								? String(
										(result.data as { message?: string })?.message ??
											"Could not credit volunteers. Check the amount and try again."
									)
								: "Could not credit volunteers. Check the amount and try again.";
						return;
					}
					await invalidateAll();
					feedback = "Credits added for every eligible volunteer.";
				} finally {
					isCreditingAll = false;
				}
			}
		};
		modalStore.trigger(confirmCredit);
	}
</script>

{#if creditSemesters.length}
	<div class="organizer__term">
		<TermSelect
			semesters={creditSemesters}
			date={event.start_time}
			bind:value={creditTerm}
			label="Credits count toward"
		/>
	</div>
{/if}
<div class="organizer__bulk panel panel--wash">
	<div>
		<h3>Credit everyone at once</h3>
		<p>
			{uncreditedVolunteerCount} still to credit, {creditedUserIds.length} already credited.
		</p>
	</div>
	<form onsubmit={preventDefault(creditAllVolunteers)}>
		<label for="credit-all-amount">Credits each</label>
		<input
			id="credit-all-amount"
			name="credits"
			type="number"
			min="0.01"
			max="100"
			step="0.01"
			value={calculateEventCredits(event)}
			required
		/>
		<button
			type="submit"
			class="btn btn-primary"
			disabled={uncreditedVolunteerCount === 0 || isCreditingAll}
		>
			{isCreditingAll
				? "Adding credits…"
				: uncreditedVolunteerCount === 0
					? "Everyone's credited"
					: `Credit ${uncreditedVolunteerCount} volunteer${uncreditedVolunteerCount === 1 ? "" : "s"}`}
		</button>
	</form>
	{#if feedback}<p class="organizer__feedback" role="status">
			{feedback}
		</p>{/if}
</div>

{#if event.expand?.signed_up?.length}
	<VolunteerSortSelect id="credit-sort" bind:value={volunteerSort} />
	<div class="table-container">
		<table class="table">
			<thead>
				<tr><th scope="col">Volunteer</th><th scope="col">Email</th><th scope="col">Credit</th></tr>
			</thead>
			<tbody>
				{#each volunteers as signed_up_user (signed_up_user.id)}
					<tr>
						<td
							><strong>{officerName(signed_up_user)}</strong
							>{#if signed_up_user.id === ownerId}<span class="badge badge--organizer"
									>Organizer</span
								>{/if}</td
						>
						<td class="muted">{signed_up_user.email}</td>
						<td>
							{#if creditedUserIds.includes(signed_up_user.id)}
								<span class="badge badge--success"
									>Credited ({creditedAmounts[signed_up_user.id]})</span
								>
							{:else}
								<form
									class="organizer__credit"
									onsubmit={preventDefault((e) => giveCredits(e, signed_up_user.id))}
									method="POST"
									action="?/giveCreditToUser"
								>
									<label class="sr-only" for={"credits-" + signed_up_user.id}
										>Credits for {signed_up_user.name}</label
									>
									<input
										id={"credits-" + signed_up_user.id}
										name="credits"
										type="number"
										min="0.01"
										max="100"
										step="0.01"
										value={calculateEventCredits(event)}
									/>
									<button type="submit" class="btn btn-sm">Credit</button>
								</form>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<p class="empty-state">No one has signed up yet.</p>
{/if}

<style>
	/* Section heading style, shared with the other organizer panels. */
	:global(.organizer) h3 {
		font-family: var(--font-text);
		font-size: var(--text-base);
		font-weight: 650;
		letter-spacing: 0;
	}
	.organizer__term {
		max-width: 16rem;
		margin-bottom: 1rem;
	}
	.organizer__bulk {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem 2rem;
	}
	.organizer__bulk p {
		margin: 0.25rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.organizer__bulk form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.organizer__bulk label {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.organizer__bulk input {
		width: 6rem !important;
	}
	.organizer__feedback {
		flex-basis: 100%;
		margin: 0;
		color: var(--success);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.badge--organizer {
		margin-left: 0.4rem;
		background: var(--flame-soft);
		color: var(--flame-text);
		vertical-align: 0.1em;
	}
	.organizer__credit {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.organizer__credit input {
		width: 5rem !important;
		min-height: 2.25rem !important;
		padding: 0.35rem 0.55rem !important;
	}
	@media (max-width: 640px) {
		.organizer__credit {
			margin-top: 0.35rem;
		}
	}
</style>
