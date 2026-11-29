# Vue replacement pilot: gallery-weixin admin

This pilot proves whether the Vue 3 port of Astryx 0.7.17 (`@syntrofic/core`) can replace `@astryxdesign/core` in a production-style application without changing product behavior.

It compares two implementations of the same Chinese class-album operations console:

- `admin-react/` — a byte-identical copy of `gallery-weixin/admin/src/{main.tsx,http.ts,styles.css}`, still using `@astryxdesign/core` 0.7.17.
- `admin-vue/` — a flow-by-flow Vue replication using `@syntrofic/core` and `@syntrofic/theme-neutral`.
- `mock/` — a deterministic mutable mock of the gallery admin backend contract. Photo responses are real `image/webp` fixtures.
- `compare.mjs` — a Playwright comparison runner that boots isolated backends and apps, performs the same operator journey in both, and writes visual/semantic artifacts.

The pilot applications do not patch library behavior. The React copy is a control application; it is not a port or rewrite. Library packaging findings from this pilot were fixed in `packages/`; the current pilot consumes those library entry points directly.

## Current result

Final verification was repeated in both light and dark color schemes, both against Vite development servers and against production bundles served by `vite preview`:

| Check | Dev light | Dev dark | Preview light | Preview dark |
| --- | ---: | ---: | ---: | ---: |
| Operator journey steps | 41 | 41 | 41 | 41 |
| Step execution errors | 0 | 0 | 0 | 0 |
| Visible-text mismatches | 0 | 0 | 0 | 0 |
| Semantic-extract mismatches | 0 | 0 | 0 | 0 |
| A11y-tree mismatches | 0 | 0 | 0 | 0 |
| Hidden live-region mismatches | 0 | 0 | 0 | 0 |
| Steps with any pixel difference | 7 | 7 | 7 | 7 |
| Steps with more than 0.5% differing pixels | 0 | 0 | 0 | 0 |
| Final backend state identical | yes | yes | yes | yes |
| Unexpected console errors | 0 | 0 | 0 | 0 |

Thirty-four of 41 captured states are pixel-identical in every color scheme and serving mode. The largest visual delta is the user-detail quota text raster: 169 of 1,440,000 pixels in light mode (0.012%) and 163 pixels in dark mode (0.011%), with smaller attenuated counts inside dimmed dialogs. The per-step counts are exactly reproducible across development and production-preview runs, because the cause is deterministic DOM structure, not random raster noise (see bucket (c)). No difference indicates a layout, text, control-state, or flow difference. Supplying the real built neutral theme also made the earlier Banner error-icon and Lightbox close-glyph raster differences disappear: those controls now use the same lucide icon geometry as the React theme.

Both applications typecheck and build successfully.

## Directory map

```text
pilot/
  admin-react/          React control app copied byte-for-byte from gallery-weixin/admin
  admin-vue/            Vue replication of the same product flows
  mock/
    fixtures.mjs        deterministic users, albums, groups, photos, tasks, reports
    server.mjs          dependency-free mutable backend mock
    photo-images/       generated WebP images served at /photos/{id}/image
  scripts/
    ensure-links.mjs    dependency symlink setup; no package install required
    generate-photo-images.mjs
  compare.mjs           end-to-end comparison runner
  results/              generated logs/artifacts; intentionally gitignored
```

## Prerequisites

The repository root dependencies must already be installed, and `gallery-weixin/node_modules` must still contain the original React application's dependencies. Do not run `pnpm install` or add dependencies for this pilot.

The Vue pilot intentionally consumes the library's production package surface in `vite build` (`development` export conditions use sources only in dev servers). Build those library artifacts once after changing core or theme sources:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
(cd packages/core && pnpm build)
node packages/theme-neutral/build.mjs
```

Node is not necessarily on `PATH` in this workspace. Either export the repository-local Node first:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
```

or replace every `node` below with `.tools/node/bin/node` when running from the repository root.

Create the local package links:

```bash
node pilot/scripts/ensure-links.mjs
```

This links:

- React control dependencies from `gallery-weixin/node_modules` into `pilot/admin-react/node_modules`.
- The workspace Vue packages `packages/core` and `packages/theme-neutral` into `pilot/admin-vue/node_modules`.
- React type packages needed only for TypeScript checking.

## Run the automated comparison

From the repository root:

```bash
node pilot/compare.mjs
node pilot/compare.mjs --scheme=dark
```

