<script lang="ts">
	import { enhance } from "$app/forms";
	import type { ExpandedTutoringSession } from "$lib/db_types";
	import { currentUser } from "$lib/pocketbase";
	import {
		autoScrollMessages,
		CHAT_GAP_MS,
		messageTimestamp,
		messageTimeValue,
		type EnhanceFactory
	} from "../helpers";

	interface Props {
		tutoringSession: ExpandedTutoringSession;
		/** Name of the other person in the session. */
		partnerName: string | undefined;
		sending: boolean;
		messageEnhance: EnhanceFactory;
	}

	let { tutoringSession, partnerName, sending, messageEnhance }: Props = $props();
</script>

<section class="chat" aria-label="Messages with {partnerName}">
	{#if tutoringSession.messages?.length}
		<div
			class="chat__feed"
			aria-live="polite"
			use:autoScrollMessages={tutoringSession.messages.length}
		>
			{#each tutoringSession.messages as message, index (message.id)}
				{@const own = message.sender === $currentUser?.id}
				{@const previous = tutoringSession.messages[index - 1]}
				{#if !previous || messageTimeValue(message) - messageTimeValue(previous) > CHAT_GAP_MS}
					<p class="chat__divider">
						<span>{messageTimestamp(message.sentAt, message.created)}</span>
					</p>
				{/if}
				<div
					class="bubble"
					class:bubble--own={own}
					class:bubble--grouped={previous &&
						previous.sender === message.sender &&
						messageTimeValue(message) - messageTimeValue(previous) <= CHAT_GAP_MS}
					title={new Date(message.sentAt ?? message.created ?? "").toLocaleString()}
				>
					{#if !own && !(previous && previous.sender === message.sender && messageTimeValue(message) - messageTimeValue(previous) <= CHAT_GAP_MS)}
						<p class="bubble__name">{message.sender_name}</p>
					{/if}
					<p class="bubble__body">{message.body}</p>
				</div>
			{/each}
		</div>
	{:else}
		<div class="chat__empty">
			<p>Say hi and plan a time. Share links, room numbers, or a Zoom link here.</p>
		</div>
	{/if}
	<form
		method="POST"
		class="chat__composer"
		action={"?/send_tutoring_message&id=" + tutoringSession.id}
		use:enhance={messageEnhance(tutoringSession.id)}
	>
		<label class="sr-only" for={"message-" + tutoringSession.id}>Message</label>
		<textarea
			id={"message-" + tutoringSession.id}
			name="body"
			maxlength="1000"
			rows="2"
			placeholder="Write a message"
			required
			onkeydown={(event) => {
				if (event.key === "Enter" && !event.shiftKey) {
					event.preventDefault();
					(event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
				}
			}}></textarea>
		<button type="submit" class="btn btn-primary" disabled={sending} aria-busy={sending}>
			{sending ? "Sending…" : "Send"}
		</button>
	</form>
</section>

<style>
	.chat {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: min(32rem, 70vh);
		min-height: 22rem;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--radius-field);
		background: var(--surface-sunken);
	}
	.chat__feed {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.chat__divider {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 0.75rem 0 0.25rem;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: center;
	}
	.chat__divider:first-child {
		margin-top: 0;
	}
	.chat__divider::before,
	.chat__divider::after {
		flex: 1;
		height: 1px;
		background: var(--line);
		content: "";
	}
	.bubble--grouped {
		margin-top: -0.3rem;
	}
	.chat__empty {
		display: grid;
		place-items: center;
		padding: 1.5rem;
		color: var(--muted);
		text-align: center;
	}
	.chat__empty p {
		max-width: 22rem;
		margin: 0;
	}
	.bubble {
		max-width: min(85%, 28rem);
		padding: 0.55rem 0.8rem;
		border-radius: 16px 16px 16px 6px;
		background: var(--surface);
		box-shadow: 0 0 0 1px var(--line);
		animation: bubble-in var(--dur-3) var(--ease-out);
	}
	.bubble--own {
		align-self: flex-end;
		border-radius: 16px 16px 6px 16px;
		background: var(--action);
		box-shadow: none;
		color: var(--on-action);
	}
	@keyframes bubble-in {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}
	.bubble p {
		margin: 0;
	}
	.bubble__name {
		margin-bottom: 0.1rem !important;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 650;
	}
	.bubble__body {
		line-height: 1.45;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.chat__composer {
		display: flex;
		align-items: end;
		gap: 0.5rem;
		padding: 0.6rem;
		border-top: 1px solid var(--line);
		background: var(--surface);
	}
	.chat__composer textarea {
		min-height: 2.75rem !important;
		max-height: 8rem;
		border-radius: 20px !important;
		resize: none !important;
	}
</style>
