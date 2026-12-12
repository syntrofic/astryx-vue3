<template>
  <component
    :is="inputGroup ? InlineTokenizerSurface : Field"
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    :input-i-d="inputId"
    :label-i-d="fieldLabelIdForField"
    :description-i-d="description ? descriptionId : undefined"
    :is-optional="isOptional"
    :is-required="isRequired"
    :is-disabled="isDisabled"
    :status="fieldStatus"
    :status-variant="statusVariant"
    :label-tooltip="labelTooltip"
    :width="width"
    :xstyle="container.xstyle"
    :class="container.className"
    :style="container.style"
    @click="handleLayerLabelClick">
    <template v-if="isSheetPresentation">
      <div
        ref="wrapperEl"
        v-bind="{
          ...themeProps('tokenizer', {
            size,
            status: localStatus?.type ?? null,
            disabled: isDisabled ? 'disabled' : null,
          }),
          ...(inputGroup ? inputGroupItemProps : undefined),
        }"
        :class="sheetFieldClasses"
        :style="controlStyle"
        @click="handleSheetFieldClick"
        @focusin="handleFocusIn"
        @focusout="handleFocusOut"
        @keydown="handleWrapperKeyDown">
        <span
          v-if="hasStartIcon"
          class="astryx-tokenizer__start-icon"
          :class="{'astryx-tokenizer__start-icon--with-tokens': items.length > 0}">
          <slot name="start-icon">
            <Icon
              v-if="startIconName != null"
              :icon="startIconName"
              size="sm"
              color="secondary" />
            <component :is="startIcon" v-else-if="isComponentContent(startIcon)" />
          </slot>
        </span>

        <VisuallyHidden v-if="inputGroup" :id="groupInputLabelId">{{ label }}</VisuallyHidden>
        <button
          ref="triggerEl"
          type="button"
          :id="inputId"
          :aria-labelledby="inputLabelledBy"
          aria-haspopup="dialog"
          :aria-expanded="isSheetOpen ? 'true' : 'false'"
          :aria-disabled="isDisabled ? 'true' : undefined"
          :aria-describedby="triggerDescribedBy"
          v-bind="inputRestAttrs"
          class="astryx-tokenizer__sheet-trigger"
          :class="{
            'astryx-tokenizer__sheet-trigger--with-tokens': items.length > 0,
            'astryx-tokenizer__sheet-trigger--empty': items.length === 0,
          }"
          @click.stop="openSheet"
          @keydown="handleSheetTriggerKeyDown"
          @paste="handlePaste">
          <span
            v-if="items.length === 0"
            class="astryx-tokenizer__sheet-placeholder"
            :class="{'astryx-tokenizer__sheet-placeholder--disabled': isDisabled}">
            {{ placeholder ?? '' }}
          </span>
        </button>

        <SheetTokenList />

        <div
          v-if="hasSheetEndLane"
          ref="endLaneEl"
          class="astryx-tokenizer__end-section"
          :class="`astryx-tokenizer__end-section--${size}`">
          <slot name="end-content">
            <component :is="endContent" v-if="isComponentContent(endContent)" />
            <template v-else-if="endContentText != null">{{ endContentText }}</template>
          </slot>
          <RenderedContent v-if="statusIcon" :content="statusIcon" />
        </div>

        <template v-if="htmlName != null && !isDisabled">
          <input
            v-for="item in items"
            :key="item.id"
            type="hidden"
            :name="htmlName"
            :value="item.id" />
        </template>
      </div>
      <VisuallyHidden v-if="items.length > 0" :id="triggerTokensId">
        {{ t('@astryx.tokenizer.selectedCount', {count: items.length}) }}
      </VisuallyHidden>
      <template v-if="$slots.token || renderToken">
        <span v-for="item in items" :id="tokenElementId(item.id)" :key="item.id" hidden>
          {{ item.label }}
        </span>
      </template>

      <TokenizerBottomSheet
        v-if="isSheetOpen || isSheetPresented"
        :is-open="isSheetOpen"
        :label="label"
        :search-source="searchSource"
        :value="items"
        :max-entries="maxEntries"
        :has-create="hasCreate"
        :max-menu-items="maxMenuItems ?? 10"
        :min-query-length="minQueryLength ?? 1"
        :debounce-ms="debounceMs ?? 150"
        :empty-search-text="emptySearchText"
        :initial-query="sheetInitialQuery"
        :onChangeQuery="handleSheetQueryChange"
        :final-focus-ref="triggerFinalFocusRef"
        @open-change="handleSheetOpenChange"
        @commit="handleSheetCommit" />
    </template>
    <template v-else>
      <template v-if="isLayerMode">
        <div
          ref="overflowPlaceholder"
          role="group"
          :aria-labelledby="overflowLabelledBy"
          :aria-label="overflowLabelledBy == null ? label : undefined"
          :aria-describedby="inputDescribedBy"
          :aria-disabled="isDisabled || undefined"
          :tabindex="isOverflowOpen ? -1 : 0"
          v-bind="themeProps('tokenizer', {
            size,
            status: localStatus?.type ?? null,
            disabled: isDisabled ? 'disabled' : null,
          })"
          :class="overflowPlaceholderClasses"
          :style="controlStyle"
          @focusin="handleOverflowPlaceholderFocus"
          @focusout="handleFocusOut"
          @click="handleOverflowPlaceholderClick"
          @keydown="handleOverflowPlaceholderKeyDown">
          <template v-if="isTruncated">
            <span
              v-if="hasStartIcon"
              class="astryx-tokenizer__start-icon astryx-tokenizer__start-icon--with-tokens">
              <slot name="start-icon">
                <Icon v-if="startIconName" :icon="startIconName" size="sm" color="secondary" />
                <component :is="startIcon" v-else-if="isComponentContent(startIcon)" />
              </slot>
            </span>
            <TruncatedTokenList />
          </template>
        </div>
        <template v-if="htmlName != null && !isDisabled">
          <input
            v-for="item in items"
            :key="item.id"
            type="hidden"
            :name="htmlName"
            :value="item.id" />
        </template>
      </template>
      <component :is="isLayerMode ? Layer : InlineTokenizerSurface" v-bind="overflowLayerBindings">
    <div
      ref="wrapperEl"
      role="group"
      :aria-label="label"
      v-bind="{
        ...themeProps('tokenizer', {
          size,
          status: localStatus?.type ?? null,
          disabled: isDisabled ? 'disabled' : null,
        }),
        ...(isInGroupRow ? inputGroupItemProps : undefined),
      }"
      :class="wrapperClasses"
      :style="controlStyle"
      @pointerdown.capture="handlePointerDown"
      @pointercancel.capture="endTokenPress"
      @mousedown.capture="handleMouseDown"
      @click.capture="finishTokenPressAfterClick"
      @click="handleWrapperClick"
      @focusin="handleFocusIn"
      @focusout="handleFocusOut"
      @keydown="handleWrapperKeyDown">
      <VisuallyHidden v-if="inputGroup" :id="groupInputLabelId">{{ label }}</VisuallyHidden>
      <GroupedTokenTrack>
      <span
        v-if="hasStartIcon"
        class="astryx-tokenizer__start-icon"
        :class="{'astryx-tokenizer__start-icon--with-tokens': items.length > 0}">
        <slot name="start-icon">
          <Icon
            v-if="startIconName != null"
            :icon="startIconName"
            size="sm"
            color="secondary" />
          <component :is="startIcon" v-else-if="isComponentContent(startIcon)" />
        </slot>
      </span>

      <!-- 未聚焦的溢出折叠：官方用 OverflowList 折叠为 “+N more”。 -->
      <TruncatedTokenList v-if="isTruncated" />
      <TokenList v-else />

      <BaseTypeahead
        ref="baseRef"
        :search-source="filteredSource"
        :value="null"
        :placeholder="items.length === 0 ? placeholder : ' '"
        :size="size"
        :is-disabled="isDisabled"
        :is-focusable-disabled="isDisabled"
        :has-entries-on-focus="isAtMax ? false : (hasEntriesOnFocus ?? false)"
        :min-query-length="minQueryLength"
        :__query-entries="createEntries"
        :debounce-ms="debounceMs"
        :max-menu-items="maxMenuItems"
        :menu-width="menuWidth"
        :empty-search-text="resolvedEmptySearchText"
        :render-item="typeaheadRenderItem"
        :input-id="inputId"
        :aria-labelled-by="inputLabelledBy"
        :aria-described-by="inputDescribedBy"
        :menu="resolvedMenu"
        :onKeyDown="handleInputKeyDown"
        @change="handleBaseChange"
        @open-change="handleOpenChange"
        @change-query="handleChangeQuery"
        v-bind="inputAttrsWithAria" />
      </GroupedTokenTrack>

      <template v-if="!isLayerMode && htmlName != null && !isDisabled">
        <input
          v-for="item in items"
          :key="item.id"
          type="hidden"
          :name="htmlName"
          :value="item.id" />
      </template>

      <div
        v-if="rendersEndLane"
        ref="endLaneEl"
        class="astryx-tokenizer__end-section"
        :class="[
          `astryx-tokenizer__end-section--${size}`,
          isInGroupRow && 'astryx-tokenizer__group-end-section',
          isInGroupRow && items.length > 0 && 'astryx-tokenizer__group-end-section--with-tokens',
        ]">
        <!--
          idle 占位镜像：官方 EndLane 在“有 token、未达上限、非禁用”时常驻一个
          Spinner（idle 时 aria-hidden + visibility/content-visibility:hidden）。
          Vue 的 Spinner 组件把 role 固定为 progressbar（官方允许 role="img" 覆写），
          因此 idle 态按官方 DOM 逐属性镜像，busy 态复用 Spinner 组件。
        -->
        <span
          v-if="hasBusySlot && !isBusy"
          class="astryx-spinner astryx-tokenizer__idle-spinner"
          data-size="sm"
          data-shade="default"
          role="img"
          aria-label="Loading"
          aria-hidden="true"
          :style="spinnerBoxStyle">
          <svg width="0" height="0" aria-hidden="true" class="astryx-spinner__ring">
            <circle
              cx="50%"
              cy="50%"
              r="5"
              stroke-width="2"
              class="astryx-spinner__circle astryx-spinner__track" />
          </svg>
          <span aria-hidden="true" class="astryx-spinner__rotor">
            <svg width="14" height="14" class="astryx-spinner__ring">
              <circle
                cx="50%"
                cy="50%"
                r="5"
                stroke-width="2"
                stroke-dasharray="11.780972450961723 19.634954084936208"
                class="astryx-spinner__circle astryx-spinner__arc" />
            </svg>
          </span>
        </span>
        <Spinner v-else-if="isBusy" size="sm" role="img" :aria-label="t('@astryx.typeahead.loading')" />

        <slot name="end-content">
          <component :is="endContent" v-if="isComponentContent(endContent)" />
          <template v-else-if="endContentText != null">{{ endContentText }}</template>
        </slot>

        <InputClearButton
          v-if="hasClearButton"
          :label="clearLabel"
          :on-click="handleClearAllClick" />

        <RenderedContent v-if="statusIcon" :content="statusIcon" />
      </div>
    </div>
      </component>
    </template>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledMessageId"
      :anchor="isLayerMode && !isSheetPresentation ? overflowPlaceholder : wrapperEl"
      :content="disabledMessage"
      placement="above"
      focus-trigger="always" />
  </component>
