# Visualization plan (draft)

**Progress:** built on a branch: step 1, the focused family view from step 3, map journeys and life-bar timeline from step 4, the Spanish/English switch from step 5, and a static build for GitHub Pages.

Based on the code on `main`, viewed on desktop (1360px) and phone (390px). Family names now live in `data/family.json`, by the owner's decision.

## What we have

**Worth keeping**
- Owner-only login, with private names stored outside the code
- Editing, revision history, restore and backup, all covered by tests
- Careful evidence levels: verified, family, probable, possible
- 30 catalogued sources, and a restrained paper-and-green look

**What makes it hard to use**

| Problem seen | Effect |
|---|---|
| Opens on filters and a wide diagram | No obvious place to start |
| On a phone, about 420px of header and filters comes before any content | Half the first screen is controls |
| Tree cards show codes such as `M A J V Y Z O b` | Means nothing to relatives |
| Root at the top, ancestors below | Reads upside down for most people |
| The phone tree cuts off cards and needs sideways scrolling | Hard to follow a family line |
| The profile sits below the main view on a phone | Relatives may never find it |
| The map shows dots, without journeys or dates | The "atlas" part is weak |
| The timeline is a plain list | Does not show overlapping lives |
| No portraits or stories, and English only | Feels like a database |

**Limits in the data**
- Branch can only be paternal or maternal, so family lines cannot have their own page or colour
- Marriages have no dates or order, so several marriages cannot be shown properly
- Historical events and map cities are fixed in the code. Only births and deaths can be added in the editor
- People are identified by list position, which makes merging research fragile

## The new design

Open on **people and stories**. Tree, map and timeline become three ways into the same data.

| Screen | What changes |
|---|---|
| **Home** (new) | Large search, grandparent cards, one featured story, one card per family line |
| **Person page** (new) | Portrait or initials, life in one sentence, close family, life events, places, stories, sources |
| **Tree** | One person in the centre: parents **above**, partners beside, children below. Tap to recentre. "Go further back" follows ancestors |
| **Map** | Journeys per person or family line, with a time slider |
| **Timeline** | Life bars grouped by family line, with historical events behind |
| **Family line** (new) | Oldest known ancestor, key people, open questions |
| **Mysteries** (new) | Unproven leads, with "Do you know something?" |
| **Sources** | Today's Documents page, with plain titles first and archive codes under "details" |

Hard cases:
- **Several marriages:** ordered strip of partners with dates, children grouped under each
- **Large sibling groups:** compact row that expands
- **Repeated names:** always show years or relationship beside the name
- **Unproven relatives:** never joined to the main tree by a solid line

Evidence appears as words plus an icon: **Confirmed, Family memory, Probable, Unproven lead**. Tapping shows the sources, including any that disagree.

Style: keep the green and paper palette, add one muted colour per family line, 18px body text, large tap targets, dark mode. Spanish first, with an English switch. Real photos only, with permission recorded; no AI-generated faces.

## Technical approach

Improve the current app rather than rebuild it. The login, history and tests are the hardest parts and already work.

- Split the single `index.html` into small source files, with `build.mjs` still producing one deployable file
- Add a version 2 data format: stable IDs, family lines, dated and ordered partnerships, events, places, stories, photo references
- Convert old revisions when read, never rewriting them. Old backups must still restore
- Keep the data in one file, and strip living people's details when building the public page

## Order of work

1. **Quick wins**, no data change: ancestors above, codes off the cards, filters behind one button, profile first on phones, plain labels
2. **Data format 2**: conversion, editor and tests. *Done when an old backup restores with nothing lost*
3. **Home, person pages, focused tree.** *Done when an older relative can find a grandparent unaided on a phone*
4. **Map journeys, life-bar timeline, family lines**
5. **Mysteries, photos, Spanish and English, printable tree, fuller GEDCOM export**

Research is imported after step 2, as a reviewed revision that can be undone.

## Decisions needed

1. **Audience:** a public page with living people's details removed, or family only?
2. **First language:** decided, Spanish
3. **Hosting:** decided, a static page on GitHub
