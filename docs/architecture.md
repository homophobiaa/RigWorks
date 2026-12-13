# Architecture

RigWorks is a modular monolith with a separate client-rendered SPA.

- `frontend/`: React, strict TypeScript and Vite. CSS Modules and generated CSS
  custom properties implement `.claude/DESIGN.md`. Motion for React respects the
  user's reduced-motion preference. Unstyled Radix primitives will be installed
  when a component first needs one.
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

## Remaining boundaries

The database update initializes missing roles. The fictional catalog requires
a separate development command. See [database details](database.md).
Build selections, evaluation and owner-scoped persistence remain future work.
The server must keep unknown specifications and prices distinct from valid
matches and zero amounts. Anonymous configuration should remain possible.
