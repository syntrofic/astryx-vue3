// Astryx uses deflate and base64url to keep shared Playground URLs short.
// Copyright (c) Meta Platforms, Inc. MIT.
import { deflateSync, inflateSync } from 'fflate'
import { standardBrandPresets, type BrandMode, type StandardBrandPreset } from '../src/platform/theme-workspace'
import { playgroundTemplates } from './playground-content'
import type { PlaygroundThemeEdits } from './playground-theme'

const maxBytes = 256 * 1024
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function encode(value: string) {
  const bytes = encoder.encode(value)
  if (bytes.length >= maxBytes) throw new Error('This Playground is too large for a share link.')
  let binary = ''
  for (const byte of deflateSync(bytes, { level: 9 })) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decode(value: string | null) {
  if (!value || value.length > maxBytes * 2 || !/^[\w-]+$/.test(value)) return
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
    const expanded = inflateSync(bytes, { out: new Uint8Array(maxBytes) })
    if (expanded.length < maxBytes) return decoder.decode(expanded)
  } catch { /* A malformed input leaves the default example available. */ }
}

function safelyReadTheme(value?: string): PlaygroundThemeEdits | undefined {
  if (!value) return
  try {
    const decoded = JSON.parse(value)
    const entries = (record: unknown): Array<[string, unknown]> =>
      record && typeof record === 'object' && !Array.isArray(record) ? Object.entries(record) : []
    const strings = (record: unknown) => Object.fromEntries(entries(record).filter((row): row is [string, string] =>
      /^[a-z-][a-z\d-]{0,120}$/i.test(row[0]) && typeof row[1] === 'string' && row[1].length <= 4096))
    return { tokens: strings(decoded?.tokens), overrides: Object.fromEntries(entries(decoded?.overrides)
      .filter(([name]) => /^[a-z][a-z\d-]{0,120}$/i.test(name)).map(([name, props]) => [name, strings(props)])) }
  } catch { /* Invalid settings leave the current theme usable. */ }
}

export function readPlaygroundLink(url = new URL(location.href)): {
  source?: string; preset?: StandardBrandPreset; mode?: BrandMode; theme?: PlaygroundThemeEdits
} {
  const parts = new URLSearchParams(url.hash.slice(1))
  const preset = standardBrandPresets.find(name => name === (parts.get('preset') ?? url.searchParams.get('theme')))
  const mode = parts.get('mode')
  const source = decode(parts.get('code')) ?? playgroundTemplates.find(template => template.id === url.searchParams.get('template'))?.source
  return { source, preset, mode: mode === 'dark' || mode === 'light' ? mode : undefined, theme: safelyReadTheme(decode(parts.get('theme'))) }
}

export function playgroundShareUrl(source: string, preset: StandardBrandPreset, mode: BrandMode, edits?: PlaygroundThemeEdits | null) {
  const url = new URL(location.href)
  url.searchParams.delete('template')
  url.searchParams.delete('theme')
  const parts = new URLSearchParams({ code: encode(source), preset, mode })
  if (edits && (Object.keys(edits.tokens).length || Object.keys(edits.overrides).length)) parts.set('theme', encode(JSON.stringify(edits)))
  url.hash = parts.toString()
  return url.href
}
