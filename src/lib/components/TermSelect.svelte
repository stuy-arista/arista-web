<script lang="ts">
	// The term (credit semester) a credit counts toward. Defaults to the term
	// covering `date` (the event's day, or today), so late credits for last
	// term's work land in last term unless someone picks otherwise.
	import type { RecievedCreditSemester } from "$lib/db_types";
	import { semesterForDate } from "$lib/semesterDates";

	interface Props {
		semesters: Pick<
			RecievedCreditSemester,
			"id" | "name" | "key" | "active" | "startsAt" | "endsAt"
		>[];
		date?: string | Date;
		value?: string;
		name?: string;
		id?: string;
		label?: string;
		hideLabel?: boolean;
	}

	let {
		semesters,
		value = $bindable(),
		name = "semester",
		id,
		label = "Term",
		hideLabel = false,
		date
	}: Props = $props();

	const SEASONS = ["winter", "spring", "summer", "fall"];
	const order = (key: string) => {
		const match = /^([a-z]+)(\d{4})$/.exec(key);
		if (!match) return 0;
		return Number(match[2]) * 10 + Math.max(0, SEASONS.indexOf(match[1]));
	};
	// Newest first, so the current term and the one before it are on top.
	const sorted = $derived([...semesters].sort((a, b) => order(b.key) - order(a.key)));

	$effect.pre(() => {
		if (!value || !semesters.some((semester) => semester.id === value)) {
			value = semesterForDate(semesters, date ?? new Date())?.id ?? sorted[0]?.id ?? "";
		}
	});
</script>

<label class="term-select">
	<span class={hideLabel ? "sr-only" : "field-label"}>{label}</span>
	<select {name} {id} bind:value>
		{#each sorted as semester (semester.id)}
			<option value={semester.id}>{semester.name}{semester.active ? " (current)" : ""}</option>
		{/each}
	</select>
</label>

<style>
	.term-select {
		display: grid;
		gap: 0.4rem;
	}
</style>
