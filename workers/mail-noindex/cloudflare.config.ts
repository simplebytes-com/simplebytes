import { defineConfig, triggers } from "cf/config";

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
export default defineConfig({
	worker: {
		name: "simplebytes-mail-noindex",
		compatibilityDate: "2026-06-27",
		entrypoint: "mail-noindex.js",
		triggers: [
			triggers.fetch({
				pattern: "mail.simplebytes.com/*",
				zone: "simplebytes.com",
			}),
		],
	},
});
