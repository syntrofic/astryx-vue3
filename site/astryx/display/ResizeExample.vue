<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, useId, useTemplateRef } from 'vue'
import { SButton, SCard, SHeading, SLayoutContent, SLayoutPanel, SResizeHandle, SStack, SText, useResizable } from '../../../src'

const props = defineProps<{ example: string }>()
const collapsible = computed(() => props.example === 'ResizableSidebar')
const frame = useTemplateRef<HTMLDivElement>('frame')
const pane = useId()
const sidebar = useResizable(() => collapsible.value
  ? { containerRef: frame, defaultSize: 240, minSize: 160, maxSize: 360, collapsible: true, snaps: [200, 280] }
  : { containerRef: frame, defaultSize: 200, minSize: 120, maxSize: '66%' })
const { size, isCollapsed, expand } = sidebar
</script>

<template>
  <SCard variant="muted" :width="collapsible ? 500 : 600" max-width="100%">
    <div ref="frame" class="resizable-example" :style="{ height: collapsible ? '240px' : '280px' }">
      <SLayoutPanel :id="pane" :width="size" :has-divider="false" :padding="0" :inert="isCollapsed">
        <SStack v-if="!isCollapsed" direction="vertical" :gap="8">
          <SHeading v-if="!collapsible" :level="4">Sidebar</SHeading>
          <SText color="secondary">{{ Math.round(size) }}px wide</SText>
        </SStack>
      </SLayoutPanel>
      <SResizeHandle :controls="pane" label="Resize sidebar" :resizable="sidebar" has-divider position="inline" />
      <SLayoutContent :padding="12">
        <SStack direction="vertical" :gap="8">
          <SHeading v-if="!collapsible" :level="4">Content</SHeading>
          <SText color="secondary">{{ collapsible
            ? 'Drag the handle — it snaps at 200px and 280px. Drag all the way left to collapse the sidebar.'
            : 'Drag the handle to resize the sidebar.' }}</SText>
          <SButton v-if="isCollapsed" label="Expand sidebar" variant="secondary" size="sm" @click="expand" />
        </SStack>
      </SLayoutContent>
    </div>
  </SCard>
</template>

<style scoped>
.resizable-example { display: flex; align-items: stretch; min-inline-size: 0; }
.resizable-example :deep(.sy-layout-panel) { flex: none; min-inline-size: 0; overflow: hidden; }
.resizable-example :deep(.sy-layout-content) { flex: 1; min-inline-size: 0; }
</style>
