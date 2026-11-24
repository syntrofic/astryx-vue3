import metadata from './astryx-property-metadata.json'

export type PropertyDoc = {
  name: string
  type: string
  description?: string
  required?: boolean
  default?: unknown
  slotElements?: Array<{ __element: string; props?: Record<string, unknown>; children?: unknown }>
}

export type PlaygroundDoc = {
  defaults?: Record<string, unknown>
  overlay?: boolean
  overlayControl?: { stateProp: string; openValue: unknown }
  wrapper?: { component: string; props?: Record<string, unknown>; slotProp?: string }
  appShellMobile?: boolean
  [key: string]: unknown
}

export type ComponentPropertyDoc = {
  id: string
  name: string
  symbol: string | null
  category: string | null
  props: PropertyDoc[]
  typeDefs: unknown[]
  playground: PlaygroundDoc | null
  accessibility: Array<Record<string, unknown>>
  accessibilityThemeCoverage: Array<Record<string, unknown>>
  params: unknown[] | null
}

const data = metadata as unknown as {
  byName: Record<string, ComponentPropertyDoc>
  bySymbol: Record<string, string>
}

const aliases: Record<string, string> = {
  isDisabled: 'disabled', isReadOnly: 'readonly', isLoading: 'loading', isRequired: 'required',
  isOptional: 'optional', isIconOnly: 'iconOnly', isOpen: 'open', isExpanded: 'expanded',
  isSelected: 'selected', isChecked: 'checked', isIndeterminate: 'indeterminate',
  isInvalid: 'invalid', isBusy: 'busy', isActive: 'active', isPressed: 'pressed',
  isLabelHidden: 'hideLabel', isDefaultOpen: 'defaultOpen', hasClear: 'clearable', hasAutoFocus: 'hasAutoFocus',
  hasSpellCheck: 'spellcheck', hasAutoCorrect: 'autocorrect', autoComplete: 'autocomplete',
  htmlName: 'name',
}

const modelValueComponents = new Set([
  'SInput', 'STextField', 'STextArea', 'SNumberField', 'SNumberStepper', 'SSelect', 'SComboBox',
  'SAutocomplete', 'SCheckbox', 'SSwitch', 'SSlider', 'SRadioGroup', 'SRadioButtonGroup',
  'SCheckboxGroup', 'SCheckboxButtonGroup', 'SToggleButton', 'SToggleButtonGroup', 'SSegment',
  'SRating', 'SColorPicker', 'SColorField', 'SDatePicker', 'SDateField', 'SDateInputGroup',
  'SDateRangePicker', 'STimeField', 'SInputOTP', 'SInlineSelect', 'SNativeSelect',
])

const perComponentAliases: Record<string, Record<string, string>> = {
  SButton: { isInterruptible: 'interruptible' },
  SBadge: { variant: 'tone' },
  SToggleButton: { isPressed: 'modelValue', onPressedChange: 'onUpdate:modelValue' },
  SDialog: { isInline: 'inline', onOpenChange: 'onUpdate:open' },
  SProgressBar: { hasValueLabel: 'showValue' },
  SInput: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  STextField: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  STextArea: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  SNumberField: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  SSelect: { value: 'modelValue', onChange: 'onUpdate:modelValue', hasSearch: 'searchable', onOpenChange: 'onUpdate:open' },
  SMultiSelector: { value: 'modelValue', onChange: 'onUpdate:modelValue', onOpenChange: 'onUpdate:open' },
  SFileInput: { value: 'modelValue', isMultiple: 'multiple', onChange: 'onUpdate:modelValue' },
  STabList: { value: 'modelValue', onChange: 'onUpdate:modelValue', hasDivider: 'divider', isFullBleed: 'fullBleed' },
  SIcon: { icon: 'name' },
  SCheckbox: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  SSwitch: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  SSlider: { value: 'modelValue', onChange: 'onUpdate:modelValue' },
  SSheet: { onOpenChange: 'onUpdate:open' },
  SPopover: { onOpenChange: 'onUpdate:open' },
  SDrawer: { onOpenChange: 'onUpdate:open' },
}

export function componentPropertyDoc(name: string): ComponentPropertyDoc | undefined {
  return data.byName[name] ?? data.byName[data.bySymbol[name]]
}

export function localComponentSymbol(name: string): string | undefined {
  return componentPropertyDoc(name)?.symbol ?? (name.startsWith('S') ? name : undefined)
}

/** Map upstream React prop names to the corresponding local Vue prop/event name. */
export function localPropName(component: string, name: string): string {
  const symbol = localComponentSymbol(component) ?? component
  const override = perComponentAliases[symbol]?.[name]
  if (override) return override
  if (name === 'value' && modelValueComponents.has(symbol)) return 'modelValue'
  if (name === 'onChange' && modelValueComponents.has(symbol)) return 'onUpdate:modelValue'
  return aliases[name] ?? name
}

