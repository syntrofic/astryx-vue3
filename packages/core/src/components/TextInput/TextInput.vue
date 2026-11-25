<template>
  <TextInputSurface :has-field-box="!inputGroup" :field-props="fieldProps">
    <div
      ref="containerEl"
      v-bind="inputGroup ? inputGroupItemProps : {}"
      :class="wrapperClass"
      :data-size="size"
      :data-status="status?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :data-readonly="isReadOnly ? 'readonly' : undefined"
      :style="controlStyle"
      @click="handleWrapperClick"
      @mouseup="handleWrapperMouseUp">
      <span v-if="hasStartIcon" class="astryx-text-input__start-icon">
        <StartIcon v-if="hasPropIcon" />
        <slot v-else name="start-icon" />
      </span>
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <input
        ref="inputEl"
        v-bind="inputAttrs()"
        :id="id"
        :name="isDisabled ? undefined : htmlName"
        :type="type"
        :value="displayValue"
        :placeholder="placeholder"
        :autocomplete="autoComplete"
        :aria-disabled="isDisabled ? 'true' : undefined"
        :readonly="isReadOnly || isDisabled || undefined"
        :autofocus="hasAutoFocus"
        :data-autofocus="hasAutoFocus || undefined"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="status?.type === 'error' ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :aria-labelledby="inputLabelledBy"
        :class="inputClass"
        @input="handleInput"
        @keydown="handleKeyDown" />
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <TextInputClearButton
        v-if="showClear"
        :label="clearLabel"
        :on-click="handleClear" />
      <template v-if="hasStatusTooltip">
        <button
          ref="statusButtonEl"
          type="button"
          class="astryx-text-input__status-button"
          :aria-label="statusButtonLabel"
          :aria-describedby="statusTooltipID"
          @click="statusTooltipPress.onClick"
          @blur="statusTooltipPress.onBlur">
          <Icon
            :icon="statusIconName"
            size="md"
            :color="status!.type"
            v-bind="statusIconTheme" />
        </button>
        <Tooltip
          :id="statusTooltipID"
          :anchor="statusButtonEl"
          :is-open="statusTooltipOpen"
          :content="props.status?.message"
          placement="above" />
      </template>
      <Icon
        v-else-if="showStatusIcon"
        :icon="statusIconName"
        size="md"
        :color="status!.type"
        v-bind="statusIconTheme" />
    </div>
    <VisuallyHidden v-if="hasMessagelessError" :id="statusMessageID">
      {{ t('@astryx.field.errorFallback') }}
    </VisuallyHidden>
      <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledTooltipID"
      :anchor="containerEl"
      :content="disabledMessage"
      focus-trigger="always"
      placement="above" />
  </TextInputSurface>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TextInput/TextInput.tsx（641 行）

/**
 * @file TextInput.vue
 * @input props：value/defaultValue + label/description/status/size/type/… + Field 家族样式
 * @output 单行文本输入：Field 外壳（label/description/status）+ 可视控制盒
 *   `.astryx-text-input`（data-size/data-status/data-disabled/data-readonly）+
 *   原生 `<input>`（aria 连线、trait 属性、spellcheck）。
 * @position Tier 3 输入控件核心实现；TextArea/NumberInput/TimeInput 同族。
 *
 * 受控/非受控（docs/02 §4）：
 * - `value` 提供即受控（以 prop 为准）；`defaultValue` 供非受控初始值；
 * - 任何输入触发 `update:value`（`v-model:value`）与 `change` 事件。
 */

import {useInputStatusTooltipPress} from '../../composables/useInputStatusIcon';
import {useMobileKeyboard} from '../../composables/useMobileKeyboard';
import {useSize} from '../SizeContext';
import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
  type VNodeChild,
} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {cx} from '../../utils';
import {Icon, renderIconSlot, type IconName} from '../Icon';
import {Tooltip} from '../Tooltip';
import {Spinner} from '../Spinner';
import {groupStyles, inputGroupItemProps, useInputGroupContext, useInputGroupInternal} from '../InputGroup';
import {VisuallyHidden} from '../VisuallyHidden';
import {useFieldInputStyling, useResolvedRequired, type FieldProps} from '../Field';
import {useBusyAnnouncement, useControllableState} from '../../composables';
import TextInputSurface from './TextInputSurface.vue';
import TextInputClearButton from './TextInputClearButton.vue';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {isImeKeyEvent} from '../../composables/platform';
import {useInputContainer} from '../../composables/useInputContainer';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TextInput/TextInput.generated';
import inputStatusIconEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';
import {textChangeEvent} from './textChangeEvent';
import type {TextInputChangeEvent, TextInputProps, TextInputStatusType} from './TextInput.types';

