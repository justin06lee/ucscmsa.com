# Component library

Every piece of this project's interface ruri has on file: the user's own
name for it, its handle, and its files. When the user names something
here, this is what they mean — go straight to its files rather than
searching for their words. Before building interface, look here first
and reuse what exists: `ruri search <words>` finds one, `ruri show <slug>`
reads it with its code and its pictures, `ruri add <slug>` copies it into
place, `ruri help` says the rest.

ruri maintains this file. Don't edit it by hand; it is rewritten whenever
the library changes.

## day-agenda — the mobile day agenda
Day view on phones (below md): a dashed timeline with the six prayer times as ring stops and event list cards (time, title, place, 72px cover or the fallback) placed by start; date-only events first, above Fajr, labelled 'Time not announced'; start-only ones show their start alone; Now line on today. buildAgenda() is the pure ordering; time text from lib/event-time.ts
Its files: app/calendar/day-agenda.tsx
Reaches into: app/globals.css

## month-agenda — the month agenda
Under the month grid on phones (sm:hidden): the month's events on a dashed timeline, one dot per day (today's burgundy, Today and Tomorrow badges); each day heading opens the day view and each event list card (cover left, title, time, place) opens the event. In the current month, earlier days fold under 'Earlier this month' with Show/Hide
Its files: app/calendar/month-agenda.tsx

## share-cards — the share cards
1200x630 OpenGraph/Twitter images via next/og: the site card (moon logo, msa @ ucsc wordmark, 'Events and prayer times · ucscmsa.com') and a per-event card (title, series pattern or date, the start time only when announced, place, Cancelled pill). Satori rules: flexbox only, ttf fonts from assets/og, under 500KB.
Its files: components/og/og-card.tsx, app/opengraph-image.tsx, app/calendar/events/[id]/opengraph-image.tsx, assets/og/Amiri-Bold.ttf, assets/og/Inter-Medium.ttf, assets/og/icon.png, assets/og/wordmark.png, assets/og/OFL-Amiri.txt, assets/og/OFL-Inter.txt
Reaches into: lib/seo.ts, lib/occurrence.ts, app/calendar/events/[id]/load-event.ts
Tags: og-image, social, seo, card

## linkified-text — clickable links in event descriptions
Free text with http(s) URLs as safe links that open in a new tab (rel noopener noreferrer nofollow ugc, sr-only '(opens in a new tab)'); other schemes and any HTML stay plain text; trailing punctuation outside; long URLs wrap
Its files: components/linkified-text.tsx

## past-events — the Past events list
Landing list under Upcoming: the 4 most recent ended one-off events, newest first (getPastOccurrences), as event list cards (cover left, title, day and time, place; Today when it was today), two across from sm, then 'Browse the calendar' to the year view; weekly series and cancelled events left out
Its files: components/past-events.tsx

## flyer-viewer — the flyer viewer
Event page flyers, in the page's left column (on top on phones): the first big (never cropped, space held, eager), others as thumbnails; each opens a full-screen modal <dialog>: swipe or arrow keys between flyers, tap or the zoom button to zoom 2.5x and pan, pull down, Esc or Close to leave; takes Flyer {card,page,full} of {src,width,height,alt}
Its files: components/flyer-gallery.tsx, lib/event-media.ts
Tags: flyers, event, dialog

## event-buttons — the RSVP and link buttons
Event page actions: an RSVP or form link as the site's one primary button (slim ink pill, 32px drawn over a 44px target; RsvpLink, also under Upcoming cards). Everything else is a ghost button in one row, with an icon by kind.
Its files: components/event-actions.tsx, components/share-button.tsx
Tags: event, links, buttons

## upcoming-cards — the Upcoming cards
Landing Upcoming cards, three across from sm and stacked on phones: the whole flyer taped at a slight tilt in a 4:5 paper frame (never cropped) or the fallback cover, then the title, day and time (Today and Tomorrow when they are) and place.
Its files: components/upcoming-events.tsx
Tags: landing, cards, flyers

