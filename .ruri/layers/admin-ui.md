# ucscmsa.com — Admin UI

One layer of ucscmsa.com's stack, owning `app/admin/`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer admin-ui` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer admin-ui add|set|drop <section> …`. Where it and the code disagree, the code is right.

Admin pages and actions call requireAdmin before data access. Events, flyer editing, the Playbook, the timeline chat, roster and nominations live here. The Playbook is a plain manual: general categories with numbered steps (lead time, when-to-skip note, form links), edited in plain fields with no markdown. The timeline chat asks at most two follow-ups through the planner in lib/, then saves a dated timeline per account that can be ticked off and shared at /timeline/<slug>.

## Where to change what

- **Event list and create/edit/delete:** app/admin/_actions.ts, app/admin/events/event-form.tsx, app/admin/events/[id]/edit/page.tsx, app/admin/page.tsx
- **Imported and cancelled markers on events:** components/admin/event-origin.tsx, app/admin/page.tsx, app/admin/events/[id]/edit/page.tsx, components/admin/event-origin.test.tsx
- **Event input validation and recurrence fields:** lib/event-rules.ts, app/admin/_schemas.ts, app/admin/_schemas.test.ts
- **Admin nominations (promote and demote) and voting:** app/admin/nominations/page.tsx, app/admin/nominations/nominate-form.tsx, app/admin/nominations/actions-row.tsx, app/admin/_governance.ts
- **Quorum application of nominations:** app/admin/_apply-nomination.ts, app/admin/_governance.ts, app/admin/_actions.ts
- **Admin roster and removal nomination:** app/admin/admins/page.tsx, app/admin/admins/demote-form.tsx
- **Admin gate and error screen:** app/admin/layout.tsx, app/admin/pages-authz.test.ts, app/admin/error.tsx

## How it works

- **Create or edit an event:** event-form.tsx collects fields and submits a FormData through the onSubmit prop → The new or edit page passes a server action wrapper that calls createEvent or updateEvent in _actions.ts → _actions.ts converts the form with formToObject, joining recurrenceByWeekday into a comma list → resolveDates fills blank dates for recurring events using today's local date → eventInputSchema in _schemas.ts validates the input against the rules in lib/event-rules.ts → The row is written to events via Drizzle, the admin paths are revalidated, and the landing page is refreshed
- **Nominate and approve an admin:** nominate-form.tsx or demote-form.tsx sets action to promote or demote and calls nominateAdmin → createNomination in _governance.ts checks the input and, for demote, that the target exists and is not the acting admin → A pending row is inserted into adminNominations inside a transaction → Another admin clicks Approve in actions-row.tsx, which calls approveNomination → approveNominationTx records the approval and calls applyIfQuorum → applyIfQuorum in _apply-nomination.ts counts only current admins' approvals and applies the change once quorum is met → A concurrent approval that loses the write race gets SQLITE_BUSY and is retried; it never applies twice

## Key files

- app/admin/_actions.ts — server actions for events and nominations, the only write entry points
- app/admin/_governance.ts — database halves of nomination create, approve and cancel
- app/admin/_apply-nomination.ts — quorum check that applies or voids a nomination
- app/admin/_schemas.ts — zod schemas for event input and nominations
- lib/event-rules.ts — event field rules shared by the admin form and the import API
- app/admin/layout.tsx — admin gate and shell wrapping every admin page
- app/admin/page.tsx — event list with origin markers and links to create and edit
- app/admin/events/event-form.tsx — shared client form for creating and editing events
- components/admin/event-origin.tsx — Imported and Cancelled markers and the source reference link for admin event rows
- components/admin/event-origin.test.tsx — tests for origin labels, badges and when the source ref becomes a link
- app/admin/nominations/page.tsx — nomination list with approval state
- app/admin/nominations/actions-row.tsx — approve and cancel buttons for a nomination
- app/admin/nominations/nominate-form.tsx — form to nominate a new admin by UCSC email
- app/admin/admins/page.tsx — roster of current admins and their origin
- app/admin/admins/demote-form.tsx — button that nominates an admin for removal
- app/admin/error.tsx — error screen, with a separate message for non-admins
- app/admin/pages-authz.test.ts — checks that every admin page calls requireAdmin itself

## Rules and traps

- Every admin page and the layout must call requireAdmin() before reading or writing data
- Mobile layout changes in admin pages must keep the requireAdmin() calls at the top of each page; pages-authz.test.ts fails otherwise
- Admin form text must stay at 16px or larger, or iOS zooms in when a field is focused
- Admin controls must stay at least 44px tall for touch; e2e/mobile.spec.ts fails on smaller targets
- A nominator's own approval never counts toward quorum; only current admins' approvals count
- A nomination whose nominator is no longer an admin is void and must not be applied
- Only pending nominations can be applied; applyIfQuorum returns not_pending otherwise
- Concurrent approvals serialize on the write: the losing request gets SQLITE_BUSY and must be retried, never applied twice
- Demoting an admin deletes the history of the nominations and approvals they made (open #24); fixing it touches lib/auth.ts and waits on a ruling
- An admin cannot nominate themselves for demotion (cannot_nominate_self)
- The nomination's database work runs in a transaction, so the check and the write stay together
- Event dates are validated as real calendar dates between 2000 and 2100 to keep recurrence expansion bounded
- Recurring events with no dates fall back to today for the start date and to the start date for the end date
- Event field rules live in lib/event-rules.ts and are shared by the admin form and the import API; change them there, never in a copy
- Admin edits and deletes stamp the event so an import upsert that conflicts with it is refused unless the request sets override to true
- Playbook (app/admin/playbook): categories and steps in migration 0010's tables; reorder only in Edit, within a category. Timelines (app/admin/plan) are per account. Keep app/admin/plan/_plan.ts: import and event edit use it.

## What it talks to

- Auth and access — requireAdmin() in lib/auth.ts gates every page; the session carries user.adminId; lib/auth.ts is unchanged until the sign-in ruling
- Data — Drizzle queries against lib/db/schema.ts tables events, admins, adminNominations, adminApprovals, adminRemovals and users, via lib/db/client.ts; schema changes ship with a migration
- Event import API — app/api/import/events/route.ts upserts events by source and source_id using the rules in lib/event-rules.ts; it sets the source, sourceRef, importedAt and cancelledAt fields that the admin list and edit panel display; admin edits and deletes are what its conflict check protects
- Domain logic — parseHMInLocal and toLocalYmd and formatLocal from lib/time.ts for local date and time handling
- Recurrence — lib/rrule-lite.ts expands recurring events into occurrences
- Components — Button, Input, Select, DatePicker, TimePicker, Checkbox, Textarea from components/ui/ and SiteHeader from components/site-header
- Calendar UI — events created here are shown on the calendar pages in app/calendar/; cancelled events stay reachable there with a cancelled notice and no RSVP section; RSVPs are accepted only for real occurrences of an event (lib/db/queries.ts)
- Landing page — event changes revalidate it so it refreshes after an edit
- Tests — the database halves in _governance.ts are tested against a local database, pinned by test/env-guard.test.ts
