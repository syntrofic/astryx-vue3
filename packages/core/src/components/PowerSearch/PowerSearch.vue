<template>
  <div ref="rootEl" v-bind="themeProps('power-search')">
    <template v-if="isSheetPresentation">
      <Field
        :label="resolvedLabel"
        :is-label-hidden="isLabelHidden"
        :inputID="triggerId"
        :labelID="triggerLabelId"
        :is-disabled="isDisabled"
        :status="fieldStatus"
        :status-variant="statusVariant"
        :xstyle="xstyle"
        :class="callerClass"
        :style="callerStyle">
        <div
          ref="sheetWrapperEl"
          :aria-disabled="isDisabled ? 'true' : undefined"
          :class="sheetWrapperClass"
          @click="handleSheetTriggerWrapperClick"
          @focusin="handleFocusIn"
          @focusout="handleFocusOut">
          <div
            :id="triggerContentId"
            class="astryx-power-search__sheet-content-section">
            <span
              v-if="startIconNode != null"
              :class="{
                'astryx-power-search__sheet-start-icon-with-tokens':
                  chips.length > 0,
              }">
              <component :is="startIconNode" />
            </span>
            <template v-for="item in tokenizerItems" :key="item.id">
              <component :is="renderToken(item)" />
            </template>
            <button
              ref="triggerEl"
              type="button"
              :id="triggerId"
              v-bind="sheetTriggerDataAttrs"
              :data-testid="testId"
              :aria-disabled="isDisabled ? 'true' : undefined"
              aria-haspopup="dialog"
              :aria-expanded="isSheetOpen ? 'true' : 'false'"
              :aria-labelledby="`${triggerLabelId} ${triggerContentId}`"
              :aria-describedby="triggerDescribedBy"
              class="astryx-power-search__sheet-trigger"
              :class="{
                'astryx-power-search__sheet-trigger-with-tokens':
                  chips.length > 0,
              }"
              @click="openSheet">
              <span
                v-if="chips.length === 0"
                class="astryx-power-search__sheet-placeholder">
                {{ resolvedPlaceholder }}
              </span>
            </button>
          </div>
          <div
            v-if="hasStaticEndLane"
            ref="sheetEndLaneEl"
            class="astryx-power-search__sheet-end-section">
            <span
              v-if="resultCountText != null"
              class="astryx-power-search__result-count">
              {{ resultCountText }}
            </span>
            <PowerSearchContent
              v-if="endContent != null"
              :content="endContent" />
            <span ref="sheetStatusIconEl" class="astryx-power-search__sheet-status-icon-slot">
              <component :is="sheetStatusIcon" v-if="sheetStatusIcon" />
            </span>
          </div>
        </div>
        <Tooltip
          v-if="showsSheetDisabledMessage"
          :id="sheetDisabledMessageId"
          :anchor="sheetWrapperEl"
          :content="disabledMessage"
          focus-trigger="always"
          placement="above" />
      </Field>

      <PowerSearchBottomSheet
        v-if="isSheetOpen || isSheetPresented"
        :is-open="isSheetOpen"
        :final-focus-ref="triggerFinalFocusRef"
        :config="internalConfig"
        :config-prop="props.config"
        :filters="props.filters"
        :is-read-only="isReadOnly"
        :is-disabled="isDisabled"
        :has-clear="hasClear"
        :search-source="searchSource"
        :placeholder="resolvedPlaceholder"
        :max-search-results="props.maxSearchResults"
        :max-operator-menu-items="maxOperatorMenuItems"
        :timezone-i-d="timezoneID"
        :save-button-label="props.popoverSaveButtonLabel"
        :result-count-text="resultCountText"
        :components="props.components"
        @open-change="handleSheetOpenChange"
        @save="handleSheetSave" />
    </template>

    <PowerSearchTokenizerScope
      v-else
      :is-item-removable="isTokenizerItemRemovable"
      :clear-all-message="clearAllMessage">
      <Tokenizer
        ref="tokenizerRef"
        v-bind="inputAttrs"
        :label="resolvedLabel"
        :is-label-hidden="isLabelHidden"
        :search-source="searchSource"
        :value="tokenizerItems"
        :render-token="renderToken"
        :render-item="renderItem"
        :max-menu-items="MAX_BROWSE_MENU_ITEMS"
        :menu-width="menuWidth"
        :placeholder="filters.length === 0 ? resolvedPlaceholder : ''"
        :has-clear="hasClear && !isReadOnly"
        :start-icon="startIcon"
        :end-content="tokenizerEndContent"
        :is-disabled="isDisabled"
        :disabled-message="disabledMessage"
        :size="resolvedSize"
        :token-overflow-behavior="tokenOverflowBehavior"
        has-entries-on-focus
        :debounce-ms="0"
        :status="status"
        :status-variant="statusVariant"
        :container-class-name="callerClass"
        :container-style="callerStyle"
        :onFocus="handleFocusIn"
        :onBlur="handleFocusOut"
        presentation="popover"
        @change="handleTokenizerChange" />
    </PowerSearchTokenizerScope>
  </div>

  <Layer
    v-if="!isSheetPresentation"
    mode="context"
    :open="isPopoverOpen"
    :anchor="rootEl"
    placement="below"
    alignment="start"
    offset="var(--spacing-1)"
    :light-dismiss="true"
    :dismiss-on-escape="true"
    :dismiss-on-outside-press="true"
    :trap-focus="false"
    :autofocus="false"
    :return-focus="false"
    :has-entrance-animation="false"
    class="astryx-power-search__popover"
    @update:open="handleLayerOpenChange">
    <PopoverSurfaceBox
      :open="isPopoverOpen"
      :role="popoverRole ?? 'none'"
      :is-modal="false"
      :label="popoverDialogLabel"
      :has-close-button="false"
      :xstyle="popoverEntranceStyle">
      <template v-if="isPopoverOpen">
        <component
          :is="editorOverride"
          v-if="editorOverride != null"
          :key="editorKey"
          :config="config"
          :filter="popoverPartialFilter"
          :mode="popoverMode"
          :onSave="handlePopoverSave"
          :onCancel="handlePopoverCancel"
          :save-button-label="popoverSaveButtonLabel"
          :is-read-only="isReadOnly"
          :timezone-i-d="timezoneID" />
        <PowerSearchEditPopover
          v-else
          :key="editorKey"
          :config="internalConfig"
          :filter="popoverPartialFilter"
          :mode="popoverMode"
          :onSave="handlePopoverSave"
          :onCancel="handlePopoverCancel"
          :save-button-label="popoverSaveButtonLabel"
          :opening-query="popoverState.type === 'adding' ? popoverState.openingQuery : undefined"
          :max-menu-items="maxOperatorMenuItems"
          :is-read-only="isReadOnly"
          :timezone-i-d="timezoneID" />
      </template>
    </PopoverSurfaceBox>
  </Layer>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearch.tsx（1749 行）

