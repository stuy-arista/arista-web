<script lang="ts">
	import { untrack } from "svelte";
	import { run } from "svelte/legacy";

	import { afterNavigate, invalidateAll, replaceState } from "$app/navigation";
	import { page } from "$app/state";
	import type {
		ExpandedTutoringMessage,
		ExpandedTutoringSession,
		RecievedTutoringRequest
	} from "$lib/db_types";
	import { isOnCommittee } from "$lib/isOnCommittee";
	import { currentUser, pb } from "$lib/pocketbase";
	import type { PageData } from "./$types";
	import { superForm } from "sveltekit-superforms";
	import RequestHelpPanel from "./components/RequestHelpPanel.svelte";
	import RequestQueuePanel from "./components/RequestQueuePanel.svelte";
	import SessionCard from "./components/SessionCard.svelte";
	import TutoringTabs from "./components/TutoringTabs.svelte";
	import { compareMessages, compressVerificationImage, type TutoringTab } from "./helpers";
	import { PendingIds } from "./pending.svelte";

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let tutoringSessions: ExpandedTutoringSession[] = $state([]);
	let myTutoringRequests: RecievedTutoringRequest[] = $derived(
		data.tutoringRequests.filter((v) => v.tutee == $currentUser?.id && !v.isClaimed)
	);

	let selectedSubject = $state("All");
	let activeTutoringTab = $state<TutoringTab>("sessions");
	let initialTutoringTabResolved = $state(false);
	// replaceState throws if it runs before the router starts, which kills the tab effect.
	let routerReady = $state(false);
	afterNavigate(() => (routerReady = true));

	// Separate requests into priority (2+ days old) and recent
	let priorityRequests: RecievedTutoringRequest[] = $state([]);
	let recentRequests: RecievedTutoringRequest[] = $state([]);
	let canDeleteTutoringRequests = $state(false);
	const claimingIds = new PendingIds();
	const deletingRequestIds = new PendingIds();
	const cancelingSessionIds = new PendingIds();
	const sendingMessageSessionIds = new PendingIds();
	const uploadingVerificationSessionIds = new PendingIds();
	let tutoringSessionSubscriptionKey = $derived(
		data.tutoringSessions
			.map((session) => session.id)
			.sort()
			.join(",")
	);

	run(() => {
		const twoDaysAgo = new Date();
		twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

		priorityRequests = data.tutoringRequests.filter(
			(request) =>
				new Date(request.created) <= twoDaysAgo &&
				(selectedSubject === "All" || request.subject === selectedSubject)
		);
		recentRequests = data.tutoringRequests.filter(
			(request) =>
				new Date(request.created) > twoDaysAgo &&
				(selectedSubject === "All" || request.subject === selectedSubject)
		);
	});

	run(() => {
		canDeleteTutoringRequests = isOnCommittee($currentUser, "operations");
	});

	$effect(() => {
		tutoringSessions = data.tutoringSessions.map((session) => ({
			...session,
			messages: [...(session.messages ?? [])].sort(compareMessages)
		}));
	});

	$effect(() => {
		if (initialTutoringTabResolved || !$currentUser) return;
		const requested = page.url.searchParams.get("tab");
		const allowed: TutoringTab[] = $currentUser.member
			? ["sessions", "request", "queue"]
			: ["sessions", "request"];
		activeTutoringTab = allowed.includes(requested as TutoringTab)
			? (requested as TutoringTab)
			: data.tutoringSessions.length
				? "sessions"
				: $currentUser.member
					? "queue"
					: "request";
		initialTutoringTabResolved = true;
	});

	// Keep the open tab in the URL so a refresh or shared link opens the same tab.
	$effect(() => {
		if (!initialTutoringTabResolved || !routerReady) return;
		const tab = activeTutoringTab;
		const url = new URL(page.url);
		if (url.searchParams.get("tab") === tab) return;
		url.searchParams.set("tab", tab);
		replaceState(url, page.state);
	});

	$effect(() => {
		const sessionIds = tutoringSessionSubscriptionKey
			.split(",")
			.filter((sessionId) => sessionId.length > 0);
		if (sessionIds.length === 0 || typeof window === "undefined") {
			return;
		}

		let active = true;
		let unsubscribe: (() => Promise<void>) | undefined;
		const syncMessages = async () => {
			try {
				const response = await fetch(
					`/tutoring/messages?sessionIds=${encodeURIComponent(sessionIds.join(","))}`
				);
				if (!response.ok || !active) {
					return;
				}
				const payload = (await response.json()) as { messages?: ExpandedTutoringMessage[] };
				for (const message of payload.messages ?? []) {
					addMessageToSession(message);
				}
			} catch (error) {
				console.error("Failed to synchronize tutoring messages", error);
			}
		};

		const startSubscription = async () => {
			try {
				unsubscribe = await pb.collection("tutoringMessages").subscribe(
					"*",
					({ action, record }) => {
						if (!active || action !== "create") return;
						const message = record as unknown as ExpandedTutoringMessage;
						if (sessionIds.includes(message.session)) addMessageToSession(message);
					},
					{ filter: sessionIds.map((sessionId) => `session="${sessionId}"`).join(" || ") }
				);
			} catch (error) {
				console.error("Failed to start live tutoring messages", error);
			}
		};

		void startSubscription();
		// PocketBase realtime is the primary path. Keep a quiet recovery sync for
		// school networks or suspended mobile tabs that temporarily drop SSE.
		const fallbackIntervalId = window.setInterval(() => {
			if (!document.hidden) void syncMessages();
		}, 30000);
		const onVisibilityChange = () => {
			if (!document.hidden) void syncMessages();
		};
		document.addEventListener("visibilitychange", onVisibilityChange);
		return () => {
			active = false;
			void unsubscribe?.();
			window.clearInterval(fallbackIntervalId);
			document.removeEventListener("visibilitychange", onVisibilityChange);
		};
	});

	// Both form objects live here, not in the tab components, so their state
	// survives switching tabs.
	const requestTutoringFormObj = superForm(
		untrack(() => data.requestTutoringForm),
		{ resetForm: true }
	);
	const finishTutoringFormObj = superForm(
		untrack(() => data.finishTutoringSessionForm),
		{ resetForm: true }
	);

	// Enhance handler for a form that should drop double submits and reload page
	// data when it succeeds (claim, cancel, delete).
	function invalidatingEnhance(pending: PendingIds) {
		return (id: string) =>
			async ({ cancel }: { cancel: () => void }) => {
				if (pending.has(id)) {
					cancel();
					return;
				}
				pending.set(id, true);
				return async ({
					result,
					update
				}: {
					result: { type: string };
					update: () => Promise<void>;
				}) => {
					try {
						await update();
						if (result.type === "success") {
							await invalidateAll();
						}
					} finally {
						pending.set(id, false);
					}
				};
			};
	}

	const claimEnhance = invalidatingEnhance(claimingIds);
	const cancelEnhance = invalidatingEnhance(cancelingSessionIds);
	const deleteRequestEnhance = invalidatingEnhance(deletingRequestIds);

	function messageEnhance(id: string) {
		return async ({ cancel }: { cancel: () => void }) => {
			if (sendingMessageSessionIds.has(id)) {
				cancel();
				return;
			}
			sendingMessageSessionIds.set(id, true);
			return async ({
				result,
				update
			}: {
				result: { type: string; data?: { createdMessage?: ExpandedTutoringMessage } };
				update: (options?: { reset?: boolean; invalidateAll?: boolean }) => Promise<void>;
			}) => {
				try {
					await update({ reset: true, invalidateAll: false });
					if (result.type === "success" && result.data?.createdMessage) {
						addMessageToSession(result.data.createdMessage);
					}
				} finally {
					sendingMessageSessionIds.set(id, false);
				}
			};
		};
	}

	function verificationEnhance(id: string) {
		return async ({ formData, cancel }: { formData: FormData; cancel: () => void }) => {
			if (uploadingVerificationSessionIds.has(id)) {
				cancel();
				return;
			}
			uploadingVerificationSessionIds.set(id, true);
			const file = formData.get("verificationImage");
			if (file instanceof File && file.size > 0) {
				const compressedFile = await compressVerificationImage(file);
				formData.set("verificationImage", compressedFile);
			}
			return async ({ update }: { update: () => Promise<void> }) => {
				try {
					await update();
					await invalidateAll();
				} finally {
					uploadingVerificationSessionIds.set(id, false);
				}
			};
		};
	}

	function addMessageToSession(message: ExpandedTutoringMessage) {
		tutoringSessions = tutoringSessions.map((session) => {
			if (session.id !== message.session) {
				return session;
			}
			if (session.messages?.some((existing) => existing.id === message.id)) {
				return session;
			}
			const sender_name =
				message.sender_name ??
				(message.sender === session.tutor ? session.tutor_name : session.tutee_name);
			return {
				...session,
				messages: [...(session.messages ?? []), { ...message, sender_name }].sort(compareMessages)
			};
		});
	}

	const openRequestCount = $derived(priorityRequests.length + recentRequests.length);
