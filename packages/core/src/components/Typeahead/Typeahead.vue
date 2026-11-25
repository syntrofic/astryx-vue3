<template>
  <!--
    官方 Typeahead DOM（SSR 关闭态，逐节点对齐）：
    <div class="astryx-field">
      <label id=fieldLabelId for=inputId class="astryx-field-label">Label</label>
      <div>（Field 输入/状态包装层）
        <div class="astryx-typeahead" data-size [data-status]>
          <VisuallyHidden v-if="inputGroup" :id="ids.inputLabelId">{{ label }}</VisuallyHidden>
      <div class="astryx-typeahead__content-lane">
            [token 隐藏标签 + token]
            <input role=combobox … />
            <template>（BaseTypeahead 的 Layer 惰性哨兵）
          </div>
          [<div class="astryx-typeahead__end-lane">清除按钮 / 状态图标</div>]
        </div>
      </div>
    </div>
  -->
  <component :is="inputGroup ? GroupSurface : Field"
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    :input-i-d="ids.inputId"
    :label-i-d="ids.fieldLabelId"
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
      ref="wrapperEl"
      v-bind="{...themeProps('typeahead', {size, status: status?.type ?? null}),
        ...(inputGroup ? inputGroupItemProps : {})}"
      :class="rootClasses"
      :style="controlStyle"
      @keydown="handleWrapperKeyDown">
      <RenderContent v-if="leadingIcon != null" :content="leadingIcon" />
      <VisuallyHidden v-if="inputGroup" :id="ids.inputLabelId">{{ label }}</VisuallyHidden>
      <div class="astryx-typeahead__content-lane">
        <template v-if="showToken">
          <span :id="ids.tokenValueId" hidden>{{ valueLabel }}</span>
          <span
            data-astryx-pressable=""
            class="astryx-token astryx-typeahead__token"
            data-color="default"
            :data-size="size">
            <button
              ref="tokenButtonEl"
              type="button"
              class="astryx-typeahead__token-button"
              :aria-labelledby="tokenLabelledBy()"
              :aria-describedby="describedBy()"
              :aria-disabled="isDisabled || undefined"
              data-astryx-focus-owner=""
              @click="beginEdit"
              @keydown="handleTokenKeyDown">
              <span>{{ valueLabel }}</span>
            </button>
          </span>
        </template>
        <BaseTypeahead
          :ref="setBaseRef"
          :search-source="searchSource"
          v-bind="inputAttrs()"
          :data-testid="getDataTestId(props)"
          :value="value"
          :placeholder="showToken ? undefined : placeholder"
          :size="size"
          :is-disabled="isDisabled"
          :is-focusable-disabled="isDisabled"
          :has-auto-focus="hasAutoFocus"
          :has-entries-on-focus="hasEntriesOnFocus"
          :min-query-length="minQueryLength"
          :debounce-ms="debounceMs"
          :max-menu-items="maxMenuItems"
          :empty-search-text="emptySearchText"
          :render-item="renderItem"
          :input-id="ids.inputId"
          :input-tab-index="showToken ? -1 : undefined"
          :aria-hidden="showToken || undefined"
          :on-key-down="handleInputKeyDown"
          :aria-labelled-by="labelledBy()"
          :aria-described-by="describedBy()"
          :aria-invalid="status?.type === 'error' ? 'true' : callerAriaInvalid()"
          :aria-required="isEffectivelyRequired ? 'true' : callerAriaRequired()"
          :menu="resolvedMenu"
          :menu-width="menuWidth"
          :anchor-ref="wrapperAnchorRef"
          :handle-ref="handleRef"
          @change="handleChange"
          @change-query="handleChangeQuery"
          @open-change="handleOpenChange" />
      </div>
      <div
        v-if="isBusy || showClear || statusIcon != null"
        class="astryx-typeahead__end-lane">
        <Spinner v-if="isBusy" size="sm" role="img" :aria-label="t('@astryx.typeahead.loading')" />
        <Button
          v-if="showClear"
          class="astryx-typeahead__clear"
          :label="t('@astryx.typeahead.clearSelection')"
          is-icon-only
          variant="ghost"
          size="sm"
          @click="handleClear">
          <template #icon><Icon icon="close" size="sm" color="secondary" /></template>
        </Button>
        <RenderContent v-if="statusIcon" :content="statusIcon" />
      </div>
    </div>
    <Tooltip v-if="showsDisabledMessage"
      :id="ids.disabledMessageId"
      :anchor="wrapperEl"
      :content="disabledMessage"
      placement="above"
      focus-trigger="always" />
  </component>
</template>

<script setup lang="ts" generic="T extends SearchableItem">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Typeahead/Typeahead.tsx（918 行）

