# Backend milestone 2 · frontend handoff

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

## PC configurator

Use the generated `ConfigurationInput`, `BuildInput`, `Evaluation` and
`SavedBuild` schemas. Bootstrap CSRF before **every session's first POST**,
including anonymous evaluation. All writes use the same cookie/header flow.

| Route | Request and result |
| --- | --- |
| POST `/api/builds/evaluate` | Public, stateless. `ConfigurationInput` → 200 `Evaluation` |
| GET `/api/builds` | Owner only. 200 array of `{ id, name, budget, selectedCount }`, newest ID first. Count includes quantities |
| POST `/api/builds` | Owner only. `BuildInput` → 201 `{ id, name, evaluation }` and Location |
| GET `/api/builds/{id}` | Owner only. 200 `SavedBuild` with current catalog facts |
| PUT `/api/builds/{id}` | Owner only. Full `BuildInput` replacement → 200 `SavedBuild` |
| DELETE `/api/builds/{id}` | Owner only. 204 |

Example with illustrative IDs. Resolve IDs from this installation's catalog.

```ts
const { data, error } = await api.POST('/api/builds/evaluate', {
  body: {
    budget: 1200,
    selections: [
      { category: 'Memory', componentId: 101, quantity: 2 },
      { category: 'Storage', componentId: 202 },
      { category: 'Storage', componentId: 203, quantity: 2 },
      { category: 'CaseFan', componentId: 304, quantity: 3 },
    ],
  },
})
```

Add a required nonblank `name` (maximum 100 characters) to save. Omit
`budget` or send null for no target. Amounts use the catalog EUR validation.
Send `selections: []` for an empty draft. Use one line per distinct ID,
up to 256 lines, with an integer quantity of 1–1,000 (default 1). Combine
repeated units on one line. The server verifies each ID and category.

- CPU, motherboard, GPU, PSU and case each accept one unit. Memory and storage
  accept multiple products and units. One memory unit is a whole kit.
- Use `CpuCooler` for one cooler and `CaseFan` for any combination of fan
  products. Replace old `Cooling` values by fetching the product category.
  The shared `cooling.kind` is optional on input and must agree with category.
  Fan quantity and price are per retail package. Two five-packs cost twice
  the listing price and contribute ten fans to totals and power. Omitted or
  null `fansPerPack` means one. Use the returned `totals.caseFans` for display.
- Structural errors produce 400 validation details. Incomplete or incompatible
  drafts can be saved. Private routes return 401 for anonymous callers and
  404 for absent or foreign IDs. Handle 409 conflicts by refreshing the catalog
  and build. Owner identity always comes from the authenticated session.

### Reading an evaluation

- Render all nine `slots` by category. Each has `isFilled` and a `parts`
  array of `{ component, quantity, isCaseFan, allowsMultiple }`. Empty arrays
  represent empty slots. `isComplete` requires eight filled slots including a CPU
  cooler. Fans are optional. Completeness is independent of check results.
- `totals` contains memory GiB, module count, drive count, decimal storage GB
  and case fan count. Unknown module or capacity values propagate as null.
- `checks[]` includes stable `ruleId`, affected `categories`, `componentIds`,
  `status` and `message`. Use the rule ID plus component IDs as the UI key.
  RAM generation and drive checks can each appear multiple times. Display
  `Compatible` for a passed individual check, `Incompatible` for a conflict,
  `Warning` for conditional support or risk, `InsufficientData` for missing
  facts and `NotApplicable` for absent parts or an irrelevant check.
- `price.knownTotal` sums each known reference amount times quantity in EUR.
  `price.isComplete` covers selected products only. `remaining` is signed
  budget minus total when all prices and a budget are present. A negative
  value is an overrun. `isOverBudget` can already be true for a partial
  subtotal. Otherwise it is null while pricing or the target is unknown.
- `power.estimatedWatts` rounds up CPU TDP + GPU reference board power +
  60 W for the board and CPU cooling + 4 W per RAM module + 8 W per drive +
  each fan's recorded input power (3 W fallback). A kit with unknown module
  count contributes one module to this heuristic. `recommendedPsuWatts`
  rounds the estimate times 1.25 up to whole watts. Both values are null
  without CPU TDP and GPU reference power. Compare `selectedPsuWatts`
  separately. These planning allowances are estimates. Boost loads, transient
  spikes, cable ratings and exact system draw require independent checks.

Storage interface, form factor and total drive limits are independent.
A listed match does not prove a free compatible lane or slot. Fan placement,
BIOS support, detailed radiator placement and RAM tuning remain unevaluated.
Unlisted formats and sockets receive warnings because support lists can be
partial. Conditional case layouts need manual review. Catalog data is sparse
for PSU dimensions, GPU plug requirements and board storage support.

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

Removing a selected product or changing its category returns 409.
All catalog reads are public. Writes require CatalogEditor or Admin and the CSRF header.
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
| `Motherboard` | `motherboard` with `socket`, `memoryGeneration`, `memorySlots`, `maxMemoryGiB`, `formFactor`, `storageInterfaces`, `storageFormFactors`, `maxStorageDrives` |
| `Memory` | `memory` with `generation`, `moduleCount`, `capacityPerModuleGiB`, `speedMTs` (megatransfers per second), `casLatency` |
| `Gpu` | `gpu` with `chipset`, `memoryGB`, `lengthMm`, `referenceBoardPowerWatts`, `requiredEightPinCount`, `requiredSixteenPinCount` |
| `Storage` | `storage` with `capacityGB`, `interface`, `formFactor`, `driveType`, `spindleRpm` |
| `PowerSupply` | `powerSupply` with `wattageWatts`, `formFactor`, `efficiency`, `modularity`, `pcieSixPlusTwoPinCount`, `pcieSixteenPinCount`, `lengthMm` |
| `Case` | `case` with `caseType`, `motherboardFormFactors` (array), `maxGpuLengthMm`, `maxCpuCoolerHeightMm`, `maxPsuLengthMm`, `maxFrontRadiatorMm`, `maxTopRadiatorMm`, `clearanceNote`, `powerSupplyFormFactors` |
| `CpuCooler` | `cooling` with `supportedSockets` (array), `heightMm`, `radiatorSizeMm`, `maxFanRpm`, `kind`, `fanPowerWatts` |
| `CaseFan` | `cooling` with `kind`, `fansPerPack` (1–1000), `sizeMm`, `thicknessMm`, `maxFanRpm`, `airflowCfm`, `staticPressureMmH2O`, `noiseDbA`, `noiseSone`, `connector`, `lighting`, `fanPowerWatts` per fan |

CPU and motherboard sockets are trimmed and uppercased, maximum 32 characters.
Memory generations are `Ddr3`, `Ddr4` and `Ddr5`. Measurements are positive
integers except for GPU clearance and fan input power (up to two decimals),
and fan thickness, airflow, pressure and noise (up to three decimals).
Keep sone and dB(A) separate. Connector counts and drive limits may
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
  for the underlying listing or the same snapshot for converted fan prices. Exact offer times are unavailable.
- Use `origin.productUrl` and `specificationSourceUrl` for provenance.
  Check `isLocallyEdited` before attributing current data. An item without
  origin metadata may be manually entered.

See [data sources and limits](../catalog/README.md) and [setup](development.md).
