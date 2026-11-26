<template>
    <div class="astryx-tokenizer__sheet-body">
      <div class="astryx-tokenizer__sheet-search-row">
        <TextInput
          ref="searchInputRef"
          class="astryx-tokenizer__sheet-search-field"
          :label="searchLabel"
          :placeholder="searchPlaceholder"
          size="lg"
          :value="query"
          @change="handleQueryInput" />
      </div>
      <div
        ref="listEl"
        class="astryx-tokenizer__sheet-list"
        :aria-busy="isPending ? 'true' : undefined"
        :data-rendered-count="renderedItems.length"
        :data-total-count="visibleItems.length"
        @scroll="handleListScroll"
        @focusin="handleListFocusIn"
        @focusout="handleListFocusOut"
        @touchstart="screenDrag.onTouchstart"
        @touchmove="screenDrag.onTouchmove"
        @touchend="screenDrag.onTouchend"
        @touchcancel="screenDrag.onTouchcancel">
        <div v-if="createItem != null" class="astryx-tokenizer__sheet-create-row">
          <Text class="astryx-tokenizer__sheet-create-label">
            {{ createItem.label }}
          </Text>
          <Button
            :label="addLabel"
            :aria-label="createItem.ariaLabel"
            variant="secondary"
            size="lg"
            @click="handleCreate" />
        </div>
        <div v-if="isPending" class="astryx-tokenizer__sheet-pending">
          <Spinner size="md" role="img" :aria-label="loadingLabel" />
        </div>
        <div v-if="isSettledEmpty" class="astryx-tokenizer__sheet-empty-host">
          <div v-if="hasCustomEmpty" ref="emptyContentEl" class="astryx-tokenizer__sheet-empty">
            <CustomEmpty :content="emptySearchText" />
          </div>
          <EmptyState
            v-else
            class="astryx-tokenizer__sheet-empty"
            :title="emptyTitle"
            :description="emptyDescription"
            is-compact>
            <template #icon>
              <Icon icon="search" size="lg" color="secondary" />
            </template>
          </EmptyState>
        </div>
        <div
          v-else-if="!isSettledBlank"
          role="list"
          class="astryx-tokenizer__sheet-rows">
          <div
            v-for="(item, index) in renderedItems"
            :key="item.id"
            role="listitem"
            class="astryx-tokenizer__sheet-row-item"
            :aria-setsize="visibleItems.length"
            :aria-posinset="index + 1">
            <button
              type="button"
              role="checkbox"
              class="astryx-tokenizer__sheet-row"
              :class="{
                'astryx-tokenizer__sheet-row--disabled': isRowDisabled(item),
              }"
              :aria-checked="selectedIds.has(item.id) ? 'true' : 'false'"
              :aria-label="item.label"
              :aria-disabled="isRowDisabled(item) ? 'true' : undefined"
              @focus="handleRowFocus(index)"
              @click="toggleItem(item)">
              <Text class="astryx-tokenizer__sheet-row-label">
                {{ item.label }}
              </Text>
              <CheckboxIndicator
                :class="{
                  'astryx-tokenizer__sheet-indicator--disabled':
                    isRowDisabled(item),
                }"
                :state="selectedIds.has(item.id) ? 'checked' : 'unchecked'"
                :is-disabled="isRowDisabled(item)" />
            </button>
          </div>
        </div>
      </div>
      <div class="astryx-tokenizer__sheet-footer">
        <Button
          ref="clearAllButtonRef"
          :label="clearLabel"
          variant="secondary"
          size="lg"
          :aria-disabled="draftValue.length === 0 ? 'true' : undefined"
          class="astryx-tokenizer__sheet-footer-action"
          @click="handleClearAll" />
        <Button
          :label="saveLabel"
          variant="primary"
          size="lg"
          :aria-disabled="isDraftOverMax ? 'true' : undefined"
          class="astryx-tokenizer__sheet-footer-action"
          @click="handleSave" />
      </div>
    </div>
    <SheetConfirmation
      v-if="isClearConfirmationOpen"
      :is-open="true"
      :title="clearAllTitle"
      :description="clearAllDescription"
      :cancel-label="cancelLabel"
      :action-label="clearSelectionLabel"
      @open-change="handleClearConfirmationOpenChange"
      @action="confirmClearAll" />
    <SheetConfirmation
      v-if="isDiscardConfirmationOpen"
      :is-open="true"
      :title="discardChangesTitle"
      :description="discardChangesDescription"
      :cancel-label="keepEditingLabel"
      :action-label="discardChangesLabel"
      @open-change="handleDiscardConfirmationOpenChange"
      @action="confirmDiscard" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tokenizer/TokenizerBottomSheet.tsx（1129 行）

