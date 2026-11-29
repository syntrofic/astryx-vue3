<template>
  <NumberInputSurface :has-field-box="!inputGroup" :field-props="fieldProps">
    <div
      ref="containerEl"
      v-bind="inputGroup ? inputGroupItemProps : {}"
      :class="wrapperClass"
      :data-size="size"
      :data-status="fieldStatus?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :data-readonly="isReadOnly ? 'readonly' : undefined"
      :style="controlStyle"
      @click="handleWrapperClick"
      @mouseup="handleWrapperMouseUp">
      <span v-if="hasStartIcon" class="astryx-number-input__start-icon">
        <StartIcon v-if="hasPropIcon" />
        <slot v-else name="start-icon" />
      </span>
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <input
        ref="inputEl"
        v-bind="inputAttrs()"
        :id="id"
        :name="isDisabled || formatValue || isDraftKeptAtBlur ? undefined : htmlName"
        type="text"
        :inputmode="isIntegerOnly ? 'numeric' : 'decimal'"
        role="spinbutton"
        :autocomplete="autoComplete"
        :value="displayValue"
        :placeholder="placeholder"
        :aria-disabled="isDisabled ? 'true' : undefined"
        :readonly="isReadOnly || isDisabled || undefined"
        :autofocus="hasAutoFocus"
        :data-autofocus="hasAutoFocus || undefined"
        :aria-valuemin="min ?? undefined"
        :aria-valuemax="max ?? undefined"
        :aria-valuenow="value ?? undefined"
        :aria-valuetext="value == null || !formatValue ? undefined : formattedValue"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="fieldStatus?.type === 'error' || shownEntryError != null ? 'true' : undefined"
        :aria-labelledby="inputLabelledBy"
        :class="inputClass"
        @input="handleInputChange"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="handleKeyDown" />
      <input
        v-if="htmlName && !isDisabled && (formatValue || isDraftKeptAtBlur)"
        type="hidden"
        :name="htmlName"
        :value="hiddenFormValue" />
      <span v-if="units" :id="unitsID" class="astryx-number-input__units">{{ units }}</span>
      <VisuallyHidden as="div" role="alert" aria-live="assertive">{{ alertMessage }}</VisuallyHidden>
      <NumberInputClearButton
        v-if="hasClear && value != null && !isDisabled && !isReadOnly"
        :label="clearLabel"
        :onClick="handleClear" />
      <template v-if="hasStatusTooltip">
        <button
          ref="statusButtonEl"
          type="button"
          class="astryx-number-input__status-button"
          :aria-label="statusButtonLabel"
          :aria-describedby="statusTooltipID"
          @click="statusTooltipPress.onClick"
          @blur="statusTooltipPress.onBlur">
          <Icon
            :icon="statusIconName"
            size="md"
            :color="fieldStatus!.type"
            v-bind="statusIconTheme" />
        </button>
        <Tooltip
          :id="statusTooltipID"
          :anchor="statusButtonEl"
          :is-open="statusTooltipOpen"
          :content="fieldStatus?.message"
          placement="above" />
      </template>
      <Icon
        v-else-if="showStatusIcon"
        :icon="statusIconName"
        size="md"
        :color="fieldStatus!.type"
        v-bind="statusIconTheme" />
      <div v-if="hasNumberSteppers" class="astryx-number-input__steppers">
        <button
          type="button"
          tabindex="-1"
          :aria-disabled="isDisabled || isReadOnly || !canIncrement || undefined"
          :aria-label="incrementLabel"
          :class="['astryx-number-input-stepper', 'astryx-number-input__stepper-button', (isDisabled || isReadOnly || !canIncrement) && 'astryx-number-input__stepper-button--disabled', interactionOverlayStyles.backgroundImage]"
          v-bind="stepperPressable"
          data-direction="increment"
          @pointerdown.prevent="startStepperHold(1, canIncrement, $event)"
          @contextmenu="handleStepperContextMenu"
          @pointerup="endStepperHold('release', $event.pointerId)"
          @pointercancel="endStepperHold('cancel', $event.pointerId)"
          @lostpointercapture="endStepperHold('cancel', $event.pointerId)"
          @click="handleStepperClick(1, canIncrement, $event)">
          <Icon
            icon="numberInput:stepperDown"
            size="xsm"
            color="inherit"
            class="astryx-number-input__increment-icon" />
        </button>
        <button
          type="button"
          tabindex="-1"
          :aria-disabled="isDisabled || isReadOnly || !canDecrement || undefined"
          :aria-label="decrementLabel"
          :class="['astryx-number-input-stepper', 'astryx-number-input__stepper-button', 'astryx-number-input__stepper-button--decrement', (isDisabled || isReadOnly || !canDecrement) && 'astryx-number-input__stepper-button--disabled', interactionOverlayStyles.backgroundImage]"
          v-bind="stepperPressable"
          data-direction="decrement"
          @pointerdown.prevent="startStepperHold(-1, canDecrement, $event)"
          @contextmenu="handleStepperContextMenu"
          @pointerup="endStepperHold('release', $event.pointerId)"
          @pointercancel="endStepperHold('cancel', $event.pointerId)"
          @lostpointercapture="endStepperHold('cancel', $event.pointerId)"
          @click="handleStepperClick(-1, canDecrement, $event)">
          <Icon icon="numberInput:stepperDown" size="xsm" color="inherit" />
        </button>
      </div>
    </div>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledTooltipID"
      :anchor="containerEl"
      :content="disabledMessage"
      focus-trigger="always"
      placement="above" />
  </NumberInputSurface>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/NumberInput/NumberInput.tsx（1628 行）
