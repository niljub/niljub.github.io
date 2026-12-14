# Spec: terminal console redesign

Status: built and live in `26190cc`; palette changed in `6d9acbb`; trimmed in `f4eae7c` (see the Trim section, which overrides older sections; the About section and csportfolio row are in `about-and-csportfolio.md`). Builds on `status-page-redesign.md`.

## Goal

The live status page still looks generic. Keep what it says and how it works, and change only the presentation so it reads like the output of a `niljub status` command.

## Source of truth

`docs/specs/status-page-redesign.md` stays the source for content, honesty rules, data logic, caching and status definitions. This spec changes presentation only. If the two disagree on look and feel, this one wins.

## What will change

- **Overall look:** mostly monospace, with phosphor-green ink and bright green accents on near-black. Under `prefers-color-scheme: light`, use dark green ink on pale green paper. Use dimmer greens for secondary text, rules and zero-activity marks, yellow-green for healthy status, and red-orange only where attention is needed. No boxed cards, glow, scanlines or text shadows. System font stacks only.
- **Layout, top to bottom:**
  1. A prompt line, e.g. `$ niljub status`.
  2. A table of services (one row per project) with name (link to the repo), one-line description, status (shape plus text label), language, last push and activity.
  3. Text sparklines for activity, drawn from the existing 48-month shared-axis data using block characters.
  4. A short legend of the status definitions, folded away by default (`<details>`/`<summary>`).
- **Monogram:** replace the grid glyph next to "PROJECT STATUS" with a simple original "nj" monogram as inline SVG. Make `favicon.svg` match it.
- **Avatar:** stays (`avatar.png`). Restyle only enough that it fits the new look.
- **Narrow screens:** at 375px the table must not scroll sideways. It may stack each row into a block.
- **Originality:** don't copy an existing terminal theme or site.

## Unchanged

- The same facts only. GitHub is the only contact. No new copy, skills or channels.
- Status definitions and the snapshot/live/mixed labels.
- Activity data: the real 48-month commit counts on one shared axis (same scale for all rows). Sparklines are text or block characters but must stay real, and nonzero months must be visible, not rounded down to empty. Counts are available in accessible text.
- The 15-minute `sessionStorage` cache and cooldown. A 404 gives Unknown. No uptime numbers.
- Works with JS off, with static fallbacks baked into the HTML.
- No dependencies, no build step, relative URLs only, no `CNAME`.

## Accessibility

- Text contrast meets WCAG AA in both themes.
- Focus is visible on every interactive element, including the `<summary>`.
- Status is never conveyed by colour alone.
- Nothing animates when `prefers-reduced-motion: reduce` is set. A blinking cursor is allowed only if reduced motion turns it off.
- Sparklines have a text alternative with the real counts. Decorative block characters are hidden from assistive tech.

## Files

Likely `index.html`, `styles.css`, `favicon.svg`, and `status.js` only where it renders the activity or the markup changed. Update the README if the structure changes.

## Done when

- The page reads as a `niljub status` console in dark (default) and light, at 375px and 1280px.
- The legend is folded by default and opens with keyboard and pointer.
- The header shows the "nj" monogram and `favicon.svg` matches it.
- There is no sideways scroll at 375px.
- Sparklines match the real data, with nonzero months visible and counts in accessible text.
- JS off, API blocked, a normal run and a cache reload all behave as in the previous spec, with no JS errors.

## Proof

From the repo root:

    python -m http.server 8000
    node --check status.js
    git diff --check

In headless Chromium against `http://localhost:8000`, as in the previous spec:

1. Screenshots at 375px and 1280px wide, light and dark (4 shots).
2. JS disabled: fallbacks present, page complete.
3. `api.github.com` blocked: fallbacks stay, no console errors.
4. A normal run: live values appear, no console errors.
5. A reload within 15 minutes: values come from the cache, no console errors.

## Not included

- New facts, contact channels or projects. Mini-demos, custom domain or `CNAME`, analytics, build tooling, dependencies, token-authenticated API use.
- No commit or push without the user's OK.

## Trim (2026-12-14)

The user said the site "still looks super ai coded" and chose "keep it, just trim", keeping the commit-activity charts. This section supersedes the parts of this spec and of `status-page-redesign.md` that it contradicts (per-row snapshot labels, summary bar, status column, legend).

### Changes

- Remove the summary bar ("All systems operational", "3 / 3 services operational").
- Remove the Status column. Active and idle are no longer shown. Archived or Unknown appear only as a small tag next to the project name, and only when that state applies.
- Show the data date once: a small line at the bottom of the page that says when the data is from and updates when live data arrives. No per-row "Snapshot as of" labels.
- Drop the "N commits shown" line above each chart. The sparklines, their range labels and their aria-labels stay.
- Remove the status legend (`<details>`).
- Remove the ↗ arrows from all links.
- Headings use normal case with no letter-spacing. "Services" becomes "Projects".
- Remove the profile quote bar, the background box behind the monogram (header and favicon), and the shaded table header band.
- `<title>` and `og:title` become "niljub".

### Unchanged

- The green phosphor palette and light variant, the avatar, the `$ niljub status` h1.
- The data logic: fetching, 15-minute cache, cooldown, 90-day rule, archived/unknown detection.
- The phone stacking layout.
- Accessibility: contrast AA, status never colour alone.

### Done when

- All of the above is visible at 1280px and 375px in dark and light mode.
- Live refresh still updates dates, stars, charts and tags.
- `node --check status.js` and `git diff --check` pass.
- There are no console errors.