/**
 * @file PowerSearch.vue
 * @input config / filters / label / placeholder / status / size / resultCount …
 * @output 结构化过滤器栏：tokenizer 字段（combobox）+ 字段建议下拉 +
 *   token 编辑弹层 + token 的增删改
 * @position 主组件；`presentation` 解析出 popover 或 bottom-sheet 两种呈现面。
 *
 * 主路径（本实现覆盖）：
 * - Field 外壳（label / status / disabled / size）与 Tokenizer 字段结构；
 * - role=group + BaseTypeahead 的 combobox / listbox / option /
 *   aria-activedescendant 键盘导航（ArrowUp/Down、Home/End、Enter、Escape、Tab）
 *   与过滤（field 名、field+operator、field+value、content search）；
 * - token 点击编辑 / × 移除 / 空输入 Backspace 移除 / Clear all；
 * - 编辑弹层（Selector 选 field/operator + 值编辑器 + Apply/Cancel/Delete）。
 *
 * 呈现方式（useAdaptivePresentation）：
 * - `popover`：inline tokenizer 字段 + 字段建议 + token 编辑弹层；
 * - `bottom-sheet`：官方 sheet trigger 字段 + `PowerSearchBottomSheet.vue`
 *   （Filters / Add filter / value 三步，草稿 Done 回放）；
 * - `adaptive`：紧凑视口 + 粗主指针 → bottom-sheet，否则 popover（SSR 为 popover）。
 *
 * 已登记偏差见 docs/parity/PowerSearch.md。
 */

import {useSize} from '../SizeContext';
import {
  computed,
  defineComponent,
  Fragment,
  h,
  nextTick,
  provide,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toRef,
  useAttrs,
  useId,
  watch,
  type Component,
  type CSSProperties,
  type PropType,
  type VNode,
} from 'vue';
import {Avatar} from '../Avatar';
import {Field} from '../Field';
import {
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
} from '../Field';
import {Icon} from '../Icon';
import type {IconName} from '../Icon';
import {Layer} from '../Layer';
import {layerAnimations} from '../Layer/layerAnimations.stylex';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {TypeaheadItem} from '../Typeahead';
import {
  Tokenizer,
  TokenizerClearAllMessageContext,
  TokenizerItemRemovableContext,
  type TokenizerChange,
  type TokenizerHandle,
} from '../Tokenizer';
import {useCalendarSystem} from '../../i18n';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {Tooltip} from '../Tooltip';
import {useInputStatusIcon} from '../../composables/useInputStatusIcon';
import {hasInteractiveAncestor} from '../../composables/useClickableContainer';
import type {SearchableItem} from '../Typeahead';
import {useAnnounce, useDevWarning} from '../../composables';
import {useImperativeHandle} from '../../composables/useMergedRefs';
import {useAdaptivePresentation} from '../../composables/useAdaptivePresentation';
import {themeProps, toStyle} from '../../utils';
import {usePowerSearchStrings} from './PowerSearch.strings';
import {createInternalConfig} from './internalConfig';
import {
  formatFilterValue,
  formatTokenLabel,
  formatTokenText,
  formatTokenValueText,
  tokenTextKeepsParts,
} from './format';
import {resolveOperatorLabel} from './resolveOperatorLabel';
import {createPowerSearchSource} from './powerSearchSource';
import {hasValueOnlyOptIn, startValueOnlyMatchesLoad} from './valueOnlyMatchLoader';
import {PowerSearchContent, renderIconSlot, toVNodeContent} from './render';
import PowerSearchEditPopover from './PowerSearchEditPopover.vue';
import PowerSearchTokenChip from './PowerSearchTokenChip.vue';
import PowerSearchBottomSheet from './PowerSearchBottomSheet.vue';
import {
  replayDraftEdits,
  type DraftEdit,
} from './powerSearchSheetDraft';
import type {
  PowerSearchFilter,
  PowerSearchHandle,
  PowerSearchItem,
  PowerSearchOperator,
  PowerSearchProps,
  PowerSearchSize,
} from './PowerSearch.types';

defineOptions({name: 'PowerSearch', inheritAttrs: false});

const props = withDefaults(defineProps<PowerSearchProps>(), {
  label: undefined,
  isLabelHidden: true,
  placeholder: undefined,
  hasAutoFocus: false,
  hasClear: true,
  isReadOnly: false,
  isDisabled: false,
  disabledMessage: undefined,
  startIcon: undefined,
  onFocus: undefined,
  onBlur: undefined,
  status: undefined,
  statusVariant: 'attached',
  menuWidth: undefined,
  maxTokenLength: 40,
  maxOperatorMenuItems: undefined,
  maxSearchResults: 10,
  popoverSaveButtonLabel: undefined,
  timezoneID: undefined,
  tokenOverflowBehavior: undefined,
  endContent: undefined,
  resultCount: undefined,
  components: undefined,
  presentation: 'adaptive',
  'data-testid': undefined,
  xstyle: undefined,
});

