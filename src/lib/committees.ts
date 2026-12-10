// ARISTA's committees, in one place. The site's types, forms, credit rules and
// permission checks all read from here, and `npm run build:hooks` compiles it
// to local_pb/pb_hooks/committees.js so the server can check that its database
// agrees (see committeesCheck.pb.js).
//
// No imports: this has to run inside PocketBase too.
//
// Adding or renaming a committee:
// 1. Edit COMMITTEES (and REQUIREMENT_COMMITTEES if it has its own credit
//    requirements) below. TypeScript then flags every check that needs a look.
// 2. In PocketBase, add the value to users.committees (and, for requirements,
//    creditRequirements.committee) with a migration.
// 3. API rules that name committees in the database: users, events, credits
//    ("admin", "events"); tutoringRequests, tutoringMessages ("admin",
//    "operations"); tutoringSessions, strikes, applications, grading,
//    creditSemesters, creditRequirements, meetings, attendance ("admin").
//    Hooks that check "admin"/"events" by name: authorizationGuards,
//    authorizeEventSignup, attendance, tutoringFraud, tutoringSessionGuards.
// 4. Run `npm run build:hooks` and deploy committees.js; on restart the server
//    logs a warning if the database's committee lists don't match this file.

export const COMMITTEES = ["admin", "events", "operations", "web"] as const;
export type Committee = (typeof COMMITTEES)[number];

/** Members of this committee can act as if they were on every committee. */
export const ADMIN_COMMITTEE: Committee = "admin";

// Committees with their own credit requirements. When someone is on more than
// one, the first one here sets their requirements; members on none use the
// "general" row.
export const REQUIREMENT_COMMITTEES = [
	"web",
	"operations",
	"events"
] as const satisfies readonly Committee[];

/** Every committee value a credit requirement row can have, in display order. */
export const REQUIREMENT_GROUPS = [
	"general",
	"events",
	"operations",
	"web"
] as const satisfies readonly ("general" | (typeof REQUIREMENT_COMMITTEES)[number])[];
export type RequirementGroup = (typeof REQUIREMENT_GROUPS)[number];
