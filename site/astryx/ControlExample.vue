<script setup lang="ts">
// Ported from Astryx's CheckboxInput, FileInput, and AlertDialog examples.
// Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { SAlertDialog, SCheckbox, SFileInput, SSeparator, SStack } from '../../src'

defineProps<{ id: string }>()
const notifications = reactive([
  { label: 'Email notifications', checked: true },
  { label: 'Push notifications', checked: false },
  { label: 'SMS alerts', checked: true },
  { label: 'Slack messages', checked: false },
])
const checked = computed(() => notifications.filter(item => item.checked).length)
const all = computed(() => checked.value === notifications.length)
const indeterminate = computed(() => checked.value > 0 && !all.value)
const files = ref<File[]>([])
const modal = ref(false)
const waiting = ref(false)
const deleteItem = { title: 'Delete item?', confirmLabel: 'Delete',
  description: 'This action cannot be undone. The item and all its data will be permanently removed.' }
let timer: ReturnType<typeof setTimeout> | undefined

function selectAll(value: boolean | undefined) {
  for (const option of notifications) option.checked = Boolean(value)
}
function revoke() {
  waiting.value = true
  timer = setTimeout(() => { waiting.value = false }, 2000)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <SStack v-if="id === 'CheckboxInputIndeterminateState'" gap="var(--sy-space-3)">
    <SCheckbox :model-value="all" :indeterminate="indeterminate" label="Select all notifications"
      :description="checked + ' of ' + notifications.length + ' enabled'" @update:model-value="selectAll" />
    <SSeparator />
    <SStack gap="var(--sy-space-3)">
      <SCheckbox v-for="option in notifications" :key="option.label" v-model="option.checked" :label="option.label" />
    </SStack>
  </SStack>
  <SStack v-else-if="id === 'FileInputBasic' || id === 'FileInputShowcase'" width="350px" max-width="100%">
    <SFileInput v-if="id === 'FileInputBasic'" v-model="files" mode="dropzone" label="Resume" accept=".pdf,.docx"
      description="PDF or Word document, up to 5 MB" :max-size="5 * 1024 * 1024" />
    <SFileInput v-else v-model="files" mode="dropzone" label="Upload file" description="Drag files here or click to browse" />
  </SStack>
  <template v-else-if="id === 'AlertDialogDeleteConfirmation'">
    <SAlertDialog open inline v-bind="deleteItem" :close-on-confirm="false" @confirm="modal = true" />
    <SAlertDialog v-model:open="modal" v-bind="deleteItem" />
  </template>
  <SAlertDialog v-else open inline title="Revoke access?"
    description="This user will immediately lose access to all shared resources." confirm-label="Revoke"
    :pending="waiting" :close-on-confirm="false" @confirm="revoke" />
</template>