</template>

<script setup lang="ts" generic="T extends SearchableItem">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tokenizer/Tokenizer.tsx（2573 行）

/**
 * @file Tokenizer.vue
 * @input props：label / searchSource / value|tokens|defaultValue / onChange /
 *   status / size / placeholder / maxEntries / hasClear / hasCreate /
 *   tokenOverflowBehavior / 搜索配置 / Field 家族样式 props
 * @output 多选 tag 输入：Field 外壳 + 令牌 + combobox 输入（复用 BaseTypeahead）+
 *   下拉搜索结果 + 尾部队列（Spinner / endContent / Clear all / 状态图标）
 * @position Tier 4 组合组件；复用 Token / Field / BaseTypeahead / Spinner /
 *   OverflowList / Button / Icon。
 *
 * 行为对照（详见 docs/parity/Tokenizer.md）：
 * - 受控/非受控：`value`（官方名）或 `tokens`（Vue 别名）提供即受控；
 *   `defaultValue` 提供非受控初值；变更发 `update:value` / `update:tokens` / `change`。
 * - 输入 Enter 选中结果 → 追加 token；输入为空时 Backspace → 删除最后一个 token；
 *   有 hasCreate 时，粘贴含分隔符（, ; 换行 制表）的文本会拆成多个新 token。
 * - token 删除按钮：复用 Token 的 “Remove {label}” + data-astryx-token-remove；
 *   自定义 renderToken 时由调用方提供 onRemove。
 * - 删除/添加走 useAnnounce() 的 polite 播报（官方 en fallback 文案）。
 * - 未聚焦且 tokenOverflowBehavior≠none → OverflowList 折叠 “+N more”；聚焦后
 *   依照模式就地展开或在锚定浮层展开。
 *
 * 呈现方式（useAdaptivePresentation）：
 * - `popover`：inline combobox；
 * - `bottom-sheet`：字段盒 trigger + `TokenizerBottomSheet.vue`（搜索 / checkbox 行 /
 *   create 行 / Clear all / Save）；
 * - `adaptive`：紧凑视口 + 粗主指针 → bottom-sheet，否则 popover（SSR 为 popover）。
 *
 * TEMP-PENDING（docs/parity/Tokenizer.md / README）：
 * - bottom-sheet 呈现为最小等价：二次确认、渐进长列表、busy/结果数播报未移植。
 * - 焦点重定向（Tab 跳过 token 删除按钮）、pointer/touch 模态细节、禁用原因
 *   tooltip、statusVariant='tooltip' 的 info-tip 按钮、renderToken 的焦点交接。
 * - 官方 BottomSheet 的 styleKeys 已按 spec 镜像进 SFC（当前无消费者，保证 L3）。
 */

import {provideOpeningQuery, useOpeningQuery} from '../Typeahead/OpeningQueryContext';
import {TokenizerClearAllMessageContext, TokenizerItemRemovableContext} from './TokenizerCompositionContext';
import {useSize} from '../SizeContext';
import {InputGroupInternalContext, useInputGroupContext} from '../InputGroup/InputGroupContext';
import {groupStyles, inputGroupItemProps} from '../InputGroup/groupStyles';
import {
  computed,
  inject,
  toValue,
  isVNode,
  nextTick,
  type VNodeChild,
  defineComponent,
  h,
  onMounted,
  ref,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
  type Component,
  type CSSProperties,
  type VNode,
} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Tokenizer/Tokenizer.generated';
import {cx, themeProps, toStyle} from '../../utils';
import {mergeRefs, useAnnounce, useControllableState, useDevWarning} from '../../composables';
import {useAdaptivePresentation} from '../../composables/useAdaptivePresentation';
import {Icon, type IconName} from '../Icon';
import {Layer, type LayerDismissReason} from '../Layer';
import {Spinner} from '../Spinner';
import {Button} from '../Button';
import {Token} from '../Token';
import {VisuallyHidden} from '../VisuallyHidden';
import {OverflowList} from '../OverflowList';
import {Tooltip} from '../Tooltip';
import {useInputStatusIcon} from '../../composables/useInputStatusIcon';
import {useScrollableArea} from '../../composables/useScrollableArea';
import {hasInteractiveAncestor} from '../../composables/useClickableContainer';
import {isElement} from '../../composables/nodeType';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {provideTrailingKeyDown} from '../Typeahead/trailingKeyDown';
import {observeResize} from '../../utils/sharedResizeObserver';
import {
  BaseTypeahead,
  provideCommittedChoices,
  provideTypeaheadBusyIndicator,
  type BaseTypeaheadHandle,
  type SearchContext,
  type SearchSource,
  type TypeaheadContent,
  type TypeaheadValue,
} from '../Typeahead';
import {
  Field,
  InputClearButton,
  inputDisabledFocusStyles,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
  useFieldInputStyling,
  useResolvedRequired,
  type InputStatus,
} from '../Field';
import type {
  SearchableItem,
  TokenizerContent,
  TokenizerHandle,
  TokenizerProps,
  TokenizerChange,
  TokenizerSize,
} from './Tokenizer.types';
import TokenizerBottomSheet from './TokenizerBottomSheet.vue';

defineOptions({name: 'AstryxTokenizer', inheritAttrs: false});

const props = withDefaults(defineProps<TokenizerProps<T>>(), {
  isLabelHidden: false,
  isRequired: false,
  isOptional: false,
  statusVariant: 'attached',
  isDisabled: false,
  hasClear: false,
  hasCreate: false,
  hasAutoFocus: false,
  tokenOverflowBehavior: 'none',
  presentation: 'adaptive',
});

const emit = defineEmits<{
  'update:value': [items: T[]];
  'update:tokens': [items: T[]];
  change: [items: T[], change: TokenizerChange<T>];
  changeQuery: [query: string];
  openChange: [isOpen: boolean];
}>();

