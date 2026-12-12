<script setup lang="ts" generic="T extends string = string">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core TransferList v0.7.23 (MIT).
import {computed, defineComponent, h, onUpdated, ref, toRaw, useAttrs, useId, useTemplateRef, type PropType, type VNodeChild} from 'vue';
import {Icon} from '../Icon';
import {IconButton} from '../IconButton';
import {Item} from '../Item';
import {Link} from '../Link';
import {List, ListItem} from '../List';
import {Text} from '../Text';
import {TextInput} from '../TextInput';
import {VisuallyHidden} from '../VisuallyHidden';
import {focusOutlineProps, mergeProps, themeProps, toStyle} from '../../utils';
import {useAnnounce} from '../../composables/useAnnounce';
import {useTranslator} from '../../i18n/useTranslator';
import type {ReorderMove} from '../../internal/reorder';
import {adaptReorderable, reorderableOptions} from '../../internal/reorder';
import TransferDisabledReorderTooltip from './TransferDisabledReorderTooltip.vue';
import type {TransferListOption, TransferListProps} from './TransferList.types';

defineOptions({inheritAttrs: false});
const props = defineProps<TransferListProps<T>>();
const emit = defineEmits<{change: [value: T[]]; 'update:value': [value: T[]]}>();
defineSlots<{option?(args: {option: TransferListOption<T>; side: Side}): VNodeChild}>();
const attrs = useAttrs();
const t = useTranslator();
const announce = useAnnounce();
const root = ref<HTMLElement | null>(null);
const selectedPanel = ref<HTMLElement | null>(null);
const availablePanel = ref<HTMLElement | null>(null);
const searchInput = useTemplateRef<InstanceType<typeof TextInput>>('searchInput');
const labelId = useId();
const descriptionId = useId();
const selectedHeadingId = useId();
const availableHeadingId = useId();
const panelFocus = focusOutlineProps.focusVisible();
defineExpose({el: root});

type Side = 'selected' | 'available';
const query = ref('');
const normalized = computed(() => query.value.trim().toLowerCase());
const selectedLabel = computed(() => props.selectedLabel ?? t('@astryx.transferList.selectedLabel'));
const availableLabel = computed(() => props.availableLabel ?? t('@astryx.transferList.availableLabel'));
const descriptionIds = () => [attrs['aria-describedby'], props.description != null && descriptionId].filter(Boolean).join(' ') || undefined;
const options = computed(() => props.isDisabled ? props.options.map(option => ({
  ...option, isTransferDisabled: true, disabledMessage: undefined,
})) : props.options);
const optionMap = computed(() => new Map(options.value.map(option => [option.value, option])));
const selectedKeys = computed(() => new Set(props.value));
function matches(option: TransferListOption<T>, needle: string) {
  return [option.label, typeof option.description === 'string' ? option.description : '', option.group ?? '']
    .some(part => part.toLowerCase().includes(needle));
}
const selected = computed(() => props.value.flatMap(value => {
  const option = optionMap.value.get(value);
  return option && matches(option, normalized.value) ? [option] : [];
}));
const available = computed(() => options.value.filter(option => !selectedKeys.value.has(option.value) && matches(option, normalized.value)));
const groups = computed(() => {
  const list = new Map<string, TransferListOption<T>[]>();
  for (const option of available.value) {
    const key = option.group ?? '';
    const group = list.get(key);
    if (group) group.push(option);
    else list.set(key, [option]);
  }
  return [...list];
});
let currentValue = props.value;
onUpdated(() => { currentValue = props.value; });
function commit(value: T[]) {
  currentValue = value;
  emit('update:value', value);
  emit('change', value);
}

function focusAfterTransfer(side: Side, index: number) {
  const moveFocus = () => {
    const panel = side === 'selected' ? selectedPanel.value : availablePanel.value;
    const actions = panel?.querySelectorAll<HTMLButtonElement>(`[data-transfer-list-action="${side}"]:not([disabled]):not([aria-disabled="true"])`);
    const target = actions?.length ? actions[Math.min(index, actions.length - 1)]
      : props.hasSearch ? searchInput.value?.el : panel;
    target?.focus();
  };
  const view = root.value?.ownerDocument.defaultView;
  if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(moveFocus);
  else setTimeout(moveFocus, 0);
}

function transfer(option: TransferListOption<T>, side: Side, index: number) {
  if (option.isTransferDisabled || props.isDisabled) return;
  if (side === 'available' && currentValue.includes(option.value)) return;
  const next = side === 'available' ? [...currentValue, option.value] : currentValue.filter(value => value !== option.value);
  commit(next);
  announce(t(side === 'available' ? '@astryx.transferList.announceAdded' : '@astryx.transferList.announceRemoved', {
    label: option.label, count: next.length,
  }));
  focusAfterTransfer(side, index);
}

