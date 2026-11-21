export const brandColors = ['canvas', 'surface', 'surface-muted', 'surface-sage', 'surface-blue', 'text', 'text-muted',
  'border', 'border-strong', 'accent', 'accent-hover', 'accent-on', 'accent-soft', 'accent-text', 'focus',
  'success-soft', 'success', 'warning-soft', 'warning', 'danger-soft', 'danger', 'danger-hover', 'danger-on'] as const
export type BrandColor = typeof brandColors[number]
export type BrandMode = 'light' | 'dark'
export type BrandPreset = 'morandi' | 'slate' | 'mist' | 'clay'
export type BrandPart = 'button-primary' | 'card' | 'field' | 'dialog'
export interface BrandPartStyle { radius?: number; background?: string; foreground?: string }
export interface BrandTheme {
  version: 1
  id: string
  name: string
  revision: number
  modes: Record<BrandMode, Partial<Record<BrandColor, string>>>
  font: string
  radius: number
  spacing: number
  fontSize: number
  borderWidth: number
  shadow: 'none' | 'soft'
  parts: Partial<Record<BrandPart, BrandPartStyle>>
  voice: string
  assets: readonly { label: string; url: string; license?: string }[]
  source?: string
}
export type BrandChange =
  | { type: 'color'; mode: BrandMode; key: BrandColor; value: string }
  | { type: 'part'; key: BrandPart; value: BrandPartStyle }
  | { type: 'settings'; value: Partial<Pick<BrandTheme, 'name' | 'font' | 'radius' | 'spacing' | 'fontSize' | 'borderWidth' | 'shadow' | 'voice' | 'assets' | 'source'>> }
export interface BrandPatch { revision: number; changes: readonly BrandChange[] }

