<script lang="ts">
	import { REQUIREMENT_GROUPS } from "$lib/committees";
	import type { PageData } from "./$types";
	import AdminSubnav from "$lib/components/AdminSubnav.svelte";
	import { enhance } from "$app/forms";
	import { page } from "$app/state";
	import { newYorkDay } from "$lib/semesterDates";
	import { schoolYearEnd } from "$lib/schoolYear";

	interface Props {
		data: PageData;
	}
	let { data }: Props = $props();
	const datesResult = $derived(
		(page.form ?? {}) as { datesSaved?: string; datesFor?: string; datesError?: string }
	);
	const graduateResult = $derived(
		(page.form ?? {}) as { graduated?: number; graduatedYear?: number; graduateError?: string }
	);
	const graduatingYears = [schoolYearEnd(), schoolYearEnd() - 1];
	let graduatingYear = $state(schoolYearEnd());
	let activeSemesterId = $derived(
		data.creditSemesters.find((semester) => semester.active)?.id ?? ""
	);
	const committees = REQUIREMENT_GROUPS;
	const graduationYears = $derived(
		[...new Set(data.creditRequirements.map((requirement) => requirement.graduationYear))].sort(
			(first, second) => first - second
		)
	);
	let selectedRequirementSemesterId = $state("");
	let selectedGraduationYear = $state<number | undefined>(undefined);
	$effect(() => {
		if (!selectedRequirementSemesterId) selectedRequirementSemesterId = activeSemesterId;
		if (!selectedGraduationYear) selectedGraduationYear = graduationYears[0];
	});
	const visibleRequirements = $derived(
		data.creditRequirements.filter(
			(requirement) =>
				requirement.semester === selectedRequirementSemesterId &&
				requirement.graduationYear === selectedGraduationYear
		)
	);
	function visibleRequirement(committee: string) {
		return visibleRequirements.find((requirement) => requirement.committee === committee);
	}
</script>

<svelte:head><title>Credits & semesters | ARISTA admin</title></svelte:head>