/**
 * @file TokenizerBottomSheet.vue
 * @input isOpen / label / searchSource / value / maxEntries / hasCreate /
 *   initialQuery 等（官方 TokenizerBottomSheetProps）
 * @output `presentation="bottom-sheet"` 的触摸表面：一个 tall modal sheet，
 *   顶部搜索框、稳定顺序的 checkbox 行（含 create 行）、固定页脚 Clear all /
 *   Save；Clear all 与脏 draft 关闭都先二次确认。
 * @position Tokenizer 内部呈现面（不公开导出），由 Tokenizer.vue 在
 *   isSheetOpen || isSheetPresented 时按需挂载。
 *
 * 语义（对齐官方）：
 * - 一次打开编辑一份 draft（初值来自 `value`），Save 时一次性上报；
 * - 行顺序：打开时已选项（按 value 顺序）→ draft 中不在结果内的已选项 → 搜索结果；
 * - 打开/清空时 `searchSource.bootstrap()`，键入按 `minQueryLength` 门限与
 *   `debounceMs` 搜索；`hasCreate` 且查询非空时提供 create 行；
 * - 行是 `role="list"` 内的 `role="checkbox"` button；达到 maxEntries 后未选中行
 *   aria-disabled；
 * - 渐进长列表：首屏 50 行（`LIST_RENDER_BATCH_SIZE`），滚动到距底部
 *   200px（或焦点到达最后一行）再渲染下一批；`data-rendered-count` /
 *   `data-total-count` 与 listitem 的 `aria-setsize/aria-posinset` 反映整集；
 * - busy：`useBusyAnnouncement` 每次 busy 开始播报 "Loading" 一次，结果播报前
 *   撤回；搜索 settle 后按搜索编号只播报一次结果数（空白态不播，空态自带播报）；
 * - `useDismissSearchOnTouchDrag`：结果列表单指竖直拖拽把焦点移出搜索框，
 *   收起软键盘（焦点交给 sheet panel）；
 * - Clear all / 脏 draft 的 swipe·scrim·Escape 关闭经 `SheetConfirmation`
 *   二次确认；确认清空后播报 "All items removed"，焦点回到 Clear all；
 * - 行顺序快照在打开时取；查询在呈现切换间由 `initialQuery` 保留。
 *
 * TEMP-PENDING（docs/parity/Tokenizer.md）：
 * - `action` 结果项的控制未渲染（与 inline 呈现一致）；
 * - `renderItem` is inline-only, as in the pinned implementation.
 */

import {computed, defineComponent, h, isVNode, nextTick, onBeforeUnmount, ref, shallowRef, watch,
  type Component, type VNodeChild} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Tokenizer/TokenizerBottomSheet.generated';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import SheetConfirmation from '../BottomSheet/SheetConfirmation.vue';
import {Button} from '../Button';
import {CheckboxIndicator} from '../Indicator';
import {EmptyState} from '../EmptyState';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {Text} from '../Text';
import {TextInput} from '../TextInput';
import {useAnnounce} from '../../composables';
import {warnOnce} from '../../composables/devWarning';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useDismissSearchOnTouchDrag} from '../../composables/useDismissSearchOnTouchDrag';
import type {TokenizerBottomSheetProps} from './TokenizerBottomSheetProps';
import type {SearchableItem, TokenizerChange} from './Tokenizer.types';

/** 渐进渲染的一批行数（官方 `LIST_RENDER_BATCH_SIZE`）。 */
const LIST_RENDER_BATCH_SIZE = 50;
/** 距列表底部多远开始渲染下一批（官方 `LIST_LOAD_MORE_THRESHOLD_PX`）。 */
const LIST_LOAD_MORE_THRESHOLD_PX = 200;

