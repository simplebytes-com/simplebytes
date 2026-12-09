import { bindings, defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .dev.vars.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
	worker: {
		name: "simplebytes-contact",
		compatibilityDate: "2024-01-01",
		entrypoint: "src/index.js",
		env: {
			ADMIN_EMAIL: bindings.text("hello@simplebytes.com"),
			FROM_EMAIL: bindings.text("noreply@simplebytes.com"),
			SUBMISSIONS: bindings.kv({
				id: "1ef74d0d5a994477848a453437032a46",
			}),
		},
	},
});
