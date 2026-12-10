// Credit semesters can have a start and an end. A credit belongs to the
// semester whose dates cover the day the work happened. Days are New York days:
// a semester that ends January 31 runs until 11:59:59 PM Eastern that night.

type Dated = { id: string; active?: boolean; startsAt?: string; endsAt?: string };

const ZONE = "America/New_York";

function parse(value: string | Date | undefined | null): Date | null {
	if (!value) return null;
	const date = value instanceof Date ? value : new Date(String(value).replace(" ", "T"));
	return Number.isNaN(date.getTime()) ? null : date;
}

// Minutes New York is behind UTC at a moment (300 in winter, 240 in summer).
function newYorkOffsetMinutes(at: Date) {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat("en-US", {
			timeZone: ZONE,
			hourCycle: "h23",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		})
			.formatToParts(at)
			.map((part) => [part.type, part.value])
	);
	const asUtc = Date.UTC(
		Number(parts.year),
		Number(parts.month) - 1,
		Number(parts.day),
		Number(parts.hour),
		Number(parts.minute),
		Number(parts.second)
	);
	return Math.round((at.getTime() - asUtc) / 60000);
}

/** "2027-01-31" → the UTC moment that day starts (or ends) in New York. */
export function newYorkDayBoundary(day: string, edge: "start" | "end"): string | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.trim());
	if (!match) return null;
	const [year, month, date] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
	const wall =
		edge === "start" ? Date.UTC(year, month, date) : Date.UTC(year, month, date, 23, 59, 59, 999);
	// Guess with the offset at that wall time, then correct once for DST edges.
	let utc = wall + newYorkOffsetMinutes(new Date(wall)) * 60000;
	utc = wall + newYorkOffsetMinutes(new Date(utc)) * 60000;
	return new Date(utc).toISOString();
}

/** A stored date → "2027-01-31" in New York, for date inputs. */
export function newYorkDay(value: string | undefined | null): string {
	const date = parse(value);
	if (!date) return "";
	return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(date);
}

/** A stored date → "Jan 31, 2027", for display. */
export function newYorkDayLabel(value: string | undefined | null): string {
	const date = parse(value);
	if (!date) return "";
	return new Intl.DateTimeFormat("en-US", {
		timeZone: ZONE,
		month: "short",
		day: "numeric",
		year: "numeric"
	}).format(date);
}

/**
 * The semester covering a moment. A missing start or end is open-ended. When
 * none covers it (or no date is given), the active semester.
 */
export function semesterForDate<T extends Dated>(
	semesters: T[],
	when?: string | Date | null
): T | undefined {
	const at = parse(when ?? null);
	if (at) {
		const covering = semesters.filter((semester) => {
			const start = parse(semester.startsAt);
			const end = parse(semester.endsAt);
			if (!start && !end) return false;
			return (!start || start <= at) && (!end || at <= end);
		});
		if (covering.length) {
			// Overlaps shouldn't happen; if they do, the one that started last wins.
			return covering.sort(
				(a, b) => (parse(b.startsAt)?.getTime() ?? 0) - (parse(a.startsAt)?.getTime() ?? 0)
			)[0];
		}
	}
	return semesters.find((semester) => semester.active);
}
