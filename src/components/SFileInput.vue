<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue'
import SDropZone from './SDropZone.vue'
import type { DropZoneFileState, DropZoneRejection } from './SDropZone.vue'
import type { FieldStatus } from '../internal/status-icon'

const props = withDefaults(defineProps<{
  label: string
  hideLabel?: boolean
  labelTooltip?: string
  optional?: boolean
  description?: string
  width?: number | string
  placeholder?: string
  loading?: boolean
  changeAction?: (files: File[]) => void | Promise<void>
  browseLabel?: string
  removeLabel?: (file: File) => string
  retryLabel?: (file: File) => string
  retryText?: string
  removeText?: string
  formatRejections?: (entries: readonly DropZoneRejection[]) => string
  formatFileState?: (state: DropZoneFileState) => string
  getFileState?: (file: File) => DropZoneFileState | undefined
  locale?: string
  name?: string
  form?: string
  accept?: string
  multiple?: boolean
  maxSize?: number
  maxFiles?: number
  required?: boolean
  disabled?: boolean
  disabledMessage?: string
  mode?: 'input' | 'field' | 'dropzone'
  status?: FieldStatus
}>(), { mode: 'input' })
const zoneProps = computed(() => {
  const { mode, changeAction, ...zone } = props
  return zone
})
const files = defineModel<File[]>({ default: () => [] })
const selectedFiles = computed(() => {
  const value: unknown = files.value
  if (Array.isArray(value)) return value
  return typeof File !== 'undefined' && value instanceof File ? [value] : []
})
const emit = defineEmits<{
  accept: [files: File[]]
  reject: [entries: DropZoneRejection[]]
  remove: [file: File]
  retry: [file: File]
  actionError: [error: unknown]
}>()
const pending = ref(false)
let actionRevision = 0
onScopeDispose(() => { actionRevision++ })

async function updateFiles(next: File[]) {
  files.value = next
  if (!props.changeAction) return
  const revision = ++actionRevision
  pending.value = true
  try {
    await props.changeAction(next)
  } catch (error) {
    if (actionRevision === revision) emit('actionError', error)
  } finally {
    if (actionRevision === revision) pending.value = false
  }
}
</script>

<template>
  <SDropZone v-bind="zoneProps" :model-value="selectedFiles" class="sy-file-input" :data-mode="mode === 'dropzone' ? mode : 'input'"
    file-input :compact="mode !== 'dropzone'" :loading="loading || pending" @update:model-value="updateFiles"
    @accept="emit('accept', $event)" @reject="emit('reject', $event)" @remove="emit('remove', $event)" @retry="emit('retry', $event)">
    <template v-for="(_, slot) in $slots" #[slot]="scope"><slot :name="slot" v-bind="scope ?? {}" /></template>
  </SDropZone>
</template>
