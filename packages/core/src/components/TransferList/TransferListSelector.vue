<script setup lang="ts" generic="T extends string = string">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core TransferListSelector v0.7.23 (MIT).
import {Button} from '../Button';
import {ComplexSelector} from '../ComplexSelector';
import {HStack} from '../HStack';
import {useTranslator} from '../../i18n/useTranslator';
import {computed, useAttrs, provide, shallowRef, toRaw, useTemplateRef, watch, type VNodeChild} from 'vue';
import {adaptReorderable, reorderableOptions} from '../../internal/reorder';
import TransferList from './TransferList.vue';
import {transferListBusy} from './transferListBusy';
import type {TransferListOption, TransferListSelectorProps} from './TransferList.types';

defineOptions({inheritAttrs: false});
const attrs = useAttrs();
function selectorAttrs() {
  const {noResultsText, 'no-results-text': legacy, ...rest} = attrs;
  return rest;
}
function searchFallback() {
  const legacy = attrs.noResultsText ?? attrs['no-results-text'];
  return props.emptySearchText ?? (typeof legacy === 'string' ? legacy : undefined);
}
const props = withDefaults(defineProps<TransferListSelectorProps<T>>(), {
  commitBehavior: 'immediate', emptySearchText: undefined, triggerLabel: undefined,
});
const selector = useTemplateRef<{el: HTMLElement | null}>('selector');
defineExpose({el: computed(() => selector.value?.el ?? null)});
// Vue camelizes the declared data-testid prop.
const testId = computed(() => (props as {dataTestid?: string}).dataTestid);
const emit = defineEmits<{
  change: [value: T[]];
  'update:value': [value: T[]];
}>();
defineSlots<{option?(args: {option: TransferListOption<T>; side: 'selected' | 'available'}): VNodeChild}>();
const t = useTranslator();
const draft = shallowRef<readonly T[]>([...props.value]);
let previousBehavior = props.commitBehavior;
let applied = [...props.value];

function equal(first: readonly T[], second: readonly T[]) {
  return first.length === second.length && first.every((value, index) => value === second[index]);
}
function reset() {
  draft.value = [...props.value];
}
watch([() => [...props.value], () => props.commitBehavior], ([next, behavior]) => {
  if (previousBehavior !== behavior || !equal(applied, next)) {
    applied = next;
    previousBehavior = behavior;
    reset();
  }
}, {flush: 'sync'});

const staged = computed(() => props.commitBehavior === 'staged');
const resolvedWidth = computed(() => typeof props.width === 'number' ? props.width + 'px' : props.width ?? 'min(41rem, calc(100vw - 32px))');
const contentStyle = computed(() => ({
  '--astryx-transfer-list-width': resolvedWidth.value,
}));
const busy = shallowRef(false);
provide(transferListBusy, computed(() => !!props.isLoading || busy.value));
const reorderable = computed(() => {
  if (!props.reorderable) return undefined;
  const original = toRaw(props.reorderable);
  const owner = reorderableOptions(original);
  return adaptReorderable(original, {
    isReorderable: owner.isReorderable,
    onReorder(move) {
      if (busy.value || props.isLoading || props.isDisabled) return;
      if (!staged.value) {
        owner.onReorder(move);
        return;
      }
      const next = draft.value.filter(item => item !== move.key);
      next.splice(move.to, 0, move.key);
      draft.value = next;
    },
  });
});

function change(value: readonly T[]) {
  emit('update:value', [...value]);
  emit('change', [...value]);
}
async function act(value: readonly T[]) {
  if (!props.changeAction) return;
  busy.value = true;
  try {
    await props.changeAction([...value]);
  } finally {
    busy.value = false;
  }
}
function setOpen(open: boolean) {
  if (!open && staged.value) reset();
}
function edit(value: readonly T[], commit: (value: readonly T[]) => void, isBusy: boolean) {
  if (isBusy || props.isDisabled) return;
  if (staged.value) draft.value = value;
  else commit([...value]);
}
function cancel(close: () => void) {
  reset();
  close();
}
function apply(commit: (value: readonly T[]) => void, close: () => void, isBusy: boolean) {
  if (isBusy || props.isDisabled) return;
  if (!equal(draft.value, props.value)) commit([...draft.value]);
  close();
}
</script>