registerEnglishFallback(english);
const t = useComponentTranslator();
const CustomEmpty = defineComponent({
  props: {content: {type: null, required: true}},
  setup: props => () => {
    const content = props.content;
    if (isVNode(content) || Array.isArray(content) || typeof content === 'number') return content as VNodeChild;
    if (typeof content === 'object' || typeof content === 'function') return h(content as Component);
    return null;
  },
});

const props = defineProps<Omit<TokenizerBottomSheetProps, 'finalFocusRef'>>();

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
  (e: 'commit', items: SearchableItem[], change: TokenizerChange): void;
}>();

const announce = useAnnounce();
const searchInputRef = ref<{el?: HTMLElement | null; focus?: () => void} | null>(null);
const listEl = ref<HTMLElement | null>(null);
const clearAllButtonRef = ref<{focus?: () => void; el?: HTMLElement | null} | null>(null);

const searchLabel = computed(() => t('@astryx.tokenizer.search', {label: props.label}));
const clearLabel = computed(() => t('@astryx.tokenizer.clearAll'));
const saveLabel = computed(() => t('@astryx.tokenizer.save'));
const addLabel = computed(() => t('@astryx.tokenizer.add'));
const searchPlaceholder = computed(() => t('@astryx.tokenizer.searchPlaceholder'));
const clearAllTitle = computed(() => t('@astryx.tokenizer.clearAllTitle'));
const clearAllDescription = computed(() => t('@astryx.tokenizer.clearAllDescription', {label: props.label}));
const clearSelectionLabel = computed(() => t('@astryx.tokenizer.clearSelection'));
const cancelLabel = computed(() => t('@astryx.alertDialog.cancel'));
const discardChangesTitle = computed(() => t('@astryx.tokenizer.discardChangesTitle'));
const discardChangesDescription = computed(() => t('@astryx.tokenizer.discardChangesDescription', {label: props.label}));
const keepEditingLabel = computed(() => t('@astryx.tokenizer.keepEditing'));
const discardChangesLabel = computed(() => t('@astryx.tokenizer.discardChanges'));
const emptyTitle = computed(() => typeof props.emptySearchText === 'string'
  ? props.emptySearchText : t('@astryx.typeahead.emptySearchResults'));
const emptyDescription = computed(() => t('@astryx.tokenizer.noResultsDescription'));
const hasCustomEmpty = computed(() => props.emptySearchText != null && typeof props.emptySearchText !== 'string');
const emptyContentEl = ref<HTMLElement | null>(null);

// ---------------------------------------------------------------------------
// draft（打开时的选择快照 + 编辑中的 draft）
// ---------------------------------------------------------------------------
const valueAtOpen = shallowRef<SearchableItem[]>([...props.value]);
const draftValue = shallowRef<SearchableItem[]>([...props.value]);
const lastDraftChange = shallowRef<TokenizerChange | null>(null);
const selectedIds = computed(
  () => new Set(draftValue.value.map(item => item.id)),
);
const isAtMax = computed(
  () => props.maxEntries != null && draftValue.value.length >= props.maxEntries,
);
const isDraftOverMax = computed(
  () =>
    props.maxEntries != null && draftValue.value.length > props.maxEntries,
);

function hasSameSelection(
  a: ReadonlyArray<SearchableItem>,
  b: ReadonlyArray<SearchableItem>,
): boolean {
  if (a.length !== b.length) return false;
  const ids = new Set(a.map(item => item.id));
  return b.every(item => ids.has(item.id));
}

const isDraftDirty = computed(() =>
  !hasSameSelection(valueAtOpen.value, draftValue.value),
);