const attrs = useAttrs();
const slots = useSlots();

registerEnglishFallback(english);
const t = useComponentTranslator();
const CREATABLE_ID_PREFIX = '__xds_create__';
/** 粘贴拆分分隔符（Vue 扩展；官方 Tokenizer 无此行为）。 */
const PASTE_SEPARATORS = /[\n\r,;\t]+/;

// ---------------------------------------------------------------------------
// 样式 props（官方 useFieldInputStyling）
// ---------------------------------------------------------------------------
const {
  rest: restAttrsRaw,
  container,
} = useFieldInputStyling(
  'Tokenizer',
  attrs as Record<string, unknown>,
  {
    containerXstyle: props.containerXstyle,
    containerClassName: props.containerClassName,
    containerStyle: props.containerStyle,
  },
);

const rest = restAttrsRaw as Record<string, unknown>;
const callerId = computed(() => rest['id'] as string | undefined);
const callerAriaLabelledBy = computed(
  () => rest['aria-labelledby'] as string | undefined,
);
const callerAriaDescribedBy = computed(
  () => rest['aria-describedby'] as string | undefined,
);
const callerAriaRequired = computed(
  () => rest['aria-required'] as string | boolean | undefined,
);
const callerAriaInvalid = computed(
  () => rest['aria-invalid'] as string | boolean | undefined,
);
const callerOnPaste = computed(
  () => rest['onPaste'] as ((event: ClipboardEvent) => void) | undefined,
);

/** 转发给 combobox input 的其余属性（除 id / aria 连线 / 样式）。 */
const inputRestAttrs = computed(() => {
  const {
    id: _id,
    'aria-labelledby': _labelledBy,
    'aria-describedby': _describedBy,
    'aria-required': _required,
    'aria-invalid': _invalid,
    onPaste: _paste,
    ...remaining
  } = rest;
  return remaining;
});

// ---------------------------------------------------------------------------
// 受控 / 非受控（官方 value + onChange；Vue 增补 defaultValue / tokens 别名）
// ---------------------------------------------------------------------------
const controlledItems = computed<SearchableItem[] | undefined>(
  () =>
    (props.tokens as SearchableItem[] | undefined) ??
    (props.value as SearchableItem[] | undefined),
);
const [items, setItems] = useControllableState<SearchableItem[]>({
  value: () => controlledItems.value,
  defaultValue: () => (props.defaultValue as SearchableItem[] | undefined) ?? [],
});

function commit(
  next: SearchableItem[],
  change: TokenizerChange,
): void {
  setItems(next);
  emit('update:value', next as never);
  emit('update:tokens', next as never);
  emit('change', next as never, change as never);
}

// ---------------------------------------------------------------------------
// ids（官方 useId 顺序：input / fieldLabel / inputLabel / description / status）
// ---------------------------------------------------------------------------
const generatedInputId = useId();
const inputId = computed(() => callerId.value ?? generatedInputId);
const fieldLabelId = useId();
const groupInputLabelId = useId();
const descriptionId = useId();
const statusMessageId = useId();
const disabledMessageId = useId();
const isEffectivelyRequired = useResolvedRequired({
  isRequired: props.isRequired,
  isOptional: props.isOptional,
});

// ---------------------------------------------------------------------------
// 尺寸 / 禁用 / 状态
// ---------------------------------------------------------------------------
const inputGroup = useInputGroupContext();
const groupState = inject(InputGroupInternalContext, null);
const size = useSize<TokenizerSize>(() => inputGroup.value ? undefined : props.size, 'md');
const isDisabled = computed(() => props.isDisabled || toValue(groupState)?.isDisabled === true);
const localStatus = computed<InputStatus | undefined>(() => inputGroup.value ? undefined : props.status);
const showsDisabledMessage = computed(
  () => isDisabled.value && Boolean(props.disabledMessage),
);

const {statusIcon, describedBy: statusDescribedBy} = useInputStatusIcon(() => ({
  status: localStatus.value,
  statusVariant: props.statusVariant,
  isInGroup: inputGroup.value != null,
  size: size.value,
}));
const RenderedContent = defineComponent({
  props: {content: {type: null, required: true}},
  setup(props) { return () => props.content as VNodeChild; },
});

const fieldStatus = computed(() =>
  props.status == null
    ? undefined
    : {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageId : undefined,
      },
);

const fieldLabelIdForField = computed(() =>
  callerAriaLabelledBy.value != null ||
  props.tokenOverflowBehavior === 'unfocusedLayer'
    ? fieldLabelId
    : undefined,
);

const inputLabelledBy = computed(() => {
  const caller = callerAriaLabelledBy.value;
  if (inputGroup.value) return joinIds(inputGroup.value.labelID, groupInputLabelId, caller);
  if (caller == null) return undefined;
  return joinIds(fieldLabelId, caller);
});

const inputDescribedBy = computed(() => {
  const parts = [
    inputGroup.value?.describedByIDs,
    callerAriaDescribedBy.value,
    statusDescribedBy.value,
    !inputGroup.value && props.description ? descriptionId : null,
    localStatus.value?.message && props.statusVariant !== 'tooltip'
      ? statusMessageId
      : null,
    showsDisabledMessage.value ? disabledMessageId : null,
  ];
  const joined = joinIds(...parts);
  return joined;
});

const ariaRequired = computed(() =>
  isEffectivelyRequired.value || callerAriaRequired.value
    ? 'true'
    : callerAriaRequired.value,
);
const ariaInvalid = computed(() =>
  localStatus.value?.type === 'error' || callerAriaInvalid.value
    ? 'true'
    : callerAriaInvalid.value,
);

function joinIds(...values: Array<string | null | undefined>): string | undefined {
  const ids = values
    .flatMap(value =>
      typeof value === 'string' ? value.trim().split(/\s+/) : [],
    )
    .filter(Boolean);
  if (ids.length === 0) return undefined;
  return Array.from(new Set(ids)).join(' ');
}

// ---------------------------------------------------------------------------
// 选中项辅助
// ---------------------------------------------------------------------------
const selectedIdKey = computed(() => JSON.stringify(items.value.map(item => item.id)));
const selectedIds = computed(() => new Set<string>(JSON.parse(selectedIdKey.value) as string[]));
const selectedLabels = computed(
  () => new Set(items.value.map(item => item.label.toLowerCase())),
);
const isAtMax = computed(
  () => props.maxEntries != null && items.value.length >= props.maxEntries,
);

const isItemRemovable = inject(TokenizerItemRemovableContext, null);
const clearAllMessage = inject(TokenizerClearAllMessageContext, null);

function canRemoveItem(item: SearchableItem): boolean {
  return isItemRemovable?.(item) ?? true;
}

const isLayerMode = computed(() => props.tokenOverflowBehavior === 'unfocusedLayer');
const isInGroupRow = computed(() => inputGroup.value != null && !isLayerMode.value);
const isOverflowOpen = ref(false);
const overflowPlaceholder = shallowRef<HTMLDivElement | null>(null);
const overflowLayerId = useId();
let pendingOverflowFocus = false;
let pendingOverflowMenu = false;
let restoringOverflowFocus = false;

const InlineTokenizerSurface = defineComponent({
  inheritAttrs: false,
  setup(_props, {slots}) {
    return () => slots.default?.();
  },
});

const overflowLayerBindings = computed(() => isLayerMode.value ? {
  id: overflowLayerId,
  anchor: overflowPlaceholder.value,
  mode: 'context',
  positioning: 'custom',
  open: isOverflowOpen.value,
  className: 'astryx-tokenizer__layer-popover',
  style: {top: 'anchor(top)', left: 'anchor(start)'},
  waitsForAnchor: true,
  shouldDismissOutsidePress: (event: PointerEvent) => !isWithinTokenizer(event.target),
  returnFocus: false,
  onPresented: focusExpandedInput,
  'onUpdate:open': handleOverflowOpenChange,
  onDismiss: handleOverflowDismiss,
} : {});

const isFocusedWithin = ref(false);
const isTruncated = computed(
  () =>
    (isLayerMode.value ? !isOverflowOpen.value : !isFocusedWithin.value) &&
    props.tokenOverflowBehavior !== 'none' &&
    items.value.length > 0,
);

