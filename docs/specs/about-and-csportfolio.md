# Spec: About section and csportfolio row

Status: built and live in `dff380c` (agreed 2026-12-14). Builds on `status-page-redesign.md` and `terminal-console-redesign.md`, including its Trim section.

## Goal

The user asked: "also add csportfolio, also the site currently just is a git tracker, add some about me etc." The page should say a little about who is behind it, and should list csportfolio, the most active project.

## What will change

### 1. About section

- Placed between the intro and Projects, with the heading "About".
- 2–3 short plain paragraphs, first person, no marketing language, no invented facts.
- Allowed facts only:
  - Platform Engineer at Deutsche Börse, based in Germany.
  - On GitHub since 2017.
  - The projects below are side projects, most of them Python and JavaScript.
  - csportfolio is self-hosted on my own server behind Apache, with GitHub Actions running the tests and deploying.
  - pic2stl converts images to STL for 3D printing.
  - nightcoremaker is an audio speed/pitch web app.
  - mu1 is a processor simulator.
- Not allowed: skills lists, years of experience, education, hobbies, Steam account name or SteamID, email, LinkedIn.
- GitHub stays the only contact link.
- The intro (h1, GitHub bio joke line, role line, avatar) stays. If the About text repeats the role, remove the role line from the intro.

### 2. csportfolio row

- First row in the Projects table (the most active project).
- `niljub/csportfolio` is a private repo, so the name links to the live site `https://niljub.dev/csportfolio/`, not to the repo.
- A small "private repo" tag next to the name, in the same style as the Archived tag but in a neutral colour, not the red-orange attention colour.
- Description, from its README: a public web app that values a Steam account's CS2 inventory at CSFloat's lowest listings and tracks it over time (Flask, SQLite, plain JS).
- Language: Python.
- Last push: date of the latest commit in the local `D:\Programming\csportfolio` (`git log`).
- Stars: "–" (not available).
- Commit activity: monthly commit counts from the same local git log for 2023-01..2026-12, in the same sparkline format, shared axis and accessible text as the other rows.
- `status.js` must not call the GitHub API for this row: no 404, no Unknown tag. The row does not count towards the "(some rows from the snapshot …)" note. Its baked values are snapshot data, covered by the existing data date line.

## Unchanged

- Palette, terminal look, the other three rows, and the data rules from the earlier specs (15-minute cache, cooldown, 90-day rule, archived/unknown detection).
- GitHub is the only contact link. No new channels, no skills, no personal details beyond the allowed facts above.

## Done when

- The page shows About and the csportfolio row at 1280px and 375px, in dark and light mode.
- No console errors.
- Live refresh of the other three rows still works.
- `node --check status.js` and `git diff --check` pass.

## Proof

From the repo root:

    python -m http.server 8000
    node --check status.js
    git diff --check

Then extend the existing Chromium proof script (`C:\Users\Nico\AppData\Local\Temp\opencode\niljub-terminal-proof\proof-trim.py`) for the new section and row: screenshots at 375px and 1280px in light and dark, no console errors, a normal run where the other three rows update live and csportfolio makes no API request, and a cache reload.

## Not included

- Skills, experience, education, hobbies, Steam identifiers, email or LinkedIn.
- A link to the private repo.
- Any change to the other rows, the palette or the terminal look.
- No commit or push without the user's OK.
