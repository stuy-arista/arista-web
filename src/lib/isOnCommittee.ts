import { ADMIN_COMMITTEE, type Committee } from "./committees";
import type { RecievedUser } from "./db_types";

/** Whether a user is on a committee. Admins count as being on every committee. */
export function isOnCommittee(user: RecievedUser | undefined, committee: Committee): boolean {
	return (
		!!user && (user.committees.includes(ADMIN_COMMITTEE) || user.committees.includes(committee))
	);
}