//   + numberInputCommit.ts（147 行）+ numberParser.ts（365 行）

/**
 * @file NumberInput.vue
 * @input props：value/defaultValue + min/max/step/isIntegerOnly/formatValue/units/
 *   hasNumberSteppers/hasClear/status/… + Field 家族样式
 * @output 数字输入：Field 外壳 + 可视控制盒 `.astryx-number-input`（data-size/status/
 *   disabled/readonly）+ 文本型 `<input role="spinbutton">`（草稿编辑、提交时校验/clamp）+
 *   可选步进列（increment/decrement 两个 button）+ units + 清除按钮。
 * @position Tier 3 输入控件。
 *
 */

import {useSize} from '../SizeContext';
import {
  computed,
  defineComponent,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
  type VNodeChild,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Icon, renderIconSlot, type IconName} from '../Icon';
import {Tooltip} from '../Tooltip';
import {VisuallyHidden} from '../VisuallyHidden';
import {useFieldInputStyling, useResolvedRequired, type FieldProps} from '../Field';
import {groupStyles, inputGroupItemProps, InputGroupInternalContext, useInputGroupContext} from '../InputGroup';
import {useControllableState} from '../../composables';
import {registerEnglishFallback, useComponentTranslator, useLocale} from '../../i18n';
import english from '../../i18n/generated-english/NumberInput/NumberInput.generated';
import inputStatusIconEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';
import NumberInputSurface from './NumberInputSurface.vue';
import NumberInputClearButton from './NumberInputClearButton.vue';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {lockSelection, locksSelectionFor} from '../../composables/gestures/selectionLock';
import {isSameEntryError, useEntryErrorReport} from '../../composables/useEntryErrorReport';
import {useInputContainer} from '../../composables/useInputContainer';
import {useMobileKeyboard} from '../../composables/useMobileKeyboard';
import {useInputStatusTooltipPress} from '../../composables/useInputStatusIcon';
import {isImeKeyEvent} from '../../composables/platform';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {getSteppedValue, type StepDirection} from './NumberInput.step';
import {formatEditableNumber} from './NumberInput.numberParser';
import {
  getNumberInputRejection,
  parseNumberInput,
  resolveNumberInputCommit,
} from './NumberInput.numberInputCommit';
import type {NumberInputEntryError, NumberInputRuntimeProps} from './NumberInput.types';

defineOptions({name: 'AstryxNumberInput', inheritAttrs: false});

