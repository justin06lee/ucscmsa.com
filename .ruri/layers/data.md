# ucscmsa.com — Data

One layer of ucscmsa.com's stack, owning `lib/db/, drizzle/, drizzle.config.ts, scripts/migrate.ts, scripts/seed-local.ts, scripts/screenshots.ts, scripts/optimize-logo.ts, lib/import/apply.ts, app/api/import/events/route.ts, scripts/demo-video.ts, scripts/db-inspect.ts, scripts/db-backup.ts, scripts/demo-kit.ts, scripts/events-demo.ts`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer data` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer data add|set|drop <section> …`. Where it and the code disagree, the code is right.

Drizzle schema, libSQL/Turso connection, migrations, event queries and import writes live here, along with Blob flyer storage and local seed/demo/backup scripts. Migrations are generated and applied in order; inspect and back up production before changes. Range queries pre-filter before recurrence expansion; imports match source and sourceId. Migration 0010 adds playbook_categories, playbook_steps and timelines (queries in lib/playbook-db.ts); the older guides, card_versions and task_templates tables stay in place, unused by the Playbook.

## Where to change what

- **Event and occurrence data (range, upcoming, and past queries):** lib/db/queries.ts, lib/db/schema.ts
- **Event links field (kind, label, url):** lib/db/schema.ts, lib/db/queries.ts
- **Event flyer images (upload, Blob storage, serving, cleanup):** lib/db/schema.ts, next.config.ts
- **Database schema (tables, columns, indexes, constraints):** lib/db/schema.ts, drizzle/0002_melodic_redwing.sql
- **Schema migrations (adding or changing tables):** drizzle.config.ts, drizzle/0002_melodic_redwing.sql, scripts/migrate.ts
- **Event import API (batch upsert, cancel, restore, dry run, sitemap refresh):** app/api/import/events/route.ts, lib/import/apply.ts
- **Database connection and client setup:** lib/db/client.ts, drizzle.config.ts
- **Local seed data for screenshots, e2e, and Lighthouse:** scripts/seed-local.ts, scripts/screenshots.ts
- **Demo video recording script:** scripts/demo-video.ts
- **Logo asset optimization:** scripts/optimize-logo.ts
- **Database inspection and backup (row counts, migrations, dump and restore check):** scripts/db-backup.ts, scripts/db-inspect.ts

## How it works

- **Schema change and migration:** Edit the table definition in lib/db/schema.ts → Generate a new SQL migration with drizzle-kit using drizzle.config.ts → Review the generated file in drizzle/ (new numbered .sql file) → Apply it with scripts/migrate.ts against TURSO_DATABASE_URL (or file:./local.db by default) → Update queries in lib/db/queries.ts to match the new columns
- **Production backup before a migration:** Run scripts/db-inspect.ts to read recorded migrations, row counts, and foreign key status (no row contents printed) → Run scripts/db-backup.ts to write an owner-only SQL dump → The same script restores the dump into a scratch database and compares every table's row count → Apply pending migrations with scripts/migrate.ts → Inspect again and compare row counts before and after
- **Event flyer image upload:** An admin action (uploadEventImages) receives the file for an event → The format is detected from the file content, and other types or images over 50 megapixels are refused → The image is re-encoded with metadata removed into card (480), page (1200), and full (2000) WebP sizes → Each size is stored through lib/storage.ts under flyers/<eventId>/ with stable paths → The ordered image list with Blob URLs is saved to events.images → Removing an image or deleting an event deletes its files through lib/storage.ts
- **Event import batch:** A client POSTs a batch to /api/import/events with a bearer token → The route checks the token and validates the batch → lib/import/apply.ts applies the upsert, cancel, and restore items, each matched on (source, sourceId) → With dryRun set to true, the batch is evaluated and nothing is written
- **Event range read:** Caller passes a rangeStart and rangeEnd Date to getOccurrencesInRange in lib/db/queries.ts → Query selects events overlapping the range: non-recurring by end time, recurring by until date → Results are ordered by start time and capped at 5000 rows → Rows are expanded into occurrences by lib/rrule-lite.ts outside this layer

## Key files

- lib/db/schema.ts — Drizzle table definitions for Auth.js, events, RSVPs, cancellations, admins, and prayer cache
- lib/db/queries.ts — range, upcoming, and past occurrence reads over events
- lib/db/client.ts — libSQL client and Drizzle instance from TURSO_DATABASE_URL
- lib/storage.ts — Blob adapter for flyer files behind put, get URL, and delete
- app/api/import/events/route.ts — bearer-token POST endpoint for event import batches, with cache revalidation after writes
- lib/import/apply.ts — applies import upserts, cancels, and restores keyed on source and sourceId
- next.config.ts — allows the Blob host for next/image flyer serving
- drizzle/0002_melodic_redwing.sql — latest migration adding admin_removals and rebuilding events
- drizzle/0001_yellow_sharon_ventura.sql — indexes and rebuilt event_cancellations with date format check
- drizzle/0000_massive_blackheart.sql — initial schema for auth, admin, and event tables
- drizzle.config.ts — drizzle-kit settings for the turso dialect and schema path

## Rules and traps

- Never point seed-local.ts at a remote database; it accepts file: URLs only
- Migrations that rebuild a table (see drizzle/0001 and 0002) turn PRAGMA foreign_keys off and back on; keep that pattern when hand-editing generated SQL
- The events query caps results at 5000 rows; a range that exceeds it is silently truncated
- Non-recurring events match by end time overlapping the range, while recurring events match by recurrence_until, so both branches must stay in sync when the filter changes
- client.ts throws at import if TURSO_DATABASE_URL is unset
- Import items must reuse a stable sourceId for the same source event, so a re-sent batch updates the existing row instead of creating a duplicate
- Import times are Santa Cruz wall-clock times, not UTC; payloads must not be sent in UTC
- On Vercel, revalidatePath("/sitemap.xml") from the import route does not refresh the sitemap, so imported events appear in /sitemap.xml only after its hourly revalidation
- events.links (migration 0005) is JSON [{kind,label,url}], max 5, label optional with a default per kind, checked by eventLinks in lib/event-rules.ts; an import upsert replaces the list (leaving links out clears it); the admin form changes links only when it sends linkUrl fields, so a form without them never wipes imported links
- events.images (migration 0006) is the ordered image list as JSON with Blob URLs; import upserts never touch it; every removal and event delete must also delete the files under flyers/<eventId>/ (lib/storage.ts)
- Timeline ticks write one item in place with json_set (setItemDone in lib/playbook-db.ts), because the owner and the step's assignee can tick at once; don't go back to rewriting the whole items array for ticks

## What it talks to

- Domain logic — rrule-lite.ts expands the rows returned by queries.ts into occurrences
- Auth and access — Auth.js tables in schema.ts back the Drizzle adapter for sign-in and sessions
- Admin UI and Calendar UI — server actions and pages call the query helpers and write through the schema
- Frontend — admin actions uploadEventImages, setEventImages, and removeEventImage define the image and link field contract, and next/image serves flyers from the Blob host
- Storage — flyer files are written to Vercel Blob through the put, get URL, and delete interface in lib/storage.ts
- Import clients — batches posted to /api/import/events come from outside the app, such as the WhatsApp announcements importer, and are applied through lib/import/apply.ts
- Tests — e2e runs use the database seeded by scripts/seed-local.ts
