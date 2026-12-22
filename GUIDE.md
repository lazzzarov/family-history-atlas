# Family Atlas • private research edition

Download index.html from this branch and open it directly in a modern browser. No build, account, server or npm install required. Run node test.mjs from the checkout for the JavaScript smoke test. This uses a minimal document stub and does not check browser layout.

## Private session
Expand Private family overlay. Paste JSON containing names (13 strings in people array order, starting at index zero), year (the root birth year as a number), and city (one key from places). Load overlay activates the research layer. Save overlay downloads the session data. Paste the saved file contents to restore. Keep your file in a private folder outside the repo. Reload to clear the active overlay. The source contains public biographical research, no private root name or private family documents. Ignore rules are a precaution, not encryption.

## Reading the evidence
The default graph draws only the two corroborated parent-child links. The working tree adds two probable, four possible and four family links. Five levels count leads. No original family vital certificate has been examined. Document details carry source keys. Dates for disputed births are alternatives. The slider filters by earliest candidate birth, retains people after death and hides unknown years until 2026. Profiles summarize full lives. The map uses approximate city points and schematic outlines. Letters describe catalogue locations. No travel route can be reconstructed from them alone.

## Research log and next steps
1. Compare both Bayamo January registers (B) before accepting either birth year. Request a Santiago 1914 birth page (H) using the exact date in C.
2. Seek the Bârlad birth act (Q) before accepting R. J supports an unnamed grandfather's migration, not his identity or a Kyiv origin.
3. Obtain municipal birth registrations (X) before adding Spanish collateral or estate claims. Do not equate name matches with relatives.
4. S and U are archival letter descriptions. V is a television retrospective. Review originals before transcribing further. Linked sources retain their respective rights.

## Maintenance
Edit the script in index.html. Add a unique source key to sources with title, language and reference, claims and URL. Append a person without reordering old indices. Use child index, parent index, status and source keys for links. For events supply year, person index, city or empty string, description and source keys. Update the overlay schema, filter birth years, generation rows, and tests when extending the dataset. Record uncertain links separately and review before changing the verified filter. Never hard-code private names in the repository.