const emit = defineEmits<{
  (
    e: 'change',
    filters: ReadonlyArray<PowerSearchFilter>,
    changeType: 'add' | 'edit' | 'remove',
    index: number,
  ): void;
  (e: 'focus', event: FocusEvent): void;
  (e: 'blur', event: FocusEvent): void;
}>();

const attrs = useAttrs() as Record<string, unknown>;

// 共享 i18n 文案门面（Provider 感知；无 Provider 回退英文）。
const strings = usePowerSearchStrings();
const isHydrating = useIsHydrating();
const calendar = useCalendarSystem(undefined, 'PowerSearch');

/** 官方 `MAX_BROWSE_MENU_ITEMS`：空 query 浏览的 1000 行安全上限。 */
const MAX_BROWSE_MENU_ITEMS = 1000;

// ---------------------------------------------------------------------------
// props / config / search source
// ---------------------------------------------------------------------------

const resolvedLabel = computed(
  () => props.label ?? strings.search.label,
);
const resolvedPlaceholder = computed(
  () => props.placeholder ?? strings.search.placeholder,
);
const popoverSaveButtonLabel = computed(
  () => props.popoverSaveButtonLabel ?? strings.search.saveButtonLabel,
);
const resolvedSize = useSize<PowerSearchSize>(() => props.size, 'md');

const internalConfig = computed(() => createInternalConfig(props.config));
const searchResult = computed(() =>
  createPowerSearchSource(
    internalConfig.value,
    props.maxSearchResults,
    strings.t,
    {maxSourceItems: props.maxOperatorMenuItems ?? 10, presentation: isSheetPresentation.value ? 'sheet' : 'popover'},
  ),
);
const searchSource = computed(() => searchResult.value.source);

// ---------------------------------------------------------------------------
// DOM refs / ids
// ---------------------------------------------------------------------------

const rootEl = shallowRef<HTMLDivElement | null>(null);
const tokenizerRef = ref<TokenizerHandle | null>(null);
const statusMessageId = useId();

const triggerId = useId();
const triggerLabelId = useId();
const triggerContentId = useId();
const triggerEl = shallowRef<HTMLButtonElement | null>(null);
const sheetEndLaneEl = shallowRef<HTMLDivElement | null>(null);
const sheetStatusIconEl = shallowRef<HTMLSpanElement | null>(null);
const sheetWrapperEl = shallowRef<HTMLDivElement | null>(null);
const sheetDisabledMessageId = useId();

// ---------------------------------------------------------------------------
// 呈现解析：popover / bottom-sheet / adaptive（useAdaptivePresentation）
// ---------------------------------------------------------------------------
const resolvedPresentation = useAdaptivePresentation(
  () => props.presentation,
);
const isSheetOpen = ref(false);
// 关闭后 sheet 仍挂载到退出完成、焦点回到 trigger（官方 latch，避免 adaptive
// 在会话中翻转时把 sheet 与它归还焦点的 trigger 同帧卸载）。
const isSheetPresented = ref(false);
const isSheetPresentation = computed(
  () =>
    isSheetOpen.value ||
    isSheetPresented.value ||
    resolvedPresentation.value === 'bottom-sheet',
);
const triggerFinalFocusRef = computed(() => ({current: triggerEl.value}));
const hasReportedFieldFocus = ref(false);
const isHandingOffFocus = ref(false);

const testId = computed<string | undefined>(() => {
  const record = props as unknown as Record<string, unknown>;
  return (
    (record.dataTestid as string | undefined) ??
    (record['data-testid'] as string | undefined)
  );
});

/** trigger button 只承接 data-* 透传（官方 pickDataAttributes(rest)）。 */
const sheetTriggerDataAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('data-') && key !== 'data-testid') {
      out[key] = value;
    }
  }
  return out;
});

const showsSheetDisabledMessage = computed(() =>
  isSheetPresentation.value && props.isDisabled && !!props.disabledMessage,
);
const {statusIcon: sheetStatusIcon, describedBy: sheetStatusTooltipId} = useInputStatusIcon(() => ({
  status: isSheetPresentation.value ? props.status : undefined,
  statusVariant: props.statusVariant,
}));

const triggerDescribedBy = computed(() => [
  props.status?.message && props.statusVariant !== 'tooltip' ? statusMessageId : null,
  sheetStatusTooltipId.value,
  showsSheetDisabledMessage.value ? sheetDisabledMessageId : null,
].filter(Boolean).join(' ') || undefined);

const sheetWrapperClass = computed(() =>
  [
    'astryx-field-input__box',
    'astryx-field-input__box--text-field',
    `astryx-field-input__box--size-${resolvedSize.value}`,
    'astryx-power-search__sheet-wrapper',
    chips.value.length > 0 &&
      'astryx-power-search__sheet-wrapper-with-tokens',
    `astryx-power-search__sheet-trigger--${resolvedSize.value}`,
    props.isDisabled && 'astryx-field-input__box--disabled',
    props.status != null && inputStatusBorderStyles[props.status.type],
    props.status != null &&
      !props.isDisabled &&
      inputStatusHoverShadowStyles[props.status.type],
    props.status != null && inputStatusFocusWithinStyles[props.status.type],
  ].filter(Boolean) as string[],
);

function openSheet(): void {
  if (props.isDisabled) return;
  if (hasValueOnlyOptIn(internalConfig.value)) startValueOnlyMatchesLoad();
  // flow 会把焦点还给最初活跃的元素：先确保它就是 trigger（点 token 也算）。
  triggerEl.value?.focus({preventScroll: true});
  isSheetPresented.value = true;
  isSheetOpen.value = true;
}

function handleSheetOpenChange(next: boolean): void {
  isSheetOpen.value = next;
}

function handleSheetSave(edits: DraftEdit[]): void {
  if (edits.length === 0) return;
  // 在字段最新的 filters 上重放草稿编辑（官方 replayDraftEdits 语义）。
  replayDraftEdits(
    props.filters,
    edits,
    (filters, changeType, index) => {
      emit('change', filters, changeType, index);
    },
  );
}

function handleSheetTriggerWrapperClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  // A plain status glyph belongs to the trigger. Result counts, caller
  // actions and an interactive status tooltip have their own tap targets.
  if (sheetEndLaneEl.value?.contains(target) &&
      (!sheetStatusIconEl.value?.contains(target) || !sheetWrapperEl.value ||
        hasInteractiveAncestor(target, sheetWrapperEl.value))) return;
  if (triggerEl.value?.contains(target) === true) return;
  openSheet();
}

// 呈现切换自己移动焦点：失焦的一侧记下「焦点曾在本字段内」，新呈现面的主控件
// 接管焦点（官方 handOffFocusRef 语义）。
let pendingHandoffFocus = false;
watch(
  isSheetPresentation,
  (now, was) => {
    if (now === was) return;
    const active = document.activeElement;
    pendingHandoffFocus =
      isSheetOpen.value ||
      (active instanceof Node && (rootEl.value?.contains(active) ?? false));
    if (now) {
      // 翻到 sheet 呈现：结束 popover 的编辑态（官方同帧重置）。
      if (popoverState.value.type !== 'idle') {
        popoverState.value = {type: 'idle'};
      }
    } else if (isSheetOpen.value) {
      isSheetOpen.value = false;
    }
  },
  {flush: 'pre'},
);
watch(
  isSheetPresentation,
  async now => {
    if (!pendingHandoffFocus) return;
    pendingHandoffFocus = false;
    await nextTick();
    isHandingOffFocus.value = true;
    try {
      if (now) triggerEl.value?.focus();
      else focusInput();
    } finally {
      isHandingOffFocus.value = false;
    }
    if (!now) isSheetPresented.value = false;
  },
  {flush: 'post'},
);

// 解析已翻到 popover 且 sheet 已关闭：退出结束后释放 latch，让 combobox 呈现挂载。
watch(
  [isSheetOpen, resolvedPresentation],
  ([open, resolved]) => {
    if (!open && resolved === 'popover' && isSheetPresented.value) {
      void nextTick(() => {
        isSheetPresented.value = false;
      });
    }
  },
);

// flow 打开时字段被禁用：关闭 flow，不重新打开（官方最小等价）。
watch(
  () => props.isDisabled,
  disabled => {
    if (disabled && isSheetOpen.value) {
      isSheetOpen.value = false;
    }
  },
);

// sheet 呈现下没有表面的 props（官方 useDevWarning）。
useDevWarning(
  'PowerSearch',
  '`menuWidth` and `tokenOverflowBehavior` have no surface in the ' +
    'bottom-sheet presentation. Pass `presentation="popover"` to keep the ' +
    'popover on every device, or leave it out.',
  () =>
    isSheetPresentation.value &&
    (props.menuWidth != null || props.tokenOverflowBehavior != null),
);

function focusInput(): void {
  tokenizerRef.value?.focus();
}
function blurInput(): void {
  tokenizerRef.value?.blur();
}

// ---------------------------------------------------------------------------
// token 文本（官方 tokenText）
// ---------------------------------------------------------------------------

interface TokenText {
  label: string;
  value: string | null;
  full: string;
}

const tokenTexts = computed<TokenText[]>(() =>
  props.filters.map(filter => {
    const field = internalConfig.value.getField(filter.field);
    const operator = internalConfig.value.getOperator(
      filter.field,
      filter.operator,
    );
    const fieldLabel = field?.label ?? filter.field;
    const operatorLabel = operator
      ? resolveOperatorLabel(operator, strings.t)
      : '';
    const label = formatTokenLabel(strings.format, fieldLabel, operatorLabel);
    const value = operator
      ? formatTokenValueText(
          operator.value,
          filter.value,
          Math.max(
            props.maxTokenLength - fieldLabel.length - operatorLabel.length,
            10,
          ),
          strings.format,
          strings.locale,
          props.timezoneID,
          calendar.value,
          !isHydrating.value,
        )
      : null;
    return {
      label,
      value,
      full: value != null
        ? formatTokenText(strings.format, label, value)
        : label,
    };
  }),
);

function tokenTextAt(index: number): TokenText {
  return tokenTexts.value[index] ?? {label: '', value: null, full: ''};
}

// ---------------------------------------------------------------------------
// chips（官方 renderFilterToken）
// ---------------------------------------------------------------------------

interface ChipModel {
  id: string;
  filterIndex: number;
  labelText: string;
  valueText: string | null;
  fullText: string;
  isInteractive: boolean;
  hasEditor: boolean;
  isExpanded: boolean;
  icon: VNode | string | null;
  /** 官方 `components.Token` 覆盖组件（有则整颗 token 由它渲染）。 */
  overrideComponent: unknown;
  overrideProps: Record<string, unknown> | undefined;
}

const chips = computed<ChipModel[]>(() =>
  props.filters.map((filter, index) => {
    const text = tokenTextAt(index);
    const canInteract =
      !isSheetPresentation.value && !props.isReadOnly && !props.isDisabled && !filter.isReadOnly;
    const operator = internalConfig.value.getOperator(
      filter.field,
      filter.operator,
    );
    const tokenOverride = operator
      ? props.components?.[operator.value.type]?.Token
      : undefined;
    const overrideComponent = tokenOverride ?? null;
    const overrideProps =
      overrideComponent != null && operator != null
        ? {
            config: props.config,
            filter,
            field: internalConfig.value.getField(filter.field),
            operator,
            maxLength: props.maxTokenLength,
            onClick: canInteract ? () => handleTokenClick(index) : undefined,
            isDisabled: props.isDisabled,
            timezoneID: props.timezoneID,
          }
        : undefined;
    const showsParts = text.value == null || tokenTextKeepsParts(strings.format);
    const labelText = showsParts ? text.label : text.full;
    const valueText = showsParts ? text.value : null;

    let icon: VNode | string | null = null;
    if (
      filter.value.type === 'entity_list' &&
      filter.value.value.length === 1 &&
      filter.value.value[0]?.photo
    ) {
      const entity = filter.value.value[0];
      icon = h(Avatar, {
        src: entity.photo,
        name: entity.label,
        size: 16,
      });
    }

    return {
      id: `filter-${index}-${filter.field}-${filter.operator}`,
      filterIndex: index,
      labelText,
      valueText,
      fullText: text.full,
      isInteractive: canInteract && tokenOverride == null,
      hasEditor: !commitsWithoutEditor(operator),
      isExpanded:
        popoverState.value.type === 'editing' &&
        popoverState.value.filterIndex === index,
      icon,
      overrideComponent,
      overrideProps,
    };
  }),
);