For production bundles served through `vite preview`:

```bash
node pilot/compare.mjs --preview
node pilot/compare.mjs --preview --scheme=dark
```

The runner is self-contained. For each invocation it starts:

- React mock backend: `127.0.0.1:49301`
- Vue mock backend: `127.0.0.1:49302`
- React Vite app: `127.0.0.1:5337`
- Vue Vite app: `127.0.0.1:5338`

The two backends are independent but start from identical deterministic fixtures. Every write operation is performed in both applications in the same order, so their final mutable states must be identical.

Output locations:

- Development light: `pilot/results/comparison/`
- Development dark: `pilot/results/comparison-dark/`
- Production-preview light: `pilot/results/comparison-preview/`
- Production-preview dark: `pilot/results/comparison-preview-dark/`
- Machine report: `report.json`
- Human summary: `report.md`
- Per-step artifacts in `artifacts/`:
  - `NN-step-react.png` / `NN-step-vue.png`
  - `NN-step-diff.png` with changed pixels highlighted red
  - visible text, raw `innerText`, a11y snapshot, and semantic extract for each side
  - final backend state JSON

Use `--out=<name>` to write to a different `pilot/results/<name>` directory.

## Flows covered by the 41-step journey

The comparison covers the actual operator workflows, not only static rendering:

1. Initial unauthenticated session probe and login screen.
2. Wrong-password failure and Banner error.
3. Successful password login.
4. Overview metric rendering.
5. Upload pause dialog open, cancel, confirm, and restore.
6. User list rendering and pagination forward/backward.
7. User detail with status, quota text, nested group/album tables, and photo grid.
8. Photo Lightbox open and Escape close.
9. Photo take-down confirmation and state refresh.
10. User disable and enable confirmations.
11. Return-to-list navigation.
12. Album list and album detail.
13. Album temporary close and reactivation.
14. Group list and group detail with contained albums.
15. Moderation queue cards and moderation photo Lightbox.
16. Moderation approve and reject confirmations.
17. Report list and report resolution.
18. Cross-navigation from a report target into album detail.
19. Report-target album activation.
20. Audit-log table after the mutation sequence.
21. Logout and return to the login screen.

Each state is compared through visible text, control/badge/heading/image/table extraction, layout rectangles, accessibility snapshot, screenshot pixels, console output, and final backend state.

## Manual development servers

The comparison runner normally makes manual startup unnecessary. To inspect the apps manually, use separate mock backends and Vite processes:

```bash
node pilot/mock/server.mjs --port 49101
node pilot/mock/server.mjs --port 49102
```

In separate shells:

```bash
cd pilot/admin-react
PILOT_PROXY_TARGET=http://127.0.0.1:49101 ../../.tools/node/bin/node ../../node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5317
```

```bash
cd pilot/admin-vue
PILOT_PROXY_TARGET=http://127.0.0.1:49102 ../../.tools/node/bin/node ../../node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5318
```

The mock password is `admin-password`.

Useful mock-only endpoints:

- `POST /__reset` with `{"profile":"full"}` or `{"profile":"empty"}`
- `GET /__state`

These endpoints are test infrastructure, not part of the real backend contract.

## Typecheck and production builds

```bash
cd pilot/admin-react
../../.tools/node/bin/node ../../node_modules/typescript/bin/tsc --noEmit
../../.tools/node/bin/node ../../node_modules/vite/bin/vite.js build
```

```bash
cd pilot/admin-vue
../../.tools/node/bin/node ../../node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p tsconfig.json
../../.tools/node/bin/node ../../node_modules/vite/bin/vite.js build
```

The most recent run of all four commands passed.

## Difference classification

### Bucket (a): pilot replication gaps — empty

No remaining pilot replication gaps are known.

One small fidelity gap was found and fixed during iteration: the Vue photo preview buttons initially carried an explicit `type="button"` while the React original omitted the attribute. It had no behavioral effect because the buttons are outside a form, but the DOM fidelity difference was removed.

At the final checkpoint:

- Every flow step succeeds in both applications.
- Visible text is identical in every captured state.
- Extracted controls, headings, badges, images, tables, layout rectangles, and dialog counts are identical in every captured state.
- Final mutable backend state is byte-identical after normalizing random session token values.
- Console output is equivalent. The only two entries on each side are expected browser logs for the initial 401 session probe and the deliberate wrong-password 401.

