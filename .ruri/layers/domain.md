# ucscmsa.com — Domain logic

One layer of ucscmsa.com's stack, owning `lib/time.ts, lib/rrule-lite.ts, lib/aladhan.ts, lib/site.ts, app/api/prayer-times/, lib/occurrence.ts, lib/admin-seed.ts, lib/auth-policy.ts, lib/event-rules.ts, lib/rate-limit.ts, lib/import/schema.ts, lib/seo.ts, lib/event-time.ts`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer domain` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer domain add|set|drop <section> …`. Where it and the code disagree, the code is right.

Plain TypeScript for Santa Cruz timezone and recurrence math, prayer times, validation, sign-in rules, rate limits and SEO. Calendar math walks dates in SITE_TZ. The timeline planner: lib/timeline-llm.ts asks DeepInfra (Llama 3.3 70B Turbo) for at most two follow-ups and then the steps, by number, from the Playbook; on no key, PLANNER_LLM=off, an error or 20s it falls back to the rules in lib/timeline-plan.ts. lib/playbook-content.ts is the stock Playbook; lib/planning.ts still dates the older event checklists.

## Where to change what

- **Recurrence and event occurrences:** lib/rrule-lite.ts, lib/occurrence.ts
- **Timezone and local-date helpers:** lib/time.ts
- **Prayer times (Aladhan fetch, cache, endpoint):** lib/aladhan.ts, app/api/prayer-times/route.ts
- **Event field rules and links (admin form and import share them):** lib/event-rules.ts, lib/import/schema.ts
- **Import request body validation (operations, dryRun flag, links, limits):** lib/import/schema.ts, lib/rate-limit.ts
- **Google sign-in eligibility:** lib/auth-policy.ts
- **Admin seed promotion and removal guard:** lib/admin-seed.ts
- **Rate limiting (DB counter):** lib/rate-limit.ts
- **Site constants and SEO metadata/JSON-LD:** lib/site.ts, lib/seo.ts

## How it works

- **Recurring event occurrences:** An EventInput arrives with a start/end instant, recurrence fields, and cancellations as local YYYY-MM-DD strings → expandEvents in lib/rrule-lite.ts walks local calendar dates over the requested range, honouring frequency, interval, and weekday filters → Each date plus the start's local time is converted back to an instant with the SITE_TZ helpers in lib/time.ts → Dates listed in cancellations are dropped → Occurrence objects are returned to the caller
- **Event page resolves which occurrence to show:** resolveOccurrence in lib/occurrence.ts checks the ?occurrence= param for an exact, uncancelled occurrence start → If no exact match, a one-off event returns its own times → A series returns its next occurrence within one year of now → If the series has ended, it returns the last occurrence
- **Prayer-times request:** GET in app/api/prayer-times/route.ts applies the per-IP in-memory token bucket (30 per minute) → getPrayerTimes in lib/aladhan.ts looks up the prayer-times cache table → On a miss, it fetches Aladhan for the fixed campus coordinates with ISNA method → trimToHm reduces each time to HH:mm, dropping suffixes such as (PDT) → The result is cached only if the date falls inside the 730-day window, with a 90-day TTL for past dates and 7-day TTL for future dates → DEFAULT_PRAYER_TIMES is the fallback set of times
- **Import request validation:** The raw body must be at most 256 KB → importRequestSchema in lib/import/schema.ts parses it with strict objects, rejecting unknown fields → The optional boolean dryRun field is accepted alongside the operations → Source and sourceId are checked by pattern, and the source 'manual' is refused → Operations are capped at 50 → Dates pass the shared realYmd rule and the optional links array passes the shared link rule, both from lib/event-rules.ts → Valid tokens are rate-limited per token and IP (30 per 10 minutes) and per token (120 per hour) via hitRateLimit
- **Admin promotion at sign-in:** isAllowedGoogleSignIn in lib/auth-policy.ts checks the verified email and Workspace hd claim, or an extra allowed email → seedAdminIfEligible in lib/admin-seed.ts checks whether the email is in the seed list → It then checks the admin_removals table by email or user id → If not removed, it inserts the admin row with no nomination id

## Key files

- lib/time.ts — SITE_TZ; local day, month, year and school-year conversions; lib/event-time.ts words event times without the stored stand-ins
- lib/rrule-lite.ts — recurrence expansion into dated occurrences
- lib/occurrence.ts — picks the occurrence an event page shows
- lib/aladhan.ts — prayer-time fetch, cache window, and defaults
- app/api/prayer-times/route.ts — public prayer-times endpoint with per-IP rate limit
- lib/event-rules.ts — field limits, link rules, and date rules shared by the admin form and import
- lib/import/schema.ts — strict validation for the import request body, its limits, links, and the dryRun flag
- lib/rate-limit.ts — fixed-window counter in the rate_limits table
- lib/auth-policy.ts — which Google accounts may sign in
- lib/admin-seed.ts — grants admin from the seed list, honouring prior removals
- lib/site.ts — site name, URL, tagline, and social/prayer-space placeholders
- lib/seo.ts — page metadata, OpenGraph defaults, and JSON-LD builders

## Rules and traps

- Wall-clock recurrence walks local calendar dates and converts each back to an instant; never step by 24-hour offsets, or DST shifts the times.
- All local-time conversions go through lib/time.ts and SITE_TZ. The school year runs Sep to Aug, summer last (schoolYearOf).
- Dates used as calendar values are UTC-midnight Dates; do not treat them as instants.
- Do not cache prayer times outside the 730-day window; visitors can request any date, and unbounded writes were the problem.
- The in-memory prayer-times rate bucket is per serverless instance and is a known limitation; do not treat it as a global limit.
- lib/rate-limit.ts costs a database write per call, so call it only for authenticated requests.
- Import body objects are strict; adding a field such as dryRun or links means updating the schema and docs/import.md together.
- An import upsert replaces the whole links list, so omitting links on an event clears its links.
- Link URLs must be http(s) with a host; relative URLs, javascript:, data:, mailto:, and URLs with a user or password are refused.
- Links are at most 3 per event, with labels of 1 to 40 characters, enforced by lib/event-rules.ts for both the admin form and import.
- The source 'manual' is reserved for events made in the admin form; the import schema must keep refusing it.
- Event field rules in lib/event-rules.ts must stay shared by the admin form and import, so both paths enforce the same limits.
- Dates must be real calendar dates between 2000 and 2100; a bad date can make a page expand millions of recurrences.

## What it talks to

- Calendar UI — uses the time and recurrence helpers and resolveOccurrence to place and expand events
- Admin UI — the event form applies the field rules and link rows from lib/event-rules.ts; admin actions use seedAdminIfEligible-related admin records
- Landing and shell — pages get metadata and JSON-LD from lib/seo.ts and constants from lib/site.ts
- Auth and access — the sign-in flow calls isAllowedGoogleSignIn and seedAdminIfEligible
- Data — aladhan.ts reads and writes the prayer-times cache table; rate-limit.ts writes the rate_limits table; admin-seed reads admin_removals and writes admins; events.links is a nullable JSON column (migration 0005)
- Data — lib/import/apply.ts and app/api/import/events/route.ts consume the validated import schema
- Wire contract — POST /api/import/events body is validated by lib/import/schema.ts and documented in docs/import.md
