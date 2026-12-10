import { tick } from "svelte";
import type { SubmitFunction } from "@sveltejs/kit";

import type { ExpandedTutoringMessage } from "$lib/db_types";
import { getModalStore, type ModalSettings } from "$lib/skeleton-compat";

export type TutoringTab = "sessions" | "request" | "queue";

/** Builds the `use:enhance` handler for a form tied to one record id. */
export type EnhanceFactory = (id: string) => SubmitFunction;

export const subjects = [
	"Biology & Environmental Science",
	"Chemistry",
	"Physics",
	"Math",
	"Foreign Language",
	"Social Studies",
	"Computer Science & Technology",
	"English",
	"Music & Art & Health",
	"Others"
];

export const subjectShortNames: Record<string, string> = {
	"Biology & Environmental Science": "Bio & Env Sci",
	"Computer Science & Technology": "CS & Tech",
	"Foreign Language": "Foreign Lang",
	"Social Studies": "S.S.",
	"Music & Art & Health": "Music/Art/Health"
};

// Words that don't tell a tutor what to prepare. A topic made only of these
// ("Unit 3", "test review", "everything") gets a nudge to name the skills.
export const VAGUE_TOPIC_WORDS = new Set(
	"unit units chapter chapters ch lesson lessons topic topics module modules review reviews test tests quiz quizzes exam exams prep studying study for the my a an and of on in to with help pls please everything all above most general stuff things like class homework hw math science english history spanish chem bio physics cs idk".split(
		" "
	)
);

// Like most messaging apps, a time divider appears when a conversation picks
// back up after a pause.
export const CHAT_GAP_MS = 60 * 60 * 1000;

export function waitingFor(created: string) {
	const days = Math.floor((Date.now() - new Date(created).getTime()) / 86_400_000);
	if (days <= 0) return "Today";
	if (days === 1) return "Yesterday";
	return `${days} days ago`;
}

export function messageTimestamp(sentAt: Date | string | undefined, created: string | undefined) {
	const timestamp = sentAt ?? created;
	if (!timestamp) {
		return "Just now";
	}
	const date = new Date(timestamp);
	if (Number.isNaN(date.getTime())) return "Just now";
	const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
	if (date.toDateString() === new Date().toDateString()) return time;
	return `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${time}`;
}

export function messageTimeValue(message: ExpandedTutoringMessage) {
	const timestamp = message.sentAt ?? message.created ?? "";
	const time = new Date(timestamp).getTime();
	return Number.isNaN(time) ? 0 : time;
}

export function compareMessages(a: ExpandedTutoringMessage, b: ExpandedTutoringMessage) {
	const timeDiff = messageTimeValue(a) - messageTimeValue(b);
	return timeDiff === 0 ? a.id.localeCompare(b.id) : timeDiff;
}

export async function compressVerificationImage(file: File): Promise<File> {
	if (!file.type.startsWith("image/") || file.type === "image/gif") {
		return file;
	}
	// Browsers that can't decode a format (like HEIC outside Safari) upload it as is.
	let imageBitmap: ImageBitmap;
	try {
		imageBitmap = await createImageBitmap(file);
	} catch {
		return file;
	}
	const maxDimension = 1600;
	const scale = Math.min(1, maxDimension / Math.max(imageBitmap.width, imageBitmap.height));
	const width = Math.max(1, Math.round(imageBitmap.width * scale));
	const height = Math.max(1, Math.round(imageBitmap.height * scale));
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	if (!context) {
		return file;
	}
	context.drawImage(imageBitmap, 0, 0, width, height);

	const blob = await new Promise<Blob | null>((resolve) => {
		canvas.toBlob(resolve, "image/webp", 0.78);
	});
	imageBitmap.close();

	if (!blob || blob.size >= file.size) {
		return file;
	}

	return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
		type: "image/webp",
		lastModified: Date.now()
	});
}

/** Svelte action: keeps a chat feed pinned to the newest message while the reader is at the bottom. */
export function autoScrollMessages(node: HTMLDivElement, messageCount: number | undefined) {
	let previousCount = messageCount ?? 0;
	let shouldFollowMessages = true;

	function updateFollowState() {
		shouldFollowMessages = node.scrollHeight - node.scrollTop - node.clientHeight < 32;
	}

	async function scrollToBottom(behavior: ScrollBehavior = "auto") {
		await tick();
		node.scrollTo({ top: node.scrollHeight, behavior });
	}

	void scrollToBottom();
	node.addEventListener("scroll", updateFollowState, { passive: true });

	return {
		update(nextCount: number | undefined) {
			const currentCount = nextCount ?? 0;
			if (currentCount !== previousCount && shouldFollowMessages) {
				previousCount = currentCount;
				void scrollToBottom("smooth");
			}
			previousCount = currentCount;
		},
		destroy() {
			node.removeEventListener("scroll", updateFollowState);
		}
	};
}

const modalStore = getModalStore();

// Ask before submitting a destructive form. The form submits through its
// normal enhance handler once the person confirms.
export function confirmBeforeSubmit(event: MouseEvent, settings: ModalSettings) {
	const button = event.currentTarget as HTMLButtonElement;
	event.preventDefault();
	modalStore.trigger({
		...settings,
		response: (approved: boolean) => {
			if (approved) button.form?.requestSubmit(button);
		}
	});
}
