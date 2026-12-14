# Development log

## 2026-12-14 — Milestone 2.2: configurator experience overhaul

Backend:

- Added `POST /api/components/browse`: one request returns a page of results
  with the category's facets and counts, the brands present, the sort orders
  and, when a configuration is sent, each product's fit. `GET /api/components`
  runs through the same engine and `GET /api/components/brands` takes an
  optional `category`.
- Search is forgiving: words in any order, spacing and punctuation ignored,
  prefixes, tokens inside longer names, small typing errors, and matches on
  recorded specifications ("32gb ddr5", "850w gold", "am5"). It ranks in
  memory; no search engine, index table or migration was added.
- Category filters and sorts are declared once in `CatalogFacets` as readers of
  recorded facts. Nothing was added to the catalog, and a product with no
  recorded value never matches a filter.
- `CandidateEvaluator` judges a product against a build by running the existing
  `BuildEvaluator` on the configuration as it would be, replacing the part in a
  single slot and adding to memory, storage and fans. The fit filter covers the
  whole result set before paging.
- Rewrote the compatibility messages as sentences and added `title`, `note`,
  `measure`, `facts` and `missing` to each check. A case clearance note now
  warns only when the figure depends on removing parts or restricts the part;
  a note that says how the figure was measured no longer does.

Frontend:

- The builder is an overview page at up to 1560px: an instrument strip
  (verdict, total and budget, power, progress), the nine slots as one dense
  table, a short aside with what needs attention or the next step, and the
  compatibility report. Nothing scrolls inside a fixed box.
- Replaced the part picker sheet with a part browser page per slot
  (`/builder/parts/:category`), shared with the catalog: search, sort, list and
  grid views, a filter rail with counts, fit-aware results with reasons, a
  quick view, a comparison of up to four products and a dock that leads to the
  next empty slot. All of its state is in the URL.
- Compatibility findings are cards with the sentence, the measured values as a
  bar, the recorded facts, the parts involved and replace links. Passed,
  unverified, waiting and not-applicable checks are grouped below, closed.
- Removed `PartPicker`, `BuildSheet`, `SlotList`, `CompatibilityReport`,
  `AddToBuildButton`, `CatalogFilters` and `useCatalogParams`. No dependency
  was added. DESIGN.md 2.4 documents the new patterns and withdraws
  `part-picker` and `build-sheet`; no token was added.
- `vite.config.ts` reads `RIGWORKS_WEB_PORT` and `RIGWORKS_API_URL` so a second
  development copy can run beside the first.

Validation: `dotnet test` with the SQL tests enabled passed 74 of 74, including
17 new tests for search, facets, candidate fit and messages. Frontend build
(with type checking), lint and token check passed. In headless Edge against a
local API and the development database: an AM4 build assembled slot by slot on
a desktop and an AM5 build on a 390px phone through the guided flow; a socket
and memory conflict created and resolved through the replace links; a clearance
warning and a power supply warning; quick view, comparison, grid view, filters
and Back behaviour; and the account flow (draft kept through sign-in, save,
edit through the part browser, update, reopen, delete) with 16 of 16 checks.
Phone (390px) and tablet (820px) pages have no horizontal overflow and no run
logged a console error. Keyboard operation was spot-checked, not audited, and
no screen reader was used. The run registered throwaway local accounts
(`rw-verify-…@example.com`) and left no saved builds behind. No automated
frontend test suite exists yet.

Known limits: the catalog snapshot records no graphics card power connectors,
no power supply lengths, no storage interfaces or drive counts for
motherboards and no supported power supply sizes for cases; front radiator
clearance for 3 of 57 cases and supported sockets for 27 of 57 coolers. The
checks that need those facts stay "not verified", which is why a complete
build reads "No conflicts found" and not "Compatible". The motherboard chipset
filter is read from the model name.

## 2026-12-14 — Frontend milestone 2: the configurator

- Replaced the builder placeholder with a working configurator for the nine
  categories. Single slots select and replace; memory, storage and case fans
  take several products with quantities. Slot totals (modules, drives,
  installed fans) come from the evaluation, not from client arithmetic.