registerEnglishFallback(english);
registerEnglishFallback(inputStatusIconEnglish);

defineOptions({name: 'AstryxTextInput', inheritAttrs: false});

const t = useComponentTranslator();

const props = withDefaults(defineProps<TextInputProps>(), {
  type: 'text',
  statusVariant: 'attached',
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isReadOnly: false,
  isLoading: false,
  hasClear: false,
  hasAutoFocus: false,
  hasAutoCorrect: undefined,
  hasSpellCheck: undefined,
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  'update:value': [value: string];
  change: [value: string, event: TextInputChangeEvent];
}>();

const attrs = useAttrs();
const {container} = useFieldInputStyling('TextInput', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});

// ---------------------------------------------------------------------------
// 受控/非受控值
// ---------------------------------------------------------------------------
const [currentValue, setCurrentValue] = useControllableState<string>({
  value: () => props.value,
  defaultValue: () => props.defaultValue ?? '',
  onChange: value => {
    emit('update:value', value);
  },
});

// ---------------------------------------------------------------------------
// ids（官方 useId 顺序：id / fieldLabelID / inputLabelID / descriptionID / statusMessageID）
// ---------------------------------------------------------------------------
const generatedID = useId();
const idFromAttrs = computed(
  () => attrs.id as string | undefined,
);
const id = computed(() => idFromAttrs.value ?? generatedID);
const fieldLabelID = useId();
const inputLabelID = useId();
const descriptionID = useId();
const statusMessageID = useId();


const inputGroup = useInputGroupContext();
const groupState = useInputGroupInternal();
const isDisabled = computed(() => props.isDisabled || groupState.isDisabled);
const isReadOnly = computed(() => props.isReadOnly);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

// ---------------------------------------------------------------------------
// busy（官方 useOptimistic + useTransition 的 Vue 等价物）
// ---------------------------------------------------------------------------
const pendingValue = ref<string | null>(null);
const displayValue = computed(() => pendingValue.value ?? currentValue.value);
const isBusy = computed(() => props.isLoading || displayValue.value !== currentValue.value);
let actionRevision = 0;

// 受控语义：prop 未跟随时把 DOM 值拉回 prop（React controlled input 行为）
watch(() => displayValue.value, next => {
  const input = inputEl.value;
  if (input != null && input.value !== next) input.value = next;
});

// ---------------------------------------------------------------------------
// 状态图标（官方 useInputStatusIcon：attached 显示图标，detached 不显示）
// tooltip 变体：可聚焦状态按钮 + Tooltip sibling 浮层（w16 接线；见 README）。
// ---------------------------------------------------------------------------
const STATUS_ICON: Record<TextInputStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

const showStatusIcon = computed(
  () =>
    !inputGroup.value && props.status != null &&
    props.statusVariant !== 'detached' &&
    (props.statusVariant !== 'tooltip' || !props.status.message),
);

const statusIconName = computed(() =>
  props.status ? STATUS_ICON[props.status.type] : 'error',
);

const statusIconTheme = computed(() =>
  themeProps('input-status-icon', {
    size: 'md',
    status: props.status?.type,
  }),
);

// tooltip 变体：可聚焦状态按钮 + 可见浮层（官方 useInputStatusIcon.tsx）
const statusTooltipID = useId();
const hasStatusTooltip = computed(
  () => !inputGroup.value && props.statusVariant === 'tooltip' && !!props.status?.message,
);
const statusTooltipPress = useInputStatusTooltipPress(hasStatusTooltip);
const statusTooltipOpen = statusTooltipPress.open;
const statusButtonLabel = computed(() => {
  const type = props.status?.type;
  return type ? t(`@astryx.input.statusButton.${type}`) : '';
});
const statusButtonEl = ref<HTMLButtonElement | null>(null);
const disabledTooltipID = useId();
const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);

// ---------------------------------------------------------------------------
// aria 连线（官方 getInputARIA + joinAriaIDs）
// ---------------------------------------------------------------------------
const ariaDescribedByProp = computed(() =>
  attrs['aria-describedby'] as string | undefined,
);
const ariaLabelledByProp = computed(() =>
  attrs['aria-labelledby'] as string | undefined,
);

const hasMessagelessError = computed(
  () => !inputGroup.value && props.status?.type === 'error' && !props.status.message,
);

