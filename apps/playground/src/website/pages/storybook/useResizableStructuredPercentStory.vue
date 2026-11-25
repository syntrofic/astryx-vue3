<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, defineComponent, h, onMounted, ref, shallowRef, watch, type PropType} from 'vue';
import {Layout, LayoutContent, LayoutPanel, ResizeHandle, percent, pixel, useResizable} from '@syntrofic/core';
import {observeResize} from '@syntrofic/core/utils';

const probes = [
  {kind: 'default-wide', width: 1000, resizedWidth: 500},
  {kind: 'default-narrow', width: 500, resizedWidth: 1000},
  {kind: 'minimum', width: 500, resizedWidth: 1000},
  {kind: 'maximum', width: 1000, resizedWidth: 500},
] as const;
type ProbeKind = typeof probes[number]['kind'];
const storageId = (kind: ProbeKind) => `storybook-structured-percent-${kind}`;
const storageKey = (kind: ProbeKind) => `astryx-resizable:${storageId(kind)}`;
const ready = ref(false);
const resized = ref(false);

onMounted(() => {
  try {
    for (const {kind} of probes) localStorage.removeItem(storageKey(kind));
  } catch {
    // The examples still work when storage is unavailable.
  }
  ready.value = true;
});

const Probe = defineComponent({
  props: {
    kind: {type: String as PropType<ProbeKind>, required: true},
    width: {type: Number, required: true},
  },
  setup(props) {
    const frame = shallowRef<HTMLDivElement | null>(null);
    const content = shallowRef<{el?: HTMLElement} | null>(null);
    const scrollable = ref(false);
    const isDefault = props.kind.startsWith('default');
    const isMinimum = props.kind === 'minimum';
    const region = useResizable({
      ...(isDefault
        ? {defaultSize: percent(40, {min: pixel(333)})}
        : isMinimum
          ? {defaultSize: 0, minSize: percent(40, {min: pixel(333)})}
          : {defaultSize: 500, maxSize: percent(10, {max: pixel(400)})}),
      containerRef: frame, direction: 'horizontal', autoSaveId: storageId(props.kind),
    });
    const resolvedBound = computed(() => isDefault ? undefined
      : isMinimum ? region.props._minSizePx : region.props._maxSizePx);
    watch(() => content.value?.el, (node, _, cleanup) => {
      if (!node) return;
      function measure() {
        if (!node) return;
        const overflowY = getComputedStyle(node).overflowY;
        scrollable.value = ['auto', 'scroll', 'overlay'].includes(overflowY)
          && node.scrollHeight > node.clientHeight + 1;
      }
      cleanup(observeResize(node, measure));
    }, {flush: 'post'});

    const label = isDefault ? 'defaultSize: percent(40, {min: pixel(333)})'
      : isMinimum ? 'minSize: percent(40, {min: pixel(333)})'
        : 'maxSize: percent(10, {max: pixel(400)})';

    return () => h('div', {
      ref: frame, class: 'percent-frame',
      style: {width: `${props.width}px`},
      'data-testid': `structured-percent-${props.kind}-frame`,
      'data-width': props.width, 'data-size': region.size,
      'data-resolved-bound': resolvedBound.value, 'data-storage-key': storageKey(props.kind),
    }, [
      h('div', {class: 'percent-card'}, [
        h('strong', `${props.width}px outer / ${props.width - 2}px content`),
        h('div', [h('code', label)]),
        h('div', `${Math.round(region.size)}px selected${resolvedBound.value == null ? ' initially'
          : ` · ${Math.round(resolvedBound.value)}px resolved bound`}`),
      ]),
      h('div', {style: {height: '80px'}}, [
        h(Layout, {height: 'fill'}, {
          start: () => [
            h(LayoutPanel, {
              width: region.size, hasDivider: false, isScrollable: false,
              'data-testid': `structured-percent-${props.kind}-panel`,
            }, {default: () => `${Math.round(region.size)}px`}),
            h(ResizeHandle, {
              direction: 'horizontal', hasDivider: true,
              label: `Resize structured percent ${props.kind} example`, resizable: region.props,
            }),
          ],
          content: () => h(LayoutContent, {
            ref: content,
            'data-testid': `structured-percent-${props.kind}-content`,
            role: scrollable.value ? 'region' : undefined,
            label: scrollable.value ? `Structured percent ${props.kind.replaceAll('-', ' ')} details` : undefined,
            tabindex: scrollable.value ? 0 : -1,
          }, {default: () => isDefault
            ? 'Later basis changes do not rescale this selected pixel size.'
            : 'The percentage bound follows later basis changes.'}),
        }),
      ]),
    ]);
  },
});
</script>

<template>
  <div v-if="ready" class="structured-percent-grid" data-testid="structured-percent-sizing">
    <button type="button" data-testid="structured-percent-toggle-bases" @click="resized = !resized">
      {{ resized ? 'Restore initial bases' : 'Change bases' }}
    </button>
    <Probe v-for="probe in probes" :key="probe.kind" :kind="probe.kind"
      :width="resized ? probe.resizedWidth : probe.width" />
  </div>
</template>

<style scoped>
.structured-percent-grid {display: grid; gap: var(--spacing-4);}
.structured-percent-grid :deep(.percent-frame) {
  box-sizing: border-box;
  height: 180px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
  overflow: hidden;
}
.structured-percent-grid :deep(.percent-card) {
  margin: var(--spacing-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
  background-color: var(--color-background-card);
}
</style>
