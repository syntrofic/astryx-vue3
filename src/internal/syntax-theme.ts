import type { BrandMode } from '../platform/theme-workspace'
import { resolveTone } from './theme-color'
import astryx from '../styles/astryx/presets.json'
import community from '../styles/astryx/syntax-presets.json'

export const syntaxKeys = ['keyword', 'string', 'number', 'title', 'comment', 'function', 'type', 'variable', 'operator',
  'constant', 'tag', 'attribute', 'property', 'punctuation', 'background', 'added', 'removed', 'diff-header', 'added-marker', 'removed-marker'] as const
export type SyntaxThemeToken = typeof syntaxKeys[number]
export type SyntaxPalette = Partial<Record<SyntaxThemeToken, string>>
export type SyntaxThemeColors = Partial<Record<SyntaxThemeToken, string | readonly [light: string, dark: string]>>
export interface SyntaxThemeDefinition { name: string; tokens: SyntaxThemeColors }

function cssColor(value: string) {
  const text = value.trim()
  if (!text || !/^[-#\w(),. %+/]+$/.test(text) || /\burl\s*\(/i.test(text)) throw new TypeError('Invalid syntax color')
  return text
}

export function defineSyntaxTheme(theme: SyntaxThemeDefinition): SyntaxThemeDefinition {
  const name = theme.name?.trim()
  if (!name) throw new TypeError('Expected a syntax theme name')
  const tokens = Object.fromEntries(syntaxKeys.flatMap(key => {
    const color = theme.tokens[key]
    if (color === undefined) return []
    const normalized = typeof color === 'string' ? cssColor(color) : Object.freeze([cssColor(color[0]), cssColor(color[1])])
    return [[key, normalized]]
  }))
  return Object.freeze({ name, tokens: Object.freeze(tokens) })
}

export function syntaxPalette(tokens: SyntaxThemeColors, mode?: BrandMode): SyntaxPalette {
  return Object.fromEntries(syntaxKeys.flatMap(key => {
    const color = tokens[key]
    if (color === undefined) return []
    const value = typeof color === 'string' ? (mode ? resolveTone(color, mode) : color)
      : mode ? color[mode === 'light' ? 0 : 1] : `light-dark(${color[0]}, ${color[1]})`
    return [[key, value]]
  }))
}

export function syntaxStyle(tokens: SyntaxThemeColors) {
  return Object.fromEntries(Object.entries(syntaxPalette(tokens)).map(([key, color]) => ['--sy-syntax-' + key, color]))
}

const upstreamSyntax = (key: keyof typeof astryx.presets, name: string) =>
  defineSyntaxTheme({ name, tokens: astryx.presets[key].syntax })
const neutral = upstreamSyntax('neutral', 'Neutral')
const stone = upstreamSyntax('stone', 'Stone')
export const oneDarkPro = defineSyntaxTheme(community.oneDarkPro)
export const dracula = defineSyntaxTheme(community.dracula)
export const monokai = defineSyntaxTheme(community.monokai)
export const nord = defineSyntaxTheme(community.nord)
export const tokyoNight = defineSyntaxTheme(community.tokyoNight)
export const catppuccinMocha = defineSyntaxTheme(community.catppuccinMocha)
export const githubDark = defineSyntaxTheme(community.githubDark)
export const githubLight = defineSyntaxTheme(community.githubLight)
export const solarizedLight = defineSyntaxTheme(community.solarizedLight)
export const oneLight = defineSyntaxTheme(community.oneLight)
export const catppuccinLatte = defineSyntaxTheme(community.catppuccinLatte)
export const tokyoNightLight = defineSyntaxTheme(community.tokyoNightLight)
export const darkSyntaxPresets = Object.freeze([oneDarkPro, dracula, monokai, nord, tokyoNight, catppuccinMocha, githubDark])
export const lightSyntaxPresets = Object.freeze([githubLight, solarizedLight, oneLight, catppuccinLatte, tokyoNightLight])
export const allSyntaxPresets = Object.freeze([...darkSyntaxPresets, ...lightSyntaxPresets])
export const syntaxThemes = Object.freeze({
  standard: neutral,
  neutral,
  stone,
  matcha: upstreamSyntax('matcha', 'Matcha'),
  chocolate: upstreamSyntax('chocolate', 'Chocolate'),
  butter: upstreamSyntax('butter', 'Butter'),
  gothic: upstreamSyntax('gothic', 'Gothic'),
  y2k: upstreamSyntax('y2k', 'Y2K'),
  ink: stone,
  slate: stone,
})
