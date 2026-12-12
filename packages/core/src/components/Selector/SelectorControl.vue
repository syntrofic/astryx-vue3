<template>
  <!--
    官方 Selector.tsx 的 selectorContent 片段（Field 盒内部）。
    DOM 契约（SSR 关闭态，逐节点对齐）：
    <div data-astryx-pressable class="astryx-selector" data-variant data-size [data-status]
         [data-disabled] [data-readonly]>
      [startIcon][VisuallyHidden×n] <button role=combobox …>value</button>
      [hidden input][Spinner][clear Button][status icon | chevron]
      [popover marker：Layer 关闭时只渲染惰性 <template>]
    </div>
  -->
  <div
    :ref="setAnchorEl"
    v-bind="rootBindings"
    :class="rootClasses"
    :style="toStyle(props.controlXstyle, props.controlStyle)"
    @click="handleControlBoxClick">
    <Rendered v-if="startIconNode != null" :content="startIconNode" />
    <VisuallyHidden v-if="props.isInInputGroup" :id="ids.inputLabelId">
      {{ label }}
    </VisuallyHidden>
    <VisuallyHidden v-if="props.isInInputGroup && description" :id="ids.descriptionId">{{ description }}</VisuallyHidden>
    <VisuallyHidden v-if="props.isEffectivelyReadOnly" :id="ids.readOnlyDescriptionId">
      {{ t('@astryx.input.readOnly') }}
    </VisuallyHidden>
    <VisuallyHidden
      v-if="props.hasRequiredDescription"
      :id="ids.requiredDescriptionId">
      {{ t('@astryx.field.required') }}
    </VisuallyHidden>
    <button
      :ref="setTriggerEl"
      v-bind="props.triggerAttrs"
      :id="ids.triggerId"
      type="button"
      :role="triggerRole"
      :aria-haspopup="triggerAriaHaspopup"
      :aria-expanded="triggerAriaExpanded"
      :aria-controls="triggerAriaControls"
      :aria-activedescendant="triggerActiveDescendant"
      :aria-disabled="props.isDisabled ? 'true' : undefined"
      :aria-readonly="props.isEffectivelyReadOnly ? 'true' : undefined"
      :aria-required="(props.ariaRequired as 'true' | undefined)"
      :aria-invalid="props.status?.type === 'error' ? 'true' : undefined"
      :aria-busy="isBusy ? 'true' : undefined"
      :aria-describedby="resolvedDescribedBy"
      :aria-labelledby="props.triggerLabelledBy"
      :data-testid="(props.triggerAttrs['data-testid'] as string | undefined)"
      tabindex="0"
      data-astryx-focus-owner=""
      class="astryx-selector__trigger"
      @click="handleTriggerClick"
      @keydown="handleTriggerKeyDown"
      @focus="props.callerOnFocus">
      <template v-if="props.renderValue != null && selectedItem">
        <span :id="ids.valueTextId" class="astryx-selector__value">
          <Rendered :content="props.renderValue(selectedItem)" />
        </span>
      </template>
      <template v-else>
        <Rendered
          v-if="startIconNode == null && selectedIconNode != null"
          :content="selectedIconNode" />
        <span :id="ids.valueTextId" class="astryx-selector__label">
          {{ selectedItem?.label ?? placeholderText }}
        </span>
      </template>
    </button>
    <input
      v-if="props.htmlName != null && !props.isDisabled"
      type="hidden"
      :name="props.htmlName"
      :value="props.committedValue ?? ''" />
    <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
    <InputClearButton
      v-if="showClear"
      v-bind="clearButtonInvoker"
      class="astryx-selector__clear"
      :label="t('@astryx.selector.clearLabel', {label})"
      @click="handleClear" />
    <button
      v-if="showsStatusTooltip && props.status"
      ref="statusButtonEl"
      class="astryx-selector__status-button"
      type="button"
      :aria-label="t(`@astryx.input.statusButton.${props.status.type}`)"
      :aria-describedby="statusTipId"
      @click.stop>
      <Icon
        :icon="STATUS_ICON_MAP[props.status.type]"
        size="sm"
        :color="STATUS_ICON_COLOR_MAP[props.status.type]"
        class="astryx-selector__trigger-icon" />
    </button>
    <Icon
      v-else-if="showStatusIcon"
      :icon="STATUS_ICON_MAP[props.status!.type]"
      size="sm"
      :color="STATUS_ICON_COLOR_MAP[props.status!.type] as 'warning' | 'error' | 'success'"
      class="astryx-selector__trigger-icon astryx-selector__status-icon" />
    <Icon
      v-else-if="!props.isEffectivelyReadOnly"
      icon="chevronDown"
      size="sm"
      color="secondary"
      :class="[
        'astryx-selector__trigger-icon',
        {'astryx-selector__trigger-icon--open': isOpen},
      ]"
      v-bind="themeProps('selector-indicator-icon', {
        state: isOpen ? 'expanded' : 'collapsed',
      })" />

  </div>
      <!-- 浮层：关闭时（含 SSR）只输出惰性 <template> 哨兵（官方 usePopover 同语义） -->
      <SelectorBottomSheet
        v-if="isSheetPresented"
        :open="isOpen"
        :label="props.label"
        :final-focus-ref="sheetFinalFocus"
        :initial-focus-ref="sheetInitialFocus"
        @open-change="handleLayerOpenChange"
        @settled="releaseSheet">
        <Panel />
      </SelectorBottomSheet>
      <Layer
        v-else-if="!usesSheet && !props.isEffectivelyReadOnly"
        :open="isOpen"
        :id="popupId"
        :anchor="anchorEl"
        :placement="props.placement ?? 'below'"
        alignment="start"
        :offset="shouldOverlay ? 0 : 'var(--spacing-1)'"
        :writes-entrance-side="shouldOverlay"
        @presented="handleLayerPresented"
        @placed-afresh="remeasure"
        :light-dismiss="true"
        :dismiss-on-escape="true"
        :trap-focus="false"
        :autofocus="false"
        :return-focus="false"
        :has-entrance-animation="false"
        :style="overlayMarginStyle"
        class="astryx-selector__popup"
        @update:open="handleLayerOpenChange">
        <PopoverSurfaceBox
          :open="isOpen"
          surface-target="selector-popup"
          role="none"
          :has-close-button="false"
          :xstyle="entranceXstyle">
          <Panel />
        </PopoverSurfaceBox>
      </Layer>
  <Tooltip
    v-if="showsStatusTooltip"
    :id="statusTipId"
    :anchor="statusButtonEl"
    :content="props.status?.message" />
  <Tooltip
    v-if="showsDisabledTooltip"
    :id="disabledTipId"
    :anchor="anchorEl"
    :content="props.disabledMessage"
    focus-trigger="always" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/Selector.tsx（2558 行）的渲染片段
