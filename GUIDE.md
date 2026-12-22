# Family Atlas • private research edition

Download index.html from this branch and open it directly in a modern browser. No build, account, server or npm install required. Run node test.mjs from the checkout for the JavaScript smoke test. This uses a minimal document stub and does not check browser layout.

## Private session
On the private deployment, signing in automatically loads /api/family from the ATLAS_FAMILY production secret. Never log the body. Keep the site owner-only. Keep API responses private and uncached. If restoring the offline version, expand Family data. Paste JSON containing names (13 strings in people array order, starting at index zero), year (the root birth year as a number), and city (one key from places). Load overlay activates the research layer. Save overlay downloads the session data. Paste the saved file contents to restore. Keep your file in a private folder outside the repo. Reload to discard temporary edits and restore the hosted default, or clear the offline session. The source contains public biographical research, no private root name or private family documents. Ignore rules are a precaution, not encryption.

## Reading the evidence
The hosted page starts on the full tree. Clear Research leads to show only three corroborated links. The working tree adds one probable, four possible and four family links. GEDCOM includes the three corroborated links. Full JSON preserves all evidence labels. Five levels count leads. No original family vital certificate has been examined. Document details carry source keys. Dates for disputed births are alternatives. The slider filters by earliest candidate birth, retains people after death and hides unknown years until 2026. Profiles summarize full lives. The map uses approximate city points and Natural Earth public domain land polygons, 1:110m, reduced to integer SVG coordinates from https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson. Letters describe catalogue locations. No travel route can be reconstructed from them alone.

## Research log and next steps
1. Compare both Bayamo January registers (B) before accepting either birth year. Request a Santiago 1914 birth page (H) using the exact date in C.
2. Seek the Bârlad birth act (Q) before accepting R. J supports an unnamed grandfather's migration, not his identity or a Kyiv origin.
3. Obtain municipal birth registrations (X) before adding Spanish collateral or estate claims. Do not equate name matches with relatives.
4. S and U are archival letter descriptions. V is a television retrospective. Review originals before transcribing further. Linked sources retain their respective rights.

5. O independently supports Elsa’s father. It does not corroborate her mother. I establishes a marriage by 1943. In P ask about a 1950 address or name index before attempting a household attribution.
6. Y and Z link to RTVE originals. G is a portrait finding aid, not a licence to republish the photograph.

## Maintenance
Edit the script in index.html. Add a unique source key to sources with title, language and reference, claims and URL. Append a person without reordering old indices. Use child index, parent index, status and source keys for links. For events supply year, person index, city or empty string, description and source keys. Update the overlay schema, filter birth years, generation rows, and tests when extending the dataset. Record uncertain links separately and review before changing the verified filter. Family names belong in data/family.json, not in index.html.
