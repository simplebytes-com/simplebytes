# simplebytes-contact

Cloudflare Worker behind the contact / purchase forms on **simplebytes.com**
(the `/contact` form and the MailSupport inline capture on `/tools/mailsupport`).

It validates the submission, verifies Cloudflare Turnstile, then sends two
transactional emails through MailLayer (`mail.simplebytes.com`):

1. **Confirmation** to the person who submitted the form.
2. **Admin notification** to `ADMIN_EMAIL` (`hello@simplebytes.com`), with
   `reply-to` set to the submitter so you can reply directly.

The source here was recovered from the live deployment; keep it as the source of truth.

## Request shape

`POST` JSON: `{ name, email, project, topic, message, website, turnstileToken }`
(`website` is a honeypot — if filled, the request is silently accepted and no mail is sent).

CORS is locked to `https://simplebytes.com`, so it only works from the production
origin (not localhost or preview subdomains).

## Project / topic labels

`PROJECT_LABELS` and `TOPIC_LABELS` in `src/index.js` must stay in sync with the
dropdowns in `../../src/pages/contact.astro`. Unknown values fall back to the raw
string, so nothing breaks if they drift — the email just shows the slug.

## Config

Non-sensitive values live in `wrangler.toml` under `[vars]`:

- `ADMIN_EMAIL` — where admin notifications go
- `FROM_EMAIL` — sender identity used by the MailLayer template

Secrets (set once, persist across deploys, never committed):

```sh
wrangler secret put TURNSTILE_SECRET_KEY
wrangler secret put ADMIN_TEMPLATE_ID
wrangler secret put CONFIRMATION_TEMPLATE_ID
```

> On the original deployment, `ADMIN_TEMPLATE_ID` and `CONFIRMATION_TEMPLATE_ID`
> were plaintext vars. They are used as API keys in the send call, so they are
> promoted to secrets here. **Set them as secrets before the first deploy from
> this project**, otherwise a deploy will drop the old plaintext vars and email
> sending will fail.

## Deploy

```sh
npm install
npm run deploy      # wrangler deploy
```
