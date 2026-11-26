# ucscmsa.com — architecture

The shape of this project, for a model that has never seen it: the stack it is built as, top to bottom, how the parts connect, where things are, how to run it. This is the index. Each layer has a sheet of its own in `.ruri/layers/` — where to change what inside it, how it works, its key files, its traps — so read the one for the layer you are about to work in (`ruri layer <slug>` prints it), and leave the rest. Where the work stands — git, decisions, what worked and what didn't, what's open — is in catchup.md beside this file.
Don't edit this file: ruri writes it. `ruri architecture` prints it with every line numbered, and once you have read it that way you can put right what your work changed — `ruri architecture add|set|drop <section> …`. The user corrects it on the architecture page.

Read from the repo at f3f855d; folded forward from finished turns since. Where it and the code disagree, the code is right.

The website of the UCSC Muslim Student Association: a public landing page and event calendar whose day view is aligned to Fajr-to-Isha prayer times, plus an admin dashboard where changes to admin membership need approval from two other admins. It serves MSA members, visitors, and the admins who run the organization.

## The stack, top to bottom

1. **Calendar UI** — Next.js 16 App Router pages and React 19 views for day, month, year, and event RSVP (`app/calendar/`) → `.ruri/layers/calendar-ui.md`
2. **Admin UI** — Admin dashboard pages, event form, admin roster, and nomination actions via server actions (`app/admin/`) → `.ruri/layers/admin-ui.md`
3. **Landing and shell** — Root layout with Amiri and Inter fonts, landing page, SEO metadata, sitemap, robots, 404 page (`app/ · 7 files`) → `.ruri/layers/landing.md`
4. **Components** — Shared React 19 components: site header, wiggle logo with boil ticker, Tailwind v4 form controls (`components/`) → `.ruri/layers/components.md`
5. **Static assets** — Logo PNG frames and ASCII art served from public/ (`public/`)
6. **Auth and access** — Auth.js v5 with Google provider, ucsc.edu allowlist, login page, admin gate (`./, lib/, app/api/auth/ +2 · 4 files`)
7. **Domain logic** — Plain TypeScript: prayer-time fetch from Aladhan, timezone math, recurrence expansion, site constants (`lib/, app/api/prayer-times/, lib/import/ · 12 files`) → `.ruri/layers/domain.md`
8. **Data** — Drizzle ORM over Turso libSQL: schema, queries, client, migrations via drizzle-kit (`lib/db/, drizzle/, ./ +3 · 12 files`) → `.ruri/layers/data.md`
9. **Runtime and tooling** — Node 20+, Next.js 16 server, TypeScript 5, Tailwind v4 via PostCSS, ESLint 9 (`./ · 5 files`)
10. **Tests** — Vitest with happy-dom and Testing Library for unit and component tests; Playwright for e2e (`test/, e2e/, ./ · 2 files`) → `.ruri/layers/tests.md`

## How it flows

- **A calendar visit:** calendar page (app/calendar/page.tsx) → occurrence query (lib/db/queries.ts) → recurrence expansion (lib/rrule-lite.ts) → prayer times (lib/aladhan.ts via app/api/prayer-times/) → day view (app/calendar/day-view.tsx; day-agenda.tsx on phones)
- **An admin event edit (flyers included):** admin layout gate (app/admin/layout.tsx, requireAdmin in lib/auth.ts) → event form (app/admin/events/event-form.tsx) → server action (app/admin/_actions.ts) → flyer upload: re-encode, store via lib/storage.ts (Vercel Blob) → Drizzle client and schema (lib/db/client.ts, lib/db/schema.ts) → Turso libSQL database
- **An admin nomination:** nominate form (app/admin/nominations/nominate-form.tsx) → server action (app/admin/_actions.ts) → approval actions (app/admin/nominations/actions-row.tsx) → apply approved change (app/admin/_apply-nomination.ts) → lib/db/schema.ts
- **Sign-in:** login page (app/login/page.tsx) → Auth.js Google provider (auth.ts) → verified-email check: ucsc.edu or EXTRA_ALLOWED_EMAILS only (auth.ts, lib/auth-policy.ts) → email linking to existing user row (allowDangerousEmailAccountLinking, auth.ts) → ADMIN_SEED_EMAILS seed (seedAdminIfEligible) → session used by requireAdmin (lib/auth.ts)

## Where things are

