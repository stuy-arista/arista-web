import { getStudyGuideFolders } from "$lib/server/studyGuides";

// Not awaited: the page shows right away and the list streams in if it isn't cached.
export const load = () => ({ studyGuides: getStudyGuideFolders() });
