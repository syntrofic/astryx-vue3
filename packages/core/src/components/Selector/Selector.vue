<template>
  <!--
    官方 Selector 的 DOM 契约（SSR 关闭态）：
    <div class="astryx-field"> → Field 盒（label + description + 控件槽 + status）
      └─ SelectorControl 的 `<div class="astryx-selector">`（控件盒）
    在 InputGroup 内官方不渲染 Field 盒，直接返回 selectorContent。
  -->
  <Field
    v-if="!isInInputGroup"
    :label="label"
    :is-label-hidden="isLabelHidden"
    :description="description"
    :input-i-d="ids.triggerId"
    :label-i-d="fieldLabelId"
    :description-i-d="props.description ? ids.descriptionId : undefined"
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
    <SelectorControl
      ref="controlRef"
      v-bind="controlProps"
      @select="handleSelect"
      @clear="handleClear" />
  </Field>
  <SelectorControl
    v-else
    ref="controlRef"
    v-bind="controlProps"
    @select="handleSelect"
    @clear="handleClear" />
</template>

<script setup lang="ts" generic="T extends SelectorOptionType">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/Selector.tsx（2558 行）

/**
 * @file Selector.vue
 * @input props: label / options / value / hasClear / onChange→change /
 *   variant / size / status / statusVariant / hasSearch / placeholder /
 *   description / isOptional / isRequired / isDisabled / isReadOnly /
 *   isLoading / width / renderOption / renderValue / startIcon /
 *   indicatorPosition / htmlName / presentation / placement / isDefaultOpen /
 *   container* / control* 等（见 Selector.types.ts）
 *   slots: default（无）/ option（作用域：{option}）/ value（作用域：{option}）
 * @output 与官方 SSR 同构的选择器：Field 盒 + `.astryx-field-label` +
 *   `.astryx-selector`（data-variant/data-size/data-status/...）+ combobox
 *   trigger + 惰性 `<template>` 浮层 marker。
 * @position Selector 家族入口；浮层/键盘/aria 在 SelectorControl.vue。
 *
 * 受控语义（逐条对齐官方）：
 * - 官方 **没有 defaultValue**：`value` 省略即无选择，组件从不自行改值；
 *   选择/清除只回调。Vue 版保留该语义，并提供 `update:value` 供 `v-model:value`。
 * - `hasClear` 时 value 可为 null（清除），否则 value?: string。
 *
 * 已登记偏差（docs/parity/Selector.md）：
 */

import {useSize} from '../SizeContext';
import {computed, inject, ref, shallowRef, toValue, useAttrs, type ShallowRef} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Selector/Selector.generated';
import {Field, useFieldInputStyling, useResolvedOptionality} from '../Field';
import {InputGroupInternalContext, useInputGroupContext} from '../InputGroup';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import type {LayerPlacement} from '../Layer';
import {SelectorControl} from './index';
import {useSelectorIds} from './hooks';
import {getSelectableOptionEntries} from './selectableOptionEntries';
import type {SelectorOptionData} from './SelectorOption.types';
import type {
  SelectorEmits,
  SelectorOptionType,
  SelectorResolvedProps,
  SelectorStatusPlacement,
} from './Selector.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxSelector', inheritAttrs: false});

