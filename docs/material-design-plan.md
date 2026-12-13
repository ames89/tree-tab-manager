# Material Design 3 Upgrade Plan

Goal: restyle Tabs Outliner's extension pages to Material Design 3 (M3) **without changing behavior**. Work top-down; tick boxes as you go. One phase = one PR.

## Decisions (do not re-litigate)

- **Approach: M3 design tokens as CSS custom properties + hand-written CSS.** The tree view renders thousands of nodes via string/DOM building in `tree/js/treeview.js`; wrapping each node in web components would hurt performance and require rewriting legacy JS. Style existing markup instead.
- **`@material/web` components are allowed only on the Options page** (low node count, standard form controls), bundled through a WXT unlisted script, because `public/` is copied as-is with no bundler.
- **Everything is bundled locally.** No Google Fonts/CDN links: the extension is `offline_enabled` and MV3 pages should not depend on network.
- **Dark scheme stays the default** (current look). The existing `experimentalLightBackground` option maps to the M3 light scheme.
- **Seed color:** `#3672da` (current primary blue, most-used color in `correlatestyle.css`).
- **Icons:** Material Symbols Rounded, self-hosted variable font, subsetted to the glyphs used.
- **Font:** Roboto Flex (or Roboto), self-hosted woff2.

## Guardrails (apply to every task)

- Do **not** rename or remove element IDs, `data-*` attributes, or class names that JS queries. Before touching a selector, `grep -rn '<name>' public/` and check `tree/js/*.js`, `activesessionview*.js`, `options*.js`, `contextmenu.js`, `modal*.js`.
- Do **not** change JS logic. Allowed JS edits: adding a class name, swapping an icon element/ligature, or reading a token. Anything more → stop and flag in the PR.
- Keep `public/backup/backupview/` working: it links `../../tree/css/correlatestyle.css`. Any new CSS file imported by `correlatestyle.css` must resolve from both locations (use paths relative to the CSS file, not the page).
- Skip `test.html`, `testView.html`, `pathtest/` (dev-only).
- After each task: `npm run build && npm run check`, then load `.output/chrome-mv3` and check the page(s) you touched in **both** dark and light schemes.
- Take before/after screenshots of each touched page and attach them to the PR.

---

## Phase 0 — Baseline

- [x] Branch from `main`: `feat/material-design`.
- [ ] Build, load unpacked, and screenshot every page in its current state (dark + "Experimental light background"): main tree view with windows/tabs/groups/notes/separators expanded, context menu open, edit prompt modal open, each Options tab, About, Help block, backup tree viewer. Save to `docs/screenshots/before/`.
- [x] Inventory hard-coded colors: `grep -ohE '#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)' public/tree/css/*.css public/backup/backupview/stylesheets/*.css | sort | uniq -c | sort -rn > docs/color-inventory.txt`.
- [x] Inventory every `url(...)` image reference in CSS (154 in `correlatestyle.css`, 8 in `options.css`) and list which are icons (→ Material Symbols) vs. decorative backgrounds (→ remove) vs. functional tree tiles (→ CSS borders/keep). Save to `docs/image-inventory.md`.
- [x] Note: `activesessionview.html` loads `view_messaging_interface.js`, which is not in the repo. Confirm whether it 404s in the build; record finding in the PR (do not fix in this plan).
  - **Finding:** `public/activesessionview.html:51` references `view_messaging_interface.js?sdsd`; the file exists neither in the repo nor in `.output/chrome-mv3`, so it 404s on load. No JS in `public/` references any symbol from it.

## Phase 1 — Foundation (tokens, fonts, icons)

- [x] Generate an M3 scheme from seed `#3672da` with Material Theme Builder (export "Web / CSS"). Commit as `public/theme/tokens.css` containing:
  - [x] `:root` = dark scheme `--md-sys-color-*` tokens.
  - [x] `:root.light` (or `body.light`, match whatever `activesessionview.js:977` can set) = light scheme tokens.
  - [x] Typescale tokens (`--md-sys-typescale-{display,headline,title,body,label}-{large,medium,small}-{font,size,line-height,weight}`).
  - [x] Shape tokens (`--md-sys-shape-corner-{none,extra-small,small,medium,large,extra-large,full}`).
  - [x] Elevation tokens (`--md-sys-elevation-level0..5` as box-shadow values) and state-layer opacities (hover .08, focus .10, pressed .10, dragged .16).
  - [x] Motion tokens (`--md-sys-motion-duration-*`, `--md-sys-motion-easing-standard|emphasized`).
