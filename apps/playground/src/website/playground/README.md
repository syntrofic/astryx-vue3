# Playground (interactive) — Vue replication of the upstream docsite playground

Replication of `apps/docsite/src/app/playground/` from the pinned upstream
(`astryx-pinned-0b48882`). The shell UX mirrors upstream; the compilation
target is the **one deliberate divergence**: upstream compiles React TSX
against `@astryxdesign/core`, this replication compiles **Vue SFCs** against
`@syntrofic/core` in the browser.

## Architecture

| Piece | File | Mirrors |
|---|---|---|
| Shell page | `../pages/PlaygroundPage.vue` | `PlaygroundClient.tsx` |
| Trust protocol | `previewChannel.ts` | `previewChannel.ts` (ported) |
| Frame lifecycle | `usePreviewFrame.ts` | `usePreviewFrame.tsx` |
| Preview document | `preview/` + `playground-preview.html`; canonical `/playground/preview` in production | the preview route |
| SFC compile+evaluate | `vueRunner.ts`, `previewScope.ts` | `runner.ts` (target diverges) |
| Share URLs | `compress.ts` | `lib/compress.ts` (fflate, byte-compatible; lz-string legacy decode intentionally omitted) |
| Editor | `MonacoEditor.vue`, `monacoSetup.ts` | Monaco 0.55.1, self-hosted workers via vite `?worker`, github-light/dark themes vendored verbatim in `codeEditorThemes/` |
| Theme seeds | `previewThemes.ts` | `previewThemes.ts` — six upstream themes; `chocolate` deliberately excluded |
| Theme editor data | `themeEditor.ts` | `themePresets.ts` + `themeEditorConstants.ts` |

## Trust protocol (as upstream)

Random nonce in the iframe URL fragment → preview posts `astryx-preview-hello`
→ shell validates window+nonce (once only) → transfers a MessageChannel port
in `astryx-preview-connect` → all traffic over the port. A second iframe `load`
means the previewed code navigated away: port+nonce discarded, fresh iframe
generation issued. 30s startup timeout surfaces a terminal error with Rebuild.
The iframe is `sandbox="allow-scripts"` everywhere (dev adds `allow-same-origin`
so vite dev assets resolve).

Path adaptation: development navigates the frame to the live Vite input
`/playground-preview.html`; production uses upstream's canonical
`/playground/preview`, emitted by the build as `dist/playground/preview/index.html`.
The dev server also answers `/playground/preview` for machine/route-contract
clients. Exact endpoint semantics and static-host limitations live in
`../ARCHITECTURE-NOTES.md`.

## Verified behavior (`apps/playground/scripts/playground-smoke.mjs`, 17/17)

End-to-end SFC compile+render, theme switching, template seeding (58 entries),
share-URL hash writes, error banner with real compiler messages + Rebuild,
recovery, phone viewport (402px), panel resize with
`astryx-playground-left-width` autosave (440 default, 340–760 clamp),
export popover, theme editor presets + token rows.

## Documented gaps / v2 remainders

1. **Crosshair targeting + in-preview property editor**: the message types
   (`targeting-enable/disable`, `preview-edit-code`) are wired end-to-end but
   the overlay UI is not built. The toolbar toggle is omitted.
2. **Editor language intelligence**: upstream registers TypeScript typedefs
   for `@astryxdesign/core` and formats with Prettier. This replication
   highlights Vue SFCs with Monaco's HTML mode (embedded script/style blocks
   highlight correctly); a Vue grammar + type-acquisition pipeline is v2.
   The Format button invokes Monaco's built-in HTML formatter.
3. **Theme editor depth**: Base Styles edits tokens live (spacing presets +
   color/typography token inputs, applied via `preview-theme` customTokens).
   The Components tab is a documented placeholder (no per-component slots UI);
   Advanced shows the resolved `defineTheme` input. `generateThemeCode` export
   works.
4. **Phone viewport height**: exactly 402px wide; height is 874px capped to
   the stage (`max-height: 100%`) rather than scaling.
5. **Multi-file templates**: `preview-code` carries a `files` map through the
   pipeline (virtual FS in `vueRunner`), but no multi-file templates ship in
   the registry yet.
6. **lz-string legacy share URLs** are intentionally unsupported (no legacy
   URLs exist for this product).
7. Chrome controls (menus, segmented control, status dot) are token-styled
   native elements rather than core `DropdownMenu`/`SegmentedControl`
   components — visual parity is approximate, behavior parity is complete.