// ---------------------------------------------------------------------------
// 结果数 / end lane
// ---------------------------------------------------------------------------

const resultCountText = computed<string | null>(() => {
  const count = props.resultCount;
  if (count == null) return null;
  if (typeof count === 'number') {
    return strings.search.resultCount(count);
  }
  return count;
});

const startIconNode = computed(() => renderIconSlot(props.startIcon, {size: 'sm', color: 'secondary'}));
const hasStaticEndLane = computed(
  () => props.endContent != null || resultCountText.value != null || sheetStatusIcon.value != null,
);

const tokenizerEndContent = computed(() => {
  const count = resultCountText.value;
  if (count == null && props.endContent == null) return undefined;
  return h(Fragment, null, [
    count == null ? null : h('span', {class: 'astryx-power-search__result-count'}, count),
    toVNodeContent(props.endContent),
  ]);
});

const tokenizerItems = computed<PowerSearchItem[]>(() =>
  props.filters.map((filter, index) => {
    const operator = internalConfig.value.getOperator(filter.field, filter.operator);
    const text = tokenTextAt(index);
    const value = operator
      ? formatFilterValue(
          operator.value,
          filter.value,
          props.maxTokenLength,
          strings.format,
          strings.locale,
          props.timezoneID,
          calendar.value,
          !isHydrating.value,
        )
      : '';
    return {
      id: chips.value[index]!.id,
      label: value ? formatTokenText(strings.format, text.label, value) : text.label,
      auxiliaryData: {
        fieldKey: filter.field,
        operatorKey: filter.operator,
        filterValue: filter.value,
        filterIndex: index,
      },
    };
  }),
);

function isTokenizerItemRemovable(item: SearchableItem): boolean {
  const index = (item as PowerSearchItem).auxiliaryData?.filterIndex;
  return !props.isReadOnly && (index == null || isItemRemovable(index));
}
const clearAllMessage = computed(() =>
  props.filters.some(filter => filter.isReadOnly)
    ? strings.search.editableFiltersRemoved
    : strings.search.allFiltersRemoved,
);

const PowerSearchTokenizerScope = defineComponent({
  props: {
    isItemRemovable: {type: Function as PropType<(item: SearchableItem) => boolean>, required: true},
    clearAllMessage: {type: String, required: true},
  },
  setup(props, {slots}) {
    provide(TokenizerItemRemovableContext, item => props.isItemRemovable(item));
    provide(TokenizerClearAllMessageContext, toRef(props, 'clearAllMessage'));
    return () => slots.default?.();
  },
});

function renderToken(item: SearchableItem, onRemove?: () => void): VNode | null {
  const index = (item as PowerSearchItem).auxiliaryData?.filterIndex;
  if (index == null) return null;
  const chip = chips.value[index];
  if (chip == null) return null;
  const remove = !props.isDisabled && isItemRemovable(index) ? onRemove : undefined;
  if (chip.overrideComponent != null) {
    return h(chip.overrideComponent as Component, {
      ...chip.overrideProps,
      onRemove: remove,
    });
  }
  return h(PowerSearchTokenChip, {
    labelText: chip.labelText,
    valueText: chip.valueText,
    fullText: chip.fullText,
    size: resolvedSize.value,
    isInteractive: chip.isInteractive,
    isExpanded: chip.isExpanded,
    hasEditor: chip.hasEditor,
    isDisabled: props.isDisabled,
    icon: chip.icon,
    onClick: chip.isInteractive ? () => handleTokenClick(index) : undefined,
    onRemove: remove,
  });
}

// ---------------------------------------------------------------------------
// 字段建议渲染（官方 renderItem）
// ---------------------------------------------------------------------------

const OPERATOR_VALUE_TYPE_TO_ICON: Record<string, IconName> = {
  string: 'search',
  string_list: 'search',
  integer: 'search',
  float: 'search',
  date_absolute: 'calendar',
  date_range: 'calendar',
  date_relative: 'calendar',
  time: 'clock',
  enum: 'menu',
  enum_list: 'menu',
  entity_list: 'search',
  custom: 'search',
  empty: 'search',
  nested: 'search',
};

function renderItem(searchable: SearchableItem): VNode {
  const item = searchable as PowerSearchItem;
  const aux = item.auxiliaryData;
  if (aux == null) {
    return h(TypeaheadItem, {item});
  }
  const field = internalConfig.value.getField(aux.fieldKey);
  let icon: unknown = null;
  if (field?.icon != null) {
    icon = field.icon;
  } else if (field != null) {
    const operator = aux.operatorKey
      ? internalConfig.value.getOperator(aux.fieldKey, aux.operatorKey)
      : internalConfig.value.getDefaultOperator(aux.fieldKey);
    const iconName =
      OPERATOR_VALUE_TYPE_TO_ICON[operator?.value.type ?? ''] ?? 'search';
    icon = h(Icon, {icon: iconName, size: 'sm', color: 'secondary'});
  }
  return h(TypeaheadItem, {
    item,
    icon: toVNodeContent(icon) ?? undefined,
    description: field?.description,
  });
}

// ---------------------------------------------------------------------------
// Popover 状态
// ---------------------------------------------------------------------------

type PartialFilterModel = {
  field: string;
  operator?: string;
  value?: PowerSearchFilter['value'];
};

