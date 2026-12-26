// The study guide library's top-level folders, read from Drive's public folder
// view so the page can list them itself instead of waiting on Drive's embed.

export const STUDY_GUIDES_FOLDER = "1be4chwo7CKO5FMtIEnk-M9HyczaV9zUb";

export type StudyGuideFolder = { name: string; href: string };

const FRESH_MS = 60 * 60 * 1000;
let cached: { folders: StudyGuideFolder[]; at: number } | null = null;
let pending: Promise<StudyGuideFolder[] | null> | null = null;

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (value: string) =>
	value
		.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
		.replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
		.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => entities[name]);

export function parseFolderView(html: string): StudyGuideFolder[] {
	return html
		.split('class="flip-entry"')
		.slice(1)
		.flatMap((entry) => {
			const href = decode(/<a href="([^"]+)"/.exec(entry)?.[1] ?? "");
			const name = decode(/class="flip-entry-title">([^<]*)/.exec(entry)?.[1] ?? "").trim();
			return name && /^https:\/\/(drive|docs)\.google\.com\//.test(href) ? [{ name, href }] : [];
		});
}

async function refresh(): Promise<StudyGuideFolder[] | null> {
	try {
		const response = await fetch(
			`https://drive.google.com/embeddedfolderview?id=${STUDY_GUIDES_FOLDER}`,
			{ signal: AbortSignal.timeout(4000) }
		);
		const folders = response.ok ? parseFolderView(await response.text()) : [];
		if (folders.length > 0) cached = { folders, at: Date.now() };
	} catch {
		// Keep the last good list, or let the page fall back to Drive's embed.
	}
	return cached?.folders ?? null;
}

/** The folders right away if we have them, a promise if not. Null means Drive couldn't be read. */
export function getStudyGuideFolders() {
	if (!cached || Date.now() - cached.at > FRESH_MS) {
		pending ??= refresh().finally(() => (pending = null));
	}
	return cached?.folders ?? pending;
}
