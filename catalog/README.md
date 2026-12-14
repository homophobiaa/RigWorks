# Real hardware catalog

## Import and update

Use the [local setup](../docs/development.md). From the repository root,
run against the configured Development database with catalog writes paused.

```powershell
dotnet ef database update --project backend/RigWorks.Infrastructure --startup-project backend/RigWorks.Api
dotnet run --project backend/RigWorks.Api --launch-profile https -- --import-catalog
```

Append `--remove-samples` once if upgrading a fictional catalog. The command
checks for new foreign keys and matches the original brands, names, categories,
prices and facts. It preserves referenced and modified fixtures and only deletes a sample
brand when all of its products are removed. Tests still use the separate
`DevelopmentCatalog` generator. Normal API startup does no importing.

Edit [products.json](products.json) to update the curated snapshot. Use a
stable case-sensitive `origin.externalId` per listing (`pcpp:` plus product
tag here). Keep brand separate from the model. Include the relevant typed
block from the [API handoff](../docs/api.md). Record the dataset, product and
specification links. Supply EUR amount, source and snapshot date together or
leave all three null. Keep unsupported facts null. An image may also be null.

Run the same import command after a change. It validates the whole manifest,
checks local image lengths and hashes, reuses brands and updates by external
key. EF saves the changes in one transaction. Repeating unchanged data leaves
IDs stable. Local API replacements are protected. Omitting a key never deletes
its row. Deleting a row through the API and retaining its manifest entry causes
a new insertion at the next import. Review any retirements separately.

## Sources and interpretation

The 57 original Cooling listings link to CPU cooler listings and carry
`kind: CpuCooler`. Two single-fan products use `kind: CaseFan`. Their
maximum RPM and maximum input power come from the manufacturer. Both
prices and images remain unknown. See the [NF-A12x25 PWM](https://www.noctua.at/en/products/nf-a12x25-pwm/specifications)
and [NF-A14 PWM](https://www.noctua.at/en/products/nf-a14-pwm/specifications)
specifications. Leave the kind null for unclassified products. The importer
protects cooling kinds already used by saved selections.

- [TechFuelHQ PC Builder Parts Dataset](https://techfuelhq.com/tools/pc-builder/)
  © 2026 TechFuel HQ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  The [iBlessi snapshot](https://github.com/iBlessi/pc-builder-parts/tree/bf3a2c62b9fd1354c6e4425d35ad0d327d9f6304)
  has 126 entries across seven categories, without cooling or prices. Selected
  socket and PSU connector data were adapted to the RigWorks schema.
- The [Doshiba snapshot of PCPartPicker France](https://huggingface.co/datasets/Doshiba/pcpartpicker-parts-dataset/tree/06c3b6a71867b57f018354a0258ef4214072579a)
  supplies identifiers, listings, base specifications, original image links
  and EUR amounts. **12 May 2026 is the JSONL publication date.** Individual
  price observation dates are unavailable. No FX conversion, live feeds or
  availability claims. Product pages can change after the snapshot.
- [CPU specification CSVs](https://github.com/felixsteinke/cpu-spec-dataset/tree/c1eb2bf35d30b6bd8ca6940623bf9756a4764776/dataset)
  supplement sockets by model. The [case and GPU overlays](https://github.com/Mr-Pythoneer/pc-build-visualizer/tree/f197bbe44f61f6d393056a7a807008819301f681/data/overlay)
  supply case clearances and reference board power. Per-product URLs link to
  underlying sources, including manufacturer specifications for selected
  coolers, radiators, boards and PSU connectors.

The product link identifies the original listing. The supplemental URL records
a specification source, which can be a platform reference. Board memory types
use explicit model names, board pages or a single-generation platform. LGA1700
boards can differ. Socket codes omit Intel's FC package prefix. Board and case
labels use ATX, MicroATX, Mini ITX and E-ATX. Memory uses GiB per module and
MT/s for transfer rate. Drive capacities use decimal GB (1 TB = 1,000 GB).

Reference power is chipset-level. CPU TDP, board power and PSU rating are
different measurements. Connector counts represent reported plug types and
cannot establish simultaneous cable availability or power limits. Socket
lists may depend on mounting kits. Case layout, fan positions and storage
cages can change clearances. Treat a missing fact as unknown.

For example, the Ryzen 7 9800X3D and MAG B850 TOMAHAWK MAX WIFI share AM5.
That board uses DDR5. The PRIME B550M-A WIFI II uses AM4 and DDR4. The
360 mm AORUS MASTER RTX 5090 exceeds the North's listed 355 mm clearance.
These examples illustrate individual checks only. BIOS, installation and
whole-build compatibility remain unevaluated.

## Local image workflow

Normal setup uses the included WebPs. For maintenance, install sharp in a
separate tools folder. The original processing used Node 22.13 and sharp
0.35.5 on Windows. The script runs from the repository root.

```powershell
$tools = Join-Path $env:TEMP 'rigworks-image-tools'
npm install --prefix $tools --no-save sharp@0.35.5
$env:NODE_PATH = Join-Path $tools 'node_modules'
node scripts/catalog-images.cjs
```

The default command skips valid files. Missing or damaged files are rebuilt
from the recorded full-size PCPartPicker CDN URL only when both hashes match.
Changed originals, inaccessible URLs or encoder differences require review.
For new imagery, use the following with a verified listing's full image URL.

```powershell
node scripts/catalog-images.cjs --prepare "<full CDN image URL>" 246
```

The command creates a WebP and prints the manifest image object. Review the
product match, cutout and shadow on a dark plate before accepting it. The
threshold controls removal of edge-connected near-white pixels. Lower it
only for reviewed shadows on dark products. The script preserves proportions,
centers the subject within 800 px on a transparent 896 px square, and encodes
at quality 87. Store the returned metadata and matching WebP together.
Remove rejected outputs only after checking no manifest or database row uses
them. The processor allows the current CDN only. Review any new origin first.

Files live at `backend/RigWorks.Api/wwwroot/api/catalog-images/<sha256>.webp`.
Source images stay outside the repository. Some photos show retail packaging,
some are upscaled and some have residual shadows. Dataset attribution does
not establish rights to product photos. Review before public distribution.
