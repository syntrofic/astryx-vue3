<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { defineComponent, h, reactive, ref, useId } from 'vue'
import {
  SAlertDialog, SAspectRatio, SButton, SCard, SCenter, SCheckbox, SHeading, SIcon, SList, SListItem, SPopover,
  SSection, SSeparator, SSheet, SStack, SText, STooltip, useHoverCard, useLayer, useOverlay, usePopover, useToast, useTooltip,
} from '../../../src'

defineProps<{ example: string }>()
const toast = useToast()
const open = ref(false)
const popoverTitle = useId()
const gap = 'var(--sy-astryx-spacing-2)'
const wideGap = 'var(--sy-astryx-spacing-4)'
const defaultFilters = { active: true, archived: false, drafts: true, shared: false }
const filters = reactive({ ...defaultFilters })
const actions = [
  ['user', 'Assign owner', 'Route follow-up to a teammate.'],
  ['tag', 'Add label', 'Group this item with related work.'],
  ['calendar', 'Set due date', 'Pick a reminder for review.'],
]
const tip = useTooltip({ placement: 'above', delay: 100 })
const TipOverlay = defineComponent(() => () => tip.renderTooltip('Tooltip via hook'))
const profile = useHoverCard({ placement: 'below', alignment: 'center', delay: 100, isDefaultOpen: true, label: 'Alex Morgan' })
const ProfileOverlay = defineComponent(() => () => profile.renderHoverCard(h(SStack, { gap: 'var(--sy-astryx-spacing-1)' }, () => [
  h(SText, { type: 'body', weight: 'bold' }, () => 'Alex Morgan'),
  h(SText, { type: 'body', color: 'secondary' }, () => 'Staff designer · Product systems'),
  h(SText, { type: 'body', color: 'secondary' }, () => 'Owns interaction patterns for overlays and navigation.'),
])))
const layer = useLayer({ mode: 'context', lightDismiss: true })
const ContentLayer = defineComponent(() => () => layer.render(h(SCard, { padding: 3 }, () => [
  h(SStack, { gap: 'var(--sy-astryx-spacing-1)' }, () => [
    h(SText, { type: 'body', weight: 'bold' }, () => 'Anchored content'),
    h(SText, { type: 'body', color: 'secondary' }, () => 'useLayer provides positioning; you own semantics and surface.'),
  ]),
]), { placement: 'below', align: 'center' }))
const popover = usePopover({ label: 'Quick actions', contentId: popoverTitle, side: 'bottom', align: 'center' })
function togglePopover(event: MouseEvent) {
  if (popover.isOpen.value) popover.hide()
  else if (event.currentTarget instanceof HTMLElement) popover.show(event.currentTarget)
}
const hoverOverlay = useOverlay({
  showOn: 'hover', position: 'bottom', align: 'center',
  content: () => h(SButton, { label: 'Quick view', size: 'sm', variant: 'secondary',
    onClick: () => toast({ body: 'Demo: a quick view of the product would open here' }) }),
})
const HoverOverlay = defineComponent(() => () => hoverOverlay.element.value)
</script>

