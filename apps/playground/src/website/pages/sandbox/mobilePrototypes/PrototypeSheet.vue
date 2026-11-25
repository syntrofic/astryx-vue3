<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {computed, ref, watch} from 'vue';
import {Text} from '@syntrofic/core/Text';
import PrototypeScrim from './PrototypeScrim.vue';
import {createPrototypeDrag, dragSlop, observePrototypeSize, projectionTime, usePrototypePresence} from './prototypeOverlay';

const props = withDefaults(defineProps<{
  open: boolean; height?: 'hug' | 'capped' | 'tall'; title?: string; snapPoints?: readonly number[];
  defaultSnap?: number; scrim?: boolean; dismissible?: boolean;
}>(), {height: 'hug', defaultSnap: 0, scrim: true, dismissible: true});
const emit = defineEmits<{close: []}>();
const close = () => { if (props.dismissible) emit('close'); };
const {mounted, shown, exited} = usePrototypePresence(() => props.open, close, () => props.dismissible);
const sheet = ref<HTMLElement | null>(null);
const body = ref<HTMLElement | null>(null);
const host = computed(() => sheet.value?.parentElement ?? null);
const hostHeight = ref(0);
observePrototypeSize(host, element => { hostHeight.value = element.clientHeight; });
const snaps = computed(() => props.snapPoints ?? []);
const index = ref(props.defaultSnap);
watch(() => props.open, open => { if (open) index.value = props.defaultSnap; });
const current = computed(() => snaps.value[index.value] ?? snaps.value[0] ?? 0);
const max = computed(() => snaps.value.at(-1) ?? 0);
const effectiveScrim = computed(() => props.scrim && (props.dismissible || !snaps.value.length));
const offset = ref(0);
const dragHeight = ref<number | null>(null);
const dragging = ref(false);
const drag = createPrototypeDrag();
let fromGrip = false;
let startHeight = 0;
const resolve = (snap: number) => snap > 1 ? Math.min(snap, hostHeight.value) : snap * hostHeight.value;
const cssHeight = (snap: number) => snap > 1 ? `${snap}px` : `${snap * 100}%`;
const settledHeight = computed(() => {
  if (current.value <= 1 && hostHeight.value > 0) return `${resolve(current.value)}px`;
  return cssHeight(current.value);
});
const style = computed(() => ({
  transform: shown.value ? `translateY(${offset.value}px)` : 'translateY(100%)',
  height: dragHeight.value != null ? `${dragHeight.value}px` : max.value ? settledHeight.value : props.height === 'tall' ? '92%' : undefined,
  maxHeight: max.value ? cssHeight(max.value) : props.height === 'tall' ? '92%' : props.height === 'capped' ? '62%' : '90%',
  transition: dragging.value ? 'none' : undefined,
}));

function start(event: PointerEvent, grip: boolean) {
  if (event.button > 0 || drag.pointer !== -1 || (!grip && (body.value?.scrollTop ?? 0) > 0)) return;
  drag.start(event, event.clientY);
  fromGrip = grip;
  startHeight = resolve(current.value);
}

function move(event: PointerEvent) {
  if (event.pointerId !== drag.pointer) return;
  const dy = event.clientY - drag.y;
  if (!drag.active) {
    if (!fromGrip && ((body.value?.scrollTop ?? 0) > 0 || dy < -dragSlop)) {
      drag.end();
      return;
    }
    if (Math.abs(dy) < dragSlop) return;
  }
  drag.move(event, event.clientY);
  dragging.value = true;
  if (max.value) {
    const floor = props.dismissible ? 0 : resolve(snaps.value[0] ?? 0);
    dragHeight.value = Math.max(floor, Math.min(resolve(max.value), startHeight - dy));
  } else {
    offset.value = Math.max(0, dy);
  }
}

function end(event: PointerEvent) {
  if (drag.pointer !== event.pointerId || !drag.end()) return;
  dragging.value = false;
  if (event.type !== 'pointercancel' && dragHeight.value != null) {
    const projected = dragHeight.value - drag.speed * projectionTime;
    let nearest = 0;
    let distance = Infinity;
    snaps.value.forEach((snap, i) => {
      const gap = Math.abs(projected - resolve(snap));
      if (gap < distance) {
        nearest = i;
        distance = gap;
      }
    });
    if (props.dismissible && Math.abs(projected) < distance) close();
    else index.value = nearest;
  } else if (event.type !== 'pointercancel' && offset.value + Math.max(0, drag.speed) * projectionTime > Math.max(72, (sheet.value?.offsetHeight ?? 480) * .25)) {
    close();
  }
  dragHeight.value = null;
  offset.value = 0;
}
</script>

<template>
  <template v-if="mounted">
    <PrototypeScrim v-if="effectiveScrim" :shown="shown" :opacity="Math.max(.15, 1 - offset / 360)" :animate="!dragging" @click="close" />
    <div ref="sheet" class="prototype-sheet" role="dialog" :aria-modal="effectiveScrim" :aria-label="title" :style="style" @transitionend.self="exited">
      <div class="prototype-sheet__grip" @pointerdown="start($event, true)" @pointermove="move" @pointerup="end" @pointercancel="end">
        <div class="prototype-sheet__handle"><span /></div>
        <div v-if="title != null || $slots.title || $slots['header-accessory']" class="prototype-sheet__header">
          <slot name="title"><Text type="large" weight="semibold">{{ title }}</Text></slot>
          <slot name="header-accessory" />
        </div>
      </div>
      <div ref="body" class="prototype-sheet__body" :style="{paddingBottom: $slots.footer ? '8px' : '12px'}" @pointerdown="start($event, false)" @pointermove="move" @pointerup="end" @pointercancel="end">
        <slot />
      </div>
      <div v-if="$slots.footer" class="prototype-sheet__footer"><slot name="footer" /></div>
      <div class="prototype-sheet__safe" aria-hidden="true" />
    </div>
  </template>
</template>

<style scoped>
.prototype-sheet { position: absolute; inset: auto 0 0; z-index: 11; display: flex; flex-direction: column; background: var(--color-background-surface); border-radius: 18px 18px 0 0; box-shadow: var(--shadow-high); max-width: 640px; margin-inline: auto; overflow: hidden; touch-action: none; transition: transform .32s cubic-bezier(.32,.72,0,1), height .32s cubic-bezier(.32,.72,0,1); }
.prototype-sheet__grip { touch-action: none; cursor: grab; flex-shrink: 0; }
.prototype-sheet__handle { display: flex; justify-content: center; padding: 8px 0 4px; }
.prototype-sheet__handle span { width: 36px; height: 5px; border-radius: 999px; background: var(--color-border-emphasized); }
.prototype-sheet__header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 16px 12px; }
.prototype-sheet__body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding-inline: 16px; }
.prototype-sheet__footer { flex-shrink: 0; padding: 12px 16px; background: var(--color-background-surface); }
.prototype-sheet__safe { flex: 0 0 28px; }
</style>
