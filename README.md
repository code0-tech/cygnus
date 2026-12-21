# Cygnus

Use Node.js 24 or later. Run npm ci, npm run cms:access and npm run cms:dev. Open http://127.0.0.1:3212/admin and use the username and CYGNUS_ACCESS_KEY in the private file printed by the access command. npm run dev uses the default Next port. The vendored CMS package was built from packages/cms in the sibling CMS project.

## Content

Each record lives in `content/collections/<collection>/<id>.json` with its available language variants. Each global lives in `content/globals/<slug>.json`. The CMS maintains locale-specific record order and the list of globals in `content/manifest.json`. Media files live in `public/cygnus`. The source is the portable export from 2026-12-18. English is the fallback for absent German variants. Keep the original export separate. For a fresh import into an empty destination run npm run cms:ingest -- EXPORT MEDIA_DIRECTORY followed by npm run cms:match -- MEDIA_DIRECTORY. Check the source before importing.

Run npm run cms:audit to list unresolved references and files. Production publishing and Action imports require a clean audit. During local development only, existing issues can remain while editing. A new blocker prevents publication. Missing images use public/missing-media.png. Do not substitute similarly named assets without checking them.

The editor stores drafts, history and private previews under .cygnus. Publish updates changed files after checking its revision. It never pushes to Git. The frontend uses the generated portable types from the CMS package and the CMS React renderer for Lexical documents. The legacy database schema and migrations remain in Git history. Neither the website nor the editor needs a database.

## Caching

The CMS keeps one published index per workspace and checks the file stamp on reads. Import and publish perform the full audit. Draft frames use an independent index. Public pages use on-demand ISR with a five-minute fallback. Tags follow the collections, globals and related content each route reads. Editor publication and Action imports expire affected tags immediately. External file replacements may take an ISR interval and a regeneration to appear on cached pages.

Authenticated iframe previews enable Next Draft Mode. The preview also requires a valid CMS session. Sign out to clear the bypass cookie. Keep checkout, licenses and editor routes dynamic.

## Deployment

Run npm run build followed by npm run standalone. The build copies the current snapshot into .next/standalone. Provide SERVER_URL as the public HTTPS origin, CYGNUS_USERNAME, CYGNUS_ACCESS_KEY (at least 24 characters) and CYGNUS_SECRET (at least 32 characters) through the deployment environment. Use independent random secrets. The existing SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_FROM_EMAIL and CONTACT_TO_EMAIL settings control contact and application mail. ACTIONS_IMPORT_SECRET protects the module import endpoint.

Retain PAYLOAD_SECRET for the existing guest checkout session logic. It is independent of CMS authentication.

Use a single writer. Persist content, public/cygnus, .cygnus and the user registry under the service account's home directory in .cygnus. In Docker the application root is /cygnus. Seed volumes before first startup and back up live files before rebuilding or replacing containers. Standalone changes do not flow back into the source checkout. Keep private state outside Git and images. Check the audit before release.
