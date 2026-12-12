<template>
  <!--
    官方 MultiSelector DOM（SSR 关闭态，逐节点对齐）：
    <div class="astryx-field"> → label + [input-status wrapper]
      <div data-astryx-pressable class="astryx-multi-selector"
           data-variant data-size [data-status] [data-disabled] [data-readonly]>
        <button role=combobox aria-haspopup=listbox aria-expanded …>
          <span class="astryx-multi-selector__content">
            <span class="astryx-multi-selector__text">"N selected" | placeholder</span>
          </span>
        </button>
        [hidden inputs] [Spinner] [clear Button]
        [status icon | chevron with themeProps('multi-selector-indicator-icon')]
      </div>
      <template>（Layer 关闭态惰性哨兵）
    </div>
  -->
  <component
    :is="renderTrigger || inputGroup ? AnchorOnly : Field"
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    :input-i-d="ids.triggerId"
    :label-i-d="fieldLabelId"
    :description-i-d="description ? ids.descriptionId : undefined"
    :is-optional="isOptional"
    :is-required="isRequired"
    :is-disabled="isDisabled"
    :status="fieldStatus"
    :status-variant="effectiveStatusVariant"
    :label-tooltip="labelTooltip"
    :width="width"
    :xstyle="container.xstyle"
    :class="container.className"
    :style="container.style">
    <div
      v-if="!renderTrigger"
      :ref="setAnchorEl"
      v-bind="rootBindings"
      :class="rootClasses"
      :style="controlBoxStyle"
      @click="handleControlBoxClick">
      <Rendered v-if="startIconNode != null" :content="startIconNode" />
      <VisuallyHidden v-if="inputGroup" :id="ids.inputLabelId">{{ label }}</VisuallyHidden>
      <VisuallyHidden v-if="inputGroup && description" :id="ids.descriptionId">{{ description }}</VisuallyHidden>
      <VisuallyHidden v-if="isEffectivelyReadOnly" :id="ids.readOnlyDescriptionId">
        {{ t('@astryx.input.readOnly') }}
      </VisuallyHidden>
      <VisuallyHidden
        v-if="hasRequiredDescription"
        :id="ids.requiredDescriptionId">
        {{ t('@astryx.field.required') }}
      </VisuallyHidden>
      <button
        :ref="setTriggerEl"
        v-bind="buttonAttrs"
        :id="ids.triggerId"
        type="button"
        :role="triggerRole"
        :aria-haspopup="triggerAriaHaspopup"
        :aria-expanded="isOpen"
        :aria-controls="isEffectivelyReadOnly ? undefined : ids.listboxId"
        :aria-activedescendant="triggerActiveDescendant"
        :aria-describedby="describedBy"
        :aria-labelledby="triggerLabelledBy"
        :aria-required="triggerAriaRequired"
        :aria-invalid="status?.type === 'error' ? 'true' : undefined"
        :aria-busy="isBusy ? 'true' : undefined"
        :aria-disabled="isDisabled ? 'true' : undefined"
        :aria-readonly="isEffectivelyReadOnly ? 'true' : undefined"
        @focus="handleTriggerFocus"
        tabindex="0"
        class="astryx-multi-selector__trigger"
        @click="handleTriggerClick"
        @keydown="handleTriggerKeyDown">
        <span class="astryx-multi-selector__content">
          <template v-if="triggerDisplay === 'badges' && selectedItems.length > 0">
            <span class="astryx-multi-selector__badges">
              <Badge
                v-for="item in displayedBadges"
                :key="item.value"
                :label="item.label"
                variant="neutral" />
              <span
                v-if="overflowBadgeCount > 0"
                class="astryx-multi-selector__overflow">
                +{{ overflowBadgeCount }}
              </span>
            </span>
          </template>
          <span v-else class="astryx-multi-selector__text"><SummaryText /></span>
        </span>
      </button>
      <template v-if="htmlName != null && !isDisabled">
        <input
          v-for="entry in value"
          :key="entry"
          type="hidden"
          :name="htmlName"
          :value="entry" />
      </template>
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <InputClearButton
        v-if="showClear"
        v-bind="clearButtonInvoker"
        class="astryx-multi-selector__clear"
        :label="t('@astryx.multiSelector.clearAll', {label})"
        @click="handleClear" />
      <button
        v-if="showsStatusTooltip && status"
        ref="statusButtonEl"
        class="astryx-multi-selector__status-button"
        type="button"
        :aria-label="t(`@astryx.input.statusButton.${status.type}`)"
        :aria-describedby="statusTipId"
        @click.stop>
        <Icon :icon="STATUS_ICON_MAP[status.type]" size="sm" :color="STATUS_ICON_COLOR_MAP[status.type]" />
      </button>
      <Icon
        v-else-if="showStatusIcon"
        :icon="STATUS_ICON_MAP[status!.type]"
        size="sm"
        :color="STATUS_ICON_COLOR_MAP[status!.type]" />
      <Icon
        v-else-if="!isEffectivelyReadOnly"
        icon="chevronDown"
        size="sm"
        color="secondary"
        :class="[
          'astryx-multi-selector__trigger-icon',
          {'astryx-multi-selector__trigger-icon--open': isOpen},
        ]"
        v-bind="themeProps('multi-selector-indicator-icon', {
          state: isOpen ? 'expanded' : 'collapsed',
        })" />
    </div>
    <template v-else>
      <CustomTrigger />
      <template v-if="htmlName != null && !isDisabled">
        <input v-for="entry in value" :key="entry" type="hidden" :name="htmlName" :value="entry" />
      </template>
    </template>

    <SelectorBottomSheet
      v-if="isSheetPresented"
      :open="isOpen"
      :label="label"
      :final-focus-ref="sheetFinalFocus"
      :initial-focus-ref="sheetInitialFocus"
      @open-change="handleLayerOpenChange"
      @settled="releaseSheet">
      <Panel />
    </SelectorBottomSheet>
    <Layer
      v-else-if="!usesSheet && !isEffectivelyReadOnly"
      :open="isOpen"
      :id="popupId"
      :anchor="anchorEl"
      placement="below"
      alignment="start"
      :offset="'var(--spacing-1)'"
      :light-dismiss="true"
      :dismiss-on-escape="true"
      :trap-focus="false"
      :autofocus="false"
      :return-focus="false"
      :has-entrance-animation="false"
      class="astryx-multi-selector__popup"
      @update:open="handleLayerOpenChange">
      <PopoverSurfaceBox
        :open="isOpen"
        surface-target="multi-selector-popup"
        role="none"
        :has-close-button="false">
        <Panel />
      </PopoverSurfaceBox>
    </Layer>
    <Tooltip
      v-if="!renderTrigger && showsStatusTooltip"
      :id="statusTipId"
      :anchor="statusButtonEl"
      :content="status?.message" />
    <Tooltip
      v-if="!renderTrigger && showsDisabledTooltip"
      :id="disabledTipId"
      :anchor="triggerEl"
      :content="disabledMessage"
      focus-trigger="always" />
  </component>
</template>

<script setup lang="ts" generic="T extends MultiSelectorOptionType">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MultiSelector/MultiSelector.tsx（2897 行）
//           + hooks.ts（395 行）+ types.ts