const canClear = computed(() => !props.isDisabled && props.value.some(value => {
  const option = optionMap.value.get(value);
  return option != null && !option.isTransferDisabled;
}));
const canAdd = computed(() => options.value.some(option => !option.isTransferDisabled && !selectedKeys.value.has(option.value)));
function clearSelected() {
  if (props.isDisabled) return;
  const next = currentValue.filter(value => !optionMap.value.has(value) || optionMap.value.get(value)?.isTransferDisabled);
  const count = currentValue.length - next.length;
  if (count === 0) return;
  commit(next);
  announce(t('@astryx.transferList.announceBulkRemoved', {count}));
}
function addAll() {
  const additions = options.value.filter(option => !option.isTransferDisabled && !currentValue.includes(option.value)).map(option => option.value);
  if (!additions.length) return;
  commit([...currentValue, ...additions]);
  announce(t('@astryx.transferList.announceBulkAdded', {count: additions.length}));
}
function search(value: string) {
  query.value = value;
  const needle = normalized.value;
  announce(needle ? t('@astryx.transferList.announceSearchResults', {count: options.value.filter(option => matches(option, needle)).length}) : '');
}
const owner = computed(() => props.reorderable ? reorderableOptions(toRaw(props.reorderable)) : undefined);
const isOrdering = computed(() => props.reorderable != null && normalized.value === '');
const canMove = (value: T) => owner.value?.isReorderable?.(value) ?? true;
function reorderSelected({key, to}: ReorderMove<T>) {
  if (props.isDisabled) return;
  const shown = selected.value.map(option => option.value);
  const from = shown.indexOf(key);
  if (from < 0 || from === to || shown[to] == null) return;
  const shownSet = new Set(shown);
  shown.splice(from, 1);
  shown.splice(to, 0, key);
  let index = 0;
  const next = currentValue.map(value => shownSet.has(value) ? shown[index++]! : value);
  owner.value?.onReorder({key, to: next.indexOf(key)});
}
const reorderable = computed(() => isOrdering.value && props.reorderable ? adaptReorderable(toRaw(props.reorderable), {
  onReorder: reorderSelected, isReorderable: canMove,
}) : undefined);
const OptionContent = defineComponent({
  props: {render: {type: Function as PropType<() => VNodeChild>, required: true}},
  setup: node => () => node.render(),
});
function itemTheme(option: TransferListOption<T>, side: Side) {
  return themeProps('transfer-list-item', {
    side, state: option.isTransferDisabled ? 'disabled' : 'enabled',
    reorder: side === 'selected' && isOrdering.value ? canMove(option.value) ? 'movable' : 'fixed' : undefined,
  });
}
function optionAction(option: TransferListOption<T>, side: Side, index: number) {
  const key = side === 'selected' ? '@astryx.transferList.removeOption' : '@astryx.transferList.addOption';
  return h(IconButton, {
    label: t(key, {label: option.label}), icon: side === 'selected' ? h(Icon, {icon: 'close', size: 'sm'}) : h('svg', {width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'aria-hidden': 'true'}, [h('path', {d: 'M8 3v10M3 8h10'})]),
    size: 'sm', variant: 'ghost', isDisabled: option.isTransferDisabled,
    tooltip: option.isTransferDisabled ? option.disabledMessage ?? t('@astryx.transferList.transferDisabled', {label: option.label}) : undefined,
    'data-transfer-list-action': side,
    class: {'transfer-list__clear-handle': side === 'selected' && isOrdering.value && !canMove(option.value),
      'transfer-list__disabled-remove': props.isDisabled && side === 'selected'},
    onClick: () => transfer(option, side, index),
  });
}
</script>