const wrapperEl = shallowRef<HTMLDivElement | null>(null);
const modality = useInteractionModalityTracking();
watch(wrapperEl, (node, _previous, onCleanup) => onCleanup(modality.ref(node)), {flush: 'post'});
const overflowLabelledBy = computed(() =>
  inputGroup.value ? inputLabelledBy.value : joinIds(fieldLabelId, callerAriaLabelledBy.value),
);
const tokenScroll = useScrollableArea({
  axis: 'inline',
  keyboardAccess: () => isDisabled.value
    ? {owner: 'viewport', role: 'group', label: props.label}
    : {owner: 'content'},
});
const scrollViewportProps = computed(() => tokenScroll.getViewportProps({
  ref: (element: unknown) => { tokenScroll.viewportRef.value = element as HTMLElement | null; },
  class: 'astryx-tokenizer__group-track',
  onFocusin: revealFocusedTokenTrackItem,
}));
const scrollContentProps = computed(() => tokenScroll.getContentProps({
  ref: (element: unknown) => { tokenScroll.contentRef.value = element as HTMLElement | null; },
  class: cx('astryx-tokenizer__group-track-content', isTruncated.value && 'astryx-tokenizer__group-track-content--truncated'),
}));

function revealFocusedTokenTrackItem(event: FocusEvent): void {
  const viewport = event.currentTarget;
  const target = event.target;
  if (!isElement(viewport) || !isElement(target) || !target.matches(':focus-visible')) return;
  const content = viewport.firstElementChild;
  let item: Element | null = target;
  while (item && item.parentElement !== content) item = item.parentElement;
  item?.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
}

const GroupedTokenTrack = defineComponent({
  setup(_props, {slots}) {
    return () => isInGroupRow.value
      ? h('div', scrollViewportProps.value, [h('div', scrollContentProps.value, slots.default?.())])
      : slots.default?.();
  },
});

const endLaneEl = shallowRef<HTMLDivElement | null>(null);
const endLaneReserve = '--_tokenizer-end-lane-reserve';
watch([endLaneEl, isInGroupRow], ([node, grouped], _previous, onCleanup) => {
  const host = node?.parentElement;
  if (grouped || !node || !host) return;
  const unobserve = observeResize(node, () => {
    const width = node.offsetWidth;
    if (width > 0) host.style.setProperty(endLaneReserve, `calc(var(--spacing-2) + ${width}px)`);
    else host.style.removeProperty(endLaneReserve);
  });
  onCleanup(() => {
    unobserve();
    host.style.removeProperty(endLaneReserve);
  });
}, {flush: 'post'});



// ---------------------------------------------------------------------------
// token 渲染节点（官方 tokens = value.map(item => <Token/> | span>renderToken</span>)）
// ---------------------------------------------------------------------------
const hasStartIcon = computed(
  () => slots['start-icon'] != null || isRenderable(props.startIcon),
);
const startIconName = computed<IconName | null>(() =>
  typeof props.startIcon === 'string' ? (props.startIcon as IconName) : null,
);

/** 单个 token 的 VNode：自定义 #token 插槽优先，官方用 span 包裹自定义 token。 */
function renderTokenNode(item: SearchableItem, isSheet = false): VNode {
  const removable = !isDisabled.value && canRemoveItem(item);
  const onRemove = () => {
    if (isSheet) handleSheetTokenRemove(item);
    else handleRemove(item);
  };
  if (slots.token || props.renderToken) {
    const content = slots.token
      ? slots.token({item, onRemove, isDisabled: !removable})
      : props.renderToken?.(item as T, onRemove);
    const children = isComponentContent(content) && !isVNode(content)
      ? [h(content as Component)]
      : Array.isArray(content) ? content : [content];
    return h('span', {
      key: item.id,
      class: 'astryx-tokenizer__token',
    }, children as VNodeChild[]);
  }
  return h(Token, {
    key: item.id,
    id: isSheet ? tokenElementId(item.id) : undefined,
    label: item.label,
    size: size.value,
    onRemove: removable && !isSheet ? onRemove : undefined,
    isDisabled: isDisabled.value,
    // The sheet trigger covers default tokens. Only custom token controls and
    // inline tokens sit above it (Tokenizer.tsx, styles.token).
    class: isSheet
      ? isDisabled.value ? 'astryx-tokenizer__sheet-token--disabled' : undefined
      : 'astryx-tokenizer__token',
  });
}

function renderTokenNodes(): VNode[] {
  return items.value.map(item => renderTokenNode(item));
}

const TokenList = defineComponent({
  name: 'TokenizerTokenList',
  setup: () => renderTokenNodes,
});

const SheetTokenList = defineComponent({
  name: 'TokenizerSheetTokenList',
  setup: () => () => items.value.map(item => renderTokenNode(item, true)),
});

/** 折叠态：官方 OverflowList（gap=1 / observeParent / “+N more”）。 */
const TruncatedTokenList = defineComponent({
  name: 'TokenizerTruncatedTokenList',
  setup() {
    return () =>
      h(
        OverflowList,
        {gap: 1, behavior: 'observeParent'},
        {
          default: () => renderTokenNodes(),
          overflow: (slotProps: {items: unknown[]}) =>
            h(
              'span',
              {class: 'astryx-tokenizer__overflow-text'},
              overflowLabel(slotProps.items.length),
            ),
        },
      );
  },
});

// ---------------------------------------------------------------------------
// 搜索源包装（官方 filteredSource + “Create X” 查询项 + busy 计数）
// ---------------------------------------------------------------------------
const isBusy = ref(false);
provideTypeaheadBusyIndicator(isBusy);
provideTrailingKeyDown(event => props.onKeyDown?.(event));
// Mirror the inline query for its handoff to the sheet.
const openingQuery = useOpeningQuery();
const query = ref(openingQuery ?? '');
// The first inline field and the first sheet share the same starting text.
provideOpeningQuery(() => query.value || undefined);

function createEntries(query: string, results: SearchableItem[]): SearchableItem[] {
  const trimmed = query.trim();
  if (!props.hasCreate || trimmed === '') return [];
  const alreadyExists =
    selectedIds.value.has(trimmed) ||
    selectedLabels.value.has(trimmed.toLowerCase()) ||
    results.some(item => item.label.toLowerCase() === trimmed.toLowerCase());
  if (alreadyExists) return [];
  return [
    {
      id: `${CREATABLE_ID_PREFIX}${trimmed}`,
      label: t('@astryx.tokenizer.create', {value: trimmed}),
      auxiliaryData: {__createdValue: trimmed},
    },
  ];
}

provideCommittedChoices(computed(() => ({
  key: selectedIdKey.value,
  ids: selectedIds.value,
  isAtLimit: isAtMax.value,
  initialQuery: () => query.value,
})));

const filteredSource = computed<SearchSource>(() => {
  const source = props.searchSource;
  const filter = (list: SearchableItem[]) => list.filter(item => !selectedIds.value.has(item.id));
  return {
    search: async (query: string, context?: SearchContext) => {
      const results = await source.search(query, context && {
        update: items => context.update(filter(items)),
      });
      return filter(results);
    },
    bootstrap: async () => filter(await source.bootstrap()),
    cancel: source.cancel ? () => source.cancel?.() : undefined,
  };
});

const resolvedEmptySearchText = computed<TokenizerContent>(
  () => props.emptySearchText as TokenizerContent,
);

/**
 * `props.renderItem`（`(item: T) => …`）适配到内部 BaseTypeahead 的
 * `SearchableItem` 签名：内部列表条目始终是 `searchSource` 产出的 `T`，
 * 由调用方类型关系保证；运行时不做任何转换。
 */
const typeaheadRenderItem = computed(() =>
  props.renderItem == null
    ? undefined
    : (props.renderItem as unknown as (item: SearchableItem) => TypeaheadContent),
);

// ---------------------------------------------------------------------------
// 尾部队列
// ---------------------------------------------------------------------------
const spinnerBoxStyle: CSSProperties = {
  width: 'var(--_spinner-box-size, 14px)',
  height: 'var(--_spinner-box-size, 14px)',
};

const endContentText = computed(() => {
  const content = props.endContent;
  return typeof content === 'string' || typeof content === 'number'
    ? content
    : null;
});

const hasClearButton = computed(
  () => props.hasClear && !isDisabled.value && items.value.some(canRemoveItem),
);
const clearLabel = computed(() => t('@astryx.tokenizer.clearAll'));

const showStatusIcon = computed(() => statusIcon.value != null);

const hasEndContent = computed(
  () =>
    slots['end-content'] != null ||
    isRenderable(props.endContent),
);
const hasStaticEndLane = computed(
  () => hasEndContent.value || hasClearButton.value || showStatusIcon.value,
);
const hasBusySlot = computed(
  () => items.value.length > 0 && !isDisabled.value && !isAtMax.value,
);
const rendersEndLane = computed(
  () => isBusy.value || hasBusySlot.value || hasStaticEndLane.value,
);

