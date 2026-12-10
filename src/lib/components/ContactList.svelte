<script lang="ts">
	import { CONTACTS } from "$lib/contacts";
</script>

<ul class="mt-1 list-disc list-inside [&_ul]:list-[revert]">
	{#each CONTACTS as contact (contact.email)}
		<li>
			{contact.email}<br />{contact.name}, {contact.role}<br />{contact.about}
		</li>
	{/each}
</ul>
