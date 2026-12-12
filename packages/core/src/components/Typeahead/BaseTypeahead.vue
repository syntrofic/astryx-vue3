<template>
  <!--
    官方 BaseTypeahead（无样式输入 + 结果菜单）SSR 关闭态：
    <input id type=text role=combobox aria-expanded=false aria-controls=listboxId
           aria-autocomplete=list placeholder autocomplete=off enterkeyhint=search
           autocorrect=off value="" /> + 惰性 <template> 哨兵
  -->
  <input
    :ref="setInputEl"
    v-bind="inputAttrs()"
    :data-testid="(attrs['data-testid'] as string | undefined)"
    :id="resolvedInputId()"
    :type="inputType"
    role="combobox"
    :aria-expanded="isOpen"
    :aria-controls="isDialogMenu ? dialogId : listboxId"
    :aria-haspopup="isDialogMenu ? 'dialog' : undefined"
    :aria-activedescendant="activeOptionId"
    aria-autocomplete="list"
    :aria-busy="isLoading || undefined"
    :aria-labelledby="props.ariaLabelledBy ?? (attrs['aria-labelledby'] as string | undefined)"
    :aria-describedby="props.ariaDescribedBy ?? (attrs['aria-describedby'] as string | undefined)"
    :placeholder="props.placeholder ?? t('@astryx.typeahead.searchPlaceholder')"
    :aria-disabled="props.isFocusableDisabled ? 'true' : undefined"
    :disabled="props.isDisabled && !props.isFocusableDisabled ? true : undefined"
    :readonly="props.isFocusableDisabled ? true : undefined"
    :tabindex="props.inputTabIndex ?? (attrs.tabindex as number | string | undefined) ?? (attrs.tabIndex as number | string | undefined)"
    :autofocus="props.hasAutoFocus"
    :data-autofocus="props.hasAutoFocus || undefined"
    :style="[toStyle(props.inputXStyle, props.xstyle), attrs.style as CSSProperties | string | undefined]"
    :class="attrs.class ?? attrs.className"
    autocomplete="off"
    enterkeyhint="search"
    autocorrect="off"
    class="astryx-base-typeahead__input"
    :value="query"
    @input="handleInput"
    @keydown="handleInputKeyDown"
    @pointerdown="rememberPointerFocus"
    @click="handleInputClick"
    @focus="handleFocus"
    @blur="handleBlur" />
  <span v-if="isLoading && !hasBusyLane" class="astryx-base-typeahead__loading-status">
    <Spinner size="sm" role="img" :aria-label="t('@astryx.typeahead.loading')" />
  </span>
  <Layer
    ref="layerEl"
    :id="dialogId"
    :open="isOpen"
    :anchor="menuAnchor"
    :get-focus-trigger="getFocusTrigger"
    placement="below"
    alignment="start"
    :offset="'var(--spacing-1)'"
    :light-dismiss="false"
    :should-dismiss-outside-press="shouldDismissMenu"
    :dismiss-on-escape="true"
    :trap-focus="isDialogMenu"
    :autofocus="false"
    :return-focus="false"
    :has-entrance-animation="false"
    @presented="focusMenuDialog"
    class="astryx-base-typeahead__popover"
    :class="{
      'astryx-base-typeahead__popover--custom-width': props.menuWidth != null,
    }"
    :style="menuWidthStyle"
    @update:open="handleLayerOpenChange">
    <PopoverSurfaceBox
      :open="isOpen"
      surface-target="typeahead-popup"
      :role="isDialogMenu ? 'dialog' : 'none'"
      :label="dialogLabel"
      :has-close-button="false">
    <MenuContent>
    <div
      ref="listboxEl"
      :id="listboxId"
      role="listbox"
      :aria-label="t('@astryx.typeahead.searchResults')"
      v-bind="themeProps('typeahead-dropdown')"
      class="astryx-base-typeahead__dropdown"
      :class="{'astryx-base-typeahead__dropdown--held': isOpen && heldHeight != null}"
      :style="heldStyle">
      <template v-if="results.length === 0">
        <div
          v-if="isEmptySearch"
          ref="emptyStateEl"
          v-bind="themeProps('typeahead-empty-state')"
          role="option"
          aria-disabled="true"
          class="astryx-base-typeahead__empty">
          <Rendered :content="props.emptySearchText ?? t('@astryx.typeahead.emptySearchResults')" />
        </div>
      </template>
      <template v-else>
        <component v-for="group in visibleGroups" :key="group.key"
          :is="group.heading == null ? UngroupedOptions : 'div'"
          :role="group.heading == null ? undefined : 'group'" :aria-label="group.heading ?? undefined">
          <div v-if="group.heading != null" class="astryx-base-typeahead__group-heading" aria-hidden="true">
            {{ group.heading }}
          </div>
          <div
            v-for="entry in group.options" :key="entry.item.id"
            :id="entry.id"
            role="option"
            :aria-selected="entry.item.id === selectedId ? 'true' : 'false'"
            tabindex="-1"
            v-bind="themeProps('typeahead-option', {
              size: props.size,
              highlighted: entry.index === highlightedIndex ? 'highlighted' : null,
              selected: entry.item.id === selectedId ? 'selected' : null,
            })"
            class="astryx-base-typeahead__item"
            :class="[
              `astryx-base-typeahead__item--size-${props.size}`,
              {
                'astryx-base-typeahead__item--highlighted': entry.index === highlightedIndex,
                'astryx-base-typeahead__item--selected': entry.item.id === selectedId,
              },
            ]"
            @mousedown="preventOptionFocus"
            @click="selectEntry(entry)"
            @mousemove="highlightFromPointerMove(entry.index)">
            <span class="astryx-base-typeahead__item-content">
              <Rendered :content="renderItemNode(entry.item)" />
            </span>
            <Icon v-if="entry.item.id === selectedId" icon="check" size="sm" color="primary" />
          </div>
        </component>
      </template>
    </div>
    </MenuContent>
      </PopoverSurfaceBox>
  </Layer>
