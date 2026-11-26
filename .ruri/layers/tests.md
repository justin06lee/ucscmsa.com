# ucscmsa.com — Tests

One layer of ucscmsa.com's stack, owning `test/, e2e/, vitest.config.ts, playwright.config.ts`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer tests` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer tests add|set|drop <section> …`. Where it and the code disagree, the code is right.

The Tests layer holds the Vitest unit and component test setup (happy-dom, Testing Library, jest-dom matchers) and the Playwright e2e setup that runs against a freshly seeded throwaway database. Both are pinned away from production: Vitest forces an in-memory Turso URL and a production site URL, and Playwright starts its own dev server on a seeded temp DB. The key idea before touching anything is that tests must never reach the real TURSO_DATABASE_URL from .env.local, which may be production.

## Where to change what

- **Unit and component test environment:** vitest.config.ts, test/setup.ts
- **Isolated test database helper:** test/db.ts
- **End-to-end test server and config:** playwright.config.ts, scripts/seed-local.ts
- **Signing in as seeded admin or member in e2e:** e2e/fixtures.ts, playwright.config.ts
- **Phone and tablet layout checks in e2e (overflow, tap targets, console errors, collapsed earlier-this-month list):** e2e/mobile.spec.ts, playwright.config.ts
- **Past events e2e checks (landing list, past event pages with no RSVP):** e2e/past-events.spec.ts, scripts/seed-local.ts
- **Event timing e2e checks:** e2e/event-timing.spec.ts, scripts/seed-local.ts
- **Import UI e2e checks (including the event page RSVP sign-in link target):** e2e/import-ui.spec.ts, e2e/fixtures.ts

## How it works

- **Running e2e tests:** playwright.config.ts sets E2E_SEED_FILE to a temp path if unset → webServer runs scripts/seed-local.ts against a temp file: DB URL and writes session tokens to the seed file → The same command then starts bun run dev on port 3210 with TURSO_DATABASE_URL pointing at that temp DB → Specs in e2e/ call signIn from e2e/fixtures.ts, which reads the seed file and adds the authjs.session-token cookie → Playwright tears down the dev server when the run ends
- **Using an isolated database in a unit test:** Test calls createTestDb() from test/db.ts → A unique temp SQLite file is created per call → Drizzle is bound to that libSQL client with the app schema → Migrations are applied before the test uses the db → close() deletes the temp file

## Key files

- vitest.config.ts — Vitest config: happy-dom, setup file, env pins, @ alias
- test/setup.ts — loads jest-dom matchers for Vitest
- test/db.ts — creates a per-call temp libSQL database with the app schema
- playwright.config.ts — e2e config: starts seeded dev server or uses PLAYWRIGHT_BASE_URL
- scripts/seed-local.ts — seeds the e2e temp DB and writes session tokens
- e2e/fixtures.ts — seed reader and signIn helper for session cookies
- e2e/mobile.spec.ts — phone and tablet layout, overflow and tap-target checks
- e2e/past-events.spec.ts — landing past list and past event page checks
- e2e/event-timing.spec.ts — event timing e2e checks
- e2e/import-ui.spec.ts — import UI checks, including the RSVP sign-in link target

## Rules and traps

- Vitest pins TURSO_DATABASE_URL to file::memory: and clears TURSO_AUTH_TOKEN, so unit tests must not rely on a real Turso database.
- Vitest pins NEXT_PUBLIC_SITE_URL to https://ucscmsa.com; SEO tests (canonicals, sitemap, JSON-LD) depend on this value.
- Vitest excludes e2e/ so Playwright specs are not run by Vitest.
- Never point e2e at .env.local's TURSO_DATABASE_URL; the e2e server is always given a seeded temp DB unless PLAYWRIGHT_BASE_URL is set.
- When PLAYWRIGHT_BASE_URL is set, no server is launched, and E2E_SEED_FILE must point to that server's own seed output or signIn fails.
- Do not use file::memory: or shared-cache memory for createTestDb; per-connection memory DBs make transaction commits invisible, so each call uses its own temp file.
- reuseExistingServer is false, so Playwright always starts a fresh dev server on port 3210.
- The mobile overflow check must compare the page's width against the configured viewport width, not window.innerWidth; Chrome's mobile emulation widens innerWidth to fit overflow, so the old check could never fail.
- Each new layout or regression check must be shown to fail on the broken state before it is trusted.

## What it talks to

- Data — test/db.ts builds a Drizzle client from lib/db/schema and applies its migrations; e2e seeds through scripts/seed-local.ts.
- Auth and access — e2e/fixtures.ts signs in by setting the Auth.js authjs.session-token cookie with seeded tokens.
- Auth and access — e2e checks that the event page's RSVP sign-in link goes to /login with callbackUrl set to that event.
- Runtime and tooling — the e2e webServer runs bun and the Next.js dev server; Vitest uses @vitejs/plugin-react and the @ path alias.
- Domain logic — SEO and environment-dependent tests rely on NEXT_PUBLIC_SITE_URL being pinned in vitest.config.ts.
- Import API — the import UI e2e spec exercises the import flow; the API's dryRun mode is covered by its own route unit test.
