<script lang="ts">
	import { EMAILS } from "$lib/contacts";
	import ContactList from "$lib/components/ContactList.svelte";
	import { Accordion, AccordionItem } from "$lib/skeleton-compat";
	import { schoolYearEnd } from "$lib/schoolYear";
	import { newYorkDayLabel } from "$lib/semesterDates";

	interface Props {
		// The current semester's general requirements, from the database.
		creditTable?: {
			semesterName: string;
			semesterEndsAt?: string;
			requirements: {
				graduationYear: number;
				eventCredits: number;
				tutoringCredits: number;
				otherCredits: number;
			}[];
		} | null;
	}
	let { creditTable = null }: Props = $props();

	const GRADES = ["seniors", "juniors", "sophomores", "freshmen"];
	const grade = (year: number) => GRADES[year - schoolYearEnd()] ?? "";
</script>

<Accordion class="faq-accordion">
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">I am an ARISTA member. Can I receive tutoring?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Absolutely. You can create a tutoring request from the Tutoring page with your ARISTA
				account. You cannot claim your own request.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What are the different types of credits I am required to fulfill?</h3>
		{/snippet}
		{#snippet content()}
			<ul class="list-disc ml-5">
				<li>
					<b>Tutoring:</b> These credits can only be fulfilled through peer-tutoring via the ARISTA website.
					Select a request here.
				</li>
				<li>
					<b>Events:</b> These credits are fulfilled by volunteering for events on the events
					calendar or through PISTE proctoring. These activities range from park clean-ups to
					assisting in nursing homes. All events will be credited within the week they take place.<br
					/><i
						>Note: Open Houses are mandatory events that do not count towards your credit
						fulfillment.</i
					>
				</li>
				<li>
					<b>Other:</b> These credits are fulfilled by submitting study guides or other specific
					opportunities, which this semester include working with some of our partner organizations
					(such as the Writing Center, CS Dojo, or tutoring for PISTE).<br /><i
						>Note: For special opportunities, these definitions can be more malleable and the
						executive council reserves the right to determine what credit category an opportunity
						falls under.</i
					>
				</li>
			</ul>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What are my credit requirements?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				ARISTA's credit requirements differ based on grade and committee affiliation. Credits can
				change yearly based on member breakdown, tutoring request history, and other factors; the
				Executive Committee has the discretion to change requirements and will inform of changes
				with enough notice.{#if creditTable?.requirements.length}
					{" "}Here are the {creditTable.semesterName} requirements for general members:{/if}
			</p>
			{#if creditTable?.requirements.length}
				<table class="faq-table">
					<thead>
						<tr
							><th scope="col">Class of</th><th scope="col">Events</th><th scope="col">Tutoring</th
							><th scope="col">Other</th></tr
						>
					</thead>
					<tbody>
						{#each creditTable.requirements as row (row.graduationYear)}
							<tr
								><td
									>{row.graduationYear}{grade(row.graduationYear)
										? ` (${grade(row.graduationYear)})`
										: ""}</td
								><td>{row.eventCredits}</td><td>{row.tutoringCredits}</td><td>{row.otherCredits}</td
								></tr
							>
						{/each}
					</tbody>
				</table>
			{/if}
			<p>
				Committee members have different requirements. Your home page always shows your exact
				requirements for this semester.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What are ARISTA’s mandatory events?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				ARISTA members are required to attend the following mandatory events. Failing to do so will
				result in a strike:
			</p>
			<ul class="list-disc ml-5">
				<li>
					The Induction Ceremony (formal introduction to ARISTA) and the Awards Ceremony in the
					spring. This will soon be one event, the ARISTA Induction and Awards Ceremony, held in the
					spring.
				</li>
				<li>Open House in the fall.</li>
				<li>Open House in the spring.</li>
			</ul>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How is a strike obtained?</h3>
		{/snippet}
		{#snippet content()}
			<p>A strike will be issued if any of the following occur:</p>
			<ul class="list-disc ml-5">
				<li>Failing to attend an event for which you have signed up.</li>
				<li>Arriving more than 15 minutes late to an event without an approved excuse.</li>
				<li>Failing to cancel an event by email and on the website 72 hours in advance.</li>
				<li>Engaging in inappropriate conduct during an ARISTA-sanctioned event.</li>
			</ul>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What happens if I receive a strike?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				You will be notified by email if a strike is issued. Accumulating three strikes will result
				in removal from ARISTA. Strikes remain on your record for the duration of your ARISTA
				membership, and failure to fulfill credit requirements will also result in expulsion from
				ARISTA, regardless of the number of strikes. You may appeal expulsion in such cases.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">When does the ARISTA semester end?</h3>
		{/snippet}
		{#snippet content()}
			{#if creditTable?.semesterEndsAt}
				<p>
					{creditTable.semesterName} ends {newYorkDayLabel(creditTable.semesterEndsAt)} at 11:59 PM. Credits
					count toward the semester when the event or tutoring session happened, even if they're added
					after it ends.
				</p>
			{:else}
				<p>
					Your home page shows the current semester. Credits count toward the semester when the
					event or tutoring session happened, even if they're added later.
				</p>
			{/if}
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Who can I contact for more questions?</h3>
		{/snippet}
		{#snippet content()}
			<p>For any inquiries not addressed here, please refer to the following contacts:</p>
			<ContactList />
		{/snippet}
	</AccordionItem>

	<!-- TUTORING SECTION -->
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How do I get paired with a tutee?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				To be paired with a tutee, simply claim a tutoring request on the "Tutoring" page of the
				StuyArista website at <a class="anchor" href="/tutoring">stuyarista.org</a>.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Are tutoring requests for one or recurring sessions?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				The tutee has the choice to request a recurring tutor if they wish to meet again. If you
				have time and are willing to coordinate with the tutee, you may meet with them consistently
				and will be credited accordingly.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Can I sign up for multiple tutoring sessions at once?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Yes, you can! We encourage you to, whenever possible, sign up for multiple tutoring
				sessions, if your schedule allows for it.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How can I prepare for a tutoring session as a tutor?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Read the <a class="anchor" href="/tutoring/guide">ARISTA tutoring guide</a> for tips. In general,
				be ready to assist them with past assignments or exams. Evaluate what your tutee needs help with,
				the two general categories falling into content or practice. They typically will need tutoring
				for a test, but sometimes they just want to know how to study. Remember, your tutoring performance
				will be evaluated!
			</p>
			<p>
				To prepare for content review, use your old notes, tests, relevant materials, Google
				Classroom archives, textbooks, Khan Academy, and other resources.
			</p>
			<p>
				To prepare to assist with practice questions, utilize your past resources. If possible, ask
				your tutee to send the materials they’re working on ahead of time, so you can prepare more
				thoroughly.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What do I do once I am paired with a tutee?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Once paired, it’s your responsibility to reach out to your tutee. You can introduce yourself
				via email. Here is a bare bones sample email template to get you started:
			</p>
			<blockquote class="blockquote">
				Hi [Tutee's Name],<br />
				I’m [Your Name], and I will be your [Subject] tutor! I am available to meet on [Day] at [Time
				or Period]. Let me know what times work best for you, and I would love to meet and help with anything
				you have questions about. If possible, it would be helpful for you to send material or specific
				work you need assistance with beforehand so I can prepare for our session.<br />
				Best,<br />
				[Your Name]
			</blockquote>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How are tutoring hours rounded?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Tutoring sessions are rounded to the nearest tenth of an hour. To calculate the total
				duration, divide the total amount of minutes you met by 60, and rounding to the nearest
				tenth.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How do I complete a finished tutoring session?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Your tutee needs to complete the tutoring request on their end. If they have not done so,
				kindly reach out to them and remind them to complete the session on the tutoring page. If
				you have trouble getting in contact with the tutee, please email {EMAILS.ops}.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">
				I claimed a tutoring request by accident/the request is outdated/the tutee no longer needs
				tutoring. What should I do?
			</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Open the session under “Your sessions” on the <a class="anchor" href="/tutoring"
					>tutoring page</a
				>
				and click “Cancel session”. The request goes back into the queue for someone else. If the tutee
				no longer needs help at all, let us know at {EMAILS.ops} so we can remove the request.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">My tutee isn’t replying to my emails.</h3>
		{/snippet}
		{#snippet content()}
			<p>Please forward your email to the tutee to {EMAILS.ops}.</p>
		{/snippet}
	</AccordionItem>

	<!-- EVENTS AND CREDITING -->
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How do I sign up for an event?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				To sign up for an event, visit the calendar on the website. You must receive a confirmation
				email after signing up to confirm your participation. If you are not accepted, you will be
				notified via email that you have been waitlisted.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Do credits carry over semesters?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Rollover is set for each semester by ARISTA administrators. Your credit dashboard shows any
				carryover separately from credits earned during the current semester.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Why haven’t I received credits for ___ event yet?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Please contact {EMAILS.events} regarding crediting for events from the events calendar or {EMAILS.ops}
				for crediting from other opportunities.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">
				Why is the credit requirement not properly accounting for my grade/committee?
			</h3>
		{/snippet}
		{#snippet content()}
			<p>Please contact {EMAILS.ops}.</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Can I transfer credits to another category?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				No, credits cannot be transferred between categories. Tutoring credits, event credits, and
				“other” credits are all tracked separately. However, at the end of the year, you will
				receive a certificate recognizing the accumulation of all of your hours.
			</p>
		{/snippet}
	</AccordionItem>

	<!-- MISC -->
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How much are dues?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Dues are $20 and are required of all ARISTA members to help fund the organization. If dues
				present a financial burden and you qualify for free/reduced lunch, please contact us
				directly via email for assistance. Dues collection typically takes place in the fall, of
				which members are notified via email.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How do I get a stole?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				Stoles will be distributed to graduating seniors who successfully complete the requirements
				for both semesters.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">How are inter-organization events credited?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				If multiple organizations (such as Red Cross, Student Union, Key Club, Caucus)
				simultaneously hold participation in an event with ARISTA, credits will only apply to one
				organization of your choosing, typically ARISTA.
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What is the credit breakdown for PISTE?</h3>
		{/snippet}
		{#snippet content()}
			<ul class="list-disc ml-5">
				<li>
					Tutoring hours count toward “other” credits. Once the “other” credit requirement is
					fulfilled, any remaining tutoring hours will be applied to the events category.
				</li>
				<li>Proctoring hours count toward event credits.</li>
			</ul>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">What grade point average must I maintain to remain an ARISTA member?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				All ARISTA members must keep their average at or above a 92 throughout their entire
				membership in ARISTA; they will be removed if it drops below 92 (no exceptions).
			</p>
		{/snippet}
	</AccordionItem>
	<AccordionItem>
		{#snippet summary()}
			<h3 class="h3">Can I appeal strikes?</h3>
		{/snippet}
		{#snippet content()}
			<p>
				ARISTA members can only appeal strikes from the most recent semester. Strikes do NOT reset
				every year.
			</p>
		{/snippet}
	</AccordionItem>
</Accordion>

<style>
	.faq-table {
		width: 100%;
		max-width: 26rem;
		margin: 0.75rem 0;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	.faq-table th,
	.faq-table td {
		padding: 0.45rem 0.75rem 0.45rem 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.faq-table th {
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}
</style>