/**
 * @file Typeahead.vue
 * @input props: label / searchSource / value / placeholder / size / status /
 *   statusVariant / hasClear / 搜索配置（minQueryLength/debounceMs/maxMenuItems/
 *   hasEntriesOnFocus/hasAutoFocus）/ renderItem / onOpenChange / 等
 * @output 带 Field 外壳的 typeahead：`.astryx-typeahead`（data-size/data-status）
 *   + 内容 lane（token + 输入框 + 结果菜单）+ 尾部 lane（清除按钮 / 状态图标）。
 * @position Typeahead 家族入口；内核在 BaseTypeahead.vue。
 *
 * 官方行为：值以 token 显示（输入框 tabindex=-1 成为 overlay），清除按钮、状态
 * 图标、Field 壳、搜索/选择回调都对齐官方；细节 TEMP-PENDING 见 README。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {useSize} from '../SizeContext';
import { computed, defineComponent, inject, nextTick, toValue, onMounted, type VNodeChild, ref, useId, useAttrs } from 'vue';
import {themeProps, toStyle} from '../../utils';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Typeahead/Typeahead.generated';
import {groupStyles, inputGroupItemProps, useInputGroupContext, InputGroupInternalContext} from '../InputGroup';
import {VisuallyHidden} from '../VisuallyHidden';
import { Button } from '../Button';
import {
  Field,
  inputDisabledFocusStyles,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
  useFieldInputStyling,
  useResolvedOptionality,
} from '../Field';
import {Icon, renderIconSlot} from '../Icon';
import {Tooltip} from '../Tooltip';
import {Spinner} from '../Spinner';
import {provideTypeaheadBusyIndicator} from './busyIndicatorLane';
import {provideBaseTypeaheadFocus} from './BaseTypeaheadFocusContext';
import {useAnnounce} from '../../composables';
import {useInputStatusIcon} from '../../composables/useInputStatusIcon';
import {isImeKeyEvent} from '../../composables/platform';
import BaseTypeahead from './BaseTypeahead.vue';
import type {
  BaseTypeaheadHandle,
  SearchableItem,
  TypeaheadProps,
  TypeaheadValue,
} from './Typeahead.types';

defineOptions({name: 'AstryxTypeahead', inheritAttrs: false});

const props = withDefaults(defineProps<TypeaheadProps<T>>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  hasClear: true,
  hasAutoFocus: false,
  hasEntriesOnFocus: false,
  minQueryLength: 1,
  debounceMs: 150,
  maxMenuItems: 10,
  statusVariant: 'attached',
  value: undefined,
  placeholder: undefined,
  renderItem: undefined,
  onChange: undefined,
  onChangeQuery: undefined,
  onOpenChange: undefined,
  emptySearchText: undefined,
  disabledMessage: undefined,
  startIcon: undefined,
 });

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  (e: 'change', value: TypeaheadValue<T>): void;
  (e: 'update:value', value: TypeaheadValue<T>): void;
  (e: 'changeQuery', query: string): void;
  (e: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs() as Record<string, unknown>;
const inputGroup = useInputGroupContext();
const inputGroupState = inject(InputGroupInternalContext, null);
const isDisabled = computed(() => props.isDisabled || !!toValue(inputGroupState)?.isDisabled);
const controlStyle = computed(() => toStyle(props.controlXstyle, props.controlStyle));
registerEnglishFallback(english);
const t = useComponentTranslator();
const announce = useAnnounce();
const isBusy = ref(false);
provideTypeaheadBusyIndicator(isBusy);
const GroupSurface = defineComponent({
  inheritAttrs: false,
  setup: (_, {slots}) => () => slots.default?.(),
});

// ---- ids（React 同形；Typeahead 的 id 顺序：input/inputLabel/fieldLabel/
//          tokenValue/description/statusMessage；listbox id 来自子组件）
const base = useId();
const root = /^v-(\d+)$/.exec(base)?.[1] ?? base.replace(/^v-/, '');
const make = (suffix: string) => `_R_${root}${suffix}_`;
const ids = {
  get inputId() { return (attrs.id as string | undefined) ?? make(''); },
  inputLabelId: make('H1'),
  fieldLabelId: make('H2'),
  tokenValueId: make('H3'),
  descriptionId: make('H4'),
  statusMessageId: make('H5'),
  disabledMessageId: make('H6'),
  // BaseTypeahead 的 useId 在官方 SSR 里落在另一个 React tree id（`_R_2dd_`）；
  // 为让关闭态悬空 aria-controls 与官方逐字符一致，这里映射成同形值。
  // TEMP-PENDING：见 docs/parity/Typeahead.md（多实例仍唯一：root 非 0 时带 root）。
  listboxId: root === '0' ? '_R_2ddH1_' : `_R_${root}2ddH1_`,
};

const resolvedOptionality = useResolvedOptionality({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const isEffectivelyRequired = computed(() => resolvedOptionality.value.isRequired);

const effectiveStatusVariant = computed(() =>
  props.statusVariant,
);

const hasValue = computed(() => props.value != null && props.value !== '');

const isEditing = ref(false);
const showToken = computed(() => hasValue.value && !isEditing.value);
const valueLabel = computed(() => typeof props.value === 'string' ? props.value : props.value?.label ?? '');
const wrapperEl = ref<HTMLElement | null>(null);
const tokenButtonEl = ref<HTMLButtonElement | null>(null);
const resolvedMenu = computed(() => props.menu == null
  ? {id: ids.listboxId, role: 'listbox' as const}
  : {...props.menu, id: props.menu.id ?? ids.listboxId});
function getInputReturnTarget(): HTMLElement | null {
  return showToken.value ? tokenButtonEl.value : baseRef.value?.el ?? null;
}
provideBaseTypeaheadFocus({inputReturnTarget: getInputReturnTarget});
const wrapperAnchorRef = computed(() => ({current: wrapperEl.value}));
const showsDisabledMessage = computed(() => isDisabled.value && !!props.disabledMessage);
const leadingIcon = computed(() => renderIconSlot(props.startIcon, {size: 'sm', color: 'secondary'}));
const {statusIcon, describedBy: statusDescribedBy} = useInputStatusIcon(() => ({
  status: props.status,
  statusVariant: props.statusVariant,
  size: size.value,
}));
const RenderContent = defineComponent({
  props: {content: {type: null, required: true}},
  setup(props) { return () => props.content as VNodeChild; },
});

/**
 * 根控件盒类：官方 `stylex.props(inputWrapperStyles.base, inputWrapperStyles.textField,
 * styles.wrapper, sizeStyle, status && inputStatusBorderStyles[status.type],
 * status && !isDisabled && inputStatusHoverShadowStyles[status.type],
 * status && inputStatusFocusWithinStyles[status.type],
 * isDisabled && inputWrapperStyles.disabled,
 * isDisabled && inputDisabledFocusStyles.nestedRing, …)` 的类名映射。
 * base 提供边框/圆角/背景/内边距/层级，组件自己的 wrapper 只覆盖 gap / padding-block。
 */