- Added a draft provider above the router. The draft persists in localStorage,
  so it survives navigation, a reload and sign-in. Evaluation is debounced,
  aborts superseded requests and runs only while a page displays it.
- Added the part picker: catalog search, filters, sorting and paging in a sheet,
  an inspector with specifications and a fit preview from one evaluation
  request per inspected part. Catalog cards and part pages add to the build.
- Added the build sheet (schematic in build mode, verdict, budget, power,
  totals), the compatibility report with filters and part links, the saved
  build library, the save flow through sign-in and the build review page.
- Added `Overlay` (modal and sheet on Radix Dialog) and `QuantityStepper` to
  the shared components. Overlays opened from state now return focus to the
  element that opened them. No dependency was added.
- Scoped scroll restoration to the path for freshly loaded documents; typing
  a new address into a tab no longer inherits the previous page's offset.
- DESIGN.md 2.3 documents the configurator workspace patterns. No backend,
  migration, generated contract or catalog file changed.

Validation: frontend build (with type checking), lint and token check passed.
A scripted run in headless Edge against the local API and database passed 39
checks: anonymous start, selection through the picker, a socket conflict
created and resolved, two memory products and two drives, completion without
case fans, two five-packs counted as ten fans, budget left, over budget and an
invalid amount, draft kept through a reload and sign-in, save, reopen, rename,
update, delete with confirmation, and phone layouts without horizontal
overflow. Keyboard opening, focus return, arrow-key quantities and reduced
motion were checked separately. The run registered throwaway local accounts
(`rw-verify-…@example.com`) and left no saved builds behind. No automated
frontend test suite exists yet.

## 2026-12-14 — Catalog edge refinement

- Added selective cleanup for detached pale specks, fan mounting holes
  and white edge spill. Kept the crop fixed during fringe cleanup.
- Compared enlarged details on graphite against the previous cutouts.
  Replaced 130 WebPs and retained 362. The asset set grew by 7,308 bytes.

## 2026-12-14 — Catalog image cutouts

- Updated the offline Sharp pipeline with enclosed background detection,
  fan hub protection and edge colour correction. Kept legacy hash recovery.
- Compared on graphite and replaced 168 of 492 WebPs. Retained 324 originals.
  The checked-out asset set grew by about 0.65 MiB. No product facts changed.
- Imported 168 updates and verified all 492 database image hashes against
  the manifest. Checked API and Vite response hashes and rendered a cooler,
  fan, case and graphics card on their product pages in Chrome.

## 2026-12-14 — CPU coolers and case fans

- Split Cooling into CpuCooler and CaseFan. Migrated the local catalog in
  place, preserving both original fan IDs and 57 CPU coolers. Verified
  selection IDs and quantities through a SQL migration round trip.
- Added 30 fan listings and enriched the original two. All 32 have typed
  specifications, dated EUR estimates and local WebPs. Repeat import left
  all 492 products unchanged across 43 brands and nine categories.
- Kept one required cooler and optional fan selections. Prices count packs,
  while power and fan totals count individual units. Regenerated the API
  schema and updated catalog links, specifications and schematic navigation.
- Release build and all 19 tests passed with SQL enabled. Frontend type
  checks, production build and lint passed. Existing Identity NU1902,
  PostCSS and bundle size warnings remain.

## 2026-12-14 — Backend milestone 2 · PC configurator

- Added stateless evaluation and owner-scoped build CRUD. Drafts may be
  incomplete or incompatible. Regenerated the OpenAPI TypeScript schema.
- Applied the additive BuildSelections migration. Multiple kits, drives and
  case fans support distinct models and quantities. A CPU cooler fills its
  own position. Classified the 57 existing CPU coolers and added two sourced
  case fans. Repeat setup reported all 462 listings unchanged.
