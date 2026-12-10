<script lang="ts">
	import { enhance } from "$app/forms";
	import type { PageData } from "../$types";

	interface Props {
		event: PageData["event"];
		isSignedUp: boolean;
	}

	let { event, isSignedUp }: Props = $props();
</script>

<aside class="event__signup panel">
	<p class="event__count">
		<strong>{event.signed_up.length}</strong>
		<span>of {event.intendedVolunteers} volunteers signed up</span>
	</p>
	<div
		class="meter"
		role="progressbar"
		aria-label="Volunteers signed up"
		aria-valuemin="0"
		aria-valuemax={event.intendedVolunteers}
		aria-valuenow={Math.min(event.signed_up.length, event.intendedVolunteers)}
	>
		<span
			style:width="{event.intendedVolunteers
				? Math.min(100, (event.signed_up.length / event.intendedVolunteers) * 100)
				: 0}%"
		></span>
	</div>
	{#if event.isComplete}
		<p class="event__status">This event is over. Thanks to everyone who came.</p>
	{:else if isSignedUp}
		<p class="event__status event__status--yes">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
			You're signed up.
		</p>
		<form method="POST" action="?/event_unsign_up" use:enhance>
			<button type="submit" class="btn btn-ghost event__leave">Leave this event</button>
		</form>
	{:else}
		{#if event.signupStatus}
			<p class="event__status">
				The organizer has closed sign-ups. Only add yourself if they've asked you to.
			</p>
		{/if}
		<form method="POST" action="?/event_sign_up" use:enhance>
			<button type="submit" class="btn btn-primary btn-lg event__join">Sign up</button>
		</form>
	{/if}
</aside>

<style>
	.event__signup {
		position: sticky;
		top: 5.5rem;
		display: grid;
		gap: 0.9rem;
	}
	.event__count {
		display: grid;
		gap: 0.15rem;
		margin: 0;
	}
	.event__count strong {
		font-family: var(--font-display);
		font-size: var(--text-3xl);
		font-variation-settings: "SOFT" 100;
		font-weight: 600;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.event__count span {
		color: var(--muted);
	}
	.event__status {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.event__status--yes {
		color: var(--success);
		font-size: var(--text-base);
		font-weight: 600;
	}
	.event__status svg {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentcolor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2.25;
	}
	.event__join,
	.event__leave {
		width: 100%;
	}
	@media (max-width: 900px) {
		.event__signup {
			position: static;
		}
	}
</style>
