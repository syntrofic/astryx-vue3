# On-demand CSS (`@syntrofic/core/css/*`)

`@syntrofic/core/styles.css` (= `astryx.css`, `dist/core.css`) is one ~700 KB
stylesheet holding every component. It keeps working unchanged. Next to it, the
core build now also emits one stylesheet per entry point:

| Import | Contents |
| --- | --- |
| `@syntrofic/core/css/base.css` | `@layer reset, astryx-base, astryx-theme;` plus the base token defaults and `@property` registrations (the head of core.css) |
| `@syntrofic/core/css/<Component>.css` | Styles of everything `@syntrofic/core/<Component>` imports, statically or lazily (e.g. `DropdownMenu.css` includes its bottom-sheet presentation) |
| `@syntrofic/core/css/<Dir>/<module>.css` | Styles for the other public subpaths that ship CSS (e.g. `NavItem/navItemStyles.stylex.css`) |

Usage, instead of the full stylesheet:

```ts
import '@syntrofic/core/reset.css';          // optional, as before
import '@syntrofic/core/css/base.css';
import '@syntrofic/core/css/Button.css';
import '@syntrofic/core/css/DropdownMenu.css';
import '@syntrofic/theme-neutral/theme.css';
```

## Guarantees

- Every rule in a per-component file exists in core.css, and every core.css
  rule appears in at least one per-component file or base.css. The build checks
  this (`scripts/css/verify-per-component-css.mjs`, run by `pnpm --filter
  @syntrofic/core build`); it compares parsed rules (at-rule context, selector,
  declarations), so minifier rule-merging does not matter.
- Files are minified with the same lightningcss targets as core.css (Vite 8's
  default `baseline-widely-available` target) and the same feature excludes.
- Each file starts with the layer-order statement, so import order between
  files cannot reorder `reset` / `astryx-base` / `astryx-theme`.
- Within a file, module styles follow ES-module evaluation order, which is the
  order core.css uses.

## Trade-offs

- Shared helpers (focus outline, interaction overlay, Layer, Text, Icon) are
  repeated in every file that needs them. A small component is ~10 KB; Button
  is ~89 KB because it pulls in Tooltip/Layer/Spinner; Markdown ~430 KB. Two or
  three per-component files already approach a meaningful share of core.css,
  so on-demand imports pay off for apps that use a handful of simple
  components. Apps that use many components should keep `styles.css`.
- Duplicated rules are identical, so importing several files is correct; the
  browser just parses some rules more than once.
- Mixing `styles.css` with per-component files is harmless but pointless.

## Possible next step

Split shared helper modules into their own files (`css/shared/*.css`) and
have per-component files reference them via `@import`, or ship a Vite/unplugin
resolver that adds the right `css/<Name>.css` imports automatically. Both need
a decision on the public file layout, so they are not done yet.
