# Backend milestone 1.5 · frontend handoff

Use `api` and `refreshCsrfToken` from `frontend/src/services/api/client.ts`.
The generated paths and schemas are in `schema.d.ts`. Keep requests same-origin
through the HTTPS Vite proxy. Development OpenAPI is at `/api/openapi/v1.json`.

## Session flow

1. On load, await `refreshCsrfToken()` and query `GET /api/auth/me`. A 401 means
   anonymous browsing is available. The shared middleware reads `XSRF-TOKEN`
   on each unsafe request and sends `X-XSRF-TOKEN`. Keep cookies browser-managed.
2. `POST /api/auth/register` accepts JSON `{ email, password }` and returns 204.
   It creates only a User and leaves the visitor signed out. Show an explicit
   login action. Use a valid trimmed email up to 256 characters. Passwords are
   8–128 characters with uppercase, lowercase, a digit and a non-alphanumeric
   character. The server validates through Identity.
3. `POST /api/auth/login` accepts the same fields. On 204 the browser receives
   the session cookie and a request token for that user. Await the response
   before another mutation. Read `GET /api/auth/me` for `{ id, userName, roles }`.
   The username is the email. Roles control presentation only.
4. `POST /api/auth/logout` requires authentication and has no body. A 204 clears
   the session and issues an anonymous request token. Clear private client state.
   Login and logout refresh the readable cookie themselves. Do not retain a
   token in React state or let a concurrent bootstrap overwrite it.

Errors use `application/problem+json`. Handle `errors` as a field-to-message-array
map when present. A 400 with `errors.csrf` means request protection failed.
Refresh the token and recheck the session, then ask for a deliberate retry.
Other 400s indicate input errors. Login returns the same 401 for incorrect
credentials and lockout (five failed passwords, five minutes). Registration
returns 409 for a duplicate account. Registration and login both return 409
if already signed in. Authenticated users lacking permission receive 403.

## Component catalog

| Method and route | Response |
| --- | --- |
| GET `/api/components/categories` | Eight string category values |
| GET `/api/components/brands` | Alphabetical `{ id, name }[]` |
| GET `/api/components` | `{ items, page, pageSize, totalCount }` |
| GET `/api/components/{id}` | `CatalogItem` or 404 |
| POST `/api/components` | 201 with `CatalogItem` and Location |
| PUT `/api/components/{id}` | Full replacement, 200 with `CatalogItem` or 404 |
| DELETE `/api/components/{id}` | 204 or 404 |

All reads are public. Writes require CatalogEditor or Admin and the CSRF header.
There is no public account or role elevation operation.

`search` matches part or brand name (200 characters maximum). Combine `category`,
`brandId`, `minPrice` and `maxPrice`. Price bounds are inclusive and omit unknown
prices. `sort` accepts `NameAsc` (default), `NameDesc`, `PriceAsc` and `PriceDesc`.
Unknown prices sort last in both price directions. Ties use ascending ID.
Pages start at 1, default size 20, maximum size 100. Empty pages return 200.

```ts
const { data, error } = await api.GET('/api/components', {
  params: { query: { category: 'Cpu', sort: 'PriceAsc', page: 1, pageSize: 20 } },
})
```

Write `ComponentInput` with a nonblank `name` (up to 200 characters), existing
`brandId` and `category`. `price` is optional EUR from 0 to 9999999999.99 with
at most two decimal places. Null means unknown. Reads embed `brand: { id, name }`
instead of a bare foreign key. Use JSON numbers and string enum names.

Only the matching specification block may be present. The whole block or any
individual fact may be null. Supply explicit nulls for unknown fields in the
typed client. PUT clears omitted optional fields. Changes are last-write-wins.

| Category | Optional block and fields |
| --- | --- |
| `Cpu` | `cpu` with `socket`, `coreCount`, `thermalDesignPowerWatts` |
| `Motherboard` | `motherboard` with `socket`, `memoryGeneration`, `memorySlots`, `maxMemoryGiB`, `formFactor` |
| `Memory` | `memory` with `generation`, `moduleCount`, `capacityPerModuleGiB`, `speedMTs` (megatransfers per second), `casLatency` |
| `Gpu` | `gpu` with `chipset`, `memoryGB`, `lengthMm`, `referenceBoardPowerWatts` |
| `Storage` | `storage` with `capacityGB`, `interface`, `formFactor`, `driveType`, `spindleRpm` |
| `PowerSupply` | `powerSupply` with `wattageWatts`, `formFactor`, `efficiency`, `modularity`, `pcieSixPlusTwoPinCount`, `pcieSixteenPinCount` |
| `Case` | `case` with `caseType`, `motherboardFormFactors` (array), `maxGpuLengthMm`, `maxCpuCoolerHeightMm`, `maxPsuLengthMm`, `maxFrontRadiatorMm`, `maxTopRadiatorMm`, `clearanceNote` |
| `Cooling` | `cooling` with `supportedSockets` (array), `heightMm`, `radiatorSizeMm`, `maxFanRpm` |

CPU and motherboard sockets are trimmed and uppercased, maximum 32 characters.
Memory generations are `Ddr3`, `Ddr4` and `Ddr5`. Measurements are positive
integers except for GPU clearance (up to two decimals). Connector counts may
be zero. Null means unknown or inapplicable. Lists contain reported options
and may be incomplete. Keep clearance notes with the measurements. Reference
GPU power and CPU thermal design power cannot establish system draw.

## Real catalog presentation

Both list and detail return nullable, read-only `image` and `origin` on
`CatalogItem`. Do not send them in `ComponentInput`. Replacing an imported
part marks it locally edited and clears spec and price attribution. A change
to brand, category or name also clears its image.

- Pass `item.image` into `PartImage` in `PartCard.tsx`. Use `image.path`
  directly as the root-relative image URL. It already includes `/api/`.
  Use `widthPx` and `heightPx`, contain the image and keep the category glyph
  for missing or failed images. The original `sourceUrl` is attribution only.
- Add the fields above to `specs.ts`. Preserve the case of JSON names.
  Format units and EUR through the shared formatters.
- Replace fictional labels in `Footer.tsx`, `CatalogPage.tsx` and
  `PartDetailPage.tsx`. When dated, label the price as an EUR reference
  from the dataset published on `origin.referencePriceDate` (ISO date only).
  Use `origin.datasetUrl` for the snapshot and `referencePriceSourceUrl`
  for its underlying listing. Exact offer times are unavailable.
- Use `origin.productUrl` and `specificationSourceUrl` for provenance.
  Check `isLocallyEdited` before attributing current data. An item without
  origin metadata may be manually entered.

See [data sources and limits](../catalog/README.md) and [setup](development.md).
