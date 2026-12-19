# Setup and maintenance

[← Back to the README](../README.md)

## 1. First deploy

1. Create an empty repository on GitHub. On a free plan it must be **public**, otherwise GitHub Pages isn't available. See [Public or private](#public-or-private) first: it is hard to undo once photos have been uploaded.
2. In the repository: **Settings → Pages → Source: GitHub Actions**. Do this before the first push.
3. Push:

   ```sh
   git init -b main
   git add .
   git commit -m "Eerste versie"
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

4. Follow the run under **Actions**. The site appears at `https://<user>.github.io/<repo>/`.

The site reads its own address from the Pages settings during the build, so nothing in the code needs to change for the repository name or the domain.

The owner's original Word document and email attachment are in `.gitignore`, so they don't end up in a public repository.

### GitHub settings

| Where | Setting |
| --- | --- |
| Your account → Password and authentication | Two-factor authentication on |
| Settings → Actions → General → Workflow permissions | **Read repository contents** (the workflow asks for more where it needs it) |
| Settings → Rules → Rulesets, for `main` | Block **force pushes** and **deletions** only. Don't require pull requests or status checks: Pages CMS and the workflow save straight to `main` |
| Settings → Advanced Security | Dependabot alerts on |
| Settings → Collaborators | Nobody but you. The editor is invited in Pages CMS, not here |
| Watch → Custom → Issues | On, so that a failed publication reaches you by email |

## 2. Custom domain

1. Optional but recommended: verify the domain under your GitHub account, **Settings → Pages → Add a domain**. This prevents others from claiming it.
2. In the repository, **Settings → Pages → Custom domain**: enter the domain and save. No `CNAME` file is needed.
3. At the DNS provider, remove any default records for these names and add:

   | Name  | Type  | Value                                                                                          |
   | ----- | ----- | ---------------------------------------------------------------------------------------------- |
   | `@`   | A     | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (four records)       |
   | `www` | CNAME | `<user>.github.io` (without the repository name)                                               |

   GitHub redirects between the `www` and bare versions by itself.

4. **Rebuild once**: **Actions → Site publiceren → Run workflow**. The site moves from `/<repo>/` to the root of the domain, and until this rebuild the pages have no styling or working links.
5. Tick **Enforce HTTPS** once GitHub allows it (can take up to 24 hours).

## 3. Invite the editor in Pages CMS

