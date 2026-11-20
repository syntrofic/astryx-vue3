export type NativeCheckState = boolean | 'mixed'
export type NativeChoiceKind = 'checkbox' | 'radio' | 'switch'
export type NativeRadioValue = string | number
export type NativeOTPMode = 'numeric' | 'alphanumeric'

export interface NativeRadioOption {
  value: NativeRadioValue
  label: string
  description?: string
  disabled?: boolean
}

export function otpSize(length: number) {
  return Number.isFinite(length) ? Math.max(1, Math.floor(length)) : 6
}

export function normalizeOTP(text: string, mode: NativeOTPMode, length: number) {
  const decimal = /\p{Decimal_Number}/u
  const localized = text.normalize('NFKC').replace(/\p{Decimal_Number}/gu, character => {
    if (character >= '0' && character <= '9') return character
    const point = character.codePointAt(0)!
    let first = point
    while (first > 0 && decimal.test(String.fromCodePoint(first - 1))) first--
    return String((point - first) % 10)
  })
  const invalid = mode === 'numeric' ? /[^0-9]/g : /[^A-Za-z0-9]/g
  return localized.replace(invalid, '').slice(0, otpSize(length))
}

export function nextChoiceState(current: NativeCheckState, kind: NativeChoiceKind): boolean {
  return kind === 'radio' || current !== true
}