const inputAria = computed(() =>
  getInputARIA(inputLabelID, [
    props.description && !inputGroup.value ? descriptionID : null,
    !inputGroup.value && ((props.statusVariant !== 'tooltip' && props.status?.message) ||
    hasMessagelessError.value)
      ? statusMessageID
      : null,
    hasStatusTooltip.value ? statusTooltipID : null,
    showsDisabledMessage.value ? disabledTooltipID : null,
  ], inputGroup.value),
);

const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? joinAriaIDs(
        inputAria.value.ariaLabelledBy ?? fieldLabelID,
        ariaLabelledByProp.value,
      )
    : inputAria.value.ariaLabelledBy,
);

const resolvedDescribedBy = computed(
  () =>
    [ariaDescribedByProp.value, inputAria.value.ariaDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined,
);

// ---------------------------------------------------------------------------
// Field 外壳 props（官方 <Field {...container} …>）
// ---------------------------------------------------------------------------
const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  labelID: ariaLabelledByProp.value != null ? fieldLabelID : undefined,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: isDisabled.value,
  status: props.status
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageID : undefined,
      }
    : undefined,
  statusVariant: props.statusVariant,
  labelTooltip: props.labelTooltip,
  width: props.width,
  xstyle: container.value.xstyle,
  className: container.value.className,
  style: container.value.style,
}));

// ---------------------------------------------------------------------------
// 控制盒（官方 mergeProps(themeProps('text-input', …), stylex…, controlClassName, controlStyle)）
// ---------------------------------------------------------------------------
const wrapperTheme = computed(() =>
  themeProps('text-input', {
    size: size.value,
    status: props.status?.type ?? null,
    disabled: isDisabled.value ? 'disabled' : null,
    readonly: isReadOnly.value ? 'readonly' : null,
  }),
);

const wrapperClass = computed(() =>
  cx(
    wrapperTheme.value.class,
    'astryx-field-input__box',
    'astryx-field-input__box--text-field',
    `astryx-field-input__box--size-${size.value}`,
    isDisabled.value && 'astryx-field-input__box--disabled',
    isDisabled.value && 'astryx-field-input__ring',
    props.status && `astryx-field-input__box--status-${props.status.type}`,
    props.status &&
      !isDisabled.value &&
      `astryx-field-input__box--status-hover-${props.status.type}`,
    props.status && `astryx-field-input__box--status-focus-within-${props.status.type}`,
    inputGroup.value && groupStyles.inGroup,
    props.controlClassName,
  ),
);

const controlStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const inputClass = computed(() =>
  cx(
    'astryx-text-input__input',
    isDisabled.value && 'astryx-text-input__input--disabled',
  ),
);

// ---------------------------------------------------------------------------
// startIcon（官方 isRenderable + renderIconSlot(startIcon, {size:'sm',color:'secondary'})）
// ---------------------------------------------------------------------------
const slots = useSlots();
const hasPropIcon = computed(() => props.startIcon != null && props.startIcon !== '' && typeof props.startIcon !== 'boolean');
const hasStartIcon = computed(() => hasPropIcon.value || !!slots['start-icon']);
const StartIcon = defineComponent({
  setup: () => () => renderIconSlot(props.startIcon as VNodeChild, {size: 'sm', color: 'secondary'}),
});

// ---------------------------------------------------------------------------
// clear（官方 handleClear：写入空值并触发 input 事件，然后聚焦）
// ---------------------------------------------------------------------------
const inputEl = ref<HTMLInputElement | null>(null);
useMobileKeyboard(inputEl);
const containerEl = ref<HTMLDivElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), containerEl);

/** 官方 `t('@astryx.textInput.clearLabel', {label})`。 */
const clearLabel = computed(() =>
  t('@astryx.textInput.clearLabel', {label: props.label}),
);

const showClear = computed(
  () =>
    props.hasClear &&
    displayValue.value !== '' &&
    !isDisabled.value &&
    !isReadOnly.value,
);

function handleClear(event?: MouseEvent): void {
  const input = inputEl.value;
  if (input != null && input.value !== '') {
    const view = input.ownerDocument.defaultView;
    const setter = Object.getOwnPropertyDescriptor(
      view?.HTMLInputElement.prototype ?? HTMLInputElement.prototype,
      'value',
    )?.set;
    setter?.call(input, '');
    input.dispatchEvent(new (view?.Event ?? Event)('input', {bubbles: true}));
  }
  if (event == null || event.detail === 0) {
    inputEl.value?.focus();
  } else {
    inputEl.value?.focus({preventScroll: true});
  }
}