/**
 * @file MultiSelector.vue
 * @input props: label / options / value / onChange→change / triggerDisplay /
 *   formatValue / maxBadges / hasSelectAll / hasSelect / status / variant /
 *   size / isDisabled / isReadOnly / isLoading / hasClear / htmlName /
 *   renderTrigger（函数 prop）/ 等
 * @output 多选选择器：Field 盒 + 控件盒（combobox）+ 多选 listbox
 *   （checkbox 行 / 全选行 / 分组 / 分隔线 / 搜索 / 空态）。
 * @position MultiSelector 家族入口。
 *
 * 行为逐条对齐官方（核心子集）：
 * - trigger 关闭态按 `triggerDisplay` 渲染 summary：count（"N selected"）/
 *   labels（"A, B, +N"）/ badges（Badge + "+N"）；
 * - 点击/Enter 切换选项并保持面板打开（多选语义）；Escape/Tab/外部点击关闭；
 * - `hasSelectAll` 提供全选/全不选行；`hasClear` 清除全部；
 * - aria：trigger combobox + listbox/option + aria-activedescendant；
 *   `hasSearch` 把 combobox 语义移到面板搜索框。
 *
 * popover 的选中项覆盖测量仍待对齐（见 docs/parity/MultiSelector.md）。
 */

import {useSize} from '../SizeContext';
import {
  computed,
  createTextVNode,
  defineComponent,
  Fragment,
  h,
  inject,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  useId,
  useAttrs,
  watch,
  type Component,
  type FunctionalComponent,
  type VNode,
  type VNodeChild,
} from 'vue';
import {isImeKeyEvent, themeProps, toStyle} from '../../utils';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {isHTMLElement, useAnnounce, useDevWarning, usePressFeedback} from '../../composables';
import {activeElementFor, isDocument, isShadowRoot} from '../../composables/nodeType';
import {useAnnounceAt} from '../../composables/useAnnounce';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {useImperativeHandle} from '../../composables/useMergedRefs';
import {useFocusReturnVisibility} from '../../composables/useFocusReturnVisibility';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {returnFocusForLastInput} from '../../utils/focusReturn';
import {registerEnglishFallback, useComponentTranslator, getLocaleDirection, useLocale} from '../../i18n';
import {createListPartsFormatter} from '../../i18n/listFormat';
import {isolatedText} from '../../utils/textDirection';
import english from '../../i18n/generated-english/MultiSelector/MultiSelector.generated';
import {Badge} from '../Badge';
import {CheckboxInput} from '../CheckboxInput';
import {Tooltip} from '../Tooltip';
import {Divider} from '../Divider';
import {Field, InputClearButton, inputPointerRestoredFocusClass, inputWrapperClasses, PanelSearchInput, useFieldInputStyling, useResolvedOptionality} from '../Field';
import {selectorTriggerClasses} from '../Field/inputStyles';
import {
  Icon,
  renderIconSlot,
  type IconColor,
  type IconName,
} from '../Icon';
import {useClearButtonLayerInvoker} from '../../composables/useClearButtonLayerInvoker';
import {Layer, resolveAnchor, useLayerId} from '../Layer';
import {isReleaseInFlight} from '../Layer/gestureCounter';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {groupStyles, InputGroupInternalContext, inputGroupItemProps, useInputGroupContext} from '../InputGroup';
import SelectorBottomSheet from '../Selector/SelectorBottomSheet.vue';
import {usePresentationHold} from '../Popover/usePresentationHold';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {getSelectableOptionEntries, isDivider, isOptionData, isSection} from '../Selector';
import {useMultiCombobox} from './hooks';
import type {
  MultiSelectorHandle,
  MultiSelectorOptionData,
  MultiSelectorOptionType,
  MultiSelectorProps,
  MultiSelectorStatusType,
} from './MultiSelector.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxMultiSelector', inheritAttrs: false});

const props = withDefaults(defineProps<MultiSelectorProps<T>>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isReadOnly: false,
  isLoading: false,
  hasClear: false,
  hasSelectAll: false,
  hasCreate: false,
  hasSearch: false,
  triggerDisplay: 'count',
  maxBadges: 3,
  indicatorPosition: 'start',
  variant: 'input',
  statusVariant: 'attached',
  presentation: 'popover',
  isDefaultOpen: false,
  value: () => [],
  options: () => [],
  // VNodeChild 联合类型会让 Vue 把缺省 prop 布尔转型为 false；显式 undefined
  // 默认保持官方 nullish 语义（`emptyText ?? t(...)` 等链式回退不受影响）。
  startIcon: undefined,
  emptyText: undefined,
  emptySearchText: undefined,
  renderOption: undefined,
});

const size = useSize(() => props.size, 'md');
const inputGroup = useInputGroupContext();
const inputGroupState = inject(InputGroupInternalContext, null);
const isDisabled = computed(() => props.isDisabled || toValue(inputGroupState)?.isDisabled === true);

const emit = defineEmits<{
  (e: 'change', value: string[], change?: {type: 'create'; query: string}): void;
  (e: 'update:value', value: string[]): void;
  (e: 'openChange', isOpen: boolean): void;
}>();

const t = useComponentTranslator();

const attrs = useAttrs() as Record<string, unknown>;
const pressable = usePressFeedback();
const announce = useAnnounce();
const announceSearch = useAnnounceAt(() => listboxEl.value ?? triggerEl.value, {hasReplace: true});

// ---- ids（React 同形；悬空 aria-controls 需逐字符一致） ---------------------
const base = useId();
const root = /^v-(\d+)$/.exec(base)?.[1] ?? base.replace(/^v-/, '');
const make = (suffix: string) => `_R_${root}${suffix}_`;
const callerId = attrs.id as string | undefined;
const ids = {
  triggerId: callerId ?? make(''),
  listboxId: make('H1'),
  descriptionId: make('H2'),
  statusMessageId: make('H3'),
  fieldLabelId: make('H4'),
  requiredDescriptionId: make('H5'),
  inputLabelId: make('H6'),
  readOnlyDescriptionId: make('H7'),
  searchId: make('H8'),
};

// ---- 状态 ------------------------------------------------------------------
const isOpen = ref(false);
const {usesSheet, isSheetPresented, releaseSheet} = usePresentationHold(
  () => props.presentation,
  isOpen,
);
const searchQuery = ref('');
const optimisticValue = shallowRef<string[] | null>(null);
const currentValue = computed(() => optimisticValue.value ?? props.value);
const isBusy = computed(() => props.isLoading || optimisticValue.value !== null);
let changeVersion = 0;
const isEffectivelyReadOnly = computed(
  () => props.isReadOnly && !isDisabled.value,
);