const rootClasses = computed(() => {
  const statusType = props.status?.type ?? null;
  return [
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
    statusType != null ? inputStatusBorderStyles[statusType] : null,
    statusType != null && !isDisabled.value
      ? inputStatusHoverShadowStyles[statusType]
      : null,
    statusType != null ? inputStatusFocusWithinStyles[statusType] : null,
    isDisabled.value ? inputWrapperStyles.disabled : null,
    isDisabled.value ? inputDisabledFocusStyles.nestedRing : null,
    // 基础稳定类由 themeProps('typeahead') 提供（见模板 v-bind），此处不重复。
    isDisabled.value ? 'astryx-typeahead--disabled' : null,
    inputGroup.value ? groupStyles.inGroup : null,
    props.controlClassName,
  ];
});

const showClear = computed(
  () => props.hasClear && hasValue.value && !isDisabled.value,
);

const {container} = useFieldInputStyling('Typeahead', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});

const fieldStatus = computed(() =>
  props.status == null
    ? undefined
    : {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? ids.statusMessageId : undefined,
      },
);

const inputAria = computed(() => getInputARIA(ids.inputLabelId, [
  props.description && !inputGroup.value ? ids.descriptionId : null,
  !inputGroup.value && effectiveStatusVariant.value !== 'tooltip' && props.status?.message ? ids.statusMessageId : null,
  statusDescribedBy.value,
  showsDisabledMessage.value ? ids.disabledMessageId : null,
], inputGroup.value));

function labelledBy() {
  const caller = attrs['aria-labelledby'] as string | undefined;
  return caller == null ? inputAria.value.ariaLabelledBy
    : joinAriaIDs(inputAria.value.ariaLabelledBy ?? ids.fieldLabelId, caller);
}
function describedBy() {
  return joinAriaIDs(attrs['aria-describedby'] as string | undefined, inputAria.value.ariaDescribedBy);
}
const callerAriaInvalid = () => attrs['aria-invalid'];
const callerAriaRequired = () => attrs['aria-required'];
const tokenLabelledBy = () => joinAriaIDs(labelledBy() ?? ids.fieldLabelId, ids.tokenValueId);
function inputAttrs() {
  const {'id': _id, 'class': _class, 'className': _className, 'style': _style, 'xstyle': _xstyle,
    'aria-labelledby': _labelledBy, 'aria-describedby': _describedBy,
    'aria-invalid': _invalid, 'aria-required': _required, ...rest} = attrs;
  return rest;
}

// ---- 事件转发 --------------------------------------------------------------
function handleChange(value: TypeaheadValue<T>): void {
  isEditing.value = false;
  emit('update:value', value);
  emit('change', value);
  if (value) void nextTick(() => {
    if (!baseRef.value?.isOpen?.()) focusToken();
  });
}

