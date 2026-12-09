import { defineConfig, triggers } from "cf/config";

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
export default defineConfig({
	worker: {
		name: "simplebytes-www-redirect",
		compatibilityDate: "2026-06-27",
		entrypoint: "www-to-apex.js",
		triggers: [
			triggers.fetch({
				pattern: "www.simplebytes.com/*",
				zone: "simplebytes.com",
			}),
		],
	},
});
