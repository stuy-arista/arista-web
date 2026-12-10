<script lang="ts">
	import { preventDefault } from "svelte/legacy";
	import { deserialize, applyAction } from "$app/forms";
	import { invalidateAll } from "$app/navigation";
	import { getModalStore, type ModalSettings } from "$lib/skeleton-compat";
	import type { ActionResult } from "@sveltejs/kit";

	interface Props {
		eventId: string;
	}

	let { eventId }: Props = $props();

	const modalStore = getModalStore();

	async function handleDeleteEvent(event: Event) {
		const confirmDelete: ModalSettings = {
			type: "confirm",
			title: "Delete event?",
			body: "This removes the event and everyone's sign-ups. It can't be undone.",
			confirmLabel: "Delete event",
			danger: true,
			response: async (r: boolean) => {
				if (r) {
					const fdata = new FormData();
					const response = await fetch(`/events/view/${eventId}?/delete_event`, {
						method: "POST",
						body: fdata
					});

					const result: ActionResult = deserialize(await response.text());

					if (result.type === "success") {
						// rerun all `load` functions, following the successful update
						await invalidateAll();
					}
					applyAction(result);
				}
			}
		};
		modalStore.trigger(confirmDelete);
	}
</script>

<div class="organizer__danger">
	<div>
		<h3>Delete this event</h3>
		<p>This removes the event and its sign-ups. It can't be undone.</p>
	</div>
	<form method="POST" onsubmit={preventDefault(handleDeleteEvent)} action="?/delete_event">
		<button type="submit" class="btn btn-danger">Delete event</button>
	</form>
</div>

<style>
	/* Section heading style, shared with the other organizer panels. */
	:global(.organizer) h3 {
		font-family: var(--font-text);
		font-size: var(--text-base);
		font-weight: 650;
		letter-spacing: 0;
	}
	.organizer__danger {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1rem;
		padding: 1.1rem 1.25rem;
		border: 1px solid color-mix(in srgb, var(--danger) 35%, var(--line));
		border-radius: var(--radius-panel);
	}
	.organizer__danger p {
		margin: 0.2rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}
</style>