### Bucket (b): genuine component/port differences — report or library follow-up

Do not mask runtime component differences in pilot product code. The earlier application-build cascade shim has been removed; the pilot now consumes the fixed library package surface directly.

1. **Live-region differences at the login screen and near announcement clear boundaries: root-caused as upstream's own first-render race plus a harness extraction artifact, not a port divergence (closed).**

   Instrumented investigation (MutationObserver probes logging every live-region creation, write, and clear with timestamps, on both apps) established the complete mechanism:

   - Both libraries implement the same `useAnnounceRenderedText` `skipFirstRender` contract: a first-render announcement is silent while `document.readyState` is not `complete`, because the element is part of the page the person arrived at. The Vue port reproduces this contract line-for-line (`packages/core/src/composables/useAnnounceRenderedText.ts`).
   - Whether the connecting spinner (`正在连接`) is announced at all depends on whether the application's first render commits before or after the document `load` event. This is **not a symmetric race**: Vue's `app.mount()` is synchronous inside the entry module, and module scripts always complete before `load`, so the Vue app is deterministically silent — exactly what the upstream contract intends. React's `createRoot().render()` schedules the initial commit asynchronously, and in this environment the commit consistently lands after `load` (6/6 probe trials), so upstream's own `readyState` heuristic misclassifies the spinner as post-load content and announces it. The same React upstream code can fall on either side of this race depending on machine speed, caching, and build mode; it is not stable product behavior.
   - When the announcement fires, the body-level polite+assertive channel pair is created and the text sits in the polite region for the shared 2-second clear delay. Both libraries write and clear on the same schedule — probe timelines: React writes `正在加载总览` at t=475ms after navigation and clears it at t=2458ms; Vue writes at t=486ms and clears at t=2478ms. Once any post-load announcement fires, both apps have identical topology: **all 39 post-login states match exactly**.
   - The wrong-password error is never announced in either application: the app's `<Banner status="error">` carries no live-region role by upstream design (the caller does not pass `role="alert"`), so step 02 adds no live-region content on either side.

   Two measurement artifacts followed from this, both fixed in the harness rather than in product code:

   - **First-render transient.** At the login-screen capture, the React control's region could still carry the transient `正在连接` text (or the just-cleared empty pair) while the Vue side had nothing. The capture now waits for all live-region text to clear (a no-op when nothing was announced) before measuring, so the comparison reflects the stable state rather than the race outcome.
   - **Sequential-extraction straddle.** The harness used to extract React first and Vue a few hundred milliseconds later. Because both apps write and clear announcements at essentially the same instant, the 2-second clear boundary could fall inside that extraction skew: one side measured just before the clear, the other just after. This produced phantom one-sided text diffs that moved between steps across runs (`正在加载总览` at upload-dialog-cancel in one run, `暂无照片` at report-target-activated in another) and could even split the aria snapshot from the live-region extract of the same step. Extraction now runs concurrently for both applications, so both sides are measured at the same instant and fall on the same side of the boundary.

   What remains is informational only: at the two login states the React control retains the extra **empty** visually hidden `role="status"` / `role="alert"` pair that its racy first-render announcement created. An empty visually hidden live region is inert — it exposes no content and announces nothing. The comparison strips bare `- status` / `- alert` / `- log` leaf lines from the compared aria snapshots, compares only regions that carry text, and reports the raw empty-region topology as the informational field `liveRegionTopologyDiff` (surfaced in `report.md` so the normalization is transparent). In all four matrices this informational difference appears only at `01-login-screen` and `02-login-invalid`; every post-login state has identical topology including identical in-button loading regions.

2. **Production CSS packaging/cascade-layer integration is now library-owned.**

   The earlier failure is closed in the library rather than in the pilot. `@syntrofic/core` uses conditional package exports: Vite development servers may use source modules, while production builds resolve compiled `dist` component modules that do not emit code-split SFC stylesheets. The packaged `dist/core.css` is a complete `astryx-base` stylesheet: it opens with `@layer reset, astryx-base, astryx-theme;` and includes the base token registrations/declarations before the component rules. The Vue app uses the same canonical stylesheet sequence as the React control (`reset.css` → `astryx.css` → theme CSS). Its production HTML now links exactly one stylesheet, whose emitted layer order is reset → astryx-base → astryx-theme; there is no `cascadeLayerOrder` plugin in `admin-vue/vite.config.ts`.

