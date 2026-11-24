<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SBadge, SButton, SDrawer, SHeading, SInput, SSeparator, SStack, SText } from '../../../src'
import type { PanelSnapPoint } from '../../../src'

const props = defineProps<{ example: string }>()
const open = ref(false)
const modal = ref(true)
const width = ref<PanelSnapPoint>(320)
const name = ref('web-prod-04')
const owner = ref('Platform team')
const form = computed(() => props.example === 'DrawerForm')
const start = computed(() => props.example === 'DrawerStart')
const widths = computed(() => props.example === 'DrawerWidths')
const scrim = computed(() => props.example === 'DrawerScrim')
const subtitle = computed(() => props.example === 'DrawerHeaderSubtitleEndContent')
const staticHeader = computed(() => props.example === 'DrawerHeaderShowcase')
const title = computed(() => form.value ? 'Edit host' : start.value ? 'Navigation' : widths.value ? 'Width budget'
  : scrim.value ? modal.value ? 'Edit details' : 'Inspector' : subtitle.value ? 'web-prod-04' : 'Details')
const trigger = computed(() => form.value ? 'Edit host' : start.value ? 'Open start drawer' : subtitle.value ? 'Open host details' : 'Open drawer')
const extent = computed(() => widths.value ? width.value : start.value || form.value || scrim.value ? undefined : 360)
const message = computed(() => {
  if (start.value) return "The start edge follows the page's writing direction."
  if (widths.value) return 'Width: ' + (typeof width.value === 'number' ? width.value + 'px' : width.value)
  if (scrim.value) return modal.value ? 'The scrim blocks the page behind this modal drawer.'
    : 'The page behind this non-modal drawer stays interactive.'
  if (subtitle.value) return 'All 6 instances are passing readiness checks.'
  if (props.example === 'DrawerHeaderWithCloseButton') return 'Passing onOpenChange renders the close button, which calls it with false.'
  return 'Close with Escape, the scrim, or the close button.'
})
function show(nextModal = true) {
  modal.value = nextModal
  open.value = true
}
function showWidth(value: PanelSnapPoint) {
  width.value = value
  show()
}
</script>

<template>
  <div v-if="staticHeader" class="drawer-header-preview">
    <header>
      <div>
        <SHeading :level="2">Host details</SHeading>
        <SText size="sm" color="secondary">web-prod-04</SText>
      </div>
      <SButton label="Close" icon="close" tooltip="Close" variant="ghost" size="sm" icon-only />
    </header>
    <SSeparator />
    <div class="drawer-header-preview__body">
      <SText type="body" color="secondary">Drawer body content goes here.</SText>
    </div>
  </div>
  <template v-else>
    <SStack v-if="widths" direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap>
      <SButton label="320px" @click="showWidth(320)" />
      <SButton label="32rem" @click="showWidth('32rem')" />
      <SButton label="50%" @click="showWidth('50%')" />
    </SStack>
    <SStack v-else-if="scrim" direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap>
      <SButton label="Open modal drawer" @click="show()" />
      <SButton label="Open non-modal drawer" @click="show(false)" />
    </SStack>
    <SButton v-else :label="trigger" @click="show()" />
    <SDrawer v-model:open="open" :title="title" :description="subtitle ? 'us-east-1' : undefined" :side="start ? 'start' : 'end'"
      :extent="extent" :purpose="form ? 'form' : 'info'" :modal="modal">
      <template v-if="subtitle" #header-end><SBadge label="Healthy" tone="success" /></template>
      <SStack v-if="form" gap="var(--sy-astryx-spacing-4)">
        <SInput v-model="name" label="Name" />
        <SInput v-model="owner" label="Owner" />
      </SStack>
      <SText v-else type="body">{{ message }}</SText>
      <template v-if="form" #footer="{ close }">
        <SButton label="Cancel" variant="secondary" @click="close" />
        <SButton label="Save" variant="primary" @click="close" />
      </template>
    </SDrawer>
  </template>
</template>

<style scoped>
.drawer-header-preview {
  box-sizing: border-box;
  width: min(360px, 100%);
  border: 1px solid var(--sy-border);
  background: var(--sy-astryx-color-background-card);
}
.drawer-header-preview > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sy-astryx-spacing-4);
}
.drawer-header-preview__body {
  margin: var(--sy-astryx-spacing-4);
  padding: var(--sy-astryx-spacing-4);
  background: var(--sy-astryx-color-background-muted);
}
</style>