<template>
  <SCenter v-if="example === 'TooltipActionBarTooltips'">
    <SStack direction="horizontal" :gap="wideGap" wrap>
      <STooltip side="top" text="Save your changes">
        <template #trigger><SButton label="Save" @click="toast({ body: 'Demo: your changes would save here' })" /></template>
      </STooltip>
      <STooltip side="top" text="Discard changes">
        <template #trigger><SButton label="Cancel" @click="toast({ body: 'Demo: your changes would be discarded here' })" /></template>
      </STooltip>
      <STooltip side="top" text="Delete permanently">
        <template #trigger><SButton label="Delete" variant="danger" @click="open = true" /></template>
      </STooltip>
    </SStack>
    <SAlertDialog v-model:open="open" title="Delete this item?" description="This demo won't delete anything." confirm-label="Delete"
      @confirm="toast({ body: 'Demo: the item would be deleted here' })" />
  </SCenter>
  <SCenter v-else-if="example === 'TooltipHookUsage'">
    <SButton :ref="tip.ref" :aria-describedby="tip.describedBy" label="Using hook directly" /><TipOverlay />
  </SCenter>
  <SCenter v-else-if="example === 'HoverCardHookUsage'" :height="220">
    <SButton :ref="profile.ref" label="Hover profile" aria-haspopup="dialog"
      :aria-controls="profile.isOpen.value ? profile.describedBy : undefined" :aria-expanded="profile.isOpen.value" />
    <ProfileOverlay />
  </SCenter>
  <SCenter v-else-if="example === 'LayerHookUsage'" :height="220">
    <SButton :ref="layer.ref" :label="layer.isOpen.value ? 'Hide layer' : 'Show layer'"
      @click="layer.isOpen.value ? layer.hide() : layer.show()" />
    <ContentLayer />
  </SCenter>
  <SCenter v-else-if="example === 'PopoverHookUsage'" :height="240">
    <SButton label="Open actions" aria-haspopup="dialog" :aria-expanded="popover.isOpen.value" :aria-controls="popoverTitle" @click="togglePopover" />
    <component :is="popover.element">
      <SCard :width="220" :padding="3" variant="transparent">
        <SStack :gap="gap">
          <SText type="body" weight="bold">Quick actions</SText>
          <SButton label="Create task" size="sm" @click="toast({ body: 'Demo: a new task form would open here' })" />
          <SButton label="Share report" size="sm" variant="secondary" @click="toast({ body: 'Demo: share options would open here' })" />
        </SStack>
      </SCard>
    </component>
  </SCenter>
  <SPopover v-else-if="example === 'PopoverFilterPanel'" v-model:open="open" side="bottom" label="Filter" :width="240">
    <template #trigger><SButton label="Filter" /></template>
    <SStack gap="var(--sy-astryx-spacing-3)">
      <SHeading :level="4">Filter by status</SHeading><SSeparator />
      <SCheckbox v-model="filters.active" label="Active" />
      <SCheckbox v-model="filters.archived" label="Archived" />
      <SCheckbox v-model="filters.drafts" label="Drafts" />
      <SCheckbox v-model="filters.shared" label="Shared with me" />
      <SSeparator />
      <SStack direction="horizontal" :gap="gap" h-align="end">
        <SButton label="Apply" @click="open = false" /><SButton label="Reset" variant="ghost" @click="Object.assign(filters, defaultFilters)" />
      </SStack>
    </SStack>
  </SPopover>
  <SCard v-else-if="example === 'useOverlayHookUsage'" :width="280" :padding="0" max-width="100%" style="overflow: clip">
    <div :ref="hoverOverlay.containerRef" v-bind="hoverOverlay.containerProps">
      <a href="#ceramic-mug"><SAspectRatio :ratio="1">
        <img src="/astryx-assets/light-product-1.png" alt="Ceramic mug" style="width: 100%; height: 100%; object-fit: cover">
      </SAspectRatio></a>
      <HoverOverlay />
    </div>
    <SStack gap="var(--sy-astryx-spacing-1)" padding="var(--sy-astryx-spacing-3)">
      <SText id="ceramic-mug" type="body" weight="bold">Ceramic mug</SText>
      <SText type="supporting" color="secondary">$24</SText>
    </SStack>
  </SCard>
  <template v-else>
    <SButton label="Open project actions" @click="open = true" />
    <SSheet v-model:open="open" title="Project actions" height="hug" hide-title hide-close-button>
      <SSection padding-block="var(--sy-astryx-spacing-4)" padding-inline="var(--sy-astryx-spacing-1)">
        <SStack gap="var(--sy-astryx-spacing-3)">
          <SStack gap="var(--sy-astryx-spacing-1)" style="margin-inline-start: var(--sy-astryx-spacing-3)">
            <SHeading :level="3">Project actions</SHeading>
            <SText type="supporting" color="secondary">Use this modal touch surface when the task should move away from its trigger and stay close to the bottom edge.</SText>
          </SStack>
          <SList density="spacious">
            <SListItem v-for="[icon, label, description] in actions" :key="label" :label="label" :description="description"
              interactive @activate="open = false">
              <template #start><SIcon :name="'template:' + icon" size="md" color="secondary" /></template>
            </SListItem>
          </SList>
        </SStack>
      </SSection>
    </SSheet>
  </template>
</template>