</template>

<script setup lang="ts" generic="T extends SearchableItem">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/BaseTypeahead.tsx（2529 行，核心子集）

/**
 * @file BaseTypeahead.vue
 * @input props: searchSource / value / onChange / onChangeQuery / placeholder /
 *   size / isDisabled / isFocusableDisabled / hasAutoFocus / hasEntriesOnFocus /
 *   minQueryLength / debounceMs / maxMenuItems / emptySearchText / renderItem /
 *   inputId / inputTabIndex / inputXStyle / ariaLabelledBy / ariaDescribedBy /
 *   menu / anchorRef / xstyle …
 * @output 无样式 typeahead：输入框（combobox 语义）+ 结果菜单（listbox /
 *   dialog 两种 role）+ 分组标题 + 空态/加载态。
 * @position Typeahead 的内核，也被 Tokenizer 等复用（官方）。
 *
 * 行为（核心子集）：bootstrap / search（含 cancel/debounce/minQueryLength/
 * maxMenuItems）、方向键/Home/End/Enter/Escape/Tab 键盘模型、
 * `onChange`/`onChangeQuery`/`onOpenChange`、`item.auxiliaryData.group` 分组。
 *
 * 已登记偏差见 docs/parity/Typeahead.md。
 */

import {useBusyAnnouncement} from '../../composables';
import {useAnnounceAt} from '../../composables/useAnnounce';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {useImperativeHandle} from '../../composables/useMergedRefs';
import {useHighlightedOptionScroll} from '../../composables/useHighlightedOptionScroll';
import {isImeKeyEvent} from '../../composables/platform';
import {warnOnce} from '../../composables/devWarning';
import {
  computed,
  defineComponent,
  Fragment,
  h,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useAttrs,
  useId,
  watch,
  type Component,
  type CSSProperties,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Typeahead/BaseTypeahead.generated';
import {characterCount, groupItems, themeProps, toStyle} from '../../utils';
import {Layer} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {useTypeaheadBusyIndicator} from './busyIndicatorLane';
import {useCommittedChoices} from './committedChoicesKey';
import {useOpeningQuery} from './OpeningQueryContext';
import {resetBaseTypeaheadFocusForChildren, useBaseTypeaheadFocus} from './BaseTypeaheadFocusContext';
import {useTrailingKeyDown} from './trailingKeyDown';
import TypeaheadItem from './TypeaheadItem.vue';
import type {
  BaseTypeaheadHandle,
  BaseTypeaheadProps,
  SearchableItem,
  TypeaheadValue,
} from './Typeahead.types';

defineOptions({name: 'AstryxBaseTypeahead', inheritAttrs: false});

const props = withDefaults(defineProps<BaseTypeaheadProps<T>>(), {
  value: undefined,
  placeholder: undefined,
  size: 'md',
  isDisabled: false,
  isFocusableDisabled: false,
  hasAutoFocus: false,
  hasEntriesOnFocus: false,
  minQueryLength: 1,
  debounceMs: 150,
  maxMenuItems: 10,
  emptySearchText: undefined,
  renderItem: undefined,
  inputId: undefined,
  inputTabIndex: undefined,
  inputXStyle: undefined,
  ariaLabelledBy: undefined,
  ariaDescribedBy: undefined,
  menu: undefined,
  anchorRef: undefined,
  xstyle: undefined,
  onOpenChange: undefined,
  onKeyDown: undefined,
  onChange: undefined,
  onChangeQuery: undefined,
});

const emit = defineEmits<{
  (e: 'change', value: TypeaheadValue<T>): void;
  (e: 'changeQuery', query: string): void;
  (e: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs() as Record<string, unknown>;
registerEnglishFallback(english);
const t = useComponentTranslator();
const committed = useCommittedChoices();
const busyLane = useTypeaheadBusyIndicator();
const hasBusyLane = busyLane !== undefined;

const generatedInputId = useId();
const generatedListboxId = useId();
const generatedDialogId = useId();
const resolvedInputId = () => props.inputId ?? (attrs.id as string | undefined) ?? generatedInputId;
const listboxId = computed(() => props.menu?.role === 'listbox'
  ? props.menu.id ?? generatedListboxId : generatedListboxId);
const isDialogMenu = computed(() => props.menu?.role === 'dialog');
const dialogId = computed(() => props.menu?.role === 'dialog'
  ? props.menu.id ?? generatedDialogId : generatedDialogId);
const dialogLabel = computed(() => props.menu?.role === 'dialog'
  ? props.menu.label ?? props.placeholder
  : undefined);
const layerEl = shallowRef<{el: HTMLElement | null; focusFirst: () => void} | null>(null);
const listboxEl = shallowRef<HTMLDivElement | null>(null);
const emptyStateEl = shallowRef<HTMLDivElement | null>(null);
const focusWiring = useBaseTypeaheadFocus();
const trailingKeyDown = useTrailingKeyDown();
resetBaseTypeaheadFocusForChildren();
const menuAnchor = computed(() =>
  (props.anchorRef && typeof props.anchorRef === 'object' ? props.anchorRef.current : null) ??
  inputEl.value);
const getFocusTrigger = () => inputEl.value;
const inputType = computed(() => 'text');

const inputEl = shallowRef<HTMLInputElement | null>(null);
function setInputEl(instance: unknown): void {
  inputEl.value = (instance as HTMLInputElement | null) ?? null;
  if (typeof props.anchorRef === 'function') props.anchorRef(inputEl.value);
}

const results = ref<T[]>([]) as Ref<T[]>;
watch(results, items => {
  if (items.some(item => item.action != null)) {
    warnOnce(
      'base-typeahead:item-action',
      'BaseTypeahead',
      'A result carries `action`, which the typeahead panel does not render yet; the item is shown without it.',
    );
  }
}, {flush: 'post'});
const isLoading = ref(false);
if (busyLane) watch(isLoading, busy => { busyLane.value = busy; }, {flush: 'sync'});
const hasSearched = ref(false);
const queryEntryCount = ref(0);
const resultListKey = ref(0);
const settled = shallowRef<{query: string; count: number}>();
const announce = useAnnounceAt(() => inputEl.value);
const settleBusy = useBusyAnnouncement(() => isLoading.value, () => t('@astryx.typeahead.loading'), inputEl);
const isOpen = ref(false);
const highlightedIndex = ref(-1);
function valueLabel(value: TypeaheadValue<T> | undefined): string {
  return typeof value === 'string' ? value : value?.label ?? '';
}
const openingQuery = useOpeningQuery();
const query = ref(committed?.value.initialQuery?.() ??
  (props.value == null ? openingQuery ?? '' : valueLabel(props.value)));
const isEmptySearch = computed(() =>
  hasSearched.value && !isLoading.value && query.value === settled.value?.query && results.value.length === 0,
);
const selectedId = computed(() => typeof props.value === 'string' ? props.value : props.value?.id);
const heldHeight = ref<number | null>(null);
const heldStyle = computed(() =>
  heldHeight.value == null
    ? undefined
    : {'--astryx-typeahead-held-height': `${heldHeight.value}px`},
);

const menuWidthStyle = computed(() =>
  props.menuWidth == null
    ? undefined
    : {
        '--astryx-typeahead-menu-width':
          typeof props.menuWidth === 'number'
            ? `${props.menuWidth}px`
            : String(props.menuWidth),
      },
);

const isEffectivelyDisabled = computed(
  () => props.isDisabled || props.isFocusableDisabled,
);

// attrs（官方 rest）：调用方附加属性原样落到 input（官方 BaseTypeahead 把
// 未声明 props 透传给 input —— fixtures 的 label/source 即依赖此行为）。
function inputAttrs() {
  const {
    class: _class,
    className: _className,
    style: _style,
    id: _id,
    tabindex: _tabIndex,
    tabIndex: _camelTabIndex,
    'data-testid': _testId,
    'aria-labelledby': _labelledBy,
    'aria-describedby': _describedBy,
    ...rest
  } = attrs;
  return rest;
}

let searchToken = 0;
let dismissed = false;
// The first open searches the initial text, even when focus does not
// normally show the empty-query list.
let droppedQuery: string | undefined = props.value == null ? openingQuery || undefined : undefined;
let selectingItem = false;
let wasAlreadyFocused = false;
const keptFocusPicks = new Set<string>();
let keptFocusListOpen = false;
let isSettledFocusList = false;
let resultSource = props.searchSource;
let keepMenuAfterPick = false;
let dialogOpener: HTMLElement | null = null;
let returningDialogFocus = false;
let suppressSelectionFocusOpen = false;
let blurTimer: ReturnType<typeof setTimeout> | undefined;
let debounceTimer: ReturnType<typeof setTimeout> | undefined;

function cancelPending(source = props.searchSource): void {
  searchToken += 1;
  isLoading.value = false;
  if (debounceTimer != null) {
    clearTimeout(debounceTimer);
    debounceTimer = undefined;
  }
  source.cancel?.();
}

function holdListboxInPlace(): void {
  if (heldHeight.value != null || !isOpen.value) return;
  const listbox = listboxEl.value;
  const anchor = menuAnchor.value;
  const view = listbox?.ownerDocument.defaultView;
  if (!listbox || !anchor || !view) return;
  const box = listbox.getBoundingClientRect();
  if (box.height <= 0) return;
  if (box.bottom <= anchor.getBoundingClientRect().top + 1) {
    heldHeight.value = box.height;
    return;
  }
  const layer = layerEl.value?.el ?? listbox;
  const gutter = parseFloat(view.getComputedStyle(layer).marginBlockEnd) || 0;
  const viewport = view.visualViewport?.height ?? view.innerHeight;
  const room = viewport - box.top - Math.max(0, layer.getBoundingClientRect().bottom - box.bottom) - gutter;
  heldHeight.value = Math.min(300, Math.max(box.height, room));
}

function isBelowSearchThreshold(value: string): boolean {
  const length = characterCount(value);
  return length > 0 && length < props.minQueryLength;
}

async function runSearch(nextQuery: string): Promise<void> {
  if (isEffectivelyDisabled.value || committed?.value.isAtLimit || isDialogMenu.value ||
      nextQuery !== query.value || isBelowSearchThreshold(nextQuery)) return;
  const token = ++searchToken;
  isSettledFocusList = false;
  settled.value = undefined;
  isLoading.value = true;
  let isSettled = false;
  let shown: T[] | null = null;
  let rawShown: T[] = [];
  let totalMatches = 0;

  function show(items: T[], final = false): void {
    const uncommitted = items.filter(item => !committed?.value.ids.has(item.id));
    rawShown = uncommitted;
    const capped = uncommitted.slice(0, props.maxMenuItems);
    const fetched = groupItems(capped, {ungroupedFirst: true}).flatMap(group => group.items);
    const derived = props.__queryEntries?.(nextQuery, capped) ?? [];
    const next = [...fetched, ...derived];
    totalMatches = uncommitted.length + derived.length;
    queryEntryCount.value = derived.length;
    const previous = shown;
    if (previous) holdListboxInPlace();
    else heldHeight.value = null;
    const appends = previous?.every((item, index) => item.id === next[index]?.id) ?? false;
    if (!appends) resultListKey.value++;
    if (previous && !appends) {
      warnOnce(
        'base-typeahead:append-only',
        'BaseTypeahead',
        'A later search result changed rows already shown for this query. Append new rows after the preceding list.',
      );
    }
    const selected = previous?.[highlightedIndex.value]?.id;
    const kept = selected == null ? -1 : next.findIndex(item => item.id === selected);
    results.value = next;
    resultSource = props.searchSource;
    highlightedIndex.value = kept >= 0 ? kept : next.length > 0 ? 0 : -1;
    shown = next;
  }

  try {
    const next = await props.searchSource.search(nextQuery, {
      update: items => {
        if (isSettled || token !== searchToken || items.length === 0) return;
        show(items);
        if (!dismissed) openSurface();
      },
    });
    if (token !== searchToken) return;
    isSettled = true;
    show(next, true);
  } catch {
    if (token !== searchToken) return;
    show(rawShown, rawShown.length > 0);
  } finally {
    isSettled = true;
    if (token === searchToken) isLoading.value = false;
  }
  hasSearched.value = true;
  if (nextQuery) settleBusy();
  settled.value = {query: nextQuery, count: totalMatches};
  if (!dismissed && (results.value.length > 0 || nextQuery.length > 0)) openSurface();
}

async function runBootstrap(): Promise<void> {
  if (isEffectivelyDisabled.value || committed?.value.isAtLimit || isDialogMenu.value) return;
  const token = ++searchToken;
  dismissed = false;
  isSettledFocusList = false;
  settled.value = undefined;
  try {
    const answer = props.searchSource.bootstrap();
    const synchronous = Array.isArray(answer);
    isLoading.value = !synchronous;
    const items = synchronous ? answer : await answer;
    if (token !== searchToken) return;
    heldHeight.value = null;
    results.value = groupItems(items.filter(item => !committed?.value.ids.has(item.id)).slice(0, props.maxMenuItems), {ungroupedFirst: true})
      .flatMap(group => group.items);
    resultListKey.value++;
    queryEntryCount.value = 0;
    isSettledFocusList = true;
    resultSource = props.searchSource;
    highlightedIndex.value = results.value.length > 0 ? 0 : -1;
    if (!dismissed && results.value.length > 0) openSurface();
    else if (isOpen.value) closeSurface();
  } catch {
    if (token === searchToken) {
      results.value = [];
      if (isOpen.value) closeSurface();
    }
  } finally {
    if (token === searchToken) isLoading.value = false;
  }
}

function handleInput(event: Event): void {
  setQuery((event.target as HTMLInputElement).value);
}

function showQueryEntries(value: string): void {
  const derived = props.__queryEntries?.(value, []) ?? [];
  results.value = derived;
  resultListKey.value++;
  queryEntryCount.value = derived.length;
  resultSource = props.searchSource;
  heldHeight.value = null;
  highlightedIndex.value = derived.length > 0 ? 0 : -1;
  if (derived.length > 0) openSurface();
  else closeSurface();
}

function setQuery(next: string): void {
  if (isEffectivelyDisabled.value) return;
  keptFocusPicks.clear();
  keptFocusListOpen = false;
  isSettledFocusList = false;
  if (next !== query.value) {
    query.value = next;
    emit('changeQuery', next);
  }
  cancelPending();
  droppedQuery = undefined;
  hasSearched.value = false;
  settled.value = undefined;
  const isShort = isBelowSearchThreshold(next);
  if (!next || isShort) announce('');
  if (committed?.value.isAtLimit || isDialogMenu.value) return;
  dismissed = false;
  if (isShort || (!next && !props.hasEntriesOnFocus)) {
    showQueryEntries(next);
    return;
  }
  const load = () => next ? runSearch(next) : runBootstrap();
  if (props.debounceMs <= 0) {
    void load();
    return;
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = undefined;
    void load();
  }, props.debounceMs);
}

function openSurface(): void {
  if (isEffectivelyDisabled.value || committed?.value.isAtLimit) return;
  if (!isOpen.value) {
    isOpen.value = true;
    emit('openChange', true);
  }
}

function requestOpen(): void {
  if (isEffectivelyDisabled.value || committed?.value.isAtLimit) return;
  dismissed = false;
  if (selectingItem) keepMenuAfterPick = true;
  if (resumeDroppedQuery()) return;
  if (isDialogMenu.value || selectingItem || (resultSource === props.searchSource && (results.value.length > 0 || hasSearched.value))) {
    openSurface();
  } else if (isLoading.value || debounceTimer != null) {
    return;
  } else if (query.value && !isBelowSearchThreshold(query.value)) {
    void runSearch(query.value);
  } else if (query.value === '' && props.hasEntriesOnFocus) {
    void runBootstrap();
  }
}

function focusMenuDialog(): void {
  if (!isOpen.value || !isDialogMenu.value || dialogOpener != null) return;
  const input = inputEl.value;
  const active = input?.ownerDocument.activeElement;
  if (input == null || layerEl.value?.el == null) return;
  dialogOpener = active && 'focus' in active && active !== input.ownerDocument.body
    ? active as HTMLElement
    : input;
  layerEl.value.focusFirst();
}

function closeSurface(): void {
  dismissed = true;
  if (keptFocusListOpen) {
    keptFocusPicks.clear();
    keptFocusListOpen = false;
    results.value = [];
    isSettledFocusList = false;
  }
  if (selectingItem) keepMenuAfterPick = false;
  if (debounceTimer != null || (isLoading.value && props.searchSource.cancel)) {
    droppedQuery = query.value || undefined;
    cancelPending();
  }
  heldHeight.value = null;
  if (!isOpen.value) return;
  const opener = dialogOpener;
  dialogOpener = null;
  isOpen.value = false;
  highlightedIndex.value = -1;
  emit('openChange', false);
  if (opener != null) {
    void nextTick(() => {
      if (isOpen.value) return;
      const input = inputEl.value;
      const target = opener === input || !opener.isConnected
        ? focusWiring?.inputReturnTarget?.() ?? input
        : opener;
      returningDialogFocus = true;
      try {
        target?.focus({preventScroll: true});
      } finally {
        returningDialogFocus = false;
      }
    });
  }
}

function shouldDismissMenu(event: PointerEvent): boolean {
  const anchor = menuAnchor.value;
  const layer = layerEl.value?.el;
  const NodeClass = anchor?.ownerDocument.defaultView?.Node;
  return !(
    NodeClass &&
    event.target instanceof NodeClass &&
    (anchor?.contains(event.target) === true || layer?.contains(event.target) === true)
  );
}

function handleLayerOpenChange(open: boolean): void {
  if (open) openSurface();
  else closeSurface();
}

function resumeDroppedQuery(): boolean {
  const dropped = droppedQuery;
  droppedQuery = undefined;
  if (isDialogMenu.value || dropped == null || dropped !== query.value || isBelowSearchThreshold(dropped)) return false;
  void runSearch(dropped);
  return true;
}

function handleFocus(): void {
  if (isEffectivelyDisabled.value || returningDialogFocus || isDialogMenu.value || suppressSelectionFocusOpen) return;
  dismissed = false;
  if (isLoading.value || debounceTimer != null || resumeDroppedQuery()) return;
  const hasCurrentResults = resultSource === props.searchSource && results.value.length > 0;
  if (props.hasEntriesOnFocus && !query.value && !hasCurrentResults) {
    void runBootstrap();
  } else if (hasCurrentResults || hasSearched.value) {
    openSurface();
  }
}

function rememberPointerFocus() {
  const input = inputEl.value;
  wasAlreadyFocused = !!input && input.ownerDocument.activeElement === input;
}
function handleInputClick() {
  if (wasAlreadyFocused && !isOpen.value) handleFocus();
  wasAlreadyFocused = false;
}

function handleBlur(): void {
  clearTimeout(blurTimer);
  blurTimer = setTimeout(() => {
    const input = inputEl.value;
    const focused = input?.ownerDocument.activeElement;
    if (!input || isDialogMenu.value || focused === input ||
      (focused && (menuAnchor.value?.contains(focused) || layerEl.value?.el?.contains(focused)))) return;
    closeSurface();
  }, 0);
}

const UngroupedOptions = defineComponent({
  inheritAttrs: false,
  setup: (_, {slots}) => () => slots.default?.(),
});
const visibleGroups = computed(() => {
  const sourceEnd = Math.max(0, results.value.length - queryEntryCount.value);
  const source = groupItems(results.value.slice(0, sourceEnd), {ungroupedFirst: true});
  let index = 0;
  const seenIds = new Set<string>();
  return [
    ...source.map(group => ({...group, key: group.heading == null ? 'ungrouped' : `group-${group.heading}`})),
    {key: 'query-entries', heading: null, items: results.value.slice(sourceEnd)},
  ].map(group => ({
    heading: group.heading,
    key: group.key,
    options: group.items.map(item => {
      const rowIndex = index++;
      const byItem = `${listboxId.value}-option-${encodeURIComponent(item.id)}`;
      const id = seenIds.has(byItem) ? `${byItem}-${rowIndex}` : byItem;
      seenIds.add(byItem);
      return {id, index: rowIndex, item};
    }),
  }));
});

// A menu can open or append rows under a resting pointer. Only movement
// changes the highlight so Enter still selects the keyboard-highlighted row.
function preventOptionFocus(event: MouseEvent): void {
  if (committed && props.hasEntriesOnFocus && !query.value && !isDialogMenu.value) event.preventDefault();
}

const activeOptionId = computed(() => {
  if (!isOpen.value || isDialogMenu.value) return undefined;
  return visibleGroups.value.flatMap(group => group.options)
    .find(row => row.index === highlightedIndex.value)?.id;
});

const {highlightFromHover: highlightFromPointerMove} = useHighlightedOptionScroll({
  getIsOpen: () => isOpen.value && !isDialogMenu.value,
  getOptionId: () => activeOptionId.value,
  getListKey: () => resultListKey.value,
  highlightedIndex,
  setHighlightedIndex: index => { highlightedIndex.value = index; },
  listboxRef: listboxEl,
});

function selectEntry(entry: {index: number; item: T}): void {
  const choices = committed?.value;
  if (isEffectivelyDisabled.value || choices?.isAtLimit || choices?.ids.has(entry.item.id)) return;
  if (choices && props.hasEntriesOnFocus && !isDialogMenu.value && isOpen.value &&
      query.value === '' && isSettledFocusList && !isLoading.value && resultSource === props.searchSource) {
    const available = results.value.flatMap((item, index) =>
      keptFocusPicks.has(item.id) ? [] : [index]);
    const next = available.find(index => index > entry.index)
      ?? available.filter(index => index < entry.index).at(-1);
    if (next !== undefined) {
      keptFocusPicks.add(entry.item.id);
      keptFocusListOpen = true;
      emit('change', entry.item as T);
      highlightedIndex.value = next;
      inputEl.value?.focus();
      return;
    }
  }
  keptFocusPicks.clear();
  keptFocusListOpen = false;
  isSettledFocusList = false;
  const legacy = typeof props.value === 'string';
  cancelPending();
  selectingItem = true;
  keepMenuAfterPick = false;
  try {
    emit('change', legacy ? entry.item.id : (entry.item as T));
  } finally {
    selectingItem = false;
  }
  if (!legacy && query.value !== '') {
    query.value = '';
    emit('changeQuery', '');
  }
  results.value = [];
  hasSearched.value = false;
  highlightedIndex.value = -1;
  heldHeight.value = null;
  if (!keepMenuAfterPick) {
    closeSurface();
    // React's render batching lets the upstream focus-return path still see
    // the pre-pick rows; Vue refs update synchronously, so the focus event
    // would otherwise mistake the invalidated empty list for a fresh focus
    // and bootstrap the menu open again.
    suppressSelectionFocusOpen = true;
    inputEl.value?.focus();
    suppressSelectionFocusOpen = false;
  }
}

function renderItemNode(item: T): VNode | null {
  if (props.renderItem) {
    return toVNodeContent(props.renderItem(item));
  }
  return h(TypeaheadItem, {item, class: 'astryx-base-typeahead__default-item'});
}

function toVNodeContent(value: unknown): VNode | null {
  if (value == null || typeof value === 'boolean') return null;
  if (isVNode(value)) return value as VNode;
  if (Array.isArray(value)) return h(Fragment, null, value as VNodeChild[]);
  if (typeof value === 'string' || typeof value === 'number') {
    return h('span', null, String(value));
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as Component);
  }
  return null;
}

const Rendered = defineComponent({
  name: 'BaseTypeaheadRendered',
  props: {content: {type: null, default: null}},
  setup(componentProps) {
    return () => toVNodeContent((componentProps as {content: unknown}).content);
  },
});

const MenuContent = defineComponent({
  setup(_props, {slots}) {
    return () => {
      const menu = props.menu;
      if (menu?.role === 'dialog' && menu.render) {
        return toVNodeContent(menu.render({query: query.value, close: closeSurface}));
      }
      const listbox = slots.default?.();
      if (menu?.role === 'listbox' && menu.render) {
        return toVNodeContent(menu.render({
          listbox: h(Fragment, null, listbox),
          query: query.value,
          isBusy: isLoading.value,
          isEmptySearch: isEmptySearch.value,
          close: closeSurface,
        }));
      }
      return listbox;
    };
  },
});

function handleKeyDown(event: KeyboardEvent): void {
  // `onKeyDown` is the owning field's internal hook in the upstream contract;
  // it runs first and may prevent the built-in handling. Consumer handlers
  // arrive through TrailingKeyDownContext and run after the built-in handling.
  props.onKeyDown?.(event);
  if (event.defaultPrevented || isImeKeyEvent(event)) {
    return;
  }
  if (isEffectivelyDisabled.value) {
    if (isOpen.value && event.key === 'Enter') event.preventDefault();
    if (isOpen.value && (event.key === 'Escape' || event.key === 'Tab')) {
      if (event.key === 'Escape') event.preventDefault();
      closeSurface();
    }
      return;
  }
  if (!isOpen.value && event.key === 'Escape' && (isLoading.value || debounceTimer != null)) {
    event.preventDefault();
    closeSurface();
      return;
  }
  if (isDialogMenu.value) {
    if (event.key === 'Escape' && isOpen.value) {
      event.preventDefault();
      closeSurface();
    }
      return;
  }
  if (!isOpen.value && event.key === 'ArrowDown' && results.value.length === 0) {
    event.preventDefault();
    requestOpen();
      return;
  }
  const count = results.value.length;
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      if (!isOpen.value && count > 0) {
        openSurface();
        highlightedIndex.value = 0;
        return;
      }
      if (count === 0) return;
      highlightedIndex.value = highlightedIndex.value < count - 1 ? highlightedIndex.value + 1 : 0;
      break;
    case 'ArrowUp':
      if (!isOpen.value || count === 0) return;
      event.preventDefault();
      highlightedIndex.value = highlightedIndex.value > 0 ? highlightedIndex.value - 1 : count - 1;
      break;
    case 'Home':
      if (!isOpen.value) break;
      event.preventDefault();
      if (count > 0) highlightedIndex.value = 0;
      break;
    case 'End':
      if (!isOpen.value) break;
      event.preventDefault();
      if (count > 0) highlightedIndex.value = count - 1;
      break;
    case 'Enter': {
      const item = results.value[highlightedIndex.value];
      if (isOpen.value) {
        // Even an empty/open list swallows Enter so it does not submit an
        // enclosing form; a highlighted row is the one selected.
        event.preventDefault();
        if (item != null) selectEntry({index: highlightedIndex.value, item});
      }
      break;
    }
    case 'Escape':
      if (isOpen.value) {
        event.preventDefault();
        closeSurface();
      }
      break;
    case 'Tab':
      if (isOpen.value) closeSurface();
      break;
    default:
      break;
  }
}