//           + SelectorOption.tsx / usePresentationHold.ts 的行为子集

/**
 * @file SelectorControl.vue
 * @input SelectorControlProps（Selector.vue 解析后的状态 + ids）
 * @output 官方 selectorContent：控件盒（`.astryx-selector`）+ combobox 按钮 +
 *   清除/状态/指示图标 + 锚定浮层（listbox / 搜索面板 / 分组 / 分隔线 / 空态）。
 * @position Selector 内部渲染层（Selector.vue 在 Field 盒内 / InputGroup 内复用）。
 *
 * 行为逐条对齐官方：
 * - 点击 trigger 切换浮层；打开瞬间高亮落在已选项（禁用则首/尾启用项）；
 * - 方向键/Home/End/PageUp/PageDown/Enter/Space/Escape/Tab/Delete/Backspace 模型
 *   来自 `useCombobox`（逐行移植）；关闭态 typeahead 直接提交匹配项；
 * - 键盘产生的高亮才画 focus ring（指针 hover 只有底色）；
 * - aria：combobox + listbox + option + aria-activedescendant；搜索模式下
 *   combobox 语义移到搜索输入框（官方 comboboxes-4）。
 *
 * 已登记偏差见 docs/parity/Selector.md。
 */

import {
  computed,
  createTextVNode,
  defineComponent,
  Fragment,
  h,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type Component,
  type FunctionalComponent,
  type VNode,
  type VNodeChild,
} from 'vue';
import {isImeKeyEvent, themeProps, toStyle} from '../../utils';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {InputClearButton, inputWrapperClasses, PanelSearchInput} from '../Field';
import {useMenuPress, usePressFeedback} from '../../composables';
import {useAnnounceAt} from '../../composables/useAnnounce';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {useMenuOverflow} from '../DropdownMenu';
import {groupStyles, inputGroupItemProps} from '../InputGroup';
import {Divider} from '../Divider';
import {Icon, renderIconSlot} from '../Icon';
import {getIndicator} from '../Indicator';
import {useThemeDefinition} from '../../theme';
import {useClearButtonLayerInvoker} from '../../composables/useClearButtonLayerInvoker';
import {Layer, useLayerId} from '../Layer';
import {isReleaseInFlight} from '../Layer/gestureCounter';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {layerAnimations} from '../Layer/layerAnimations.stylex';
import {Tooltip} from '../Tooltip';
import SelectorBottomSheet from './SelectorBottomSheet.vue';
import {usePresentationHold} from '../Popover/usePresentationHold';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import SelectorOption from './SelectorOption.vue';
import {useSelectedItemOverlayMargin} from './useSelectedItemOffset';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Selector/Selector.generated';
import {
  provideSelectorRowLayout,
  type SelectorRowLayout,
} from './SelectorRowLayoutContext';
import {
  filterOptionsByQuery,
  followHighlight,
  optionMatchesQuery,
  optionSignature,
  useCombobox,
  useTypeahead,
} from './hooks';
import {
  STATUS_ICON_COLOR_MAP,
  STATUS_ICON_MAP,
  type SelectorControlEmits,
  type SelectorControlProps,
} from './SelectorControl.types';
import {isDivider, isOptionData, isSection, normalizeOption} from './optionShape';
import {getSelectableOptionEntries} from './selectableOptionEntries';
import type {
  SelectorOptionData,
  SelectorOptionType,
} from './SelectorOption.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxSelectorControl', inheritAttrs: false});

const props = withDefaults(defineProps<SelectorControlProps>(), {
  isLoading: false,
  hasClear: false,
  hasSearch: false,
  isDefaultOpen: false,
  isInInputGroup: false,
  isRequired: false,
  hasRequiredDescription: false,
  value: undefined,
  // 文案兜底走共享 i18n（官方 useComponentTranslator + en fallback），
  // 缺省保留 undefined，由下方 resolved computed 取值。
  placeholder: undefined,
  searchPlaceholder: undefined,
  emptyText: undefined,
  emptySearchText: undefined,
});

const emit = defineEmits<SelectorControlEmits>();

// ===== i18n（官方 generated-english/Selector 同名 key） =====
const t = useComponentTranslator();
const placeholderText = computed(
  () => props.placeholder ?? t('@astryx.selector.placeholder'),
);
const searchPlaceholderText = computed(
  () => props.searchPlaceholder ?? t('@astryx.selector.searchPlaceholder'),
);
// 内容型 props 的 TS 联合含 boolean，Vue 运行时会把缺省值 cast 成 false；
// 用 `||` 保留官方 en fallback（false 不是合法内容）。
const emptyTextResolved = computed(
  () => props.emptyText || t('@astryx.selector.empty'),
);
const emptySearchTextResolved = computed(
  () => props.emptySearchText || t('@astryx.selector.emptySearchResults'),
);

const pressable = usePressFeedback();
const announce = useAnnounceAt(() => triggerEl.value);

// ---- 内部状态 --------------------------------------------------------------
const isOpen = ref(false);
const {usesSheet, isSheetPresented, releaseSheet} = usePresentationHold(
  () => props.presentation,
  isOpen,
);
const searchQuery = ref('');
const highlightedIndex = ref(-1);
const isKeyboardHighlight = ref(false);

