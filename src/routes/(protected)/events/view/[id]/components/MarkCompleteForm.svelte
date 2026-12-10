<script lang="ts">
	import { enhance } from "$app/forms";

	interface Props {
		/** Called after the event is marked complete, to show the celebration. */
		onCompleted: () => void;
	}

	let { onCompleted }: Props = $props();

	let completeError = $state("");
</script>

<div class="organizer__actions">
	<form
		method="POST"
		action="?/mark_event_as_completed"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				completeError =
					result.type === "failure"
						? String(result.data?.completeError ?? "Couldn't mark the event complete.")
						: "";
				if (result.type === "success") onCompleted();
			}}
	>
		<button type="submit" class="btn btn-primary">Mark event complete</button>
		{#if completeError}<p class="field-error" role="alert">{completeError}</p>{/if}
	</form>
</div>
