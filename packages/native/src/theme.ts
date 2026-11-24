import { dark, geometry, light, motion } from './theme-values'
import { astryxPresets } from './astryx-presets'

export type NativeAppearance = 'light' | 'dark'
export type NativeDirection = 'ltr' | 'rtl'
export type NativeMotion = 'system' | 'full' | 'reduced'
export type NativeSurfaceMaterial = 'solid' | 'glass'
export type NativePreset = keyof typeof astryxPresets
export type NativePalette = { readonly [Key in keyof typeof light]: string }

export type NativeGeometry = { readonly [Key in keyof typeof geometry]: number }

export interface NativeTheme {
  readonly appearance: NativeAppearance
  readonly preset: NativePreset
  readonly colors: NativePalette
  readonly geometry: NativeGeometry
  readonly fonts: typeof astryxPresets[keyof typeof astryxPresets]['fonts']
  readonly displaySizes: typeof astryxPresets[keyof typeof astryxPresets]['displaySizes']
  readonly motion: typeof motion
}

export function createNativeTheme(appearance: NativeAppearance = 'light', colors?: Partial<NativePalette>, sizing?: Partial<NativeGeometry>, preset: NativePreset = 'neutral'): NativeTheme {
  const presetValues = astryxPresets[preset]
  const selectedAppearance = presetValues.appearance === 'dark-only' ? 'dark' : appearance
  const basePalette = selectedAppearance === 'dark' ? dark : light
  const palette = { ...basePalette, ...presetValues.colors[selectedAppearance] }
  return {
    appearance: selectedAppearance,
    preset,
    colors: { ...palette, ...colors },
    geometry: { ...geometry, ...presetValues.geometry, ...sizing },
    fonts: presetValues.fonts,
    displaySizes: presetValues.displaySizes,
    motion,
  }
}