/** 官方 `nameSheetDraftChange`：Save 上报的那一次变更。 */
function nameDraftChange(): TokenizerChange | null {
  const wasSelected = (id: string) =>
    valueAtOpen.value.some(item => item.id === id);
  const isSelected = (id: string) =>
    draftValue.value.some(item => item.id === id);
  const added = draftValue.value.find(item => !wasSelected(item.id));
  const removed = valueAtOpen.value.find(item => !isSelected(item.id));
  const last = lastDraftChange.value;
  const lastIsNet =
    last != null &&
    last.type !== 'reorder' &&
    (last.type === 'remove'
      ? wasSelected(last.item.id) && !isSelected(last.item.id)
      : isSelected(last.item.id) && !wasSelected(last.item.id));
  if (lastIsNet) {
    return last as TokenizerChange;
  }
  if (last?.type === 'remove' && removed != null) {
    return {item: removed, type: 'remove'};
  }
  if (added != null) {
    const type: TokenizerChange['type'] =
      last != null &&
      last.type !== 'reorder' &&
      last.item.id === added.id &&
      last.type === 'create'
        ? 'create'
        : 'add';
    return {item: added, type};
  }
  if (removed != null) {
    return {item: removed, type: 'remove'};
  }
  return null;
}

// ---------------------------------------------------------------------------
// sheet session：查询、结果、可见行
// ---------------------------------------------------------------------------
const query = ref(props.initialQuery);
const sourceResults = shallowRef<SearchableItem[]>([]);
const sourceHidden = shallowRef<SearchableItem[]>([]);
const isPending = ref(false);
/** 每次真正运行的搜索一个编号：结果播报以它去重（官方 searchId）。 */
const searchId = ref(0);
const announcedSearchId = ref(-1);
const selectedItemsAtOpen = shallowRef<SearchableItem[]>([...props.value]);

const loadingLabel = computed(() => t('@astryx.typeahead.loading'));

const settleBusy = useBusyAnnouncement(
  () => props.isOpen && isPending.value,
  () => loadingLabel.value,
  listEl,
);

let searchSeq = 0;
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let cancelUnanswered: (() => void) | undefined;

function clearSearchTimer(): void {
  if (searchTimer != null) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
}

const trimmedQuery = computed(() => query.value.trim());
const isBelowMinQuery = computed(
  () =>
    trimmedQuery.value !== '' &&
    trimmedQuery.value.length < props.minQueryLength,
);
const results = computed(() =>
  isBelowMinQuery.value ? [] : sourceResults.value,
);
watch(results, items => {
  if (items.some(item => item.action != null)) {
    warnOnce('tokenizer-sheet:item-action', 'Tokenizer',
      'A result carries `action`, which the bottom-sheet rows do not render yet; the item is shown without it.');
  }
});

/** 官方 `willSearchFor`：空查询（bootstrap）或不低于门限的查询才会搜索。 */
function willSearchFor(trimmed: string): boolean {
  return trimmed === '' || trimmed.length >= props.minQueryLength;
}

function retireSearch(): void {
  searchSeq += 1;
  clearSearchTimer();
  const cancel = cancelUnanswered;
  cancelUnanswered = undefined;
  cancel?.();
}

function runSearch(): void {
  retireSearch();
  if (!props.isOpen) {
    isPending.value = false;
    return;
  }
  const trimmed = trimmedQuery.value;
  if (trimmed !== '' && trimmed.length < props.minQueryLength) {
    sourceResults.value = [];
    sourceHidden.value = [];
    isPending.value = false;
    return;
  }
  const seq = searchSeq;
  isPending.value = true;
  const settle = (items: SearchableItem[]): void => {
    if (seq !== searchSeq) return;
    cancelUnanswered = undefined;
    sourceResults.value = items.slice(0, props.maxMenuItems);
    sourceHidden.value = items.slice(props.maxMenuItems);
    if (trimmed) settleBusy();
    isPending.value = false;
  };
  const run = (): void => {
    searchTimer = null;
    const source = props.searchSource;
    let answer: SearchableItem[] | Promise<SearchableItem[]>;
    try {
      answer =
        trimmed === ''
          ? source.bootstrap()
          : source.search(query.value);
    } catch {
      answer = [];
    }
    if (Array.isArray(answer)) {
      settle(answer);
      return;
    }
    cancelUnanswered = () => source.cancel?.();
    void Promise.resolve(answer).then(settle, () => settle([]));
  };
  if (trimmed !== '' && props.debounceMs > 0) {
    searchTimer = setTimeout(run, props.debounceMs);
  } else {
    run();
  }
}