## event-links-fields — the event links fields
Admin event form's Links section: up to 5 rows of kind (RSVP, Form, Donation, Sign-up, Map, Other), optional label (kind's default as placeholder) and URL, each removable; sent as linkKind/linkLabel/linkUrl
Its files: app/admin/events/event-form.tsx
Tags: admin, form, links

## flyer-editor — the flyer editor
Edit page Flyers section, saved at once: thumbnails with Up and Down, Replace and Remove (confirmed), Add flyers; refuses uploads over 4 MB before sending; status and error lines
Its files: app/admin/events/flyer-editor.tsx
Tags: admin, flyers

## event-list-card — the event list cards
List card, one link to the occurrence: a small flyer or fallback cover (64px, tilted, no tape) on the left, then the title, the time (or day and time in Past events) and the place; no card frame. Used by Past events and the phone month and day lists.
Its files: components/event-list-card.tsx
Tags: event, cards, calendar

## event-page — the event page
Cut-paper event page: flyer taped at a tilt left (sticky from md), details right: title, date tile with the time, map row, passed or cancelled notice, the RSVP on a torn paper scrap, actions row, About.
Its files: app/calendar/events/[id]/page.tsx
Tags: event, page

## event-cover — the fallback cover
An event's cover: its first flyer whole at its own shape, the paper hugging it (never cropped, no blank bands), or for an event with no flyer plain white 4:5 paper with the title in Amiri and the date in type; compact shows the month over the day. No shapes, symbols or patterns. Decorative (aria-hidden).
Its files: components/event-cover.tsx
Tags: event, flyers, cover

