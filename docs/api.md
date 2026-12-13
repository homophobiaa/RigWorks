# Backend milestone 1 · frontend handoff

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
| `Motherboard` | `motherboard` with `socket`, `memoryGeneration`, `memorySlots`, `maxMemoryGiB` |
| `Memory` | `memory` with `generation`, `moduleCount`, `capacityPerModuleGiB`, `speedMTs` (megatransfers per second) |

Socket codes are trimmed and uppercased, maximum 32 characters. Known numeric
specifications must be positive integers. Memory generations are `Ddr3`, `Ddr4`
and `Ddr5`. The other five categories support common fields only. CPU thermal
design power does not establish system draw. There are no compatibility or
budget verdicts in these responses.

For optional fictional data and setup, see [local development](development.md).