// ---------------------------------------------------------------------------
// 包装层类名（官方 stylex.props(...) 的 Vue 类名映射）
// ---------------------------------------------------------------------------
const wrapperClasses = computed(() => {
  const classes: string[] = [
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
  ];
  if (isInGroupRow.value) classes.push(groupStyles.inGroup, 'astryx-tokenizer__group-wrapper');
  if (items.value.length > 0) classes.push('astryx-tokenizer--with-tokens');
  if (isTruncated.value && !isLayerMode.value) {
    classes.push('astryx-tokenizer--truncated', `astryx-tokenizer--height-${size.value}`);
  } else {
    classes.push(`astryx-tokenizer--size-${size.value}`);
  }
  if (isAtMax.value || (isTruncated.value && !isLayerMode.value)) classes.push('astryx-tokenizer--at-max');
  else if (isInGroupRow.value) classes.push('astryx-tokenizer--group-input');
  else if (items.value.length > 0) classes.push('astryx-tokenizer--input-compact');
  else classes.push('astryx-tokenizer--empty');
  if (isDisabled.value) {
    classes.push(inputWrapperStyles.disabled, inputDisabledFocusStyles.nestedRing);
  }
  const status = localStatus.value;
  if (status != null) {
    classes.push(inputStatusBorderStyles[status.type]);
    if (!isDisabled.value) {
      classes.push(inputStatusHoverShadowStyles[status.type]);
    }
    classes.push(inputStatusFocusWithinStyles[status.type]);
  }
  return cx(...classes, props.controlClassName);
});

const overflowPlaceholderClasses = computed(() => cx(
  wrapperClasses.value,
  'astryx-tokenizer__overflow-placeholder',
  `astryx-tokenizer--height-${size.value}`,
  isTruncated.value && 'astryx-tokenizer--truncated',
  isDisabled.value && inputDisabledFocusStyles.selfRing,
));

const controlStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

// ---------------------------------------------------------------------------
// BaseTypeahead 交互
// ---------------------------------------------------------------------------
type BaseExposed = BaseTypeaheadHandle & {
  el?: HTMLInputElement | null;
  isOpen?: () => boolean;
};
const baseRef = ref<BaseExposed | null>(null);
const inputEl = computed<HTMLInputElement | null>(() => baseRef.value?.el ?? null);

// The focus boundary checks the same menu id as the combobox, including
// before its first open and after switching overflow presentations.
const generatedMenuId = useId();
const resolvedMenu = computed(() => ({
  ...(props.menu ?? {role: 'listbox' as const}),
  id: props.menu?.id ?? generatedMenuId,
}));

function handleBaseChange(selection: TypeaheadValue): void {
  if (selection == null || typeof selection === 'string' || isDisabled.value) return;
  const item = selection;
  const {id} = item;
  const isCreated = id.startsWith(CREATABLE_ID_PREFIX);
  if (isCreated) {
    const createdValue = id.slice(CREATABLE_ID_PREFIX.length);
    if (
      isAtMax.value ||
      selectedIds.value.has(createdValue) ||
      selectedLabels.value.has(createdValue.toLowerCase())
    ) {
      return;
    }
    const created = {id: createdValue, label: createdValue};
    commit([...items.value, created], {
      item: created as never,
      type: 'create',
    } as never);
    announce(t('@astryx.tokenizer.tokenAdded', {label: createdValue}));
  } else {
    handleAdd(item);
  }
}

function handleAdd(item: SearchableItem): boolean {
  if (isDisabled.value || isAtMax.value) return false;
  if (selectedIds.value.has(item.id)) return false;
  commit([...items.value, item], {item, type: 'add'} as never);
  announce(t('@astryx.tokenizer.tokenAdded', {label: item.label}));
  return true;
}

function handleRemove(item: SearchableItem, options?: {silent?: boolean}): boolean {
  if (isDisabled.value || !canRemoveItem(item)) return false;
  commit(
    items.value.filter(current => current.id !== item.id),
    {item, type: 'remove'} as never,
  );
  if (!options?.silent) announce(t('@astryx.tokenizer.tokenRemoved', {label: item.label}));
  const el = inputEl.value;
  if (!options?.silent && el) {
    const pressed = wasTouchKeyboardDown() ? lastTokenPress?.removeControl : null;
    const token = pressed?.closest('.astryx-tokenizer__token') ?? pressed;
    if (token == null || token.contains(token.ownerDocument.activeElement)) el.focus();
  }
  return true;
}

// 官方：`onClick={e => { e.stopPropagation(); handleClearAll(); }}` —— 点击不
// 穿透到字段盒（避免触发聚焦/打开行为）。
function handleClearAllClick(event: MouseEvent): void {
  event.stopPropagation();
  handleClearAll();
}

function handleClearAll(): void {
  const removable = items.value.filter(canRemoveItem);
  if (isDisabled.value || removable.length === 0) return;
  const lastRemoved = removable[removable.length - 1] as SearchableItem;
  commit(
    items.value.filter(item => !canRemoveItem(item)),
    {item: lastRemoved, type: 'remove'} as never,
  );
  announce(clearAllMessage?.value ?? t('@astryx.tokenizer.allRemoved'));
  inputEl.value?.focus();
}

function handleInputKeyDown(event: KeyboardEvent): void {
  const target = event.target as HTMLInputElement | null;
  if (
    event.key === 'Backspace' &&
    target != null &&
    target.value === '' &&
    items.value.length > 0
  ) {
    event.preventDefault();
    handleRemove(items.value[items.value.length - 1] as SearchableItem);
    return;
  }
  // Vue adaptation recorded in docs/parity/Tokenizer.md: Enter can commit the
  // typed value immediately, before the debounced search has produced the
  // synthetic Create row. A highlighted row still wins through BaseTypeahead's
  // normal Enter handling.
  if (
    event.key === 'Enter' &&
    props.hasCreate &&
    target != null &&
    !isDisabled.value &&
    !isAtMax.value &&
    target.getAttribute('aria-activedescendant') == null
  ) {
    const trimmed = target.value.trim();
    const entry = createEntries(trimmed, [])[0];
    if (entry != null) {
      event.preventDefault();
      handleBaseChange(entry);
      baseRef.value?.clearQueryForSelection?.();
    }
  }
}

function handleWrapperKeyDown(event: KeyboardEvent): void {
  endTokenPress();
  if (event.target === inputEl.value) return;
  props.onKeyDown?.(event);
}

let lastTokenPress: {isFinger: boolean; inputHadFocus: boolean; removeControl: Element | null} | null = null;

function wasTouchKeyboardDown(): boolean {
  return lastTokenPress?.isFinger === true && !lastTokenPress.inputHadFocus && modality.readModality() === 'pointer';
}

function handlePointerDown(event: PointerEvent): void {
  const input = inputEl.value;
  lastTokenPress = {
    isFinger: event.pointerType === 'touch',
    inputHadFocus: input != null && input.ownerDocument.activeElement === input,
    removeControl: isElement(event.target) ? event.target.closest('[data-astryx-token-remove]') : null,
  };
}

function handleMouseDown(event: MouseEvent): void {
  if (wasTouchKeyboardDown() && isElement(event.target) &&
      event.target.closest('[data-astryx-token-remove]')) {
    event.preventDefault();
  }
}

function endTokenPress(): void {
  lastTokenPress = null;
}

function finishTokenPressAfterClick(): void {
  const press = lastTokenPress;
  if (!press) return;
  // The remove handler still needs the press even if it stops click bubbling.
  setTimeout(() => {
    if (lastTokenPress === press) endTokenPress();
  }, 0);
}

function isWithinTokenizer(target: EventTarget | null): boolean {
  if (!(target instanceof Node)) return false;
  if (wrapperEl.value?.contains(target)) return true;
  const placeholder = overflowPlaceholder.value;
  if (!placeholder) return false;
  const document = placeholder.ownerDocument;
  return placeholder.contains(target) ||
    document.getElementById(overflowLayerId)?.contains(target) === true ||
    (resolvedMenu.value.id != null && document.getElementById(resolvedMenu.value.id)?.contains(target) === true);
}

function focusExpandedInput(): void {
  if (!pendingOverflowFocus || !isOverflowOpen.value) return;
  const input = inputEl.value;
  if (input == null) return;
  input.focus({preventScroll: true});
  if (input.ownerDocument.activeElement !== input) return;
  pendingOverflowFocus = false;
  if (pendingOverflowMenu) {
    pendingOverflowMenu = false;
    baseRef.value?.open();
  }
}