## day-grid — the day grid
Day view from 768px: an hour grid from Fajr to Isha whose hours shrink (36 to 56px, --hour-h) so the day fits the screen; prayer times as dashed lines with labels on top; events as blocks with their flyer on the left and its colours blurred behind (title, time, place as the block's height allows), in lanes when they overlap; the Now line; 'No set time' and 'Long events' rows above with small flyers. Below 768px it renders the phone day agenda
Its files: app/calendar/day-view.tsx
Tags: calendar, day, prayer-times

## admin-events — the admin events list
Admin > Events: Upcoming/Past tabs with counts, search by title or place, filters (All, Drafts, Cancelled, No flyer, Imported, Made here) kept in the URL; rows grouped by date on a timeline with thumb, time, place, badges, Edit and View; a 44px More (…) menu holds Cancel/Uncancel (optimistic, rolls back with a quiet line) and Delete (asks first). Row links prefetch on hover, focus or first touch.
Its files: app/admin/events-list.tsx

## event-timeline-agent — event timeline from an agent
On local feat/playbook-agent: describe an event, review its date and selected steps, see deadline/prerequisite warnings, then save a private draft with a persistent checklist. Uses the explicit local keyword planner until a model is approved.
Its files: app/admin/plan/plan-composer.tsx, app/admin/plan/[id]/task-item.tsx

## visual-playbook-editor — markdown without having to type markdown
On feat/playbook-agent: visual text blocks for cards and guides, nested subtasks, mouse/touch dragging, formatting, editable link labels and addresses. Uses the shared board-document validator and existing versioned body storage.
Its files: components/board/visual-editor.tsx, components/board/visual-editor-client.tsx, components/board/editor-side-menu.tsx, components/board/visual-editor.module.css, components/board/rich-document.tsx
Needs packages: @blocknote/core, @blocknote/react, @blocknote/mantine

## playbook-categories — the playbook categories
Playbook home: six general tasks (Event proposal, Reserve a room, Get funding, Purchase orders, Promote, After the event) as tappable rows with a one-line description and step count; Edit (top right) adds, renames, reorders and removes categories
Its files: app/admin/playbook/page.tsx, app/admin/playbook/category-editor.tsx

## playbook-steps — the playbook steps page
One category's steps as numbered instructions with lead time, a when-to-skip note and form links in a new tab; Edit mode is plain fields with a quiet drag handle (touch too), Move up/Move down, Remove and Add a step
Its files: app/admin/playbook/[category]/page.tsx, app/admin/playbook/[category]/step-editor.tsx, components/playbook/step-text.tsx

## timeline-chat — the timeline chat
Admin > Timeline: say what you're planning in plain words; the AI asks at most two follow-ups, then builds a dated timeline from the Playbook; past timelines listed below
Its files: app/admin/plan/page.tsx, app/admin/plan/plan-chat.tsx

## timeline-page — the generated timeline
One saved timeline: dated steps in order, tick boxes, who does each step (person icon and name, a native picker of board members), form links, 'X of Y done', Share box, MSA calendar switch (only when Google is connected); 'Do today' when the event is too close
Its files: app/admin/plan/[id]/page.tsx, app/admin/plan/[id]/timeline-view.tsx, components/playbook/timeline-items.tsx

## public-timeline — the shared timeline
Read-only public view of a shared timeline at /timeline/<slug>, no sign-in, noindex; done steps say 'done'
Its files: app/timeline/[slug]/page.tsx, components/playbook/timeline-items.tsx

## my-steps — my steps
Admin > My steps: steps other board members gave you across timelines; 'Next up' card first with its how-to open, then 'After that', then a Done (n) fold; tick boxes; an 'Email me about my steps' switch at the bottom.
Its files: app/admin/steps/page.tsx, app/admin/steps/my-steps.tsx, app/admin/steps/_actions.ts
Reaches into: components/playbook/step-text.tsx, app/admin/plan/_actions.ts
Tags: admin, list, phone

## socials-buttons — the socials buttons
Under the landing's logo: Instagram and the WhatsApp sign-up form as round 44px icon-only ghost buttons (no border, soft wash on hover). A dark tip under each names it on hover or focus. URLs live in lib/site.ts.
Its files: components/social-links.tsx
Reaches into: app/page.tsx, lib/site.ts
Tags: landing, links, phone

## view-switch — the Day/Month/Year switch
Calendar view switch: a soft track with one paper pill that slides (transform, 300ms; still for reduced motion) under the view picked, at once via useOptimistic, before the new view loads; 44px tabs, role=tablist.
Its files: app/calendar/calendar-nav.tsx
Tags: calendar, control, animation

## top-bar — the top bar
Site header with no background or border (Justin's ask), scrolling with the page: logo and 'MSA at UCSC' left (left out on the landing, brand={false}), Calendar on the right; the admin set folds into a menu below md that drops over the page.
Its files: components/site-header.tsx
Tags: nav, header

## month-grid — the month grid
Month view grid: each day cell one link to its day (its label names the events), showing the day's events as tiny 4:5 flyers (an initial on a tone without one), 1 on phones with '+n', 2 from sm and 3 from lg, the last slot '+k' when they don't all fit (fitFlyers); today's number in a burgundy circle.
Its files: app/calendar/month-view.tsx
Tags: calendar, grid, flyers

## year-view — the year view
The school year at a glance, September to August (schoolYearOf in lib/time.ts), July and August last: 12 months of dots shaded by events per day, four across from lg; this month on a paper scrap, in burgundy.
Its files: app/calendar/year-view.tsx
Tags: calendar, overview

## logo-intro — the logo intro
On a full page load the landing's moon and letters come down together like a sign lowered on ropes: a fast left-to-right ripple, then a small damped-spring settle (dropIn in globals.css). Still under reduced motion.
Its files: components/logo/logo-intro.tsx
Reaches into: app/globals.css, app/page.tsx, components/logo/wiggle-icon.tsx, components/logo/wiggle-letters.tsx
Tags: logo, animation, landing

## paper-jungle — the paper jungle
The home page's look, live: baked paper cut-out redwoods, ferns, shrubs and big leaves behind the title, with parallax and a slow sway; the page's paper slides up over them. Home page only. Decorative and untouchable; still under reduced motion. Regenerate with scripts/make-jungle.mjs (also writes the -sm phone copies).
Its files: components/jungle/jungle-scene.tsx, components/jungle/jungle-parallax.tsx, scripts/make-jungle.mjs
Reaches into: app/globals.css, app/page.tsx, public/jungle/
Tags: landing, animation, parallax, paper