// ---------------------------------------------------------------------------
// 输入 / 键盘（官方 handleChange + onKeyDown）
// ---------------------------------------------------------------------------
async function handleInput(event: Event): Promise<void> {
  if (isDisabled.value || isReadOnly.value) return;
  const target = event.target as HTMLInputElement;
  const newValue = target.value;
  const change = textChangeEvent(event) as TextInputChangeEvent;
  emit('change', newValue, change);
  setCurrentValue(newValue);
  const action = props.changeAction;
  if (action && !change.defaultPrevented) {
    const revision = ++actionRevision;
    pendingValue.value = newValue;
    try {
      await action(newValue, change);
    } finally {
      if (actionRevision === revision) pendingValue.value = null;
      await nextTick();
      if (inputEl.value === target && target.value !== displayValue.value) target.value = displayValue.value;
    }
  } else {
    await nextTick();
    if (inputEl.value === target && target.value !== displayValue.value) target.value = displayValue.value;
  }
}

function handleKeyDown(event: KeyboardEvent): void {
  if (isDisabled.value) {
    // 只读字段仍随表单提交：禁用时 Enter 不触发任何动作。
    if (event.key === 'Enter') {
      event.preventDefault();
    }
    return;
  }
  if (event.key === 'Enter' && !isImeKeyEvent(event)) {
    props.onEnter?.();
  }
  props.onKeyDown?.(event);
}

// ---------------------------------------------------------------------------
// wrapper 点击聚焦（官方 useInputContainer）
// ---------------------------------------------------------------------------
const {onClick: handleWrapperClick, onMouseUp: handleWrapperMouseUp} =
  useInputContainer({
    containerRef: containerEl,
    inputRef: inputEl,
    disabled: () => isDisabled.value,
  });

// 官方 textEntryTraitAttributes
const traitAttrs = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (props.enterKeyHint != null) out.enterkeyhint = props.enterKeyHint;
  if (props.inputMode != null) out.inputmode = props.inputMode;
  if (props.autoCapitalize != null) out.autocapitalize = props.autoCapitalize;
  if (props.hasAutoCorrect != null) {
    out.autocorrect = props.hasAutoCorrect ? 'on' : 'off';
  }
  return out;
});

// 原生属性的剩余透传（data-* 等；排除已显式声明的 prop 与 aria/class/style）
function inputAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const skip = new Set([
    'class',
    'style',
    'className',
    'xstyle',
    'id',
    'aria-describedby',
    'aria-labelledby',
  ]);
  for (const [key, value] of Object.entries(withholdCallerHandlers(attrs, isDisabled.value))) {
    if (skip.has(key)) continue;
    out[key] = value;
  }
  // 官方：hasSpellCheck 只在设置时输出（未设置时让透传的 spellCheck 生效）。
  if (props.hasSpellCheck != null) {
    out.spellcheck = String(props.hasSpellCheck);
  }
  // 官方 textEntryTraitAttributes：trait props → 原生属性（缺省不输出）。
  Object.assign(out, traitAttrs.value);
  return out;
}

// 官方 ref 合并（ref + inputRef）与 defineExpose
defineExpose({
  /** 暴露内部 input 元素（官方 ref 转发到 <input>）。 */
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  select: () => inputEl.value?.select(),
});

// ---------------------------------------------------------------------------
// 自动聚焦 / 移动端键盘（官方 useMobileKeyboard：仅触摸设备聚焦时滚动到视野）
// ---------------------------------------------------------------------------
onMounted(() => {
  if (props.hasAutoFocus) {
    inputEl.value?.focus();
  }
});
</script>

<style>
@layer astryx-base {
  /* 官方 useInputStatusIcon styles.statusButton：tooltip 变体的可聚焦状态按钮 */
  .astryx-text-input__status-button {
    display: inline-flex;
    align-items: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    pointer-events: auto;
    border-radius: var(--radius-full);
  }

  .astryx-text-input__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }


  /* 官方 TextInput.tsx styles.input */
  .astryx-text-input__input {
    display: block;
    flex: 1;
    min-width: 0;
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
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-text-input__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-text-input__input::placeholder {
    color: var(--color-text-secondary);
  }

  /* 官方 styles.inputDisabled */
  .astryx-text-input__input--disabled {
    cursor: default;
  }

  /* 官方 startIcon 槽 */
  .astryx-text-input__start-icon {
    display: inline-flex;
    align-items: center;
  }
}
</style>
