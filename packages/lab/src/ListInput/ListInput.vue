<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts" generic="T">
import {computed, defineComponent, h, provide, ref, useAttrs, useId, watch, type PropType, type VNodeChild} from 'vue';
import {provideSize} from '@syntrofic/core';
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Field, useFieldInputStyling} from '@syntrofic/core/Field';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {useAnimatedLayout, useAnnounce, useContainerReveal} from '@syntrofic/core/hooks';
import {IconButton} from '@syntrofic/core/IconButton';
import {Icon} from '@syntrofic/core/Icon';
import {adaptReorderable, optionsForReorderable} from '@syntrofic/core/internal/reorder';
import {reorderHandle} from '@syntrofic/core/internal/reorderHandle.stylex';
import {useTranslator} from '@syntrofic/core/i18n';
import {List, ListItem} from '@syntrofic/core/List';
import {FormLayoutContext, useFormLayoutContext} from '@syntrofic/core/FormLayout';
import {isFocusDetached, themeProps, toStyle} from '@syntrofic/core/utils';
import type {ListInputColumn, ListInputProps} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<ListInputProps<T>>();
const root = ref<HTMLDivElement | null>(null);
defineExpose({el: root});
const animatedLayout = useAnimatedLayout({containerRef: root});
provideSize('md');
const announce = useAnnounce();
const t = useTranslator();
const itemName = computed(() => props.itemName ?? t('@astryx.listInput.defaultItemName'));
const outerLayout = useFormLayoutContext();
const cellLayout = computed(() => outerLayout.value.direction === 'vertical'
  ? outerLayout.value : {...outerLayout.value, direction: 'vertical' as const});
const reveal = useContainerReveal();
const revealControls = reveal.getContentRevealProps({isLayoutPreserved: true});
type ItemKey = ReturnType<ListInputProps<T>['getItemKey']>;
const records = computed(() => props.value.map((item, index) => {
  const key = props.getItemKey(item);
  const renderKey = typeof key === 'bigint' ? String(key) : key;
  return {item, index, key, renderKey, status: props.getItemStatus?.(item, index)};
}));
const attrs = useAttrs();
const {container} = useFieldInputStyling('ListInput', attrs, props);
function groupAttrs() {
  const {xstyle, className, style, id, ...rest} = attrs;
  return {...rest, ...groupTheme.value};
}
const id = 'list-input-' + useId();
const groupId = () => typeof attrs.id === 'string' ? attrs.id : id;
const labelId = id + '-label';
const descriptionId = computed(() => props.description ? id + '-description' : undefined);
const statusId = computed(() => props.status?.message ? id + '-status' : undefined);
function ariaBoolean(value: unknown): boolean | 'true' | 'false' | undefined {
  return typeof value === 'boolean' || value === 'true' || value === 'false' ? value : undefined;
}
const joinIds = (...ids: unknown[]) => ids.filter(Boolean).join(' ') || undefined;
const describedBy = computed(() => joinIds(descriptionId.value, statusId.value));
const locked = computed(() => props.isDisabled || props.isLoading);
const groupTheme = computed(() => themeProps('list-input', {
  state: props.isLoading ? 'loading' : props.isDisabled ? 'disabled' : undefined,
  reorderable: props.reorderable ? 'true' : undefined,
}));
const reorderOptions = computed(() => optionsForReorderable(props.reorderable));
const endHandle = computed(() => props.reorderable != null && reorderOptions.value?.handle?.placement !== 'start');
const endHandleStyle = {
  '--lab-list-input-handle': `calc(${reorderHandle.grip} + ${reorderHandle.targetReach})`,
  '--lab-list-input-touch-handle': `calc(${reorderHandle.grip} + ${reorderHandle.touchReach})`,
};
// ListInput reveals an end grip alongside Remove, inside the same controls
// column. Core List's adaptive end grip normally hangs outside the row.
const listReorderable = computed(() => {
  const source = props.reorderable;
  const options = reorderOptions.value;
  if (!source || !endHandle.value || options?.handle?.revealBehavior !== 'adaptive') return source;
  return adaptReorderable(source, {...options, handle: {...options.handle, revealBehavior: 'always'}});
});
const maxReached = computed(() => props.maxItems !== undefined && props.value.length >= props.maxItems);
const tracks = computed(() => props.columns.map(({width}) => width?.type === 'pixel'
  ? width.value + 'px' : `minmax(${width?.minWidth ?? 140}px, ${width?.value ?? 1}fr)`).join(' '));
