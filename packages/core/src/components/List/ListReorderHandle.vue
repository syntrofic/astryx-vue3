<template>
  <button
    ref="button"
    type="button"
    class="astryx-list-item__reorder-handle"
    :class="[
      touchHitAreaStyles.layer,
      !isInEndSlot && !adaptive && 'astryx-list-item__reorder-handle--shown',
      adaptive && 'astryx-container-reveal__content astryx-container-reveal__content--preserve-layout',
      atStart && 'astryx-list-item__reorder-handle--leading',
      hangs && 'astryx-list-item__reorder-handle--hanging',
      adaptive && 'astryx-list-item__reorder-handle--adaptive',
      rowAlign && !atStart && !hangs && 'astryx-list-item__reorder-handle--in-row',
      rowAlign === 'start' && 'astryx-list-item__reorder-handle--in-row-start',
      rowAlign === 'first-line' && 'astryx-list-item__reorder-handle--in-row-first-line',
    ]"
    data-astryx-list-reorder=""
    data-astryx-pressable=""
    data-astryx-own-ring=""
    :aria-label="ariaLabel"
    :aria-describedby="reorder.instructionsId"
    :aria-disabled="isDisabled || undefined"
    :aria-pressed="reorder.activeKey.value === itemKey"
    @click.stop="onClick"
    @keydown="onKeyDown"
    @pointerdown.stop="onPointerDown"
    @touchstart.stop
    @contextmenu="onContextMenu">
    <ComponentIcon slot="list-reorder-handle" :fallback="{icon: 'drag', size: 'sm'}" color="inherit" />
  </button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, shallowRef} from 'vue';
import {useHitAreaWatch} from '../../composables/useTouchHitArea';
import {ComponentIcon} from '../Icon';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n/useComponentTranslator';
import english from '../../i18n/generated-english/List/ListReorderHandle.generated';
import type {ReorderKey} from '../../reorderable/createReorderable';
import type {ListReorder} from './useListReorder';
import type {ItemAlign} from './ListItem.types';
import {touchHitAreaStyles} from '../../internal/touchHitArea.stylex';
import {reorderHandleGrowth} from './reorderHandleGrowth';

registerEnglishFallback(english);

const props = defineProps<{
  reorder: ListReorder;
  itemKey: ReorderKey;
  label: string;
  isDisabled: boolean;
  rowAlign?: ItemAlign;
  isInEndSlot?: boolean;
  atStart?: boolean;
  adaptive?: boolean;
  hangs?: boolean;
  row?: HTMLElement | null;
}>();
const button = shallowRef<HTMLButtonElement | null>(null);
const t = useComponentTranslator();
const ariaLabel = computed(() => {
  if (props.label) return t('@astryx.list.reorderHandle', {label: props.label});
  const position = props.reorder.positionOf(props.row ?? button.value?.closest('li') ?? null);
  return position > 0 ? t('@astryx.list.reorderHandleAt', {position}) : t('@astryx.list.reorderHandleVerb');
});

useHitAreaWatch(button, true, {growth: reorderHandleGrowth});

function onClick() {
  if (!props.isDisabled) props.reorder.toggle(props.itemKey);
}
function onKeyDown(event: KeyboardEvent) {
  if (!props.isDisabled) props.reorder.onKey(event, props.itemKey);
}
function onPointerDown(event: PointerEvent) {
  if (!props.isDisabled) props.reorder.pointerDown(event, props.itemKey);
}
function onContextMenu(event: MouseEvent) {
  if ((event as PointerEvent).pointerType === 'touch') {
    event.preventDefault();
    event.stopPropagation();
  }
}
</script>

<style src="./listReorderHandle.css"></style>
