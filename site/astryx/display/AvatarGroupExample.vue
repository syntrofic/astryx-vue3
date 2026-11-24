<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed } from 'vue'
import { SAvatarGroup, SAvatarGroupOverflow, SStack, SText } from '../../../src'
import type { AvatarPerson } from '../../../src/components/SAvatarGroup.vue'

const props = defineProps<{ example: string }>()
const people = [
  { id: 'alex', name: 'Alex Daniels' },
  { id: 'ann', name: 'Ann Smith' },
  { id: 'carol', name: 'Carol Davis' },
  { id: 'gina', name: 'Gina Wilson' },
  { id: 'eve', name: 'Eve Park' },
]
const photos = [
  { name: 'Ami Pena', file: 'Ami-Pena' },
  { name: 'Drew Young', file: 'Drew-Young' },
  { name: 'Gabriela Fernandez', file: 'Gabriela-Fernandez' },
  { name: 'Jihoo Song', file: 'Jihoo-Song' },
  { name: 'Nam Tran', file: 'Nam-Tran' },
].map(({ name, file }) => ({ id: file, name, src: '/astryx-assets/DATA-' + file + '.png' }))
const trio = people.slice(0, 3)
const profiles = trio.map(person => ({ ...person, href: '/team/' + person.id }))
type Group = { label: string; items: AvatarPerson[]; overflow?: number; count?: string; small?: boolean; active?: boolean }
const groups: Record<string, Group[]> = {
  AvatarGroup: [
    { label: 'Team members', items: photos, overflow: 3 },
    { label: 'Larger group', items: photos.slice(0, 3), overflow: 8 },
  ],
  AvatarGroupShowcase: [
    { label: 'Team members', items: people },
    { label: 'With overflow', items: trio, overflow: 2 },
  ],
  AvatarGroupInteractive: [
    { label: 'Reviewers', items: profiles, overflow: 15, active: true },
    { label: 'Compact, static', items: trio, overflow: 15, small: true },
  ],
  AvatarGroupOverflowDefault: [{ label: 'Reviewers', items: trio, overflow: 2 }],
  AvatarGroupOverflowCustomText: [{ label: 'Team members', items: trio, overflow: 12, count: '12+' }],
  AvatarGroupOverflowShowcase: [
    { label: 'Default overflow', items: trio, overflow: 5 },
    { label: 'Custom count text', items: trio.slice(0, 2), overflow: 12, count: '12+' },
  ],
}
const rows = computed(() => groups[props.example] ?? [])
</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-8)">
    <SStack v-for="row in rows" :key="row.label" gap="var(--sy-astryx-spacing-3)">
      <SText type="supporting" color="secondary">{{ row.label }}</SText>
      <SAvatarGroup :items="row.items" :size="row.small ? 'sm' : 'lg'"
        :label="row.small ? 'Attendees' : row.label"
        :total="row.items.length + (row.overflow ?? 0)" :overflow-interactive="row.active">
        <template v-if="row.count" #count="{ count, size, label }">
          <SAvatarGroupOverflow :count="count" :size="size" :label="label">{{ row.count }}</SAvatarGroupOverflow>
        </template>
      </SAvatarGroup>
    </SStack>
  </SStack>
</template>