const props = withDefaults(defineProps<NumberInputRuntimeProps>(), {
  statusVariant: 'attached',
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isReadOnly: false,
  isIntegerOnly: false,
  isWheelEnabled: true,
  hasNumberSteppers: false,
  hasClear: false,
  hasAutoFocus: false,
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  'update:value': [value: number | null];
  change: [value: number | null];
  'entry-error-change': [error: NumberInputEntryError | null];
}>();

// 官方 NumberInput.tsx: `const locale = useLocale();`（Provider 感知；无 Provider
// 时 'en'）。locale 变化时数字格式化/解析（含分组符/小数符）随之变化。
registerEnglishFallback(english);
registerEnglishFallback(inputStatusIconEnglish);
const locale = useLocale();
const t = useComponentTranslator();

const attrs = useAttrs();
const {container} = useFieldInputStyling('NumberInput', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});

// ---------------------------------------------------------------------------
// 受控/非受控值
// ---------------------------------------------------------------------------
const [value, setValue] = useControllableState<number | null>({
  value: () => props.value,
  defaultValue: () => props.defaultValue ?? null,
  onChange: next => emit('update:value', next),
});

function onChange(next: number | null): void {
  setValue(next);
  emit('change', next);
}

// ---------------------------------------------------------------------------
// ids（官方 useId 顺序）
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
const unitsID = useId();

const inputGroup = useInputGroupContext();
const groupState = inject(InputGroupInternalContext, null);
const isDisabled = computed(() => props.isDisabled || !!toValue(groupState)?.isDisabled);
const isReadOnly = computed(() => props.isReadOnly);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const isIntegerOnly = computed(() => props.isIntegerOnly);

// ---------------------------------------------------------------------------
// 草稿与提交状态（官方 pendingInput / shownRejection / isDraftKeptAtBlur / isFocused）
// ---------------------------------------------------------------------------
const pendingInput = ref<string | null>(null);
const holdDraft = ref<number | null>(null);
const isFocused = ref(false);
const shownRejection = ref<NumberInputEntryError | null>(null);
const isDraftKeptAtBlur = ref(false);

const rejectionRules = computed(() => ({
  min: props.min,
  max: props.max,
  isIntegerOnly: props.isIntegerOnly,
  locale: locale.value,
}));

const formattedValue = computed(() => {
  const current = value.value;
  if (current == null) return '';
  return props.formatValue?.(current) ?? String(current);
});

const displayValue = computed(() => {
  if (holdDraft.value !== null) return formatEditableNumber(holdDraft.value, locale.value);
  if (pendingInput.value !== null) return pendingInput.value;
  const current = value.value;
  if (current == null) return '';
  return isFocused.value ? formatEditableNumber(current, locale.value) : formattedValue.value;
});

const hiddenFormValue = computed(() => {
  const current = value.value;
  if (current == null) return '';
  return !props.formatValue && isFocused.value
    ? formatEditableNumber(current, locale.value)
    : String(current);
});

const valueForStepping = computed<number | null>(() => {
  if (pendingInput.value === null) return value.value;
  if (pendingInput.value.trim() === '') return null;
  return parseNumberInput(pendingInput.value, {
    min: props.min,
    max: props.max,
    isIntegerOnly: isIntegerOnly.value,
    locale: locale.value,
  }) ?? value.value;
});

// ---------------------------------------------------------------------------
// 条目错误和播报
// ---------------------------------------------------------------------------
const invalidNumberMessage = computed(() => t('@astryx.numberInput.invalidNumber'));
const entryError = computed(() => (isDisabled.value ? null : shownRejection.value));
const shownEntryError = computed(() => (holdDraft.value === null ? entryError.value : null));

const forwardEntryError = (error: NumberInputEntryError | null) => emit('entry-error-change', error);
const {fieldStatus, alertMessage, reportEntryError} = useEntryErrorReport({
  entryError,
  rejectionMessage: () => shownEntryError.value !== null ? invalidNumberMessage.value : null,
  status: () => props.status,
  isStatusAnnounced: () => inputGroup.value === null,
  callerErrorPrecedence: 'always',
  getEntryErrorCallback: () => props.onEntryErrorChange ? forwardEntryError : undefined,
});