watch(
  [() => props.isOpen, query, () => props.minQueryLength, () => props.maxMenuItems, () => props.debounceMs],
  () => {
    if (props.isOpen) {
      runSearch();
    } else {
      retireSearch();
      isPending.value = false;
    }
  },
  {immediate: true, flush: 'post'},
);

const visibleItems = computed<SearchableItem[]>(() => {
  const normalized = trimmedQuery.value.toLowerCase();
  const matchesQuery = (item: SearchableItem) =>
    normalized === '' || item.label.toLowerCase().includes(normalized);
  const selectedAtOpenMatches = selectedItemsAtOpen.value.filter(matchesQuery);
  const selectedAtOpenIds = new Set(
    selectedAtOpenMatches.map(item => item.id),
  );
  const resultIds = new Set(results.value.map(item => item.id));
  const selectedMissingFromResults = draftValue.value.filter(
    item =>
      !selectedAtOpenIds.has(item.id) &&
      !resultIds.has(item.id) &&
      matchesQuery(item),
  );
  return [
    ...selectedAtOpenMatches,
    ...selectedMissingFromResults,
    ...results.value.filter(item => !selectedAtOpenIds.has(item.id)),
  ];
});

// ---- 渐进长列表（官方 FR21）：首屏 50 行，滚动/焦点触发下一批 ---------------
const renderedItemCount = ref(LIST_RENDER_BATCH_SIZE);
/** 计数的打开轮次：滚动加载的高度标记属于某一轮打开（官方 `openReset.id`）。 */
const openCycleId = ref(0);
const lastLoadScrollHeight = ref<{openId: number; height: number} | null>(null);
const renderedItems = computed(() =>
  visibleItems.value.slice(0, renderedItemCount.value),
);

function resetListWindow(): void {
  lastLoadScrollHeight.value = null;
  renderedItemCount.value = LIST_RENDER_BATCH_SIZE;
}

function loadNextBatch(): void {
  renderedItemCount.value = Math.min(
    renderedItemCount.value + LIST_RENDER_BATCH_SIZE,
    visibleItems.value.length,
  );
}

function handleListScroll(event: Event): void {
  const list = event.currentTarget as HTMLElement | null;
  if (list == null) return;
  const distanceFromBottom =
    list.scrollHeight - list.scrollTop - list.clientHeight;
  const lastLoad = lastLoadScrollHeight.value;
  if (
    distanceFromBottom <= LIST_LOAD_MORE_THRESHOLD_PX &&
    (lastLoad == null ||
      lastLoad.openId !== openCycleId.value ||
      lastLoad.height !== list.scrollHeight)
  ) {
    lastLoadScrollHeight.value = {
      openId: openCycleId.value,
      height: list.scrollHeight,
    };
    loadNextBatch();
  }
}

/** 焦点到达最后一个已渲染行时渲染下一批，使 Tab/方向键能走到每一行。 */
function handleRowFocus(index: number): void {
  if (
    index === renderedItems.value.length - 1 &&
    renderedItems.value.length < visibleItems.value.length
  ) {
    loadNextBatch();
  }
}

// ---- 行焦点跟踪：settle 的搜索可能移除持有焦点的行 -------------------------
const isRowFocused = ref(false);

function handleListFocusIn(event: FocusEvent): void {
  const target = event.target as HTMLElement | null;
  isRowFocused.value = target?.getAttribute('role') === 'checkbox';
}

function handleListFocusOut(event: FocusEvent): void {
  // 行在聚焦时被卸载不会触发 blur；真正到达的 blur 是焦点去了别处。
  if (event.relatedTarget != null) {
    isRowFocused.value = false;
  }
}

watch(
  [isPending, renderedItems],
  () => {
    if (!props.isOpen || isPending.value || !isRowFocused.value) return;
    const active = typeof document === 'undefined' ? null : document.activeElement;
    if (active == null || active === document.body) {
      isRowFocused.value = false;
      focusSearch();
    }
  },
  {flush: 'post'},
);

// ---- 结果数 / busy 播报（官方 AR6） ------------------------------------------
const hiddenMatchCount = computed(() => {
  const listedIds = new Set(visibleItems.value.map(item => item.id));
  return sourceHidden.value.filter(item => !listedIds.has(item.id)).length;
});