const anchorEl = shallowRef<HTMLElement | null>(null);
const triggerEl = shallowRef<HTMLButtonElement | null>(null);
const searchEl = shallowRef<HTMLInputElement | null>(null);
const listboxEl = shallowRef<HTMLDivElement | null>(null);
const sheetFinalFocus = {get current() { return triggerEl.value; }};
const sheetInitialFocus = {get current() { return props.hasSearch ? searchEl.value : listboxEl.value; }};

function setAnchorEl(instance: unknown): void {
  anchorEl.value = (instance as HTMLElement | null) ?? null;
}
function setTriggerEl(instance: unknown): void {
  triggerEl.value = (instance as HTMLButtonElement | null) ?? null;
}
function setSearchEl(instance: unknown): void {
  searchEl.value = (instance as {el: HTMLInputElement | null} | null)?.el ?? null;
}
function setListboxEl(instance: unknown): void {
  listboxEl.value = (instance as HTMLDivElement | null) ?? null;
  combobox.getListboxProps().ref(listboxEl.value);
}

const isBusy = computed(() => props.isLoading);
const theme = useThemeDefinition();
const selectionMark = computed(() => getIndicator('check', theme.value));
const selectedItem = computed<SelectorOptionData | undefined>(
  () => props.selectedItem,
);

// ---- 过滤 / id --------------------------------------------------------------
const filteredItems = computed<SelectorOptionData[]>(() =>
  filterOptionsByQuery(props.selectableItems, searchQuery.value),
);
const listboxHasOverflow = useMenuOverflow(
  listboxEl,
  () => filteredItems.value.length,
  isOpen,
  () => filteredItems.value.length > 12,
);

function optionIndexFromRow(row: HTMLElement): number {
  const match = /-item-(\d+)$/.exec(row.id);
  return match == null ? -1 : Number(match[1]);
}

const listboxPress = useMenuPress(() => ({
  menuRef: listboxEl,
  itemSelector: '[role="option"]:not([aria-disabled="true"])',
  isEnabled: isOpen.value && !props.isDisabled && !props.isEffectivelyReadOnly,
  onHighlight: row => {
    const index = row == null ? -1 : optionIndexFromRow(row);
    const item = filteredItems.value[index];
    if (item) combobox.onItemMouseEnter(item, index, () => { isKeyboardHighlight.value = false; });
    else {
      isKeyboardHighlight.value = false;
      combobox.setHighlightedIndex(-1);
    }
  },
  onActivate: row => {
    const item = filteredItems.value[optionIndexFromRow(row)];
    if (item != null) selectItem(item);
  },
  onDismiss: hideSurface,
}));

function itemId(index: number): string {
  return `${props.ids.listboxId}-item-${index}`;
}

// ---- useCombobox（getter 形式，始终读最新状态） ------------------------------
const combobox = useCombobox<SelectorOptionData>({
  getSelectableItems: () => filteredItems.value,
  getValue: () => props.value,
  getIsOpen: () => isOpen.value,
  isDisabled: () => props.isDisabled || props.isEffectivelyReadOnly,
  hasSearch: () => props.hasSearch,
  onOpen: showSurface,
  onClose: hideSurface,
  onSelect: value => emit('select', value),
  onClear: clearSelection,
  canClear: () => props.hasClear,
  onSearchSeed: char => appendSearchQuery(char),
  listboxId: props.ids.listboxId,
});

watch(combobox.highlightedIndex, index => {
  highlightedIndex.value = index;
});

// ---- typeahead（关闭态直接提交匹配项；打开态移动高亮） ----------------------
const typeahead = useTypeahead({
  getItemLabels: () =>
    props.selectableItems.map(item => item.label ?? item.value),
  isDisabled: index => props.selectableItems[index]?.disabled === true,
  getCurrentIndex: () =>
    isOpen.value
      ? highlightedIndex.value
      : props.selectableItems.findIndex(item => item.value === props.value),
  onMatch: index => {
    const item = props.selectableItems[index];
    if (item == null) return;
    if (isOpen.value) {
      combobox.setHighlightedIndex(index);
    } else if (item.value !== props.value) {
      emit('select', item.value);
      announce(item.label ?? item.value);
    }
  },
});

// ---- 打开 / 关闭 ------------------------------------------------------------
/**
 * Opens the surface and reports whether it showed now. As upstream
 * useSelectorPresentation.show(): a bottom sheet shows at once; the light-dismiss
 * popover asked to show while a press's release is handled shows only after that
 * release (useLayer defers it through afterRelease), so the call reports false and
 * useCombobox skips the opening highlight. An open surface does not show again.
 */
function showSurface(): boolean {
  if (props.isDisabled || props.isEffectivelyReadOnly) return false;
  if (isOpen.value) return false;
  const showsNow = usesSheet.value || !isReleaseInFlight();
  isOpen.value = true;
  emit('openChange', true);
  return showsNow;
}

function hideSurface(): void {
  if (!isOpen.value) return;
  isOpen.value = false;
  combobox.setHighlightedIndex(-1);
  isKeyboardHighlight.value = false;
  searchQuery.value = '';
  typeahead.reset();
  announce('');
  emit('openChange', false);
}

function handleLayerOpenChange(open: boolean): void {
  if (open) {
    showSurface();
  } else {
    hideSurface();
  }
}

