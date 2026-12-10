<script lang="ts">
	import type { VolunteerSort } from "../helpers";

	interface Props {
		id: string;
		value: VolunteerSort;
	}

	let { id, value = $bindable() }: Props = $props();
</script>

<div class="organizer__sort">
	<label for={id}>Sort by</label>
	<select {id} bind:value>
		<option value="earliest">Earliest sign-up</option>
		<option value="latest">Latest sign-up</option>
		<option value="first">First name</option>
		<option value="last">Last name</option>
	</select>
</div>

<style>
	.organizer__sort {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 0.75rem;
		font-size: var(--text-sm);
	}
	.organizer__sort label {
		color: var(--muted);
		font-weight: 600;
	}
	.organizer__sort select {
		width: auto;
	}
</style>