function handleInputKeyDown(event: KeyboardEvent): void {
  handleKeyDown(event);
  trailingKeyDown?.(event);
}

let announcedCount: typeof settled.value;
watch([isOpen, settled, query], ([open, answer, current]) => {
  if (!open || !answer?.count || !answer.query || answer.query !== current || announcedCount === answer) return;
  announcedCount = answer;
  announce(t('@astryx.typeahead.resultCount', {count: answer.count}));
}, {flush: 'post'});

useAnnounceRenderedText(
  emptyStateEl,
  () => isOpen.value && isEmptySearch.value && query.value.length > 0,
  query,
  {announce, observeChanges: true},
);

watch([() => committed?.value.key, () => committed?.value.isAtLimit], () => {
  const choices = committed?.value;
  if (!committed || !choices) return;
  const expected = choices.key;
  const highlighted = results.value[highlightedIndex.value]?.id;
  const current = results.value;
  const sourceEnd = Math.max(0, current.length - queryEntryCount.value);
  const derived = current.slice(sourceEnd).filter(item => !choices.ids.has(item.id));
  results.value = [...current.slice(0, sourceEnd).filter(item => !choices.ids.has(item.id)), ...derived];
  queryEntryCount.value = derived.length;
  highlightedIndex.value = results.value.findIndex(item => item.id === highlighted);
  if (highlightedIndex.value < 0 && results.value.length > 0) highlightedIndex.value = 0;
  if (choices.isAtLimit) {
    cancelPending();
    droppedQuery = undefined;
    closeSurface();
    results.value = [];
    hasSearched.value = false;
    isSettledFocusList = false;
    return;
  }
  // Wait for the parent selection and the source to settle in the same Vue update.
  queueMicrotask(() => {
    if (committed.value.key !== expected || committed.value.isAtLimit || isEffectivelyDisabled.value) return;
    const hadDebounce = debounceTimer != null;
    if (!isOpen.value && !hadDebounce) return;
    if (keptFocusPicks.size > 0) {
      const accepted = [...keptFocusPicks].some(id => committed.value.ids.has(id));
      keptFocusPicks.clear();
      if (!accepted || results.value.length === 0) closeSurface();
      return;
    }
    const pendingQuery = query.value;
    cancelPending();
    if (pendingQuery.length > 0) {
      if (isBelowSearchThreshold(pendingQuery)) showQueryEntries(pendingQuery);
      else void runSearch(pendingQuery);
    } else if (props.hasEntriesOnFocus && (results.value.length > 0 || hadDebounce)) void runBootstrap();
    else closeSurface();
  });
}, {flush: 'pre'});

