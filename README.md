# Family History Atlas

[LEARNINGS.md](LEARNINGS.md) sums up the research: what is known in each branch, how sure it is, and what was searched without success.

## Static site

Family data, names included, lives in `data/family.json`. `index.html` holds the interface.

- `node build-static.mjs` writes `dist/public/index.html`. Living people keep only their name and relationships; dates, places, notes and sources are removed from the file itself. It has no editor.
- `node build-static.mjs --full` writes `dist/private/index.html` with every field and the editor. Open it in a browser, edit, choose **Download backup**, and replace `data/family.json` with the downloaded `family.json`.

Someone counts as living when they have no death date and were born in 1920 or later, or have no dates and belong to the grandparents' generation or younger. Add anyone else to `living` in the data file. `publicFigures` keeps published details of living public figures. Append people without reordering: events, journeys and family lines refer to positions in the list.

`.github/workflows/pages.yml` publishes the public copy from `main` once GitHub Pages is set to **GitHub Actions**. **The published page strips living people's details, but the repository does not.** Making the repository public exposes `data/family.json` and its history.

The sections below describe the earlier private host, which still works.

The hosted atlas uses the owner-only Sites login. Keep that audience unchanged. Open a profile to **Edit profile**, **Add relative** or **Link existing**. Choose the relationship from the selected person's perspective. Generation 0 is the root, positive numbers are older rows and negative numbers are younger rows. An explicit sibling link does not infer a shared parent. Use **Edit link** to correct or remove a relationship. Filters › Include unproven people shows the complete graph.

**Save changes** appends a private D1 revision. Other devices load the latest version on return, refresh or **Check for updates**. Open forms stay untouched. If another device saves first, copy your draft before closing, refresh and reapply it. **History & restore** accepts a revision number or a full backup and creates a new revision. Version 0 always reconstructs the original tree from the immutable runtime seed. Restoring does not erase the intervening versions.

**Download backup** includes all editable records and relationships in plain JSON. Keep this file private. The offline overlay still covers the first 13 names and original seed event. The curated GEDCOM covers only the original verified relationships. Archival evidence and dates remain visible alongside user-entered events. Only known cities have map coordinates. The earlier offline guide describes the standalone file, which has no cloud saves.

## Passwords

The website is `dist/locked`: a sign-in page and one encrypted copy of the atlas per password, made by `node build-locked.mjs` after `node build-static.mjs`. Each copy holds only its own family lines, so a password cannot reveal another branch by looking inside the page. Pictures are encrypted one by one.

| Password | Lines |
|---|---|
| master | all |
| lazarov-lessner | Lazarov, Lessner |
| docio-rosado | Docio, Rosado · Mayoralgo |
| docio-rosado-mestre | the same plus Díez Mestre |
| pacheco | Baeza · Pacheco |

`data/access.json` holds a public key per role and its private key sealed with the password, so the automatic build needs no passwords. To change them, put one `role password` per line in a file outside the repository and run `node tools/set-passwords.mjs < file`. Never commit passwords. Capitals, hyphens, spaces and accents do not matter when typing one.

**The passwords protect the website, not this repository.** While the repository is public, anyone can read `data/family.json`, `site/docs` and their history on GitHub.

## Published interface

`site/` holds what only the published page uses: `views.js` (Abanico, Árbol and Camino, the person panel and search) and `views.css`. `build-static.mjs` copies the folder and loads it after the script in `index.html`, whose data and tree layout it reuses. `site/vendor/` has D3, Motion and the Newsreader and Inter fonts with their licences; all are free to use. `#abanico`, `#arbol` and `#camino` link to each view. The first visit plays a short film of the tree from the oldest ancestor to today, then the fan opens first. Animations are off for visitors who ask for reduced motion.

## Language and views

Spanish is the default; the header button switches to English and remembers the choice on that device. English text in the code is the lookup key for the `ES` dictionary, with `ES_BIOS` and `ES_SOURCES` beside it. `node test.mjs` fails if a source, event, profile or labelled control lacks Spanish. **Close family** derives siblings and co-parents from shared links for display only. **Full tree** shows one family line at a time, oldest generation first, with older generations folded until opened from a card. **Whole family** shows every line. `tests/tree.py` checks this layout on the public build; it needs `CHROMIUM` set as for `tests/browser.py`.

## Maintenance

Keep the Sites project owner-only. Configure ATLAS_FAMILY solely as a runtime secret, with a 13-element names array, integer year and supported city. Bind D1 as DB. The Worker initializes the idempotent schema from migrations/0001_history.sql. Build with Node 24 using `node build.mjs`. Package dist/server/index.js with the existing Sites hosting manifest specifying the DB binding and no static directory. The hosting platform authenticates reads. Writes additionally require a signed-in visitor ID, same origin, JSON and a custom request header. Never expose the Worker outside that authentication boundary.

Run `node test.mjs`, `node tests/static.mjs`, `node build.mjs`, `node tests/local.mjs` and `python tests/browser.py` from the repository root. Browser tests require Python Playwright and /usr/bin/chromium, or another path in CHROMIUM. They route a synthetic HTTPS origin to an in-memory SQLite adapter. Never test writes on the live family. The editor supports 500 profiles, 1,500 links, generations −100 to 100 and an 800,000-byte request. History is append-only. No background polling or external database is required.

## One-time private import

The optional Sites runtime binding ATLAS_ADDITIONS_1 is read inside the Worker. The first current-tree request appends the validated merge to D1. A marker stored inside that immutable revision survives edits, backup restores and undo. Historical reads never initiate an import. Revision 0 remains the unchanged seed. Do not delete the migration revision or reuse this binding for later updates. Run `node tests/import.mjs` after building to exercise concurrency, deduplication and restore with synthetic fixtures.

## Documents and life events

Documents has two views: bubbles by person, and stories. Stories list every document by topic or by period, with a filter by type. What was happening in the world around each family is in `data/world.json`: dated facts, old borders, arrows and sources, shown in the map (Geopolitics) and inside the stories. The groups are in `sets`, and each document names its group in `set`. Scans live in `site/docs/`; their titles, people and source links are in `docs` in `data/family.json`. Dated life events are in `life`, in the same file. Research tasks are in `NEXT-STEPS.md`. The Timeline has the whole family's dated documents and events, the path from one ancestor to today, and each person's life span. The map is `site/map.js`; it draws the places in `places` over the outlines in `site/land.js` (Natural Earth, public domain). Portraits come from Wikimedia Commons, with author and licence shown in the viewer.
