# Local development

Run commands from the repository root unless a section says otherwise.

## Windows launcher shortcuts

On Windows, double-click **Setup.bat** and then **Start.bat** from the repository
folder. **Seed.bat** is available for database updates. The launchers find a
compatible PowerShell and offer to install or update it with winget when needed.
They pause after the script exits so you can read the result. See the
[prerequisites](../README.md#prerequisites) for project dependencies.

The scripts in `scripts/` require PowerShell 7.4+. You can call them directly
from `pwsh`, for example `./scripts/start.ps1 -NoBrowser`. The manual .NET,
npm and EF commands below work without PowerShell 7.

- **Setup** checks the SDK and Node versions, restores the local EF tool if
  missing, runs incremental .NET restore, and uses `npm ci` for a new or
  stale install. It checks the trusted ASP.NET development certificate and
  exports the private Vite pair to the ignored `frontend/.cert` folder when
  missing. Trust and replacement require confirmation. When the database
  setting is absent, setup prompts for the local instance and confirmation
  before saving the connection. Prompts require interactive input.
- **Seed** is called during setup. Open **Seed.bat** separately after pulling
  migrations or catalog data. It requires restored dependencies, checks the
  configured server and local images, builds the API in Release, applies
  pending migrations and calls `--import-catalog --remove-samples`. The
  guarded cleanup preserves changed fixtures. Import is atomic, but an
  earlier migration can remain applied when the import fails. Correct the
  cause and rerun. No accounts or builds are reset.
- **Start** uses the API HTTPS launch profile with `dotnet run --no-restore`
  and the project's local Vite executable. Run `Start.bat -NoBrowser` from Command Prompt to
  leave the browser closed. Start displays the existing URLs when both local
  services respond as RigWorks. Other listeners still produce a port error. Vite reloads frontend changes. For backend hot
  reload use the manual watch command below. Readiness requires the expected
  health response, SPA HTML and SQL-backed catalog and brand reads through
  the HTTPS proxy. Ctrl+C stops the session. A failed child ends its peer.
- **Logs** are overwritten per launch under `artifacts/logs/`. Follow stdout
  and stderr separately with `Get-Content .\artifacts\logs\web.err.log -Wait`
  or the corresponding `web.log`, `api.log` and `api.err.log` paths. Keep logs
  local and review them before sharing. Redirected output, `NO_COLOR` and
  simple terminals use plain text. The launchers bypass execution policy for the child PowerShell process only.
- **Connection scope** is local SQL Server with Windows authentication and
  database `RigWorks`. The explicit `ConnectionStrings__RigWorks` environment
  value wins over API user secrets. The scripts validate the target and pass
  that setting only to the backend processes that need it. Keep custom SQL
  authentication or remote environments outside these workstation scripts.

## Prerequisites

- .NET 10 SDK compatible with `global.json`.
- Node.js 22.12+ on the 22 line, or Node.js 24+; npm.
- SQL Server Express with Windows authentication for the approved Windows setup.

Approved addresses: SPA `https://localhost:5173`, API `https://localhost:7443`.
Approved local SQL instance: `.\SQLEXPRESS`; database: `RigWorks`.

Port 7080 was initially proposed but falls in a Windows-reserved TCP range on the
development machine; the API and proxy therefore use 7443.

## Manual first setup

```powershell
dotnet tool restore
dotnet dev-certs https --trust
dotnet user-secrets set "ConnectionStrings:RigWorks" "<your local SQL Server connection string>" --project backend/RigWorks.Api
dotnet ef database update --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api
dotnet build RigWorks.sln
cd frontend
npm ci
npm run api:generate
```

Use Windows integrated authentication, encryption, and the approved server and
database in the connection string. Trusting the local server certificate is
acceptable for this development instance. Store connection strings only in
user-secrets; never commit credentials or add them to frontend environment files.

Apply the EF update to existing checkouts too. It initializes missing roles
without creating accounts. Run the following once from the repository root
to populate the development database. The command exits after importing.
Omit `--remove-samples` on subsequent updates. The switch removes only
unchanged fictional fixtures and their newly unused brands.

```powershell
dotnet run --project backend/RigWorks.Api --launch-profile https -- --import-catalog --remove-samples
```

The manifest and WebPs are included. Import runs offline. Keep `--seed-catalog`
for isolated fixture databases. See [catalog maintenance](../catalog/README.md),
[database schema and verification](database.md) and [API handoff](api.md).

## Manual startup

Backend terminal:

```powershell
dotnet watch --project backend/RigWorks.Api --launch-profile https
```

Frontend terminal:

```powershell
cd frontend
npm run dev
```

Open `https://localhost:5173`. To avoid a browser certificate warning, export the
trusted ASP.NET development certificate once for Vite (run from the repository
root; the `frontend/.cert` folder is git-ignored and must never be committed):

```powershell
New-Item -ItemType Directory -Force frontend/.cert
dotnet dev-certs https --export-path frontend/.cert/localhost.pem --format Pem --no-password
```

Vite uses that certificate when the files exist. Without them it falls back to a
self-signed certificate from `@vitejs/plugin-basic-ssl`, which the browser asks
you to accept. Vite's proxy accepts the local API certificate; this setting is
development-only.

To run a second copy beside a session that is already using those ports, set
`RIGWORKS_WEB_PORT` (Vite's port) and `RIGWORKS_API_URL` (the proxy target)
before `npm run dev`. Both are development-only and default to the approved
addresses.

The site needs the API for the catalog and accounts. With the API stopped, the
pages still render and each data area shows an explicit error with a retry.
Run the catalog import above to have parts to browse.

## Verify

```powershell
dotnet build RigWorks.sln --configuration Release
dotnet test RigWorks.sln --configuration Release --no-build
dotnet ef migrations has-pending-model-changes --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api
cd frontend
npm run api:generate
npm run tokens:check
npm run lint
npm run build
```

The default suite checks the database-independent HTTP foundation, OpenAPI
and validation. Six SQL tests are explicitly opt-in. From the repository root
on the local SQL Express setup, run the following after a Release build.

```powershell
$env:RIGWORKS_SQL_TESTS = '1'
try { dotnet test RigWorks.sln --configuration Release --no-build }
finally { Remove-Item Env:RIGWORKS_SQL_TESTS }
```

The test principal needs permission to create and drop a disposable database.
The fixture uses a unique local test name, verifies its target, migrates, seeds,
exercises Identity, catalog writes, build persistence and ownership, and deletes only that database on teardown.
The development database is never a fixture. CI runs the database-free suite.

After changing API contracts, build the backend, regenerate API types, and commit
the updated generated declaration. After an approved design change, run
`npm run tokens:generate`; generated CSS and Motion tokens come from the YAML in
`.claude/DESIGN.md`. CI checks that these files match their source.

For a model change, generate and inspect a migration before applying it:

```powershell
dotnet ef migrations add <Name> --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api --output-dir Data/Migrations
dotnet ef database update --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api
```
