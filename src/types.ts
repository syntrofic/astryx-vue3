export type ButtonSize = 'sm' | 'md' | 'lg'
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export interface ChoiceGroupProps {
  name?: string
  label?: string
  description?: string
  error?: string
  disabled?: boolean
  required?: boolean
  requiredMessage?: string
  orientation?: 'horizontal' | 'vertical'
}

export interface ChoiceButtonOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface ChoiceButtonGroupProps extends ChoiceGroupProps {
  options: readonly ChoiceButtonOption[]
  layout?: 'wrap' | 'grid' | 'stack'
  appearance?: 'card' | 'pill'
  indicator?: boolean
  effect?: 'highlight' | 'ripple' | 'none'
}

export interface TabItem {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectOption {
  label: string
  value: string
  disabled?: boolean
  group?: string
}

export type TableKey = string | number
export type TableCell = string | number | Date | boolean | null | undefined

export interface TableColumn<Row> {
  key: string
  label: string
  value: (row: Row) => TableCell
  compare?: (left: Row, right: Row) => number
  sortable?: boolean
  rowHeader?: boolean
  align?: 'start' | 'end'
  width?: string
}

export interface TableSort {
  key: string
  direction: 'ascending' | 'descending'
}

export interface TableVirtualOptions {
  height: number
  estimatedRowHeight?: number
  overscan?: number
  minWidth?: number
}

export interface BreadcrumbItem {
  id: string
  label: string
  href?: string
  disabled?: boolean
}

export interface ToggleItem {
  value: string
  label: string
  disabled?: boolean
}

export interface AccordionItemData extends ToggleItem {
  description?: string
}

export interface ToolbarItem {
  id: string
  label?: string
  separator?: boolean
  disabled?: boolean
  variant?: ButtonVariant
}

export type MenuEntry =
  | { id: string; kind: 'separator' }
  | { id: string; kind: 'section'; label?: string; items: readonly MenuEntry[] }
  | { id: string; kind: 'submenu'; label: string; disabled?: boolean; items: readonly MenuEntry[] }
  | { id: string; kind: 'radio-group'; label?: string; items: readonly { id: string; label: string; disabled?: boolean }[] }
  | { id: string; kind: 'checkbox'; label: string; disabled?: boolean }
  | { id: string; kind?: 'command'; label: string; disabled?: boolean; tone?: 'neutral' | 'danger' }

export type TagItem = ToggleItem
