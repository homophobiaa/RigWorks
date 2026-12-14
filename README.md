<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/png/rigworks-lockup-tagline-dark-bg-1024w.png">
    <img alt="RigWorks — Build a rig that works." src="docs/brand/png/rigworks-lockup-tagline-light-bg-1024w.png" width="420">
  </picture>
</p>

<h1 align="center">RigWorks</h1>
<p align="center"><strong>Build a rig that works.</strong><br>
A PC configurator in development at SoftUni Buditel · Diploma project 2026–2027</p>
<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#the-configurator">Configurator</a> ·
  <a href="#the-hardware-catalog">Catalog</a> ·
  <a href="#manual-setup">Manual setup</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

Choose real PC hardware part by part, see which parts fit together and why, and keep
the build within a budget. RigWorks is a configurator, not a store: it sells nothing.

## Quick start

On Windows, the recommended shortcuts are **Setup.bat**, **Seed.bat** and
**Start.bat**. Install the [project prerequisites](#prerequisites), then clone
the repository if you need a checkout.

```powershell
git clone https://github.com/homophobiaa/RigWorks.git
```

Open the RigWorks folder in File Explorer. Double-click **Setup.bat** first,
then **Start.bat** for daily development. Each launcher uses PowerShell 7.4+
for its automation and offers to install or update it through winget if needed.
The window stays open so you can read the outcome. The
[manual workflow](#manual-setup) works without PowerShell 7.

| Launcher | When to use it |
| --- | --- |
| [Setup.bat](Setup.bat) | First checkout, changed dependencies or certificate repair. Restores packages, checks HTTPS, configures SQL and runs the seed script. |
| [Seed.bat](Seed.bat) | After pulling new migrations or catalog data. Applies pending migrations and refreshes the local catalog. Already included in setup. |
| [Start.bat](Start.bat) | Every development session. Starts the API and Vite, checks the database through the proxy and opens your browser. |
| `Start.bat -NoBrowser` (from Command Prompt) | Same session, without opening a browser tab. |

Leave the terminal open. **Ctrl+C** stops both services started by that session.
Daily startup skips dependency installation, migrations and imports. If RigWorks is already running, Start shows its URLs and exits without launching a second session.

| Local service | Address |
| --- | --- |
| Web app | [https://localhost:5173](https://localhost:5173) |
| Catalog through Vite | [https://localhost:5173/api/components](https://localhost:5173/api/components) |
| API health | [https://localhost:7443/api/health](https://localhost:7443/api/health) |
| Development OpenAPI | [https://localhost:7443/api/openapi/v1.json](https://localhost:7443/api/openapi/v1.json) |

## Prerequisites

| Install on Windows | What to check |
| --- | --- |
| [Git](https://git-scm.com/downloads/win) | `git --version`. A full checkout includes the product images. |
| [.NET 10 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/10.0) | `dotnet --version` in the repo must resolve [global.json](global.json), starting at 10.0.204 with `latestFeature` roll-forward. |
| [Node.js with npm](https://nodejs.org/en/download) | `node --version` and `npm.cmd --version`. Use 22.12+ on 22.x, or 24+. |
| [SQL Server Express](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) | Install the Database Engine with Windows authentication. The default development instance is `.\SQLEXPRESS`. |

Restart your terminal after installing tools. Setup uses the [local EF tool manifest](dotnet-tools.json)
and the [npm lockfile](frontend/package-lock.json). Initial dependency downloads need access to NuGet and npm.
No separate global EF, Vite, SQL command-line client or image processor is required.

## First run on a new computer

1. **Start SQL Server.** In Windows Services, check that **SQL Server (SQLEXPRESS)**
   is running. Your Windows login must be able to create the `RigWorks` database
   or have permission to migrate and write to an existing one. The scripts use
   your current login and never request administrator privileges.
2. **Open Setup.bat.** If prompted, approve trust for the ASP.NET localhost
   certificate for your Windows user. Vite uses the PEM pair exported to
   `frontend/.cert/`. Keep this ignored folder private. Setup checks the key and
   certificate before reusing them and asks before replacing an invalid pair.
3. **Choose the instance when prompted.** Press Enter for `.\SQLEXPRESS`, or
   enter another local instance such as `localhost` for a default installation.
   Review the target and confirm saving `ConnectionStrings:RigWorks` in the API's
   .NET user secrets. The scripts accept a local database named `RigWorks` with
   Windows authentication. An existing `ConnectionStrings__RigWorks` environment
   setting takes precedence over user secrets. Existing settings are preserved.
4. **Check the summary.** A new catalog has 492 products, 43 brands, nine
   categories and 492 images. Additional local entries can change the totals.
   Setup initializes roles and creates no user accounts.
5. **Open Start.bat.** Browse anonymously or register and then sign in.
   Vite proxies `/api` to ASP.NET, keeping browser requests and secure cookies
   on one origin. Use `localhost` consistently.

## What works today

![RigWorks home screen with the interactive PC schematic](docs/screenshots/milestone-1.6/home-hero-desktop.png)

- Browse 492 real parts from 43 brands in nine categories, with 492 product
  photographs. Search forgives spacing, word order and small typing errors
  ("rtx5090", "5090 asus", "32gb ddr5", "850w gold"). Each category has its own
  specification filters with result counts, its own sort orders and only the
  brands that make that kind of part. Every choice persists in the URL.
- Compare up to four parts of one category side by side, with differing
  specifications marked and missing values shown as not recorded.
- Open a part to see its recorded specifications, a dated EUR reference price and
  links to its sources. Values the catalog does not hold are shown as not recorded.
- Register, sign in and sign out with cookie sessions and antiforgery protection.
  Catalog editors and administrators can manage components through the API.
- Configure a PC in the [builder](#the-configurator): nine slots, live compatibility
  checks, a budget, a power estimate and a private library of saved builds.
- Explore the interactive home schematic and the featured hardware for each category.
  Comparing saved builds and sharing are planned.

| Catalog | Part page |
| --- | --- |
| [![Desktop catalog with product photographs and filters](docs/screenshots/milestone-1.6/catalog-desktop.png)](docs/screenshots/milestone-1.6/catalog-desktop.png) | [![Part page with specifications, reference price and sources](docs/screenshots/milestone-1.6/part-detail-desktop.png)](docs/screenshots/milestone-1.6/part-detail-desktop.png) |

| Featured hardware on the home page | Mobile |
| --- | --- |
| [![Home page with the featured hardware section](docs/screenshots/milestone-1.6/home-desktop.png)](docs/screenshots/milestone-1.6/home-desktop.png) | [![Part page on a phone](docs/screenshots/milestone-1.6/part-detail-mobile.png)](docs/screenshots/milestone-1.6/part-detail-mobile.png) |

More captures are in the [milestone 1.6 screenshots](docs/screenshots/milestone-1.6).

## The configurator

![A complete build in the configurator: verdict, total, budget and power above the nine slots](docs/screenshots/milestone-2.2/01-build-overview.png)

- **Nine slots, no account needed.** Processor, motherboard, memory, graphics card,
  storage, power supply, case and CPU cooler make a complete build; case fans are
  optional. Memory, storage and fans take several products with quantities. Memory
  counts kits and fans count retail packs, and the page says how many modules and
  fans that makes. The draft is kept in the browser, so it survives a reload and
  signing in.
- **A part browser that knows your build.** Each slot opens a full-page browser
  for its category. The API checks every product in the list against the parts
  already chosen, so after picking a processor the motherboard list shows the
  boards for that socket and says how many others are hidden. Parts that do not
  fit are one click away and stay labelled with the reason; parts whose
  specifications are incomplete are marked "not verified", never "fits". A quick
  view shows a part's photograph, checks and specifications without leaving the
  list, and the dock at the bottom leads to the next empty slot.
- **Compatibility you can read.** Every result comes from the API's rules and stored
  specifications, written as a sentence and, where something was measured, drawn
  from the same figures: a 348 mm card in 430 mm of clearance, an estimated 724 W
  against a 650 W supply. Conflicts and warnings come first, each with the parts
  involved and a link to replace them. Passed checks, checks that could not be
  verified and checks that do not apply are grouped below. A missing specification
  is never shown as a pass, a build can be complete and still have conflicts, and
  passing the checks is not presented as a guarantee.
- **Budget and power.** Set a target budget to see what is left or how far over the
  build is; going over is a warning and blocks nothing. Totals are sums of dated
  reference prices, marked partial when a price is unknown. Estimated draw, the
  recommended PSU rating and the selected PSU are shown separately, as planning
  estimates.
- **Saved builds.** Signed-in users can save, reopen, rename, update and delete
  builds in a private library, including unfinished or incompatible ones.
- **Build review.** A presentation of the build made from the selected hardware's
  photographs, with its parts list, totals and open findings.

| Part browser checked against the build | Findings with measured values |
| --- | --- |
| [![Motherboard list filtered to the boards that fit the chosen processor](docs/screenshots/milestone-2.2/04-part-browser-fit.png)](docs/screenshots/milestone-2.2/04-part-browser-fit.png) | [![Compatibility report with a clearance warning and a power supply warning](docs/screenshots/milestone-2.2/03-compatibility-report.png)](docs/screenshots/milestone-2.2/03-compatibility-report.png) |

| Side-by-side comparison | Quick view |
| --- | --- |
| [![Three graphics cards compared, differing specifications marked](docs/screenshots/milestone-2.2/06-comparison.png)](docs/screenshots/milestone-2.2/06-comparison.png) | [![Quick view of a case with its fit checks against the build](docs/screenshots/milestone-2.2/07-quick-view.png)](docs/screenshots/milestone-2.2/07-quick-view.png) |

| Build review | Saved builds |
| --- | --- |
| [![Build review composed from the selected parts' photographs](docs/screenshots/milestone-2/build-review-desktop.png)](docs/screenshots/milestone-2/build-review-desktop.png) | [![Library of saved builds](docs/screenshots/milestone-2/build-library-desktop.png)](docs/screenshots/milestone-2/build-library-desktop.png) |

More captures, including the phone layouts, are in the
[milestone 2.2 screenshots](docs/screenshots/milestone-2.2). The
[milestone 2 screenshots](docs/screenshots/milestone-2) show the earlier layout.

## The hardware catalog

[The checked-in snapshot](catalog/README.md) includes CPUs, graphics cards, motherboards,
memory, storage, power supplies, cases, 57 CPU coolers and 32 case fan listings.
The fans include 25 singles and seven multipacks. Fan prices are EUR estimates
converted from the **23 July 2025** snapshot. Other prices use the **12 May 2026**
EUR dataset. Actual offer dates and current availability are unknown.
Missing specifications remain unknown.

The app shows each price as a dated reference, never as a live offer, and every part
page links to its original listing, specification source and the dataset snapshot.
Catalog data includes the TechFuel HQ PC Builder Parts Dataset (CC BY 4.0); see the
[catalog notes](catalog/README.md) for attribution and for the limits on product
photographs, which belong to their owners.

The [manifest](catalog/products.json) and [492 transparent WebPs](backend/RigWorks.Api/wwwroot/api/catalog-images)
ship together. A normal import verifies the local files and needs no image downloads.
The importer updates by stable external ID, preserves API edits and accounts, and
removes unchanged fictional fixtures using reference checks. Repeating the import
does not duplicate products. Stop catalog edits before running it.

## Stack and repository

| Path | Responsibility |
| --- | --- |
| `frontend/` | React, strict TypeScript, Vite, CSS Modules, Motion and the generated OpenAPI client types |
| `backend/RigWorks.Api/` | ASP.NET Core 10 controllers, HTTPS, cookies, CSRF, OpenAPI and local images |
| `backend/RigWorks.Application/` · `backend/RigWorks.Domain/` | Use cases, validation, contracts, entities and typed hardware facts |
| `backend/RigWorks.Infrastructure/` | SQL Server, EF Core migrations, Identity and the catalog importer |
| `catalog/` · `scripts/` | Product data, provenance, image tooling and shared PowerShell helpers |
| `tests/` · `docs/` | Automated tests, engineering notes, screenshots and [brand assets](docs/brand/README.md) |

## Manual setup

Run these commands from the repository root if you prefer to set up each step
yourself. Skip the secret command if already configured. Change the instance in
the example to match your local server. Keep connection settings out of source
control. The SQL certificate trust setting here applies only to local development.

```powershell
dotnet tool restore
dotnet restore RigWorks.sln
npm.cmd --prefix frontend ci

dotnet dev-certs https --trust
New-Item -ItemType Directory -Force frontend/.cert
# Skip this export if the local PEM and key already work.
dotnet dev-certs https --export-path frontend/.cert/localhost.pem --format Pem --no-password

# Only for a missing connection
dotnet user-secrets set "ConnectionStrings:RigWorks" "Server=.\SQLEXPRESS;Database=RigWorks;Integrated Security=True;Encrypt=True;TrustServerCertificate=True" --project backend/RigWorks.Api

dotnet build RigWorks.sln -c Release
dotnet ef database update --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api --configuration Release --no-build
dotnet run --project backend/RigWorks.Api -c Release --no-build --launch-profile https -- --import-catalog --remove-samples
```

For manual startup, run each command in its own terminal from the repository root.

```powershell
# Terminal 1
dotnet watch --project backend/RigWorks.Api --launch-profile https

# Terminal 2
npm.cmd --prefix frontend run dev
```

## Troubleshooting

| Symptom | Next step |
| --- | --- |
| Launcher cannot find PowerShell | Use the winget prompt, install [PowerShell 7.4+](https://learn.microsoft.com/en-us/powershell/scripting/install/install-powershell-on-windows) and reopen the launcher, or follow the manual commands. |
| SQL connection fails | Check `Get-Service 'MSSQL$SQLEXPRESS'`, instance name, Windows login and database permissions. Correct stale environment settings or update the specific user secret. |
| Port 5173 or 7443 occupied | Run `Get-NetTCPConnection -State Listen -LocalPort 5173,7443`. Identify the owner with `Get-Process -Id <PID>` and stop the old session from its terminal. |
| HTTPS warning | Run `dotnet dev-certs https --check --trust` and rerun setup. Restart Vite and the browser after refreshing certificates. See [development certificates](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-dev-certs). |
| Catalog empty or image missing | Verify the checkout includes `catalog/products.json` and `backend/RigWorks.Api/wwwroot/api/catalog-images/`. Restore missing tracked files and open **Seed.bat**. |
| Restore or build fails | Check package registry access, stop the dev servers and rerun the failing manual command. After changing dependencies, rerun setup. |
| Server exits or proxy fails | Inspect `artifacts/logs/api.log` and `web.log` plus `api.err.log` and `web.err.log` in the same folder. Startup replaces these logs each session. |

Follow a running API with `Get-Content .\artifacts\logs\api.log -Tail 30 -Wait`.
Set `$env:NO_COLOR = '1'` for plain console output.

## Developer references

[Development and tests](docs/development.md) · [API handoff](docs/api.md) ·
[Architecture](docs/architecture.md) · [Database](docs/database.md) ·
[Catalog maintenance](catalog/README.md) · [Development log](docs/development-log.md) ·
[Design system](.claude/DESIGN.md) · [Engineering conventions](.claude/CLAUDE.md)
