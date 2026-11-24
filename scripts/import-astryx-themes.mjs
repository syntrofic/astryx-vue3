// Imports the published Astryx theme assets into the Vue and NativeScript port.
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import ts from 'typescript'

const input = process.argv[2]
if (!input) throw new Error('Pass a directory with the unpacked Astryx core and theme-* packages.')
const packages = resolve(input)
const root = new URL('../', import.meta.url)
const names = ['neutral', 'stone', 'matcha', 'chocolate', 'butter', 'gothic', 'y2k']
const version = '0.7.17'
const revision = '00c318190dc79442e184382e1283dbad9561369d'
const notice = `Adapted from Astryx ${version} (${revision}). Copyright (c) Meta Platforms, Inc. MIT license.`

function literalDefaults(source) {
  const ast = ts.createSourceFile('tokens.ts', source, ts.ScriptTarget.Latest)
  const entries = []
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!declaration.name.getText(ast).endsWith('Defaults')) continue
      const value = declaration.initializer
      const object = value && ts.isAsExpression(value) ? value.expression : value
      if (!object || !ts.isObjectLiteralExpression(object)) continue
      for (const property of object.properties) {
        if (ts.isPropertyAssignment(property) && ts.isStringLiteral(property.name) && ts.isStringLiteral(property.initializer)) {
          entries.push([property.name.text, property.initializer.text])
        }
      }
    }
  }
  return Object.fromEntries(entries)
}