</script>

<svelte:head><title>Tutoring | ARISTA</title></svelte:head>

<main class="page tutoring">
	<header class="page-header">
		<div>
			<h1>Tutoring</h1>
		</div>
		{#if $currentUser?.member}
			<div class="page-header__actions">
				<a href="/tutoring/guide" class="btn">Tutoring guide</a>
			</div>
		{/if}
	</header>

	<TutoringTabs
		bind:activeTab={activeTutoringTab}
		sessionCount={tutoringSessions.length}
		{openRequestCount}
		isMember={!!$currentUser?.member}
	/>

	{#if activeTutoringTab === "sessions"}
		<section class="tab-panel" aria-label="Your tutoring sessions">
			{#if tutoringSessions.length == 0}
				<div class="empty-state">
					<h2>No sessions yet.</h2>
					{#if $currentUser?.member}
						<p>Claim an open request and the conversation with your tutee will show up here.</p>
						<button
							type="button"
							class="btn btn-primary"
							onclick={() => (activeTutoringTab = "queue")}>See open requests</button
						>
					{:else}
						<p>Once a tutor picks up your request, you'll be able to message them here.</p>
						<button
							type="button"
							class="btn btn-primary"
							onclick={() => (activeTutoringTab = "request")}>Ask for help</button
						>
					{/if}
				</div>
			{:else}
				<div class="sessions">
					{#each tutoringSessions as tutoringSession (tutoringSession.id)}
						<SessionCard
							{tutoringSession}
							{finishTutoringFormObj}
							canceling={cancelingSessionIds.has(tutoringSession.id)}
							uploadingVerification={uploadingVerificationSessionIds.has(tutoringSession.id)}
							sendingMessage={sendingMessageSessionIds.has(tutoringSession.id)}
							{cancelEnhance}
							{verificationEnhance}
							{messageEnhance}
						/>
					{/each}
				</div>
			{/if}
		</section>
	{/if}

	{#if activeTutoringTab === "request"}
		<section class="tab-panel ask" aria-labelledby="ask-title">
			<RequestHelpPanel
				{requestTutoringFormObj}
				{myTutoringRequests}
				{deletingRequestIds}
				{deleteRequestEnhance}
			/>
		</section>
	{/if}

	{#if activeTutoringTab === "queue" && $currentUser?.member}
		<section class="tab-panel" aria-label="Open tutoring requests">
			<RequestQueuePanel
				bind:selectedSubject
				{priorityRequests}
				{recentRequests}
				totalRequestCount={data.tutoringRequests.length}
				{canDeleteTutoringRequests}
				{claimingIds}
				{deletingRequestIds}
				{claimEnhance}
				{deleteRequestEnhance}
			/>
		</section>
	{/if}
</main>

<style>
	.tutoring {
		width: min(var(--tool-width), 100% - 2 * var(--gutter));
	}

	.tab-panel {
		animation: panel-in var(--dur-3) var(--ease-out);
	}
	@keyframes panel-in {
		from {
			opacity: 0;
		}
	}

	.sessions {
		display: grid;
		gap: 1.25rem;
	}

	.ask {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(16rem, 4fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 900px) {
		.ask {
			grid-template-columns: 1fr;
		}
	}
</style>
