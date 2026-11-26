# ucscmsa.com — Calendar UI

One layer of ucscmsa.com's stack, owning `app/calendar/`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer calendar-ui` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer calendar-ui add|set|drop <section> …`. Where it and the code disagree, the code is right.

The Calendar UI renders day, month, and year views and an event detail page with RSVP. Server pages read the view and date from the URL, fetch expanded occurrences and prayer times, and pass them as props; only the navigation, day timeline, and RSVP form run on the client. Below 768px the day view becomes one time-ordered list with prayer markers, while wider screens keep the lane grid. Each occurrence, not the event row, is the unit that gets placed, grouped, and RSVP'd, and all day math uses the site timezone.

## Where to change what

- **Calendar page and view switching (day, month, year):** app/calendar/page.tsx, app/calendar/calendar-nav.tsx
- **Day timeline and phone day agenda with prayer markers:** app/calendar/day-view.tsx, app/calendar/day-agenda.tsx, app/calendar/day-view.test.tsx
- **Month grid (tiny flyers) and month list:** app/calendar/month-view.tsx, app/calendar/month-agenda.tsx
- **School-year overview, Sep to Aug:** app/calendar/year-view.tsx
- **Event detail page, its share image, lookup, and sign-in link:** app/calendar/events/[id]/page.tsx, app/calendar/events/[id]/opengraph-image.tsx, app/calendar/events/[id]/load-event.ts
- **RSVP buttons and save action:** app/calendar/events/[id]/rsvp-form.tsx, app/calendar/_actions.ts
- **Loading skeleton (square, like the paper) and error fallback:** app/calendar/calendar-skeleton.tsx, app/calendar/error.tsx

## How it works

- **Open a view:** URL gives view and date; parseView falls back to month and parseDate to today → page.tsx computes the day, month-grid, or year range with lib/time helpers → getOccurrencesInRange loads occurrences and getPrayerTimes loads prayer times → The matching view receives occurrences as props, plus prayer times for the day view → CalendarNav moves the date by one day, month, or year and updates the URL
- **Place a day's events:** day-view.tsx clips each occurrence to the local day → Below 768px, DayAgenda replaces the grid: one time-ordered list with the six prayer markers and a Now line on today → From 768px, untimed events and timed ones of LONG_MIN (4 h) or more sit in rows above the grid; overlapping others get lanes, counting a minimum chip height → Lanes sit on the hour grid by HOUR_H; prayer times are lines
- **RSVP to an occurrence:** User picks yes, maybe, or no in rsvp-form.tsx → The form sets eventId, occurrenceStart, and status, then calls rsvp → _actions.ts checks the session first → zod validates the input → findOccurrence confirms the occurrence is real → The answer is saved to eventRsvps and the path is revalidated → On failure the returned error code is shown in the form
- **Sign in to RSVP from an event page:** A signed-out visitor sees the sign-in link on the event page instead of the RSVP buttons → The link goes to /login?callbackUrl=<this event> → After signing in, the visitor returns to the same event

## Key files

- app/calendar/page.tsx — reads view and date from the URL and loads the data for one view
- app/calendar/day-view.tsx — day grid from 768px: lanes, prayer lines, now marker, untimed and long-event rows
- app/calendar/day-agenda.tsx — phone day list as a timeline: the six prayer times as stops, events as list cards; untimed events first, above Fajr
- app/calendar/month-view.tsx — month grid grouping occurrences by local day, with dots on phones
- app/calendar/month-agenda.tsx — phone month list under the grid, a timeline of days with list cards
- app/calendar/year-view.tsx — phone two-column month tap targets, wider screens shaded mini grids
- app/calendar/calendar-nav.tsx — previous, next, and today controls, short day title, and view switcher
- app/calendar/day-view.test.tsx — tests for the grid and the phone agenda order
- app/calendar/_actions.ts — server actions that save and clear an RSVP
- app/calendar/events/[id]/page.tsx — event page, after Luma: cover left, details and an RSVP box right, About below; stacked on phones; passed or cancelled hides RSVP
- app/calendar/events/[id]/rsvp-form.tsx — yes, maybe, and no buttons that call the RSVP action
- app/calendar/layout.tsx — mounts the site header over every calendar page
- app/calendar/calendar-skeleton.tsx — Suspense fallback for the view while its data loads
- app/calendar/error.tsx — retry fallback when the calendar fails to load

## Rules and traps

- Views only group and place the occurrences they are given; recurrence expansion and cancellations happen upstream, so do not re-expand events inside a view.
- An occurrence belongs to the site-timezone day its start falls on (toLocalYmd); keep day math in lib/time. Show times only via lib/event-time.ts: a date_only/start_only event's stored 00:00 start and end-of-day end are stand-ins, never shown.
- The date param must match YYYY-MM-DD; any other value silently becomes today, and an unknown view becomes month.
- rsvp must call findOccurrence before writing, or arbitrary timestamps and unknown event ids get in.
- rsvp returns ok false with an error code (login_required, invalid_input) instead of throwing; rsvp-form reads that shape.
- loadEvent (load-event.ts) is wrapped in React cache so generateMetadata and the page share one lookup per request; opengraph-image uses it too.
- day-view.tsx, calendar-nav.tsx, and rsvp-form.tsx are client components; keep lib/db and lib/auth imports out of them and pass data as props.
- Grid positions are hours times var(--hour-h) (36-56px, so a day fits the screen); tests read data-at/data-hours. MIN_EVENT_H at HOUR_H sets lanes; start-only blocks are OPEN_END_MIN long, open-edged.
- The day view renders DayAgenda and the grid both, so grid assertions in day-view.test.tsx are scoped to the grid.
- The phone list and the grid switch at 768px, and the e2e mobile test expects the grid at 768, so change the breakpoint and that test together.
- Events cancelled by the importer (cancelled_at set) are excluded from public queries, so they leave the calendar views.
- A cancelled event's page loads by direct link with a cancelled notice and no RSVP, and stays in the sitemap until its date passes (listedInSitemap in lib/seo.ts).
- Every ?view=/?date= URL canonicalizes to /calendar; event pages canonicalize without ?occurrence (lib/seo.ts).

## What it talks to

- Domain logic — lib/time (day and range math), lib/event-time (time text), lib/rrule-lite (Occurrence), lib/occurrence (the event page's occurrence), lib/aladhan (prayer times), lib/site (names)
- Data — lib/db/queries supplies getOccurrencesInRange, findOccurrence, and getPastOccurrences (all exclude cancelled events); lib/db/schema defines events, eventCancellations, and eventRsvps
- Auth and access — lib/auth getSession gates RSVP saves and the event page reads the session; the sign-in link hands off to the login page
- Components — components/site-header via app/calendar/layout.tsx, components/fade-in around the views, components/ui/button for controls
- E2E tests — e2e/mobile.spec.ts checks the phone day order, the month list, and that 768px keeps the grid; e2e/import-ui.spec.ts checks the cancelled event page and the RSVP sign-in link target
- Event import — the import API (app/api/import/events) writes events and cancellations that the calendar reads; the calendar does not call it