const themeSource = join(packages, 'core/src/theme')
const defaults = Object.assign({}, ...await Promise.all([
  'tokens.stylex.ts', 'domainTokens/dataTokens.ts', 'syntax/tokens.ts',
].map(async path => literalDefaults(await readFile(join(themeSource, path), 'utf8')))))
const semanticColors = {
  canvas: 'color-background-body', surface: 'color-background-surface',
  'surface-subtle': 'color-background-card', 'surface-muted': 'color-background-muted',
  'surface-sage': 'color-background-green', 'surface-blue': 'color-background-blue',
  'surface-clay': 'color-background-orange', 'surface-lavender': 'color-background-purple',
  control: 'color-neutral', text: 'color-text-primary', 'text-muted': 'color-text-secondary',
  border: 'color-border', 'border-strong': 'color-border-emphasized',
  accent: 'color-accent', 'accent-on': 'color-on-accent',
  'accent-soft': 'color-accent-muted', 'accent-text': 'color-text-accent', focus: 'color-accent',
  'success-soft': 'color-success-muted', success: 'color-on-success-muted',
  'warning-soft': 'color-warning-muted', warning: 'color-on-warning-muted',
  'danger-soft': 'color-error-muted', danger: 'color-error', 'danger-on': 'color-on-error',
  info: 'color-on-info-muted', 'info-soft': 'color-info-muted', scrim: 'color-overlay',
}
const categorical = {
  sage: 'green', clay: 'orange', blue: 'blue', ochre: 'brown', plum: 'purple',
  teal: 'teal', sand: 'cyan', rose: 'pink', indigo: 'indigo', olive: 'red',
}
const sequential = {
  sage: 'shamrock', clay: 'orange', blue: 'blue', ochre: 'yellow', plum: 'purple',
  teal: 'teal', rose: 'pink', indigo: 'purple', gray: 'gray',
}
for (const [local, upstream] of Object.entries(categorical)) {
  semanticColors['data-categorical-' + local] = 'color-data-categorical-' + upstream
}
semanticColors['data-neutral'] = 'color-data-neutral'
for (const [local, upstream] of Object.entries(sequential)) {
  for (let step = 1; step <= 5; step++) semanticColors[`data-sequential-${local}-${step}`] = `color-data-${upstream}-${step}`
}
const cssVars = source => Object.fromEntries([...source.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value]))
const scopeBody = /\n {2,4}:scope \{\n([\s\S]*?)\n {2,4}\}/g
const syName = token => '--sy-astryx-' + token.slice(2)
const namespace = value => value.replace(/var\((--[\w-]+)/g, (_, name) => 'var(' + syName(name))

async function docsiteTokens(checkout) {
  const source = join(checkout, 'apps/docsite/src')
  const read = async file => ts.createSourceFile(file, await readFile(join(source, file), 'utf8'), ts.ScriptTarget.Latest)
  const declarations = ast => ast.statements.filter(ts.isVariableStatement).flatMap(statement => [...statement.declarationList.declarations])
  const [theme, constants, layout] = await Promise.all(['themes/astryxTheme.ts', 'constants.ts', 'layout.stylex.ts'].map(read))
  const variables = new Map([...declarations(theme), ...declarations(constants)]
    .filter(node => ts.isIdentifier(node.name)).map(node => [node.name.text, node.initializer]))
  const scalar = node => {
    if (!node) return
    if (ts.isStringLiteralLike(node)) return node.text
    if (ts.isIdentifier(node)) return scalar(variables.get(node.text))
  }
  function readObject(node) {
    if (!node || !ts.isObjectLiteralExpression(node)) throw new Error('Expected an Astryx docsite token object.')
    return Object.fromEntries(node.properties.flatMap(property => {
      if (ts.isSpreadAssignment(property) && ts.isIdentifier(property.expression)) {
        return Object.entries(readObject(variables.get(property.expression.text)))
      }
      if (!ts.isPropertyAssignment(property)) return []
      const value = scalar(property.initializer)
      if (value === undefined) throw new Error('Unsupported Astryx docsite token ' + property.name.getText(theme))
      return [[property.name.text, value]]
    }))
  }
  const field = (node, name) => node.properties.find(property => ts.isPropertyAssignment(property) && property.name.text === name)?.initializer
  const settings = variables.get('astryxTheme')?.arguments?.[0]
  const fonts = field(settings, 'typography')
  const font = role => {
    const definition = field(fonts, role)
    // The site ships the same Figtree family locally, without Next's hashed font name.
    return scalar(field(definition, 'family')).replace('var(--font-figtree,Figtree)', 'Figtree') + ', ' + scalar(field(definition, 'fallbacks'))
  }
  const tokens = {
    ...defaults, ...readObject(field(settings, 'tokens')),
    '--font-family-body': font('body'), '--font-family-heading': font('heading'),
  }
  const widths = readObject(declarations(layout).find(node => node.name.text === 'layout')?.initializer?.arguments?.[0])
  const aliases = {
    ...Object.fromEntries(Object.entries(semanticColors).map(([name, token]) => ['--sy-' + name, `var(--sy-astryx-${token})`])),
    '--sy-radius-sm': 'var(--sy-astryx-radius-element)', '--sy-radius-md': 'var(--sy-astryx-radius-container)',
    '--sy-radius-lg': 'var(--sy-astryx-radius-page)', '--sy-radius-pill': 'var(--sy-astryx-radius-full)',
    '--sy-link-text': 'var(--sy-astryx-color-text-accent)',
  }
  const output = {
    ...Object.fromEntries(Object.entries(tokens).map(([name, value]) => [syName(name), namespace(value)])),
    ...aliases,
    '--astryx-brand-blue': 'var(--sy-astryx-color-brand)',
    '--astryx-docsite-accent': 'var(--sy-astryx-color-accent)',
    '--astryx-docsite-body': 'var(--sy-astryx-color-background-body)',
    '--astryx-docsite-surface': 'var(--sy-astryx-color-background-surface)',
    '--astryx-docsite-neutral': 'var(--sy-astryx-color-neutral)',
    '--astryx-content-max-width': widths.contentMaxWidth,
    '--astryx-prose-max-width': widths.proseMaxWidth,
  }
  const declarationsCSS = Object.entries(output).map(([name, value]) => `  ${name}: ${value};`).join('\n')
  await writeFile(new URL('site/astryx-docsite-tokens.css', root),
    `/* ${notice} */\n:root, .astryx-reel-marketing {\n${declarationsCSS}\n}\n`)
}

if (process.argv[3]) {
  await docsiteTokens(resolve(process.argv[3]))
  process.exit(0)
}
const parts = {
  'app-shell': '.sy-app-layout', 'app-shell-header': '.sy-app-layout__navbar',
  'app-shell-sidenav': '.sy-app-layout__pane--sidebar',
  avatar: '.sy-avatar', 'avatar-group-overflow': '.sy-avatar-group__count',
  badge: '.sy-badge', banner: '.sy-banner', 'banner-content': '.sy-banner__inner',
  'bottom-sheet': '.sy-panel-layer[data-side="bottom"] .sy-panel', button: '.sy-button', card: '.sy-card',
  'chat-composer-drawer': '.sy-chat-composer-drawer', 'chat-send-button': '.sy-chat-send-button',
  'clickable-card': '.sy-action-card[data-card-action="activate"]', code: '.sy-inline-code',
  'complex-selector': '.sy-complex-select__trigger', 'context-menu': '.sy-context-menu__panel',
  'date-input': '.sy-date-control', 'date-range-input': '.sy-date-control[data-range]',
  dialog: '.sy-dialog__panel', drawer: '.sy-panel-layer:not([data-side="bottom"]) .sy-panel',
  'dropdown-menu': '.sy-menu', 'field-status': '.sy-input-status', 'file-input': '.sy-file-input',
  'hover-card': '.sy-hover-card__panel', 'input-group-text': '.sy-input-group__text',
  item: '.sy-item', 'layout-content': '.sy-layout-content', 'layout-panel': '.sy-layout-panel',
  'multi-selector': '.sy-select__control[data-multiple]', 'multi-selector-popup': '.sy-select__popup[data-multiple]',
  'number-input': '.sy-stepped-field', popover: '.sy-popover:not([data-bare])',
  'progress-bar': '.sy-measure[role="progressbar"]',
  'progress-bar-fill': '.sy-measure[role="progressbar"] .sy-measure__fill',
  'progress-bar-track': '.sy-measure[role="progressbar"] .sy-measure__track',
  section: '.sy-section', 'segmented-control': '.sy-segment__rail', 'segmented-control-item': '.sy-segment__item',
  'selectable-card': '.sy-action-card[data-card-action="select"]', selector: '.sy-select__control',
  'selector-popup': '.sy-select__popup', 'table-row': '.sy-table__grid > tbody > tr',
  text: '.sy-type', 'text-area': 'textarea.sy-field__control', 'text-input': 'input.sy-field__control',
  tokenizer: '.sy-tokenizer', typeahead: '.sy-base-typeahead__input',
}

const cssPartProperties = /^(?:background(?:-color|-image)?|color|border(?:-color|-style|-width|-radius)?|outline(?:-width|-style|-color|-offset)?|box-shadow|font(?:-size|-family|-weight)?|line-height|letter-spacing|padding(?:-(?:block|inline)(?:-start|-end)?)?|gap|height|min-height)$/
const partTokenAliases = {
  '--astryx-card-padding': ['--sy-card-padding'],
  '--color-text-secondary': ['--sy-text-muted'],
  '--color-text-primary': ['--sy-text'],
  '--color-neutral': ['--sy-control'],
  '--color-border': ['--sy-border'],
  '--color-border-emphasized': ['--sy-border-strong'],
  '--color-background-body': ['--sy-canvas'],
  '--color-background-surface': ['--sy-surface'],
  '--color-background-card': ['--sy-surface-subtle'],
  '--color-info-muted': ['--sy-info-soft'], '--color-on-info-muted': ['--sy-info'],
  '--color-success-muted': ['--sy-success-soft'], '--color-on-success-muted': ['--sy-success'],
  '--color-warning-muted': ['--sy-warning-soft'], '--color-on-warning-muted': ['--sy-warning'],
  '--color-error-muted': ['--sy-danger-soft'],
}

function portPartDeclarations(part, selector, body) {
  const result = []
  for (const [, property, value] of body.matchAll(/^\s*([\w-]+):\s*([^;]+);/gm)) {
    const expression = namespace(value)
    if (property.startsWith('--color-')) result.push([syName(property), expression])
    for (const alias of partTokenAliases[property] ?? []) result.push([alias, expression])
    if (!cssPartProperties.test(property)) continue
    if (part === 'button' && property === 'background-color') {
      result.push([selector.includes(':hover') ? '--sy-preset-button-hover' : '--sy-preset-button-background', expression])
    } else if (part === 'button' && property === 'color') {
      result.push(['--sy-preset-button-color', expression])
    } else if (part === 'badge' && property === 'background-color') {
      result.push(['--sy-badge-bg', expression])
    } else if (part === 'badge' && property === 'color') {
      result.push(['--sy-badge-fg', expression])
    } else if (part === 'text' && property === 'font-family') {
      result.push([property, `var(--sy-font-display, ${expression})`])
    } else if (part === 'segmented-control' && property === 'padding') {
      result.push(['--sy-segment-inset', expression])
    } else if (part === 'segmented-control-item' && property === 'height') {
      result.push(['--sy-segment-item-height', expression])
    } else {
      result.push([property, expression])
    }
  }
  return result.map(([name, value]) => `    ${name}: ${value};`).join('\n')
}

function portPartRules(source, name) {
  const start = source.indexOf(`@scope ([data-astryx-theme="${name}"]) to`, source.indexOf('@layer astryx-theme {'))
  const end = source.indexOf('\n}\n}', start)
  const rules = []
  for (const [, part, modifier, body] of source.slice(start, end).matchAll(/^  \.astryx-([a-z-]+)([^\n{]*) \{\n([\s\S]*?)^  \}/gm)) {
    if (!Object.hasOwn(parts, part) || /,\s*\.astryx-(?!input-group)|[+>]/.test(modifier)) continue
    if (part === 'text' && !/^\[data-type="display-[123]"\]$/.test(modifier.trim())) continue
    const condition = modifier.trim()
      .replaceAll('.astryx-input-group', '.sy-input-group')
      .replaceAll('[data-variant="destructive"]', '[data-variant="danger"]')
      .replace(/\[data-selected="selected"\]/g, '[data-selected]')
      .replace(/\[data-variant="([^"]+)"\]/g, (selector, tone) =>
        part === 'badge' || part.startsWith('progress-bar-') ? `[data-tone="${tone === 'error' ? 'danger' : tone}"]` : selector)
      .replace(/\[data-status="([^"]+)"\]/g, (selector, status) =>
        part === 'banner' ? `[data-tone="${status === 'error' ? 'danger' : status}"]` : selector)
    if (condition.includes('.astryx-')) continue
    const declarations = portPartDeclarations(part, condition, body)
    if (declarations) rules.push(`  ${parts[part]}${condition} {\n${declarations}\n  }`)
  }
  return rules.join('\n\n')
}

