<script setup lang="ts" generic="Row extends object">
import { computed, useId } from 'vue'
import SButton from './SButton.vue'
import SCheckbox from './SCheckbox.vue'
import SMotionText from './SMotionText.vue'
import { useTableWindow } from '../internal/table-window'
import type { TableCell, TableColumn, TableKey, TableSort, TableVirtualOptions } from '../types'

const props = withDefaults(defineProps<{
  label: string
  rows: readonly Row[]
  columns: readonly TableColumn<Row>[]
  rowKey: (row: Row) => TableKey
  selectionMode?: 'none' | 'multiple'
  isRowDisabled?: (row: Row) => boolean
  rowLabel?: (row: Row) => string
  loading?: boolean
  emptyText?: string
  loadingText?: string
  pageSize?: number
  rowCount?: number
  sortMode?: 'client' | 'manual'
  previousLabel?: string
  nextLabel?: string
  selectAllLabel?: string
  selectionColumnLabel?: string
  pageLabel?: string
  locale?: string
  virtual?: TableVirtualOptions
}>(), {
  selectionMode: 'none',
  emptyText: 'No rows',
  loadingText: 'Loading rows',
  sortMode: 'client',
  previousLabel: 'Previous',
  nextLabel: 'Next',
  selectAllLabel: 'Select all rows on this page',
  selectionColumnLabel: 'Select rows',
  pageLabel: 'Pagination',
})

const selected = defineModel<readonly TableKey[]>('selected', { default: () => [] })
const sort = defineModel<TableSort | null>('sort', { default: null })
const page = defineModel<number>('page', { default: 1 })
const captionId = useId()
const messageKey = Symbol('table-message')

const collator = computed(() => new Intl.Collator(props.locale, { numeric: true, sensitivity: 'base' }))
const numberFormat = computed(() => new Intl.NumberFormat(props.locale))
const dateFormat = computed(() => new Intl.DateTimeFormat(props.locale))
const selectedKeys = computed(() => new Set(selected.value))
const orderedRows = computed(() => {
  const order = sort.value
  if (!order || props.sortMode === 'manual') return props.rows
  const column = props.columns.find(item => item.key === order.key && item.sortable)
  if (!column) return props.rows

  const direction = order.direction === 'ascending' ? 1 : -1
  return [...props.rows].sort((left, right) => {
    const result = column.compare
      ? column.compare(left, right)
      : compareCells(column.value(left), column.value(right))
    return direction * result
  })
})
const pageSize = computed(() =>
  typeof props.pageSize === 'number' && Number.isFinite(props.pageSize)
    ? Math.max(1, Math.trunc(props.pageSize))
    : 0,
)
const total = computed(() => Math.max(0, props.rowCount ?? props.rows.length))
const pages = computed(() => pageSize.value ? Math.max(1, Math.ceil(total.value / pageSize.value)) : 1)
const currentPage = computed(() =>
  Math.min(pages.value, Math.max(1, Number.isFinite(page.value) ? Math.trunc(page.value) : 1)),
)
const visibleRows = computed(() => {
  if (!pageSize.value || props.rowCount !== undefined) return orderedRows.value
  const offset = (currentPage.value - 1) * pageSize.value
  return orderedRows.value.slice(offset, offset + pageSize.value)
})
const { virtual: windowOptions, layout, viewport, header, measureRow, pinFrom } = useTableWindow(
  () => visibleRows.value,
  row => props.rowKey(row),
  () => props.virtual,
)
const pageLabelValue = computed(() => {
  const last = numberFormat.value.format(pages.value)
  const current = numberFormat.value.format(currentPage.value).padStart(last.length, '\u2007')
  return `${current} / ${last}`
})
const columnCount = computed(() => props.columns.length + Number(props.selectionMode === 'multiple'))
const selectableKeys = computed(() => visibleRows.value
  .filter(row => !props.isRowDisabled?.(row))
  .map(props.rowKey))
const selectedOnPage = computed(() => selectableKeys.value.filter(key => selectedKeys.value.has(key)).length)
const allSelected = computed(() => selectedOnPage.value > 0 && selectedOnPage.value === selectableKeys.value.length)
const someSelected = computed(() => selectedOnPage.value > 0 && !allSelected.value)

function compareCells(left: TableCell, right: TableCell) {
  if (left == null || right == null) return Number(left == null) - Number(right == null)
  if (typeof left === 'number' && typeof right === 'number') return left - right
  if (left instanceof Date && right instanceof Date) return left.valueOf() - right.valueOf()
  return collator.value.compare(String(left), String(right))
}

function formatCell(value: TableCell) {
  if (value == null) return ''
  if (typeof value === 'number') return numberFormat.value.format(value)
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : dateFormat.value.format(value)
  return String(value)
}

function updateSort(column: TableColumn<Row>) {
  if (props.loading || !column.sortable) return
  const previous = sort.value
  sort.value = {
    key: column.key,
    direction: previous?.key === column.key && previous.direction === 'ascending' ? 'descending' : 'ascending',
  }
  if (currentPage.value !== 1) page.value = 1
}

