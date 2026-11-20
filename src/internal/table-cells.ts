import { computed } from 'vue'
import type { TableCell, TableColumn, TableSort } from '../types'

export function useTableCells(locale: () => string | undefined) {
  const collator = computed(() => new Intl.Collator(locale(), { numeric: true, sensitivity: 'base' }))
  const numberFormat = computed(() => new Intl.NumberFormat(locale()))
  const dateFormat = computed(() => new Intl.DateTimeFormat(locale()))

  function compare(left: TableCell, right: TableCell) {
    if (left == null || right == null) return Number(left == null) - Number(right == null)
    if (typeof left === 'number' && typeof right === 'number') return left - right
    if (left instanceof Date && right instanceof Date) return left.valueOf() - right.valueOf()
    return collator.value.compare(String(left), String(right))
  }

  function sortRows<Row>(rows: readonly Row[], order: TableSort | null | undefined,
    columns: readonly Pick<TableColumn<Row>, 'key' | 'value' | 'compare' | 'sortable'>[]) {
    if (!order) return rows
    const column = columns.find(item => item.key === order.key && item.sortable)
    if (!column) return rows
    const direction = order.direction === 'ascending' ? 1 : -1
    return [...rows].sort((left, right) => direction * (column.compare ?
      column.compare(left, right) : compare(column.value(left), column.value(right))))
  }

  function formatCell(value: TableCell) {
    if (value == null) return ''
    if (typeof value === 'number') return numberFormat.value.format(value)
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : dateFormat.value.format(value)
    return String(value)
  }
  return { numberFormat, formatCell, sortRows }
}
