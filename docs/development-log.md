# Development log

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