const resolvedOptionality = useResolvedOptionality({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const isEffectivelyRequired = computed(() => resolvedOptionality.value.isRequired);
const showsRequiredMarker = computed(
  () => resolvedOptionality.value.showsRequiredMarker,
);
const isSearchTrigger = computed(() => props.hasSearch && !isEffectivelyReadOnly.value);
const triggerAriaRequired = computed(() => isEffectivelyRequired.value && !isSearchTrigger.value ? 'true' : undefined);

const effectiveStatusVariant = computed(() =>
  props.variant !== 'input' && props.statusVariant === 'attached'
    ? 'detached'
    : props.statusVariant,
);

// ---- 选项 / 选中态 ---------------------------------------------------------
const entries = computed(() =>
  getSelectableOptionEntries(props.options as MultiSelectorOptionType[]),
);
const selectableItems = computed(() => entries.value.map(entry => entry.item));
const hasActions = computed(() => selectableItems.value.some(item => item.action != null && item.action !== false));
const isGrid = ref(hasActions.value);
watch(hasActions, hasAction => { if (hasAction) isGrid.value = true; }, {flush: 'sync'});
const selectedSet = computed(() => new Set(currentValue.value));
const selectedItems = computed(() =>
  currentValue.value.map(value => ({
    value,
    label: selectableItems.value.find(item => item.value === value)?.label ?? value,
  })),
);
const displayedBadges = computed(() =>
  selectedItems.value.slice(0, props.maxBadges),
);
const overflowBadgeCount = computed(() =>
  Math.max(0, selectedItems.value.length - props.maxBadges),
);

const locale = useLocale();
const listParts = computed(() => createListPartsFormatter(locale.value));
const SummaryText = () => {
  if (selectedItems.value.length === 0) return props.placeholder ?? t('@astryx.multiSelector.selectPlaceholder');
  const formatted = props.formatValue?.(selectedItems.value);
  if (formatted != null) return formatted;
  if (props.triggerDisplay === 'labels') {
    const labels = selectedItems.value.map(item => item.label ?? item.value);
    const displayed = labels.slice(0, 3);
    const remaining = labels.length - displayed.length;
    const countIndex = remaining > 0 ? displayed.length : -1;
    if (remaining > 0) displayed.push(t('@astryx.multiSelector.overflowCount', {count: remaining}));
    let element = -1;
    return listParts.value(displayed).map((part, index) => part.type !== 'element' ? part.value
      : isolatedText(part.value, index, ++element === countIndex ? getLocaleDirection(locale.value) : undefined));
  }
  return t('@astryx.multiSelector.selectedCount', {count: selectedItems.value.length});
};

const filteredItems = computed(() => {
  const query = searchQuery.value.toLowerCase();
  if (!query) return selectableItems.value;
  return selectableItems.value.filter(item =>
    (item.label ?? item.value).toLowerCase().includes(query),
  );
});

const createQuery = computed(() => {
  if (!props.hasCreate || !props.hasSearch || props.isLoading) return null;
  const query = searchQuery.value.trim();
  if (!query) return null;
  const lower = query.toLocaleLowerCase();
  return selectableItems.value.some(item => (item.label ?? item.value).toLocaleLowerCase() === lower)
    ? null
    : query;
});
const createItem = computed<MultiSelectorOptionData | null>(() =>
  createQuery.value === null ? null : {
    value: `${CREATE_VALUE_PREFIX}${createQuery.value}`,
    label: t('@astryx.multiSelector.createOption', {query: createQuery.value}),
  },
);
const selectAllItem = computed<MultiSelectorOptionData | null>(() =>
  props.hasSelectAll && filteredItems.value.length ? {
    value: SELECT_ALL_VALUE,
    label: props.selectAllLabel ?? t('@astryx.multiSelector.selectAll'),
  } : null,
);
const leadingItems = computed(() => [createItem.value, selectAllItem.value].filter(
  (item): item is MultiSelectorOptionData => item != null,
));
const rows = computed(buildRows);
const navigableItems = computed(() => [
  ...leadingItems.value,
  ...rows.value.flatMap(row => row.kind === 'option' ? [row.item] :
    row.kind === 'section' ? row.rows.map(entry => entry.item) : []),
]);
const emptyStateEl = shallowRef<HTMLElement | null>(null);
useAnnounceRenderedText(
  emptyStateEl,
  () => isOpen.value && !props.isLoading && filteredItems.value.length === 0 && createItem.value == null,
  searchQuery,
  {announce: announceSearch, observeChanges: true},
);

const allEnabledSelected = computed(() => {
  const enabled = selectableItems.value.filter(item => !item.disabled);
  return enabled.length > 0 && enabled.every(item => selectedSet.value.has(item.value));
});
const someEnabledSelected = computed(() =>
  selectableItems.value.some(
    item => !item.disabled && selectedSet.value.has(item.value),
  ),
);

// 官方哨兵值：select-all / create 行在键盘导航与点击分发里的占位 value，
// 永不可能是真实选项值（官方 MultiSelector.tsx 同形）。
const SELECT_ALL_VALUE = '__xds_select_all__';
const CREATE_VALUE_PREFIX = '__astryx_multi_selector_create__';
function isCreateValue(value: string): boolean {
  return value.startsWith(CREATE_VALUE_PREFIX);
}

// ---- 图标 / 内容 -----------------------------------------------------------
const STATUS_ICON_MAP: Record<MultiSelectorStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

/** 官方 STATUS_ICON_COLOR_MAP（状态色与 icon name 同形）。 */
const STATUS_ICON_COLOR_MAP: Record<MultiSelectorStatusType, IconColor> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

function toVNodeContent(value: unknown): VNode | null {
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
  toVNodeContent(componentProps.content);
Rendered.props = ['content'];

const startIconNode = computed<VNode | null>(() =>
  props.startIcon == null || typeof props.startIcon === 'boolean'
    ? null
    : (renderIconSlot(props.startIcon as never, {
        size: 'sm',
        color: 'secondary',
      }) as VNode),
);

// ---- Field 盒 / 控件盒 ------------------------------------------------------
const {container} = useFieldInputStyling('MultiSelector', attrs, props);
const controlBoxStyle = computed(() => toStyle(props.controlXstyle, props.controlStyle));
const isGroupedControl = computed(() => inputGroup.value != null && props.variant !== 'ghost');
useDevWarning(
  'MultiSelector',
  '`container*` and `control*` styling props have no effect with `renderTrigger`. Style the control you render instead.',
  () => props.renderTrigger != null && (
    props.containerXstyle != null || props.containerClassName != null || props.containerStyle != null ||
    props.controlXstyle != null || props.controlClassName != null || props.controlStyle != null
  ),
);

const fieldStatus = computed(() =>
  props.status == null
    ? undefined
    : {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? ids.statusMessageId : undefined,
      },
);

const statusTipId = useLayerId();
const disabledTipId = useLayerId();
const popupId = ids.listboxId + '-popup';
const clearButtonInvoker = useClearButtonLayerInvoker(popupId, () => isOpen.value && !usesSheet.value);
const statusButtonEl = shallowRef<HTMLButtonElement | null>(null);
const showsStatusTooltip = computed(() => effectiveStatusVariant.value === 'tooltip' && Boolean(props.status?.message));
const showsDisabledTooltip = computed(() => isDisabled.value && Boolean(props.disabledMessage));

const showStatusIcon = computed(
  () => props.status != null && effectiveStatusVariant.value !== 'detached',
);
const showClear = computed(
  () =>
    props.hasClear &&
    currentValue.value.length > 0 &&
    !isDisabled.value &&
    !isEffectivelyReadOnly.value,
);

const triggerRole = computed(() =>
  isEffectivelyReadOnly.value || !props.hasSearch ? 'combobox' : undefined,
);
const triggerAriaHaspopup = computed(() =>
  isEffectivelyReadOnly.value ? undefined : usesSheet.value ? 'dialog' : isGrid.value ? 'grid' : 'listbox',
);

const triggerActiveDescendant = computed(() =>
  !isEffectivelyReadOnly.value &&
  !props.hasSearch &&
  !usesSheet.value
    ? activeDescendantId.value
    : undefined,
);

const callerAriaLabel = attrs['aria-label'] as string | undefined;
const callerAriaLabelledBy = attrs['aria-labelledby'] as string | undefined;
const callerAriaDescribedBy = attrs['aria-describedby'] as string | undefined;

// 官方 MultiSelector 与 Selector 不同：**没有** isValueInTriggerName
// （搜索态的 trigger 不把值并入可访问名），labelID 只在调用方传
// aria-labelledby 时给 Field。
const fieldLabelId = computed(() =>
  callerAriaLabelledBy != null ? ids.fieldLabelId : undefined,
);

const hasRequiredDescription = computed(
  () =>
    isSearchTrigger.value &&
    isEffectivelyRequired.value &&
    (!showsRequiredMarker.value || inputGroup.value != null || (callerAriaLabel != null && callerAriaLabelledBy == null)),
);

const statusDescription = computed(() => {
  if (showsStatusTooltip.value) return statusTipId;
  return !inputGroup.value && props.status?.message ? ids.statusMessageId : undefined;
});
const fieldAria = computed(() => getInputARIA(ids.inputLabelId, [
  props.description ? ids.descriptionId : null,
  statusDescription.value,
  showsDisabledTooltip.value ? disabledTipId : null,
  isEffectivelyReadOnly.value ? ids.readOnlyDescriptionId : null,
], inputGroup.value));
const triggerLabelledBy = computed(() => callerAriaLabelledBy == null
  ? fieldAria.value.ariaLabelledBy
  : joinAriaIDs(fieldAria.value.ariaLabelledBy ?? ids.fieldLabelId, callerAriaLabelledBy));
const describedBy = computed(() => joinAriaIDs(
  callerAriaDescribedBy,
  fieldAria.value.ariaDescribedBy,
  hasRequiredDescription.value ? ids.requiredDescriptionId : null,
));

// ---- 打开 / 关闭 -----------------------------------------------------------
const anchorEl = shallowRef<HTMLElement | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);
// 官方 `triggerModality = useInteractionModalityTracking()`（其 ref 并入
// triggerButtonRef / 自定义 trigger 的 mergeRefs）+ `useSelectorPresentation`
// 内部 `useFocusReturnVisibility(triggerModality)`：指针输入下关闭面板、焦点
// 返回 trigger 时 `isTriggerFocusRingSuppressed` 为 true——输入变体不再合成
// `inputDisabledFocusStyles.ring`，改合成 `pointerRestoredFocus` 抑制焦点环；
// 键盘输入下焦点落回 trigger 时解除抑制（MultiSelector.tsx:1254/1520/2578/2635
// 与 useSelectorPresentation.ts:114-119/166-167/231/281）。
const triggerModality = useInteractionModalityTracking();
const {
  isFocusRingSuppressed,
  onFocusReturnTargetFocus,
  prepareFocusReturn,
  resetFocusReturn,
} = useFocusReturnVisibility(triggerModality);
watch(triggerEl, element => { triggerModality.ref(element); }, {flush: 'sync'});
const searchEl = shallowRef<HTMLInputElement | null>(null);
const listboxEl = shallowRef<HTMLDivElement | null>(null);
const sheetFinalFocus = {get current() { return triggerEl.value; }};
const sheetInitialFocus = {get current() { return props.hasSearch ? searchEl.value : listboxEl.value; }};
const combobox = useMultiCombobox({
  selectableItems: navigableItems,
  isOpen,
  hasSearch: () => props.hasSearch,
  isDisabled: () => isDisabled.value || isEffectivelyReadOnly.value,
  isGrid,
  hasValue: () => currentValue.value.length > 0,
  onOpen: showSurface,
  onClose: hideSurface,
  get onClear() { return props.hasClear ? handleClear : undefined; },
  onToggle: handleNavigableToggle,
  listboxId: ids.listboxId,
  rowHasAction: index => navigableItems.value[index]?.action != null,
  onActivateAction: index => {
    const listbox = listboxEl.value;
    const root = listbox?.getRootNode();
    const cell = isDocument(root) || isShadowRoot(root) ? root.getElementById(combobox.getActionCellId(index)) : null;
    if (cell && listbox?.contains(cell)) {
      cell.querySelector<HTMLElement>('button, a, input, [role="button"], [tabindex]')?.click();
    }
  },
});
const {activeDescendantId, highlightedIndex, highlightedCell, getItemId: itemId} = combobox;

// Hover does not change the shared input modality. Keep the entered row
// separate so a key scrolling the active row under a still pointer keeps its ring.
const keyboardHighlight = ref(triggerModality.readModality() === 'keyboard');
const hoveredIndex = ref<number | null>(null);

function handleComboboxKeyDown(event: KeyboardEvent): void {
  hoveredIndex.value = null;
  combobox.onKeyDown(event);
  keyboardHighlight.value = triggerModality.readModality() === 'keyboard';
}

function handleOptionEnter(item: MultiSelectorOptionData, index: number, cell: 'option' | 'action'): void {
  const takesHighlight = cell === 'action' || !item.disabled;
  const moves = index !== highlightedIndex.value ||
    (cell === 'option' && highlightedCell.value === 'action');
  combobox.onItemMouseEnter(item, index, cell);
  if (takesHighlight && moves) hoveredIndex.value = index;
  keyboardHighlight.value = triggerModality.readModality() === 'keyboard';
}

function setAnchorEl(instance: unknown): void {
  anchorEl.value = (instance as HTMLElement | null) ?? null;
}
function setTriggerEl(instance: unknown): void {
  triggerEl.value = resolveAnchor(instance);
}
function setExternalTrigger(instance: unknown): void {
  const element = resolveAnchor(instance);
  triggerEl.value = element;
  anchorEl.value = element;
  if (element && !element.matches('button, [tabindex], a[href], input, select, textarea, [contenteditable]')) {
    element.tabIndex = -1;
  }
}

const AnchorOnly = defineComponent({
  name: 'AstryxMultiSelectorAnchorOnly',
  inheritAttrs: false,
  setup(_props, {slots}) {
    return () => slots.default?.();
  },
});

function CustomTrigger() {
  const callerClick = props.onClick;
  const callerKeyDown = props.onKeyDown ?? (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined);
  const readOnly = isEffectivelyReadOnly.value;
  return props.renderTrigger?.({
    ...buttonAttrs.value,
    ref: setExternalTrigger,
    id: ids.triggerId,
    onClick: readOnly
      ? callerClick && ((event: MouseEvent) => callerClick(event))
      : handleTriggerClick,
    onKeyDown: readOnly ? callerKeyDown : handleTriggerKeyDown,
    onFocus: (event: FocusEvent) => {
      props.onFocus?.(event);
      onFocusReturnTargetFocus();
    },
    'aria-describedby': callerAriaDescribedBy,
    ...(callerAriaLabelledBy != null ? {'aria-labelledby': callerAriaLabelledBy} : {}),
    'aria-haspopup': triggerAriaHaspopup.value,
    'aria-expanded': !readOnly && isOpen.value,
    'aria-controls': isEffectivelyReadOnly.value ? undefined : ids.listboxId,
    'aria-busy': isBusy.value || undefined,
    'aria-disabled': isDisabled.value || attrs['aria-disabled'] as boolean | string | undefined,
    'aria-readonly': isEffectivelyReadOnly.value || undefined,
  });
}

/**
 * Opens the surface and reports whether it showed now (upstream
 * useSelectorPresentation.show()): the light-dismiss popover asked to show while
 * a press's release is handled shows only after that release, so the call
 * reports false and the combobox skips the opening highlight. A bottom sheet
 * shows at once; an open surface does not show again.
 */
function showSurface(): boolean {
  if (isDisabled.value || isEffectivelyReadOnly.value) return false;
  if (isOpen.value) return false;
  const showsNow = usesSheet.value || !isReleaseInFlight();
  // 官方 handlePopoverShow / show() 的 bottom-sheet 分支：打开即复位焦点返回抑制。
  resetFocusReturn();
  isOpen.value = true;
  emit('openChange', true);
  if (!usesSheet.value) {
    if (props.hasSearch && searchQuery.value === '') {
      void nextTick(() => searchEl.value?.focus());
    } else if (props.renderTrigger) {
      void nextTick(() => listboxEl.value?.focus({preventScroll: true}));
    }
  }
  return showsNow;
}

function hideSurface(): void {
  if (!isOpen.value) return;
  isOpen.value = false;
  searchQuery.value = '';
  keyboardHighlight.value = false;
  hoveredIndex.value = null;
  combobox.setHighlightedIndex(-1);
  emit('openChange', false);
  if (usesSheet.value) {
    // 官方 hide() 的 bottom-sheet 分支：sheet 关闭必把焦点交还 finalFocusRef，
    // 关闭前记录抑制（指针输入 → 抑制焦点环）。
    prepareFocusReturn();
    return;
  }
  const trigger = triggerEl.value;
  if (!trigger?.isConnected) return;
  const active = activeElementFor(trigger);
  const popup = listboxEl.value?.closest('[data-astryx-layer-root]') ?? null;
  const focusLandedElsewhere = isHTMLElement(active) &&
    active !== trigger.ownerDocument.body && active !== trigger &&
    !popup?.contains(active) &&
    (active.tabIndex >= 0 || popup == null || !active.contains(popup));
  // 官方 handlePopoverHide：焦点未旁落（或 renderTrigger 强制返回）时
  // `prepareFocusReturn()` 再把焦点交还 trigger——抑制判定读取返回前的
  // 最后输入方式，必须先于焦点移动记录。
  if (props.renderTrigger || !focusLandedElsewhere) {
    prepareFocusReturn();
    returnFocusForLastInput(trigger);
  }
}

function handleLayerOpenChange(open: boolean): void {
  if (open) showSurface();
  else hideSurface();
}

watch(isEffectivelyReadOnly, readOnly => {
  if (readOnly && isOpen.value) hideSurface();
});

onMounted(() => {
  if (props.isDefaultOpen && !isDisabled.value && !isEffectivelyReadOnly.value) {
    showSurface();
  }
});

onBeforeUnmount(() => {
  announce('');
});

// ---- 选择 ------------------------------------------------------------------
function commitValue(next: string[], change?: {type: 'create'; query: string}): void {
  emit('update:value', next);
  if (change) emit('change', next, change);
  else emit('change', next);
  const action = props.changeAction;
  if (!action) return;
  const version = ++changeVersion;
  optimisticValue.value = next;
  void Promise.resolve().then(() => action(next)).then(settle, settle);
  function settle(): void {
    if (version === changeVersion) optimisticValue.value = null;
  }
}

function commitCreate(query: string): void {
  if (isDisabled.value || isEffectivelyReadOnly.value) return;
  commitValue(selectedSet.value.has(query) ? currentValue.value : [...currentValue.value, query], {
    type: 'create',
    query,
  });
  searchQuery.value = '';
  combobox.setHighlightedIndex(-1);
  announce(t('@astryx.multiSelector.optionCreated', {label: query}));
}

function handleToggle(itemValue: string): void {
  if (isDisabled.value || isEffectivelyReadOnly.value) return;
  const next = selectedSet.value.has(itemValue)
    ? currentValue.value.filter(entry => entry !== itemValue)
    : [...currentValue.value, itemValue];
  commitValue(next);
  announce(t('@astryx.multiSelector.selectionCount', {count: next.length, total: selectableItems.value.length}));
}

// 官方 handleNavigableToggle：select-all 哨兵 → toggleSelectAll，
// create 前缀 → commitCreate，其余 → handleToggle。
function handleNavigableToggle(itemValue: string): void {
  if (itemValue === SELECT_ALL_VALUE) {
    toggleSelectAll();
  } else if (isCreateValue(itemValue)) {
    commitCreate(itemValue.slice(CREATE_VALUE_PREFIX.length));
  } else {
    // 点击路径对禁用行不挂守卫，这里按官方 hook 之外的防线保留禁用检查。
    if (selectableItems.value.find(entry => entry.value === itemValue)?.disabled) return;
    handleToggle(itemValue);
  }
}

function toggleSelectAll(): void {
  if (isDisabled.value || isEffectivelyReadOnly.value) return;
  const enabled = selectableItems.value.filter(item => !item.disabled);
  const next = allEnabledSelected.value
    ? currentValue.value.filter(entry => !enabled.some(item => item.value === entry))
    : [...new Set([...currentValue.value, ...enabled.map(item => item.value)])];
  commitValue(next);
}

function handleClear(event?: MouseEvent): void {
  event?.stopPropagation();
  if (isDisabled.value || isEffectivelyReadOnly.value) return;
  commitValue([]);
  announce(t('@astryx.multiSelector.selectionCleared'));
  // 官方契约（hasClear JSDoc）："resets the value to an empty array and returns
  //  focus to the trigger"。官方实现的 detail===0 分支覆盖键盘激活——焦点留在
  //  随清除卸载的 clear 按钮上，不移交会跌回 <body>；指针按压则靠
  //  pointerdown/mousedown preventDefault 从不移焦，故搜索输入内的焦点不动。
  //  除此之外还有一种焦点无处安放的情形：清除前焦点就在 <body>（或落在
  //  clear 按钮自身，如触摸命中）——官方在 React 下同样会搁浅，但文档契约
  //  仍要求回到 trigger。这里按契约统一修复三种搁浅形态，且绝不把焦点从
  //  开场面板的搜索输入里拽出（官方注释明确禁止）。
  const active = document.activeElement as HTMLElement | null;
  const onClearButton =
    active instanceof HTMLElement &&
    active.closest('.astryx-input-clear-button') != null;
  const stranded = active == null || active === document.body || onClearButton;
  if (!event || event.detail === 0 || stranded) triggerEl.value?.focus();
}

// ---- 事件 ------------------------------------------------------------------
// 官方 triggerSharedProps.onFocus / renderTrigger props.onFocus：
// `onFocus?.(event); surface.onTriggerFocus(event)`——调用方在前，
// 焦点返回可见性在后（键盘输入下焦点落回 trigger 时解除抑制）。
function handleTriggerFocus(event: FocusEvent): void {
  props.onFocus?.(event);
  onFocusReturnTargetFocus();
}

function handleTriggerClick(event?: MouseEvent): void {
  if (isDisabled.value) {
    event?.preventDefault();
    event?.stopPropagation();
    return;
  }
  combobox.onTriggerClick();
  keyboardHighlight.value = false;
  if (event) props.onClick?.(event);
}

function handleTriggerKeyDown(event: KeyboardEvent): void {
  if (usesSheet.value && isOpen.value && event.key === 'Tab') return;
  if (isDisabled.value) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    return;
  }
  handleComboboxKeyDown(event);
  if (!event.defaultPrevented) {
    const caller = props.onKeyDown ?? (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined);
    caller?.(event);
  }
}

function handleControlBoxClick(event: MouseEvent): void {
  if (isDisabled.value) {
    event.stopPropagation();
    return;
  }
  if (triggerEl.value?.contains(event.target as Node)) return;
  triggerEl.value?.click();
}

// ---- 搜索 ------------------------------------------------------------------
function handleSearchChange(next: string): void {
  if (searchQuery.value === next) return;
  searchQuery.value = next;
  combobox.setHighlightedIndex(-1);
  if (searchQuery.value === '' || props.isLoading) {
    announceSearch('');
    return;
  }
  const count = filteredItems.value.length;
  if (count > 0) announceSearch(t('@astryx.multiSelector.resultCount', {count}));
  else if (createQuery.value != null) announceSearch(t('@astryx.multiSelector.createOption', {query: createQuery.value}));
}

function handleSearchKeyDown(event: KeyboardEvent): void {
  if (isImeKeyEvent(event) || isDisabled.value || isEffectivelyReadOnly.value) return;
  const {key} = event;
  if (key === 'Tab') {
    if (!usesSheet.value && (event.shiftKey || searchQuery.value === '')) handleComboboxKeyDown(event);
    return;
  }
  if (key === 'Enter' && highlightedIndex.value < 0 && createItem.value) {
    event.preventDefault();
    handleNavigableToggle(createItem.value.value);
    return;
  }
  const gridArrow = isGrid.value && highlightedIndex.value >= 0 && (key === 'ArrowLeft' || key === 'ArrowRight');
  if (!gridArrow && key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'PageUp' &&
      key !== 'PageDown' && key !== 'Enter' && key !== 'Escape') return;
  handleComboboxKeyDown(event);
  if (key === 'Escape' && !usesSheet.value) triggerEl.value?.focus();
}

function handleSearchContainerKeyDown(event: KeyboardEvent): void {
  if (event.target === searchEl.value || usesSheet.value || isImeKeyEvent(event)) return;
  if (event.key === 'Tab' && !event.shiftKey) {
    handleComboboxKeyDown(event);
  }
}

// ---- 面板 ------------------------------------------------------------------
type PanelOption = {kind: 'option'; item: MultiSelectorOptionData; index: number};
interface PanelSection {
  kind: 'section';
  key: string;
  title: string | undefined;
  rows: PanelOption[];
}
type PanelRow = PanelOption | {kind: 'divider'; key: string} | PanelSection;

function buildRows(): PanelRow[] {
  const query = searchQuery.value.toLowerCase();
  const isSearching = props.hasSearch && query !== '';
  const rows: PanelRow[] = [];
  let flatIndex = leadingItems.value.length;
  const normalizedOf = new Map<string, MultiSelectorOptionData>();
  for (const item of selectableItems.value) normalizedOf.set(item.value, item);
  const matches = (item: MultiSelectorOptionData) =>
    !isSearching || (item.label ?? item.value).toLowerCase().includes(query);
  for (let i = 0; i < props.options.length; i++) {
    const option = props.options[i] as MultiSelectorOptionType;
    if (isDivider(option)) {
      if (isSearching) continue;
      rows.push({kind: 'divider', key: `divider-${i}`});
    } else if (isSection(option)) {
      const sectionRows: PanelOption[] = [];
      for (const opt of option.options) {
        const normalized = normalizedOf.get(opt.value) ?? {
          ...opt,
          label: opt.label ?? opt.value,
        };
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
        typeof option === 'string'
          ? (normalizedOf.get(option) ?? {value: option, label: option})
          : (normalizedOf.get(option.value) ??
            {...option, label: option.label ?? option.value});
      if (!matches(normalized)) continue;
      rows.push({kind: 'option', item: normalized, index: flatIndex});
      flatIndex++;
    }
  }
  return rows;
}

function renderCheckbox(item: MultiSelectorOptionData): VNode {
  const isSelectAll = item.value === SELECT_ALL_VALUE;
  const checked = isSelectAll ? allEnabledSelected.value : selectedSet.value.has(item.value);
  const value = isSelectAll && !checked && someEnabledSelected.value ? 'indeterminate' : checked;
  return h('div', {
    class: [
      'astryx-multi-selector__checkbox-wrap',
      props.indicatorPosition === 'end' && 'astryx-multi-selector__checkbox-wrap--end',
    ],
    inert: true,
  }, [h(CheckboxInput, {
    label: '',
    isLabelHidden: true,
    value,
    isDisabled: item.disabled,
    size: size.value === 'lg' ? 'md' : size.value,
  })]);
}

function renderOptionRow(row: PanelOption): VNode {
  const {item, index} = row;
  const isHighlighted = index === highlightedIndex.value;
  const hasKeyboardRing = isHighlighted && keyboardHighlight.value &&
    index !== hoveredIndex.value && !(isGrid.value && highlightedCell.value === 'action');
  const notePress = item.disabled ? undefined : () => { hoveredIndex.value = index; };
  const isSelectAll = item.value === SELECT_ALL_VALUE;
  const isCreate = isCreateValue(item.value);
  const isSelected = isSelectAll ? allEnabledSelected.value : !isCreate && selectedSet.value.has(item.value);
  const themed = themeProps('multi-selector-option', {
    size: size.value,
    'select-all': isSelectAll ? 'select-all' : null,
    highlighted: isHighlighted ? 'highlighted' : null,
    selected: isSelected ? 'selected' : null,
    disabled: item.disabled ? 'disabled' : null,
  });
  const mark = isCreate ? null : renderCheckbox(item);
  const label = h('span', {class: 'astryx-multi-selector__option-label'}, [
    h(Rendered, {
      content: props.renderOption && !isSelectAll && !isCreate ? toVNodeContent(props.renderOption(item)) : item.label ?? item.value,
    }),
  ]);
  return h('div', {
    id: itemId(index),
    role: isGrid.value ? 'row' : 'option',
    'aria-labelledby': isGrid.value && !(isSelectAll && !isSelected && someEnabledSelected.value)
      ? `${itemId(index)}-option`
      : undefined,
    'aria-selected': isSelected ? 'true' : 'false',
    'aria-label': isSelectAll && !isSelected && someEnabledSelected.value
      ? t('@astryx.multiSelector.selectAllPartiallySelected', {label: item.label ?? ''})
      : undefined,
    'aria-disabled': item.disabled ? 'true' : undefined,
    onClick: isGrid.value ? undefined : () => handleNavigableToggle(item.value),
    onPointerdown: isGrid.value ? undefined : notePress,
    onMouseenter: isGrid.value ? undefined : () => handleOptionEnter(item, index, 'option'),
    ...themed,
    class: [
      themed.class,
      isSelectAll && 'astryx-multi-selector__select-all',
      'astryx-multi-selector__option',
      isHighlighted ? 'astryx-multi-selector__option--highlighted' : null,
      hasKeyboardRing && 'astryx-multi-selector__option--keyboard-highlighted',
      item.disabled ? 'astryx-multi-selector__option--disabled' : null,
      isGrid.value && 'astryx-multi-selector__grid-row',
    ],
  }, isGrid.value ? [
    h('div', {
      id: `${itemId(index)}-option`,
      role: 'gridcell',
      class: 'astryx-multi-selector__option-cell',
      onClick: () => handleNavigableToggle(item.value),
      onPointerdown: notePress,
      onMouseenter: () => handleOptionEnter(item, index, 'option'),
    }, props.indicatorPosition === 'start' ? [mark, label] : [label, mark]),
    h('div', {
      id: combobox.getActionCellId(index),
      role: 'gridcell',
      'data-multi-selector-action-cell': '',
      class: [
        'astryx-multi-selector__action-cell',
        isHighlighted && highlightedCell.value === 'action' && keyboardHighlight.value
          && 'astryx-multi-selector__action-cell--active',
      ],
      onMouseenter: item.action != null ? () => handleOptionEnter(item, index, 'action') : undefined,
    }, [isSelectAll || isCreate ? null : toVNodeContent(item.action)]),
  ] : props.indicatorPosition === 'start' ? [mark, label] : [label, mark]);
}

function renderRows(): VNode[] | VNode {
  if (navigableItems.value.length === 0 && !props.isLoading) {
    const themed = themeProps('multi-selector-empty-state');
    return h('div', {
      ref: (element: unknown) => { emptyStateEl.value = element as HTMLElement | null; },
      role: 'presentation',
      ...themed,
      class: [themed.class, 'astryx-multi-selector__empty'],
    }, [
      toVNodeContent(
        searchQuery.value !== ''
          ? (props.emptySearchText ?? t('@astryx.multiSelector.emptySearchResults'))
          : (props.emptyText ?? t('@astryx.multiSelector.empty')),
      ),
    ]);
  }
  const nodes = leadingItems.value.map((item, index) => renderOptionRow({kind: 'option', item, index}));
  for (const row of rows.value) {
    if (row.kind === 'divider') {
      nodes.push(h(Divider, {class: 'astryx-multi-selector__divider', 'aria-hidden': 'true', key: row.key}));
    } else if (row.kind === 'section') {
      const themed = themeProps('multi-selector-section-heading');
      nodes.push(
        h('div', {role: isGrid.value ? 'rowgroup' : 'group', 'aria-label': row.title, key: row.key}, [
          row.title
            ? h('div', {
                'aria-hidden': 'true',
                ...themed,
                class: [themed.class, 'astryx-multi-selector__section-heading'],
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
  name: 'MultiSelectorPanel',
  setup() {
    return () => renderPanel();
  },
});

function renderPanel(): VNode {
  const listbox = h('div', {
    id: ids.listboxId,
    ref: (el: unknown) => { listboxEl.value = el as HTMLDivElement | null; },
    role: isGrid.value ? 'grid' : 'listbox',
    tabindex: (usesSheet.value || props.renderTrigger) && !props.hasSearch ? 0 : undefined,
    onKeydown: (usesSheet.value || props.renderTrigger) && !props.hasSearch ? handleTriggerKeyDown : undefined,
    'aria-label': props.label,
    'aria-multiselectable': 'true',
    'aria-activedescendant': activeDescendantId.value,
    class: 'astryx-multi-selector__dropdown',
    onMousedown: (event: MouseEvent) => {
      if (!(event.target as Element | null)?.closest('[data-multi-selector-action-cell]')) {
        event.preventDefault();
      }
    },
  }, [renderRows()]);
  if (!props.hasSearch) return listbox;
  const label = t('@astryx.multiSelector.searchOptions');
  const search = h(PanelSearchInput, {
    ...themeProps('multi-selector-search'),
    ref: (instance: unknown) => {
      searchEl.value = (instance as {el: HTMLInputElement | null} | null)?.el ?? null;
    },
    id: ids.searchId,
    label,
    clearLabel: t('@astryx.textInput.clearLabel', {label}),
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-haspopup': isGrid.value ? 'grid' : undefined,
    'aria-expanded': String(isOpen.value),
    'aria-required': isEffectivelyRequired.value ? 'true' : undefined,
    'aria-controls': ids.listboxId,
    'aria-activedescendant': activeDescendantId.value,
    placeholder: props.searchPlaceholder ?? t('@astryx.multiSelector.searchPlaceholder'),
    value: searchQuery.value,
    onValueChange: handleSearchChange,
    onKeyDown: handleSearchKeyDown,
    onContainerKeyDown: handleSearchContainerKeyDown,
  });
  return h('div', {class: 'astryx-multi-selector__search-panel'}, [search, h(Divider), listbox]);
}

// ---- 根元素 ----------------------------------------------------------------
const buttonAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    id: _id,
    onClick: _onClick,
    onKeyDown: _onKeyDown,
    onKeydown: _onKeydown,
    'aria-describedby': _ad,
    'aria-labelledby': _al,
    ...rest
  } = attrs;
  return withholdCallerHandlers(rest, isDisabled.value);
});

const rootBindings = computed(() => ({
  ...pressable,
  ...(inputGroup.value ? inputGroupItemProps : {}),
  ...themeProps('multi-selector', {
    variant: props.variant,
    size: size.value,
    status: props.status?.type ?? null,
    disabled: isDisabled.value ? 'disabled' : null,
    readonly: isEffectivelyReadOnly.value ? 'readonly' : null,
  }),
}));

const rootClasses = computed(() => [
  ...inputWrapperClasses({
    isDisabled: isDisabled.value,
    status: props.variant === 'input' ? (props.status?.type ?? null) : null,
    hasStatusHoverShadow: props.variant === 'input',
    // 官方：`variant === 'input' && isDisabled &&
    // !surface.isTriggerFocusRingSuppressed && inputDisabledFocusStyles.ring`
    // （MultiSelector.tsx:2707-2710）——焦点随指针输入返回 trigger 的抑制期内
    // 不合成禁用焦点环恢复（此时 pointerRestoredFocus 整对象替换边框与阴影）。
    disabledFocusRing:
      props.variant === 'input' && !isFocusRingSuppressed.value ? 'ring' : null,
  }),
  'astryx-multi-selector',
  ...selectorTriggerClasses(size.value, props.variant, inputGroup.value != null, true),
  inputGroup.value && 'astryx-multi-selector--in-group',
  currentValue.value.length === 0 ? 'astryx-multi-selector--placeholder' : null,
  isEffectivelyReadOnly.value ? 'astryx-multi-selector--readonly' : null,
  props.variant === 'secondary' ? 'astryx-multi-selector--secondary' : null,
  props.variant === 'ghost' ? 'astryx-multi-selector--ghost' : null,
  // 官方 `variant !== 'input' && interactionOverlayStyles.backgroundImage` 与
  // `focusOutlineStyles.focusWithin`；禁用 / 只读时 triggerGhostDisabled /
  // triggerGhostReadOnly 整体替换 background-image，只余强度与释放动画（pressedAlpha）。
  props.variant === 'input'
    ? null
    : isDisabled.value || isEffectivelyReadOnly.value
      ? interactionOverlayStyles.pressedAlpha
      : interactionOverlayStyles.backgroundImage,
  props.variant === 'input' ? null : focusOutlineStyles.focusWithin,
  // 官方 `surface.isTriggerFocusRingSuppressed &&
  // selectorPresentationStyles.pointerRestoredFocus`（MultiSelector.tsx:2702-2703）。
  isFocusRingSuppressed.value ? inputPointerRestoredFocusClass : null,
  isGroupedControl.value ? groupStyles.inGroup : null,
  props.controlClassName,
]);

const handle: MultiSelectorHandle = {
  open: () => { showSurface(); },
  close: hideSurface,
  toggle: () => {
    if (isOpen.value) hideSurface();
    else showSurface();
  },
  isOpen: () => isOpen.value,
};
useImperativeHandle(() => props.handleRef, handle);
defineExpose({el: triggerEl, ...handle});
</script>

<style>
@layer astryx-base {
  /* 网格行 / option-cell / action-cell 规则集中在下方 AST-058 区块（避免重复定义）。 */

  /* 官方 MultiSelector.tsx styles / sizeStyles / itemSizeStyles /
     selectAllSizeStyles 逐条翻译（43 个 style key）。 */

  .astryx-multi-selector__status-button {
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

  .astryx-multi-selector__status-button:is(:disabled,[aria-disabled="true"]) {
    cursor: default;
  }

  /* ---- triggerContainer -------------------------------------------------- */
  .astryx-multi-selector {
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
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    cursor: pointer;
  }
  .astryx-multi-selector[data-disabled='disabled'] {
    cursor: default;
  }

  /* ---- trigger ----------------------------------------------------------- */
  .astryx-multi-selector__trigger {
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
    border-radius: var(--radius-element);
  }
  .astryx-multi-selector__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-multi-selector--placeholder {
    color: var(--color-text-secondary);
  }

  /* ---- triggerContent / triggerText / badges ---------------------------- */
  .astryx-multi-selector__content {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 0;
    min-width: 0;
    overflow: hidden;
  }
  .astryx-multi-selector__text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .astryx-multi-selector__badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-1);
    align-items: center;
  }
  .astryx-multi-selector__overflow {
    flex-shrink: 0;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-medium);
  }

  /* ---- triggerIcon / rotation / open ------------------------------------ */
  .astryx-multi-selector__trigger-icon {
    flex-shrink: 0;
  }
  .astryx-multi-selector-indicator-icon.astryx-multi-selector__trigger-icon {
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
    transform-origin: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-multi-selector-indicator-icon.astryx-multi-selector__trigger-icon {
      transition-duration: 0s;
    }
  }
  .astryx-multi-selector__trigger-icon--open {
    transform: rotate(180deg);
  }

  /* ---- triggerGhost / triggerSecondary / 状态变体 ----------------------- */
  .astryx-multi-selector--ghost {
    --_astryx-press-scale: initial;
    width: auto;
    border-width: 0;
    background-color: transparent;
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  .astryx-multi-selector--ghost:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }
  .astryx-multi-selector--ghost[data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-multi-selector--secondary {
    --_astryx-press-scale: initial;
    border-width: 0;
    background-color: var(--color-neutral);
    box-shadow: none;
    font-weight: var(--font-weight-medium);
    transition-property: background-image, background-color, color, opacity, transform;
    transform: scale(1);
  }
  .astryx-multi-selector--secondary:has([aria-expanded='true']) {
    transition-property: background-image, background-color, color, opacity;
  }
  .astryx-multi-selector--secondary[data-astryx-press='on']:not(:has([aria-expanded='true'])) {
    transform: scale(var(--_astryx-press-scale, 0.98));
  }
  .astryx-multi-selector--ghost[data-disabled='disabled'] {
    background-image: none;
    transform: none;
  }
  .astryx-multi-selector--readonly {
    cursor: default;
  }
  .astryx-multi-selector--ghost[data-readonly='readonly'] {
    background-image: none;
    transform: none;
  }

  /* ---- statusButton ------------------------------------------------------ */
  .astryx-multi-selector__status-button {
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
  .astryx-multi-selector__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- 浮层 -------------------------------------------------------------- */
  .astryx-multi-selector__popup {
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: anchor-size(width);
  }
  .astryx-multi-selector__search-panel {
    display: flex;
    flex-direction: column;
    max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
  }
  .astryx-multi-selector__dropdown {
    box-sizing: border-box;
    min-height: 0;
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    overflow-y: auto;
    padding: var(--spacing-1);
  }
  .astryx-multi-selector__listbox {
    outline: none;
  }
  /* ---- selectAll / section / divider / empty ---------------------------- */
  .astryx-multi-selector__select-all {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    cursor: pointer;
  }
  .astryx-multi-selector__select-all[data-disabled='disabled'] {
    cursor: default;
  }
  .astryx-multi-selector__section-heading {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
  .astryx-multi-selector__divider {
    margin-block: var(--spacing-1);
  }
  .astryx-multi-selector__empty {
    padding: var(--spacing-3);
    text-align: center;
    color: var(--color-text-secondary);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
  }

  /* ---- 选项行 ------------------------------------------------------------ */
  .astryx-multi-selector__option {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    border-radius: var(--radius-element);
    cursor: pointer;
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    outline-style: none;
  }
  .astryx-multi-selector__option[data-size='sm'] {
    padding: var(--spacing-1);
  }
  .astryx-multi-selector__option[data-size='md'] {
    padding-block: var(--spacing-1-5);
    padding-inline: var(--spacing-2);
  }
  .astryx-multi-selector__option[data-size='lg'] {
    padding: var(--spacing-2);
  }
  .astryx-multi-selector__select-all[data-size='sm'] {
    padding-inline: var(--spacing-1);
    padding-block: var(--spacing-0-5);
  }
  .astryx-multi-selector__select-all:is([data-size='md'], [data-size='lg']) {
    padding-inline: var(--spacing-2);
    padding-block: var(--spacing-1);
  }
  .astryx-multi-selector__option:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-multi-selector__option--highlighted {
    background-color: var(--color-overlay-hover);
  }
  .astryx-multi-selector__option--keyboard-highlighted {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }
  .astryx-multi-selector__option--disabled {
    opacity: 0.5;
    color: var(--color-text-disabled);
    cursor: default;
  }
  .astryx-multi-selector__checkbox-wrap {
    pointer-events: none;
    display: flex;
    flex-shrink: 0;
  }
  .astryx-multi-selector__checkbox-wrap--end {
    margin-inline-start: auto;
  }
  .astryx-multi-selector__option-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ---- 网格行 / action cell（官方 AST-058） ------------------------------- */
  .astryx-multi-selector__grid-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }
  .astryx-multi-selector__option-cell {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex-grow: 1;
    flex-shrink: 1;
    min-width: 0;
    align-self: stretch;
  }
  .astryx-multi-selector__action-cell {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    border-radius: var(--radius-element);
  }
  .astryx-multi-selector__action-cell--active {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  .astryx-multi-selector.astryx-multi-selector--in-group {
    padding-block: 0;
  }

  /* ---- InputGroup 与触发器聚焦 ---- */
  /* 官方 triggerGhost / triggerSecondary 的 boxShadow 是逐状态对象
     （default/hover/focus-within 全为 none），整对象替换 base 的阴影——
     复合选择器复刻覆盖方向（契约 §3.15），不依赖样式表拼接顺序。 */
  .astryx-multi-selector--ghost.astryx-field-input__box:focus-within,
  .astryx-multi-selector--secondary.astryx-field-input__box:focus-within {
    box-shadow: none;
  }

  @media (hover: hover) {
    .astryx-multi-selector--ghost.astryx-field-input__box:hover:not(:focus-within),
    .astryx-multi-selector--secondary.astryx-field-input__box:hover:not(:focus-within) {
      box-shadow: none;
    }
  }
}
</style>