const palette: Record<BrandPreset, [string, string, string, string]> = {
  morandi: ['#425849', '#a8bda9', '#ffffff', '#1d1e1f'],
  slate: ['#3f5861', '#adbec9', '#f2f3ef', '#1e2529'],
  mist: ['#51647c', '#b4c6e0', '#f1f3f7', '#20252d'],
  clay: ['#744f45', '#d5aaa0', '#fbf2eb', '#28201e'],
}
const defaultFont = 'Arial, Arimo Variable, Microsoft YaHei, Noto Sans SC Variable, Noto Sans CJK SC, sans-serif'
const presetSettings: Record<BrandPreset, Pick<BrandTheme, 'font' | 'radius' | 'spacing' | 'borderWidth' | 'shadow'>> = {
  morandi: { font: defaultFont, radius: 18, spacing: 4, borderWidth: 0, shadow: 'none' },
  slate: { font: defaultFont, radius: 13, spacing: 4, borderWidth: 0, shadow: 'none' },
  mist: { font: defaultFont, radius: 21, spacing: 5, borderWidth: 0, shadow: 'none' },
  clay: { font: defaultFont, radius: 16, spacing: 5, borderWidth: 0, shadow: 'none' },
}
const selectors: Record<BrandPart, string> = {
  'button-primary': ".sy-button[data-variant='primary']", card: '.sy-card', field: '.sy-field', dialog: '.sy-dialog',
}
const layout = { radius: [0, 45], spacing: [1, 14], fontSize: [12, 24], borderWidth: [0, 6] } as const
function color(input: string) {
  if (/^#[\da-f]{6}$/i.test(input)) return input.toLowerCase()
  if (/^#[\da-f]{3}$/i.test(input)) return '#' + [...input.slice(1)].map(value => value.repeat(2)).join('').toLowerCase()
  throw new TypeError('Expected a hexadecimal color')
}
function font(input: string) {
  if (!/^[\p{L}\p{N} ,'".-]{1,100}$/u.test(input)) throw new TypeError('Invalid font name')
  return input
}
function part(input: BrandPartStyle) {
  return { radius: input.radius === undefined ? undefined : range(input.radius, 0, 45),
    background: input.background === undefined ? undefined : color(input.background),
    foreground: input.foreground === undefined ? undefined : color(input.foreground) }
}
function range(value: number, min: number, max: number) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(`Value outside ${min}–${max}`)
  return value
}
function sourceURL(input: string) {
  const url = new URL(input)
  if (url.protocol !== 'https:' || url.username || url.password) throw new TypeError('Source must be HTTPS')
  return url.href
}
export function createBrandTheme(id = 'syntrofic', name = 'Syntrofic', preset: BrandPreset = 'morandi'): BrandTheme {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw new TypeError('Invalid theme identifier')
  const [light, dark, day, night] = palette[preset]
  return { version: 1, id, name, revision: 0, modes: { light: { accent: light, canvas: day }, dark: { accent: dark, canvas: night } },
    ...presetSettings[preset], fontSize: 15, parts: {}, voice: '', assets: [] }
}
export function applyBrandPatch(theme: BrandTheme, patch: BrandPatch): BrandTheme {
  if (theme.revision !== patch.revision) throw new Error('Theme revision has changed')
  const next: BrandTheme = { ...theme, modes: { light: { ...theme.modes.light }, dark: { ...theme.modes.dark } }, parts: { ...theme.parts } }
  for (const change of patch.changes) {
    if (change.type === 'color') {
      if (!brandColors.includes(change.key) || !['light', 'dark'].includes(change.mode)) throw new TypeError('Unknown color token')
      next.modes[change.mode][change.key] = color(change.value)
    } else if (change.type === 'part') {
      if (!Object.hasOwn(selectors, change.key)) throw new TypeError('Unknown component part')
      next.parts[change.key] = part(change.value)
    } else if (change.type === 'settings') {
      const values = change.value
      if (values.name !== undefined) next.name = values.name.trim().slice(0, 100) || next.name
      if (values.font !== undefined) next.font = font(values.font)
      if (values.voice !== undefined) next.voice = values.voice.trim().slice(0, 1000)
      if (values.source !== undefined) next.source = values.source ? sourceURL(values.source) : undefined
      if (values.assets) next.assets = values.assets.slice(0, 50).map(asset => ({
        label: asset.label.slice(0, 100), license: asset.license?.slice(0, 160), url: sourceURL(asset.url),
      }))
      for (const key of Object.keys(layout) as (keyof typeof layout)[]) {
        const value = values[key]
        if (value !== undefined) next[key] = range(value, layout[key][0], layout[key][1])
      }
      if (values.shadow === 'none' || values.shadow === 'soft') next.shadow = values.shadow
    } else throw new TypeError('Unknown theme operation')
  }
  return { ...next, revision: next.revision + 1 }
}
export function brandThemeSuggestions(css: string, mode: BrandMode): BrandChange[] {
  const text = css.slice(0, 200000)
  const changes: BrandChange[] = []
  for (const key of brandColors) {
    const match = new RegExp(`--sy-${key}\\s*:\\s*(#[a-f0-9]{3,6})(?![a-f0-9])`, 'i').exec(text)
    if (match && [4, 7].includes(match[1].length)) changes.push({ type: 'color', key, mode, value: color(match[1]) })
  }
  if (!changes.length) {
    const samples = [...new Set((text.match(/#[a-f0-9]{6}(?![a-f0-9])/gi) ?? []).map(color))].slice(0, 2)
    if (samples[0]) changes.push({ type: 'color', mode, key: 'accent', value: samples[0] })
    if (samples[1]) changes.push({ type: 'color', mode, key: 'surface', value: samples[1] })
  }
  return changes
}
export function brandThemeStyle(theme: BrandTheme, mode: BrandMode) {
  const colors = Object.fromEntries(brandColors.flatMap(key => theme.modes[mode][key] ? [[`--sy-${key}`, theme.modes[mode][key]!]] : []))
  return {
    ...colors, '--sy-font': theme.font, '--sy-radius-sm': Math.round(theme.radius * .62) + 'px',
    '--sy-radius-md': theme.radius + 'px', '--sy-radius-lg': Math.round(theme.radius * 1.77) + 'px',
    '--sy-font-size': theme.fontSize + 'px', '--sy-border-width': theme.borderWidth + 'px',
    '--sy-shadow': theme.shadow === 'none' ? 'none' : '0 6px 18px rgb(28 31 29 / .12)',
    ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => [`--sy-space-${index + 1}`, (index + 1) * theme.spacing + 'px'])),
  }
}
export function exportBrandTheme(theme: BrandTheme) {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(theme.id)) throw new TypeError('Invalid theme identifier')
  const selector = `[data-sy-brand="${theme.id}"]`
  const css = (['light', 'dark'] as const).map(mode => `${selector}[data-sy-theme="${mode}"] {\n${Object.entries(brandThemeStyle(theme, mode))
    .map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`).join('\n\n')
  const parts = (Object.keys(selectors) as BrandPart[]).flatMap(key => {
    const value = theme.parts[key]
    if (!value) return []
    return `${selector} ${selectors[key]} { ${value.radius !== undefined ? 'border-radius:' + value.radius + 'px;' : ''}${value.background ? 'background:' + value.background + ';' : ''}${value.foreground ? 'color:' + value.foreground + ';' : ''} }`
  }).join('\n')
  const native = Object.fromEntries((['light', 'dark'] as const).map(mode => [mode, {
    appearance: mode, fontFamily: theme.font === defaultFont ? undefined : theme.font,
    colors: Object.fromEntries(Object.entries(theme.modes[mode]).map(([key, value]) => [key.replace(/-([a-z])/g, (_, point: string) => point.toUpperCase()), value])),
    geometry: { radiusSm: Math.round(theme.radius * .62), radiusMd: theme.radius, radiusLg: Math.round(theme.radius * 1.77),
      ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => [`space${index + 1}`, (index + 1) * theme.spacing])) },
  }]))
  return {
    'theme.css': [css, parts].filter(Boolean).join('\n\n') + '\n',
    'native-theme.json': JSON.stringify(native, null, 2) + '\n',
    'manifest.json': JSON.stringify(theme, null, 2) + '\n',
    'DESIGN.md': `# ${theme.name}\n\n修订 ${theme.revision}\n\n字体 ${theme.font}\n\n圆角 ${theme.radius}px\n\n间距单位 ${theme.spacing}px\n`,
    'PRODUCT.md': `# ${theme.name}\n\n${theme.voice || '界面用语保持简洁。'}\n`,
  }
}
