import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'

export type Direction = 'ltr' | 'rtl'
export interface LocaleContext {
  locale: ComputedRef<string>
  direction: ComputedRef<Direction>
}

export interface LocalizationData {
  locale: string
  direction: Direction
  messages?: Readonly<Record<string, unknown>>
}

export const localeContext: InjectionKey<LocaleContext> = Symbol('localized-interface')
const rtlScripts = new Set(['Adlm', 'Arab', 'Armi', 'Avst', 'Chrs', 'Elym', 'Hatr', 'Hebr', 'Hung', 'Khar', 'Lydi', 'Mand', 'Mani', 'Mend', 'Merc', 'Mero', 'Narb', 'Nbat', 'Nkoo', 'Orkh', 'Palm', 'Phli', 'Phlp', 'Phnx', 'Prti', 'Rohg', 'Samr', 'Sarb', 'Sogd', 'Sogo', 'Syrc', 'Thaa', 'Yezi'])

export function isRTL(language: string) {
  try {
    const locale = new Intl.Locale(language)
    const extended = locale as Intl.Locale & { getTextInfo?: () => { direction: Direction }; textInfo?: { direction: Direction } }
    const direction = extended.getTextInfo?.().direction ?? extended.textInfo?.direction
    return direction ? direction === 'rtl' : rtlScripts.has(locale.maximize().script ?? '')
  } catch {
    return false
  }
}

export function useLocale(): LocaleContext {
  return inject(localeContext, null) ?? {
    locale: computed(() => readLocalization()?.locale ?? 'en'),
    direction: computed(() => readLocalization()?.direction ?? 'ltr'),
  }
}

export function readLocalization(): LocalizationData | undefined {
  const value = (globalThis as typeof globalThis & { __SYNTROFIC_LOCALE__?: LocalizationData }).__SYNTROFIC_LOCALE__
  if (!value || typeof value.locale !== 'string' || (value.direction !== 'ltr' && value.direction !== 'rtl')) return undefined
  return value
}

export function getLocalizationScript(locale: string, messages?: Readonly<Record<string, unknown>>) {
  const direction = isRTL(locale) ? 'rtl' : 'ltr'
  const payload = JSON.stringify({ locale, direction, messages })
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')
  return 'globalThis.__SYNTROFIC_LOCALE__ = ' + payload + '\n'
}