function handleLayerPresented(): void {
  if (shouldOverlay.value) remeasure();
  if (!props.hasSearch || usesSheet.value) return;
  void nextTick(() => {
    const input = searchEl.value;
    if (!isOpen.value || usesSheet.value || input == null) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
}

watch(
  () => props.isEffectivelyReadOnly,
  readOnly => {
    if (readOnly && isOpen.value) hideSurface();
  },
);

const shouldOverlay = computed(() => !usesSheet.value && props.placement == null && !props.hasSearch);
const {marginBlockStart, isPositioned, remeasure} = useSelectedItemOverlayMargin({
  isOpen: () => shouldOverlay.value && isOpen.value,
  selectedItemIndex: () => filteredItems.value.findIndex(item => item.value === props.value),
  listboxId: () => props.ids.listboxId,
  listboxRef: listboxEl,
  anchorRef: anchorEl,
});
// 官方 hook 级 xstyle：layerAnimations[placement ?? 'below'] —— 入场动画所有权
// 在内层表面（官方注释：anchored layer 自身动画每帧重排）。
const entranceXstyle = computed(() => layerAnimations[props.placement ?? 'below']);
const overlayMarginStyle = computed<Record<string, string> | undefined>(() =>
  marginBlockStart.value == null
    ? undefined
    : {
        '--_selector-overlay-margin': marginBlockStart.value,
        marginBlockStart: 'var(--_selector-overlay-margin)',
      },
);

onMounted(() => {
  if (props.isDefaultOpen && !props.isDisabled && !props.isEffectivelyReadOnly) {
    showSurface();
  }
});

onBeforeUnmount(() => {
  typeahead.reset();
});

watch(searchQuery, () => {
  combobox.setHighlightedIndex(-1);
});

// 选项集合变化：高亮跟随其 value（官方 followHighlight）。
const lastSignature = ref(optionSignature(props.selectableItems));
const lastItems = ref<readonly SelectorOptionData[]>(props.selectableItems);
watch(
  () => props.selectableItems,
  items => {
    const signature = optionSignature(items);
    if (signature === lastSignature.value) return;
    if (highlightedIndex.value >= 0) {
      combobox.setHighlightedIndex(
        followHighlight(lastItems.value, items, highlightedIndex.value),
      );
    }
    lastSignature.value = signature;
    lastItems.value = items;
  },
);

// ---- 事件 ------------------------------------------------------------------
function handleTriggerClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  props.callerOnClick?.(event);
}

function handleControlBoxClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (event.defaultPrevented || props.isEffectivelyReadOnly) return;
  isKeyboardHighlight.value = false;
  combobox.onTriggerClick();
}

function handleTriggerKeyDown(event: KeyboardEvent): void {
  if (props.isDisabled) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
    }
    return;
  }
  if (usesSheet.value && isOpen.value && event.key === 'Tab') {
    props.callerOnKeyDown?.(event);
    return;
  }
  if (props.isEffectivelyReadOnly || isImeKeyEvent(event)) {
    props.callerOnKeyDown?.(event);
    return;
  }
  isKeyboardHighlight.value = true;
  if (!props.hasSearch && typeahead.onKeyDown(event)) {
    event.preventDefault();
    return;
  }
  combobox.onKeyDown(event);
  if (!event.defaultPrevented) {
    props.callerOnKeyDown?.(event);
  }
}

function clearSelection(): void {
  typeahead.reset();
  emit('clear');
}

function handleClear(event: MouseEvent): void {
  event.stopPropagation();
  clearSelection();
  if (event.detail === 0) triggerEl.value?.focus();
}

// ---- 搜索输入 --------------------------------------------------------------
function appendSearchQuery(char: string): void {
  handleSearchChange(searchQuery.value + char);
}

function handleSearchChange(next: string): void {
  if (searchQuery.value === next) return;
  searchQuery.value = next;
  if (next === '' || props.isLoading) {
    announce('');
    return;
  }
  const count = filterOptionsByQuery(props.selectableItems, next).length;
  if (count > 0) announce(t('@astryx.selector.resultCount', {count}));
}

const emptyStateEl = shallowRef<HTMLElement | null>(null);
useAnnounceRenderedText(
  emptyStateEl,
  () => isOpen.value && !props.isLoading && filteredItems.value.length === 0,
  searchQuery,
  {observeChanges: true},
);

function handleSearchKeyDown(event: KeyboardEvent): void {
  if (isImeKeyEvent(event) || props.isDisabled || props.isEffectivelyReadOnly) return;
  const {key} = event;
  if (key === 'Tab') {
    if (!usesSheet.value && (event.shiftKey || searchQuery.value === '')) hideSurface();
    return;
  }
  if (
    key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'PageUp' &&
    key !== 'PageDown' && key !== 'Enter' && key !== 'Escape'
  ) return;

  isKeyboardHighlight.value = true;
  combobox.onKeyDown(event);
  if (!isOpen.value && !usesSheet.value && (key === 'Escape' || key === 'Enter')) {
    triggerEl.value?.focus();
  }
}

function handleSearchContainerKeyDown(event: KeyboardEvent): void {
  if (event.target === searchEl.value || usesSheet.value || isImeKeyEvent(event)) return;
  if (event.key === 'Tab' && !event.shiftKey) hideSurface();
}

// ---- 行交互 ----------------------------------------------------------------
function selectItem(item: SelectorOptionData): void {
  if (props.isDisabled || props.isEffectivelyReadOnly || item.disabled) return;
  emit('select', item.value);
  hideSurface();
  if (!usesSheet.value) triggerEl.value?.focus();
}

function hoverItem(item: SelectorOptionData, index: number): void {
  if (item.disabled) return;
  if (highlightedIndex.value !== index) {
    combobox.onItemMouseEnter(item, index, () => { isKeyboardHighlight.value = false; });
  }
}

// ---- aria 连线 -------------------------------------------------------------
const triggerRole = computed(() =>
  props.isEffectivelyReadOnly || !props.hasSearch ? 'combobox' : undefined,
);
const triggerAriaHaspopup = computed<'listbox' | 'dialog' | undefined>(() =>
  props.isEffectivelyReadOnly
    ? undefined
    : usesSheet.value
      ? 'dialog'
      : 'listbox',
);
const triggerAriaExpanded = computed(() =>
  props.isEffectivelyReadOnly ? false : isOpen.value,
);
const triggerAriaControls = computed(() =>
  props.isEffectivelyReadOnly ? undefined : props.ids.listboxId,
);
const triggerActiveDescendant = computed(() =>
  !props.isEffectivelyReadOnly &&
  !props.hasSearch &&
  !usesSheet.value &&
  isOpen.value &&
  listboxEl.value != null &&
  highlightedIndex.value >= 0
    ? itemId(highlightedIndex.value)
    : undefined,
);
const statusTipId = useLayerId();
const disabledTipId = useLayerId();
const popupId = props.ids.listboxId + '-popup';
const clearButtonInvoker = useClearButtonLayerInvoker(popupId, () => isOpen.value && !usesSheet.value);
const statusButtonEl = shallowRef<HTMLButtonElement | null>(null);
const showsStatusTooltip = computed(() => props.statusVariant === 'tooltip' && Boolean(props.status?.message));
const showsDisabledTooltip = computed(() => props.isDisabled && Boolean(props.disabledMessage));

