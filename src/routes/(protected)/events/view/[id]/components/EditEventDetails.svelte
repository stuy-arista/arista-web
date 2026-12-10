<script lang="ts">
	import type { ComponentProps } from "svelte";
	import EventEditor from "$lib/components/EventEditor.svelte";

	interface Props {
		formObj: ComponentProps<typeof EventEditor>["formObj"];
	}

	let { formObj }: Props = $props();
</script>

<details class="organizer__edit">
	<summary>Edit event details</summary>
	<form method="POST" action="?/update_event" class="panel">
		<EventEditor {formObj} promptText="Update" />
	</form>
</details>

<style>
	.organizer__edit summary {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--link);
		font-weight: 600;
		cursor: pointer;
	}
	.organizer__edit form {
		margin-top: 0.75rem;
	}
</style>
