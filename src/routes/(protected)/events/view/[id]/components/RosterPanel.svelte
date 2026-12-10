<script lang="ts">
	import { officerName } from "$lib/displayName";
	import { format } from "date-fns";
	import type { Volunteer, VolunteerSort } from "../helpers";
	import VolunteerSortSelect from "./VolunteerSortSelect.svelte";

	interface Props {
		volunteers: Volunteer[];
		hasVolunteers: boolean;
		ownerId: string;
		signupTimes: Record<string, string>;
		volunteerSort: VolunteerSort;
		copyMessage: string;
		onCopyMessage: (message: string) => void;
	}

	let {
		volunteers,
		hasVolunteers,
		ownerId,
		signupTimes,
		volunteerSort = $bindable(),
		copyMessage,
		onCopyMessage
	}: Props = $props();

	// "Dec 6, 7:02 PM", or "" for sign-ups from before times were saved (Dec 2026).
	function signedUpAt(userId: string): string {
		const time = signupTimes[userId];
		return time ? format(new Date(time), "MMM d, h:mm a") : "";
	}

	// Paste-ready lists for spreadsheets and emails. "Emails and names" is tab
	// separated with no header, so it drops into two spreadsheet columns.
	async function copyRoster(format: "names" | "emails" | "emails-and-names") {
		const list = volunteers;
		if (list.length === 0) return;
		const text =
			format === "names"
				? list.map((volunteer) => volunteer.name).join("\n")
				: format === "emails"
					? list.map((volunteer) => volunteer.email).join("\n")
					: list.map((volunteer) => `${volunteer.email}\t${volunteer.name}`).join("\n");
		try {
			await navigator.clipboard.writeText(text);
			onCopyMessage(
				format === "emails-and-names"
					? `Copied ${list.length} emails and names as two columns.`
					: `Copied ${list.length} ${format}.`
			);
		} catch {
			onCopyMessage(
				"Couldn't copy. Check that the browser allows clipboard access, then try again."
			);
		}
	}
</script>

{#if hasVolunteers}
	<div class="organizer__copy">
		<button type="button" class="btn btn-sm" onclick={() => copyRoster("names")}>Copy names</button>
		<button type="button" class="btn btn-sm" onclick={() => copyRoster("emails")}
			>Copy emails</button
		>
		<button
			type="button"
			class="btn btn-sm btn-primary"
			onclick={() => copyRoster("emails-and-names")}>Copy emails and names</button
		>
		<p class="organizer__feedback" aria-live="polite">{copyMessage}</p>
	</div>
	<VolunteerSortSelect id="roster-sort" bind:value={volunteerSort} />
	<div class="table-container">
		<table class="table">
			<thead>
				<tr><th scope="col">Name</th><th scope="col">Email</th></tr>
			</thead>
			<tbody>
				{#each volunteers as volunteer (volunteer.id)}
					<tr>
						<td
							><strong>{officerName(volunteer)}</strong>{#if volunteer.id === ownerId}<span
									class="badge badge--organizer">Organizer</span
								>{/if}{#if signedUpAt(volunteer.id)}<span
									class="badge badge--signup"
									title="When they signed up">Signed up {signedUpAt(volunteer.id)}</span
								>{/if}</td
						>
						<td><a class="text-link" href={`mailto:${volunteer.email}`}>{volunteer.email}</a></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<p class="empty-state">No one has signed up yet.</p>
{/if}

<style>
	.badge--signup {
		margin-left: 0.4rem;
		color: var(--muted);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.badge--organizer {
		margin-left: 0.4rem;
		background: var(--flame-soft);
		color: var(--flame-text);
		vertical-align: 0.1em;
	}
	.organizer__feedback {
		flex-basis: 100%;
		margin: 0;
		color: var(--success);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.organizer__copy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.organizer__copy .organizer__feedback {
		flex-basis: 100%;
		min-height: 1.25rem;
	}
</style>
