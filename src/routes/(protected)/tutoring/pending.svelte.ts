/**
 * Reactive set of record ids with a form submission in flight. Used to disable
 * buttons and drop double submits while a request is pending.
 */
export class PendingIds {
	#ids = $state(new Set<string>());

	has(id: string) {
		return this.#ids.has(id);
	}

	set(id: string, isPending: boolean) {
		const next = new Set(this.#ids);
		if (isPending) {
			next.add(id);
		} else {
			next.delete(id);
		}
		this.#ids = next;
	}
}
