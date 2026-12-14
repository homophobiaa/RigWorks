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

The manifest contains 492 products across 43 brands and nine categories.
The 57 CPU coolers retain their keys. Case fans include 25 singles and seven
multipacks across seven brands, with a matching local WebP for each listing.
The original NF-A12x25 PWM and NF-A14 PWM keep their external IDs.

### Case fan sources

- Manufacturer pages in each row identify the model, specifications and
  image source. Size is the nominal frame class in mm. Thickness, maximum
  RPM, airflow, static pressure and power describe one fan. Noise is recorded
  in dB(A) for 23 products and sone for six. Three have no comparable
  manufacturer figure. Test conditions vary between vendors.
- Use published power where provided. Otherwise the planning estimate
  multiplies rated fan current by 12 V. ARCTIC A-RGB includes the published
  5 V lighting load. Separate LEDs, hubs and controllers may add power where
  their draw is unavailable. Package counts multiply fan power and quantity,
  while prices apply to each package. Some photos show one unit from a pack.
- Prices use the [23 July 2025 case fan snapshot](https://github.com/docyx/pc-part-dataset/blob/06ffc8eec068db5e8145e012ad2ec11e56a7c969/data/json/case-fan.json)
  by Doc Oliver ([MIT notice](docyx-LICENSE.txt)). Match by model, size,
  colour and pack count. We treat the US snapshot amounts as USD and divide
  by [1.1726 USD per EUR](https://eur-lex.europa.eu/eli/C/2025/3656/oj/eng),
  rounding to cents. These are historical estimates without local VAT or
  shipping adjustments. The date describes the snapshot, not an offer.

### Other catalog sources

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
from the recorded PCPartPicker or manufacturer URL only when both hashes match.
Changed originals, inaccessible URLs or encoder differences require review.
For new imagery, use the following with a verified listing's full image URL.

```powershell
node scripts/catalog-images.cjs --prepare "<full image URL>" 246 CaseFan
```

Pass the exact API category last. The command creates a WebP, prints manifest
metadata and reports mask counts on stderr. It respects substantial existing
transparency. For studio shots it removes border-connected background and
estimates edge opacity using adjacent foreground colour to reduce white spill.
Start at 246. Lower the threshold only for reviewed neutral shadows and
reflections. Pale surfaces can merge with the background.

For `CpuCooler`, `Case` and `CaseFan`, the script checks enclosed regions for
a broad white core, sufficient area relative to perimeter and a distinct
surrounding edge. The fan profile protects the central hub. Other categories
and omitted categories skip interior masking to protect labels and packaging.
No model download is needed. Compare results on graphite (#23272c) and
inspect fine edges, logos and lighting before accepting. Keep the existing
file when unsure.

The final pass keeps the crop fixed. It removes small, detached pale clusters
using eight-way connectivity and checks compact openings in fan corners.
For residual white spill it samples up to two pixels inward and adjusts colour
and opacity only where the edge resembles that surface mixed with white.
Inspect reflective corners and fine leads at higher zoom on a dark plate.

Output uses an 800 px fit on a transparent 896 px square and WebP quality 87.
Store the returned metadata and matching WebP together. Restoration also
tries the previous masks for retained images. Only a pinned hash match is
accepted. Run the normal seed after replacement.
Remove rejected outputs only after checking no manifest or database row uses
them. Review new hosts before extending the processor origin allowlist.

Files live at `backend/RigWorks.Api/wwwroot/api/catalog-images/<sha256>.webp`.
Source images stay outside the repository. Some photos show retail packaging,
some are upscaled and some have residual shadows. Dataset attribution does
not establish rights to product photos. Review before public distribution.
