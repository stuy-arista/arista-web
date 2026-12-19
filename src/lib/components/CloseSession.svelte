<script lang="ts">
	import { enhance } from "$app/forms";
	import { page } from "$app/state";
	import { confirmDialog } from "$lib/skeleton-compat";

	interface Props {
		session: {
			id: string;
			isComplete?: boolean;
			fraud?: boolean;
			durationInHours?: number | string;
			closedAt?: string;
		};
		tutorName: string;
		tuteeName: string;
		/** Only admins can close a session by hand. */
		canClose: boolean;
		/** Show the fields (the session page always does; the list opens them from its own button). */
		open: boolean;
		/** Set on the list, where Cancel folds the fields back up. */
		oncancel?: () => void;
	}
	let { session, tutorName, tuteeName, canClose, open, oncancel }: Props = $props();

	const result = $derived((page.form ?? {}) as { closeError?: string; closeId?: string });
	let hours = $state<number | string>("");
	let note = $state("");
	const logged = $derived(
		Number(session.durationInHours) > 0 ? String(session.durationInHours) : "1"
	);
</script>

{#if canClose && !session.isComplete && !session.fraud && !session.closedAt}
	{#if open || result.closeId === session.id}
		<form
			method="POST"
			action="?/close_session"
			class="close"
			use:enhance={async ({ cancel }) => {
				const credits = Number(hours);
				const ok = await confirmDialog({
					title: "Close this session?",
					body:
						credits > 0
							? `${tutorName} gets ${credits} tutoring credit${credits === 1 ? "" : "s"}, and ${tuteeName} can no longer log hours for it.`
							: `No credits are given, and ${tuteeName} can no longer log hours for it.`,
					confirmLabel: "Close session",
					danger: true
				});
				if (!ok) cancel();
			}}
		>
			<h3>Close session</h3>
			<input type="hidden" name="id" value={session.id} />
			<label class="close__hours">
				<span>Credits</span>
				<input
					name="hours"
					type="number"
					inputmode="decimal"
					step="any"
					min="0"
					max="10"
					required
					placeholder={logged}
					bind:value={hours}
				/>
			</label>
			<label class="close__note">
				<span>Reason</span>
				<input
					name="note"
					maxlength="256"
					required
					placeholder="Tutee didn't log hours; session was Dec 4, 1 hour"
					bind:value={note}
				/>
			</label>
			<button type="submit" class="btn btn-sm btn-danger">Close and credit</button>
			{#if oncancel}
				<button type="button" class="btn btn-sm btn-ghost" onclick={oncancel}>Cancel</button>
			{/if}
			{#if result.closeId === session.id && result.closeError}
				<span class="field-error">{result.closeError}</span>
			{/if}
		</form>
	{/if}
{/if}

<style>
	.close {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem 0.75rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--line);
	}
	.close h3 {
		flex: 1 1 100%;
		margin: 0;
		font-size: var(--text-base);
	}
	.close label {
		display: grid;
		gap: 0.2rem;
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.close__hours {
		flex: 0 0 6rem;
	}
	.close__note {
		flex: 1 1 16rem;
	}
</style>
