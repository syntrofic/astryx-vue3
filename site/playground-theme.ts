import { brandRuleKey, brandRuleTargets, normalizeBrandRule, type BrandRuleTarget } from '../src/platform/brand-rules'
import type { StandardBrandPreset } from '../src/platform/theme-workspace'

export interface PlaygroundThemeEdits {
  tokens: Record<string, string>
  overrides: Record<string, Record<string, string>>
}

export const emptyPlaygroundTheme = (): PlaygroundThemeEdits => ({ tokens: {}, overrides: {} })

export function playgroundToken(name: string) {
  return name.startsWith('--sy-') ? name : name.replace(/^--/, '--sy-astryx-')
}

export function playgroundCssValue(value: string) {
  return value.replace(/var\(\s*(--[\w-]+)/g, (_, token: string) => 'var(' + playgroundToken(token))
}

const tokenAliases: Record<string, string[]> = {
  'font-family-heading': ['font-heading', 'font-display'], 'font-family-body': ['font', 'font-body'],
  'font-family-code': ['font-code'], 'color-background-body': ['canvas'], 'color-background-surface': ['surface'],
  'color-background-card': ['surface-subtle'], 'color-background-muted': ['surface-muted'],
  'color-text-primary': ['text'], 'color-text-secondary': ['text-muted'], 'color-text-accent': ['accent-text', 'link-text'],
  'color-on-accent': ['accent-on'], 'color-accent': ['accent', 'focus'], 'color-accent-muted': ['accent-soft'],
  'color-neutral': ['control'], 'color-border': ['border'], 'color-border-emphasized': ['border-strong'],
  'color-overlay': ['scrim'], 'color-error': ['danger'], 'color-error-muted': ['danger-soft'], 'color-warning': ['warning'],
  'color-warning-muted': ['warning-soft'], 'color-success': ['success'], 'color-success-muted': ['success-soft'],
  'size-element-sm': ['control-height-sm'], 'size-element-md': ['control-height-md'], 'size-element-lg': ['control-height-lg'],
  'radius-element': ['radius-sm'], 'radius-container': ['radius-md'], 'radius-page': ['radius-lg'],
  'duration-fast': ['duration', 'motion-exit'], 'duration-medium': ['motion-enter'], 'duration-medium-min': ['motion-replace'],
  ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => ['spacing-' + (index + 1), ['space-' + (index + 1)]])),
}

export function playgroundPreviewTokens(tokens: Record<string, string>) {
  const mapped: Record<string, string> = {}
  for (const [key, value] of Object.entries(tokens)) {
    if (!/^--sy-[\w-]+$/.test(key) || typeof value !== 'string') continue
    mapped[key] = value
    for (const alias of tokenAliases[key.replace(/^--sy-astryx-/, '')] ?? []) mapped['--sy-' + alias] = `var(${key})`
  }
  return mapped
}

const componentSelectors: Record<string, string> = {
  banner: '.sy-banner', 'segmented-control': '.sy-segment__rail', section: '.sy-section',
  'hover-card': '.sy-hover-card__panel', 'chat-composer': '.sy-chat-composer-input .sy-prompt-input',
}

export function playgroundOverrideRules(overrides: PlaygroundThemeEdits['overrides'], scope = '') {
  return Object.entries(overrides).flatMap(([target, values]) => {
    const selector = componentSelectors[target] ?? brandRuleTargets[target as BrandRuleTarget]?.selector
    if (!selector || !values || typeof values !== 'object') return []
    const declarations = Object.entries(values).filter(([key, value]) =>
      /^[a-z][a-z\d-]*$/.test(key) && typeof value === 'string' && !/[{};<>]/.test(value)
    ).map(([key, value]) => `${key}:${value}`).join(';')
    return declarations ? `${scope ? scope + ' ' : ''}${selector}{${declarations}}` : []
  }).join('\n')
}

export function playgroundThemeDownload(name: string, preset: StandardBrandPreset, edits?: PlaygroundThemeEdits | null) {
  const title = name.trim()
  if (!title) return
  const id = title.normalize('NFKD').toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'playground-theme'
  const tokens = playgroundPreviewTokens(edits?.tokens ?? {})
  const overrides = edits?.overrides ?? {}
  const rules = Object.fromEntries(Object.entries(overrides).flatMap(([target, declarations]) => {
    try {
      const rule = normalizeBrandRule({ target: target as BrandRuleTarget, declarations })
      return [[brandRuleKey(rule), rule]]
    } catch { return [] }
  }))
  const data = { id, name: title, design: { base: preset, tokens }, rules }
  const css = playgroundOverrideRules(overrides, `[data-sy-brand="${id}"]`)
  const source = `import { createStandardBrandTheme, type BrandTheme } from '@syntrofic/ui'

export const theme: BrandTheme = {
  ...createStandardBrandTheme(${JSON.stringify(preset)}),
  ...${JSON.stringify(data, null, 2)},
}

export const componentStyles = ${JSON.stringify(css)}
`
  return { filename: `${id}-theme.ts`, href: `data:text/typescript;charset=utf-8,${encodeURIComponent(source)}` }
}