<template>
  <!-- @vue-generic {readonly T[]} -->
  <ComplexSelector ref="selector" v-bind="selectorAttrs()" :label="label" :description="description" :is-label-hidden="isLabelHidden" :is-optional="isOptional" :is-required="isRequired"
    :status="status" :status-variant="statusVariant" :label-tooltip="labelTooltip" :size="size" :width="resolvedWidth"
    :placement="placement" :container-xstyle="containerXstyle" :container-class-name="containerClassName" :container-style="containerStyle"
    :control-xstyle="controlXstyle" :control-class-name="controlClassName" :control-style="controlStyle"
    :data-testid="testId" :value="value" :is-disabled="isDisabled" :is-loading="isLoading" :content-xstyle="contentStyle"
    :trigger-label="triggerLabel ?? t('@astryx.transferListSelector.triggerLabel', {count: value.length})"
    :change-action="changeAction ? act : undefined" @change="change" @open-change="setOpen">
    <template #default="{value: appliedValue, onChange, close, state}">
      <div class="astryx-transfer-list-selector__surface" :aria-busy="state.isBusy || undefined">
        <fieldset class="astryx-transfer-list-selector__fieldset" :aria-disabled="isDisabled || undefined">
          <!-- @vue-generic {T} -->
          <TransferList :label="label" is-label-hidden :options="options" :value="staged ? draft : appliedValue" :is-disabled="isDisabled"
            :selected-label="selectedLabel" :available-label="availableLabel" :has-search="hasSearch" :search-label="searchLabel"
            :search-placeholder="searchPlaceholder" :reorderable="reorderable" :has-select-all="hasSelectAll" :has-clear="hasClear"
            :render-option="renderOption" :selected-empty-text="selectedEmptyText" :available-empty-text="availableEmptyText"
            :empty-search-text="searchFallback()" @change="next => edit(next, onChange, state.isBusy)">
            <template v-if="$slots.option" #option="slotProps"><slot name="option" v-bind="slotProps" /></template>
          </TransferList>
        </fieldset>
        <HStack v-if="staged" :gap="2" h-align="end" :padding="3" class="astryx-transfer-list-selector__footer">
          <Button :label="cancelLabel ?? t('@astryx.transferListSelector.cancel')" variant="ghost" size="sm" :onClick="() => cancel(close)" />
          <Button :label="applyLabel ?? t('@astryx.transferListSelector.apply')" variant="primary" size="sm"
            :is-disabled="isDisabled || state.isBusy" :is-loading="state.isBusy" :onClick="() => apply(onChange, close, state.isBusy)" />
        </HStack>
      </div>
    </template>
  </ComplexSelector>
</template>

<style>
@layer astryx-base {
.astryx-complex-selector__content:has(> .astryx-transfer-list-selector__surface) {
  width: var(--astryx-transfer-list-width);
  /* StyleX contentCap overrides the field's max-width. Keep both
     firstThatWorks fallbacks before the safe-area and keyboard caps. */
  max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
  max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
  max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
  padding: 0;
  overflow: hidden;
  border-radius: inherit;
}
.astryx-transfer-list-selector__surface { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: inherit; }
.astryx-transfer-list-selector__fieldset { flex-grow: 1; flex-shrink: 1; flex-basis: auto; min-width: 0; min-height: 0; margin: 0; padding: 0; border-width: 0; border-style: none; overflow-y: auto; overscroll-behavior: contain; }
.astryx-transfer-list-selector__surface[aria-busy="true"] .astryx-transfer-list-selector__fieldset { cursor: progress; }
.astryx-transfer-list-selector__surface[aria-busy="true"] .astryx-transfer-list-selector__fieldset :is(:disabled, [aria-disabled="true"]) { cursor: default; }
.astryx-transfer-list-selector__footer { flex-shrink: 0; border-top-width: var(--border-width); border-top-style: solid; border-top-color: var(--color-border); background-color: var(--color-background-surface); }
}
</style>
