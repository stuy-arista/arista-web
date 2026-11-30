<script lang="ts">
	import { goto, invalidateAll } from "$app/navigation";
	import AdminSubnav from "$lib/components/AdminSubnav.svelte";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();
	const s = $derived(data.stats);

	const n = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
	const weekLabel = (start: string) =>
		new Date(`${start}T12:00:00Z`).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			timeZone: "UTC"
		});

	// Keep the numbers current: reload every minute while the tab is open, and
	// right away when someone comes back to it.
	$effect(() => {
		const refresh = () => {
			if (document.visibilityState === "visible") invalidateAll();
		};
		const timer = setInterval(refresh, 60_000);
		document.addEventListener("visibilitychange", refresh);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", refresh);
		};
	});
</script>

<svelte:head><title>Newsletter stats | ARISTA admin</title></svelte:head>

<main class="page page--tool admin-stats">
	<header class="page-header">
		<div>
			<h1>Admin</h1>
		</div>
	</header>
	<AdminSubnav />

	<section class="block" aria-labelledby="totals-heading">
		<div class="block__head">
			<h2 id="totals-heading" class="section-title">{data.selected.name}</h2>
			<div class="head-controls">
				<label>
					<span class="sr-only">Semester or school year</span>
					<select
						value={data.selected.id}
						onchange={(e) => goto(`?semester=${e.currentTarget.value}`, { keepFocus: true })}
					>
						{#each data.options as option (option.id)}
							<option value={option.id}>{option.name}</option>
						{/each}
					</select>
				</label>
			</div>
		</div>

		<dl class="figures panel">
			<div>
				<dt>Event credits</dt>
				<dd>{n(s.totals.event)}</dd>
			</div>
			<div>
				<dt>Tutoring credits</dt>
				<dd>{n(s.totals.tutoring)}</dd>
			</div>
			<div>
				<dt>Other credits</dt>
				<dd>{n(s.totals.other)}</dd>
			</div>
			<div class="figures__total">
				<dt>All credits</dt>
				<dd>{n(s.totals.total)}</dd>
			</div>
			<div>
				<dt>Different events</dt>
				<dd>{s.events.total}</dd>
			</div>
			<div>
				<dt>Tutoring sessions</dt>
				<dd>{s.sessions.total}</dd>
			</div>
		</dl>
	</section>

	<section class="block" aria-labelledby="weeks-heading">
		<div class="block__head">
			<h2 id="weeks-heading" class="section-title">Week by week</h2>
			<p class="muted">
				Last 7 days: {n(s.lastWeek.total)} credits, {s.lastWeek.sessions.total} sessions
			</p>
		</div>
		<div class="table-container">
			<table class="table">
				<thead>
					<tr>
						<th scope="col">Week of</th>
						<th scope="col">Event</th>
						<th scope="col">Tutoring</th>
						<th scope="col">Other</th>
						<th scope="col">Total</th>
						<th scope="col">Sessions</th>
					</tr>
				</thead>
				<tbody>
					{#each s.weeks as week (week.start)}
						<tr>
							<th scope="row">{weekLabel(week.start)}</th>
							<td>{n(week.event)}</td>
							<td>{n(week.tutoring)}</td>
							<td>{n(week.other)}</td>
							<td>{n(week.total)}</td>
							<td>{week.sessions}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</main>

<style>
	.block + .block {
		margin-top: clamp(2.5rem, 6vw, 4rem);
	}
	.block__head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
		margin-bottom: 1.25rem;
	}
	.head-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: 1.5rem 2rem;
		margin: 0;
		padding: 1.5rem;
	}
	.figures dt {
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.figures dd {
		margin: 0.2rem 0 0;
		font-size: 2rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}
	.figures__total dd {
		color: var(--flame);
	}
</style>
