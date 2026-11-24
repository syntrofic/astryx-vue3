<script setup lang="ts">
// Work item port from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref, shallowRef } from 'vue'
import { SAvatarGroup, SBreadcrumbs, SButton, SDateField, SHeading, SMetadataList, SMetadataListItem, SSelect, SSeparator, SStack, SText,
  STokenizer, SWorkItemDetail, parseCalendarDate, useImperativeAlertDialog, useToast, type CommentThread, type DateValue,
  type WorkItemActivity, type WorkItemData } from '../src'
import fixtures from './astryx-offerings-data.json'

const data = fixtures['work-item-detail']
const props = defineProps<{ kind?: string }>()
const description = [
  'Reduce the drop-off between account creation and first meaningful action in a new workspace. Recent cohorts activate at 42 percent by day seven, and interview evidence points to an empty starting state and a long welcome sequence as the two largest contributors.',
  'Ship a revised flow that shortens the sequence, seeds every new workspace with a sample project, and measures activation as the percentage of workspaces that reach three completed actions in the first three days.',
]
const criteria = [
  'Day-seven activation rises from 42 to 55 percent for new workspaces in the variant.',
  'Median time to first completed action drops below eight minutes.',
  'No regression in day-thirty retention.',
]
const originalText = description.join('\n\n')
const item = ref<WorkItemData>({
  id: 'PLT-247', title: 'Refresh onboarding flow for workspaces', status: 'in_progress', description: originalText,
  subtasks: data.SUBTASKS.map(task => ({ id: String(task.id), title: task.title, done: task.isDone })),
  attachments: data.ATTACHMENTS.map(file => ({ id: file.id, name: file.title, detail: file.subtitle, href: file.href })),
  links: data.LINKED_ITEMS.map(link => ({ ...link, title: link.id + ' · ' + link.title, href: '#' })),
})
const statuses = [
  { value: 'todo', label: 'To Do' }, { value: 'in_progress', label: 'In Progress' },
  { value: 'in_review', label: 'In Review' }, { value: 'done', label: 'Done' },
]
const owners = [{ value: 'priya-shah', label: 'Priya Shah' }, { value: 'marcus-chen', label: 'Marcus Chen' }, { value: 'sofia-alvarez', label: 'Sofia Alvarez' }]
const tags = data.LABEL_OPTIONS.map(({ id: value, label }) => ({ value, label }))
const owner = ref('priya-shah')
const priority = ref('high')
const due = shallowRef<DateValue>(parseCalendarDate('2026-03-18'))
const selectedTags = ref(tags.map(item => item.value))
const showDetails = ref(true)
const watchers = data.WATCHERS.map(name => ({ id: name, name }))
const threads = ref<CommentThread[]>(data.ACTIVITY.filter(row => row.kind === 'comment').map(row => ({
  id: 'activity-' + row.id, label: row.author + ' comment',
  messages: [{ id: String(row.id), author: row.author, text: row.body, createdAt: new Date(row.time).toISOString().slice(0, 10) }],
})))
const activity = ref<WorkItemActivity[]>(data.ACTIVITY.filter(row => row.kind === 'event').map(row => ({
  id: String(row.id), title: row.author + ' ' + row.body, time: row.time,
})))
const breadcrumbs = [{ id: 'tasks', label: 'All Tasks', href: '#' }, { id: 'task', label: 'PLT-247' }, { id: 'onboarding', label: 'Platform / Onboarding' }]
const selectedStatus = computed(() => statuses.find(choice => choice.value === item.value.status)?.label ?? item.value.status)
const selectedOwner = computed(() => owners.find(choice => choice.value === owner.value)?.label ?? owner.value)
const selectedPriority = computed(() => data.PRIORITY_OPTIONS.find(choice => choice.value === priority.value)?.label ?? priority.value)
const toast = useToast()
const { show: confirm, element: Confirmation } = useImperativeAlertDialog()
let sequence = 0
function record(title: string) {
  const id = 'event-' + ++sequence
  activity.value = [...activity.value, { id, title, time: new Date() }]
  return id
}
function changeStatus(status?: string) {
  if (!status || status === item.value.status) return
  item.value = { ...item.value, status }
  record('Changed status to ' + selectedStatus.value)
}
function attach(files: readonly File[]) {
  const additions = files.map(file => ({ id: record('Attached ' + file.name), name: file.name, detail: Math.ceil(file.size / 1024) + ' KB' }))
  item.value = { ...item.value, attachments: [...item.value.attachments ?? [], ...additions] }
}
function removeAttachment(id: string, name: string) {
  confirm({ title: 'Remove attachment?', description: name, confirmLabel: 'Remove', onConfirm: () => {
    item.value = { ...item.value, attachments: item.value.attachments?.filter(file => file.id !== id) }
    record('Removed ' + name)
  } })
}
function addComment(text: string) {
  const id = record('Added a comment')
  threads.value = [...threads.value, { id, label: 'Comment', messages: [{ id, author: 'You', text }] }]
}
function reply(thread: CommentThread, text: string) {
  const id = record('Replied to a comment')
  threads.value = threads.value.map(item => item.id === thread.id ? { ...item, messages: [...item.messages, { id, author: 'You', text }] } : item)
}
function resolve(thread: CommentThread, done: boolean) {
  record(done ? 'Resolved a comment' : 'Reopened a comment')
  threads.value = threads.value.map(item => item.id === thread.id ? { ...item, resolved: done } : item)
}
const headerActions = [{ name: 'Watch', icon: 'template:eye' }, { name: 'Share', icon: 'template:share' }, { name: 'Notify', icon: 'template:bell' }]
</script>