function toEntryError(
  text: string,
  rejection: ReturnType<typeof getNumberInputRejection>,
): NumberInputEntryError | null {
  if (rejection == null) return null;
  return rejection.kind === 'unreadable'
    ? {kind: 'unreadable', text}
    : {kind: rejection.kind, text, value: rejection.value};
}

// 字段禁用时丢弃草稿（官方渲染期同步）
watch(isDisabled, disabled => {
  if (!disabled) return;
  pendingInput.value = null;
  shownRejection.value = null;
  isDraftKeptAtBlur.value = false;
});

watch([value, shownRejection, rejectionRules], ([next, rejection, rules], [previous, previousRejection, previousRules]) => {
  // A value arriving in the same update as a kept rejection lets its text stand.
  if (!Object.is(next, previous) && rejection === previousRejection &&
      (rejection !== null || isDraftKeptAtBlur.value)) {
    pendingInput.value = null;
    shownRejection.value = null;
    isDraftKeptAtBlur.value = false;
  } else if (rules !== previousRules && rejection !== null && pendingInput.value !== null) {
    const text = pendingInput.value;
    const judged = toEntryError(text, getNumberInputRejection(text, rules));
    if (!isSameEntryError(judged, rejection)) shownRejection.value = judged;
  }
});

function endDraft(): void {
  pendingInput.value = null;
  shownRejection.value = null;
  isDraftKeptAtBlur.value = false;
  reportEntryError(null);
}

// ---------------------------------------------------------------------------
// 状态图标（attached 显示；tooltip 变体改为可聚焦按钮 + 可见浮层；detached 不显示）
// ---------------------------------------------------------------------------
const STATUS_ICON: Record<'warning' | 'error' | 'success', IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};
const showStatusIcon = computed(
  () => !inputGroup.value && fieldStatus.value != null && props.statusVariant !== 'detached',
);
const statusIconName = computed(() =>
  fieldStatus.value ? STATUS_ICON[fieldStatus.value.type] ?? 'error' : 'error',
);
const statusIconTheme = computed(() =>
  themeProps('input-status-icon', {
    size: 'md',
    status: fieldStatus.value?.type,
  }),
);

// tooltip 变体：可聚焦状态按钮 + 可见浮层（官方 useInputStatusIcon.tsx）
const statusTooltipID = useId();
const hasStatusTooltip = computed(
  () => !inputGroup.value && props.statusVariant === 'tooltip' && !!fieldStatus.value?.message,
);
const statusTooltipPress = useInputStatusTooltipPress(hasStatusTooltip);
const statusTooltipOpen = statusTooltipPress.open;
const statusButtonLabel = computed(() => {
  const type = fieldStatus.value?.type;
  return type ? t(`@astryx.input.statusButton.${type}`) : '';
});
const statusButtonEl = ref<HTMLButtonElement | null>(null);
const disabledTooltipID = useId();
const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);

// ---------------------------------------------------------------------------
// aria 连线（官方 getInputARIA：description / status message / units）
// ---------------------------------------------------------------------------
const ariaDescribedByProp = computed(
  () => attrs['aria-describedby'] as string | undefined,
);
const ariaLabelledByProp = computed(
  () => attrs['aria-labelledby'] as string | undefined,
);

const inputAria = computed(() =>
  getInputARIA(inputLabelID, [
    props.description ? descriptionID : null,
    !inputGroup.value && props.statusVariant !== 'tooltip' && fieldStatus.value?.message
      ? statusMessageID
      : null,
    hasStatusTooltip.value ? statusTooltipID : null,
    props.units ? unitsID : null,
    showsDisabledMessage.value ? disabledTooltipID : null,
  ], inputGroup.value),
);

const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? joinAriaIDs(inputAria.value.ariaLabelledBy ?? fieldLabelID, ariaLabelledByProp.value)
    : inputAria.value.ariaLabelledBy,
);

