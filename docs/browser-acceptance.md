# Browser interaction acceptance

This document describes the real-browser behavioral harness in:

- `scripts/parity/browser-acceptance.mjs` — Chromium/Vite runner and report writer
- `scripts/parity/interaction-scenarios.mjs` — official-semantics scenario definitions
- `scripts/browser-acceptance-smoke.mjs` — smoke-wrapper entry point

The harness is an acceptance layer only. It must not patch Vue components to make a probe pass. A behavioral mismatch is reported as a follow-up component issue.

## What it proves

The runner launches Chromium through Playwright, starts the playground Vite server read-only, mounts real story fixtures in isolated browser pages, sends trusted keyboard/pointer input, and evaluates user-visible outcomes:

- open/closed state and relevant ARIA state;
- focus location, focus restoration, and `:focus-visible` where modality matters;
- committed input values and slider values;
- overlay/menu/dialog visibility;
- media playback state;
- rich-text document markup;
- list filtering results.

Fixture isolation is deliberate. The normal storybook catalog loads every composition for a component family; one unrelated broken module can otherwise mask every behavioral result. The acceptance runner reuses the real `*Stories.ts` fixture and the real `StoryCanvas.vue` renderer, but mounts only the selected fixture through a virtual Vite module. It still executes in the same browser, with the same package sources and global CSS.

## Commands

Use the repository-local Node binary:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"

# Smoke subset: Button, DropdownMenu, BottomSheet, Slider RTL
node scripts/parity/browser-acceptance.mjs --smoke \
  --output /tmp/syntrofic-browser-acceptance-smoke

# Full registered matrix
node scripts/parity/browser-acceptance.mjs \
  --output /tmp/syntrofic-browser-acceptance-full

# Selected scenarios (exact ids or unique substrings, comma-separated)
node scripts/parity/browser-acceptance.mjs \
  --scenario slider,dropdown-menu \
  --output /tmp/syntrofic-browser-acceptance-selected

# List ids
node scripts/parity/browser-acceptance.mjs --list
```

No dependency installation is required beyond the existing root `node_modules` and the Playwright Chromium browser cache. If Chromium or the Playwright package is unavailable, scenarios are reported as `SKIP` rather than silently passing.

## Reports

Each run writes:

- `browser-acceptance.json` — machine-readable `syntrofic.browser-acceptance/v1` report;
- `browser-acceptance.md` — human-readable summary and matrix table;
- `<scenario-id>.png` — full-page screenshot for failing scenarios, when capture is possible.

Scenario statuses:

- `pass`: every executable assertion in the scenario passed;
- `fail`: at least one user-visible official-semantics assertion failed, the fixture did not render, or a module error blocked the interaction;
- `skip`: the host environment could not supply a required capability (for example missing Chromium or unavailable external sample media).

The process exits `1` if any executed scenario fails. It exits `0` for an all-pass or environment-skip report so automation can still consume the JSON artifact.

## Registered coverage matrix

| Area | Scenario id | Current evidence |
|---|---|---|
| Button press / focus-visible / keyboard | `button.keyboard-pointer-activation` | Tab reachability, `:focus-visible`, Enter, Space, pointer click |
| DropdownMenu open/close/Escape/arrows/typeahead | `dropdown-menu.keyboard-typeahead-escape` | Enter open, first-item focus, arrow movement, printable typeahead, Escape close, opener focus restore, pointer modality |
| BottomSheet open/close/Escape/focus/swipe | `bottom-sheet.escape-focus-drag-dismiss` | click open, focus containment, Escape close, Done close, opener focus restore, fast downward grab-handle drag |
| Lightbox open/zoom/pan/close/focus restore | `lightbox.keyboard-zoom-pan-close` | open, counter paging, `+`/`0` keyboard zoom, zoomed pointer pan, Escape close, focus restore |
| TextInput input/clear/keyboard | `text-input.clear-and-keyboard-editing` | typing, clear button, select-all + Backspace |
| NumberInput input/clear/keyboard | `number-input.steppers-clear-keyboard` | ArrowUp/ArrowDown stepping, typed input, clear |
| DateInput input/clear/keyboard | `date-input.clear-calendar-keyboard` | date clear, calendar open, Escape close/focus continuity |
| Slider keyboard/pointer/RTL | `slider.keyboard-and-rtl-direction`, `slider.mouse-drag-ltr` | RTL ArrowLeft/ArrowRight reversal, Home/End, pointer drag |
| PowerSearch token edit/delete/focus | `power-search.token-edit-delete-focus` | token editor opens, Escape behavior, remove control, focus remains operable |
| MediaPlayer playback/RTL keyboard | `media-player.playback-rtl-keyboard` | play/pause toggles media state, timeline keyboard direction on RTL page |
| RichText toolbar/link prompt | `rich-text.toolbar-bold-link-prompt` | Bold toggle affects typed markup, Link prompt focus/submission |
| TransferList search filtering | `transfer-list.search-filtering` | narrow query filters rows and clearing restores them |

## Official-semantics sources

Assertions are derived from the pinned official repository and encoded in `interaction-scenarios.mjs` beside each scenario. Important sources include:

- `packages/core/src/Button/__tests__/Button.a11y.chromium.spec.ts`;
- `internal/a11y-spec/src/patterns/menu-button.ts` and `menu.ts` (APG menu/menu-button behavior);
- `packages/core/src/DropdownMenu/__tests__/DropdownMenuFocusReturn.a11y.browser.spec.ts`;
- `packages/core/src/BottomSheet/__tests__/BottomSheetFocusReturn.a11y.browser.spec.ts` and `BottomSheetDetent.interaction.browser.spec.ts`;
- `packages/core/src/Lightbox/LightboxKeyboard.a11y.browser.spec.ts` and `LightboxZoom.interaction.browser.spec.ts`;
- `packages/core/src/Slider/Slider.tsx` keyboard-direction rule and `Slider*.interaction.browser.spec.ts`;
- `packages/richtext/src/__tests__/RichTextEditorToolbar.a11y.chromium.spec.ts`;
- lab component behavior represented by the ported MediaPlayer and TransferList fixtures, because `@astryxdesign/lab` is not present in `.reference/node_modules` for live React comparison.

The harness deliberately does not treat Vue-only enhancements as requirements. Where official behavior is stronger than a ported assertion, the stronger behavior belongs in a follow-up scenario or a component fix, not in a local rewrite of the acceptance criterion.

## Limits and non-automatable remainder

The current harness uses Chromium only. It does not claim WebKit/Firefox parity, screen-reader output, native mobile Safari rubber-band physics, pinch-zoom physics, or precise compositor/frame performance. Those remain covered by the official upstream browser lanes or require a separate device/browser matrix.

Pointer swipes are trusted mouse drags unless a scenario declares a touch/mobile context. They prove gesture handling at the browser input level, but not every OS-level touch behavior. Media playback depends on network access to the CC0 sample media and Chromium codec support; media infrastructure failures are `SKIP`, while control/focus/keyboard defects are `FAIL`.