const removeIcon = () => h(Icon, {icon: 'close', size: 'sm'});

const RenderCell = defineComponent({
  props: {render: {type: Function as PropType<() => VNodeChild>, required: true}},
  setup(props) {
    provide(FormLayoutContext, cellLayout);
    return () => props.render();
  },
});
function renderCell(item: T, index: number, column: ListInputColumn<T>) {
  return column.renderInput({
    item, index, label: index === 0 ? column.header : t('@astryx.listInput.fieldLabelWithPosition', {
      header: column.header, itemName: itemName.value, position: index + 1, total: props.value.length,
    }),
    isLabelHidden: true, isDisabled: Boolean(locked.value), isLoading: props.isLoading ?? false,
    status: props.getFieldStatus?.(item, column.key, index), statusVariant: 'tooltip',
    updateItem(nextItem, columnKey = column.key) {
      if (locked.value) return;
      const currentIndex = props.value.findIndex(record => props.getItemKey(record) === props.getItemKey(item));
      if (currentIndex < 0) return;
      const next = [...props.value];
      const previousItem = next[currentIndex]!;
      next[currentIndex] = nextItem;
      props.onChange(next, {type: 'update', item: nextItem, previousItem, index: currentIndex, columnKey});
    },
  });
}
function record(key: ItemKey) {
  return Array.from(root.value?.querySelectorAll<HTMLElement>('[data-list-input-row]') ?? [])
    .find(element => element.dataset.listInputRow === String(key));
}
function addElement() { return root.value?.querySelector<HTMLElement>('button[data-list-input-add]'); }


/** Keep the Add control near its pointer location while outer scrollports have room. */
function preserveAddPosition(button: HTMLElement, previousTop: number) {
  const doc = button.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  for (let parent = button.parentElement; parent; parent = parent.parentElement) {
    const remaining = button.getBoundingClientRect().top - previousTop;
    if (Math.abs(remaining) < 1) return;
    if (parent !== doc.scrollingElement && /^(auto|scroll|overlay)$/.test(view.getComputedStyle(parent).overflowY)) {
      parent.scrollBy({top: remaining, behavior: 'instant'});
    }
  }
  view.scrollBy({top: button.getBoundingClientRect().top - previousTop, behavior: 'instant'});
}

// A controlled owner can apply a request later or commit several together.
// Wait for that row's own key to appear/disappear before moving focus.
interface PendingChange {
  type: 'add' | 'remove';
  index: number;
  neighbor?: string;
  focusedBefore: Element | null;
  previousTop?: number;
}
const pending = new Map<string, PendingChange>();
function requestChange(key: string, change: PendingChange) {
  pending.delete(key);
  pending.set(key, change);
  // The pointer anchor is only valid during a synchronous update.
  if (change.previousTop != null) setTimeout(() => { change.previousTop = undefined; }, 0);
}

watch(records, current => {
  if (!pending.size || !root.value) return;
  const keys = current.map(record => String(record.key));
  let applied: {key: string; change: PendingChange} | undefined;
  for (const [key, change] of pending) {
    const adding = change.type === 'add';
    if (keys.includes(key) !== adding) continue;
    pending.delete(key);
    announce(t(adding ? '@astryx.listInput.announceAdded' : '@astryx.listInput.announceRemoved', {
      itemName: itemName.value, position: (adding ? keys.indexOf(key) : change.index) + 1,
    }));
    applied = {key, change};
  }
  if (!applied) return;
  const {key, change} = applied;
  const doc = root.value.ownerDocument;
  if (doc.activeElement !== change.focusedBefore && !isFocusDetached(doc)) return;
  const button = addElement();
  let target: HTMLElement | undefined;
  if (change.type === 'add') {
    if (button && change.previousTop != null) preserveAddPosition(button, change.previousTop);
    const controls = record(key)?.querySelectorAll<HTMLElement>(
      '[data-list-input-cell] :is(input, select, textarea, button, [tabindex]:not([tabindex="-1"]))',
    );
    target = Array.from(controls ?? []).find(control => !control.matches('.astryx-list-item__reorder-handle'));
  } else if (change.neighbor != null) {
    const fallback = keys[Math.min(change.index, keys.length - 1)];
    const row = record(change.neighbor) ?? (fallback == null ? undefined : record(fallback));
    target = row?.querySelector<HTMLElement>('[data-list-input-remove]') ?? undefined;
  }
  (target ?? button)?.focus({preventScroll: change.previousTop != null});
}, {flush: 'post'});