No other runtime behavioral divergence was observed in the tested operator journey.

### Bucket (c): cosmetic noise / minor component raster differences

These differences do not affect layout, copy, state, or task completion:

1. **Text rasterization in the user-detail quota line: root-caused as framework-inherent DOM text-node segmentation, not a component or replication difference.** The diff pixels on the seven affected steps all sit inside a single 129×14 px strip (x 385–513, y 141–154) covering parts of the `容量 1.70 GB / 2.00 GB · 最后活动 2025/11/28 …` line — the only line in the journey that mixes several inline interpolations and CJK/Latin scripts inside one text element. Live DOM inspection shows the cause:

   - React JSX preserves one text node per expression chunk: the line is six sibling text nodes (`容量 `, `1.70 GB`, ` / `, `2.00 GB`, ` · 最后活动 `, `2025/11/28 …`).
   - Vue's template compiler concatenates contiguous static text and interpolations into a single text vnode: the line is one merged text node with identical characters.

   Chromium shapes and measures the same string slightly differently depending on that segmentation. A controlled experiment (same browser, same computed styles, same text, only the node segmentation varied) reproduces it exactly: glyph positions diverge by 0.015–0.031 px and the total width by 0.031–0.047 px (measured live: 348.203 px in React vs 348.156 px in Vue). The raster consequence is pure anti-alias edge redistribution on a few Latin glyphs (`G`, `0`, `5/`): the delta pattern is positive on the left edge of strokes and negative on the right — a sub-pixel horizontal-shift signature far below one pixel. CJK glyphs are pixel-identical. Same fonts (no web font is even loaded on either side — both render the same system fallback chain), same computed styles, same bounding boxes (x 260, y 137, height 20 in both), same visible text.

   This is not fixable in application or library code: Vue templates cannot emit per-expression sibling text nodes — the merging is how the framework compiles templates — and forcing render functions to imitate React's node segmentation would be a fidelity regression, not a fix. It affects only this line because every other dynamic value in the journey renders inside its own element (table cells, badges), where no mixed inline interpolation exists. The count is deterministic across runs and serving modes: 169 light / 163 dark pixels on user-detail states, attenuated to 149/80 inside dimmed modal states because the scrim lowers contrast below the diff threshold for some edge pixels. The Banner error icon and Lightbox close glyph are pixel-identical because the real built neutral theme supplies the same lucide geometry on both sides.

All other captured states are pixel-identical.

## Vue theme integration

The pilot now consumes the same public theme surface shape as the React control:

- `admin-vue/src/App.vue` imports `neutralTheme` from `@syntrofic/theme-neutral/built` and passes it directly to `<Theme>`.
- The Vue built descriptor is data-only and Vue-compatible: it carries the upstream tokens/component overrides plus an IconGlyph registry equivalent to the upstream lucide React registry.
- `@syntrofic/theme-neutral` is versioned `0.7.17`, non-private, and exposes `./built`, `./theme.css`, and `./fonts.css` through publication exports.
- The neutral package's built declaration carries the upstream Badge `gray` and ProgressBar `disabled` variant augmentations. The app-local `syntrofic-neutral.d.ts` compatibility declaration has been removed, and the Vue pilot typecheck passes without it.

## Mock fidelity and remaining test limits

The mock implements the admin routes consumed by the original application, including cookie login/logout, overview stats, 50-row pagination, detail endpoints, upload setting, collection close/activate, user disable/enable, photo take-down, moderation approve/reject, report resolve, audit logs, and real `image/webp` photo responses.

Regenerate the photo fixtures if needed:

```bash
node pilot/scripts/generate-photo-images.mjs
```

Remaining limitations of the pilot evidence:

- The primary comparison uses a desktop viewport of 1440×1000. Narrow/mobile responsive behavior is not yet part of the matrix.
- Lightbox open/Escape close is tested; drag/pan/pinch zoom gestures are not deeply tested.
- Backend failures are represented by the unauthenticated/wrong-password paths. The comparison does not yet inject 429, 500, malformed JSON, or network interruptions.
- The mock is contract-compatible for the consumed surface but is not a complete implementation of the real WeChat-backed production service.
- The automated matrix uses a production-like `vite preview` build as well as development servers, but it does not test a CDN deployment, HTTP/2 asset coalescing, or service-worker caching.

These are test-scope limitations, not known application replication gaps.