watch(() => props.searchSource, (_next, previous) => {
  cancelPending(previous);
  keptFocusPicks.clear();
  keptFocusListOpen = false;
  isSettledFocusList = false;
  droppedQuery = undefined;
  hasSearched.value = false;
  if (!committed || !isOpen.value) {
    results.value = [];
    highlightedIndex.value = -1;
  }
});

watch(
  () => props.value,
  next => {
    const nextLabel = valueLabel(next);
    if (nextLabel === query.value) return;
    cancelPending();
    hasSearched.value = false;
    results.value = [];
    query.value = nextLabel;
    highlightedIndex.value = -1;
  },
);

watch(isDialogMenu, isDialog => {
  if (!isDialog) {
    dialogOpener = null;
    return;
  }
  cancelPending();
  if (isOpen.value) void nextTick(focusMenuDialog);
});

watch(isEffectivelyDisabled, disabled => {
  if (disabled) cancelPending();
});

onBeforeUnmount(() => {
  clearTimeout(blurTimer);
  isOpen.value = false;
  cancelPending();
});

function clearQueryForSelection(): void {
  cancelPending();
  if (query.value !== '') {
    query.value = '';
    emit('changeQuery', '');
  }
  results.value = [];
  hasSearched.value = false;
  highlightedIndex.value = -1;
  heldHeight.value = null;
  closeSurface();
}