function add(event: MouseEvent) {
  if (locked.value || maxReached.value) return;
  const item = props.createItem();
  const index = props.value.length;
  requestChange(String(props.getItemKey(item)), {
    type: 'add', index, focusedBefore: root.value?.ownerDocument.activeElement ?? null,
    previousTop: event.detail > 0 ? addElement()?.getBoundingClientRect().top : undefined,
  });
  props.onChange([...props.value, item], {type: 'add', item, index});
}
function remove(key: ItemKey) {
  if (locked.value) return;
  const index = props.value.findIndex(item => String(props.getItemKey(item)) === String(key));
  if (index < 0) return;
  const item = props.value[index]!;
  const next = props.value.filter((_, i) => index !== i);
  const neighbor = next[Math.min(index, next.length - 1)];
  requestChange(String(key), {
    type: 'remove', index, focusedBefore: root.value?.ownerDocument.activeElement ?? null,
    neighbor: neighbor == null ? undefined : String(props.getItemKey(neighbor)),
  });
  props.onChange(next, {type: 'remove', item, index});
}
</script>

<template>
  <Field v-bind="container" :label="label" :description="description"
    :input-i-d="groupId()" :label-i-d="labelId" :description-i-d="descriptionId"
    is-group-label :is-label-hidden="isLabelHidden" :is-optional="isOptional" :is-required="isRequired"
    :is-disabled="isDisabled" :status="status && {...status, messageID: statusId}" status-variant="detached">
  <div v-bind="groupAttrs()" :id="groupId()" ref="root"
    :class="['lab-list-input', endHandle && 'lab-list-input--end-handle',
      reorderable && reorderOptions?.handle?.revealBehavior !== 'always' && 'lab-list-input--reveal-handle', controlClassName]"
    :style="[{'--lab-list-input-fields': tracks, '--_item-inset-inline': '0px'}, endHandle && endHandleStyle, toStyle(controlXstyle), controlStyle]"
    role="group" :aria-labelledby="joinIds(labelId, attrs['aria-labelledby'])"
    :aria-describedby="joinIds(attrs['aria-describedby'], describedBy)"
    :aria-disabled="isDisabled || ariaBoolean(attrs['aria-disabled'])" :aria-busy="isLoading || ariaBoolean(attrs['aria-busy'])">
    <List edge="flush" :animated-layout="animatedLayout" :reorderable="listReorderable" :aria-labelledby="labelId" :aria-describedby="describedBy">
      <li v-if="!value.length">
        <EmptyState :title="t('@astryx.listInput.emptyTitle', {itemName})" :description="t('@astryx.listInput.emptyDescription', {itemName})" is-compact />
      </li>
      <ListItem v-for="{item, index, key, renderKey, status: itemStatus} in records" :key="renderKey" :item-key="renderKey"
        v-bind="reveal.getContainerProps()" :data-list-input-row="String(key)" :aria-label="t('@astryx.listInput.itemName', {itemName, position: index + 1})"
        :aria-posinset="index + 1" :aria-setsize="value.length" :is-disabled="locked"
        :aria-describedby="itemStatus?.message ? id + '-record-' + index : undefined"
        :aria-invalid="itemStatus?.type === 'error' || undefined">
        <template #label>
          <span class="lab-list-input__fields">
            <span v-for="(column, columnIndex) in columns" :key="column.key" :data-list-input-cell="columnIndex">
              <span class="lab-list-input__column-label" aria-hidden="true" :data-list-input-column-label="index ? 'responsive' : 'primary'">{{ column.header }}</span>
              <RenderCell :render="() => renderCell(item, index, column)" />
            </span>
          </span>
        </template>
        <template v-if="itemStatus?.message" #description>
          <FieldStatus :id="id + '-record-' + index"
            :type="itemStatus.type" :message="itemStatus.message"
            variant="detached" data-list-input-item-status="" />
        </template>
        <template #end>
          <span class="lab-list-input__remove">
            <IconButton :label="t('@astryx.listInput.removeItem', {itemName, position: index + 1})"
              :tooltip="locked ? t('@astryx.listInput.removeUnavailable', {itemName}) : t('@astryx.listInput.removeItem', {itemName, position: index + 1})" :icon="removeIcon()" variant="ghost" size="md"
              :is-disabled="locked" data-list-input-remove="" v-bind="revealControls" @click="remove(key)" />
          </span>
        </template>
      </ListItem>
    </List>
    <div class="lab-list-input__add">
      <Button :label="t('@astryx.listInput.addItem', {itemName})" variant="secondary" width="100%" :is-disabled="isDisabled || maxReached" :is-loading="isLoading" data-list-input-add="" @click="add" />
    </div>
  </div>
  </Field>