const resolvedDescribedBy = computed(() => {
  const parts = [
    props.ariaDescribedBy,
    showsStatusTooltip.value ? statusTipId : null,
    showsDisabledTooltip.value ? disabledTipId : null,
    props.hasRequiredDescription ? props.ids.requiredDescriptionId : null,
  ].filter((part): part is string => part != null && part !== '');
  return parts.length > 0 ? parts.join(' ') : undefined;
});

const showClear = computed(
  () =>
    props.hasClear &&
    props.committedValue != null &&
    !props.isDisabled &&
    !props.isEffectivelyReadOnly,
);
const showStatusIcon = computed(
  () => props.status != null && props.statusVariant !== 'detached',
);

// ---- 图标槽 -----------------------------------------------------------------
const startIconNode = computed<VNode | null>(() =>
  props.startIcon == null || typeof props.startIcon === 'boolean'
    ? null
    : (renderIconSlot(props.startIcon as never, {
        size: 'sm',
        color: 'secondary',
      }) as VNode),
);
const selectedIconNode = computed<VNode | null>(() =>
  selectedItem.value?.icon == null
    ? null
    : (renderIconSlot(selectedItem.value.icon as never, {
        size: 'sm',
        color: 'secondary',
      }) as VNode),
);

// ---- 内容渲染（VNode / 组件 / 文本统一） -------------------------------------
function toVNode(value: unknown): VNode | null {
  if (value == null || typeof value === 'boolean') return null;
  if (isVNode(value)) return value as VNode;
  if (Array.isArray(value)) return h(Fragment, null, value as VNodeChild[]);
  if (typeof value === 'string' || typeof value === 'number') {
    return createTextVNode(String(value));
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as Component);
  }
  return null;
}

const Rendered: FunctionalComponent<{content: unknown}> = componentProps =>
  toVNode(componentProps.content);
Rendered.props = ['content'];

function optionContent(item: SelectorOptionData): VNode {
  if (props.renderOption) {
    const vnode = toVNode(props.renderOption(item));
    if (vnode != null) return vnode;
  }
  return h(SelectorOption, {
    icon: item.icon as never,
    label: item.label ?? item.value,
    description: item.description as never,
  });
}

// ---- listbox 行构建 --------------------------------------------------------
type PanelOption = {kind: 'option'; item: SelectorOptionData; index: number};
type PanelDivider = {kind: 'divider'; key: string};
interface PanelSection {
  kind: 'section';
  key: string;
  title: string | undefined;
  rows: PanelOption[];
}
type PanelRow = PanelOption | PanelDivider | PanelSection;

// 官方 `normalizedOf`：以**调用方给定的原始选项**（字符串或对象同一性）为键，
// 不是 value——同 value 不同 label 的两个对象在官方各渲染各的规范化结果。
const normalizedOf = computed(() => {
  const entries = getSelectableOptionEntries(
    props.options as readonly SelectorOptionType[],
  );
  return new Map<string | SelectorOptionData, SelectorOptionData>(
    entries.map(entry => [entry.source, entry.item]),
  );
});

function buildRows(): PanelRow[] {
  const query = searchQuery.value;
  const isSearching = props.hasSearch && query !== '';
  const rows: PanelRow[] = [];
  const matches = (item: SelectorOptionData) =>
    !isSearching || optionMatchesQuery(item, query);
  let flatIndex = 0;
  for (let i = 0; i < props.options.length; i++) {
    const option = props.options[i] as SelectorOptionType;
    if (isDivider(option)) {
      if (isSearching) continue;
      rows.push({kind: 'divider', key: `divider-${i}`});
    } else if (isSection(option)) {
      const sectionRows: PanelOption[] = [];
      for (const opt of option.options) {
        const normalized = normalizedOf.value.get(opt) ?? normalizeOption(opt);
        if (!matches(normalized)) continue;
        sectionRows.push({kind: 'option', item: normalized, index: flatIndex});
        flatIndex++;
      }
      if (sectionRows.length === 0) continue;
      rows.push({
        kind: 'section',
        key: `section-${i}`,
        title: option.title,
        rows: sectionRows,
      });
    } else if (isOptionData(option)) {
      const normalized =
        normalizedOf.value.get(option) ?? normalizeOption(option);
      if (!matches(normalized)) continue;
      rows.push({kind: 'option', item: normalized, index: flatIndex});
      flatIndex++;
    }
  }
  return rows;
}

function renderOptionRow(row: PanelOption): VNode {
  const {item, index} = row;
  const isHighlighted = index === highlightedIndex.value;
  const isSelected = item.value === props.committedValue;
  const themed = themeProps('selector-option-row', {
    size: props.size,
    highlighted: isHighlighted ? 'highlighted' : null,
    selected: isSelected ? 'selected' : null,
    disabled: item.disabled ? 'disabled' : null,
  });
  const attrs: Record<string, unknown> = {
    id: itemId(index),
    role: 'option',
    'aria-selected': isSelected ? 'true' : 'false',
    'aria-disabled': item.disabled ? 'true' : undefined,
    onClick: () => selectItem(item),
    onMouseenter: () => hoverItem(item, index),
    ...themed,
    class: [
      themed.class,
      'astryx-selector__option',
      `astryx-selector__option--size-${props.size}`,
      isHighlighted ? 'astryx-selector__option--highlighted' : null,
      isHighlighted && isKeyboardHighlight.value
        ? 'astryx-selector__option--keyboard-highlighted'
        : null,
      isSelected ? 'astryx-selector__option--selected' : null,
      item.disabled ? 'astryx-selector__option--disabled' : null,
    ],
  };
  const check = themeProps('selector-check');
  const mark = h('span', {class: 'astryx-selector__option-mark'}, [
    h(selectionMark.value, {
      state: isSelected ? 'checked' : 'unchecked',
      size: 'sm',
      isDisabled: item.disabled ?? false,
      ...check,
      class: [check.class, 'astryx-selector__option-check'],
    }),
  ]);
  const content = h('span', {class: 'astryx-selector__option-content'}, [
    h(Rendered, {content: optionContent(item)}),
  ]);
  return h(
    'div',
    attrs,
    props.indicatorPosition === 'start' ? [mark, content] : [content, mark],
  );
}

