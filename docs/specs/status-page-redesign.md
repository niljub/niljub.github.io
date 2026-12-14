# Spec: status-page redesign

Status: built and live in `c176eb3` (option 1, "status page / ops console"); later trimmed in `f4eae7c`, see the note below. Option 3's live mini-demos are out.

## Goal

The portfolio currently looks generic. Present it as a service status page, which suits a platform engineer, without adding any new facts about the person.

> **Superseded in part (2026-12-14):** the "Trim" section of `terminal-console-redesign.md` removes the summary bar, the status column, the status legend and the per-row snapshot labels. Where this spec requires them (Concept, Honesty rule, Done when), the trim wins.

## Content (existing facts only)

- Name: `niljub`
- Tagline: "I can speak 11 languages. German, English and Binary."
- Bio: "Platform Engineer at Deutsche Börse, based in Germany."
- Avatar: `avatar.png`
- Contact: GitHub (`https://github.com/niljub`) only
- Projects, exactly three, with current one-line descriptions and languages:
  - pic2stl: "Python package that converts images to 3D STL models." (Python)
  - nightcoremaker: "A web app for adjusting an audio file's speed and pitch and downloading the result." (Svelte)
  - mu1: "A graphical simulator that shows how the mu1 processor executes instructions step by step." (JavaScript)

No invented skills, employers, years or other contact channels.

## Concept

- Status-page header, e.g. "niljub · all systems operational". The overall line is derived from the service rows, not hard-coded to "operational" in JS (the static fallback may say it).
- Each project is a "service" row with: name (link to the repo), one-line description, status indicator (icon/shape plus text label), language, last push, and an activity bar.
- A legend, like a status page, that defines every status and where each number comes from.

## Honesty rule

Every number and status comes from real GitHub data or is clearly static.

- Source: public REST API, unauthenticated: `GET /repos/niljub/<repo>` (`pushed_at`, `stargazers_count`, `archived`, `private`/visibility) and real commit activity (e.g. `/repos/niljub/<repo>/stats/participation` or recent commits). The activity bar must be drawn from real commit counts, never decorative.
- No made-up uptime percentages, response times, incidents or history.
- Status definitions (shown in the legend; exact thresholds to settle in implementation and stated on the page):
  - Operational (active): public, not archived, `pushed_at` within the recent window (proposed: 90 days).
  - Operational (idle): public, not archived, `pushed_at` older than the window.
  - Archived: `archived` is true.
  - Unknown: no data (fallback shown, labelled as of the baked-in date).
- Static values (names, descriptions, languages, fallbacks) are labelled as static where they could be mistaken for live data, e.g. "as of <date>".

## Progressive enhancement

- With JS off the page is complete and correct: static fallback values (status, language, last push, stars, activity) are baked into the HTML, including replacing the hard-coded "11 stars" with a value JS refreshes.
- JS refreshes the values from the GitHub API. On failure, rate limit (60 req/h per IP), or blocked network, keep the fallbacks quietly: no console errors, no error banners, no layout shift.
- Cache responses in `sessionStorage` (with a timestamp and a short TTL) so reloads stay under the limit. Fetch failures are handled with caught promises; nothing uncaught.
- Only update the DOM when data validates; partial results update only the rows that succeeded.

## Constraints

- Plain HTML/CSS/JS, no build step, no dependencies, no external fonts or CDNs. System font stacks only.
- Relative URLs only. No `CNAME` (the `niljub.dev` move comes later; see README).
- Keep light and dark themes (`prefers-color-scheme`) and `prefers-reduced-motion` (no animation when reduced).
- Accessible: real text, sufficient contrast (WCAG AA), status never conveyed by colour alone (icon/shape plus label), sensible landmarks and headings, visible focus, `<time>` for dates.
- Visual: don't use the dark-navy-with-pill-tags look. Don't copy any specific existing status page or site.
- Likely files: `index.html`, `styles.css`, a small `status.js`, and a README update if the structure changes.

## Done when

- The page clearly looks like a status page in light and dark, at about 375px and at desktop width.
- With JS on, live values (pushed date, stars, status, activity) load from the GitHub API.
- With JS off, or with `api.github.com` blocked, the fallback values show and nothing breaks.
- No console errors in any of those runs.
- Legend on the page matches the actual status logic.
- README updated if the structure changes.

## Proof

From the repo root:

    python -m http.server 8000

Then, in a headless browser against `http://localhost:8000`:

1. Screenshots at 375px and 1280px wide, light and dark (4 shots).
2. A JS-disabled run: fallbacks present, page complete.
3. A run with `api.github.com` blocked: fallbacks stay, console has no errors.
4. A normal run: live values appear and the console has no errors.

## Not included

- Live mini-demos (option 3), custom domain or `CNAME`, new contact channels, new projects or copy, analytics, build tooling, any server or token-authenticated API use.
- No commit or push without the user's OK.