<template>
  <SWorkItemDetail v-model="item" :statuses="statuses" :threads="threads" :activity="activity" locale="en-US" :hide-properties="!showDetails"
    :labels="{ relations: 'Linked items' }" @attach="attach" @comment="addComment" @reply="reply" @resolve="resolve">
    <template #before-header>
      <SBreadcrumbs :items="breadcrumbs" separator="|" label="Task path" />
    </template>
    <template #header-actions>
      <SStack direction="horizontal" :gap="6" align="end" wrap>
        <SButton v-for="action in headerActions" :key="action.name" :label="action.name" :icon="action.icon" icon-only variant="secondary" size="sm"
          @click="toast({ body: 'Demo: ' + action.name + ' would happen here', uniqueID: 'header-' + action.name })" />
        <SButton :label="showDetails ? 'Hide details' : 'Show details'" icon="template:rectangle-group" variant="secondary" size="sm" @click="showDetails = !showDetails" />
      </SStack>
      <SStack direction="horizontal" :gap="8" align="end" wrap class="work-item-controls">
        <SSelect :model-value="item.status" label="Status" :options="statuses" @update:model-value="changeStatus" />
        <SSelect v-model="priority" label="Priority" :options="data.PRIORITY_OPTIONS" />
        <SSelect v-model="owner" label="Assignee" :options="owners" />
        <STokenizer v-model="selectedTags" :options="tags" label="Labels" />
      </SStack>
    </template>
    <template #description>
      <SStack v-if="item.description === originalText" direction="vertical" :gap="10">
        <SText v-for="paragraph in description" :key="paragraph" type="body" display="block">{{ paragraph }}</SText>
        <SHeading :level="4" :accessibility-level="3">Success criteria</SHeading>
        <ul><li v-for="criterion in criteria" :key="criterion">{{ criterion }}</li></ul>
      </SStack>
      <SText v-else type="body" display="block">{{ item.description }}</SText>
    </template>
    <template #task-end="{ task }">
      <SText type="supporting">{{ data.SUBTASKS.find(row => String(row.id) === task.id)?.assignee }}</SText>
      <SText type="supporting">{{ data.SUBTASKS.find(row => String(row.id) === task.id)?.due }}</SText>
    </template>
    <template #attachment-end="{ file }">
      <SButton :label="'Remove ' + file.name" icon="trash" icon-only variant="ghost" size="sm" @click="removeAttachment(file.id, file.name)" />
    </template>
    <template #properties>
      <SMetadataList>
        <SMetadataListItem label="Status">{{ selectedStatus }}</SMetadataListItem>
        <SMetadataListItem label="Priority">{{ selectedPriority }}</SMetadataListItem>
        <SMetadataListItem label="Assignee">{{ selectedOwner }}</SMetadataListItem>
        <SMetadataListItem label="Reporter">Sofia Alvarez</SMetadataListItem>
        <SMetadataListItem label="Start date">Mar 2, 2026</SMetadataListItem>
        <SMetadataListItem label="Sprint">Sprint 24 · Mar 2 – Mar 15</SMetadataListItem>
        <SMetadataListItem label="Parent">PLT-192 · Activation initiative</SMetadataListItem>
        <SMetadataListItem label="Team">Platform · Growth pod</SMetadataListItem>
      </SMetadataList>
      <SDateField v-model="due" label="Due date" />
      <SSeparator />
      <SHeading :level="3">Watchers</SHeading>
      <SAvatarGroup :items="watchers" label="Watchers" size="md" />
    </template>
  </SWorkItemDetail>
  <Confirmation />
</template>

<style scoped>
.work-item-controls { flex-basis: 100%; }
</style>
