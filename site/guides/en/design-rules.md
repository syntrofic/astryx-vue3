## Default theme

Syntrofic UI uses Astryx 0.7.17's Neutral theme. Use `--sy-canvas` for the page, `--sy-surface` for ordinary surfaces, and the `--sy-accent` and `--sy-accent-on` pair for primary actions. Neutral's light canvas is `#f1f1f1`, its surface is `#ffffff`, and its accent is `#1b1b1b`. Its dark canvas is `#1b1b1b` and its ordinary surface is `#262626`.

Use `--sy-text` and `--sy-text-muted` for primary and supporting copy. Pair semantic status colors with visible text or meaningful icons. Choose light or dark explicitly or use `data-sy-theme="system"` to follow the device.

## Typography and scale

Neutral uses Figtree and a 14 px base size. Narrow touch screens use a 16 px base. Use `SHeading` for headings and `SText` for body or supporting copy. Buttons and fields share the 28, 32, and 36 px control scale. NativeScript touch layouts use logical pixels.

| Use | Neutral default | Syntrofic token |
| --- | --- | --- |
| Spacing step | 4 px | `--sy-space-1` |
| Content inset | 12 px | `--sy-inset` |
| Button and field radius | 10 px | `--sy-radius-sm` |
| Container, code block, and dialog radius | 12 px | `--sy-radius-md` |
| Page radius | 28 px | `--sy-radius-lg` |

## Interaction and motion

Neutral's fast and medium durations are 125 ms and 300 ms. Its standard curve is `cubic-bezier(.24, 1, .4, 1)`. Use fast motion for hover and press feedback and medium motion for overlays and local layout changes. Honor reduced motion and keep keyboard focus and action feedback visible. Use the shared focus management and scroll lock for overlays.

## In your application

Import `@syntrofic/ui/style.css`. Use `syntrofic component <name> --props` to look up a component or `syntrofic template list` to find a layout. Choose Neutral, Stone, Matcha, Chocolate, Butter, Gothic, or Y2K as the starting theme. Gothic provides a dark appearance.

[Upstream and licenses](/acknowledgements/) · [Port index](/docs/standard-design/)
