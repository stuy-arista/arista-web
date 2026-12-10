// ARISTA's shared inboxes and who reads each one. Update names here when the
// board changes; the FAQs, footer and help links all read from this file.
// The server's emails use a compiled copy (npm run build:hooks).

export const EMAILS = {
	main: "stuyaristanyc@gmail.com",
	ops: "stuyaristanycops@gmail.com",
	// The VP of Events & Service's inbox.
	events: "stuyaristanycevents@gmail.com",
	// The events committee's inbox, for organizations that want volunteers.
	eventsCommittee: "aristaeventscommittee@gmail.com",
	web: "stuyaristanycweb@gmail.com"
} as const;

export type Contact = { email: string; name: string; role: string; about: string };

export const CONTACTS: Contact[] = [
	{
		email: EMAILS.main,
		name: "Aidan Zeleniy",
		role: "President",
		about:
			"This is the main contact for anything ARISTA-related that doesn’t fit into the other categories. If you’re not sure who to email, start here."
	},
	{
		email: EMAILS.ops,
		name: "Emma Musyuk",
		role: "Vice President of Operations",
		about:
			"For questions about tutoring logistics, credit tracking, study guides, academic resources, PISTE, or anything related to how ARISTA runs behind the scenes. If you’re an ARISTA member with concerns about your credits, this is the place to ask."
	},
	{
		email: EMAILS.events,
		name: "Eric Lam",
		role: "Vice President of Events & Service",
		about:
			"If you have questions about an ARISTA event, whether it's logistics, sign-ups, or a credit discrepancy, email here. If your question is about a specific event, it helps to reach out to the event leader directly."
	},
	{
		email: EMAILS.web,
		name: "Mekot Sarder",
		role: "Vice President of Web Development",
		about:
			"For any problems with the ARISTA website, suggestions for improvements, or updates that need to be made. If something looks off or isn't working, let us know."
	}
];