<template>
  <div ref="root" v-bind="attrs" :class="[themeProps('transfer-list').class, className, 'transfer-list']"
    :style="[toStyle(xstyle), style]" :role="String(attrs.role ?? 'group')"
    :aria-labelledby="String(attrs['aria-labelledby'] ?? labelId)" :aria-describedby="descriptionIds()">
    <div class="transfer-list__heading">
      <VisuallyHidden v-if="isLabelHidden" :id="labelId">{{ label }}</VisuallyHidden>
      <Text v-else :id="labelId" type="label" display="block">{{ label }}</Text>
      <Text v-if="description != null" :id="descriptionId" type="supporting" display="block">{{ description }}</Text>
    </div>
    <div v-if="hasSearch" class="transfer-list__controls">
      <TextInput ref="searchInput" role="searchbox" :label="searchLabel ?? t('@astryx.transferList.searchLabel', {label})"
        is-label-hidden :value="query" :placeholder="searchPlaceholder ?? t('@astryx.transferList.searchPlaceholder')"
        has-clear width="100%" :control-xstyle="{flex: 1, minWidth: 0}" :is-disabled="isDisabled" :onChange="search">
        <template #start-icon><Icon icon="search" size="sm" color="secondary" /></template>
      </TextInput>
    </div>
    <div v-bind="themeProps('transfer-list-collection')" class="transfer-list__panels">
      <div ref="selectedPanel" v-bind="mergeProps(themeProps('transfer-list-panel', {side: 'selected'}), panelFocus)" class="transfer-list__panel" role="group" :aria-labelledby="selectedHeadingId" tabindex="-1">
        <div class="transfer-list__panel-header">
          <Text :id="selectedHeadingId" type="label" color="secondary">{{ selectedLabel }}</Text>
          <Link v-if="hasClear" class="transfer-list__header-action"
            data-transfer-list-header-action="true" :is-disabled="!canClear" :onClick="clearSelected">{{ t('@astryx.transferList.clear') }}</Link>
        </div>
        <div data-transfer-list-panel-body="selected" class="transfer-list__panel-body">
          <List v-if="selected.length" density="compact" :reorderable="reorderable">
            <template #header><VisuallyHidden>{{ selectedLabel }}</VisuallyHidden></template>
            <ListItem v-for="(option, index) in selected" :key="option.value" :item-key="option.value" :label="option.label"
              v-bind="itemTheme(option, 'selected')" class="transfer-list__item" :class="{'transfer-list__item--disabled': isDisabled}"
              :is-disabled="isDisabled" :data-astryx-transfer-row="option.value" :data-transfer-list-index="String(value.indexOf(option.value))">
              <template v-if="$slots.option || renderOption" #label><slot name="option" :option="option" side="selected"><OptionContent :render="() => renderOption?.(option) ?? option.label" /></slot></template>
              <template #end>
                <OptionContent :render="() => optionAction(option, 'selected', index)" />
                <TransferDisabledReorderTooltip v-if="isDisabled && isOrdering && canMove(option.value)" :root="root" :value="option.value"
                  :content="t('@astryx.transferList.reorderDisabled', {label: option.label})" />
              </template>
            </ListItem>
          </List>
          <div v-else data-transfer-list-empty="selected" class="transfer-list__empty">
            <Text type="supporting" color="secondary">{{ normalized ? noResultsText ?? t('@astryx.transferList.noResults') : selectedEmptyText ?? t('@astryx.transferList.selectedEmpty') }}</Text>
          </div>
        </div>
      </div>
      <div ref="availablePanel" v-bind="mergeProps(themeProps('transfer-list-panel', {side: 'available'}), panelFocus)" class="transfer-list__panel transfer-list__panel--available" role="group" :aria-labelledby="availableHeadingId" tabindex="-1">
        <div class="transfer-list__panel-header">
          <Text :id="availableHeadingId" type="label" color="secondary">{{ availableLabel }}</Text>
          <Link v-if="hasSelectAll" class="transfer-list__header-action"
            data-transfer-list-header-action="true" :is-disabled="!canAdd" :onClick="addAll">{{ t('@astryx.transferList.addAll') }}</Link>
        </div>
        <div data-transfer-list-panel-body="available" class="transfer-list__panel-body">
          <List v-if="available.length" density="compact">
            <template #header><VisuallyHidden>{{ availableLabel }}</VisuallyHidden></template>
            <template v-for="[group, items] in groups" :key="group">
              <li v-if="group || groups.length > 1" role="presentation" class="transfer-list__group-heading"><Text type="body" weight="bold">{{ group || t('@astryx.transferList.ungroupedLabel') }}</Text></li>
              <Item v-for="option in items" :key="option.value" as="li" density="compact" :label="option.label" v-bind="itemTheme(option, 'available')" class="transfer-list__item">
                <template v-if="$slots.option || renderOption" #label><slot name="option" :option="option" side="available"><OptionContent :render="() => renderOption?.(option) ?? option.label" /></slot></template>
                <template #endContent><OptionContent :render="() => optionAction(option, 'available', available.indexOf(option))" /></template>
              </Item>
            </template>
          </List>
          <div v-else data-transfer-list-empty="available" class="transfer-list__empty">
            <Text type="supporting" color="secondary">{{ normalized ? noResultsText ?? t('@astryx.transferList.noResults') : availableEmptyText ?? t('@astryx.transferList.availableEmpty') }}</Text>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./transferList.css" />
