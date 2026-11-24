<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, defineComponent, h, type PropType } from 'vue'
import { SCard, SGrid, SHeading, SScrollableArea, SStack, SText } from '../../../src'

const props = defineProps<{ example: string }>()
type File = readonly [title: string, metadata: string]
const recent: File[] = [
  ['Q3 launch brief', 'Edited 2 days ago'], ['Pricing rework', 'Edited 3 days ago'],
  ['Onboarding flow v4', 'Edited 4 days ago'], ['Support macros', 'Edited last week'],
]
const shared: File[] = [
  ['Brand refresh', 'Priya Raman'], ['Checkout audit', 'Tomas Lindqvist'], ['Partner deck', 'Ines Okafor'],
  ['Research synthesis', 'Mei Watanabe'], ['Tax region notes', 'Hugo Bernard'], ['SSO rollout plan', 'Sofia Marchetti'],
]
const archived: File[] = [
  ['2025 roadmap', 'Archived in March'], ['Legacy pricing', 'Archived in March'], ['Old brand kit', 'Archived in January'],
  ['Beta feedback', 'Archived in January'], ['Q4 survey results', 'Archived in January'], ['Offsite agenda', 'Archived last year'],
]
const templates: File[] = [
  ['Weekly report', 'Used 24 times'], ['Launch checklist', 'Used 18 times'], ['Design review', 'Used 11 times'],
  ['Retro board', 'Used 9 times'], ['Project brief', 'Used 7 times'], ['Postmortem', 'Used 4 times'],
]
const overscroll = computed(() => props.example === 'ScrollableAreaOverscrollChaining')
const grouped = computed(() => props.example === 'ScrollableAreaStickyGroupHeaders')
const groupedSections = [
  { label: 'Recently opened', items: recent },
  { label: 'Shared with you', items: shared.slice(0, 4) },
  { label: 'Archived', items: archived.slice(0, 4) },
]
const scopedSections = computed(() => overscroll.value ? [
  { label: 'Shared with you', items: shared, contain: false },
  { label: 'Archived', items: archived, contain: true },
] : [
  { label: 'Shared with you', items: shared, contain: false },
  { label: 'Templates', items: templates, contain: true },
])
const FileGrid = defineComponent({
  props: { files: { type: Array as PropType<readonly File[]>, required: true } },
  setup: props => () => h(SGrid, { columns: 2, gap: 8 }, () => props.files.map(([title, metadata]) =>
    h(SCard, { key: title, variant: 'muted', padding: 12 }, () =>
      h(SStack, { direction: 'vertical', gap: 4 }, () => [
        h(SText, { weight: 'medium', maxLines: 1 }, () => title),
        h(SText, { type: 'supporting', maxLines: 1 }, () => metadata),
      ])))),
})
</script>

<template>
  <SCard :width="grouped ? 380 : 400" max-width="100%" :padding="0">
    <SScrollableArea label="Workspace files" role="region" :height="300" :padding="16">
      <SStack direction="vertical" :gap="2" :padding-block-end="overscroll ? 16 : 8">
        <SHeading :level="3">Workspace files</SHeading>
        <SText type="supporting">{{ overscroll ? 'Two sections, two edge policies' : grouped ? '12 files across 3 sections' : '18 files across 3 sections' }}</SText>
      </SStack>
      <template v-if="grouped">
        <section v-for="section in groupedSections" :key="section.label">
          <div class="file-heading"><SText type="label" color="secondary">{{ section.label }}</SText></div>
          <FileGrid :files="section.items" />
        </section>
      </template>
      <SStack v-else-if="overscroll" direction="vertical" :gap="16">
        <SStack v-for="section in scopedSections" :key="section.label" direction="vertical" :gap="8">
          <SText type="label" color="secondary">{{ section.label }}</SText>
          <SScrollableArea class="files-frame" :label="section.label" :height="150" :padding="8" :overscroll="section.contain ? 'contain' : 'allow'">
            <FileGrid :files="section.items" />
          </SScrollableArea>
          <SText type="supporting">Scroll past the end and the panel {{ section.contain ? 'stays where it is.' : 'keeps going.' }}</SText>
        </SStack>
      </SStack>
      <template v-else>
        <SScrollableArea v-for="section in scopedSections" :key="section.label" :label="section.label"
          :sticky-containment="section.contain ? 'always' : 'when-scrollable'">
          <div class="file-heading"><SText type="label" color="secondary">{{ section.label }}</SText></div>
          <FileGrid :files="section.items" />
        </SScrollableArea>
        <div class="file-heading"><SText type="label" color="secondary">Archived</SText></div>
        <FileGrid :files="archived" />
      </template>
    </SScrollableArea>
  </SCard>
</template>

<style scoped>
.file-heading {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  background: var(--sy-astryx-color-background-card);
  padding-block: var(--sy-astryx-spacing-2);
}
.files-frame {
  border: 1px solid var(--sy-border);
  border-radius: var(--sy-astryx-radius-element);
}
</style>
