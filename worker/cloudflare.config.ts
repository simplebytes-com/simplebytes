import { bindings, defineConfig } from "cf/config";

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
export default defineConfig({
	accountId: "4963e2d7410e0650e45f31d098a84880",
	worker: {
		name: "simplebytes-contact",
		compatibilityDate: "2024-01-01",
		entrypoint: "contact-form.js",
		env: {
			ADMIN_EMAIL: bindings.text("hello@simplebytes.com"),
			FROM_EMAIL: bindings.text("noreply@simplebytes.com"),
			CONFIRMATION_TEMPLATE_ID: bindings.text("txn_694fabb3055c3457fb7a84bd_mjo4ctu0"),
			ADMIN_TEMPLATE_ID: bindings.text("txn_694faf26055c3457fb7a84dc_mjo4vraw"),
		},
	},
});
