# RigWorks database

## Separate fan categories

`20261214182538_SeparateFanCategories` updates products and saved selections
in one transaction. It temporarily drops and restores the composite slot FK.
A recorded fan kind or saved fan flag identifies a case fan. Other legacy
Cooling rows keep the single CPU cooler slot, including any unclassified
custom rows. Review those manually if their original kind was missing.
Product IDs, selection keys, quantities and import keys stay in place.

Both categories use CoolingSpecifications. New fields are nullable. The SQL
fan flag must match the CaseFan category. The filtered index still limits
each build to one CPU cooler. See [field units and package rules](api.md).

## Stage 4.2 · backend milestone 2

`20261214180954_BuildSelections` adds a selection table keyed by build and
component ID. Existing drafts have zero selections until edited. Deleting a
build cascades to its selections. Component deletion is restricted. An
additional migration-level FK uses the unique Components (Id, Category) index
to enforce category consistency without making category an immutable EF key.

Each row holds a positive quantity, category and server-derived case fan flag.
A filtered unique index limits single-product slots per build. SQL checks
limit quantities above one to RAM, storage and case fans. The API validates
the fan flag from the catalog and protects category on referenced items.
Future slot policy changes must update both the application and SQL constraints.
The importer skips referenced fixtures during cleanup.

New nullable fields cover cooling kind and fan watts, board storage limits
and formats, case PSU formats, PSU length and GPU plug requirements.
Support lists use the existing JSON collection mapping. Run Seed.bat or the
manual migration and import commands to update a checkout.

## Stage 4.2 · backend milestone 1.5

`20261213210318_RealHardwareCatalog` adds nullable motherboard form factor
and memory CAS latency plus seven optional tables keyed by `ComponentId`.
Each FK cascades from its component. The earlier migrations remain intact.

- `GpuSpecifications`, `StorageSpecifications`, `PowerSupplySpecifications`,
  `CaseSpecifications` and `CoolingSpecifications` cover the original eight categories.
  Case GPU length is decimal(7,2) in mm. EF maps form factor and socket arrays
  as JSON primitive collections. See the [API fields and units](api.md).
- `CatalogOrigins` has a unique, case-sensitive external key, dataset and
  product links, supplemental spec link, price source and SQL date, plus an
  edit flag. `Components.Price` remains the single nullable EUR amount.
- `ProductImages` stores a local web path, original URL, dimensions, encoded
  size, hashes and masking threshold. Files stay outside SQL Server.

The migration leaves existing products alone. The [offline import](../catalog/README.md)
and one-time sample cleanup run separately. Cleanup checks foreign keys before
marking fixtures for removal. Build references are checked during cleanup. The import does not modify user accounts or builds.

## Stage 4.2 · backend milestone 1

Apply all migrations with the [local setup commands](development.md).
`20261213193324_HardwareSpecifications` adds the following EF-owned tables.
Both November migrations are preserved. Each row uses `ComponentId` as its
primary key and cascading FK to `Components.Id`. No backfill is required.

| Optional dependent | Nullable facts |
| --- | --- |
| `CpuSpecifications` | Socket, CoreCount, ThermalDesignPowerWatts |
| `MotherboardSpecifications` | Socket, MemoryGeneration, MemorySlots, MaxMemoryGiB |
| `MemorySpecifications` | Generation, ModuleCount, CapacityPerModuleGiB, SpeedMTs |

Socket is nvarchar(32), generation varchar(16) constrained to Ddr3/Ddr4/Ddr5,
and measurements positive integers when known. API validation enforces category
matching. A direct database writer would also need to enforce that cross-table
invariant. Build references were added in milestone 2.

EF sync and async seeding callbacks ensure User, CatalogEditor and Admin exist
during database update, including repeated runs. No accounts are provisioned.
Fictional data is a separate Development-only opt-in via `--seed-catalog`.
It adds five sample components per category across three fictional brands.
Rerunning skips existing brand/name pairs without overwriting edits. Renaming
or removing a sample means the original pair can be added again.

For a future compatibility demonstration, Sample Cpu A and Sample Motherboard A
share SAMPLE-A, while Sample Motherboard B uses SAMPLE-B. Sample Memory A and B
differ in generation. Kit C exceeds board A's slot count. The E variants have
unknown prices and incomplete technical data where applicable. These are
fictional inputs only. See the [API handoff](api.md) for wire types.