- [x] Add app-specific semantic tokens in the same file, mapped to M3 roles, replacing current meaning-bearing colors:
  - [x] `--to-tab-saved`, `--to-tab-open`, `--to-tab-active`, `--to-note-text` (defaults equal to today's `#606060`, `#9CB7D3`, `#ffffff`, `#DAD2B4` re-expressed via M3 roles where close; keep exact values where the meaning matters).
  - [ ] Wire the Options "Override … color" pickers to set these variables instead of inline colors (only if the current code already applies them via a single place; otherwise leave and flag).
    - **Flagged, not done:** `applyCustomUserStyles()` does apply them in one place (`activesessionview.js` ~line 985) but via inline `addRule` colors; switching to variables only works once `correlatestyle.css` consumes `--to-*` (Phase 2c).
- [x] Self-host fonts in `public/fonts/`: Roboto Flex woff2 + Material Symbols Rounded woff2 subset. Add `public/theme/fonts.css` with `@font-face` (`font-display: block` for the icon font to avoid ligature text flashes).
- [x] Add `public/theme/base.css`: body font/colors from tokens, `.material-symbols-rounded` icon class, a reusable `.state-layer` pattern (`::before` overlay using `currentColor` + state opacity), `:focus-visible` outline using `--md-sys-color-primary`.
- [x] Link `fonts.css`, `tokens.css`, `base.css` (in that order) **before** existing stylesheets in `activesessionview.html`, `options.html`, `about.html`, `help.html`, `backup/backupview/view_tree.html` (adjust relative paths).
- [x] Light scheme toggle: make `activesessionview.js` (around line 977) add the `light` class to `<html>` when `experimentalLightBackground` is set — reuse the existing branch, do not add new settings logic. Rename the Options label to "Light theme" (keep the checkbox ID).
- [x] Extend `scripts/check-wxt-build.mjs` to assert `theme/tokens.css`, `theme/base.css`, `theme/fonts.css`, and the font files exist in `.output/chrome-mv3`.
- [x] Verify: pages render unchanged except font; no network requests in DevTools → Network.

## Phase 2 — Main tree view (`activesessionview.html`, `tree/css/correlatestyle.css`)

Migrate `correlatestyle.css` section by section. In each section, replace hard-coded colors/fonts/radii/shadows with tokens; delete rules made dead by the change.

### 2a. Surface & typography
- [x] Body/background → `--md-sys-color-surface`; remove `img/backgrounds/*.png` usage.
- [x] Replace the three font stacks (`Helvetica Neue…`, `Tahoma…`, `arial`) with the typescale tokens: node titles = body-medium, window/group titles = title-small, notes = body-medium italic off, toolbar tooltips handled by native `title` (unchanged).
  - **Partial:** the Tahoma stacks are replaced; the `Helvetica Neue…` and `arial` stacks (messages, toolbar, context menu) are left for 2b, 2d and 2f.
- [x] Scrollbars: thin, `--md-sys-color-outline-variant` thumb, via `scrollbar-color`/`scrollbar-width`.

### 2b. Top app bar (`#mainToolbar`, `.mainToolbarContainer`)
- [x] Style as an M3 small top app bar: `surface-container` background, elevation level0 → level2 when the tree is scrolled (CSS-only via `position: sticky` + scroll-driven animation if supported; otherwise static level2).
- [x] `.actionButton` / `.aboutButton` → M3 standard icon buttons: 40×40 target, 24px icon, `on-surface-variant` color, circular state layer, `:active` pressed state. Remove the `-normal/-hovered/-down` PNG sprite rules.
- [x] Icon mapping (add `::before { content: "<ligature>"; font-family: 'Material Symbols Rounded' }` keyed by existing IDs so no HTML/JS change is needed):

  | Element ID | Symbol |
  | --- | --- |
  | `newWindowActionLink` | `open_in_new` |
  | `newGroupNodeActionLink` | `folder` |
  | `newSeparatorNodeActionLink` | `horizontal_rule` |
  | `newTextNodeActionLink` | `sticky_note_2` |
  | `newGoogleDocNodeActionLink` | `description` |
  | `cloneViewButton` | `content_copy` |
  | `undoScrollButton` | `undo` |
  | `nextOpenWindowButton` | `vertical_align_top` |
  | `savecloseAllWindowsButton` | `save` |
  | `expandAllButton` | `unfold_more` |
  | `undoExpandAllButton` | `unfold_less` |
  | `backupNowButton` | `backup` |
  | `infoButton` | `info` |
  | `helpButton` | `help` |
  | `settingsButton` | `settings` |

- [x] The `<hr/>` divider in the toolbar → M3 vertical divider (`outline-variant`, 1px, 24px tall).
  - **Deviations:** the bar is docked at the bottom (as before), not the top, with static level2 (no scroll-linked elevation). It is full width and wraps in narrow windows; the idle dimming is gone (fails contrast). Draggable `.actionLink` icons use `primary` to stay distinct.
  - **Follow-up:** `helpBlockText.js` still shows the old toolbar artwork ("blue background" buttons).
- [x] Verify drag-from-toolbar (`.actionLink` with `data-fabric`) still creates nodes; drag feedback still visible.

### 2c. Tree nodes
- [x] Node row: 32–36px min height (dense list), `shape-corner-full` or `-small` hover state layer, `on-surface` text.
- [x] Node type styling via tokens: open window = `primary`, saved/closed window = `on-surface-variant`, current tab = `secondary-container` background + `on-secondary-container` text, saved tab = `--to-tab-saved`, note = `tertiary` / `--to-note-text`, separator = `outline-variant` line.
- [x] Selection/focus: `secondary-container` row background; keyboard focus ring via `:focus-visible`.
- [x] Expand/collapse anchors (`node_anchor_*` tiles) → `chevron_right` / `expand_more` symbols with 90° rotation transition (`--md-sys-motion-duration-short4`, emphasized easing). Keep the "protected" variant distinguishable (e.g., `lock` overlay or filled style).
- [x] Tree connector lines (`treetiles/correlatestyle/line_*`, `lineto_*`): replace PNG tiles with CSS borders in `outline-variant`. If geometry breaks, keep PNGs and recolor later — flag in PR, do not rewrite treeview.js.
- [x] Window/tab counters (`winscounter.png`, `tabscounter.png`) → M3 badge (`error` is wrong semantics; use `secondary-container` / `on-secondary-container`, `shape-corner-full`, label-small).
- [x] Favicons: keep 16px, add 4px gap; `nofavicon.png` → `public` symbol in `on-surface-variant`.
- [x] Hovering node menu (`hoveringmenu/*` sprites: close, delete, edit) → small icon buttons (`close`, `delete`, `edit`) on a `surface-container-high` pill with elevation level2.
- [x] Drag-and-drop feedback (`drag_feedback*.png`, `d&d/insert.png`) → 2px `primary` insertion line + circle terminator (M3 drop indicator).
- [x] Highlight for "closed till restart" nodes → `tertiary-container` tint.
  - **Notes:** CSS only. `.currentNode` selection fills the row; the current tab is a `secondary-container` pill on its title. Connectors are background gradients. Custom-mark rows (`.relllineiconstable`, built by `treeview.js`) still use the PNG line tiles, so `treetiles/` cannot be fully deleted in 2g. `--to-tab-saved` (#606060) is below 4.5:1 on the dark surface; revisit in Phase 5.

### 2d. Context menu (`tree/js/contextmenu.js` markup)
- [x] M3 menu: `surface-container` bg, `shape-corner-extra-small`, elevation level2, 48px items → use 32px dense items, label-large text, state layers.
- [x] `.contextMenu-entryShortcuts`, `.shortCutKey`, `.mouseKey` → trailing supporting text in `on-surface-variant`, label-small; keys as outlined chips.
- [x] Disabled entries → 38% opacity per M3.
  - **Notes:** CSS only. The menu has no disabled entries, so no 38% rule was added. Widths grew to 320px (submenus 360px) for label-large text; menus taller than the window now scroll.

### 2e. Modals & prompts (`tree/js/modal.js`, `tree/js/modalprompt.js`)
- [x] `.modal` → M3 basic dialog: `surface-container-high`, `shape-corner-extra-large`, elevation level3, 24px padding, scrim `rgb(0 0 0 / .32)`.
- [x] `.form_input` → M3 outlined text field look (CSS only): `outline` border, `primary` 2px on focus, `shape-corner-extra-small`.
- [x] `.form_btn.btn_ok` → filled button; `.btn_cancell` → text button. Pill shape, label-large, 40px height, state layers.
- [ ] Verify Enter/Escape/tab-order behavior unchanged.
  - **Notes:** CSS only, no JS/markup changes. One shared block in `theme/base.css` (loaded by tree view, Options and backup viewer); the old duplicated blocks in `correlatestyle.css` and `options.css` were removed. `.modal-bg` is also the context menu's click-catcher, so the scrim uses `.modal-bg:has(+ .modal)`. JS sets `.modal` to `display:block` inline, so the action row uses `text-align: end` with inline-block buttons (OK trails Cancel, per M3), not flex.

### 2f. Messages stack (`#mainViewMessagesStack`, `activesessionview_messages.js`)
- [x] Style messages as M3 cards/banners: `surface-container-highest`, `shape-corner-medium`.
- [x] Replace `img/messages/{check_icon,info_icon,close,upgrade}.png` with `check_circle`, `info`, `close`, `upgrade` symbols (CSS `::before` by existing class, or minimal class swap in the message template strings — no logic changes).
  - **Notes:** CSS only, no JS/markup changes. One shared block in `theme/base.css` (tree view stack + Options warnings, which reuse `.mainViewMessage`); the duplicated blocks in `correlatestyle.css` and `options.css` were removed, along with the unused `type='gopro'` / `.goproMessage*` rules. The CSS actually used `info_icon`, `warning_icon` and `close` (`check_icon`/`upgrade` were never referenced), so the icons are `info`, `warning`, `error` and `close`; `warning` and `error` were added to the icon font subset (`docs/icon-font.md`). M3 has no warning role: warning = neutral card + `tertiary` icon, error = `error-container`. Close is a 40px icon button with state layers. `img/messages/*.png` is now unreferenced (delete in 2g).

### 2g. Clean-up
- [x] Delete images no longer referenced anywhere (`grep -rn '<filename>' public/ wxt.config.ts` returns nothing). Keep anything used by `wxt.config.ts` (action icons), `help_block/`, or backup view.
- [x] Remove dead selectors left behind; keep file sectioned with comments.
- [ ] Screenshot after-state (dark + light) to `docs/screenshots/after/`.
  - **Notes:** 142 unreferenced images deleted (including unused duplicates under `backup/backupview/`); `help_block/` kept whole. `treetiles/` stays: `treeview.js` still uses the line tiles. Dead GoPro, `.regularText`, `.anchorcell`/`.rellinestartcell` and `.form_btn_wide_centered` rules removed. `.state-layer` and `.material-symbols-rounded` are unused but kept as utilities for Phases 3–4.

## Phase 3 — Options page (`options.html`, `tree/css/options.css`)

- [x] Add a WXT unlisted script entrypoint (e.g. `entrypoints/material-options.ts`) that imports only the needed `@material/web` components (`md-filled-button`, `md-outlined-button`, `md-text-button`, `md-checkbox`, `md-switch`, `md-outlined-text-field`, `md-tabs`/`md-primary-tab`, `md-divider`) and include its built output in `options.html` via `<script type="module">`. Add `@material/web` to `dependencies`. Confirm CSP allows it (bundle is `'self'`).
- [x] Map `--md-sys-*` tokens from `tokens.css` so components inherit the theme (they read the same variables).
- [x] Tabs: replace the radio-button tab hack (`.tabs_radio`, `.tablabel`) with `md-tabs`. Keep the panel `id`s and switch panels with a ~10-line listener; keep current default tab (`tab-backup`).
- [x] Checkboxes → `md-switch` for on/off preferences (with label row, M3 list-item layout). **Keep every input `id`**; `options.js` reads `.checked` and sets `.onchange` — verify `md-switch` exposes `selected` not `checked`: if so, use `md-checkbox` (which exposes `checked` + `change`) instead of changing `options.js`. Record the choice in the PR.
- [x] Buttons (`authorizeButton`, `exportToFile`, etc.) → `md-filled-button` (primary action per section) / `md-outlined-button` (secondary). Keep IDs.
- [x] Text inputs (`machineLabel`) → `md-outlined-text-field` with label; keep ID; confirm `.value` works with `options.js`.
- [x] Color inputs (`savedTabTextColor` etc.) stay native `<input type="color">`, restyled as 32px circular swatches; remove `position:absolute; left:275px` inline styles in favor of a grid/flex row.
- [x] File input (`viewExportedFile`) → hidden native input triggered by an `md-outlined-button` (keep ID on the native input).
- [x] Section headings `h2` → title-large; group settings into M3 cards (`surface-container-low`, `shape-corner-medium`).
- [x] `options_dialogs.js` dialogs share `tree/js/modal.js` → already covered by 2e; verify visually here.
- [ ] Test every option round-trips: toggle → reload page → value persisted → effect visible in tree view.
  - **Notes:** `entrypoints/material-options.ts` → `material-options.js` (IIFE, ~144 KB), loaded as a classic `<script>` in `<head>`, not `type="module"`: module scripts are deferred, so `options.js` would set `.checked`/`.value` on un-upgraded elements. Loaded first, every element is upgraded before the legacy scripts run. No `eval`/remote URLs in the bundle; `check-wxt-build.mjs` asserts it exists. `@material/web` 2.5.0.
  - **Checkbox choice:** `md-switch` exposes `selected`, not `checked`, so options use `md-checkbox` (`checked` + `change`, `onchange` property works); `options.js` and `options-backup.js` are unchanged.
  - Tab radios → `md-tabs`; the `md-primary-tab`s keep the old radio IDs (`tab-backup`, `tab-general`, `tab4`) and name their panels with `aria-controls`. Non-default panels start `hidden` to avoid a flash.
  - The light theme now also applies to Options (`html.light`, from the same `experimentalLightBackground` flag, live on toggle), set in the entrypoint, not `options.js`.
  - Section cards: Backup tab = Google Drive / Local Backups / Export / Tips; General = "Behavior"; Colors = "Title Colors" + "Appearance" (new headings). Native buttons created by JS (backup rows, warning messages) get a CSS-only M3 text button look.
  - Dead CSS removed: linen background, `#backupNowBtn` (never created on this page), license/buy/benefits rules. `options_dialogs.js` finds neither dialog element in `options.html`, so this page shows no dialogs; nothing to verify.
  - Verified in headless Chrome (CDP `Extensions.loadUnpacked`): every checkbox, color, light theme and machine label is stored → restored after reload → cleared on untoggle; tabs switch; "View Exported Tree…" opens the file chooser. The effect in the tree view was not re-checked here.

## Phase 4 — Secondary pages

- [x] `about.html`: move inline `<style>` into tokens-based CSS; layout as a centered M3 card; links as text buttons. Remove dead social widgets (`g-plusone`, Twitter share — they load nothing under MV3 CSP); confirm with owner in PR description rather than silently deleting if unsure.
  - **Notes:** styles in `tree/css/about.css` (next to `options.css`). One `surface-container-low` card: banner, title/version, Acknowledgements, "Help spread the word". The two links are text buttons (`.text-button` + the `.state-layer` utility) in right-aligned action rows; their inline sentences were reworded to drop the link text. The social widgets (Facebook iframe, `g-plusone`, Twitter) were already inside HTML comments; those comment blocks were deleted. The other commented-out blocks (paid license, support, userecho) are kept. Fixed the markup: `<style>` and `<script>` were outside `<head>`/`<body>`. `about.js` now sets `html.light` from `experimentalLightBackground` (one line, same as `activesessionview.js`).
- [x] Help block (`helpBlockText.js` rendered in tree view, `help.html`): restyle typography/containers via tokens. Screenshots in `img/help_block/*.png` depict old UI — list which are now outdated in a follow-up issue; do not re-shoot in this plan.
  - **Notes:** CSS only (`correlatestyle.css`, "Help block" section); `helpBlockText.js` is unchanged. Card on `surface-container-low`, `shape-corner-large`, body-large text, headline-small/title-medium headings, `primary` links and section toggles, `tertiary` remark bar, `outline-variant` dividers (replacing `border_bg.png`), "Hide" as a filled button, checkbox `accent-color: primary`. `help.html` (the print window) is fixed to `html.light` so printouts use the light scheme. `tree/img/backgrounds/{wavecut,black-Linen}.png` and `img/backgrounds/border_bg.png` became unreferenced and were deleted.
  - **Outdated help images (for the follow-up issue):** old extension UI, to re-shoot: hover menu `preserve_btn_v2`, `delete_btn_v2`, `preserve_btn`, `delete_btn`, `preserve_cuted`, `preserve_cuted2`; toolbar `draged_btn` (text also says "blue background"), `clone_btn`, `closeall_btn`, `separator_btn`, `undoscroll_btn`, `window_up_btn`, `print`, and `img/main_toolbar/about/help-normal.png`; tree anchors `collapse_circle_btn`, `node_anchor_colapsed_protected`, `node_anchor_no_subnodes_protected`; tree pictures `liberate`, `where_to_drag`, `tree_illustration`, `close_vs_preserved`, `dblcklick_illustration`, `separator_cycles`. Chrome's own UI, not affected: `chrome_tab_close`, `chrome_win_close`, `built_in_search`, `tabs_strip_multiselect`. The list was built from file names and the help text; only `liberate` and `where_to_drag` were opened and checked.
- [x] Backup tree viewer (`backup/backupview/view_tree.html`, `stylesheets/view_tree.css`, `profile.css`): link theme files, migrate colors to tokens, confirm it still renders with shared `correlatestyle.css` changes.
  - **Notes:** theme files were already linked (Phase 1). `view_tree.css` was rewritten on tokens: the loading spinner is a `surface-container-high` card (elevation level3, `shape-corner-extra-large`) with circles fading from `primary`; vendor prefixes dropped; it is now centered (`margin-left: -32%` for a 64% width, was -30.5%). The `#revSeekBar` rules were dead (no element in the page or JS) and were removed. `profile.css`, `main.css` and `reg.css` were not linked from anything and were deleted. `view_tree.js` now sets `html.light` (one line, same as `about.js`). Checked in headless Chrome: an exported tree opened via the "user selected file" path renders with the shared `correlatestyle.css` in both schemes, with no exceptions.
  - Screenshots: `docs/screenshots/after/{about,helpblock,backupview,backupview-spinner}-{dark,light}.png`, `helpblock-*-bottom.png`, `help-print.png`.

## Phase 5 — Polish

- [x] CI: `.github/workflows/ci.yml` on `push`/`pull_request` to `main`. Use `actions/checkout@v4` and `actions/setup-node@v4` (`node-version-file: .nvmrc`, `cache: npm`), then `npm ci` (its `postinstall` runs `wxt prepare`), `npm run build` and `npm run check`. Upload `.output/chrome-mv3/` with `actions/upload-artifact@v4` so a PR build can be tested without building it locally.
- [x] Release: `.github/workflows/release.yml` on tags `v*` (with `permissions: contents: write`). Same setup, build and check steps as CI, then:
  - Fail if the tag does not match `package.json` `version` (WXT copies it into the manifest): `test "${GITHUB_REF_NAME#v}" = "$(node -p "require('./package.json').version")"`.
  - `npm run zip` → `.output/tabs-outliner-<version>-chrome.zip`.
  - Publish it with `softprops/action-gh-release@v2` (`files: .output/*-chrome.zip`, `generate_release_notes: true`).
  - Do not ship a `.crx`: Chrome refuses `.crx` files from outside the Web Store, so the zip is the only package people can use. It installs as "Load unpacked"; the manifest `key` keeps the extension ID, so Google Drive OAuth (whose client ID is bound to that ID) still works.
- [x] `README.md`: add an "Install from a release" section: download the zip from GitHub Releases, unzip it to a folder that will stay put, `chrome://extensions` → Developer mode → Load unpacked → that folder. To update: replace the folder's contents and click reload; the saved tree stays, because the ID does not change. Document the release steps too: bump `version` in `package.json`, commit, `git tag vX.Y.Z && git push --tags`.
- [ ] Verify once (needs a GitHub remote; none is configured yet): push a test tag (e.g. `v0.0.0-test` with a matching version on a branch), check that the release has the zip, that it loads unpacked in a clean profile with the same extension ID as the dev build, and that Drive authorization works. Delete the test release and tag afterwards.
- [x] Update `README.md` Layout section with `public/theme/`, `public/fonts/`, and the options entrypoint.

## Definition of done

- [ ] All phases merged; `npm run build && npm run check` green.
- [ ] Manual smoke test passes: save/close commands (all three keyboard commands), restore window/tab, drag-and-drop reorder, create each node type from toolbar, edit node, context menu actions, Clone View, Undo Scroll, Expand All/Undo, Google Drive backup authorize + Backup Now, export/view exported tree, every Options toggle.
- [ ] Before/after screenshots for every page in both schemes are in the PRs.
- [ ] No network requests for fonts/icons; no CSP errors in any page console or the service worker console.