</template>

<style>
.lab-list-input {
  min-width: 0;
  width: 100%;
  container: lab-list-input / inline-size;
  overflow-anchor: none;
}
.lab-list-input .astryx-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}
.lab-list-input [data-list-input-row] {
  --_item-inset-inline: 0px;
  padding: 0;
  align-items: flex-end;
  gap: var(--spacing-1);
}
.lab-list-input__fields {
  display: grid;
  align-items: end;
  gap: var(--spacing-1);
  grid-template-columns: var(--lab-list-input-fields);
}
.lab-list-input [data-list-input-row] .astryx-item__end {
  align-items: center;
  gap: var(--spacing-1);
}
.lab-list-input__fields > span {
  min-width: 0;
}
.lab-list-input__column-label {
  display: block;
  color: var(--color-text-primary);
  font-size: var(--text-label-size);
  line-height: var(--text-label-leading);
  font-weight: var(--font-weight-medium);
  margin-block-end: var(--spacing-0-5);
}
.lab-list-input__column-label[data-list-input-column-label='responsive'] {
  display: none;
}
.lab-list-input--reveal-handle [data-list-input-row] .astryx-list-item__reorder-handle {
  opacity: var(--_reveal-opacity, 1);
}
.lab-list-input--end-handle {
  --lab-list-input-handle-room: var(--lab-list-input-handle);
}
@media (pointer: coarse) {
  .lab-list-input--end-handle {
    --lab-list-input-handle-room: var(--lab-list-input-touch-handle);
  }
}
.lab-list-input--end-handle [data-list-input-row] .astryx-item__end {
  width: calc(var(--size-element-md) + var(--spacing-1) + var(--lab-list-input-handle-room));
  justify-content: flex-start;
}
.lab-list-input__add {
  margin-block-start: var(--spacing-2);
  padding-inline-end: calc(var(--size-element-md) + var(--spacing-1));
}
.lab-list-input--end-handle .lab-list-input__add {
  padding-inline-end: calc(var(--size-element-md) + var(--lab-list-input-handle-room) + 2 * var(--spacing-1));
}
@container lab-list-input (max-width: 640px) {
  .lab-list-input .astryx-list {
    gap: var(--spacing-8);
  }
  .lab-list-input [data-list-input-row] .astryx-item__end {
    align-self: start;
    margin-block-start: calc(var(--text-label-leading) * var(--text-label-size) + var(--spacing-1));
  }
  .lab-list-input__fields {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--spacing-2);
  }
  .lab-list-input__column-label {
    margin-block-end: var(--spacing-1);
  }
  .lab-list-input__column-label[data-list-input-column-label='responsive'] {
    display: block;
  }
}
</style>