function expandOverflow(): void {
  if (isDisabled.value) return;
  pendingOverflowFocus = true;
  if (isOverflowOpen.value) focusExpandedInput();
  else isOverflowOpen.value = true;
}

function handleOverflowPlaceholderFocus(event: FocusEvent): void {
  handleFocusIn(event);
  if (event.target === event.currentTarget && !restoringOverflowFocus) expandOverflow();
}

function handleOverflowPlaceholderClick(event: MouseEvent): void {
  const placeholder = overflowPlaceholder.value;
  if (event.defaultPrevented || (placeholder && isElement(event.target) &&
    hasInteractiveAncestor(event.target, placeholder))) return;
  expandOverflow();
}

function handleOverflowPlaceholderKeyDown(event: KeyboardEvent): void {
  props.onKeyDown?.(event);
  if (event.defaultPrevented || event.isComposing || event.target !== event.currentTarget ||
    (event.key !== 'Enter' && event.key !== ' ') || isDisabled.value) return;
  event.preventDefault();
  expandOverflow();
}

function handleLayerLabelClick(event: MouseEvent): void {
  if (!isLayerMode.value || isSheetPresentation.value || !isElement(event.target)) return;
  const label = event.target.closest('label');
  if (label?.htmlFor === inputId.value && !event.defaultPrevented) focusOverflowField();
}

function focusOverflowField(): void {
  const placeholder = overflowPlaceholder.value;
  if (isOverflowOpen.value || placeholder?.ownerDocument.activeElement === placeholder) {
    expandOverflow();
  } else {
    placeholder?.focus();
  }
}

function handleOverflowOpenChange(open: boolean): void {
  if (open) return;
  pendingOverflowFocus = false;
  pendingOverflowMenu = false;
  isOverflowOpen.value = false;
}

function restoreOverflowPlaceholder(): void {
  restoringOverflowFocus = true;
  try {
    overflowPlaceholder.value?.focus({preventScroll: true});
  } finally {
    restoringOverflowFocus = false;
  }
}

function handleOverflowDismiss(reason: LayerDismissReason): void {
  if (reason === 'escape') {
    restoreOverflowPlaceholder();
    return;
  }
  const active = overflowPlaceholder.value?.ownerDocument.activeElement;
  if (active instanceof HTMLElement && wrapperEl.value?.contains(active)) active.blur();
}

function handleWrapperClick(event: MouseEvent): void {
  if (isDisabled.value || event.defaultPrevented) return;
  const target = event.target;
  const wrapper = wrapperEl.value;
  if (target !== inputEl.value && wrapper && isElement(target) && hasInteractiveAncestor(target, wrapper)) return;
  inputEl.value?.focus();
}

function handleFocusIn(event: FocusEvent): void {
  const target = event.target as Node | null;
  if (!isWithinTokenizer(target)) return;
  const alreadyFocused = isLayerMode.value ? hasReportedFocus.value : isFocusedWithin.value;
  const wasOutside = !alreadyFocused && !isWithinTokenizer(event.relatedTarget);
  isFocusedWithin.value = true;
  // 呈现切换自己移动的焦点（官方 handOffFocusRef）：不向外上报一次进入。
  if (isHandingOffFocus.value) return;
  // BottomSheet 关闭后把焦点还给 trigger：这是「sheet 已完成退出」的信号，
  // 释放 presentation latch；焦点本就在字段内，不重复上报 onFocus。
  if (
    isSheetPresentation.value &&
    !isSheetOpen.value &&
    isSheetPresented.value &&
    target === triggerEl.value
  ) {
    isSheetPresented.value = false;
    if (hasReportedFocus.value) return;
  }
  if (wasOutside) {
    hasReportedFocus.value = true;
    props.onFocus?.(event);
  }
  if (!isSheetPresentation.value && (!isLayerMode.value || wasOutside) && isElement(target) &&
      target.closest('[data-astryx-token-remove]') && !lastTokenPress?.removeControl && !wasTouchKeyboardDown()) {
    inputEl.value?.focus();
  }
}

function handleFocusOut(event: FocusEvent): void {
  // Moving between the placeholder and its overlay keeps the same field focused.
  if (isSheetOpen.value || isWithinTokenizer(event.relatedTarget)) return;
  isFocusedWithin.value = false;
  const wasReported = hasReportedFocus.value;
  hasReportedFocus.value = false;
  handleOverflowOpenChange(false);
  if (wasReported || !isLayerMode.value) props.onBlur?.(event);
}

function handlePaste(event: ClipboardEvent): void {
  if (!isDisabled.value && props.hasCreate) {
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (PASTE_SEPARATORS.test(text)) {
      const parts = text
        .split(PASTE_SEPARATORS)
        .map(part => part.trim())
        .filter(Boolean);
      if (parts.length > 1) {
        event.preventDefault();
        const next = [...items.value];
        const created: SearchableItem[] = [];
        for (const part of parts) {
          if (props.maxEntries != null && next.length >= props.maxEntries) break;
          if (next.some(item => item.label.toLowerCase() === part.toLowerCase())) {
            continue;
          }
          const item = {id: part, label: part};
          next.push(item);
          created.push(item);
        }
        if (created.length > 0) {
          commit(next, {
            item: created[created.length - 1] as SearchableItem,
            type: 'create',
          } as never);
          announce(t('@astryx.tokenizer.tokenAdded', {label: created[created.length - 1]!.label}));
          inputEl.value?.focus();
        }
        callerOnPaste.value?.(event);
        return;
      }
    }
  }
  callerOnPaste.value?.(event);
}

function handleChangeQuery(nextQuery: string): void {
  query.value = nextQuery;
  emit('changeQuery', nextQuery);
}

function handleOpenChange(isOpen: boolean): void {
  emit('openChange', isOpen);
}

// ---------------------------------------------------------------------------
// 播报 / 溢出文案 / 内容判定
// ---------------------------------------------------------------------------
const announce = useAnnounce();

function overflowLabel(count: number): string {
  return t('@astryx.tokenizer.overflowCount', {count});
}

function isRenderable(value: unknown): boolean {
  return value != null && typeof value !== 'boolean' && value !== '';
}

function isComponentContent(
  value: TokenizerContent,
): value is Component | VNode {
  return typeof value === 'object' && value !== null;
}

