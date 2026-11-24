## Semantic colors

Use semantic tokens from the stylesheet for text, surfaces, focus, and status. Astryx Neutral uses a light gray canvas and white surfaces in light appearance. Pair status colors with a label or icon.

## Appearance

Set `data-sy-theme="light"`, `data-sy-theme="dark"`, or `data-sy-theme="system"` on the applicable element. Use `SBrandTheme` to scope Web design settings and `SNativeProvider` to theme a NativeScript-Vue app.

## Overrides

You can customize `--sy-button-radius`, `--sy-radius-field`, and `--sy-radius-code` independently. Theme motion settings can follow the system or request reduced motion in a subtree.

## Try it

Explore the palettes, component states, and typography of the seven [Astryx themes](/themes/). Use the [CLI and MCP guide](/docs/tools/) to manage a project theme and export tokens.

The CLI editor accepts common Astryx token names such as `--color-accent` and `--radius-element` and updates the corresponding Syntrofic theme tokens.