- Added deterministic checks for sockets, RAM, clearances, storage and power.
  The [frontend handoff](api.md#pc-configurator) documents status semantics,
  aggregate totals, partial prices, the PSU heuristic and unsupported checks.
- Verified Release build, 17 tests including six SQL tests, EF model parity,
  TypeScript typecheck, setup and seed. Covered anonymous evaluation, CSRF,
  cross-owner denial, incompatible drafts, mixed kits, repeated units,
  multiple fan models, catalog restrictions and real-catalog examples.
  The existing NU1902 Identity package warning persists.

## 2026-12-14 — Photographic image plate (design spec v2.2)

- `DESIGN.md` v2.2 makes the photographic image plate an official pattern:
  the plate has a photographic state (neutral stage light, 1px rim round the
  product, contained and uncropped) and a glyph state for a missing image.
  Photographs are shown as supplied. New colours: `plate-light`, `plate-rim`.
- Dark hardware now separates from the plate: the stage light is brighter and
  wider and a thin light rim follows each photograph's outline. Checked on
  black cases in the catalog and on the part page.
- The README shows the milestone 1.6 screenshots and describes the real
  catalog, dated reference prices, sources and attribution.

Validation: `npm run typecheck`, `lint`, `tokens:check` and `build` pass;
screenshots in `docs/screenshots/milestone-1.6/` were recaptured.

## 2026-12-14 — Frontend milestone 1.6: real hardware presentation

- Product photographs now appear on catalog cards, the part page, related
  parts and the homepage. `PartImage` renders the transparent WebP contained
  (never cropped) on a lit graphite grid plate, lazy-loads it with its
  recorded dimensions, fades it in, and falls back to the category glyph when
  an image is missing or fails to load. The shared-element transition from
  card to part page is kept.
- `specs.ts` covers the typed specifications of all eight categories: three
  key facts on cards, the full recorded list on the part page, with short
  notes on how to read a value (TDP, reference board power, decimal capacity,
  connector counts, clearances, cooler sockets). Unrecorded values stay
  "Not recorded".
- Prices are labelled as dated EUR references ("Ref. May 2026" on cards, the
  full dataset date on the part page) and never as live prices or
  availability. A locally edited part is not attributed to the dataset.
- The part page has a Sources panel (original listing, specification source,
  price listing, dataset snapshot, product image) and the footer credits the
  TechFuel HQ dataset under CC BY 4.0. References to fictional sample data
  are removed.
- Homepage: a new "01 / Hardware" section shows one featured part per
  category (the highest reference price, stated on the page) on a large
  stage with a category rail; the hero copy, statistics and title block use
  the real catalog; the catalog preview lists the lowest reference prices.
  One request per category supplies both counts and featured parts.
- Fixed the part-page plate on narrow screens, where its label and corner
  marks lost their positioning context. Added `darkreader-lock` and a dark
  `color-scheme` meta tag: the Dark Reader extension was recolouring the
  already dark interface (white schematic, dimmed accent).
- No backend, importer or dataset changes. `DESIGN.md` was not edited; the
  photographic plate treatment is a proposed addition.

Validation: `npm run typecheck`, `lint`, `tokens:check` and `build` pass.
Checked in the browser at 1440 px and 375–390 px: home, catalog, part pages
for several categories, the featured-category switch, the broken-image
fallback, lazy loading, unique transition names and no horizontal overflow.
Not checked: screen readers, Firefox and Safari, real touch devices.
Data notes for the catalog owner: some photographs show retail packaging
rather than the part, black cases have little contrast on the dark plate,
and at least one case (the featured one) has no recorded radiator support. Screenshots are in
`docs/screenshots/milestone-1.6/`.

## 2026-12-13 — Explorer launchers

- Moved the PowerShell scripts into `scripts/` and added root-level
  `Setup.bat`, `Seed.bat` and `Start.bat` shortcuts. The launchers check for
  PowerShell 7.4+, offer winget installation and pause after exit.
- Setup and Seed report when the workstation and catalog are up to date.
  Start checks for the RigWorks frontend and for catalog responses from both
  the API and Vite proxy before recognizing an existing session.
- Updated the README and development guide to distinguish launcher shortcuts
  from the manual .NET, npm and EF workflow. Verified launcher execution from
  outside the checkout, the up-to-date summary and existing-session detection.

## 2026-12-13 — Windows setup and development sessions

- Added `setup.ps1`, `seed.ps1` and `start.ps1` plus shared PowerShell console
  and local SQL helpers. Setup reuses existing user secrets and HTTPS files.
  Seeding calls the existing EF and catalog commands. Daily startup checks
  both services and verifies SQL-backed reads through the Vite proxy.
- Reworked the README with the Windows quick start, prerequisites, screenshots,
  manual fallback, troubleshooting and catalog handoff. Expanded local setup
  notes with session logs, command scope and cleanup behavior.
- Verified on Windows with PowerShell 7.6.9. A clean dependency install and
  certificate export ran in an isolated checkout. The existing trusted
  certificate and SQL Server were reused. Tested creation of a connection
  secret in a temporary profile. Repeated setup preserved the existing
  secret and PEM key. Imports reported 460 unchanged products across 43 brands.
- Verified port conflicts, a missing image, an unexpected database name and
  a forced Vite failure. Tested readiness and Ctrl+C on alternate loopback
  ports to leave both existing development servers running. No database reset
  or system software installation was involved.

## 2026-12-13 — Backend milestone 1.5 · real hardware catalog

- Added the [460-product manifest and maintenance guide](../catalog/README.md),
  43 brands, eight typed categories, dated EUR reference prices and local
  transparent WebPs. Added repeatable acquisition, masking and hash checks.
- Applied `20261213210318_RealHardwareCatalog`. The Development importer
  validates before writing, preserves IDs and API edits, and supports explicit
  cleanup of unchanged fixtures. Local import replaced 40 fictional products
  while retaining all three accounts. Five later connector updates touched
  only the intended rows. A repeat left all 460 unchanged.
- Extended list, detail and write contracts and regenerated TypeScript. UI
  integration remains separate. See the [API handoff](api.md).
- Verified Release build, 14 tests including five SQL tests, EF model parity,
  frontend typecheck, lint, token check and build. Checked all 460 records
  and image hashes on both HTTPS ports and one detail per category.
  Existing NU1902, PostCSS and bundle-size warnings remain.

## 2026-12-13 — Frontend milestone 1.5: visual experience

- Amended `.claude/DESIGN.md` to v2.1. It now separates **showcase surfaces**
  (home page, showcase frames) from **application surfaces** (catalog, part
  page, auth, builder) and gives each its own motion rules. Added the schematic
  visual identity, the `display-hero` and `annotation` type roles, edge
  highlights, the scrolled top bar, a "Showcase choreography" section with
  draw, signal, ambient and stagger tokens and parallax limits, and the
  productive additions (results reflow, navigation indicator, count change,
  leaving menus and drawers). Tokens were regenerated; the generator now emits
  every duration, stagger and easing in the specification.
- Home page rebuilt as a showcase: a headline that rises line by line, an
  interactive line drawing of an open PC whose eight parts link to their
  catalog categories (it draws itself, tilts a few degrees with the pointer and
  drifts with scroll), live catalog figures, a working catalog preview with
  category tabs, a status list on a scroll-linked trace, numbered principles
  and a closing frame.
- Application surfaces: page changes run as view transitions, with a part's
  image plate travelling from its card to the part page; the current-page pill
  slides between destinations; the top bar turns translucent once the page
  scrolls. Catalog results reflow instead of blinking, the result count
  crossfades, chips animate their check, menus and drawers animate out, cards
  and buttons gained hover detail, and the part page staggers in. Sign-in and
  registration sit beside a panel that states what an account does today. The
  builder page reuses the drawing as a map of the eight slots.
- New shared pieces: `lib/transitions.ts` (Motion presets from tokens),
  `components/Reveal`, `components/Showcase` (registration marks, blueprint
  grid, annotation, section index, frame) and `components/RigSchematic`.
  JetBrains Mono (`@fontsource-variable/jetbrains-mono` 5.3.0) carries the
  annotations.
- No backend, migration or API contract changes. No new product claims: the
  builder, compatibility checks, budgets and saved builds are still labelled as
  in development everywhere.

Validation: frontend typecheck, lint, token check and production build passed
(one JS bundle, 677 kB / 219 kB gzip). Checked in a browser at 1440 px and
375 px: home, catalog (category, search, reflow timing measured in the page),
part page (card-to-page transition observed starting with a shared plate),
sign-in, builder; no horizontal overflow. A double page fade reported during
review was traced to the fallback entrance restarting after each view
transition and fixed. Screenshots are in `docs/screenshots/milestone-1.5/`.
Not checked: screen readers, Firefox and Safari (they get the plain fade or
no page animation), real touch devices, and reduced motion beyond confirming
the rules are present. Keyboard focus on the drawing was exercised with
synthetic events only, because the test pane does not hold window focus.

## 2026-12-13 — Stage 4.2 frontend milestone 1

- Replaced the technical preview with the RigWorks v0.1 site: a permanent app
  shell (sticky navigation, mobile menu, footer, skip link, page transitions),
  a home page, the catalog, part details, sign-in, registration, an honest
  "builder is not ready yet" page, a not-found page and a last-resort error page.
- Authentication uses the existing cookie and CSRF endpoints only. Registration
  ends on an explicit "continue to sign in" step. The session is read on load
  and re-read when the tab regains focus, so an expired session is noticed and
  announced. The form handles validation errors, duplicate accounts, wrong
  credentials, an already-signed-in session and a stale CSRF token.
- The catalog covers all eight categories with search, brand and price filters,
  sorting and pagination. Its state lives in the URL, so links and the back
  button restore it. Prices use the shared EUR formatter; a missing price reads
  "Price unknown" and a missing specification reads "Not recorded". Fictional
  parts show a neutral category glyph instead of product imagery.
- Added reusable components (button, text and select fields, chip, status badge,
  skeleton, state message, pagination, toast, brand lockup) and hooks, all on
  design tokens. Radix supplies dialog, select and dropdown menu.
- New exact-pinned dependencies: react-router, lucide-react,
  @fontsource-variable/archivo, and the Radix dialog, select and dropdown-menu
  primitives. No backend code, migration, API contract or DESIGN.md change.
- The builder, compatibility checks, budget totals, saved builds and admin
  screens are not implemented; the interface labels them as in development.
- Vite now serves the trusted ASP.NET development certificate when it has been
  exported to the git-ignored `frontend/.cert` folder, which removes the browser
  certificate warning. It falls back to the self-signed certificate otherwise.

Validation: typecheck, lint, token check and production build passed. The build
warns that the single JavaScript bundle is 651 kB (210 kB gzip); it is not code
split yet. Against the real API through the Vite proxy, register (weak password,
success, duplicate), sign in (wrong password, success, already signed in), the
session read and sign out returned the documented statuses. In the browser at
1440, 768 and 375 px: home, catalog (category, search, price, sort, paging,
empty and invalid-range states), part details, builder, not-found pages, and the
register, sign-in, reload and sign-out journey worked, with no horizontal
overflow. Browser testing found and fixed a crash in the watt formatter, a
stray focus ring on the main region and a cramped price error. Not checked in
the browser: the API-unavailable and expired-session states, screen readers,
and browsers other than the built-in Chromium pane. Two test accounts with
`@rigworks.test` addresses remain in the local database. `npm audit` reports
two existing advisories (cross-spawn, minimatch) unrelated to the new packages.

## 2026-12-13 — Stage 4.2 backend milestone 1

- Added email registration with explicit login, session logout, login lockout,
  duplicate handling and refreshed antiforgery cookies after identity changes.
  Public registration assigns only User within a retry-aware transaction.
- Added idempotent role initialization to EF database update. CatalogEditor
  and Admin can manage components. Anonymous visitors can browse all categories,
  brands and parts. The catalog supports search, price and brand/category
  filters, sorting, pagination, details and full component CRUD.
- Preserved both November migrations. Applied the additive
  `20261213193324_HardwareSpecifications` migration to local SQL Express.
  Confirmed all three specification tables, three roles after a repeat update
  and no pending EF model changes. No users or samples added to the development DB.
- Added an opt-in Development catalog command. Isolated SQL tests verified 40
  fictional parts across eight categories, then zero further inserts on rerun.
  No compatibility evaluation, budget logic or saved-build changes in this slice.
- Regenerated TypeScript API types with string enums and numeric JSON fields.
  Added [the frontend integration handoff](api.md). No frontend UI changes.
- Release build passed using installed restore assets. Default suite passed
  eight tests with four SQL tests skipped. Opt-in SQL run passed all 12.
  Frontend type checks, production build and ESLint passed. Package and
  platform servicing from the December audit remain separate work.

## 2026-11-16 — Design specification v2.0

- Adopted the user's v2.0 design specification and its new test bench; moved the
  original v1.1 bench into `docs/Design Tech Bench's/` alongside it.
- Regenerated CSS tokens for the lime/graphite palette and provisional Archivo
  typography. Mapped Archivo to the specified display-font fallback stack.
- Updated the existing preview button's hover state to use the new primary-hover
  token and aligned browser theme metadata with the new canvas colour.
- Token consistency, frontend lint, typecheck and production build passed. The
  provisional brand lockup and full visual implementation remain future work.

## 2026-11-15 — Initial domain database for assignment 4.1

- Read the stage 4.1 instructions and reconstructed individual diploma assignment;
  kept this task limited to the initial database foundation.
- Reused the single SQL Server/Identity context, role stores, DI and user-secret
  configuration. Preserved the published/applied `InitialIdentity` migration.
- Added Domain entities Brand, Component and PcBuild plus ComponentCategory.
  Domain still has no EF Core or Identity dependency. Added Infrastructure
  configurations, DbSets and the Identity user's collection navigation for builds.
- Added nullable EUR decimal(18,2) amounts, non-negative checks, required/nonblank
  names, a unique brand-name index, category validation and required foreign keys.
  Referenced brands and users with builds cannot be accidentally cascade-deleted.
- Generated and applied `20261115203533_InitialCreate` to the existing local
  RigWorks database. It adds only Brands, Components and PcBuilds; Identity tables
  remain intact. Fresh databases will apply both migrations in sequence.
- Documented the schema and repeatable SQL verification script. Confirmed the
  planned role names User, CatalogEditor and Admin; no users or roles are seeded.
- Restore, Release build (zero warnings/errors), context discovery, model/migration
  consistency and all four existing tests passed. Used Release because the
  running Debug preview held build outputs open.
- Verified real SQL Server tables, columns, primary/foreign keys and indexes.
  Transactional SQL checks passed for NULL/zero/decimal EUR amounts, negative
  amount rejection, unique/nonblank brands, category validation, missing-FK
  rejection and restrictive deletes. All verification fixtures were rolled back;
  no users, roles, brands, components or builds remain in the local database.
- No frontend/API feature, authentication workflow, role policy, selected-component
  association, specifications, compatibility rule or catalog seed was added.
  The database implementation and its verification/documentation are grouped
  separately for the commit and push requested on 2026-11-16.

## 2026-11-15 — Stack initialization

- Initialized the React/TypeScript/Vite SPA and .NET 10 controller API in one
  solution with Domain, Application, Infrastructure and test projects.
- Configured SQL Server/EF Core, Identity stores and an initial Identity migration;
  applied it to the new local RigWorks database. No accounts or roles were seeded.
- Established secure same-origin cookie/CSRF foundations and `/api/auth/me`.
  Added a real API connection preview with loading, anonymous and failure states.
- Generated CSS and Motion tokens from the existing design specification and
  frontend API types from build-time OpenAPI. Added shared EUR/number formatters.
- Added HTTP integration tests, GitHub Actions verification and setup documents.
- Used HTTPS port 7443 for the API after finding Windows reserves port 7080.
- Authentication forms/actions, three-role policies, catalog models, component
  data and compatibility logic remain for subsequent feature work.

Validation: Debug/Release backend builds and four HTTP integration tests passed;
the EF model matches its migration; frontend typecheck, lint, production build,
token verification and generated API types passed. Live HTTPS proxy requests
returned health 200, CSRF 204 with cookies, and anonymous session 401. npm and
NuGet audits reported no known package vulnerabilities. GitHub Actions is
configured but has not run remotely. Visual browser QA was blocked by the local
self-signed Vite certificate; responsive and keyboard behavior need that review.
