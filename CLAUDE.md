# Atlantikwall archive (belgianatlantikwallbunkersite.be)

Static Astro site with German Atlantic Wall positions, in Dutch, English and French. The content belongs to the editor, a friend of the repo owner. The editor is not technical and changes texts and photos only through Pages CMS (`.pages.yml`), which commits straight to `main`. Every push to `main` publishes, unless it only changes `vragen/`.

## Commands

- `npm run dev`: http://localhost:4321
- `npm test`: unit tests, about 10 s
- `npm run controleer`: checks all content, about 20 s
- `npm run build`: content check + build, about 1 min. Run this and `npm test` before calling a change done.

## Hard rules

- **Git is read-only for Claude.** The owner reviews the working tree and commits. A hook enforces this (`.claude/hooks/`). To undo your own edit, edit the file back.
- **Never delete untracked or git-ignored files.** Git can't bring them back; some are the editor's originals. List them instead.
- **Never invent or guess history**: no dates, coordinates, places, units or translations that aren't in the source. Put doubts in `vragen/`, one file per question. The editor answers there through Pages CMS. Before adding a question, or when asked to process the answers ("verwerk de antwoorden"), read `.claude/rules/vragen.md`.
- **The editor must always be able to publish.** Only broken content (unreadable file, missing photo, impossible value) may fail the check. Historical doubts and missing extras are warnings.
- **Existing web addresses keep working.** Slugs follow from folder names. Moving a unit needs a line in `omleidingen.json`.

## Good to know

- The repo is public and hosting must stay free (GitHub Pages, free Pages CMS plan).
- Site texts, code comments, tests and commit messages are in Dutch; `docs/` and this file are in English. German military terms stay German in every language.
- `dist/`, `.astro/` and `.astro-cache/` are build output.
- The look is deliberate: concrete, embrasure, stencil titles, file cards. Refine it, don't redesign it.

More detail: `docs/beheer.md` (setup, workflow, table of what lives where), `HANDLEIDING.md` (the editor's manual, Dutch). Rules for content and for the interface load by themselves from `.claude/rules/`.