function renderRows(): VNode[] | VNode {
  if (filteredItems.value.length === 0 && !props.isLoading) {
    const message =
      searchQuery.value !== ''
        ? emptySearchTextResolved.value
        : emptyTextResolved.value;
    const themed = themeProps('selector-empty-state');
    return h('div', {
      ref: (element: unknown) => { emptyStateEl.value = element as HTMLElement | null; },
      role: 'presentation',
      ...themed,
      class: [themed.class, 'astryx-selector__empty'],
    }, [toVNode(message)]);
  }
  const nodes: VNode[] = [];
  for (const row of buildRows()) {
    if (row.kind === 'divider') {
      nodes.push(
        h(Divider, {
          key: row.key,
          class: 'astryx-selector__divider',
          'aria-hidden': 'true',
        }),
      );
    } else if (row.kind === 'section') {
      const themed = themeProps('selector-section-heading');
      nodes.push(
        h('div', {role: 'group', 'aria-label': row.title, key: row.key}, [
          row.title
            ? h('div', {
                'aria-hidden': 'true',
                ...themed,
                class: [themed.class, 'astryx-selector__section-heading'],
              }, row.title)
            : null,
          ...row.rows.map(renderOptionRow),
        ]),
      );
    } else {
      nodes.push(renderOptionRow(row));
    }
  }
  return nodes;
}

const Panel = defineComponent({
  name: 'SelectorPanel',
  setup() {
    return () => renderPanel();
  },
});

function renderPanel(): VNode {
  const listbox = h('div', {
    id: props.ids.listboxId,
    ref: setListboxEl,
    role: 'listbox',
    tabindex: usesSheet.value && !props.hasSearch ? 0 : undefined,
    onKeydown: usesSheet.value && !props.hasSearch ? handleTriggerKeyDown : undefined,
    'aria-label': props.label,
    'aria-activedescendant':
      highlightedIndex.value >= 0 && filteredItems.value.length > 0
        ? itemId(highlightedIndex.value)
        : undefined,
    class: [
      'astryx-selector__dropdown',
      !usesSheet.value && props.variant === 'input' ? 'astryx-selector__dropdown--input' : null,
      listboxHasOverflow.value ? 'astryx-selector__dropdown--overflow' : null,
      shouldOverlay.value && !isPositioned.value ? 'astryx-selector__dropdown--hidden' : null,
    ],
    ...listboxPress.menuProps,
    onMousedown: (event: MouseEvent) => event.preventDefault(),
  }, [renderRows()]);
  if (!props.hasSearch) return listbox;
  const searchTheme = themeProps('selector-search');
  return h('div', {class: 'astryx-selector__search-panel'}, [
    h(PanelSearchInput, {
      ...searchTheme,
      ref: setSearchEl,
      id: props.ids.searchId,
      class: [searchTheme.class, !usesSheet.value && props.variant === 'input' ? 'astryx-selector__search-row' : null],
      label: t('@astryx.selector.searchOptions'),
      clearLabel: t('@astryx.textInput.clearLabel', {label: t('@astryx.selector.searchOptions')}),
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': 'true',
      'aria-controls': props.ids.listboxId,
      'aria-activedescendant':
        highlightedIndex.value >= 0 && filteredItems.value.length > 0
          ? itemId(highlightedIndex.value)
          : undefined,
      'aria-required': props.isRequired ? 'true' : undefined,
      placeholder: searchPlaceholderText.value,
      value: searchQuery.value,
      onValueChange: handleSearchChange,
      onKeyDown: handleSearchKeyDown,
      onContainerKeyDown: handleSearchContainerKeyDown,
    }),
    h(Divider),
    listbox,
  ]);
}

// ---- 根元素 ----------------------------------------------------------------
const rootThemeProps = computed(() =>
  themeProps('selector', {
    variant: props.variant,
    size: props.size,
    status: props.status?.type ?? null,
    disabled: props.isDisabled ? 'disabled' : null,
    readonly: props.isEffectivelyReadOnly ? 'readonly' : null,
  }),
);

const rootBindings = computed(() => ({
  ...pressable,
  ...(props.isInInputGroup ? inputGroupItemProps : {}),
  ...rootThemeProps.value,
}));

const rootClasses = computed(() => [
  // 官方 inputWrapperStyles.base + 状态/禁用类（Field 的共享 input 盒样式）。
  ...inputWrapperClasses({
    status:
      props.variant === 'input' ? (props.status?.type ?? null) : null,
    isDisabled: props.isDisabled,
    hasStatusHoverShadow: props.variant === 'input',
    disabledFocusRing:
      props.variant === 'input' && props.isDisabled ? 'ring' : null,
  }),
  'astryx-selector',
  props.isInInputGroup && props.variant !== 'ghost' ? groupStyles.inGroup : null,
  props.isInInputGroup ? 'astryx-selector--in-group' : null,
  props.controlClassName,
  props.isEffectivelyReadOnly ? 'astryx-selector--readonly' : null,
  selectedItem.value == null ? 'astryx-selector--placeholder' : null,
  isOpen.value ? 'astryx-selector--open' : null,
  isOpen.value ? 'astryx-selector--pointer-focus-restored' : null,
  props.variant === 'input'
    ? 'astryx-selector__variant-input'
    : props.variant === 'secondary'
      ? 'astryx-selector__variant-secondary'
      : 'astryx-selector__variant-ghost',
  // 官方 `variant !== 'input' && interactionOverlayStyles.backgroundImage`；禁用 /
  // 只读时 triggerGhostDisabled / triggerGhostReadOnly 的 backgroundImage 整体替换
  // 覆盖层的 background-image，强度与释放动画仍在，所以只组合 pressedAlpha。
  props.variant === 'input'
    ? null
    : props.isDisabled || props.isEffectivelyReadOnly
      ? interactionOverlayStyles.pressedAlpha
      : interactionOverlayStyles.backgroundImage,
]);