const resolvedDescribedBy = computed(
  () =>
    [ariaDescribedByProp.value, inputAria.value.ariaDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined,
);

// ---------------------------------------------------------------------------
// Field 外壳
// ---------------------------------------------------------------------------
const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  labelIcon: props.labelIcon,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  labelID: ariaLabelledByProp.value != null ? fieldLabelID : undefined,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: isDisabled.value,
  status: fieldStatus.value
    ? {
        type: fieldStatus.value.type,
        message: fieldStatus.value.message,
        messageID: fieldStatus.value.message ? statusMessageID : undefined,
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
// 控制盒
// ---------------------------------------------------------------------------
const wrapperTheme = computed(() =>
  themeProps('number-input', {
    size: size.value,
    status: fieldStatus.value?.type ?? null,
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
    'astryx-number-input__wrapper',
    props.hasNumberSteppers && 'astryx-number-input__wrapper--with-steppers',
    isDisabled.value && 'astryx-field-input__box--disabled',
    isDisabled.value && 'astryx-field-input__ring',
    fieldStatus.value && `astryx-field-input__box--status-${fieldStatus.value.type}`,
    fieldStatus.value &&
      !isDisabled.value &&
      `astryx-field-input__box--status-hover-${fieldStatus.value.type}`,
    fieldStatus.value &&
      `astryx-field-input__box--status-focus-within-${fieldStatus.value.type}`,
    inputGroup.value && groupStyles.inGroup,
    props.controlClassName,
  ),
);

const controlStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const inputClass = computed(() =>
  cx(
    'astryx-number-input__input',
    isDisabled.value && 'astryx-number-input__input--disabled',
    shownEntryError.value != null && 'astryx-number-input__input--invalid',
  ),
);

// ---------------------------------------------------------------------------
// startIcon
// ---------------------------------------------------------------------------
const slots = useSlots();
const hasPropIcon = computed(() => props.startIcon != null && props.startIcon !== '' && typeof props.startIcon !== 'boolean');
const hasStartIcon = computed(() => hasPropIcon.value || !!slots['start-icon']);
const StartIcon = defineComponent({
  setup: () => () => renderIconSlot(props.startIcon as VNodeChild, {size: 'sm', color: 'secondary'}),
});

// ---------------------------------------------------------------------------
// 步进
// ---------------------------------------------------------------------------
const stepperPressable = usePressFeedback();
const stepperBase = computed(() => holdDraft.value ?? valueForStepping.value);
const canIncrement = computed(() => getNextValue(1, stepperBase.value) !== stepperBase.value);
const canDecrement = computed(() => getNextValue(-1, stepperBase.value) !== stepperBase.value);

function getNextValue(direction: StepDirection, currentValue = valueForStepping.value): number | null {
  return getSteppedValue({
    currentValue,
    direction,
    min: props.min,
    max: props.max,
    step: props.step,
    isIntegerOnly: isIntegerOnly.value,
  });
}

function stepValue(direction: StepDirection): void {
  if (isDisabled.value || isReadOnly.value) return;
  const nextValue = getNextValue(direction);
  if (nextValue == null) return;
  endDraft();
  if (nextValue !== value.value) onChange(nextValue);
}

const STEPPER_HOLD = {delayMs: 500, firstIntervalMs: 250, acceleration: 0.9, minIntervalMs: 50};

type StepperHold = {
  pointerId: number;
  timer: ReturnType<typeof setTimeout> | null;
  held: number | null;
  intervalMs: number;
  isFrozen: boolean;
  unlockSelection: (() => void) | null;
};

let stepperHold: StepperHold | null = null;
let clickAfterHold = false;
let cancelledHoldPointer: number | null = null;

function clearHoldTimer(hold: StepperHold): void {
  if (hold.timer === null) return;
  clearTimeout(hold.timer);
  hold.timer = null;
}

function cancelStepperHold(): void {
  const hold = stepperHold;
  if (hold === null) return;
  stepperHold = null;
  cancelledHoldPointer = hold.held === null ? null : hold.pointerId;
  clearHoldTimer(hold);
  hold.unlockSelection?.();
  holdDraft.value = null;
}

watch([isDisabled, isReadOnly], ([disabled, readOnly]) => {
  if (stepperHold === null || !(disabled || readOnly)) return;
  stepperHold.isFrozen = true;
  clearHoldTimer(stepperHold);
}, {flush: 'sync'});
watch(() => props.hasNumberSteppers, enabled => {
  if (!enabled) cancelStepperHold();
}, {flush: 'sync'});

function startStepperHold(
  direction: StepDirection,
  canStep: boolean,
  event: PointerEvent,
): void {
  clickAfterHold = false;
  if (cancelledHoldPointer === event.pointerId) cancelledHoldPointer = null;
  cancelStepperHold();
  if (
    event.button !== 0 ||
    event.pointerType === 'touch' ||
    !canStep ||
    isDisabled.value ||
    isReadOnly.value
  ) {
    return;
  }
  const first = getNextValue(direction);
  if (first === null) return;
  const button = event.currentTarget as HTMLButtonElement;
  button.setPointerCapture?.(event.pointerId);
  const grid = {direction, min: props.min, max: props.max, step: props.step, isIntegerOnly: isIntegerOnly.value};
  const hold: StepperHold = {
    pointerId: event.pointerId,
    timer: null,
    held: null,
    intervalMs: STEPPER_HOLD.firstIntervalMs,
    isFrozen: false,
    unlockSelection: locksSelectionFor(event.pointerType) ? lockSelection([button], event.target) : null,
  };
  const repeat = (): void => {
    const next = hold.held === null ? first : getSteppedValue({currentValue: hold.held, ...grid});
    if (next === null || next === hold.held) {
      hold.timer = null;
      return;
    }
    hold.held = next;
    holdDraft.value = next;
    hold.timer = setTimeout(repeat, hold.intervalMs);
    hold.intervalMs = Math.max(STEPPER_HOLD.minIntervalMs, hold.intervalMs * STEPPER_HOLD.acceleration);
  };
  hold.timer = setTimeout(repeat, STEPPER_HOLD.delayMs);
  stepperHold = hold;
}

function handleStepperContextMenu(event: MouseEvent): void {
  const hold = stepperHold;
  if (hold === null) return;
  if (hold.unlockSelection !== null) {
    event.preventDefault();
    return;
  }
  cancelStepperHold();
  cancelledHoldPointer = hold.pointerId;
  clickAfterHold = true;
}

function endStepperHold(end: 'release' | 'cancel', pointerId: number): void {
  const hold = stepperHold;
  if (hold === null || hold.pointerId !== pointerId) {
    if (cancelledHoldPointer === pointerId) {
      cancelledHoldPointer = null;
      if (end === 'release') clickAfterHold = true;
    }
    return;
  }
  stepperHold = null;
  clearHoldTimer(hold);
  hold.unlockSelection?.();
  if (hold.held === null) return;
  clickAfterHold = end === 'release';
  holdDraft.value = null;
  if (hold.isFrozen || isDisabled.value || isReadOnly.value) return;
  endDraft();
  if (hold.held !== value.value) onChange(hold.held);
}

function handleStepperClick(
  direction: StepDirection,
  canStep: boolean,
  event: MouseEvent,
): void {
  const isAfterHold = clickAfterHold;
  clickAfterHold = false;
  if (isAfterHold && event.detail > 0) {
    inputEl.value?.focus();
    return;
  }
  if (isDisabled.value || isReadOnly.value || !canStep) return;
  inputEl.value?.focus();
  stepValue(direction);
}

// ---------------------------------------------------------------------------
// 清除
// ---------------------------------------------------------------------------
const clearLabel = computed(() => t('@astryx.numberInput.clearLabel', {label: props.label}));
const incrementLabel = computed(() =>
  t('@astryx.numberInput.incrementLabel', {label: props.label}),
);
const decrementLabel = computed(() =>
  t('@astryx.numberInput.decrementLabel', {label: props.label}),
);

function handleClear(event?: MouseEvent): void {
  if (props.hasClear) onChange(null);
  endDraft();
  if (event == null || event.detail === 0) {
    inputEl.value?.focus();
  } else {
    inputEl.value?.focus({preventScroll: true});
  }
}

// ---------------------------------------------------------------------------
// 输入 / 焦点 / 键盘
// ---------------------------------------------------------------------------
const inputEl = ref<HTMLInputElement | null>(null);
useMobileKeyboard(inputEl);
const containerEl = ref<HTMLDivElement | null>(null);

function handleInputChange(event: Event): void {
  if (isDisabled.value || isReadOnly.value) return;
  const text = (event.target as HTMLInputElement).value;
  pendingInput.value = text;
  isDraftKeptAtBlur.value = false;
  if (
    shownRejection.value !== null &&
    getNumberInputRejection(text, rejectionRules.value) === null
  ) {
    shownRejection.value = null;
    reportEntryError(null);
  }
}

function handleFocus(event: FocusEvent): void {
  const input = event.currentTarget as HTMLInputElement;
  const editableText = pendingInput.value ?? (value.value === null ? '' : formatEditableNumber(value.value, locale.value));
  const shouldReselect = input.value.length > 0 && input.value !== editableText &&
    input.selectionStart === 0 && input.selectionEnd === input.value.length;
  isFocused.value = true;
  props.onFocus?.(event);
  if (shouldReselect && inputEl.value === input) {
    input.value = editableText;
    input.setSelectionRange(0, editableText.length);
  }
}

function commitPendingInput(trigger: 'blur' | 'Enter'): void {
  if (pendingInput.value === null) return;
  if (isDisabled.value) {
    endDraft();
    return;
  }
  const rejection = toEntryError(
    pendingInput.value,
    getNumberInputRejection(pendingInput.value, rejectionRules.value),
  );
  if (rejection != null) {
    shownRejection.value = rejection;
    reportEntryError(rejection);
    if (trigger === 'blur') isDraftKeptAtBlur.value = true;
    return;
  }
  shownRejection.value = null;
  isDraftKeptAtBlur.value = false;
  reportEntryError(null);

  const decision = resolveNumberInputCommit(pendingInput.value, {
    ...rejectionRules.value,
    hasClear: props.hasClear,
  });
  if (
    trigger === 'blur' ||
    (decision.type === 'commit' && decision.didClamp)
  ) {
    pendingInput.value = null;
  }

  if (decision.type === 'clear') {
    if (props.hasClear && value.value != null) onChange(null);
  } else if (decision.type === 'commit' && decision.value !== value.value) {
    onChange(decision.value);
  }
}

function handleBlur(event: FocusEvent): void {
  commitPendingInput('blur');
  isFocused.value = false;
  props.onBlur?.(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (isDisabled.value) {
    if (event.key === 'Enter') event.preventDefault();
    return;
  }
  if (isImeKeyEvent(event)) return;
  const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  if (!hasModifier && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    props.onKeyDown?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    stepValue(event.key === 'ArrowUp' ? 1 : -1);
    return;
  }
  if (event.key === 'Enter') {
    commitPendingInput('Enter');
    props.onEnter?.();
  }
  props.onKeyDown?.(event);
}

// 官方 wheel：聚焦时滚动步进（非 passive 监听，阻止页面滚动）
function handleWheel(event: WheelEvent): void {
  const input = inputEl.value;
  if (
    !input || input.ownerDocument.activeElement !== input ||
    isDisabled.value ||
    isReadOnly.value ||
    event.deltaY === 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  stepValue(event.deltaY < 0 ? 1 : -1);
}

watch([inputEl, () => props.isWheelEnabled], ([input, enabled], _, cleanup) => {
  if (!input || !enabled) return;
  input.addEventListener('wheel', handleWheel, {passive: false});
  cleanup(() => input.removeEventListener('wheel', handleWheel));
}, {flush: 'post'});

const {onClick: handleWrapperClick, onMouseUp: handleWrapperMouseUp} =
  useInputContainer({
    containerRef: containerEl,
    inputRef: inputEl,
    disabled: () => isDisabled.value,
  });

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
    'onFocus',
    'onBlur',
  ]);
  for (const [key, raw] of Object.entries(withholdCallerHandlers(attrs, isDisabled.value))) {
    if (skip.has(key)) continue;
    out[key] = raw;
  }
  return out;
}

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  select: () => inputEl.value?.select(),
});