const props = withDefaults(defineProps<SelectorResolvedProps<T>>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isReadOnly: false,
  isLoading: false,
  variant: 'input',
  statusVariant: 'attached',
  placement: undefined,
  presentation: 'popover',
  isDefaultOpen: false,
  hasSearch: false,
  hasClear: false,
  indicatorPosition: 'end',
  value: undefined,
  options: () => [],
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<SelectorEmits>();
const pendingValue: ShallowRef<{value: string | null} | null> = shallowRef(null);
const currentValue = computed(() => pendingValue.value ? pendingValue.value.value : props.value);


// ===== i18n（官方 generated-english/Selector 同名 key） =====
const t = useComponentTranslator();

/**
 * 官方 `rest` 的 Vue 等价：attrs 去掉控件盒样式相关的 class/style 后，其余
 * （aria-* / data-* 等）落到 trigger button 上；原生 onClick/onFocus/onKeyDown
 * 单独拆出（官方分别挂在 trigger 上）。
 */
const rawAttrs = useAttrs() as Record<string, unknown>;

/**
 * Vue 运行时把 dashed prop（`data-testid`）camelize 成 `dataTestid`（props 对象
 * 的键），模板里按原字符串取不到；这里两种形态都兜住，再显式落到 trigger 上
 * （官方 `rest` 包含 data-testid）。
 */
const callerTestId = computed(
  () =>
    (props as {dataTestid?: string}).dataTestid ?? props['data-testid'],
);

// ---- ids / label 关联 -------------------------------------------------------
const ids = useSelectorIds(rawAttrs.id as string | undefined);

const inputGroup = useInputGroupContext();
const inputGroupState = inject(InputGroupInternalContext, null);
const isInInputGroup = computed(() => inputGroup.value != null);
const isDisabled = computed(() => props.isDisabled || toValue(inputGroupState)?.isDisabled === true);

const resolvedOptionality = useResolvedOptionality({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const isEffectivelyRequired = computed(
  () => resolvedOptionality.value.isRequired,
);
const showsRequiredMarker = computed(
  () => resolvedOptionality.value.showsRequiredMarker,
);

const isEffectivelyReadOnly = computed(() => props.isReadOnly && !isDisabled.value);

const effectiveStatusVariant = computed<SelectorStatusPlacement>(() => {
  const placement = props.statusVariant;
  return props.variant !== 'input' && placement === 'attached'
    ? 'detached'
    : placement;
});

// ---- 选项 / 选中项 ---------------------------------------------------------
const selectableEntries = computed(() =>
  getSelectableOptionEntries(props.options as SelectorOptionType[]),
);
const selectableItems = computed<SelectorOptionData[]>(() =>
  selectableEntries.value.map(entry => entry.item),
);
const normalizedValue = computed(() =>
  currentValue.value ?? undefined,
);
const selectedItem = computed<SelectorOptionData | undefined>(() => {
  const value = normalizedValue.value;
  return value == null
    ? undefined
    : selectableItems.value.find(item => item.value === value);
});

const isBusy = computed(() => props.isLoading || normalizedValue.value !== (props.value ?? undefined));

// ---- aria 连线（官方 getInputARIA + resolveSearchTriggerRequired） ----------
const callerAriaLabel = computed(() => rawAttrs['aria-label'] as string | undefined);
const callerAriaLabelledBy = computed(() => rawAttrs['aria-labelledby'] as string | undefined);
const callerAriaDescribedBy = computed(() => rawAttrs['aria-describedby'] as string | undefined);

const fieldAria = computed(() => getInputARIA(ids.inputLabelId, [
  props.description ? ids.descriptionId : null,
  !isInInputGroup.value && effectiveStatusVariant.value !== 'tooltip' && props.status?.message
    ? ids.statusMessageId
    : null,
  isEffectivelyReadOnly.value ? ids.readOnlyDescriptionId : null,
], inputGroup.value));

const triggerLabelledByBase = computed(() =>
  callerAriaLabelledBy.value != null
    ? joinAriaIDs(fieldAria.value.ariaLabelledBy ?? ids.fieldLabelId, callerAriaLabelledBy.value)
    : fieldAria.value.ariaLabelledBy,
);

const triggerNameLabelId = computed(() =>
  callerAriaLabel.value != null && callerAriaLabelledBy.value == null
    ? ids.triggerId
    : (triggerLabelledByBase.value ??
      (isInInputGroup.value ? undefined : ids.fieldLabelId)),
);

const isValueInTriggerName = computed(
  () =>
    props.hasSearch &&
    !isEffectivelyReadOnly.value &&
    triggerNameLabelId.value != null &&
    (selectedItem.value != null || (props.placeholder ?? t('@astryx.selector.placeholder')) != null),
);

const triggerLabelledBy = computed(() =>
  isValueInTriggerName.value
    ? joinAriaIDs(triggerNameLabelId.value, ids.valueTextId)
    : triggerLabelledByBase.value,
);

const fieldLabelId = computed(() =>
  callerAriaLabelledBy.value != null || isValueInTriggerName.value
    ? ids.fieldLabelId
    : undefined,
);

const requiredResolution = computed(() => {
  const isSearchTrigger = props.hasSearch && !isEffectivelyReadOnly.value;
  const isLabelRequiredInName =
    showsRequiredMarker.value &&
    !isInInputGroup.value &&
    (callerAriaLabel.value == null || callerAriaLabelledBy.value != null);
  return {
    ariaRequired:
      isEffectivelyRequired.value && !isSearchTrigger ? 'true' : undefined,
    hasRequiredDescription:
      isSearchTrigger &&
      isEffectivelyRequired.value &&
      !isLabelRequiredInName,
  };
});

// ---- Field 盒 ---------------------------------------------------------------
const {container} = useFieldInputStyling(
  'Selector',
  {...rawAttrs, xstyle: props.xstyle},
  {
    get containerXstyle() { return props.containerXstyle; },
    get containerClassName() { return props.containerClassName; },
    get containerStyle() { return props.containerStyle; },
  },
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

// ---- 控件 props -------------------------------------------------------------
const triggerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    className: _className,
    xstyle: _xstyle,
    id: _id,
    onClick: _onClick,
    onFocus: _onFocus,
    onKeyDown: _onKeyDown,
    onKeydown: _onKeydown,
    'aria-labelledby': _al,
    'aria-describedby': _ad,
    ...rest
  } = rawAttrs;
  // 官方 `rest` 含 data-testid（声明在 props 上但仍随 rest 落到 trigger）。
  if (callerTestId.value != null) {
    rest['data-testid'] = callerTestId.value;
  }
  return withholdCallerHandlers(rest, isDisabled.value);
});

const controlProps = computed(() => ({
  ids,
  label: props.label,
  description: props.description,
  variant: props.variant,
  size: size.value,
  status: props.status,
  statusVariant: effectiveStatusVariant.value,
  isDisabled: isDisabled.value,
  disabledMessage: props.disabledMessage,
  isReadOnly: props.isReadOnly,
  isEffectivelyReadOnly: isEffectivelyReadOnly.value,
  hasSearch: props.hasSearch,
  placeholder: props.placeholder ?? t('@astryx.selector.placeholder'),
  searchPlaceholder: props.searchPlaceholder ?? t('@astryx.selector.searchPlaceholder'),
  // 内容型 props 的 TS 联合含 boolean，Vue 运行时会把缺省值 cast 成 false；
  // 用 `||` 保留官方 en fallback（false 不是合法内容）。
  emptyText: props.emptyText || t('@astryx.selector.empty'),
  emptySearchText: props.emptySearchText || t('@astryx.selector.emptySearchResults'),
  value: normalizedValue.value,
  committedValue: props.value,
  selectedItem: selectedItem.value,
  hasClear: props.hasClear,
  isLoading: isBusy.value,
  htmlName: props.htmlName,
  options: props.options,
  selectableItems: selectableItems.value,
  indicatorPosition: props.indicatorPosition,
  startIcon: props.startIcon,
  renderOption: props.renderOption,
  renderValue: props.renderValue,
  presentation: props.presentation,
  placement: props.placement as LayerPlacement | undefined,
  isDefaultOpen: props.isDefaultOpen,
  isInInputGroup: isInInputGroup.value,
  triggerLabelledBy: triggerLabelledBy.value,
  ariaDescribedBy: joinAriaIDs(
    callerAriaDescribedBy.value,
    fieldAria.value.ariaDescribedBy,
  ),
  ariaRequired: requiredResolution.value.ariaRequired,
  hasRequiredDescription: requiredResolution.value.hasRequiredDescription,
  isRequired: isEffectivelyRequired.value,
  controlXstyle: props.controlXstyle,
  controlStyle: props.controlStyle,
  controlClassName: props.controlClassName,
  triggerAttrs: triggerAttrs.value,
  callerOnClick: props.onClick,
  callerOnFocus: props.onFocus,
  callerOnKeyDown: props.onKeyDown ?? rawAttrs.onKeydown as ((event: KeyboardEvent) => void) | undefined,
}));

// ---- 选择 / 清除回调 --------------------------------------------------------
async function commitValue(value: string | null): Promise<void> {
  if (isDisabled.value || isEffectivelyReadOnly.value) return;
  emit('update:value', value);
  emit('change', value);
  const action = props.changeAction;
  if (!action) return;
  const pending = {value};
  pendingValue.value = pending;
  try {
    await action(value);
  } catch {
    // The controlled value remains authoritative after a failed action.
  } finally {
    if (pendingValue.value === pending) pendingValue.value = null;
  }
}

const handleSelect = commitValue;
const handleClear = () => {
  if (props.hasClear) return commitValue(null);
};

// ---- expose -----------------------------------------------------------------
const controlRef = ref<{
  el: HTMLElement | null;
  isOpen: boolean;
  show: () => void;
  hide: () => void;
  focus: () => void;
} | null>(null);

defineExpose({
  /** trigger 元素（官方 ref 转发）。 */
  el: computed(() => controlRef.value?.el ?? null),
  focus: () => controlRef.value?.focus(),
  open: () => controlRef.value?.show(),
  close: () => controlRef.value?.hide(),
});
</script>
