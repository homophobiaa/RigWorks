<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/png/rigworks-lockup-tagline-dark-bg-1024w.png">
    <img alt="RigWorks — Build a rig that works." src="docs/brand/png/rigworks-lockup-tagline-light-bg-1024w.png" width="420">
  </picture>
</p>

#

A modern, interactive PC configurator designed to make building custom computers simple, intuitive, and visually engaging.

## Product goals

- PC component selection and compatibility checking
- Budget tracking and build cost estimation
- Saving, comparing, and sharing custom builds
- Modern, responsive interface with smooth animations

## Project Status

🚧 **In development**

The .NET 10 API supports email registration, cookie sessions, protected catalog
editing and public catalog browsing against SQL Server. A development-only
fictional catalog is available on request. The React + TypeScript + Vite client
currently shows a connection preview. The configurator, compatibility rules,
budgets and saved-build workflow are still planned.

See the [authentication and catalog API handoff](docs/api.md) and
[database and sample data](docs/database.md).

See [local setup and commands](docs/development.md),
[architecture](docs/architecture.md), and [development log](docs/development-log.md).

The shared engineering and design specifications live in `.claude/`.

## Brand assets

- `docs/brand/`: PNG exports of every logo variant and a preview image, for use in documents and presentations.
- `frontend/src/assets/brand/`: the SVG masters (`rigworks-*.svg`) the app imports. Text is already converted to outlines, so no font is needed.
- `frontend/public/`: favicons (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`).

See [`docs/brand/README.md`](docs/brand/README.md) for variants and usage rules. The symbol and display typeface are provisional per `.claude/DESIGN.md`.

---

Developed as a diploma project for **SoftUni Buditel (2026–2027)**.