const handle: BaseTypeaheadHandle = {
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  open: requestOpen,
  close: closeSurface,
  setQuery,
  clearQueryForSelection,
  get el() { return inputEl.value; },
  isOpen: () => isOpen.value,
};

useImperativeHandle(() => props.handleRef, handle);
onMounted(() => {
  if (props.hasAutoFocus && props.inputTabIndex !== -1) inputEl.value?.focus();
});

defineExpose({
  ...handle,
  el: inputEl,
  isOpen: () => isOpen.value,
});

</script>

<style>
@layer astryx-base {
  /* 官方 BaseTypeahead.tsx styles 逐条翻译。 */
  .astryx-base-typeahead__input {
    display: block;
    flex: 1;
    min-width: 60px;
    border-width: 0;
    border-style: none;
    padding: 0;
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    outline: none;
  }
  .astryx-base-typeahead__input::placeholder {
    color: var(--color-text-secondary);
  }
  .astryx-base-typeahead__input:disabled {
    cursor: default;
  }
  .astryx-base-typeahead__popover {
    box-sizing: border-box;
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: anchor-size(width);
  }
  .astryx-base-typeahead__dropdown {
    box-sizing: border-box;
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    overflow-y: auto;
    padding: var(--spacing-1);
  }
  .astryx-base-typeahead__dropdown--held {
    max-height: var(--astryx-typeahead-held-height);
  }
  .astryx-base-typeahead__group-heading {
    padding-inline: var(--spacing-2);
    padding-top: var(--spacing-2);
    padding-bottom: var(--spacing-1);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
  .astryx-base-typeahead__item {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    width: 100%;
    padding: var(--spacing-2);
    border-radius: var(--radius-element);
    cursor: pointer;
    outline: none;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    text-align: start;
  }
  .astryx-base-typeahead__item--highlighted {
    background-color: var(--color-overlay-hover);
  }
  /* 官方 itemHighlighted：仅 forced-colors 下的高亮描边（visible 始终 none）。 */
  @media (forced-colors: active) {
    .astryx-base-typeahead__item--highlighted {
      outline-color: Highlight;
      outline-style: solid;
      outline-width: var(--border-width);
    }
  }
  .astryx-base-typeahead__item--selected {
    font-weight: var(--font-weight-medium);
  }
  .astryx-base-typeahead__empty {
    padding: var(--spacing-3);
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-base-typeahead__loading-status {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: var(--spacing-1);
  }
  .astryx-base-typeahead__item-content {
    display: flex;
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }
  .astryx-base-typeahead__default-item {
    min-width: 0;
    width: 100%;
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-base-typeahead__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-base-typeahead__input:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-base-typeahead__item--size-sm {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  .astryx-base-typeahead__item--size-md {
    padding-block: var(--spacing-1-5);
  }
  .astryx-base-typeahead__item--size-lg {
    padding-block: var(--spacing-2);
  }
}
</style>