const resultCount = computed(
  () =>
    visibleItems.value.length +
    (createItem.value == null ? 0 : 1) +
    hiddenMatchCount.value,
);

const createItem = computed<{label: string; ariaLabel: string} | null>(() => {
  const trimmed = trimmedQuery.value;
  if (!props.hasCreate || trimmed === '' || isAtMax.value || isPending.value) {
    return null;
  }
  const lowered = trimmed.toLowerCase();
  if (
    selectedIds.value.has(trimmed) ||
    draftValue.value.some(item => item.label.toLowerCase() === lowered) ||
    results.value.some(item => item.label.toLowerCase() === lowered)
  ) {
    return null;
  }
  return {
    label: t('@astryx.tokenizer.create', {value: trimmed}),
    ariaLabel: t('@astryx.tokenizer.addValue', {value: trimmed}),
  };
});

const isQueryEmpty = computed(() => trimmedQuery.value === '');
const isSettledEmpty = computed(
  () =>
    !isPending.value &&
    !isBelowMinQuery.value &&
    !isQueryEmpty.value &&
    visibleItems.value.length === 0 &&
    createItem.value == null,
);
const isSettledBlank = computed(
  () =>
    !isPending.value &&
    !isBelowMinQuery.value &&
    isQueryEmpty.value &&
    visibleItems.value.length === 0 &&
    createItem.value == null,
);

// 每个搜索结果只播报一次（按搜索编号）；空白态不播，空结果由 EmptyState 自己播报。
watch(
  [isPending, searchId, visibleItems, createItem, isSettledEmpty, isQueryEmpty],
  () => {
    if (!props.isOpen || isPending.value) return;
    if (announcedSearchId.value === searchId.value) return;
    announcedSearchId.value = searchId.value;
    if (!isSettledEmpty.value && !isQueryEmpty.value && !isBelowMinQuery.value) {
      announce(t('@astryx.typeahead.resultCount', {count: resultCount.value}));
    }
  },
  {flush: 'post'},
);

useAnnounceRenderedText(
  emptyContentEl,
  () => props.isOpen && isSettledEmpty.value && hasCustomEmpty.value,
  () => String(searchId.value),
  {announce, observeChanges: true},
);

// ---------------------------------------------------------------------------
// 编辑
// ---------------------------------------------------------------------------
function isRowDisabled(item: SearchableItem): boolean {
  return !selectedIds.value.has(item.id) && isAtMax.value;
}

function toggleItem(item: SearchableItem): void {
  if (isRowDisabled(item)) return;
  if (selectedIds.value.has(item.id)) {
    draftValue.value = draftValue.value.filter(
      selected => selected.id !== item.id,
    );
    lastDraftChange.value = {item, type: 'remove'};
    announce(t('@astryx.tokenizer.tokenRemoved', {label: item.label}));
    return;
  }
  draftValue.value = [...draftValue.value, item];
  lastDraftChange.value = {item, type: 'add'};
  announce(t('@astryx.tokenizer.tokenAdded', {label: item.label}));
}

function focusSearch(): void {
  searchInputRef.value?.focus?.();
}

function searchInputElement(): HTMLElement | null {
  return searchInputRef.value?.el ?? null;
}

/** 官方 `useDismissSearchOnTouchDrag`：拖拽结果让焦点离开搜索框（收键盘）。 */
const screenDrag = useDismissSearchOnTouchDrag(
  () => [searchInputElement()],
  () => listEl.value?.closest<HTMLElement>('[tabindex="-1"]') ?? null,
);

function handleCreate(): void {
  const trimmed = trimmedQuery.value;
  if (trimmed === '' || isAtMax.value) return;
  const created: SearchableItem = {id: trimmed, label: trimmed};
  draftValue.value = [...draftValue.value, created];
  lastDraftChange.value = {item: created, type: 'create'};
  announce(t('@astryx.tokenizer.tokenAdded', {label: trimmed}));
  handleQueryInput('');
  focusSearch();
}

function handleQueryInput(next: string): void {
  resetListWindow();
  const willSearch = willSearchFor(next.trim());
  // 只有真正会跑的查询才领搜索编号：未跑的查询永远不播 "0 results"。
  isPending.value = willSearch;
  if (willSearch) {
    searchId.value += 1;
  } else {
    announcedSearchId.value = searchId.value;
  }
  query.value = next;
  props.onChangeQuery?.(next);
}