provideSelectorRowLayout(
  computed<SelectorRowLayout>(() =>
    props.isInInputGroup ? 'inline' : 'stacked',
  ),
);

defineExpose({
  el: triggerEl,
  isOpen,
  show: showSurface,
  hide: hideSurface,
  focus: () => triggerEl.value?.focus(),
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 Selector.tsx `styles` / `sizeStyles` / `itemSizeStyles` 逐条翻译。
   * 选择器：稳定类 `.astryx-selector` + data-*（variant/size/status/disabled/
   * readonly）+ `astryx-selector__<part>` 内部类。
   * ========================================================================== */

  .astryx-selector__status-button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    border-radius: var(--radius-element);
  }

  .astryx-selector__status-button:is(:disabled,[aria-disabled="true"]) {
    cursor: default;
  }

  /* ---- triggerContainer：控件盒（官方 styles.triggerContainer） ----------- */
  .astryx-selector {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    width: 100%;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    color: var(--color-text-primary);
    cursor: pointer;
  }
  /* iOS 16px 下限：仅粗指针 + WebKit 生效（官方同一条件嵌套）。 */
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-selector {
        font-size: max(1rem, var(--text-label-size));
      }
    }
  }
  .astryx-selector[data-disabled='disabled'] {
    cursor: default;
  }

  /* ---- trigger：combobox 按钮（官方 styles.trigger） ---------------------- */
  .astryx-selector__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 0;
    min-width: 0;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
    cursor: pointer;
    outline: none;
  }
  .astryx-selector__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- triggerPlaceholder ------------------------------------------------- */
  .astryx-selector--placeholder {
    color: var(--color-text-secondary);
  }

  /* ---- triggerLabel / triggerValue --------------------------------------- */
  .astryx-selector__label {
    flex-grow: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: start;
  }
  .astryx-selector__value {
    flex-grow: 1;
    min-width: 0;
    overflow: hidden;
    text-align: start;
  }

  /* ---- triggerIcon / triggerIconRotation / triggerIconOpen ---------------- */
  .astryx-selector__trigger-icon {
    flex-shrink: 0;
  }
  .astryx-selector__trigger-icon {
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    transform-origin: center;
  }
  .astryx-selector__trigger-icon--open {
    transform: rotate(180deg);
  }

  /* ---- triggerGhost / triggerSecondary ----------------------------------- */
  .astryx-selector[data-variant='ghost'] {
    --_astryx-press-scale: initial;
    width: auto;
    border-width: 0;
    line-height: max(var(--spacing-5), 20px, 1rem);
    background-color: transparent;
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  .astryx-selector[data-variant='ghost']:hover:not(:focus-within):where(:not(:disabled, [aria-disabled='true'])) {
    box-shadow: none;
  }
  .astryx-selector[data-variant='ghost']:focus-within {
    box-shadow: none;
  }
  .astryx-selector[data-variant='ghost']:active:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (pointer: coarse) {
    .astryx-selector[data-variant='ghost']:active:not(:has([aria-expanded='true'])) {
      transform: scale(1);
    }
  }
  .astryx-selector[data-variant='ghost'][data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-selector[data-variant='ghost']:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }

  .astryx-selector[data-variant='secondary'] {
    --_astryx-press-scale: initial;
    width: auto;
    border-width: 0;
    line-height: max(var(--spacing-5), 20px, 1rem);
    background-color: var(--color-neutral);
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  .astryx-selector[data-variant='secondary']:hover:not(:focus-within):where(:not(:disabled, [aria-disabled='true'])) {
    box-shadow: none;
  }
  .astryx-selector[data-variant='secondary']:focus-within {
    box-shadow: none;
  }
  .astryx-selector[data-variant='secondary']:active:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  @media (pointer: coarse) {
    .astryx-selector[data-variant='secondary']:active:not(:has([aria-expanded='true'])) {
      transform: scale(1);
    }
  }
  .astryx-selector[data-variant='secondary'][data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-selector[data-variant='secondary']:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }

  /* hover / 鼠标 :active / 触摸按压：根组合共享 interactionOverlayStyles.backgroundImage
     （utils/interactionOverlay.css，见 controlBoxClasses）。 */
  /* 官方 `focusWithinOwner`（Selector.tsx L2358-2361：仅非 input 变体组合；
     focusOwner.stylex.ts 的 rest 默认 + OWNER_FOCUSED 条件）：环画在 wrapper
     外侧（`--focus-outline-offset` 为正值），只随 wrapper 自己的标记控件
     （trigger 按钮 = 直接子级 data-astryx-focus-owner）的键盘焦点出现；
     clear / status 按钮各自画自己的环。 */
  .astryx-selector[data-variant='ghost'],
  .astryx-selector[data-variant='secondary'] {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-selector[data-variant='ghost']:has(> [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible),
  .astryx-selector[data-variant='secondary']:has(> [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- triggerGhostDisabled / triggerReadOnly / triggerGhostReadOnly ------ */
  .astryx-selector[data-variant='ghost'][data-disabled='disabled'] {
    background-image: none;
    transform: none;
  }
  .astryx-selector[data-variant='ghost'][data-disabled='disabled']:active {
    transform: none;
  }
  .astryx-selector[data-variant='ghost'][data-disabled='disabled'][data-astryx-press='on'] {
    transform: none;
  }
  .astryx-selector[data-readonly='readonly'] {
    cursor: default;
  }
  .astryx-selector[data-variant='ghost'][data-readonly='readonly'] {
    background-image: none;
    transform: none;
  }
  .astryx-selector[data-variant='ghost'][data-readonly='readonly']:active {
    transform: none;
  }
  .astryx-selector[data-variant='ghost'][data-readonly='readonly'][data-astryx-press='on'] {
    transform: none;
  }

  /* ---- statusButton（状态 tooltip 变体的图标按钮；tooltip 未移植，规则保留） */
  .astryx-selector__status-button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    border-radius: var(--radius-element);
  }
  .astryx-selector__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- 浮层容器（官方 styles.popover / dropdown / searchPanel） ----------- */
  .astryx-selector__popup {
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: anchor-size(width);
  }
  .astryx-selector__search-panel {
    display: flex;
    flex-direction: column;
    max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
  }
  .astryx-selector__dropdown {
    box-sizing: border-box;
    min-height: 0;
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    overflow-y: auto;
    outline: none;
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-1);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-duration: 200ms;
    transition-duration: 0;
    transition-timing-function: ease;
    transition-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
  }
  .astryx-selector__dropdown--input {
    padding-inline: calc(var(--spacing-1) + var(--border-width));
  }
  .astryx-selector__dropdown {
    touch-action: pinch-zoom;
  }
  .astryx-selector__dropdown--overflow {
    touch-action: pan-y pinch-zoom;
    overscroll-behavior: contain;
  }
  /* 官方 dropdownHidden：选中项覆盖位置算出前先隐藏列表。 */
  .astryx-selector__dropdown--hidden {
    opacity: 0;
    transition-property: none;
  }
  .astryx-selector__search-row {
    padding-inline: calc(var(--spacing-1) + var(--border-width));
  }

  /* ---- 空态 / 分组标题 / 分隔线 ------------------------------------------ */
  .astryx-selector__empty {
    padding: var(--spacing-3);
    text-align: center;
    color: var(--color-text-secondary);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
  }
  .astryx-selector__section-heading {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
  .astryx-selector__divider {
    margin-block: var(--spacing-1);
  }

  /* ---- 选项行（官方 styles.item / itemContent / mark / 状态修饰） -------- */
  .astryx-selector__option {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    width: 100%;
    padding: var(--spacing-2);
    border-radius: var(--radius-element);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    cursor: pointer;
    text-align: start;
    outline-style: none;
  }
  .astryx-selector__option:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-selector__option-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex: 1;
    min-width: 0;
  }
  .astryx-selector__option-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    min-width: 1rem;
  }
  .astryx-selector__option-mark:empty {
    display: none;
  }
  .astryx-selector__option-check {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    color: var(--color-icon-primary);
  }
  .astryx-selector__option--highlighted {
    background-color: var(--color-overlay-hover);
  }
  .astryx-selector__option--keyboard-highlighted {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }
  .astryx-selector__option--selected {
    font-weight: var(--font-weight-medium);
  }
  .astryx-selector__option--disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* ---- sizeStyles（trigger 尺寸，按 data-size 反射） ---------------------- */
  .astryx-selector[data-size='sm'] {
    min-height: var(--size-element-sm);
    line-height: max(min(var(--spacing-5), max(var(--size-element-sm) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
    padding-block: calc((var(--size-element-sm) - max(min(var(--spacing-5), max(var(--size-element-sm) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
  }
  .astryx-selector[data-size='md'] {
    min-height: var(--size-element-md);
    line-height: max(min(var(--spacing-5), max(var(--size-element-md) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
    padding-block: calc((var(--size-element-md) - max(min(var(--spacing-5), max(var(--size-element-md) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
  }
  .astryx-selector[data-size='lg'] {
    min-height: var(--size-element-lg);
    line-height: max(min(var(--spacing-5), max(var(--size-element-lg) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
    padding-block: calc((var(--size-element-lg) - max(min(var(--spacing-5), max(var(--size-element-lg) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
  }

  /* ---- itemSizeStyles（选项行尺寸） --------------------------------------
   * 官方 `itemSizeStyles[size]` 直接组合在**选项行**上（`stylex.props(styles.item,
   * itemSizeStyles[size])`）。Vue 早先用 `.astryx-selector[data-size] .astryx-selector__option`
   * 祖先限定，但浮层经 Layer **Teleport 到层宿主**、不在 `.astryx-selector`
   * 子树内 → 规则永不命中（选项行落到 base padding 8px、行高 36 而非 32，
   * L5 交互态打开态实测）。改为与官方同形的行内尺寸类。 */
  .astryx-selector__option--size-sm {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  .astryx-selector__option--size-md {
    padding-block: var(--spacing-1-5);
  }

  /* ---- InputGroup 内几何（官方 triggerInGroup / triggerButtonInGroup /
     triggerValueInGroup）：组内由组决定行高。 --------------------------------- */
  .astryx-selector.astryx-selector--in-group {
    min-height: 0;
    padding-block: 0;
    line-height: max(var(--spacing-5), 20px, 1rem);
  }
  .astryx-selector.astryx-selector--in-group .astryx-selector__trigger {
    align-self: stretch;
  }
  .astryx-selector.astryx-selector--in-group .astryx-selector__value {
    max-height: 100%;
  }

  /* ---- pointerRestoredFocus（官方 selectorPresentationStyles） ------------ */
  .astryx-selector--pointer-focus-restored {
    border-color: var(--color-border-emphasized);
    box-shadow: none;
    outline-width: 0;
    outline-style: none;
  }

  /* ---- BottomSheet 呈现（官方 SelectorBottomSheet styles） ---------- */
  .astryx-selector__sheet-content {
    width: 100%;
  }
  .astryx-selector__sheet-heading {
    margin-bottom: var(--spacing-2);
    margin-inline: var(--spacing-3);
  }


}
</style>
