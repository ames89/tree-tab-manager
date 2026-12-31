# Tabs Outliner

Chrome extension (Manifest V3) for managing sessions and too many open tabs. The version is set in `package.json`; built with [WXT](https://wxt.dev).

## Setup

Requires Node 22 (see `.nvmrc`).

```sh
npm install   # also runs `wxt prepare`
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Launches Chrome with the extension loaded, reloads it and reopens the main view on change. The dev profile persists in `.wxt/chrome-data` |
| `npm run build` | Production build to `.output/chrome-mv3` |
| `npm run typecheck` | Type-checks allowlisted legacy JS (`tsconfig.checked-js.json`) |
| `npm run check` | `typecheck` + verifies build output (run `build` first) |
| `npm run zip` | Packages the build for the Chrome Web Store |
| `npm run lint` / `npm run lint:fix` | ESLint over the project (`eslint.config.mjs`) |
| `npm run knip` | Reports unused files, exports and dependencies (`knip.ts`) |

First `npm run dev` with a new profile: turn on Developer mode at `chrome://extensions` in the launched Chrome, or the first reload disables the extension. It is remembered after that.

## Load manually

1. `npm run build`
2. Open `chrome://extensions`, enable Developer mode
3. Load unpacked → `.output/chrome-mv3`

The manifest `key` keeps the extension ID stable across loads.

## Install from a release

1. Download `tabs-outliner-<version>-chrome.zip` from GitHub Releases.
2. Unzip it to a folder that will stay put (Chrome loads the extension from there).
3. Open `chrome://extensions`, enable Developer mode, Load unpacked → that folder.

To update: replace the folder's contents with the new zip's and click the extension's reload button. The saved tree stays, because the extension ID does not change.

Releases also attach a signed `.crx` (`scripts/pack-crx.mjs`), but Chrome refuses to install `.crx` files from outside the Web Store, so use the zip.

## Releasing

1. Bump `version` in `package.json` (WXT copies it into the manifest) and push the commit to `main`.
2. `.github/workflows/release.yml` runs on every push to `main`. If no tag `v<version>` exists yet, it runs `npm run build`, `npm run check`, `npm run zip`, signs the `.crx` with the `CRX_PRIVATE_KEY` repository secret, then creates the tag `v<version>` and a GitHub release with the zip and `.crx`. If the tag already exists, it skips the release. Pushing a tag by hand does not trigger it.

`.github/workflows/ci.yml` runs on every push and PR to `main`: `npm run lint`, `npm run knip`, `npm run build`, `npm run check`, and uploads `.output/chrome-mv3/` as a workflow artifact.

## Layout

- `wxt.config.ts` — manifest definition (permissions, commands, OAuth for Google Drive backup)
- `entrypoints/background.ts` — service worker; `importScripts("background_v3.js")`, which loads `background-main.js`
- `entrypoints/material-options.ts` — `@material/web` components for the Options page, built to `material-options.js` and loaded by `public/options.html`
- `public/` — legacy code copied as-is into the build:
  - `activesessionview.*` — main tree view
  - `options.*`, `about.*` — extension pages
  - `tree/`, `libs/` — tree UI and shared helpers
  - `backup/` — Google Drive backup
  - `_locales/` — i18n strings
  - `theme/` — Material Design 3 tokens (`tokens.css`), shared base styles (`base.css`), `@font-face` rules (`fonts.css`)
  - `fonts/` — bundled Roboto Flex and Material Symbols Rounded (no network font loads), with licenses
- `scripts/check-wxt-build.mjs` — build output assertions
- `manifest.legacy.json`, `public/manifest_v2.json` — reference manifests from before WXT (`public/manifest_v2.json` is copied into the build output too)
- `public/test.html`, `public/testView.html` — development test pages, also copied into the build

## Type checking legacy JS

Legacy files are brought under `checkJs` one at a time: add a file to `include` in `tsconfig.checked-js.json`, add JSDoc until `npm run typecheck` passes.

## Testing

No unit tests yet. Run `npm run lint && npm run knip && npm run build && npm run check` (the same steps CI runs), then test manually in Chrome (tree view, save/close commands, options, restore). Debug the background script via the "Service worker" link on `chrome://extensions`.
