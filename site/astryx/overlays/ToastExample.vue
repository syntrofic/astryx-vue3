<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, h, ref } from 'vue'
import { SButton, SCard, SInput, SLink, SStack, SSwitch, SToast, useToast } from '../../../src'

const props = defineProps<{ example: string }>()
const toast = useToast()
const rowGap = 'var(--sy-astryx-spacing-3)'
const persistent = (body: string) => toast({ body, isAutoHide: false })
const messages = [
  { body: 'Changes saved.', type: 'info' },
  { body: 'Failed to upload file.', type: 'error' },
  { body: 'Message sent to Sarah Chen.', type: 'info' },
] as const
let count = 0
let dismiss: (() => void) | undefined
const name = ref('Ada Lovelace')
const saved = ref('Ada Lovelace')
const undo = ref('Ada Lovelace')
const failed = ref(false)
const dedup = computed(() => props.example === 'ToastDeduplication')

function offline() {
  toast({ body: 'You are offline', uniqueID: 'offline', collisionBehavior: 'ignore', isAutoHide: false })
}
function upload() {
  toast({ body: 'Uploading… ' + Math.floor(Math.random() * 100) + '%',
    uniqueID: 'upload-progress', collisionBehavior: 'overwrite', isAutoHide: false })
}
function hide() {
  dismiss?.()
  dismiss = undefined
}
function save() {
  if (failed.value) {
    toast({ type: 'error', body: 'Could not save settings', uniqueID: 'settings-save' })
    return
  }
  const previous = name.value === saved.value ? undo.value : saved.value
  undo.value = previous
  saved.value = name.value
  const close = toast({ body: 'Settings saved', uniqueID: 'settings-save',
    endContent: h(SButton, { label: 'Undo', variant: 'ghost', size: 'sm', onClick() {
      name.value = previous
      saved.value = previous
      close()
    } }),
  })
}
</script>

<template>
  <SCard v-if="example === 'useToastHookUsage'" :width="360" max-width="100%" :padding="4">
    <SStack :gap="rowGap">
      <SInput v-model="name" label="Display name" />
      <SSwitch v-model="failed" label="Simulate a failed save" />
      <SButton label="Save" @click="save" />
    </SStack>
  </SCard>
  <SStack v-else :gap="rowGap">
    <template v-if="example === 'ToastAction'">
      <SToast title="Item deleted" inline :open="true" @update:open="() => {}">
        <template #end>
          <SButton label="Undo" variant="secondary" size="sm" @click="toast({ body: 'Undo successful', type: 'info' })" />
        </template>
      </SToast>
      <SToast title="Your report is ready." inline :open="true" @update:open="() => {}">
        <template #end><SLink href="#" underline>View report</SLink></template>
      </SToast>
    </template>
    <template v-else-if="dedup || example === 'ToastDismiss'">
      <SToast :title="dedup ? 'You are offline' : 'Uploading file…'" inline :open="true" @update:open="() => {}" />
      <SStack direction="horizontal" :gap="rowGap" v-align="center" wrap>
        <SButton v-if="dedup" label="Offline (ignore)" variant="secondary" size="sm" @click="offline" />
        <SButton v-if="dedup" label="Progress (overwrite)" variant="secondary" size="sm" @click="upload" />
        <SButton v-if="!dedup" label="Show toast" variant="secondary" size="sm" @click="dismiss = persistent('Uploading file…')" />
        <SButton v-if="!dedup" label="Dismiss via code" variant="ghost" size="sm" @click="hide" />
      </SStack>
    </template>
    <template v-else-if="example === 'ToastStacking'">
      <SToast v-for="message in messages" :key="message.body" :title="message.body" inline :open="true"
        :tone="message.type === 'error' ? 'danger' : 'neutral'" @update:open="() => {}" />
      <div><SButton label="Show toast" variant="secondary" size="sm" @click="toast(messages[count++ % messages.length])" /></div>
    </template>
    <template v-else-if="example === 'ToastTypes'">
      <SToast title="Changes saved successfully." inline :open="true" @update:open="() => {}">
        <template #end><SButton label="Show toast" variant="ghost" size="sm" @click="toast({ body: 'Changes saved successfully.' })" /></template>
      </SToast>
      <SToast title="Failed to save changes." tone="danger" inline :open="true" @update:open="() => {}">
        <template #end><SButton label="Show toast" variant="ghost" size="sm" @click="toast({ body: 'Failed to save changes.', type: 'error' })" /></template>
      </SToast>
    </template>
    <SToast v-else title="Document saved successfully" inline :open="true" @update:open="() => {}">
      <template #end><SButton label="Show toast" variant="ghost" size="sm" @click="toast({ body: 'Document saved successfully' })" /></template>
    </SToast>
  </SStack>
</template>