1. Sign in at [app.pagescms.org](https://app.pagescms.org) with GitHub and install the GitHub App, for this repository only.
2. Open the project. **Handleiding**, **Eenheden**, **Startpagina**, **Begrippen** and **Foto's** should appear in the sidebar.
3. Go to **Collaborators → Invite collaborator** and enter the editor's email address.
4. The editor opens the link in the email and signs in with that same address. No GitHub account needed.

Invite a second address of your own first, and make a test edit with it: you'll see exactly what the editor sees. The free plan covers all of this.

The Pages CMS interface is not available in Dutch; the labels and help texts of our own fields are. The owner's guide, [HANDLEIDING.md](../HANDLEIDING.md) (Dutch), is the first item in the CMS menu; send it along with the invitation too.

## 4. What happens after a save

`.github/workflows/deploy.yml` does this, in order:

1. **Process uploads** (`npm run verwerk`). Photos are scaled to at most 2000 px and stripped of metadata, including GPS. Short `maps.app.goo.gl` links are replaced by coordinates.
2. **Check all content** (`npm run controleer`). Required fields, types, duplicate names under one parent, missing or damaged photos, units whose parent was deleted, units nested under a lower-ranking one, coordinates (readable, inside the area, not swapped), occupation dates (Tot not before Van) and redirects.

   It also prints **warnings** that never stop the site: photos smaller than 600 px, captions only in French, positions without a location, and draft translations still to review. They appear in the run's summary on GitHub, not in the issue.
3. **Build and publish.** Visitors get small WebP versions of the photos.
4. **Save the processed files** back to the repository, in a separate job.

The build checks out the full git history without file contents (`fetch-depth: 0`, `filter: blob:none`): **Recently added** on the home page uses the date each unit was first committed (`src/lib/geschiedenis.mjs`).

If step 2 or 3 fails, nothing is published and the previous version stays online. The workflow then opens an **issue** that says in Dutch what is wrong and in which file, and GitHub emails you. The next successful run closes it. Later edits also wait until the problem is fixed.

The editor can see whether an edit is live from the line **Laatst bijgewerkt op** at the bottom of every page.

### Renaming, moving and undoing

- **Changing a name doesn't change the web address**, so existing links keep working.
- **Moving a unit** to another parent is done in git, and does change the address. Add a redirect for each address that moved, in `omleidingen.json`:

  ```sh
  git mv src/content/eenheden/aok-15/kva-x src/content/eenheden/aok-07/
  ```

  ```json
  { "aok-15/kva-x": "aok-07/kva-x" }
  ```

- **Undoing an edit:** `git revert <commit>` and push. Pages CMS saves every change as its own commit.

## 5. Security and privacy

- **The site** is plain files: no server, database, login, cookies or forms. A Content Security Policy only allows scripts from the site itself and map data from OpenFreeMap. When you add something from another domain, such as a video, add that domain in `astro.config.mjs`.
- **The editor** can only change what `.pages.yml` lists: units, home page, glossary and photos. The code, the workflow and the configuration are out of reach. HTML and scripts in texts are removed, and only JPG, PNG and WebP can be uploaded.
- **The workflow** reads uploads without write access. Writing, publishing and opening issues are separate jobs. There are no secrets. All actions are pinned to a commit; Dependabot proposes updates monthly, and `controle.yml` tests them. Merge those when the check is green.
- **Pages CMS** is an outside service with write access to the repository. Install it for this repository only, and remove it under **GitHub → Settings → Applications** if you ever stop using it.

### Public or private

Git keeps every version. The photos on the site have no GPS data, but **the original upload stays in the history**, including where it was taken. In a public repository anyone can look that up. The same goes for fields hidden with **Niet tonen op de site**. A private repository solves both, but GitHub Pages then needs a paid plan (GitHub Pro).

With a public repository, the editor should switch off the camera's location. If a sensitive photo gets in anyway, deleting it is not enough: the history has to be rewritten (`git filter-repo`) and GitHub Support asked to clear its cache.

## 6. Limits and backups

| Limit | GitHub's | Expect to reach it at |
| --- | --- | --- |
| Published site | 1 GB | about 3,500 photos (about 230 kB each in all sizes) |
| Repository | 1 GB recommended | a few hundred phone photos of 3 to 8 MB, because the originals stay in the history |
| Traffic | 100 GB per month | far away for a site like this |
| Build time | free when public; when private, an included monthly amount of roughly 2,000 minutes (3,000 with Pro) | several hundred saves per month |

The number of units is no problem: with 3,000 extra positions the build took 5 minutes the first time and under a minute after that, and the map and search stayed quick. Photos are the real limit. Before adding thousands, move them out of the repository, to cloud storage such as Cloudflare R2. Pages CMS supports that, but only on its paid plan. Making photos smaller before uploading helps a lot too.

**Backups.** Git has all texts, photos and code with their full history. Every clone is a complete backup, so run `git pull` on your own computer now and then. Not in the repository, so note them somewhere: the domain and DNS records, the GitHub settings above, the Pages CMS invitations, and the owner's original Word document. Unsaved drafts only exist in the editor's browser.

**Outside services.** The map background comes from [OpenFreeMap](https://openfreemap.org), which is free but gives no uptime guarantee. If it is down, the markers still show. If Pages CMS ever stops, the site keeps working and the files can be edited on GitHub. **Bij mij in de buurt** needs HTTPS; the visitor's position stays in their browser.

## 7. Working on the site

Needs Node 22.23.4 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # location, fields, languages, search, links, timeline and content checks
npm run build    # check + build, same as the workflow
```

| What                                        | Where                                                  |
| ------------------------------------------- | ------------------------------------------------------ |
| Units; the folder structure is the hierarchy | `src/content/eenheden/**/index.md`                     |
| Forms in the CMS, list of unit types        | `.pages.yml`                                           |
| Choices for Toestand and Toegang            | `.pages.yml`; the site and map filters follow          |
| Field rules                                 | `src/lib/schema.mjs` (keep in step with `.pages.yml`)  |
| Glossary                                    | `src/content/begrippen.md`, also editable in the CMS   |
| Overview of levels above the glossary       | `niveaus` in `src/paginas/Begrippen.astro`             |
| Abbreviations page (weapons, origin letters, units) | `src/lib/afkortingen.mjs`                      |
| Redirects for moved units                   | `omleidingen.json`                                     |
| Content Security Policy                     | `astro.config.mjs`                                     |
| Places without a directions button          | `GEEN_ROUTE` in `src/lib/schema.mjs`                   |
| Pictures shown when a link is shared        | `src/lib/deelbeeld.ts`                                 |
| Logo; dark version and phone icon follow from it | `src/assets/logo.png`, then `npm run logo`          |
| Which language of a text a visitor sees (fallback rule) | `src/lib/talen.mjs`                         |
| Texts of the site itself (menus, buttons, map) in NL/EN/FR | `src/lib/vertalingen.mjs`                |
| Pages, shared by all languages              | `src/paginas/`; the routes are in `src/pages/` (Dutch) and `src/pages/[taal]/` |
| Language menu, remembered language, theme   | `src/layouts/Basis.astro`, `src/lib/bediening.ts`, `src/lib/taalkeuze.mjs` (inline head script; its hash is added to the CSP automatically) |
| Photo rows, "show all", shared captions     | `src/lib/fotoreeks.ts`, `src/lib/fotogroepen.mjs`, `src/components/Fotos.astro` |
| Photo viewer (zoom, arrows, swipe, back button) | `src/lib/vergroot.ts`                             |
| Search index (units, types, troops, captions) | `src/lib/indeling.ts`, `src/lib/zoeken.ts`, `src/lib/zoektekst.mjs` |
| Automatic links to glossary terms and positions | `src/lib/koppelingen.mjs`, `laadKoppelaar` in `src/lib/begrippen.ts` |
| Troop pages; spellings that count as the same unit | `src/lib/troepen.mjs`, `troepen()` in `src/lib/boom.ts` |
| Timelines                                   | `src/lib/tijd.mjs`, `src/components/Tijdlijn.astro` |
| Warnings that don't stop the site           | end of `src/lib/controle.mjs`                        |
| Ranking of unit types                       | `RANGORDE` in `src/lib/schema.mjs`                     |
| Area in which positions are allowed         | `GEBIED` in `src/lib/locatie.mjs`                      |
| Map colours and layers, marker shapes       | `src/lib/kaartstijl.ts`, `src/lib/kaarttekens.ts`      |
| Colours (light and dark), typography, layout | `src/styles/site.css`; the colour tokens with `light-dark()` are at the top |

A new unit type only needs a line in `.pages.yml`; add it to `RANGORDE` too if it has a fixed rank. Festung, Verteidigungsbereich, Verteidigungsstab, Stadtverteidigungsraum and Sector have none, so they are allowed anywhere. Positions are currently allowed from the Wadden Sea to the Spanish border; widen `GEBIED` if Denmark or Norway are ever added.

### Languages

Every page exists three times: Dutch without a prefix (`/aok-15/`), English under `/en/` and French under `/fr/`. The slugs stay Dutch in every language, so a link only needs the prefix. Each page lists its other languages with `hreflang`, and so does the sitemap.

- **Content** has one field per language: the base field is Dutch (`bijschrift`, `tekst`, `uitleg`), then `<field>_en` and `<field>_fr`. The Dutch description of a unit is the body of its `index.md`. A visitor sees the chosen language, else English, else Dutch, else French.
- **Draft translations** are listed per item in `concept` (field names such as `bijschrift_fr` or `tekst`). The site marks them, and `npm run controleer` counts them as warnings.
- **German terms stay German** in every language (Stützpunkt, Munitionsunterstand, sMg 34…).
- **Visitors are never redirected** on a first visit, and neither are search engines. Only someone who picked a language in the menu is sent to that language on later visits (`localStorage`).
- A new key in `vertalingen.mjs` needs all three languages; `test/talen.test.mjs` checks that, and that every choice in `.pages.yml` is translated.

### Dark mode

The site follows the system setting; the moon button in the bar overrides it and remembers the choice. All page colours are tokens at the top of `site.css`. The bar, buttons and photo frames stay black in both themes. The map switches palette live (`kleuren()` in `src/lib/kaartstijl.ts`). The logo always sits on black, so it needs no dark variant. The favicon is the simple bunker in `public/favicon.svg`, drawn by hand because the logo is too detailed at 16–32 px.