## Historical baseline · assignment 4.1

The assignment's first stage asks for a designed and created initial database;
the complete final schema belongs to later stages. This foundation uses the
existing .NET 10 / EF Core 10 SQL Server provider, Identity stores and single
`RigWorksDbContext` in Infrastructure. No package changes are needed.

## Tables and relationships

| Table | Initial columns | Constraints and indexes |
| --- | --- | --- |
| `Brands` | `Id int IDENTITY`, `Name nvarchar(100)` | Required, nonblank unique name; primary key on Id |
| `Components` | `Id int IDENTITY`, `Name nvarchar(200)`, `BrandId int`, `Category varchar(32)`, `Price decimal(18,2) NULL` | Required nonblank name, required brand FK, allowed-category check, non-negative or NULL price; indexes on BrandId and Category |
| `PcBuilds` | `Id int IDENTITY`, `Name nvarchar(100)`, `UserId nvarchar(450)`, `Budget decimal(18,2) NULL` | Required nonblank name and user FK; non-negative or NULL budget; index on UserId |

All fields except Price and Budget are required. Currency is EUR. NULL price is
unknown; zero is an explicitly entered zero price. NULL budget means no spending
limit was specified. There are no monetary defaults.

Component categories are `Cpu`, `Gpu`, `Motherboard`, `Memory`, `Storage`,
`PowerSupply`, `Case`, `CpuCooler` and `CaseFan`. They are a Domain enum stored as readable
strings. Adding/renaming a category requires a migration updating its check.

Brand has many components; each component has one brand. Deleting a brand with
components is restricted. Users have many builds; each build has one Identity
user. Deleting a user who owns builds is restricted. Later delete/account-removal
workflows must deliberately handle dependents before removing these principals.

Domain holds POCO entities and the category enum. Infrastructure holds all EF
configurations and the Identity relationship. `PcBuild.UserId` stays a plain
string in Domain; `ApplicationUser.Builds` supplies the Identity-side navigation
without adding a database column or a Domain dependency on Identity.

Identity's existing tables are reused: `AspNetUsers`, `AspNetRoles`,
`AspNetUserRoles`, `AspNetUserClaims`, `AspNetUserLogins`, `AspNetUserTokens` and
`AspNetRoleClaims`. They support the planned User, CatalogEditor and Admin roles;
no role rows, permission policies or users are seeded by this migration.

## Migration history and local configuration

`20261115200111_InitialIdentity` was already committed, pushed and applied before
this task. It remains unchanged. The new `InitialCreate` migration adds the three
domain tables and preserves the existing Identity tables and data. A fresh
database applies both migrations in order; an existing database applies only the
new migration. `__EFMigrationsHistory` records the applied versions.

The established connection key is `ConnectionStrings:RigWorks`. Local
configuration stays in .NET user-secrets, using the approved SQL Server Express
instance and RigWorks database. No connection string or credentials are added to
application settings. Migrations are never automatically applied at startup.

```powershell
dotnet restore RigWorks.sln
dotnet build RigWorks.sln --configuration Release
dotnet ef dbcontext list --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api --configuration Release --no-build
dotnet ef database update --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api --configuration Release --no-build
dotnet ef migrations has-pending-model-changes --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api --configuration Release --no-build
dotnet test RigWorks.sln --configuration Release --no-build
```

Release configuration also avoids file locks from a running Debug preview. See
[local development](development.md) for the existing user-secrets setup.

## Verify against SQL Server

```powershell
sqlcmd -S '.\SQLEXPRESS' -E -C -d RigWorks -b -i scripts/verify-database.sql
```

The script checks nullable EUR amounts, decimal round trips, non-negative amount
constraints, unique/nonblank brand names, allowed categories, required foreign
keys and restrictive deletes. It uses fictional rows in a transaction and rolls
them back on success or failure; it leaves no test users, brands, components or
builds. SQL identity counters can advance during rolled-back inserts.

The independent HTTP foundation tests remain database-free. SQL verification
requires a running local instance with the migrations applied; CI's existing EF
model check does not claim to run these SQL Server behavior checks.

## Deferred at the end of 4.1

The November baseline deferred hardware specifications, catalog CRUD, account
actions, role policies and build selections. All five now have backend implementations.