const register = { version, revision, presets: {} }
register.tokenAliases = {
  ...Object.fromEntries(Object.entries(semanticColors).reverse().map(([local, upstream]) => ['--' + upstream, '--sy-' + local])),
  '--font-family-body': '--sy-font-body', '--font-family-heading': '--sy-font-heading', '--font-family-code': '--sy-font-code',
  '--radius-element': '--sy-radius-sm', '--radius-container': '--sy-radius-md', '--radius-page': '--sy-radius-lg',
  '--radius-full': '--sy-radius-pill', '--border-width': '--sy-border-width',
  '--size-element-sm': '--sy-control-height-sm', '--size-element-md': '--sy-control-height-md', '--size-element-lg': '--sy-control-height-lg',
  '--shadow-low': '--sy-shadow-low', '--shadow-med': '--sy-shadow-med', '--shadow-high': '--sy-shadow-high',
  ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => ['--spacing-' + (index + 1), '--sy-space-' + (index + 1)])),
}
const output = new URL('src/styles/astryx/', root)
const fontDir = new URL('fonts/', output)
await mkdir(fontDir, { recursive: true })
const fontFaces = new Set()
for (const name of names) {
  const directory = join(packages, 'theme-' + name)
  const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))
  if (manifest.version !== version) throw new Error(`Expected ${name} ${version}.`)
  const source = await readFile(join(directory, 'dist/theme.css'), 'utf8')
  const scopes = [...source.matchAll(scopeBody)]
  const declarations = cssVars(scopes[0][1])
  const tokens = { ...defaults, ...declarations }
  const css = Object.fromEntries(Object.entries(tokens).map(([key, value]) => [syName(key), namespace(value)]))
  function resolveAlias(token, visited = new Set()) {
    if (visited.has(token)) throw new Error(`Circular upstream token ${token} in ${name}.`)
    const value = tokens[token]
    if (!value) throw new Error(`Missing upstream token ${token} in ${name}.`)
    const alias = /^var\((--[\w-]+)\)$/.exec(value)
    if (!alias) return value
    visited.add(token)
    return resolveAlias(alias[1], visited)
  }
  const colors = Object.fromEntries(Object.entries(semanticColors).map(([key, token]) => {
    return [key, resolveAlias('--' + token)]
  }))
  const syntax = Object.fromEntries(Object.entries(tokens).flatMap(([token, value]) =>
    token.startsWith('--color-syntax-') ? [[token.slice(15), namespace(value)]] : []))
  syntax.title = syntax.function
  const partRules = portPartRules(source, name)
  register.presets[name] = { tokens: css, colors, syntax, partRules, appearance: name === 'gothic' ? 'dark-only' : 'both' }

  const faces = await readFile(join(directory, 'fonts.css'), 'utf8')
  for (const [face] of faces.matchAll(/@font-face \{[^}]+\}/g)) fontFaces.add(face)
  for (const file of await readdir(join(directory, 'fonts'))) {
    const dest = file.endsWith('.LICENSE.txt') ? new URL('LICENSES/' + file, root) : new URL(file, fontDir)
    await cp(join(directory, 'fonts', file), dest)
  }

  if (name === 'neutral') {
    const coarse = scopes.map(scope => cssVars(scope[1])).find(vars => vars['--_scaled-font-size-base']?.includes('1rem'))
    const selectors = ':where(:root, [data-sy-theme])'
    const block = values => Object.entries(values).map(([token, value]) => `    ${token}: ${value};`).join('\n')
    const adaptations = Object.fromEntries(Object.entries(coarse ?? {}).map(([token, value]) => [syName(token), namespace(value)]))
    await writeFile(new URL('neutral.css', output), `/* ${notice} */
@layer syntrofic.tokens {
  ${selectors} {
${block(css)}
  }

  @media (width < 1024px) and (pointer: coarse) {
    ${selectors} {
${block(adaptations)}
    }
  }
}
`)
    await writeFile(new URL('neutral-parts.css', output), `/* ${notice} */
@layer syntrofic.components {
  @scope (:root) to ([data-sy-brand]) {
${partRules}
  }
}
`)
  }
}
await writeFile(new URL('fonts.css', output), `/* ${notice} */\n\n${[...fontFaces].join('\n\n')}\n`)
await writeFile(new URL('presets.json', output), JSON.stringify(register, null, 2) + '\n')