- app/ — Next.js App Router: pages, layouts, server actions, route handlers
- app/globals.css — cut-paper zine styles: scrap strips, taped flyers, marker circles, buttons
- app/calendar/ — public calendar: day, month, year views, RSVP, and day-agenda.tsx and month-agenda.tsx phone lists
- app/calendar/events/[id]/ — event page; load-event.ts shared with opengraph-image.tsx share image; image/[variant]/ flyer serving, two cached sizes
- app/admin/ — admin dashboard: Events page (page.tsx, events-list.tsx, _event-rows.ts, row-menu.tsx More menu) with upcoming/past tabs, search, filters and row actions; admins; nominations
- app/admin/playbook/ — board playbook: category home (page.tsx), [category]/ steps with step-editor.tsx, category-editor.tsx, _actions.ts
- app/admin/plan/ — board timeline chat (plan-chat.tsx), saved timelines at [id]/ (timeline-view.tsx), _actions.ts; public shared timeline page at app/timeline/[slug]/
- app/api/ — route handlers for Auth.js, prayer times, event import, and flyer upload (app/api/import/events/)
- components/ — shared header, wiggle logo, form controls, intent-link.tsx (hover/focus prefetch), event-cover.tsx (flyer or generated cover), event-list-card.tsx (timeline card), past-events list; admin/ holds event-origin markers; linkified-text.tsx turns URLs in descriptions into short labelled links; playbook/ holds step-text.tsx, timeline-items.tsx and sortable-list.tsx (drag handle reorder for categories and steps)
- lib/ — auth, domain helpers, event-rules, storage.ts (flyer Blob store behind an interface), attempt.ts (optimistic update with rollback), action-result.ts (action failure shape: code plus sentence), import/, db/, playbook-content.ts (default categories and steps), playbook-db.ts (Playbook and saved-timeline queries), timeline-plan.ts (timeline rules and keyword fallback), timeline-llm.ts (DeepInfra chat turn)
- lib/step-owners.ts, lib/email.ts, lib/step-emails.ts, lib/reminders.ts, lib/mute-token.ts, lib/gcal.ts, lib/calendar-sync.ts — step owners, Resend reminders with mute links, shared Google Calendar sync
- lib/rrule-lite.ts, lib/time.ts, lib/seo.ts — recurrence expansion, timezone/prayer-window math, sitemap listing rule
- drizzle/ — generated migrations
- auth.ts (Auth.js config, Google provider, email linking) and lib/auth-policy.ts (strict verified-email sign-in rule); proxy.ts (Next 16 request proxy, replaces middleware.ts)
- public/ — logo frames, ASCII 404 art, Google Search Console verification file (never delete)
- test/ — Vitest setup and database helpers; test/auth-linking.test.ts runs sign-in and email linking end to end; e2e/ — Playwright specs

## How to run it

- bun install — install dependencies (README)
- cp .env.local.example .env.local — create local environment file, then set AUTH_SECRET, Google OAuth, ADMIN_SEED_EMAILS
- bun run dev — start the Next.js dev server at http://localhost:3000
- bun run build — production build via next build
- bun run start — serve the production build
- bun run test — run Vitest unit, integration, and component tests; use --maxWorkers=2 on shared tenet
- bun run test:e2e — Playwright end-to-end tests; --workers=1 on tenet
- bun run db:migrate — apply migrations with bun and .env.local (run db:generate after schema changes)
- bun scripts/wa-announcements.ts read --since <t> | import <batch> --check|--dry-run — daily WhatsApp → calendar import (docs/whatsapp-import.md)
- git push tenet <sha>:refs/heads/check/<name>, then ssh tenet '~/work/bin/ucscmsa-check <sha> [unit|build|e2e|all]' — every build and test run (Vitest, tsc, eslint, build, Playwright on next start), on tenet with local file: DBs

## Conventions

- This is not the Next.js you know: read node_modules/next/dist/docs/ before writing code (AGENTS.md)
- Use proxy.ts, not middleware.ts (README)
- Use bun for dependency installation, scripts and migrations; bun.lock is the lockfile
- Local dev uses local.db (gitignored); production uses TURSO_DATABASE_URL and TURSO_AUTH_TOKEN (README)
- After schema changes run bun run db:generate, then apply the reviewed migration to the intended database
- Seed ADMIN_SEED_EMAILS with at least three ucsc.edu emails (README)
- Never remove the last admin; the nominator cannot approve their own nomination (README)
- CLAUDE.md only imports AGENTS.md (CLAUDE.md)
- Heavy work runs on tenet, never the 8 GB Mac: builds, tests, e2e, Lighthouse, screenshots, servers, bulk image work; the Mac edits, does git, msa-sync and prod backups/migrations

## What it does

- Public calendar: day (Fajr–Isha grid), month, school-year view; phone-friendly layouts
- Admin dashboard: events (upcoming/past, search, filters, More menu), flyers, links, roster
- Board playbook and LLM timeline chat: steps, dated timelines, check-off, sharing
- Timeline step owners picked from admins, with personal my-steps view
- Two-approver nominations required to add or remove admins
- Google sign-in: verified ucsc.edu or extra addresses; links existing admin rows by email
- Recurring events from RRULE-style rules; Jummah always one-off, API-enforced
- Event pages: flyers or generated cover, viewer, RSVP, links, calendar, share, host
- Cancelled and past events stay viewable; RSVP closes at event end
- Landing: full-flyer upcoming cards, past events, social buttons
- Cut-paper zine style: jungle homepage only, torn titles, taped flyers, ASCII 404
- SEO: sitemap, robots, structured data, share images; Vercel Analytics
- Token-authed import API: upserts, links, flyers, cancel, dry-run, untimed events, rate limits
- WhatsApp posts and flyer images synced to events by LLM, with review holds
- Daily Resend reminders: due, due soon, overdue, with mute links
- Shared Google Calendar sync for saved event plans (off until configured)