export type PropertyControl =
  | { kind: 'boolean' | 'string' | 'number' | 'callback' | 'unknown' }
  | { kind: 'enum'; options: Array<{ label: string; value: string | number | boolean }>; allowEmpty: boolean }
  | { kind: 'status'; allowEmpty: boolean }
  | { kind: 'element' | 'slot-list'; options: Array<{ label: string; component: string }> }

const quoted = (value: string) => /^(['"])(.*)\1$/.exec(value.trim())?.[2]

function splitUnion(type: string): string[] {
  const parts: string[] = []
  let start = 0, depth = 0, quote = ''
  for (let i = 0; i < type.length; i++) {
    const char = type[i]
    if (quote) { if (char === quote && type[i - 1] !== '\\') quote = ''; continue }
    if (char === '"' || char === "'" || char === '`') quote = char
    else if ('([{<'.includes(char)) depth++
    else if (")]}>".includes(char)) depth--
    else if (char === '|' && depth === 0) { parts.push(type.slice(start, i).trim()); start = i + 1 }
  }
  parts.push(type.slice(start).trim())
  return parts.filter(Boolean)
}

export function propertyControl(prop: PropertyDoc): PropertyControl {
  const type = prop.type.trim()
  if (prop.slotElements?.length) {
    const options = prop.slotElements.map(item => ({ label: item.__element.replace(/^XDS/, ''), component: item.__element }))
    return prop.name === 'children' ? { kind: 'slot-list', options } : { kind: 'element', options }
  }
  if (prop.name === 'status' && /InputStatus|FieldStatus|type\s*:/.test(type)) return { kind: 'status', allowEmpty: true }
  if (type.includes('=>')) return { kind: 'callback' }
  if (type === 'boolean') return { kind: 'boolean' }
  if (type === 'string' || /^(?:string|number)(?:\s*\|\s*(?:string|number|null|undefined))*$/.test(type)) return { kind: 'string' }
  if (type === 'number' || type === 'SizeValue') return { kind: 'number' }
  if (/IconType|IconName|ReactNode|ReactElement|JSX\.Element/.test(type)) return { kind: 'string' }
  if (type === 'SpacingStep') return { kind: 'enum', allowEmpty: false,
    options: ['0', '0.5', '1', '1.5', '2', '3', '4', '5', '6', '8', '10'].map(value => ({ label: value, value: Number(value) })) }

  const parts = splitUnion(type)
  const allowEmpty = parts.some(part => part === 'undefined' || part === 'null')
  const literals = parts.filter(part => part !== 'undefined' && part !== 'null')
  if (literals.length > 0 && literals.every(part => quoted(part) != null || /^-?\d+(?:\.\d+)?$/.test(part) || part === 'true' || part === 'false')) {
    const options = literals.map(part => {
      const stringValue = quoted(part)
      const value = stringValue ?? (part === 'true' ? true : part === 'false' ? false : Number(part))
      return { label: String(value), value }
    })
    if (options.length === 1 && options[0].value === true || options.length === 1 && options[0].value === false) return { kind: 'boolean' }
    return { kind: 'enum', options, allowEmpty }
  }
  if (/\b(?:ReactNode|ReactElement|JSX\.Element)\b/.test(type)) return { kind: 'string' }
  return { kind: 'unknown' }
}

export function initialPropertyState(component: string, props: PropertyDoc[]): Record<string, unknown> {
  const initial: Record<string, unknown> = {}
  const doc = componentPropertyDoc(component)
  for (const [name, value] of Object.entries(doc?.playground?.defaults ?? {})) initial[name] = value
  for (const prop of props) {
    if (prop.name in initial) continue
    const def = prop.default
    if (def !== undefined) {
      const str = String(def)
      const q = quoted(str)
      initial[prop.name] = q ?? (str === 'true' ? true : str === 'false' ? false : /^-?\d+(?:\.\d+)?$/.test(str) ? Number(str) : def)
    } else if (prop.required) {
      const control = propertyControl(prop)
      if (control.kind === 'enum') initial[prop.name] = control.options[0]?.value
      else if (control.kind === 'boolean') initial[prop.name] = false
      else if (control.kind === 'string') initial[prop.name] = prop.name === 'label' ? component : prop.name
      else if (control.kind === 'number') initial[prop.name] = 0
      else if (control.kind === 'status') initial[prop.name] = { type: 'error', message: 'Error status message' }
      else if (control.kind === 'element' && prop.slotElements?.[0]) initial[prop.name] = prop.slotElements[0]
    } else if (propertyControl(prop).kind === 'slot-list' && prop.slotElements?.[0]) {
      initial[prop.name] = [1, 2, 3].map(index => {
        const item = structuredClone(prop.slotElements![0])
        const elementProps = item.props ??= {}
        if (typeof elementProps.label === 'string') elementProps.label += ` ${index}`
        if (typeof elementProps.value === 'string') elementProps.value += `-${index}`
        return item
      })
    }
  }
  return initial
}
