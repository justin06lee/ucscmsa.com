# ucscmsa.com — Components

One layer of ucscmsa.com's stack, owning `components/`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer components` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer components add|set|drop <section> …`. Where it and the code disagree, the code is right.

Shared React 19 interface: header, logo, public event cards, form controls and board components. Most form controls accept controlled or default values. Logo motion uses one shared BoilTickerProvider tick; reduced motion freezes it. Controls respect phone touch and text sizes. On feat/playbook-agent, the shared visual editor lazy-loads BlockNote only for editing cards and guides. The reader renders validated nested blocks as escaped React elements, with labeled http(s) links. Formatting and nesting are stored losslessly; legacy guide text remains readable.

## Where to change what

- **Text inputs, textareas, buttons:** components/ui/input.tsx, components/ui/textarea.tsx, components/ui/button.tsx
- **Date entry:** components/ui/date-picker.tsx
- **Time entry:** components/ui/time-picker.tsx
- **Dropdown select:** components/ui/select.tsx
- **Checkbox:** components/ui/checkbox.tsx
- **Top bar: see-through site header, navigation links and phone admin menu:** components/site-header.tsx
- **Animated logo (icon):** components/logo/wiggle-icon.tsx, components/logo/boil-ticker.tsx
- **Animated logo (letters, MSA at UCSC, phone width sizing):** components/logo/wiggle-letters.tsx, components/logo/boil-ticker.tsx
- **Upcoming cards on the landing (whole flyer taped in a 4:5 frame, title, day and time, place, one link; RSVP button under it for a form link):** components/upcoming-events.tsx
- **Past events on the landing (list cards: small untaped cover left, title, time, place; two across from sm):** components/past-events.tsx
- **Entrance fade:** components/fade-in.tsx
- **Import and cancelled markers (admin event list and edit origin panel):** components/admin/event-origin.tsx, components/admin/event-origin.test.tsx
- **Share images (tagline, OG card) and landing prayer space:** components/og/og-card.tsx, components/prayer-space.tsx
- **Links in free text, only http(s), never HTML, opening in a new tab (event descriptions):** components/linkified-text.tsx, components/linkified-text.test.tsx

## How it works

- **Logo animation:** BoilTickerProvider reads prefers-reduced-motion through useSyncExternalStore. → If motion is allowed, a window interval (default 250 ms) increments tick; if reduced, no interval runs and tick stays 0. → WiggleIcon and WiggleLetters read tick through useBoilTick. → WiggleIcon picks variant 1 or 2 from tick; WiggleLetters gives each glyph a phase from phaseForIndex so the letters move out of step. → Each frame renders as an img from /letters/…webp, with tick 0 forcing variant 1.
- **Form control value:** The parent passes value (controlled) or defaultValue (uncontrolled). → The control keeps internal state only when value is undefined. → The user types, picks a day, picks a time, or chooses an option. → The control calls onChange with a string: yyyy-MM-dd for dates, 24-hour H:mm for times, the option value for selects.
- **Active nav link:** SiteHeader reads the pathname with usePathname. → pickActiveHref finds the longest nav href that equals the path or is a prefix followed by '/'. → That single link is marked active; the rest are not.
- **Import markers:** The admin list and edit page pass the events row to the shared origin helpers in event-origin.tsx. → importLabel returns nothing for source 'manual', 'WhatsApp' for 'whatsapp', and 'Imported (<source>)' for other sources. → EventBadges adds a 'Cancelled' badge when cancelledAt is set; cancelled events stay in the admin list. → The edit page's origin panel shows the badges and SourceRef, then the overwrite note. → Once adminEditedAt is set, the panel note switches to the edited-here date instead of the import warning.

## Key files

- components/site-header.tsx — top bar with public and admin nav sets, prefix-based active link, and the phone admin menu (closes on Escape)
- components/logo/boil-ticker.tsx — shared tick context and reduced-motion check
- components/logo/wiggle-icon.tsx — single animated logo image for the hero
- components/logo/wiggle-letters.tsx — the 'MSA at UCSC' letter strip with per-glyph phase and width-scaled glyphs
- components/upcoming-events.tsx — async server list of next occurrences with fallback text
- components/past-events.tsx — landing list of the most recent past events, newest first, linking to the calendar
- components/og/og-card.tsx — share-card image with the tagline 'Events and prayer times · ucscmsa.com'
- components/admin/event-origin.tsx — import and cancelled badges, source labels, and the guarded source-reference link
- components/ui/date-picker.tsx — calendar popup that writes yyyy-MM-dd
- components/ui/time-picker.tsx — 12-hour display over a 24-hour value, with popup
- components/ui/select.tsx — keyboard-driven dropdown over option objects
- components/ui/input.tsx — base text input with caller className appended
- components/ui/textarea.tsx — base textarea with caller className appended
- components/ui/button.tsx — variant and size button, type defaults to button
- components/ui/checkbox.tsx — label-wrapped checkbox, 44px touch target, controlled or uncontrolled state

## Rules and traps

- Animated logo parts read the shared tick through useBoilTick; a new animated element should use that tick, not its own timer.
- WiggleLetters glyphs must size from the viewport width; a fixed minimum height pushed the last letters off the right edge on 390px phones.
- Passing value makes a form control controlled; defaultValue is then ignored.
- DatePicker values are yyyy-MM-dd and TimePicker values 24-hour H:mm (parseHmm); the 12-hour display is only the UI.
- Button defaults to type="button"; a submit button sets type="submit".
- FadeIn is CSS-only; JS opacity would hide server HTML until hydration.
- UpcomingEvents is an async server component; keep its try/catch so a database failure shows the fallback line.
- PastEvents stays below Upcoming and quieter than it: list cards with small covers on the left, never full flyers, no tape (.pasted.event-list-card__cover::before).
- SiteHeader matches nav entries by longest href prefix; a nested admin path needs its own entry or it activates its parent link.
- No arrows in copy or labels; only named icons (calendar nav, date-picker months, flyer viewer, socials, event links) and the select caret. Public buttons are ghost (no border, hover:bg-ink/5) except the one primary, RSVP; icon-only ones keep an sr-only name.
- Off-site links open in a new tab: target=_blank, rel noopener noreferrer (event links add nofollow ugc), sr-only ' (opens in a new tab)'; e2e/links-and-arrows.spec.ts enforces it.
- The top bar has no background, so it must not stick (it would run over the text). Card dates use lib/day-label.ts; on the cached landing, DayText.

## What it talks to

- Calendar UI — UpcomingEvents links into /calendar/events/[id] with the occurrence start in the query string
- Admin UI — imports the shared form controls, SiteHeader's admin nav set, and the event-origin badges and source reference for the event list and edit page
- Landing and shell — the landing hero uses WiggleIcon with priority so it loads first; the landing also shows UpcomingEvents and PastEvents, the latter linking to the calendar
- Domain logic — UpcomingEvents formats times with formatLocal from lib/time.ts
- Data — UpcomingEvents reads upcoming occurrences through getUpcomingOccurrences in lib/db/queries; event-origin reads source, sourceRef, cancelledAt and adminEditedAt from events rows defined in lib/db/schema.ts
- Static assets — logo components load the webp frames from public/letters/
- Mobile e2e — e2e/mobile.spec.ts checks every page's control sizes and sideways scroll at 375, 390 and 768px
