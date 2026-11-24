<!-- Ported from Astryx table-filter page. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { SBadge, SButton, SFilteredTable, type SearchField, type SearchFilter, type TableColumn, type TableKey } from '../src'
import seedJobs from './astryx-table-filter-jobs.json'

type JobStatus = 'scheduled' | 'in_progress' | 'on_hold' | 'overdue' | 'completed'
interface Job {
  id: string
  summary: string
  customer: string
  address: string
  technician: string
  status: JobStatus
  priority: 'urgent' | 'high' | 'normal'
  scheduledAt: string
  quoted: number
  equipment: string
}
const authored = seedJobs as Job[]
const DAY_MS = 86_400_000
const now = Date.now()
const dateShift = now + 21 * DAY_MS - Math.max(...authored.map(job => Date.parse(job.scheduledAt)))
function statusForDate(status: JobStatus, when: number): JobStatus {
  if (when > now) return 'scheduled'
  const recent = when > now - 45 * DAY_MS
  if (status === 'scheduled') return recent ? 'overdue' : 'completed'
  if (status === 'in_progress' && !recent) return 'completed'
  return status
}
const rows = ref<Job[]>(Array.from({ length: 5 }, (_, cycle) => authored.map((job, index) => {
  const cycleDays = cycle === 0 ? 0 : cycle * 37 + ((index * 13) % 29)
  const when = Date.parse(job.scheduledAt) + dateShift - cycleDays * DAY_MS
  return {
    ...job,
    id: cycle === 0 ? job.id : `SJ-${1999 - (cycle - 1) * authored.length - index}`,
    scheduledAt: new Date(when).toISOString(),
    status: statusForDate(job.status, when),
    quoted: cycle === 0 ? job.quoted : job.quoted + ((index * 17) % 9) * 10,
  }
})).flat())
const statusOptions = [
  { label: 'Scheduled', value: 'scheduled' }, { label: 'In progress', value: 'in_progress' },
  { label: 'On hold', value: 'on_hold' }, { label: 'Overdue', value: 'overdue' }, { label: 'Completed', value: 'completed' },
]
const priorityOptions = [{ label: 'Urgent', value: 'urgent' }, { label: 'High', value: 'high' }, { label: 'Normal', value: 'normal' }]
const enumOptions = (key: 'customer' | 'technician') => [...new Set(authored.map(row => row[key]))].sort().map(value => ({ label: value, value }))
const fields: readonly SearchField[] = [
  { key: 'summary', label: 'Job', type: 'string' },
  { key: 'customer', label: 'Customer', type: 'enum', options: enumOptions('customer') },
  { key: 'technician', label: 'Technician', type: 'enum', options: enumOptions('technician') },
  { key: 'status', label: 'Status', type: 'enum', options: statusOptions },
  { key: 'priority', label: 'Priority', type: 'enum', options: priorityOptions },
  { key: 'quoted', label: 'Quote', type: 'number' },
]
const columns: readonly TableColumn<Job>[] = [
  { key: 'id', label: 'Job ID', value: row => row.id, rowHeader: true },
  { key: 'summary', label: 'Job', value: row => row.summary, sortable: true },
  { key: 'customer', label: 'Customer', value: row => row.customer, sortable: true },
  { key: 'status', label: 'Status', value: row => row.status.replace('_', ' '), sortable: true },
  { key: 'priority', label: 'Priority', value: row => row.priority, sortable: true },
  { key: 'technician', label: 'Technician', value: row => row.technician, sortable: true },
  { key: 'scheduledAt', label: 'Scheduled', value: row => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(row.scheduledAt)), sortable: true },
  { key: 'quoted', label: 'Quote', value: row => `$${row.quoted.toLocaleString('en-US')}`, sortable: true, align: 'end' },
]
const rowKey = (row: Job): TableKey => row.id
const getField = (row: Job, key: string): string | number => {
  const value = row[key as keyof Job]
  return typeof value === 'number' ? value : String(value)
}
const getText = (row: Job) => `${row.id} ${row.summary} ${row.customer} ${row.address} ${row.technician} ${row.status} ${row.priority} ${row.equipment}`
const statusTone = (row: Job) => row.status === 'overdue'
  ? { status: 'error' as const, label: 'Overdue' }
  : row.status === 'on_hold' ? { status: 'warning' as const, label: 'On hold' } : undefined
const selected = ref<readonly TableKey[]>([])
const filters = ref<SearchFilter[]>([])
const summary = computed(() => `${rows.value.length} work orders · ${selected.value.length} selected`)
const notice = ref('')
function markSelectedComplete() {
  const selectedKeys = new Set(selected.value)
  rows.value = rows.value.map(row => selectedKeys.has(row.id) ? { ...row, status: 'completed' } : row)
  notice.value = `Marked ${selectedKeys.size} work orders complete.`
  selected.value = []
}
</script>

<template>
  <section class="table-filter-template">
    <header>
      <div><h2>Field service jobs</h2><p>Find and triage scheduled work orders.</p></div>
      <span>{{ summary }}</span>
    </header>
    <div v-if="selected.length" class="table-filter-actions">
      <SBadge tone="accent">{{ selected.length }} selected</SBadge>
      <SButton size="sm" variant="secondary" @click="markSelectedComplete">Mark complete</SButton>
      <SButton size="sm" variant="ghost" @click="selected = []">Clear selection</SButton>
    </div>
    <SFilteredTable
      v-model:selected="selected"
      v-model:filters="filters"
      :rows="rows"
      :columns="columns"
      :row-key="rowKey"
      :fields="fields"
      :get-field="getField"
      :get-text="getText"
      :row-status="statusTone"
      :row-label="row => row.summary"
      label="Field service jobs"
      :page-size="10"
      column-layout="fixed"
      selection-mode="multiple"
      advanced-query
    />
    <p v-if="notice" class="table-filter-notice" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.table-filter-template{display:grid;gap:1rem;min-width:0}
header,.table-filter-actions{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
h2{margin:0;font-size:1.15rem}p{margin:.35rem 0 0;color:var(--sy-color-text-secondary)}header>span{white-space:nowrap;font-variant-numeric:tabular-nums}
.table-filter-actions{justify-content:flex-start;padding:.5rem .75rem;border:1px solid var(--sy-border);border-radius:var(--sy-radius-md);background:var(--sy-surface)}
.table-filter-notice{padding:.5rem .75rem;border-radius:var(--sy-radius-md);background:var(--sy-surface-subtle)}
</style>
