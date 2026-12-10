<script lang="ts">
	import { displayName } from "$lib/displayName";
	import { calculateEventCredits } from "$lib/calculateCredits";
	import { format } from "date-fns";
	import type { PageData } from "../$types";
	import { linkifyDescription } from "../helpers";

	interface Props {
		event: PageData["event"];
		organizer: PageData["organizer"];
	}

	let { event, organizer }: Props = $props();

	const descriptionParts = $derived(linkifyDescription(event.description));
</script>

<article class="event__main">
	<div class="event__badges">
		{#if event.isComplete}
			<span class="badge">Completed</span>
		{:else if event.signupStatus}
			<span class="badge badge--warning">Sign-ups closed</span>
		{:else}
			<span class="badge badge--success">Sign-ups open</span>
		{/if}
		{#if event.place}<span class="badge">{event.place}</span>{/if}
	</div>
	<h1>{event.name}</h1>
	{#if event.description}
		<!-- prettier-ignore -->
		<p class="event__description">{#each descriptionParts as part}{#if part.url}<a class="text-link" href={part.url} target="_blank" rel="noreferrer noopener">{part.label}</a>{part.trailing}{:else}{part.text}{/if}{/each}</p>
	{/if}

	<dl class="event__facts">
		<div>
			<dt>When</dt>
			<dd>
				{format(event.start_time, "EEEE, MMMM d")}<br />
				<span>{format(event.start_time, "h:mm a")} to {format(event.end_time, "h:mm a")}</span>
			</dd>
		</div>
		<div>
			<dt>Where</dt>
			<dd>{event.location || "Location to be announced"}</dd>
		</div>
		<div>
			<dt>Credit</dt>
			<dd>
				{calculateEventCredits(event)} event credit{calculateEventCredits(event) === 1 ? "" : "s"}
				{#if event.multiplier !== 1}<br /><span>{event.multiplier}× multiplier</span>{/if}
			</dd>
		</div>
		{#if organizer}
			<div>
				<dt>Organizer</dt>
				<dd>
					{displayName(organizer)}
					{#if organizer.email}<br /><a class="text-link" href={`mailto:${organizer.email}`}
							>{organizer.email}</a
						>{/if}
				</dd>
			</div>
		{/if}
	</dl>
</article>

<style>
	.event__badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.event__main h1 {
		margin-top: 0.85rem;
		font-size: clamp(2.25rem, 5vw, var(--text-4xl));
		font-variation-settings:
			"SOFT" 100,
			"WONK" 0;
		font-weight: 560;
		line-height: 1.02;
	}
	.event__description {
		overflow-wrap: anywhere;
		max-width: 44rem;
		margin: 1.1rem 0 0;
		color: var(--muted);
		font-size: var(--text-md);
		line-height: 1.65;
		white-space: pre-line;
	}
	/* Four details: one row when there's room, otherwise a tidy 2×2. */
	.event__facts {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1rem 2rem;
		margin: 2rem 0 0;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.event__facts dt {
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.event__facts dd {
		overflow-wrap: anywhere;
		margin: 0.3rem 0 0;
		font-weight: 600;
		line-height: 1.45;
	}
	.event__facts dd span {
		color: var(--muted);
		font-weight: 400;
	}
	@media (max-width: 1100px) {
		.event__facts {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 640px) {
		.event__facts {
			grid-template-columns: 1fr;
		}
	}
</style>