type PopoverState =
  | {type: 'idle'}
  | {type: 'adding'; partialFilter: PartialFilterModel; openingQuery?: string}
  | {
      type: 'editing';
      filterIndex: number;
      partialFilter: PartialFilterModel;
    };

const popoverState = shallowRef<PopoverState>({type: 'idle'});
const isPopoverOpen = computed(() => popoverState.value.type !== 'idle');

const popoverPartialFilter = computed<PartialFilterModel>(() =>
  popoverState.value.type === 'idle'
    ? {field: ''}
    : popoverState.value.partialFilter,
);

const popoverMode = computed<'create' | 'edit'>(() =>
  popoverState.value.type === 'editing' ? 'edit' : 'create',
);

const editorKey = computed(() => {
  const state = popoverState.value;
  if (state.type === 'editing') {
    return `edit-${state.filterIndex}-${state.partialFilter.field}`;
  }
  if (state.type === 'adding') return `add-${state.partialFilter.field}`;
  return 'idle';
});

const editorOverride = computed(() => {
  const partial = popoverPartialFilter.value;
  if (partial.field === '' || partial.operator == null) return null;
  const operator = internalConfig.value.getOperator(
    partial.field,
    partial.operator,
  );
  if (operator == null) return null;
  return props.components?.[operator.value.type]?.Editor ?? null;
});

const editedBuiltInFilter = computed<PowerSearchFilter | undefined>(() => {
  const state = popoverState.value;
  if (state.type !== 'editing') return undefined;
  const filter = props.filters[state.filterIndex];
  if (filter == null) return undefined;
  const operator = internalConfig.value.getOperator(
    filter.field,
    filter.operator,
  );
  if (operator == null) return filter;
  const hasTokenOverride =
    props.components?.[operator.value.type]?.Token != null;
  return hasTokenOverride ? undefined : filter;
});

const popoverEntranceStyle = layerAnimations.below as CSSProperties;
const popoverRole = computed(() =>
  editedBuiltInFilter.value != null ? 'dialog' : undefined,
);
const popoverDialogLabel = computed(() =>
  editedBuiltInFilter.value != null
    ? tokenTextAt(props.filters.indexOf(editedBuiltInFilter.value)).full
    : undefined,
);

function setPopoverState(next: PopoverState): void {
  popoverState.value = next;
  // sheet 呈现没有 combobox 输入可交接焦点。
  if (isSheetPresentation.value) return;
  if (next.type !== 'idle') {
    void nextTick(() => blurInput());
  } else {
    void nextTick(() => focusInput());
  }
}

function handleLayerOpenChange(open: boolean): void {
  if (!open && popoverState.value.type !== 'idle') {
    popoverState.value = {type: 'idle'};
    void nextTick(() => focusInput());
  }
}

const announce = useAnnounce();

// ---------------------------------------------------------------------------
// 添加 / 移除 / 编辑 / 清空
// ---------------------------------------------------------------------------

function commitsWithoutEditor(
  operator: PowerSearchOperator | undefined,
): boolean {
  return (
    operator?.value.type === 'empty' &&
    props.components?.empty?.Editor == null
  );
}

function handleTokenizerChange(items: SearchableItem[], change: TokenizerChange): void {
  if (change.type === 'remove') {
    const keptIndices = new Set(items.map(item => (item as PowerSearchItem).auxiliaryData?.filterIndex));
    const firstRemovedIndex = props.filters.findIndex((_, index) => !keptIndices.has(index));
    if (firstRemovedIndex >= 0) {
      emit('change', props.filters.filter((_, index) => keptIndices.has(index)), 'remove', firstRemovedIndex);
    }
    return;
  }
  if (change.type !== 'add') return;
  const item = change.item as PowerSearchItem;
  const aux = item.auxiliaryData;
  if (aux == null) return;
  const field = internalConfig.value.getField(aux.fieldKey);
  if (field == null) return;
  const operator = aux.operatorKey
    ? internalConfig.value.getOperator(aux.fieldKey, aux.operatorKey)
    : internalConfig.value.getDefaultOperator(aux.fieldKey);

  if (aux.filterValue && operator) {
    emit(
      'change',
      [
        ...props.filters,
        {field: aux.fieldKey, operator: operator.key, value: aux.filterValue},
      ],
      'add',
      props.filters.length,
    );
    return;
  }

  if (operator?.value.type === 'empty') {
    emit(
      'change',
      [
        ...props.filters,
        {field: aux.fieldKey, operator: operator.key, value: {type: 'empty'}},
      ],
      'add',
      props.filters.length,
    );
    return;
  }

  const isTextField = operator?.value.type === 'string' && !operator.value.searchSource;
  setPopoverState({
    type: 'adding',
    openingQuery: isTextField ? undefined : aux.openingQuery,
    partialFilter: {
      field: aux.fieldKey,
      operator: operator?.key,
      value: isTextField && aux.openingQuery != null ? {type: 'string', value: aux.openingQuery} : undefined,
    },
  });
}

function isItemRemovable(index: number): boolean {
  if (props.isReadOnly) return false;
  return props.filters[index]?.isReadOnly !== true;
}

function handleTokenClick(index: number): void {
  if (props.isReadOnly || props.isDisabled) return;
  const filter = props.filters[index];
  if (filter == null || filter.isReadOnly) return;

  const operator = internalConfig.value.getOperator(
    filter.field,
    filter.operator,
  );
  if (commitsWithoutEditor(operator)) {
    const nextFilters = [...props.filters];
    nextFilters[index] = {
      field: filter.field,
      operator: filter.operator,
      value: {type: 'empty'},
    };
    emit('change', nextFilters, 'edit', index);
    setPopoverState({type: 'idle'});
    return;
  }

  setPopoverState({
    type: 'editing',
    filterIndex: index,
    partialFilter: {
      field: filter.field,
      operator: filter.operator,
      value: filter.value,
    },
  });
}