// ---- 二次确认（官方 SheetConfirmation） --------------------------------------
const isClearConfirmationOpen = ref(false);
const isDiscardConfirmationOpen = ref(false);

function handleClearAll(): void {
  if (draftValue.value.length === 0) return;
  isClearConfirmationOpen.value = true;
}

function closeClearConfirmation(confirmed: boolean): void {
  isClearConfirmationOpen.value = false;
  void nextTick(() => {
    // 官方 flushSync 后把焦点放回 Clear all（aria-disabled 仍可聚焦）。
    clearAllButtonRef.value?.focus?.();
    if (confirmed) {
      announce(t('@astryx.tokenizer.allRemoved'));
    }
  });
}

function confirmClearAll(): void {
  const lastItem = draftValue.value[draftValue.value.length - 1];
  if (lastItem != null) {
    draftValue.value = [];
    lastDraftChange.value = {item: lastItem, type: 'remove'};
  }
  closeClearConfirmation(true);
}

function handleClearConfirmationOpenChange(next: boolean): void {
  if (!next) closeClearConfirmation(false);
}

function handleDiscardConfirmationOpenChange(next: boolean): void {
  if (!next) closeDiscardConfirmation();
}

function closeDiscardConfirmation(): void {
  isDiscardConfirmationOpen.value = false;
  void nextTick(() => focusSearch());
}

function confirmDiscard(): void {
  isDiscardConfirmationOpen.value = false;
  closeSheet();
}

/** 官方 `requestDismiss`：swipe / scrim / Escape 关闭请求，脏 draft 先确认。 */
function requestDismiss(): void {
  if (isDraftDirty.value) {
    isDiscardConfirmationOpen.value = true;
    return;
  }
  closeSheet();
}

function handleSave(): void {
  if (isDraftOverMax.value) return;
  if (isDraftDirty.value) {
    const change = nameDraftChange();
    if (change != null) {
      emit('commit', [...draftValue.value], change);
    }
  }
  closeSheet();
}

function handleOpenChange(next: boolean): void {
  if (next) {
    emit('openChange', true);
    return;
  }
  requestDismiss();
}

/**
 * 官方的用户关闭：清空并上报查询，下一次打开回到 bootstrap 集；被禁用而
 * 强制关闭的路径不经过这里（保留查询）。
 */
function closeSheet(): void {
  if (query.value !== '') {
    query.value = '';
    props.onChangeQuery?.('');
  }
  emit('openChange', false);
}

/**
 * 打开一轮 sheet（官方在 render 中按 isOpen 变化调整状态）：快照 draft、
 * 重置渲染窗口与确认框、取 `initialQuery` 并开始这一轮的搜索编号。
 * sheet 由 Tokenizer 按 open 态挂载，所以「挂载即打开」也要走这里（官方
 * `isOpen !== wasOpen` 的首帧分支）。
 */
function beginOpenCycle(): void {
  openCycleId.value += 1;
  valueAtOpen.value = [...props.value];
  draftValue.value = [...props.value];
  selectedItemsAtOpen.value = [...props.value];
  lastDraftChange.value = null;
  resetListWindow();
  isClearConfirmationOpen.value = false;
  isDiscardConfirmationOpen.value = false;
  query.value = props.initialQuery;
  const willSearch = willSearchFor(props.initialQuery.trim());
  isPending.value = willSearch;
  if (willSearch) {
    searchId.value += 1;
  } else {
    announcedSearchId.value = searchId.value;
  }
}

// 打开时重置 draft 快照（官方在 render 中按 isOpen 变化调整状态）。
watch(
  () => props.isOpen,
  (open, wasOpen) => {
    if (open === wasOpen) return;
    if (open) beginOpenCycle();
  },
  {flush: 'sync'},
);

// 挂载即打开（Tokenizer 只在 open/presented 时挂载 sheet）。
if (props.isOpen) {
  beginOpenCycle();
}

defineExpose({handleOpenChange});

onBeforeUnmount(retireSearch);
</script>
