<script lang="ts">
	import { enhance } from "$app/forms";
	import { page } from "$app/state";

	let text = $state("");
	let submitting = $state(false);

	const result = $derived(
		(page.form ?? {}) as { strikesAdded?: number; strikeLeftover?: string; strikeError?: string }
	);
	const lineCount = $derived(text.trim() ? text.trim().split("\n").length : 0);
</script>

<section class="mass panel" aria-labelledby="mass-strike-title">
	<div class="mass__intro">
		<h2 id="mass-strike-title" class="section-title">Add strikes in bulk</h2>
		<p>Paste one person per line:</p>
		<code class="mass__format">email,reason</code>
		<p>
			That adds one strike. To add more than one, put the number second:
			<code>email,0.5,reason</code> (up to 3, two decimal places). Each person gets the usual strike email.
			Lines that can't be read, or that aren't current members, stay in the box so you can fix them.
		</p>
	</div>
	<form
		method="POST"
		action="?/mass_strike"
		use:enhance={({ cancel }) => {
			if (
				!confirm(
					`Add strikes from ${lineCount} line${lineCount === 1 ? "" : "s"}? Each person is emailed right away.`
				)
			) {
				cancel();
				return;
			}
			submitting = true;
			return async ({ result: actionResult, update }) => {
				await update({ reset: false });
				submitting = false;
				if (actionResult.type === "success") {
					text = String(actionResult.data?.strikeLeftover ?? "");
				}
			};
		}}
	>
		<label class="sr-only" for="mass_strike_lines">Strikes, one per line</label>
		<textarea
			name="strikes"
			id="mass_strike_lines"
			autocomplete="off"
			spellcheck="false"
			placeholder={"student@stuy.edu,Missed the Oct 12 event without notice\nstudent@stuy.edu,0.5,Late to tutoring twice"}
			bind:value={text}></textarea>
		<div class="mass__footer">
			{#if result.strikeError}
				<span class="field-error" role="alert">{result.strikeError}</span>
			{:else if result.strikesAdded !== undefined}
				<span class="mass__done" role="status">
					Added {result.strikesAdded} strike{result.strikesAdded === 1
						? ""
						: "s"}{result.strikeLeftover ? ". The lines still in the box weren't added." : "."}
				</span>
			{/if}
			<span class="muted mass__count">{lineCount} line{lineCount === 1 ? "" : "s"}</span>
			<button type="submit" class="btn btn-primary" disabled={submitting || !text.trim()}>
				{submitting ? "Adding strikes…" : "Add strikes"}
			</button>
		</div>
	</form>
</section>

<style>
	.mass {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: 1.5rem 2.5rem;
		margin-top: clamp(2.5rem, 6vw, 4rem);
	}
	.mass__intro p {
		margin: 0.5rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
		line-height: 1.55;
	}
	code {
		padding: 0.05rem 0.35rem;
		border-radius: 6px;
		background: var(--surface-sunken);
		font-size: 0.85em;
	}
	.mass__format {
		display: inline-block;
		margin-top: 0.5rem;
		padding: 0.4rem 0.65rem;
	}
	textarea {
		min-height: 10rem !important;
		font-family: ui-monospace, "SF Mono", Menlo, monospace !important;
		font-size: 0.875rem !important;
	}
	.mass__footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
		margin-top: 0.75rem;
		font-size: var(--text-sm);
	}
	.mass__count {
		margin-left: auto;
	}
	.mass__done {
		color: var(--success);
		font-weight: 600;
	}
	@media (max-width: 860px) {
		.mass {
			grid-template-columns: 1fr;
		}
	}
</style>
