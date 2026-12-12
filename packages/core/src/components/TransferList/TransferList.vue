<script setup lang="ts" generic="T extends string = string">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Core TransferList v0.7.23 (MIT).
import {computed, defineComponent, h, inject, onUpdated, ref, watch, toRaw, useAttrs, useId, useTemplateRef, type PropType, type VNodeChild} from 'vue';
import {Icon} from '../Icon';
import {IconButton} from '../IconButton';
import {Item} from '../Item';
import {Link} from '../Link';
import {List, ListItem} from '../List';
import {Text} from '../Text';
import {TextInput} from '../TextInput';
import {VisuallyHidden} from '../VisuallyHidden';
import {focusOutlineProps, groupItems, mergeProps, themeProps, toStyle} from '../../utils';
import {useAnnounce} from '../../composables/useAnnounce';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {focusForLastInputTemporarily} from '../../utils/focusReturn';
import {useInteractionModalityTrackingFor} from '../../utils/interactionModality';
import {joinAriaIDs} from '../../utils/inputAria';
import {transferListBusy} from './transferListBusy';
import {useTranslator} from '../../i18n/useTranslator';
import type {ReorderMove} from '../../internal/reorder';
import {adaptReorderable, reorderableOptions} from '../../internal/reorder';
import TransferDisabledReorderTooltip from './TransferDisabledReorderTooltip.vue';
import type {TransferListOption, TransferListProps} from './TransferList.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<TransferListProps<T>>(), {emptySearchText: undefined});
const emit = defineEmits<{change: [value: T[]]; 'update:value': [value: T[]]}>();
defineSlots<{option?(args: {option: TransferListOption<T>; side: Side}): VNodeChild}>();
const attrs = useAttrs();
const t = useTranslator();
const announce = useAnnounce();
const root = ref<HTMLElement | null>(null);
const selectedPanel = ref<HTMLElement | null>(null);
const availablePanel = ref<HTMLElement | null>(null);
const emptySearchRoot = ref<HTMLElement | null>(null);
const busy = inject(transferListBusy, ref(false));
useInteractionModalityTrackingFor(root);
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
const descriptionIds = () => [attrs['aria-describedby'], props.description && descriptionId].filter(Boolean).join(' ') || undefined;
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
const groups = computed(() => groupItems(available.value.map(option => ({
  id: option.value, label: option.label, auxiliaryData: {group: option.group || undefined}, option,
})), {ungroupedFirst: true}));
function listAttrs() {
  const {noResultsText, 'no-results-text': legacy, ...rest} = attrs;
  return rest;
}
function emptySearch() {
  const legacy = attrs.noResultsText ?? attrs['no-results-text'];
  return props.emptySearchText ?? (typeof legacy === 'string' ? legacy : t('@astryx.transferList.noResults'));
}
useAnnounceRenderedText(emptySearchRoot,
  () => !!normalized.value && selected.value.length === 0 && available.value.length === 0, normalized);