// ---------------------------------------------------------------------------
// 呈现方式：popover / bottom-sheet / adaptive（useAdaptivePresentation）
// ---------------------------------------------------------------------------
const resolvedPresentation = useAdaptivePresentation(
  () => props.presentation as 'popover' | 'bottom-sheet' | 'adaptive',
);
const isSheetOpen = ref(false);
// 与官方一致：关闭后 sheet 仍挂载到退出结束（焦点回到 trigger），避免
// adaptive 在会话中解析翻转时把 sheet 与它要归还焦点的 trigger 同帧卸载。
const isSheetPresented = ref(false);
const sheetInitialQuery = ref(openingQuery ?? '');
const triggerEl = shallowRef<HTMLButtonElement | null>(null);
const triggerTokensId = useId();
const tokenElementId = (id: string) => `${triggerTokensId}-${encodeURIComponent(id)}`;
const isSheetPresentation = computed(
  () =>
    isSheetOpen.value ||
    isSheetPresented.value ||
    resolvedPresentation.value === 'bottom-sheet',
);
const triggerFinalFocusRef = computed(() => ({current: triggerEl.value}));
const hasSheetEndLane = computed(
  () => hasEndContent.value || showStatusIcon.value,
);
const triggerDescribedBy = computed(() => {
  const parts = [
    inputDescribedBy.value,
    items.value.length > 0 ? triggerTokensId : null,
    ...items.value.map(item => tokenElementId(item.id)),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : undefined;
});

const sheetFieldClasses = computed(() => {
  const classes: string[] = [
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
    'astryx-tokenizer__sheet-field',
    `astryx-tokenizer--size-${size.value}`,
  ];
  if (inputGroup.value) classes.push(groupStyles.inGroup);
  if (items.value.length > 0) classes.push('astryx-tokenizer--with-tokens');
  if (isDisabled.value) {
    classes.push(
      inputWrapperStyles.disabled,
      'astryx-tokenizer__sheet-field--disabled',
    );
  }
  const status = localStatus.value;
  if (status != null) {
    classes.push(inputStatusBorderStyles[status.type]);
    if (!isDisabled.value) {
      classes.push(inputStatusHoverShadowStyles[status.type]);
    }
    classes.push(inputStatusFocusWithinStyles[status.type]);
  }
  return cx(...classes, props.controlClassName);
});

// 呈现切换自己移动焦点：由 detaching/attaching 控制交接（官方 INV6）。
const isHandingOffFocus = ref(false);
const hasReportedFocus = ref(false);
let pendingHandoffFocus = false;

function openSheet(): void {
  if (isDisabled.value) return;
  // flow 关闭时把焦点还给「打开时活跃的元素」：先确保它就是 trigger，
  // 即使触点是 token。
  triggerEl.value?.focus({preventScroll: true});
  sheetInitialQuery.value = query.value;
  isSheetPresented.value = true;
  isSheetOpen.value = true;
}

function handleSheetOpenChange(next: boolean): void {
  isSheetOpen.value = next;
  if (!next && resolvedPresentation.value === 'popover') {
    // 解析已翻到 popover：退出结束后释放 latch，让 combobox 呈现挂载。
    void nextTick(() => {
      isSheetPresented.value = false;
    });
  }
}

function handleSheetQueryChange(next: string): void {
  query.value = next;
  emit('changeQuery', next);
}

function handleSheetCommit(
  next: SearchableItem[],
  change: TokenizerChange,
): void {
  if (isDisabled.value) return;
  commit(next, change);
}

function handleSheetTokenRemove(item: SearchableItem): void {
  if (handleRemove(item)) {
    triggerEl.value?.focus();
  }
}

/** 点击字段盒（token/空白/普通状态图标）等同于点击 trigger。 */
function handleSheetFieldClick(event: MouseEvent): void {
  const target = event.target;
  if (!isElement(target) || event.defaultPrevented) return;
  const wrapper = wrapperEl.value;
  if (triggerEl.value?.contains(target) || wrapper && hasInteractiveAncestor(target, wrapper)) return;
  if (target.closest('.astryx-tokenizer__end-section') && !target.closest('.astryx-input-status-icon')) return;
  openSheet();
}

function handleSheetTriggerKeyDown(event: KeyboardEvent): void {
  props.onKeyDown?.(event);
}

// 焦点交接：切换呈现时把焦点交给新呈现面的主控件（combobox input / trigger），
// 焦点绝不落到页面 body。
watch(
  isSheetPresentation,
  now => {
    pendingHandoffFocus = isFocusedWithin.value;
    if (now) handleOverflowOpenChange(false);
    if (!now && isSheetOpen.value) {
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
      else if (isLayerMode.value) focusOverflowField();
      else inputEl.value?.focus();
    } finally {
      isHandingOffFocus.value = false;
    }
    if (!now) isSheetPresented.value = false;
  },
  {flush: 'post'},
);

watch(isLayerMode, (usesLayer, previouslyUsedLayer) => {
  if (usesLayer === previouslyUsedLayer || isSheetPresentation.value) return;
  const active = wrapperEl.value?.ownerDocument.activeElement ??
    overflowPlaceholder.value?.ownerDocument.activeElement;
  const hadFocus = isWithinTokenizer(active ?? null);
  handleOverflowOpenChange(false);
  if (!hadFocus) return;
  void nextTick(() => {
    isHandingOffFocus.value = true;
    try {
      if (usesLayer) focusOverflowField();
      else inputEl.value?.focus();
    } finally {
      isHandingOffFocus.value = false;
    }
  });
}, {flush: 'pre'});

watch(isDisabled, disabled => {
  if (!disabled || !isOverflowOpen.value) return;
  const active = overflowPlaceholder.value?.ownerDocument.activeElement ?? null;
  const hadFocus = isWithinTokenizer(active);
  handleOverflowOpenChange(false);
  if (hadFocus) restoreOverflowPlaceholder();
});

// 字段在 flow 打开时被禁用：关闭 flow，不重新打开（官方 FR17 的最小等价）。
watch(
  () => props.isDisabled,
  disabled => {
    if (disabled && isSheetOpen.value) {
      isSheetOpen.value = false;
    }
  },
);

// sheet 呈现下没有表面的 props（官方 inertSheetProps 的开发期提示）。
useDevWarning(
  'Tokenizer',
  '`renderItem`, `hasClear`, `hasEntriesOnFocus`, `menuWidth`, `menu`, ' +
    '`onOpenChange`, `tokenOverflowBehavior` and `hasAutoFocus` have no surface ' +
    'in the bottom-sheet presentation and are not rendered there. Pass ' +
    '`presentation="popover"` to keep the inline field on every device.',
  () =>
    isSheetPresentation.value &&
    (props.renderItem != null ||
      props.hasClear ||
      props.hasEntriesOnFocus ||
      props.menuWidth != null ||
      props.menu != null ||
      props.onOpenChange != null ||
      (props.tokenOverflowBehavior != null &&
        props.tokenOverflowBehavior !== 'none') ||
      props.hasAutoFocus),
);

// ---------------------------------------------------------------------------
// 自动聚焦（BaseTypeahead 的 hasAutoFocus 未实现；这里在挂载后聚焦主控件）
// ---------------------------------------------------------------------------
onMounted(() => {
  if (!props.hasAutoFocus) return;
  if (isSheetPresentation.value) {
    triggerEl.value?.focus();
  } else if (isLayerMode.value) {
    focusOverflowField();
  } else {
    inputEl.value?.focus();
  }
});

// 输入区属性（含 aria 连线与粘贴扩展）
const inputAttrsWithAria = computed(() => ({
  ...inputRestAttrs.value,
  'aria-required': ariaRequired.value,
  'aria-invalid': ariaInvalid.value,
  onPaste: handlePaste,
}));

// ---------------------------------------------------------------------------
// 句柄（官方 handleRef）
// ---------------------------------------------------------------------------
const handle: TokenizerHandle = {
  focus: () => {
    if (!isSheetPresentation.value && isLayerMode.value) focusOverflowField();
    else (isSheetPresentation.value ? triggerEl.value : inputEl.value)?.focus();
  },
  blur: () => {
    if (isSheetPresentation.value) triggerEl.value?.blur();
    else {
      inputEl.value?.blur();
      overflowPlaceholder.value?.blur();
    }
  },
  open: () => {
    if (isSheetPresentation.value) return;
    if (isLayerMode.value && !isOverflowOpen.value) {
      if (isDisabled.value) return;
      pendingOverflowMenu = true;
      expandOverflow();
    } else {
      baseRef.value?.open();
    }
  },
  close: () => {
    pendingOverflowMenu = false;
    if (!isSheetPresentation.value) baseRef.value?.close();
  },
};

onMounted(() => {
  watch(() => props.handleRef, (target, _, cleanup) => {
    if (!target) return;
    const write = mergeRefs(target);
    write(handle);
    cleanup(() => write(null));
  }, {immediate: true, flush: 'post'});
});

defineExpose({
  ...handle,
  el: computed(() => isSheetPresentation.value ? triggerEl.value : inputEl.value),
  isOpen: () => baseRef.value?.isOpen?.() ?? false,
});

</script>

<style>
@layer astryx-base {
  /* ===== 官方 styles（src/Tokenizer/Tokenizer.tsx） ===== */
  .astryx-tokenizer {
    position: relative;
    flex-wrap: wrap;
    gap: var(--spacing-1);
    cursor: text;
    height: auto;
  }
  .astryx-tokenizer:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-tokenizer--with-tokens {
    padding-block: calc(var(--spacing-1) - 1px);
    padding-inline: calc(var(--spacing-1) - 1px);
    padding-inline-end: calc(calc(var(--spacing-1) - 1px) + var(--_tokenizer-end-lane-reserve, 0px));
    row-gap: calc(var(--spacing-1) - 1px);
  }

  .astryx-tokenizer__start-icon--with-tokens {
    margin-inline-start: calc(var(--spacing-2) - var(--spacing-1) + 1px);
    position: relative;
    z-index: 1;
  }

  .astryx-tokenizer__token {
    display: flex;
    flex-shrink: 0;
    max-width: 100%;
    position: relative;
    z-index: 1;
  }

  .astryx-tokenizer__status-icon-slot {
    display: contents;
  }

  .astryx-tokenizer__end-section {
    position: absolute;
    inset-inline-end: var(--spacing-2);
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex-shrink: 0;
    z-index: 1;
  }
  .astryx-tokenizer__end-section--sm {
    top: calc(var(--size-element-sm) / 2 - 1px);
    transform: translateY(-50%);
  }
  .astryx-tokenizer__end-section--md {
    top: calc(var(--size-element-md) / 2 - 1px);
    transform: translateY(-50%);
  }
  .astryx-tokenizer__end-section--lg {
    top: calc(var(--size-element-lg) / 2 - 1px);
    transform: translateY(-50%);
  }

  .astryx-tokenizer__idle-spinner {
    visibility: hidden;
    content-visibility: hidden;
  }

  /* 官方 inputAtMax：达到上限或折叠时输入框隐藏但仍占位。 */
  .astryx-tokenizer--at-max .astryx-base-typeahead__input {
    width: 0;
    min-width: 0;
    flex: 0 0 0;
    padding: 0;
    opacity: 0;
    position: absolute;
  }

  /* 官方 inputCompact：有 token 时的输入框。 */
  .astryx-tokenizer--input-compact .astryx-base-typeahead__input {
    position: relative;
    box-sizing: border-box;
    z-index: 0;
    min-width: 40px;
    flex: 1 1 40px;
    width: 0;
    margin-inline-start: 0;
    margin-inline-end: 0;
    padding-inline-start: calc(var(--spacing-2) - var(--spacing-1) + 1px);
    padding-inline-end: 0;
  }
  .astryx-tokenizer--input-compact
    .astryx-base-typeahead__input:placeholder-shown:is(:not(:focus), :read-only) {
    min-width: 0;
    flex: 1 1 0px;
    margin-inline-start: calc(-1 * var(--spacing-1));
    padding-inline-start: 0;
  }
  .astryx-tokenizer--input-compact
    .astryx-base-typeahead__input:placeholder-shown:focus:not(:read-only) {
    min-width: calc(calc(var(--spacing-2) - var(--spacing-1) + 1px) + 2px);
    margin-inline-end: calc(-1 * 2px);
  }

  /* 官方 laneReserve：空输入且尾部有队列时，文本让出队列宽度。 */
  .astryx-tokenizer--empty .astryx-base-typeahead__input {
    padding-inline-end: var(--_tokenizer-end-lane-reserve, 0px);
  }

  .astryx-tokenizer--truncated {
    flex-wrap: nowrap;
    overflow: hidden;
  }

  /* Grouped Tokenizer keeps its tokens and input on a shared scroll track. */
  .astryx-tokenizer__group-wrapper {
    flex-wrap: nowrap;
  }
  .astryx-tokenizer__group-track {
    display: flex;
    align-items: center;
    align-self: stretch;
    flex: 1 1 0;
    min-width: 0;
    overflow: var(--astryx-scroll-overflow-x) var(--astryx-scroll-overflow-y);
    margin: calc(-1 * calc(var(--spacing-1) - 1px));
    padding: calc(var(--spacing-1) - 1px);
    scrollbar-width: none;
    scroll-padding-inline: calc(calc(var(--spacing-1) - 1px) + var(--spacing-6));
    --_scroll-fade-inset: calc(var(--spacing-1) - 1px);
    --_scroll-fade-length: var(--spacing-6);
  }
  @media (forced-colors: active) {
    .astryx-tokenizer__group-track {
      scrollbar-width: thin;
    }
  }
  .astryx-tokenizer__group-track-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex: none;
    min-width: 100%;
  }
  .astryx-tokenizer__group-track-content--truncated {
    width: 100%;
  }
  .astryx-tokenizer--group-input input {
    min-width: 40px;
    flex: 1 1 40px;
    width: 0;
    padding-inline-start: calc(var(--spacing-2) - var(--spacing-1) + 1px);
  }
  .astryx-tokenizer__group-end-section {
    position: static;
    transform: none;
    margin-inline-start: calc(var(--spacing-1) - 1px);
  }
  .astryx-tokenizer__group-end-section--with-tokens {
    margin-inline-end: calc(var(--spacing-2) - calc(var(--spacing-1) - 1px));
  }

  .astryx-tokenizer__overflow-placeholder {
    width: 100%;
  }

  .astryx-tokenizer__layer-popover {
    inset: auto;
    width: anchor-size(width);
    margin: 0;
  }

  .astryx-tokenizer__overflow-text {
    flex-shrink: 0;
    white-space: nowrap;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    padding-inline: var(--spacing-1);
  }

  /* 官方尺寸：未折叠时 min-height；折叠时固定 height。 */
  .astryx-tokenizer--size-sm {
    min-height: var(--size-element-sm);
  }
  .astryx-tokenizer--size-md {
    min-height: var(--size-element-md);
  }
  .astryx-tokenizer--size-lg {
    min-height: var(--size-element-lg);
  }
  .astryx-tokenizer--height-sm {
    height: var(--size-element-sm);
  }
  .astryx-tokenizer--height-md {
    height: var(--size-element-md);
  }
  .astryx-tokenizer--height-lg {
    height: var(--size-element-lg);
  }

  /* ===== 官方 styles（src/Tokenizer/TokenizerBottomSheet.tsx，已接入呈现） =====
     这些声明与官方 spec 逐条一致；由 TokenizerBottomSheet.vue 消费。 */
  .astryx-tokenizer__sheet-field {
    width: 100%;
    cursor: pointer;
  }
  .astryx-tokenizer__sheet-field:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-tokenizer__sheet-field--disabled {
    cursor: default;
    border-color: var(--color-border-control);
  }
  @media (forced-colors: active) {
    .astryx-tokenizer__sheet-field--disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
  .astryx-tokenizer__sheet-trigger {
    appearance: none;
    flex-grow: 1;
    align-self: stretch;
    display: flex;
    align-items: center;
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
    text-align: start;
    cursor: pointer;
    outline: none;
  }
  .astryx-tokenizer__sheet-trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-tokenizer__sheet-trigger--with-tokens {
    position: absolute;
    inset: 0;
  }
  .astryx-tokenizer__sheet-trigger--empty {
    padding-inline-end: var(--_tokenizer-end-lane-reserve, 0px);
  }
  .astryx-tokenizer__sheet-placeholder {
    color: var(--color-text-secondary);
    padding-inline: var(--spacing-1);
  }
  .astryx-tokenizer__sheet-placeholder--disabled {
    color: var(--color-text-secondary);
  }
  @media (forced-colors: active) {
    .astryx-tokenizer__sheet-placeholder--disabled {
      color: GrayText;
    }
  }
  .astryx-tokenizer__sheet-token--disabled {
    color: var(--color-text-primary);
  }
  @media (forced-colors: active) {
    /* Override Token's own .astryx-token[data-color] declaration. */
    .astryx-tokenizer__sheet-field .astryx-token.astryx-tokenizer__sheet-token--disabled {
      color: GrayText;
    }
  }
  .astryx-tokenizer__sheet-body {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    padding-inline: var(--spacing-3);
    padding-top: var(--spacing-2);
    padding-bottom: var(--spacing-3);
  }
  .astryx-tokenizer__sheet-search-row {
    padding-bottom: var(--spacing-2);
  }
  .astryx-tokenizer__sheet-search-field {
    min-height: var(--size-element-lg);
    padding-block: var(--spacing-1);
  }
  .astryx-tokenizer__sheet-list {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    overflow-y: auto;
    min-height: 0;
  }
  .astryx-tokenizer__sheet-rows {
    display: flex;
    flex-direction: column;
  }
  .astryx-tokenizer__sheet-row-item {
    display: contents;
  }
  .astryx-tokenizer__sheet-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    width: 100%;
    min-height: 44px;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-1);
    border-width: 0;
    border-radius: var(--radius-element);
    background-color: transparent;
    color: var(--color-text-primary);
    font-family: inherit;
    text-align: start;
    cursor: pointer;
  }
  .astryx-tokenizer__sheet-row:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-tokenizer__sheet-row--disabled {
    color: var(--color-text-primary);
  }
  @media (forced-colors: active) {
    .astryx-tokenizer__sheet-row--disabled {
      color: GrayText;
    }
  }
  .astryx-tokenizer__sheet-row-label {
    flex-grow: 1;
    min-width: 0;
  }
  .astryx-tokenizer__sheet-indicator--disabled {
    border-color: var(--color-border);
  }
  @media (forced-colors: active) {
    .astryx-tokenizer__sheet-indicator--disabled {
      border-color: GrayText;
    }
  }
  .astryx-tokenizer__sheet-create-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    min-height: 44px;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-1);
  }
  .astryx-tokenizer__sheet-create-label {
    flex-grow: 1;
    min-width: 0;
  }
  .astryx-tokenizer__sheet-footer {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-top: var(--spacing-3);
    margin-top: auto;
  }
  .astryx-tokenizer__sheet-footer-action {
    flex-grow: 1;
    flex-basis: 0;
  }
  .astryx-tokenizer__sheet-empty-host {
    display: contents;
  }
  .astryx-tokenizer__sheet-empty {
    flex-grow: 1;
  }
  .astryx-tokenizer__sheet-pending {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding-block: var(--spacing-2);
  }
}
</style>
