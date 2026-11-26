# ucscmsa.com — Landing and shell

One layer of ucscmsa.com's stack, owning `app/layout.tsx, app/page.tsx, app/not-found.tsx, app/robots.ts, app/sitemap.ts, app/globals.css, app/opengraph-image.tsx`. The whole stack, and how the layers connect, is in `.ruri/architecture.md`.
Don't edit this file: ruri writes it. `ruri layer landing` prints it with every line numbered, what git says changed in this layer lately and what sessions learned working here; once you have read it that way, put right what your work changed — `ruri layer landing add|set|drop <section> …`. Where it and the code disagree, the code is right.

This layer is the public face of the site: the root layout that loads the Amiri and Inter fonts and site-wide metadata, the landing page, the 404 page, the sitemap, robots rules, and the default share image. It is built as Next.js 16 App Router files, with colors and type defined as Tailwind v4 theme tokens in globals.css. Before touching it, know that pages set their own metadata and fall back to the root layout's defaults, and that the sitemap and landing page are regenerated on timers, not per request.

## Where to change what

- **Fonts, colors, theme tokens and the cut-paper classes (.scrap, .pasted, .circled, .btn):** app/globals.css, app/layout.tsx
- **Site-wide metadata and title template:** app/layout.tsx, lib/site.ts
- **Landing page:** app/page.tsx, app/page.test.ts
- **Upcoming events on the landing page:** app/page.tsx
- **Entry animation (stagger):** app/globals.css
- **404 page and its ASCII art:** app/not-found.tsx
- **Sitemap:** app/sitemap.ts
- **robots.txt rules:** app/robots.ts
- **Default share image (Open Graph):** app/opengraph-image.tsx, components/og/og-card.tsx

## How it works

- **Landing page render:** Next.js serves app/page.tsx, prerendered and regenerated every 300 seconds (revalidate) → page.tsx sets its metadata with pageMetadata and absoluteTitle → It emits the JSON-LD scripts built by lib/seo.ts → It renders the see-through top bar (no logo), then the logo, the social buttons, PrayerSpace, Upcoming and Past events inside main#main
- **Sitemap generation:** Next.js calls app/sitemap.ts, cached for 3600 seconds (revalidate) → It reads id, updatedAt, endTime, recurrence, and cancelledAt from the events table → It keeps only rows that listedInSitemap accepts → lastModified for / is the newest updatedAt, or BUILD_DATE when there are no events
- **404 response:** An unmatched route renders app/not-found.tsx → A random index from 1 to 10 is chosen once per server boot → The file public/ascii/ascii<index>.txt is read from disk → The art is shown in an aria-hidden pre, and the page offers a link back home

## Key files

- app/layout.tsx — root HTML shell, font variables, and site-wide metadata defaults
- app/globals.css — Tailwind v4 import, color and font tokens, base styles, and animations
- app/page.tsx — landing page with its metadata, JSON-LD, and upcoming events
- app/sitemap.ts — sitemap built from events that are still listed
- app/robots.ts — crawl rules and the sitemap location
- app/not-found.tsx — 404 page showing random ASCII art
- app/opengraph-image.tsx — default share image for pages without their own

## Rules and traps

- Keep the CSS variable names --font-amiri and --font-inter in step with layout.tsx, because the @theme tokens in globals.css read them.
- Amiri is loaded at weight 400, normal style, for headings only; do not add bold or italic Amiri, since each adds preloaded files to every page.
- Every italic on the site is Inter; do not use Amiri for body text.
- Keep --color-dim at #6f655a; the comment records that #7a6f63 fails WCAG AA on paper.
- Do not put title, description, or url in the root openGraph metadata; pages without their own openGraph get their own title and description.
- Pages that need the bare title must set absoluteTitle, or the %s — site name template is applied.
- indexable is derived from IS_PREVIEW_DEPLOYMENT; preview deployments must stay non-indexable.
- Do not let the sitemap list deleted events, which are gone from the table, or cancelled events past their end; keep that filter in listedInSitemap.
- robots disallows /admin and /api without a trailing slash, so the paths themselves are covered; /login must stay crawlable so its noindex is seen.
- The 404 art must be at most 73 columns wide and needs public/ascii/ascii1.txt through ascii10.txt; ASCII_COUNT must match the number of files.
- The ASCII index is picked once per boot, not per request; do not move the random pick into the request path.

## What it talks to

- Components — page.tsx renders PrayerSpace, UpcomingEvents, WiggleIcon, and WiggleLetters; layout.tsx wraps the app in BoilTickerProvider; opengraph-image.tsx renders SiteCard
- Domain logic — metadata, JSON-LD, absoluteUrl, and listedInSitemap come from lib/seo.ts; names, URLs, and the preview flag come from lib/site.ts
- Data — sitemap.ts reads the events table through lib/db/client and lib/db/schema; events changing also changes the landing page and calendar dates
- Static assets — not-found.tsx reads public/ascii/ascii1.txt through ascii10.txt from disk
- Auth and access — robots.ts keeps crawlers out of /admin and /api; /login is left open so its noindex is read
- Calendar UI — the calendar pages share the events data that drives sitemap lastModified