function handleChangeQuery(query: string): void {
  emit('changeQuery', query);
}

function handleOpenChange(isOpen: boolean): void {
  emit('openChange', isOpen);
}

function handleClear(): void {
  if (isDisabled.value) return;
  const legacy = typeof props.value === 'string' || props.value === undefined;
  const label = valueLabel.value;
  if (label) announce(t('@astryx.typeahead.selectionCleared', {label}));
  baseRef.value?.setQuery?.('');
  handleChange(legacy ? '' : null);
  void nextTick(() => baseRef.value?.focus());
}

function beginEdit(): void {
  if (isDisabled.value) return;
  isEditing.value = true;
  baseRef.value?.setQuery?.(valueLabel.value);
  void nextTick(() => {
    baseRef.value?.focus();
    baseRef.value?.el?.select();
  });
}

function handleTokenKeyDown(event: KeyboardEvent): void {
  if (isDisabled.value || isImeKeyEvent(event) ||
      (event.key !== 'Backspace' && event.key !== 'Delete')) return;
  event.preventDefault();
  if (props.hasClear) handleClear();
  else beginEdit();
}

function handleInputKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !event.defaultPrevented && !isImeKeyEvent(event) && isEditing.value) {
    isEditing.value = false;
    event.preventDefault();
    void nextTick(focusToken);
  }
  props.onKeyDown?.(event);
}

function handleWrapperKeyDown(event: KeyboardEvent): void {
  if (event.target !== baseRef.value?.el) props.onKeyDown?.(event);
}

function focusToken(): void {
  tokenButtonEl.value?.focus();
}

// ---- expose ----------------------------------------------------------------
const baseRef = ref<BaseTypeaheadHandle | null>(null);
function setBaseRef(instance: unknown): void {
  baseRef.value = (instance as BaseTypeaheadHandle | null) ?? null;
}

onMounted(() => {
  if (props.hasAutoFocus && showToken.value) focusToken();
});

defineExpose({
  el: computed(() => baseRef.value?.el ?? null),
  focus: () => showToken.value ? focusToken() : baseRef.value?.focus(),
  blur: () => baseRef.value?.blur(),
  open: () => baseRef.value?.open(),
  close: () => baseRef.value?.close(),
});

</script>

<style>
@layer astryx-base {
  /* 官方 Typeahead.tsx 的 styles 逐条翻译（wrapper / lanes / token / sizes）。
   *
   * 级联顺序：官方 `stylex.props(inputWrapperStyles.base, …, styles.wrapper, …)` 让
   * wrapper 的 gap / paddingBlock 压过共享控件盒 base（base 在后，StyleX 让后出现的
   * style 对象获胜）。本项目 SFC CSS 与 Field 的 `.astryx-field-input__box` 同属
   * `@layer astryx-base` 且 Field 在后，单类选择器会被 base 反压；因此与 base 冲突的
   * gap / padding-block 用「组件类 + base 类」复合选择器复刻覆盖方向。 */
  .astryx-typeahead.astryx-field-input__box {
    gap: var(--spacing-1);
    padding-block: calc(var(--spacing-1) - 1px);
  }
  .astryx-typeahead {
    position: relative;
    display: flex;
    align-items: center;
    cursor: text;
  }
  /* 官方 styles.wrapper 的 disabled 分支；组件不反射 data-disabled，用修饰类承接。 */
  .astryx-typeahead--disabled {
    cursor: default;
  }
  .astryx-typeahead__content-lane {
    position: relative;
    display: flex;
    align-items: center;
    align-self: stretch;
    flex: 1;
    min-width: 0;
  }
  .astryx-typeahead__end-lane {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    margin-inline-start: auto;
  }
  .astryx-typeahead__token {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: calc(-1 * (var(--spacing-1) - 1px));
    inset-inline-end: 0;
    width: fit-content;
    margin-block: 0;
    margin-inline-start: 0;
    margin-inline-end: auto;
  }
  .astryx-typeahead__token-button {
    display: inline-flex;
    align-items: center;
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
  }
  .astryx-typeahead__input-hidden,
  .astryx-typeahead__content-lane > input[aria-hidden="true"] {
    opacity: 0;
    pointer-events: none;
  }
  .astryx-typeahead[data-size='sm'] {
    min-height: var(--size-element-sm);
  }
  .astryx-typeahead[data-size='md'] {
    min-height: var(--size-element-md);
  }
  .astryx-typeahead[data-size='lg'] {
    min-height: var(--size-element-lg);
  }
  /* 官方 popoverCustomWidth：menuWidth 存在时用 CSS 变量承接动态宽度（ADR-4）。 */
  .astryx-base-typeahead__popover--custom-width {
    width: var(--astryx-typeahead-menu-width);
  }
}
</style>
