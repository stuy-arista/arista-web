<script lang="ts">
	import DocumentViewer from "$lib/components/DocumentViewer.svelte";
	import { REPORT_PDF, REPORT_YEAR } from "$lib/yearly";
</script>

<DocumentViewer
	title="{REPORT_YEAR} annual report"
	src={REPORT_PDF}
	backHref="/about"
	backLabel="Back to About"
/>
