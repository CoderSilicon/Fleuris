# Changelog

All notable changes to Fleuris will be documented in this file.

## [2.0.0] - 2026-12-26

### Added

- Monorepo structure with npm workspaces (`apps/web`, `apps/electron`)
- Root-level `.gitignore`, `.env.example`, and `package.json` shared across both apps
- TypeScript conversion of the web app (previously JavaScript)
- Full root script suite: `dev`, `dev:web`, `dev:electron`, `build`, `build:web`, `build:electron`, `preview:web`, `start:electron`, `generate:web`, `dist:electron`, `dist:win`, `dist:mac`, `dist:linux`, `typecheck`, `typecheck:web`, `typecheck:electron`
- CI pipeline (`.github/workflows/ci.yml`) that typechecks and builds both apps on push
- Release pipeline (`.github/workflows/release.yml`) that builds Windows executables and publishes a GitHub Release on semver tag push
- Electron `postinstall` script that downloads the Electron binary on local installs and skips automatically on Vercel and CI environments

### Changed

- Moved `apps/web` (was `fleuris-web`) and `apps/electron` (was `fleuris-app`) under `apps/`
- Extracted common documentation (`README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`) to repo root
- Single canonical `package-lock.json` at repo root
- Root `postinstall` runs web's `nuxt prepare` only; Electron binary download is handled by the electron workspace's own `postinstall`
- Root scripts use `-w` shorthand for workspace selection to prevent argument bleed-through

### Removed

- App-level `.gitignore` files (consolidated into root)
- App-level `package-lock.json` files (consolidated into root)

### Fixed

- Web app source `.js` files renamed to `.ts` with proper type annotations
- Electron binary missing after fresh install (`Error: Electron uninstall`) — resolved by explicit `postinstall` in `apps/electron/package.json`
- Root `npm run build` previously ran workspaces in parallel with `--workspaces`; now runs web then electron sequentially

## [0.2.3] - 2026-12-24

### Added

- Initial Nuxt web app release
- Initial Electron desktop app release