let currentValue = props.value;
let pending: {values: T[]; isAdd: boolean; from: readonly T[]; message: (count: number) => string} | undefined;
const panelFor = (side: Side) => side === 'selected' ? selectedPanel.value : availablePanel.value;
function actions(side: Side) {
  return Array.from(panelFor(side)?.querySelectorAll<HTMLElement>(`[data-astryx-transfer-action="${side}"]`) ?? [])
    .filter(action => action.getAttribute('aria-disabled') !== 'true' || action.getAttribute('aria-busy') === 'true');
}
function activeElement() {
  return (root.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
}
function unclaimed() {
  const active = activeElement();
  return !active || active === root.value?.ownerDocument.body || active === root.value?.ownerDocument.documentElement;
}
// Vue's pre-update watcher still sees the outgoing row. Restore focus only
// after the owner has committed its value and removed the active action.
let focused: {element: HTMLElement; side: Side; index: number} | undefined;
watch(() => [...props.value], () => {
  const active = activeElement();
  if (!active) return;
  for (const side of ['selected', 'available'] as const) {
    const index = actions(side).findIndex(action => action === active);
    if (index !== -1) focused = {element: active as HTMLElement, side, index};
  }
});
onUpdated(() => {
  currentValue = props.value;
  if (pending) {
    const {values, isAdd, message, from} = pending;
    if (values.every(value => currentValue.includes(value) === isAdd)) {
      pending = undefined;
      announce(message(currentValue.length));
    } else if (from.length !== currentValue.length || from.some((value, index) => value !== currentValue[index])) {
      pending = undefined;
    }
  }
  const previous = focused;
  focused = undefined;
  if (!previous || previous.element.isConnected || !unclaimed()) return;
  const choices = actions(previous.side);
  const target = choices[Math.min(previous.index, choices.length - 1)] ??
    (props.hasSearch ? searchInput.value?.el : panelFor(previous.side));
  if (target) focusForLastInputTemporarily(target);
});
function commit(value: T[], values: T[], isAdd: boolean, message: (count: number) => string) {
  pending = {values, isAdd, message, from: props.value};
  currentValue = value;
  emit('update:value', value);
  emit('change', value);
}

function transfer(option: TransferListOption<T>, side: Side, event: MouseEvent) {
  if (busy.value || option.isTransferDisabled || props.isDisabled) return;
  const action = event.currentTarget as HTMLElement;
  const active = activeElement();
  if (action && active !== action && (unclaimed() || root.value?.contains(active ?? null))) action.focus({preventScroll: true});
  const isAdd = side === 'available';
  if (isAdd && currentValue.includes(option.value)) return;
  const next = isAdd ? [...currentValue, option.value] : currentValue.filter(value => value !== option.value);
  commit(next, [option.value], isAdd, count => t(isAdd ? '@astryx.transferList.announceAdded' : '@astryx.transferList.announceRemoved', {
    label: option.label, count,
  }));
}

const canClear = computed(() => !props.isDisabled && props.value.some(value => {
  const option = optionMap.value.get(value);
  return option != null && !option.isTransferDisabled;
}));
const canAdd = computed(() => options.value.some(option => !option.isTransferDisabled && !selectedKeys.value.has(option.value)));
function clearSelected() {
  if (props.isDisabled || busy.value) return;
  const next = currentValue.filter(value => !optionMap.value.has(value) || optionMap.value.get(value)?.isTransferDisabled);
  const count = currentValue.length - next.length;
  if (count === 0) return;
  commit(next, currentValue.filter(value => !next.includes(value)), false,
    () => t('@astryx.transferList.announceBulkRemoved', {count}));
}
function addAll() {
  if (props.isDisabled || busy.value) return;
  const additions = options.value.filter(option => !option.isTransferDisabled && !currentValue.includes(option.value)).map(option => option.value);
  if (!additions.length) return;
  commit([...currentValue, ...additions], additions, true,
    () => t('@astryx.transferList.announceBulkAdded', {count: additions.length}));
}
function search(value: string) {
  query.value = value;
  const needle = normalized.value;
  if (!needle) return announce('');
  const count = options.value.filter(option => matches(option, needle)).length;
  if (count) announce(t('@astryx.transferList.announceSearchResults', {count}));
}
const owner = computed(() => props.reorderable ? reorderableOptions(toRaw(props.reorderable)) : undefined);
const isOrdering = computed(() => props.reorderable != null && normalized.value === '');
// While search pauses reordering, keep the space reserved by the handles.
const handle = computed(() => owner.value?.handle);
const atStart = computed(() => handle.value?.placement === 'start');
const alwaysShown = computed(() => handle.value?.revealBehavior !== 'adaptive');
const hangRoom = computed(() => !props.reorderable || alwaysShown.value ? undefined :
  atStart.value ? 'astryx-transfer-list__hang-start' : 'astryx-transfer-list__hang-end');
const headingRoom = computed(() => props.reorderable && atStart.value && alwaysShown.value ?
  'astryx-transfer-list__shown-start' : hangRoom.value);
const canMove = (value: T) => owner.value?.isReorderable?.(value) ?? true;
function rowRoom(value: T) {
  if (!props.reorderable || (isOrdering.value && canMove(value))) return undefined;
  if (!isOrdering.value && hangRoom.value) return hangRoom.value;
  if (atStart.value) return alwaysShown.value ? 'astryx-transfer-list__shown-start' : 'astryx-transfer-list__clear-start';
  return undefined;
}
function reorderSelected({key, to}: ReorderMove<T>) {
  if (props.isDisabled || busy.value) return;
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
  onReorder: reorderSelected, isReorderable: canMove, handle: handle.value ?? {},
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
function PlusIcon() {
  return h('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, [h('path', {d: 'M5 12h14'}), h('path', {d: 'M12 5v14'})]);
}
function optionAction(option: TransferListOption<T>, side: Side) {
  const key = side === 'selected' ? '@astryx.transferList.removeOption' : '@astryx.transferList.addOption';
  return h(IconButton, {
    label: t(key, {label: option.label}), icon: h(Icon, {icon: side === 'selected' ? 'close' : PlusIcon, size: 'sm'}),
    'aria-busy': busy.value && !option.isTransferDisabled || undefined,
    'aria-disabled': busy.value || undefined,
    size: 'sm', variant: 'ghost', isDisabled: option.isTransferDisabled,
    tooltip: option.isTransferDisabled ? option.disabledMessage ?? t('@astryx.transferList.transferDisabled', {label: option.label}) : undefined,
    'data-astryx-transfer-action': side,
    class: side === 'selected' && [
      !atStart.value && isOrdering.value && !canMove(option.value) &&
        (alwaysShown.value ? 'astryx-transfer-list__shown-end' : 'astryx-transfer-list__clear-end'),
      props.isDisabled && 'astryx-transfer-list__disabled-remove',
    ],
    onClick: (event: MouseEvent) => transfer(option, side, event),
  });
}
</script>

<template>
  <div ref="root" v-bind="listAttrs()" :class="[themeProps('transfer-list').class, className]"
    :style="[toStyle(xstyle), style]" :role="String(attrs.role ?? 'group')"
    :aria-labelledby="joinAriaIDs(labelId, attrs['aria-labelledby'] as string | undefined)" :aria-describedby="descriptionIds()">
    <div class="astryx-transfer-list__heading">
      <VisuallyHidden v-if="isLabelHidden" :id="labelId">{{ label }}</VisuallyHidden>
      <Text v-else :id="labelId" type="label" display="block">{{ label }}</Text>
      <Text v-if="description" :id="descriptionId" type="supporting" display="block">{{ description }}</Text>
    </div>
    <div v-if="hasSearch" class="astryx-transfer-list__controls">
      <TextInput ref="searchInput" role="searchbox" :label="searchLabel ?? t('@astryx.transferList.searchLabel', {label})"
        is-label-hidden :value="query" :placeholder="searchPlaceholder ?? t('@astryx.transferList.searchPlaceholder')"
        has-clear width="100%" control-class-name="astryx-transfer-list__search" :is-disabled="isDisabled" :onChange="search">
        <template #start-icon><Icon icon="search" size="sm" color="secondary" /></template>
      </TextInput>
    </div>
    <div class="astryx-transfer-list__panels">
      <div ref="selectedPanel" v-bind="mergeProps(themeProps('transfer-list-panel', {side: 'selected'}), panelFocus)" class="astryx-transfer-list__panel" role="group" :aria-labelledby="selectedHeadingId" tabindex="-1">
        <div class="astryx-transfer-list__panel-header" :class="headingRoom">
          <Text :id="selectedHeadingId" type="label" color="secondary">{{ selectedLabel }}</Text>
          <Link v-if="hasClear" class="astryx-transfer-list__header-action"
            :aria-busy="busy && canClear || undefined" :is-disabled="busy || !canClear" :onClick="clearSelected">{{ t('@astryx.transferList.clear') }}</Link>
        </div>
        <div class="astryx-transfer-list__panel-body">
          <List v-if="selected.length" density="compact" :reorderable="reorderable">
            <template #header><VisuallyHidden>{{ selectedLabel }}</VisuallyHidden></template>
            <ListItem v-for="option in selected" :key="option.value" :item-key="option.value" :label="option.label"
              v-bind="itemTheme(option, 'selected')" class="astryx-transfer-list__item" :class="[rowRoom(option.value), {'astryx-transfer-list__item--disabled': isDisabled}]"
              :is-disabled="isDisabled" :data-astryx-transfer-row="option.value">
              <template v-if="$slots.option || renderOption" #label><slot name="option" :option="option" side="selected"><OptionContent :render="() => renderOption?.(option) ?? option.label" /></slot></template>
              <template #end>
                <OptionContent :render="() => optionAction(option, 'selected')" />
                <TransferDisabledReorderTooltip v-if="isDisabled && isOrdering && canMove(option.value)" :root="root" :value="option.value"
                  :content="t('@astryx.transferList.reorderDisabled', {label: option.label})" />
              </template>
            </ListItem>
          </List>
          <div v-else ref="emptySearchRoot" class="astryx-transfer-list__empty">
            <Text type="supporting" color="secondary"><OptionContent :render="() => normalized ? emptySearch() : selectedEmptyText ?? t('@astryx.transferList.selectedEmpty')" /></Text>
          </div>
        </div>
      </div>
      <div ref="availablePanel" v-bind="mergeProps(themeProps('transfer-list-panel', {side: 'available'}), panelFocus)" class="astryx-transfer-list__panel astryx-transfer-list__panel--available" role="group" :aria-labelledby="availableHeadingId" tabindex="-1">
        <div class="astryx-transfer-list__panel-header">
          <Text :id="availableHeadingId" type="label" color="secondary">{{ availableLabel }}</Text>
          <Link v-if="hasSelectAll" class="astryx-transfer-list__header-action"
            :aria-busy="busy && canAdd || undefined" :is-disabled="busy || !canAdd" :onClick="addAll">{{ t('@astryx.transferList.addAll') }}</Link>
        </div>
        <div class="astryx-transfer-list__panel-body">
          <List v-if="available.length" density="compact">
            <template #header><VisuallyHidden>{{ availableLabel }}</VisuallyHidden></template>
            <template v-for="{heading: group, items} in groups" :key="group ?? undefined">
              <li v-if="group || groups.length > 1" role="presentation" class="astryx-transfer-list__group-heading"><Text type="body" weight="bold" color="primary">{{ group || t('@astryx.transferList.ungroupedLabel') }}</Text></li>
              <Item v-for="{option} in items" :key="option.value" as="li" density="compact" :label="option.label" v-bind="itemTheme(option, 'available')" class="astryx-transfer-list__item">
                <template v-if="$slots.option || renderOption" #label><slot name="option" :option="option" side="available"><OptionContent :render="() => renderOption?.(option) ?? option.label" /></slot></template>
                <template #endContent><OptionContent :render="() => optionAction(option, 'available')" /></template>
              </Item>
            </template>
          </List>
          <div v-else class="astryx-transfer-list__empty">
            <Text type="supporting" color="secondary"><OptionContent :render="() => normalized ? emptySearch() : availableEmptyText ?? t('@astryx.transferList.availableEmpty')" /></Text>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style src="./transferList.css"></style>
