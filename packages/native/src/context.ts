import { Application, Device, isAndroid, isIOS } from '@nativescript/core'
import { computed, inject, onBeforeUnmount, onMounted, provide, shallowRef, type ComputedRef, type InjectionKey } from 'nativescript-vue'
import { createNativeTheme, type NativeAppearance, type NativeDirection, type NativeGeometry, type NativeMotion, type NativePalette, type NativePreset, type NativeSurfaceMaterial, type NativeTheme } from './theme'

export interface NativeProviderOptions {
  appearance?: NativeAppearance | 'system'
  motion?: NativeMotion
  direction?: NativeDirection
  colors?: Partial<NativePalette>
  /** Astryx theme preset. Explicit colors continue to take precedence. */
  preset?: NativePreset
  geometry?: Partial<NativeGeometry>
  fontFamily?: string
  material?: NativeSurfaceMaterial
}

interface NativeUI {
  theme: ComputedRef<NativeTheme>
  reducedMotion: ComputedRef<boolean>
  direction: ComputedRef<NativeDirection>
  fontFamily: ComputedRef<string | NativeFontFaces>
  headingFontFamily: ComputedRef<string | NativeFontFaces>
  fontOverride: ComputedRef<string | undefined>
  colorOverrides: ComputedRef<Partial<NativePalette>>
  geometryOverrides: ComputedRef<Partial<NativeGeometry>>
  material: ComputedRef<NativeSurfaceMaterial>
}

interface NativeFontFaces {
  regular: string
  semibold: string
}

const nativeUI: InjectionKey<NativeUI> = Symbol('Syntrofic Native UI')

export function provideNativeUIContext(ui: NativeUI) {
  provide(nativeUI, ui)
}

const platform = globalThis as typeof globalThis & {
  UIAccessibilityIsReduceMotionEnabled?: () => boolean
  android?: { animation: { ValueAnimator: { areAnimatorsEnabled: () => boolean } } }
}

function systemReducesMotion() {
  if (isIOS) return platform.UIAccessibilityIsReduceMotionEnabled?.() ?? false
  if (isAndroid && Number.parseInt(Device.sdkVersion, 10) >= 26)
    return platform.android?.animation.ValueAnimator.areAnimatorsEnabled() === false
  return false
}

export function provideNativeUI(options: NativeProviderOptions) {
  const parent = inject(nativeUI, undefined)
  const appearance = shallowRef<NativeAppearance>('light')
  const direction = shallowRef<NativeDirection>('ltr')
  const reduced = shallowRef(false)

  function refresh() {
    const window = Application.primaryWindow
    appearance.value = window?.systemAppearance() ?? 'light'
    direction.value = window?.layoutDirection() === 'rtl' ? 'rtl' : 'ltr'
    reduced.value = systemReducesMotion()
  }

  const theme = computed(() => {
    if (!options.appearance && parent && !options.preset)
      return createNativeTheme(parent.theme.value.appearance, { ...parent.theme.value.colors, ...options.colors },
        { ...parent.theme.value.geometry, ...options.geometry }, parent.theme.value.preset)
    const selectedAppearance = options.appearance === 'system' ? appearance.value : options.appearance ?? parent?.theme.value.appearance ?? 'light'
    return createNativeTheme(selectedAppearance, options.preset ? colorOverrides.value : options.colors,
      options.preset ? geometryOverrides.value : { ...parent?.theme.value.geometry, ...options.geometry }, options.preset)
  })
  const colorOverrides = computed(() => ({ ...parent?.colorOverrides.value, ...options.colors }))
  const geometryOverrides = computed(() => ({ ...parent?.geometryOverrides.value, ...options.geometry }))
  const ui: NativeUI = {
    theme,
    direction: computed(() => options.direction ?? parent?.direction.value ?? direction.value),
    reducedMotion: computed(() => options.motion === 'system' ? reduced.value : options.motion
      ? options.motion === 'reduced' : parent?.reducedMotion.value ?? reduced.value),
    fontOverride: computed(() => options.fontFamily ?? parent?.fontOverride.value),
    fontFamily: computed(() => options.fontFamily ?? parent?.fontOverride.value ?? (!options.preset ? parent?.fontFamily.value : undefined) ?? theme.value.fonts.body),
    headingFontFamily: computed(() => options.fontFamily ?? parent?.fontOverride.value ?? (!options.preset ? parent?.headingFontFamily.value : undefined) ?? theme.value.fonts.heading),
    colorOverrides,
    geometryOverrides,
    material: computed(() => options.material ?? parent?.material.value ?? 'solid'),
  }
  provideNativeUIContext(ui)
  onMounted(() => {
    refresh()
    Application.on('systemAppearanceChanged', refresh)
    Application.on('layoutDirectionChanged', refresh)
    Application.on('resume', refresh)
  })
  onBeforeUnmount(() => {
    Application.off('systemAppearanceChanged', refresh)
    Application.off('layoutDirectionChanged', refresh)
    Application.off('resume', refresh)
  })
  return ui
}

const fallback: NativeUI = {
  theme: computed(() => createNativeTheme()),
  reducedMotion: computed(systemReducesMotion),
  direction: computed(() => Application.primaryWindow?.layoutDirection() === 'rtl' ? 'rtl' : 'ltr'),
  fontFamily: computed(() => createNativeTheme().fonts.body),
  headingFontFamily: computed(() => createNativeTheme().fonts.heading),
  fontOverride: computed(() => undefined),
  colorOverrides: computed(() => ({})),
  geometryOverrides: computed(() => ({})),
  material: computed(() => 'solid'),
}

export function useNativeUI() {
  return inject(nativeUI, fallback)
}

export function nativeTextStyle(text: string, override?: string | NativeFontFaces, weight: '400' | '500' | '600' = '400') {
  if (typeof override === 'string') return { fontFamily: override, fontWeight: weight }
  // The Android runtime can be built without ICU script-property support.
  const chinese = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\u{20000}-\u{323af}]/u.test(text)
  const selectedFamily = override?.[weight === '600' ? 'semibold' : 'regular']
  if (selectedFamily && !chinese) return { fontFamily: selectedFamily + (isAndroid ? ', sans-serif' : ''), fontWeight: weight }
  if (!isAndroid) {
    return {
      fontFamily: chinese ? 'Noto Sans SC, Figtree, sans-serif' : 'Figtree, sans-serif',
      fontWeight: weight,
    }
  }
  // Android needs the axis value as well as the typeface weight for bundled variable fonts.
  const variableFonts = Number.parseInt(Device.sdkVersion, 10) >= 26
  const family = chinese ? 'NotoSansSC' : 'Figtree'
  return {
    fontFamily: variableFonts ? `${family}, sans-serif` : 'sans-serif',
    fontWeight: weight,
    fontVariationSettings: variableFonts ? `'wght' ${weight}` : undefined,
  }
}