function handlePopoverSave(savedFilter: PowerSearchFilter | null): void {
  const state = popoverState.value;
  if (state.type === 'adding') {
    if (savedFilter) {
      emit(
        'change',
        [...props.filters, savedFilter],
        'add',
        props.filters.length,
      );
    }
  } else if (state.type === 'editing') {
    if (savedFilter) {
      const nextFilters = [...props.filters];
      nextFilters[state.filterIndex] = savedFilter;
      emit('change', nextFilters, 'edit', state.filterIndex);
    } else {
      emit(
        'change',
        props.filters.filter((_, i) => i !== state.filterIndex),
        'remove',
        state.filterIndex,
      );
    }
  }
  setPopoverState({type: 'idle'});
}

function handlePopoverCancel(): void {
  setPopoverState({type: 'idle'});
}

// ---------------------------------------------------------------------------
// 键盘 / 焦点
// ---------------------------------------------------------------------------

function handleFocusIn(event: FocusEvent): void {
  const related = event.relatedTarget;
  const current = event.currentTarget as Element | null;
  if (current != null && related instanceof Node && current.contains(related)) {
    return;
  }
  // 呈现切换自己移动的焦点不向外上报一次进入（官方 isHandingOffFocusRef）。
  if (isHandingOffFocus.value) {
    hasReportedFieldFocus.value = true;
    return;
  }
  // BottomSheet 关闭后把焦点还给 trigger：这是 sheet 已完成退出的信号，
  // 释放 presentation latch；字段内的焦点不重复上报 onFocus。
  if (
    isSheetPresentation.value &&
    !isSheetOpen.value &&
    isSheetPresented.value
  ) {
    isSheetPresented.value = false;
    if (hasReportedFieldFocus.value) return;
  }
  hasReportedFieldFocus.value = true;
  emit('focus', event);
}

function handleFocusOut(event: FocusEvent): void {
  // 焦点移入正在打开的 sheet（modal dialog）：仍属字段自己的访问。
  if (isSheetOpen.value) return;
  const related = event.relatedTarget;
  const current = event.currentTarget as Element | null;
  if (current != null && related instanceof Node && current.contains(related)) {
    return;
  }
  hasReportedFieldFocus.value = false;
  emit('blur', event);
}

// ---------------------------------------------------------------------------
// 包装器 class / attrs
// ---------------------------------------------------------------------------

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed<CSSProperties | undefined>(() =>
  toStyle(
    props.xstyle,
    attrs.style as CSSProperties | CSSProperties[] | undefined,
  ),
);

const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    out[key] = value;
  }
  // 官方 `data-testid` 在 Vue 侧被映射为驼峰 `dataTestid`（见 PowerSearch.types.ts）。
  const propsRecord = props as unknown as Record<string, unknown>;
  const testId = propsRecord.dataTestid ?? propsRecord['data-testid'];
  if (testId != null) out['data-testid'] = testId;
  return out;
});

const fieldStatus = computed(() =>
  props.status != null
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageId : undefined,
      }
    : undefined,
);

// ---------------------------------------------------------------------------
// Imperative handle（官方 handleRef）
// ---------------------------------------------------------------------------

const handle: PowerSearchHandle = {
  // 官方：sheet 呈现下 trigger 就是字段的主控件。
  focusTypeahead: () => {
    if (isSheetPresentation.value) triggerEl.value?.focus();
    else focusInput();
  },
  blurTypeahead: () => {
    if (isSheetPresentation.value) triggerEl.value?.blur();
    else blurInput();
  },
};
useImperativeHandle(() => props.handleRef, handle);
defineExpose({el: rootEl, ...handle});

// ---------------------------------------------------------------------------
// 生命周期
// ---------------------------------------------------------------------------

onMounted(() => {
  if (props.hasAutoFocus) {
    void nextTick(() => {
      if (isSheetPresentation.value) triggerEl.value?.focus();
      else focusInput();
    });
  }
});

onBeforeUnmount(() => {
  popoverState.value = {type: 'idle'};
  isSheetOpen.value = false;
  isSheetPresented.value = false;
});

// 官方开发期 prop 校验（devPropError）：config 必填、filters 必须是数组。
if (import.meta.env.DEV) {
  if (props.config == null) {
    throw new Error(
      'PowerSearch: `config` is required: the fields people can filter by, for example config={{fields: [...]}}.',
    );
  }
  if (!Array.isArray(props.filters)) {
    throw new Error(
      'PowerSearch: `filters` must be an array of the applied filters, for example filters={filters} with @change and ref([]).',
    );
  }
}

</script>