function updateSelection(keys: readonly TableKey[], active: boolean) {
  const next = new Set(selected.value)
  for (const key of keys) {
    if (active) next.add(key)
    else next.delete(key)
  }
  selected.value = [...next]
}

function updatePage(next: number) {
  if (!props.loading && next >= 1 && next <= pages.value) {
    page.value = next
    if (windowOptions.value && viewport.value) viewport.value.scrollTop = 0
  }
}
</script>

<template>
  <div class="sy-table" :data-virtual="Boolean(windowOptions) || undefined">
    <div
      ref="viewport"
      class="sy-table__scroll"
      role="region"
      :aria-labelledby="captionId"
      tabindex="0"
      :style="{ maxHeight: windowOptions ? `${windowOptions.height}px` : undefined }"
      @focusin="pinFrom($event.target)"
      @focusout="pinFrom($event.relatedTarget)"
    >
      <table
        class="sy-table__grid"
        :aria-busy="loading || undefined"
        :aria-rowcount="windowOptions ? visibleRows.length + 1 : undefined"
        :style="{ minWidth: windowOptions?.minimumWidth ? `${windowOptions.minimumWidth}px` : undefined }"
      >
        <caption :id="captionId" class="sy-visually-hidden">{{ label }}</caption>
        <thead ref="header">
          <tr :aria-rowindex="windowOptions ? 1 : undefined">
            <th v-if="selectionMode === 'multiple'" class="sy-table__check-cell" scope="col">
              <SCheckbox
                :aria-label="selectAllLabel"
                :model-value="allSelected"
                :indeterminate="someSelected"
                :disabled="loading || selectableKeys.length === 0"
                @update:model-value="updateSelection(selectableKeys, Boolean($event))"
              />
              <span class="sy-visually-hidden">{{ selectionColumnLabel }}</span>
            </th>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :data-align="column.align"
              :style="{ width: column.width }"
              :aria-sort="sort?.key === column.key ? sort.direction : undefined"
            >
              <button
                v-if="column.sortable"
                class="sy-table__sort"
                type="button"
                :data-sort="sort?.key === column.key ? sort.direction : undefined"
                :aria-disabled="loading || undefined"
                @click="updateSort(column)"
              >
                {{ column.label }}
                <span class="sy-table__sort-indicator" aria-hidden="true"></span>
              </button>
              <template v-else>{{ column.label }}</template>
            </th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="sy-table-row" :css="!windowOptions">
          <template v-for="item in layout" :key="item.key">
            <tr v-if="item.kind === 'space'" class="sy-table__spacer" aria-hidden="true">
              <td :colspan="columnCount" :style="{ height: `${item.height}px` }"></td>
            </tr>
            <tr
              v-else
              :ref="windowOptions ? measureRow : undefined"
              :data-index="windowOptions ? item.index : undefined"
              :aria-rowindex="windowOptions ? item.index + 2 : undefined"
              :data-selected="selectedKeys.has(rowKey(item.row)) || undefined"
            >
              <td v-if="selectionMode === 'multiple'" class="sy-table__check-cell">
                <SCheckbox
                  :aria-label="rowLabel?.(item.row) ?? String(rowKey(item.row))"
                  :model-value="selectedKeys.has(rowKey(item.row))"
                  :disabled="loading || isRowDisabled?.(item.row)"
                  @update:model-value="updateSelection([rowKey(item.row)], Boolean($event))"
                />
              </td>
              <component
                :is="column.rowHeader ? 'th' : 'td'"
                v-for="column in columns"
                :key="column.key"
                :scope="column.rowHeader ? 'row' : undefined"
                :data-align="column.align"
              >
                <slot name="cell" :row="item.row" :column="column" :value="column.value(item.row)">
                  {{ formatCell(column.value(item.row)) }}
                </slot>
              </component>
            </tr>
          </template>
          <tr v-if="!visibleRows.length" :key="messageKey">
            <td class="sy-table__empty" :colspan="columnCount">
              <slot v-if="loading" name="loading">{{ loadingText }}</slot>
              <slot v-else name="empty">{{ emptyText }}</slot>
            </td>
          </tr>
        </TransitionGroup>
      </table>
    </div>
    <span class="sy-visually-hidden" role="status">{{ loading ? loadingText : '' }}</span>
    <nav v-if="pageSize" class="sy-table__pages" :aria-label="pageLabel">
      <SButton size="sm" variant="secondary" :aria-disabled="currentPage <= 1 || loading || undefined" @click="updatePage(currentPage - 1)">
        {{ previousLabel }}
      </SButton>
      <SMotionText :value="pageLabelValue" motion="roll" announce />
      <SButton size="sm" variant="secondary" :aria-disabled="currentPage >= pages || loading || undefined" @click="updatePage(currentPage + 1)">
        {{ nextLabel }}
      </SButton>
    </nav>
  </div>
</template>
