# Changelog

All notable changes to Fleuris will be documented in this file.

## [2.0.0] - 2026-12-26

### Added

- Monorepo structure with npm workspaces (`apps/web`, `apps/electron`)
- Root-level `.gitignore`, `.env.example`, and `package.json` shared across both apps
- TypeScript conversion of the web app (previously JavaScript)
- Shared root scripts: `dev`, `dev:web`, `dev:electron`, `build`, `typecheck`
- CI pipeline (`.github/workflows/ci.yml`) that builds both apps on push

### Changed

- Moved `apps/web` (was `fleuris-web`) and `apps/electron` (was `fleuris-app`) under `apps/`
- Extracted common documentation (`README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`) to repo root
- Single canonical `package-lock.json` at repo root

### Deprecated

- None

### Removed

- App-level `.gitignore` files (consolidated into root)
- App-level `package-lock.json` files (consolidated into root)

### Fixed

- Web app source `.js` files renamed to `.ts` with proper type annotations

## [0.2.3] - 2026-12-24

### Added

- Initial Nuxt web app release
- Initial Electron desktop app release