<style>
@layer astryx-base {
  /* Shared trigger, bottom sheet and editor styles. */
  .astryx-power-search__token-value {
    font-weight: var(--font-weight-bold);
  }
  .astryx-power-search__popover {
    width: anchor-size(width);
    min-width: min(400px, calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  }
  /* 官方 `stylex.firstThatWorks` 的 fallback：无 `vi` 单位的引擎用最小宽度兜底。 */
  @supports not (width: 1vi) {
    .astryx-power-search__popover {
      min-width: min(400px, calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    }
  }
  .astryx-power-search__result-count {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    white-space: nowrap;
  }
  .astryx-power-search__sheet-trigger--sm {
    min-height: var(--size-element-sm);
  }
  .astryx-power-search__sheet-trigger--md {
    min-height: var(--size-element-md);
  }
  .astryx-power-search__sheet-trigger--lg {
    min-height: var(--size-element-lg);
  }
  .astryx-power-search__sheet-wrapper {
    position: relative;
    flex-wrap: nowrap;
    gap: var(--spacing-1);
    height: auto;
    cursor: pointer;
  }
  .astryx-power-search__sheet-wrapper-with-tokens {
    padding-block: calc(var(--spacing-1) - 1px);
    padding-inline: calc(var(--spacing-1) - 1px);
  }
  .astryx-power-search__sheet-content-section {
    position: relative;
    min-width: 0;
    flex-grow: 1;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    column-gap: var(--spacing-1);
    row-gap: calc(var(--spacing-1) - 1px);
  }
  .astryx-power-search__sheet-start-icon-with-tokens {
    margin-inline-start: calc(var(--spacing-2) - var(--spacing-1) + 1px);
  }
  .astryx-power-search__sheet-trigger {
    appearance: none;
    flex: 1 1 40px;
    min-width: 40px;
    align-self: stretch;
    display: flex;
    align-items: center;
    padding-block: 0;
    padding-inline: var(--spacing-1);
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-text-secondary);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    text-align: start;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
  }
  .astryx-power-search__sheet-placeholder {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .astryx-power-search__sheet-trigger-with-tokens {
    position: absolute;
    inset: 0;
    min-width: 0;
    padding-block: 0;
    padding-inline: 0;
  }
  .astryx-power-search__sheet-status-icon-slot {
    display: contents;
  }
  .astryx-power-search__sheet-end-section {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex-shrink: 0;
    padding-inline-end: var(--spacing-1);
  }
  .astryx-power-search__sheet-wrapper:is([aria-disabled='true']) {
    cursor: default;
  }
  .astryx-power-search__sheet-trigger:is([aria-disabled='true']) {
    cursor: default;
  }

  /* ---- bottom-sheet 呈现（官方 PowerSearchBottomSheet.stylex；由
     PowerSearchBottomSheet.vue 消费） ---- */
  .astryx-power-search__bs-touch-action {
    min-height: 44px;
  }
  .astryx-power-search__sheet-touch-hit-area {
    --_power-search-sheet-hit-inset: 0px;
    --_power-search-sheet-hit-content: none;
  }
  .astryx-power-search__bs-sheet {
    display: flex;
    flex-direction: column;
    min-height: 100%;
    isolation: isolate;
  }
  .astryx-power-search__bs-sheet-with-fixed-footer {
    height: 100%;
    overflow: hidden;
  }
  .astryx-power-search__bs-header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-3);
    padding-bottom: var(--spacing-3);
    padding-inline: var(--spacing-4);
    background-color: var(--color-background-surface);
  }
  .astryx-power-search__bs-header-scrolls-to-top {
    margin-top: calc(-1 * var(--spacing-6));
    padding-top: var(--spacing-6);
  }
  .astryx-power-search__bs-header-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }
  .astryx-power-search__bs-header-text {
    min-width: 0;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
  }
  .astryx-power-search__bs-body {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-4);
    padding-inline: var(--spacing-4);
    padding-bottom: var(--spacing-4);
  }
  .astryx-power-search__bs-scroll-viewport {
    flex-grow: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
  }
  .astryx-power-search__bs-scroll-content {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-4);
    padding-inline: var(--spacing-4);
    padding-bottom: var(--spacing-4);
  }
  .astryx-power-search__bs-footer {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
    background-color: var(--color-background-surface);
  }
  .astryx-power-search__bs-fixed-footer {
    position: relative;
    bottom: auto;
    flex-shrink: 0;
  }
  .astryx-power-search__bs-footer-equal-action {
    flex-grow: 1;
    flex-basis: 0;
    min-width: 0;
    min-height: 44px;
  }
  .astryx-power-search__bs-footer-sole-action {
    flex-grow: 1;
  }
  .astryx-power-search__bs-empty {
    padding-block: var(--spacing-6);
    text-align: center;
  }
  .astryx-power-search__bs-empty-state {
    flex-grow: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .astryx-power-search__bs-control-section {
    padding: var(--spacing-3);
    border-radius: var(--radius-container);
    background-color: var(--color-background-muted);
  }
  .astryx-power-search__bs-nested-editor-container {
    container-type: inline-size;
    overflow: hidden;
  }
  .astryx-power-search__bs-row-value {
    font-weight: var(--font-weight-bold);
  }
  .astryx-power-search__bs-editor-input {
    padding-top: var(--spacing-1);
  }
  .astryx-power-search__sheet-touch-hit-area::after {
    content: var(--_power-search-sheet-hit-content);
    position: absolute;
    inset: var(--_power-search-sheet-hit-inset);
  }
  @media (pointer: coarse) {
    .astryx-power-search__sheet-touch-hit-area {
      --_power-search-sheet-hit-inset: min(0px, calc((100% - 44px) / 2));
      --_power-search-sheet-hit-content: '';
    }
  }

  /* ---- EditPopover（官方 PowerSearchEditPopover.stylex） ---- */
  .astryx-power-search__edit-popover {
    overflow: hidden;
    container-type: inline-size;
  }
  .astryx-power-search__edit-content {
    padding: var(--spacing-4);
  }
  .astryx-power-search__edit-row {
    flex-wrap: nowrap;
  }
  .astryx-power-search__edit-row--wrapped {
    flex-wrap: wrap;
  }
  .astryx-power-search__edit-footer {
    padding: var(--spacing-3);
    padding-top: 0;
  }
  .astryx-power-search__edit-field-selector {
    flex-grow: 1;
    flex-shrink: 1;
    min-width: 0;
  }
  .astryx-power-search__edit-operator-selector {
    flex-grow: 1;
    flex-shrink: 0;
    max-width: 100%;
  }
  .astryx-power-search__edit-value-editor {
    flex-grow: 2;
    min-width: 0;
  }
  .astryx-power-search__edit-value-editor--full {
    flex-basis: 100%;
  }
  .astryx-power-search__nested-root-label {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
  }
  .astryx-power-search__nested-field {
    flex-shrink: 0;
    width: 200px;
    max-width: 100%;
  }
  .astryx-power-search__nested-operator {
    flex-shrink: 0;
    width: 180px;
    max-width: 100%;
  }
  .astryx-power-search__nested-row {
    width: 100%;
  }
  .astryx-power-search__nested-value {
    flex-grow: 2;
    flex-shrink: 1;
    min-width: 0;
  }
  @container (max-width: 399px) {
    .astryx-power-search__edit-row {
      flex-wrap: wrap;
    }
  }
}
</style>
