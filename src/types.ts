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