onMounted(() => {
  if (props.hasAutoFocus) inputEl.value?.focus();
});

onBeforeUnmount(() => {
  cancelStepperHold();
});
</script>

<style>
@layer astryx-base {
  /* 官方 useInputStatusIcon styles.statusButton：tooltip 变体的可聚焦状态按钮 */
  .astryx-number-input__status-button {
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

  .astryx-number-input__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }


  /* 官方 NumberInput.tsx styles.wrapper（padding 走公开主题变量链） */
  .astryx-number-input__wrapper {
    z-index: 1;
    padding-top: var(--astryx-number-input-padding-block-start, var(--astryx-number-input-padding, var(--spacing-1)));
    padding-bottom: var(--astryx-number-input-padding-block-end, var(--astryx-number-input-padding, var(--spacing-1)));
    padding-inline-start: var(--astryx-number-input-padding-inline-start, var(--astryx-number-input-padding-inline, var(--astryx-number-input-padding, var(--spacing-2))));
    padding-inline-end: var(--astryx-number-input-padding-inline-end, var(--astryx-number-input-padding-inline, var(--astryx-number-input-padding, var(--spacing-2))));
  }
  .astryx-number-input__wrapper--with-steppers {
    padding-inline-end: 0;
  }
  @media (pointer: coarse) {
    .astryx-number-input__wrapper--with-steppers {
      padding-inline-end: var(--astryx-number-input-padding-inline-end, var(--astryx-number-input-padding-inline, var(--astryx-number-input-padding, var(--spacing-2))));
    }
  }

  /* 官方 sizeStyles：高度（wrapper 上按 data-size 选择） */
  .astryx-number-input[data-size='sm'] {
    height: var(--size-element-sm);
  }
  .astryx-number-input[data-size='md'] {
    height: var(--size-element-md);
  }
  .astryx-number-input[data-size='lg'] {
    height: var(--size-element-lg);
  }

  /* 官方 styles.input */
  .astryx-number-input__input {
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
      .astryx-number-input__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-number-input__input::placeholder {
    color: var(--color-text-secondary);
  }
  .astryx-number-input__input--disabled {
    cursor: default;
  }
  .astryx-number-input__input--invalid {
    color: var(--color-text-secondary);
  }

  /* 官方 styles.units */
  .astryx-number-input__units {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }

  /* 官方 styles.numberSteppers */
  .astryx-number-input__steppers {
    align-self: stretch;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    width: var(--spacing-4);
    margin-top: calc(-1 * var(--astryx-number-input-padding-block-start, var(--astryx-number-input-padding, var(--spacing-1))));
    margin-bottom: calc(-1 * var(--astryx-number-input-padding-block-end, var(--astryx-number-input-padding, var(--spacing-1))));
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border-emphasized);
    overflow: hidden;
    border-start-end-radius: var(--_field-radius);
    border-end-end-radius: var(--_field-radius);
  }
  @media (pointer: coarse) {
    .astryx-number-input__steppers {
      display: none;
    }
  }

  /* 官方 styles.numberStepperButton */
  .astryx-number-input__stepper-button {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 0;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    color: var(--color-icon-secondary);
    background-color: var(--color-background-surface);
    cursor: pointer;
    outline: none;
  }
  .astryx-number-input__stepper-button--disabled {
    color: var(--color-icon-disabled);
    cursor: default;
    background-image: none;
  }
  .astryx-number-input__stepper-button--decrement {
    border-top-width: var(--border-width);
    border-top-style: solid;
    border-top-color: var(--color-border-emphasized);
  }
  .astryx-number-input__increment-icon {
    transform: rotate(180deg);
  }

  .astryx-number-input__start-icon {
    display: inline-flex;
    align-items: center;
  }
}
</style>
