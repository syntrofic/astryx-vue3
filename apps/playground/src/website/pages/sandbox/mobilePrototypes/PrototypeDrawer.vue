<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {ref} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {Text} from '@syntrofic/core/Text';
import PrototypeScrim from './PrototypeScrim.vue';
import {createPrototypeDrag, dragSlop, projectionTime, usePrototypePresence} from './prototypeOverlay';

const props = withDefaults(defineProps<{
  open: boolean; side?: 'start' | 'end'; width?: number; title?: string; scrim?: boolean; showClose?: boolean;
}>(), {side: 'start', width: 300, scrim: true, showClose: undefined});
const emit = defineEmits<{close: []}>();
const close = () => emit('close');
const {mounted, shown, exited} = usePrototypePresence(() => props.open, close);
const panel = ref<HTMLElement | null>(null);
const offset = ref(0);
const dragging = ref(false);
const drag = createPrototypeDrag();

function start(event: PointerEvent) {
  if (event.button > 0 || drag.pointer !== -1) return;
  drag.start(event, event.clientX);
}
function move(event: PointerEvent) {
  if (event.pointerId !== drag.pointer) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.active) {
    if (Math.abs(dx) < dragSlop && Math.abs(dy) < dragSlop) return;
    if (Math.abs(dy) > Math.abs(dx)) {
      drag.end();
      return;
    }
  }
  drag.move(event, event.clientX);
  dragging.value = true;
  offset.value = props.side === 'start' ? Math.min(0, dx) : Math.max(0, dx);
}
function end(event: PointerEvent) {
  if (drag.pointer !== event.pointerId || !drag.end()) return;
  dragging.value = false;
  const projected = (offset.value + drag.speed * projectionTime) * (props.side === 'start' ? -1 : 1);
  if (event.type !== 'pointercancel' && projected > Math.max(60, (panel.value?.offsetWidth ?? 300) * .4)) close();
  offset.value = 0;
}
</script>

<template>
  <template v-if="mounted">
    <PrototypeScrim v-if="scrim" :shown="shown" :opacity="Math.max(0, 1 - Math.abs(offset) / Math.min(width, 320))" :animate="!dragging" @click="close" />
    <div ref="panel" class="prototype-drawer" role="dialog" :aria-modal="scrim" :aria-label="title" :style="{
      left: side === 'start' ? 0 : undefined, right: side === 'end' ? 0 : undefined,
      width: Math.min(width, 320) + 'px',
      transform: shown ? 'translateX(' + offset + 'px)' : side === 'start' ? 'translateX(-100%)' : 'translateX(100%)',
      transition: dragging ? 'none' : undefined,
    }" @transitionend.self="exited" @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end">
      <div v-if="title != null || $slots.title" class="prototype-drawer__header">
        <slot name="title"><Text type="large" weight="semibold">{{ title }}</Text></slot>
        <IconButton v-if="scrim && (showClose ?? side === 'end')" label="Close" :icon="null" variant="ghost" size="sm" @click="close">
          <template #icon><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 6 12 12M18 6 6 18" /></svg></template>
        </IconButton>
      </div>
      <div class="prototype-drawer__body"><slot /></div>
    </div>
  </template>
</template>

<style scoped>
.prototype-drawer { box-sizing: border-box; position: absolute; inset-block: 0; max-width: 85%; z-index: 11; display: flex; flex-direction: column; background: var(--color-background-surface); box-shadow: var(--shadow-high); transition: transform .3s cubic-bezier(.32,.72,0,1); padding-block: 44px 28px; touch-action: pan-y; }
.prototype-drawer__header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 8px 12px 16px; border-bottom: 1px solid var(--color-border); }
.prototype-drawer__body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px; }
</style>
