// Compiles shared site code into plain JavaScript PocketBase hooks can load
// with require(), so the server's emails use the same rules and contacts as
// the website. Run after changing any file listed below:
//   npm run build:hooks
// then copy the generated files in local_pb/pb_hooks to the server's pb_hooks.
import { build } from "esbuild";

const shared = ["creditRules", "contacts", "committees", "site"];

for (const name of shared) {
	await build({
		entryPoints: [`src/lib/${name}.ts`],
		outfile: `local_pb/pb_hooks/${name}.js`,
		bundle: true,
		format: "cjs",
		platform: "neutral",
		target: "es2017",
		banner: {
			js: `// GENERATED from src/lib/${name}.ts by \`npm run build:hooks\`. Don't edit this file.`
		}
	});
	console.log(`Wrote local_pb/pb_hooks/${name}.js`);
}