<main class="page page--tool admin-credits">
	<header class="page-header">
		<div>
			<h1>Admin</h1>
		</div>
	</header>
	<AdminSubnav />

	<section class="block" aria-labelledby="requirements-heading">
		<div class="block__head">
			<div>
				<h2 id="requirements-heading" class="section-title">Credit requirements</h2>
			</div>
		</div>

		<div class="controls">
			<label>
				<span>Semester</span>
				<select bind:value={selectedRequirementSemesterId}>
					{#each data.creditSemesters as semester (semester.id)}
						<option value={semester.id}>{semester.name}</option>
					{/each}
				</select>
			</label>
			<label>
				<span>Graduation year</span>
				<select bind:value={selectedGraduationYear}>
					{#each graduationYears as year}<option value={year}>{year}</option>{/each}
				</select>
			</label>
		</div>

		<div class="matrix" aria-label="Credit requirements by committee">
			<div class="matrix__head" aria-hidden="true">
				<span>Committee</span>
				<span>Events</span>
				<span>Tutoring</span>
				<span>Other</span>
				<span><span class="sr-only">Save</span></span>
			</div>
			{#each committees as committee}
				{@const requirement = visibleRequirement(committee)}
				{@const label =
					committee === "general"
						? "No committee"
						: committee[0].toUpperCase() + committee.slice(1)}
				<form method="POST" action="?/save_credit_requirement" class="matrix__row">
					<input type="hidden" name="semester" value={selectedRequirementSemesterId} />
					<input type="hidden" name="graduationYear" value={selectedGraduationYear ?? ""} />
					<input type="hidden" name="committee" value={committee} />
					<strong>{label}</strong>
					<label>
						<span class="sr-only">{label} event credits</span>
						<span class="matrix__mobile-label" aria-hidden="true">Events</span>
						<input
							name="eventCredits"
							type="number"
							min="0"
							step="0.5"
							value={requirement?.eventCredits ?? 0}
							required
						/>
					</label>
					<label>
						<span class="sr-only">{label} tutoring credits</span>
						<span class="matrix__mobile-label" aria-hidden="true">Tutoring</span>
						<input
							name="tutoringCredits"
							type="number"
							min="0"
							step="0.5"
							value={requirement?.tutoringCredits ?? 0}
							required
						/>
					</label>
					<label>
						<span class="sr-only">{label} other credits</span>
						<span class="matrix__mobile-label" aria-hidden="true">Other</span>
						<input
							name="otherCredits"
							type="number"
							min="0"
							step="0.5"
							value={requirement?.otherCredits ?? 0}
							required
						/>
					</label>
					<span><button type="submit" class="btn btn-sm">Save</button></span>
				</form>
			{/each}
		</div>
	</section>

	<section class="block" aria-labelledby="semesters-heading">
		<div class="block__head">
			<div>
				<h2 id="semesters-heading" class="section-title">Semesters</h2>
			</div>
		</div>
		<div class="semesters panel">
			<form method="POST" action="?/set_active_credit_semester" class="semesters__row">
				<label>
					<span>Current semester</span>
					<select name="semester" required>
						{#each data.creditSemesters as semester (semester.id)}
							<option value={semester.id} selected={semester.active}>{semester.name}</option>
						{/each}
					</select>
				</label>
				<button type="submit" class="btn btn-primary">Make current</button>
			</form>
			<form
				method="POST"
				action="?/create_credit_semester"
				class="semesters__row semesters__row--new"
			>
				<label>
					<span>New semester</span>
					<input name="name" placeholder="Spring 2027" required />
				</label>
				<label>
					<span>Roll credits over from</span>
					<select name="rolloverFrom">
						<option value="">No rollover</option>
						{#each data.creditSemesters as semester (semester.id)}
							<option value={semester.id}>{semester.name}</option>
						{/each}
					</select>
				</label>
				<label>
					<span>Rollover %</span>
					<input name="rolloverPercent" type="number" min="0" max="100" value="100" required />
				</label>
				<label>
					<span>Starts</span>
					<input name="startsOn" type="date" />
				</label>
				<label>
					<span>Ends</span>
					<input name="endsOn" type="date" />
				</label>
				<button type="submit" class="btn">Add semester</button>
			</form>
		</div>

		<div class="dates panel">
			<h3>Dates</h3>
			{#each data.creditSemesters as semester (semester.id)}
				<form method="POST" action="?/set_semester_dates" class="dates__row" use:enhance>
					<input type="hidden" name="semester" value={semester.id} />
					<strong>{semester.name}</strong>
					<label>
						<span class="sr-only">{semester.name} starts</span>
						<input name="startsOn" type="date" value={newYorkDay(semester.startsAt)} />
					</label>
					<span class="muted" aria-hidden="true">to</span>
					<label>
						<span class="sr-only">{semester.name} ends</span>
						<input name="endsOn" type="date" value={newYorkDay(semester.endsAt)} />
					</label>
					<button type="submit" class="btn btn-sm">Save</button>
					{#if datesResult.datesSaved === semester.id}
						<span class="dates__done" role="status">Saved</span>
					{:else if datesResult.datesFor === semester.id && datesResult.datesError}
						<span class="field-error" role="alert">{datesResult.datesError}</span>
					{/if}
				</form>
			{/each}
		</div>
	</section>

	<section class="block" aria-labelledby="graduate-heading">
		<div class="block__head">
			<div>
				<h2 id="graduate-heading" class="section-title">End of school year</h2>
			</div>
		</div>
		<div class="graduate panel">
			<form
				method="POST"
				action="?/graduate_class"
				class="graduate__row"
				use:enhance={({ cancel }) => {
					if (
						!confirm(
							`Mark every member in the class of ${graduatingYear} as alumni? They lose member, committee and admin access.`
						)
					)
						cancel();
				}}
			>
				<label>
					<span>Class of</span>
					<select name="graduationYear" bind:value={graduatingYear}>
						{#each graduatingYears as year (year)}
							<option value={year}>{year}</option>
						{/each}
					</select>
				</label>
				<button type="submit" class="btn">Mark class as alumni</button>
			</form>
			{#if graduateResult.graduated !== undefined}
				<p class="dates__done" role="status">
					Marked {graduateResult.graduated}
					{graduateResult.graduated === 1 ? "member" : "members"} from the class of {graduateResult.graduatedYear}
					as alumni.
				</p>
			{:else if graduateResult.graduateError}
				<p class="field-error" role="alert">{graduateResult.graduateError}</p>
			{/if}
		</div>
	</section>
</main>

<style>
	.block + .block {
		margin-top: clamp(2.5rem, 6vw, 4rem);
	}
	.block__head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
		margin-bottom: 1.25rem;
	}
	label {
		display: grid;
		gap: 0.4rem;
	}
	label > span:not(.sr-only) {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.controls {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 16rem));
		gap: 1rem;
		margin-bottom: 1rem;
	}
	.matrix {
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--surface);
	}
	.matrix__head,
	.matrix__row {
		display: grid;
		grid-template-columns: minmax(8rem, 1.2fr) repeat(3, minmax(5rem, 1fr)) auto;
		align-items: center;
		gap: 0.75rem;
		padding: 0.65rem 1rem;
	}
	.matrix__head {
		background: var(--surface-sunken);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.matrix__row {
		border-top: 1px solid var(--line);
	}
	.matrix__row strong {
		font-weight: 600;
	}
	.matrix__mobile-label {
		display: none;
	}
	.matrix__row input {
		min-height: 2.5rem !important;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.semesters {
		display: grid;
		gap: 1.25rem;
	}
	.semesters__row {
		display: grid;
		grid-template-columns: minmax(0, 16rem) auto;
		align-items: end;
		gap: 0.75rem;
	}
	.semesters__row--new {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(7rem, 0.6fr);
		padding-top: 1.25rem;
		border-top: 1px solid var(--line);
	}
	.graduate {
		display: grid;
		gap: 0.75rem;
	}
	.graduate p {
		margin: 0;
		font-size: var(--text-sm);
	}
	.graduate__row {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.75rem;
	}
	.graduate__row label {
		display: grid;
		gap: 0.4rem;
	}
	.dates {
		display: grid;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}
	.dates h3 {
		margin: 0;
	}
	.dates__row {
		display: grid;
		grid-template-columns: 8rem 10rem auto 10rem auto 1fr;
		align-items: center;
		gap: 0.6rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--line);
	}
	.dates__done {
		color: var(--success);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	@media (max-width: 860px) {
		.dates__row {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.dates__row input {
			min-width: 0;
			width: 100%;
		}
		.dates__row strong {
			grid-column: 1 / -1;
		}
		.dates__row [aria-hidden="true"] {
			display: none;
		}
		.semesters__row,
		.semesters__row--new,
		.controls {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 600px) {
		.matrix__head {
			display: none;
		}
		.matrix__row {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.matrix__row strong {
			grid-column: 1 / -1;
		}
		.matrix__row label {
			display: grid;
			gap: 0.25rem;
		}
		.matrix__mobile-label {
			display: block !important;
			color: var(--muted);
			font-size: var(--text-xs);
			font-weight: 600;
		}
		.matrix__row > span:last-child {
			grid-column: 1 / -1;
		}
	}
</style>
