# Architecture

RigWorks is a modular monolith with a separate client-rendered SPA.

- `frontend/`: React, strict TypeScript and Vite. CSS Modules and generated CSS
  custom properties implement `.claude/DESIGN.md`. Motion for React respects the
  user's reduced-motion preference. Unstyled Radix primitives are installed when
  a component first needs one (dialog, select and dropdown menu so far). See
  [Frontend structure](#frontend-structure).
- `RigWorks.Domain`: independent business model and rules. Contains `Brand`,
  `Component`, `PcBuild`, category and memory enums, and typed hardware records.
  This project has no EF Core or Identity dependency.
- `RigWorks.Application` references Domain. Its catalog contracts define input
  validation, projections, paging and the `IComponentCatalog` abstraction.
- `RigWorks.Infrastructure`: SQL Server persistence and Identity; references
  Application and transitively Domain. Identity users stay outside Domain.
- `RigWorks.Api`: controllers, HTTP contracts, security and composition;
  references Application and Infrastructure.
- `RigWorks.Tests`: tests the real HTTP pipeline with an in-process test server.

The backend targets .NET 10. EF Core and Identity package/tool versions are pinned.
The Node dependency graph is locked in `frontend/package-lock.json`.

TypeScript stays on 5.9 because the chosen OpenAPI generator declares TypeScript
5.x peer support. The lint parser's minimatch dependency is overridden to the
patched 11.x line to address its glob-pattern denial-of-service advisory; lint
and dependency checks validate the resulting graph.

## HTTP boundary

The browser calls relative `/api` URLs through one `openapi-fetch` client. In
development, HTTPS Vite proxies those requests to HTTPS Kestrel. Production must
also expose both under the same site; hosting remains undecided.

`Microsoft.AspNetCore.OpenApi` describes the controllers. The build emits
`artifacts/openapi/RigWorks.Api.json`; `npm run api:generate` turns that document
into the committed `frontend/src/services/api/schema.d.ts`. CI detects drift.

Identity uses secure HttpOnly cookies, SameSite=Lax, sliding expiration and 401/403
responses instead of login redirects. MVC globally validates antiforgery tokens
on unsafe methods. ViewFeatures is registered solely to supply MVC's built-in
antiforgery filter; the application serves no Razor UI.

`GET /api/auth/csrf` bootstraps a readable `XSRF-TOKEN` cookie. The shared client
sends its value as `X-XSRF-TOKEN` for mutations. Successful login and logout
reissue the readable token for the new principal. Registration leaves the visitor
anonymous. Email is also the Identity username, so the normalized username index
enforces uniqueness. Account creation and User membership share one transaction
inside the EF retry strategy. No privileged account is seeded.

All component reads are public. The controller's default ManageCatalog policy
requires CatalogEditor or Admin for writes. ComponentCatalog applies filters and
stable ordering in SQL, projects typed response records and updates the owned
specifications together with their component. MVC and OpenAPI share strict JSON
numbers and string enum settings. See [API contracts](api.md).

`GET /api/health` is process liveness only. It deliberately does not test database
readiness. Neither builds nor HTTP foundation tests require a running database.
Migrations are applied explicitly with the EF tool, never automatically on boot.

## Frontend structure

React Router provides client-side routes inside one permanent shell.

- `src/app/`: the shell. `router.tsx` lists the routes; `AppLayout` renders the
  top navigation, the footer and the page transition; `navigation.ts` holds the
  top-level destinations shared by the navigation, mobile menu and footer.
- `src/lib/transitions.ts`: Motion presets built from the motion tokens (reveals,
  productive stagger, results reflow, the pointer/scroll follower).
- `src/components/Reveal`, `Showcase`, `RigSchematic`: showcase primitives and the
  interactive PC drawing. See DESIGN.md "Surface classes" for where they may be used.
- `src/components/`: domain-neutral UI built from the design tokens: `Button`,
  `Brand`, `Field` (text and select), `Chip`, `StatusBadge`, `Skeleton`,
  `Spinner`, `StateMessage` (empty and error states), `Pagination`, `Toast`,
  `Overlay` (the `Modal` and `Sheet` built on Radix Dialog) and `QuantityStepper`.
- `src/features/auth/`: `SessionProvider` owns the cookie session and exposes
  `useSession()`; the sign-in and registration pages and the account menu.
- `src/features/catalog/`: the catalog page, part card and part details.
  `categories.ts` and `specs.ts` are the single place that maps API categories
  and typed specifications to labels, icons, formatted values and URL slugs.
- `src/features/browse/`: the part browser shared by the catalog and the
  configurator. See [Part browser](#part-browser).
- `src/features/builder/`: the configurator. See [Configurator](#configurator).
- `src/pages/`: pages that belong to no feature (home, 404).
- `src/hooks/`: `useResource` (request state that keeps the last good result
  while the next one loads), `useMediaQuery`, `useDocumentTitle`.
- `src/styles/`: generated `tokens.css`, `global.css` and `type.module.css`,
  which holds the typography roles other CSS Modules compose.

Routes: `/`, `/catalog`, `/catalog/:id`, `/builder`, `/builder/parts/:category`,
`/builder/review`, `/builds`, `/sign-in`, `/register`.
Search, filters, sorting, paging, the open quick view and the comparison live in
the URL query string, so a result list can be linked, reloaded and restored with
the back button.

`SessionProvider` requests the CSRF cookie, then reads `/api/auth/me`. It keeps
no token or credential in React state. It re-reads the session when the tab
regains focus, so a session that ended on the server is reported, not
discovered by a failing request. Private client state must hang off the
authenticated session so that signing out clears it. The builder's link to a
saved build is the one such state; see below.

## Configurator

`src/features/builder/` holds the build overview (`/builder`), the part browser
page for one slot (`/builder/parts/:category`), the build review
(`/builder/review`) and the saved-build library (`/builds`). The overview is
`InstrumentStrip` (verdict, total and budget, power, progress), `SlotTable`,
`BuildAside` (what needs attention or the next step, and the schematic) and
`CompatibilityPanel`. `CheckCard` and `MeasureBar` render one check from the
fields the API returns; they hold no rule and no wording of their own.

- `BuilderProvider` sits above the router and owns the *draft*: name, budget
  text, selections and, once saved, the saved build's ID and owner. A reducer
  applies the selection rules from `model.ts` (single slots replace, multi
  slots merge quantities, 256 lines, quantity 1 to 1,000). The draft is written
  to `localStorage` (`draftStorage.ts`, validated on read), which is what
  carries an anonymous configuration through a reload and through sign-in.
- The server evaluates; the client never does. The provider posts the draft to
  `POST /api/builds/evaluate` 250 ms after the last change, aborts the request
  it supersedes and ignores a response whose signature is no longer current.
  Evaluation runs only while a page that shows it is mounted
  (`useBuildEvaluation`). The previous result stays on screen, marked stale,
  until the next one arrives. `checks.ts` only sorts, counts and labels what
  the API returned: a verdict is "passed" only when at least one check passed
  and none is a conflict, a warning or unverified.
- `PartBrowserPage` wraps the shared `PartBrowser` with the slot strip and the
  build dock. The browser sends the draft's selections with each list request,
  so fit arrives with the results; nothing is evaluated row by row. Selecting a
  part changes the draft and stays on the list. The dock offers the next empty
  required slot.
- `buildsApi.ts` maps every response to a typed outcome (ok, unauthorized,
  CSRF, validation, not found, conflict, failed). `useSaveBuild` creates or
  replaces the saved build; a 401 keeps the draft and sends the visitor to
  sign in, returning to `/builder?save=1` to finish the save.
- A draft linked to a saved build is private. Signing out clears it, and so
  does a different account signing in. An unlinked draft belongs to the browser
  and is kept.
- `components/RigSchematic` has a `build` mode used by the build aside: parts
  fill as slots are filled and take the colour of the slot's worst result.

## Part browser

`src/features/browse/PartBrowser` is one component with two modes. In `catalog`
mode it lists the whole catalog or one category. In `build` mode it is tied to
a slot, sends the draft to be checked against and offers select, replace and
quantity controls (`builder/PartAction`).

- `useBrowseParams` keeps the query in the URL. `browseApi.ts` posts it to
  `POST /api/components/browse`; one response carries the page of results, the
  total, the category's facets with counts, the brands present, the sort orders
  and, in build mode, each product's fit and a tally.
- The filter rail (`FacetRail`) renders whatever facets the response lists. The
  frontend names no specification filter; adding one is a backend change.
- `QuickView` and `CompareSheet` are sheets whose open state is a history
  entry, so Back closes them. Both read products through `useProducts`, which
  asks the same endpoint for explicit IDs with the draft attached.
- `Compare` builds its rows from `catalog/specs.ts`. A row counts as different
  only among recorded values; a missing value is shown as not recorded and is
  never ranked.

## Remaining boundaries

The database update initializes missing roles. A separate Development command
reads the versioned [hardware catalog](../catalog/README.md). Infrastructure
validates it against the shared application fields and persists owned records.
The API serves content-addressed WebPs below `/api/catalog-images/` so Vite
can proxy both images and JSON. Runtime browsing requires no third-party calls.
See [database details](database.md).
## Build evaluation and persistence

BuildsController resolves public catalog IDs through IBuildStore, verifies the
requested categories and quantity policy, and derives ownership from Identity.
BuildStore scopes each private query by owner. EF saves the parent and its
selection changes together. Saved drafts hold references to the current
catalog. Reading a draft recalculates its evaluation with current prices.

CatalogBrowser in Application serves the list and browse endpoints. The
catalog is a few hundred products, so ComponentCatalog loads it once per
request without tracking and the browser ranks, filters, counts and pages in
memory. CatalogSearch splits a query into words and matches each against a
product's name, brand and recorded specifications: exactly, as a prefix, inside
a longer token or within a small typing error, with adjacent words also tried
joined ("rtx" "5090" as "rtx5090"). CatalogFacets declares each category's
filters and sort orders as readers of recorded facts. A product with no
recorded value never matches an active filter and sorts last.

CandidateEvaluator answers "how would this product sit in this build" by
running BuildEvaluator on the configuration as it would be: the candidate in
place of the current part for a single slot, beside the others for memory,
storage and fans. It adds no rule. A candidate is Incompatible on any conflict,
Warning on any warning, Passes when at least one check ran and passed,
Unverified when checks apply but none could run, and NotChecked when nothing
in the build bears on it. Fit is computed for every match before paging, so
the fit filter and its counts cover the whole result set in one request.

BuildEvaluator in Application is deterministic and independent of EF and HTTP.
The category controls selection limits and slot completeness. Only CaseFan
is optional. Quantities count purchased packages. Evaluation expands packs
for physical fan totals and power while preserving package pricing.
Anonymous evaluation uses the same logic without persisting selections.
Rules return individual findings so a successful check cannot mask unknown
facts. See the [API handoff](api.md#pc-configurator) for status meanings,
quantity handling and the assumptions behind power recommendations.
