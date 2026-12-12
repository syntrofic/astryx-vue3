<template>
  <TimeInputSurface :has-field-box="!inputGroup" :field-props="fieldProps">
    <div
      ref="containerEl"
      v-bind="inputGroup ? inputGroupItemProps : {}"
      :class="wrapperClass"
      :data-size="size"
      :data-status="fieldStatus?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :style="controlStyle"
      @click="handleSurfaceWrapperClick"
      @mouseup="handleSurfaceWrapperMouseUp">
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <VisuallyHidden v-if="inputGroup && description" :id="descriptionID" as="div">{{ description }}</VisuallyHidden>
      <VisuallyHidden v-if="inputGroup && fieldStatus?.message && statusVariant !== 'tooltip'"
        :id="statusMessageID" as="div">{{ fieldStatus.message }}</VisuallyHidden>
      <div v-if="surface === 'typed'" class="astryx-time-input__icon">
        <Icon icon="clock" size="sm" color="secondary" />
      </div>
      <button
        v-else-if="surface === 'sheet'"
        type="button"
        class="astryx-time-input__sheet-icon-button"
        tabindex="-1"
        :aria-label="t('@astryx.timeInput.openPicker', {label})"
        :aria-disabled="isPickerDisabled || undefined"
        @click="openPicker">
        <Icon icon="clock" size="sm" color="secondary" />
      </button>
      <NativeTimeSegment
        v-if="surface === 'native'"
        ref="nativeTimeSegment"
        :id="id"
        :value="shownValue"
        :placeholder="pickerPlaceholder"
        :open-picker-label="t('@astryx.timeInput.openPicker', {label})"
        :aria-labelled-by="controlLabelledBy"
        :aria-described-by="resolvedDescribedBy"
        :has-auto-focus="hasAutoFocus"
        :hour-format="hourFormat"
        :min="min"
        :max="max"
        :is-effectively-disabled="isDisabled"
        :is-effectively-required="isEffectivelyRequired"
        :is-busy="isBusy"
        :is-rejected="typedTime.isSurfaceRejectionShown.value"
        :status-type="fieldStatus?.type"
        :alert-message="alertMessage"
        :control-props="nativeSegmentProps"
        @update:value="fireChange"
        @rejected-change="typedTime.setSurfaceRejected"
        @commit="typedTime.commitSurface" />
      <input class="astryx-text__page-align" :dir="(inputAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
        v-else
        ref="inputEl"
        v-bind="{...inputAttrs, ...(surface === 'sheet' ? sheetInputAttrs : {})}"
        :id="id"
        type="text"
        :name="surface === 'typed' && isNameOnHiddenInput ? undefined : nameAttr"
        :value="surface === 'sheet' ? sheetDisplayValue : displayValue"
        :placeholder="surface === 'sheet' ? pickerPlaceholder : displayPlaceholder"
        :aria-disabled="(surface === 'sheet' ? isPickerDisabled : isDisabled) ? 'true' : undefined"
        :readonly="surface === 'sheet' || isDisabled || undefined"
        :autofocus="surface === 'typed' && hasAutoFocus"
        :data-autofocus="surface === 'typed' && hasAutoFocus || undefined"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="fieldStatus?.type === 'error' || isRejected ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :aria-labelledby="controlLabelledBy"
        :class="[inputClass, surface === 'sheet' && 'astryx-time-input__sheet-input']"
        @click="handleInputClick"
        @input="surface === 'typed' && handleInputChange($event)"
        @focus="handleSurfaceFocus"
        @blur="handleSurfaceBlur"
        @keydown="handleSurfaceKeyDown" />
      <input
        v-if="surface === 'typed' && nameAttr != null && isNameOnHiddenInput"
        type="hidden"
        :name="nameAttr"
        :form="formAttr"
        :value="shownValue ? formatDisplayTime(shownValue, hasSeconds) : ''" />
      <VisuallyHidden v-if="surface !== 'native'" as="div" role="alert" aria-live="assertive">{{ alertMessage }}</VisuallyHidden>
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <TimeInputClearButton
        v-if="hasClear && shownValue && !(surface === 'sheet' ? isPickerDisabled : isDisabled)"
        :label="clearLabel"
        :onClick="handleClear" />
      <TimeStatusIcon />
      <TouchTimeField
        v-if="surface === 'sheet'"
        ref="sheetEl"
        v-model:is-open="isSheetOpen"
        :label="label"
        :value="shownValue"
        :min="min"
        :max="max"
        :hour-format="hourFormat"
        :has-seconds="hasSeconds"
        :is-disabled="isPickerDisabled"
        :final-focus-ref="sheetFinalFocusRef"
        @commit="fireChange" />
    </div>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="disabledTooltipId"
      :anchor="containerEl"
      :content="disabledMessage"
      placement="above"
      focus-trigger="always" />
  </TimeInputSurface>
</template>

<script setup lang="ts">
import {getLocaleDirection} from '../../i18n';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TimeInput/TimeInput.tsx（1085 行）
//   + useTypedTime.ts（~380 行）+ utils/timeParser.ts + utils/timeFormat.ts

/**
 * @file TimeInput.vue
 * @input props：value/defaultValue + min/max/hasSeconds/hourFormat/increment/
 *   hasClear/status/presentation/… + Field 家族样式
 * @output 时间输入：Field 外壳，以及由 presentation 选择的文本、轮盘或系统时间控件。
 * @position Tier 3 输入控件。
 *
 */

import {useSize} from '../SizeContext';
import {
  computed,
  getCurrentInstance,
  inject,
  onMounted,
  ref,
  shallowRef,
  toValue,
  useAttrs,
  useId,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Icon} from '../Icon';
import {Tooltip} from '../Tooltip';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {inputDisabledFocusStyles, useFieldInputStyling, useResolvedRequired, type FieldProps} from '../Field';
import NativeTimeSegment from '../DateTimeInput/NativeTimeSegment.vue';
import {groupStyles, inputGroupItemProps, InputGroupInternalContext, useInputGroupContext} from '../InputGroup';
import {TOUCH_QUERY, useAnnounce, useBusyAnnouncement, useDevWarning, useMediaQuery} from '../../composables';
import {useFormLayoutContext} from '../FormLayout';
import {registerEnglishFallback, useComponentTranslator, useLocale} from '../../i18n';
import english from '../../i18n/generated-english/TimeInput/TimeInput.generated';
import TimeInputSurface from './TimeInputSurface.vue';
import TimeInputClearButton from './TimeInputClearButton.vue';
import TouchTimeField from './TouchTimeField.vue';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {isImeKeyEvent} from '../../composables/platform';
import {useInputContainer} from '../../composables/useInputContainer';
import {useInputStatusIcon} from '../../composables/useInputStatusIcon';
import {useTypedTime} from '../../composables/useTypedTime';
import {
  adjustTime,
  formatISOTime,
  isTimeInRange,
  type ISOTimeString,
} from '../../utils/timeParser';
import {formatLocaleTime, resolveHourFormat} from '../../utils/timeFormat';
import type {
  TimeInputEntryError,
  TimeInputProps,
} from './TimeInput.types';

defineOptions({name: 'AstryxTimeInput', inheritAttrs: false});

const props = withDefaults(defineProps<TimeInputProps>(), {
  statusVariant: 'attached',
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isLoading: false,
  hasSeconds: false,
  hasClear: false,
  hasAutoFocus: false,
  increment: 1,
});

const isTouch = useMediaQuery(TOUCH_QUERY, false);
useDevWarning(
  'TimeInput',
  '`nativePicker` is deprecated. Use `presentation` instead.',
  () => props.nativePicker !== undefined,
);
const surface = computed<'typed' | 'sheet' | 'native'>(() => {
  const legacy = props.nativePicker;
  const presentation = props.presentation ?? (
    legacy === 'always' ? 'native' : legacy === 'never' ? 'text-input' : 'adaptive-native'
  );
  if (presentation === 'bottom-sheet' || (presentation === 'adaptive-bottom-sheet' && isTouch.value)) {
    return 'sheet';
  }
  if (
    props.presentation === 'native' ||
    ((presentation === 'native' || (presentation === 'adaptive-native' && isTouch.value)) &&
      !props.hasSeconds && props.increment === 1)
  ) return 'native';
  return 'typed';
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  'update:value': [value: ISOTimeString | undefined];
  change: [value: ISOTimeString | undefined];
  'entry-error-change': [error: TimeInputEntryError | null];
}>();

// 官方 TimeInput.tsx: `const locale = useLocale();`（Provider 感知；
// 无 Provider 时 'en'，与官方一致）。locale 变化时占位符/解析/格式化都重算。
const locale = useLocale();
registerEnglishFallback(english);
const t = useComponentTranslator();
const announce = useAnnounce();
const formLayout = useFormLayoutContext();

const attrs = useAttrs();
const {container} = useFieldInputStyling('TimeInput', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});
const inputGroup = useInputGroupContext();
const groupState = inject(InputGroupInternalContext, null);

const nativeAttrs = computed(() => {
  const {
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': ariaLabelledBy,
    onFocus,
    onBlur,
    onKeydown,
    onKeyDown,
    onClick,
    class: _class,
    style: _style,
    className: _className,
    xstyle: _xstyle,
    ...rest
  } = attrs;
  return {
    id: id as string | undefined,
    ariaDescribedBy: ariaDescribedBy as string | undefined,
    ariaLabelledBy: ariaLabelledBy as string | undefined,
    onFocus: onFocus as ((event: FocusEvent) => void) | undefined,
    onBlur: onBlur as ((event: FocusEvent) => void) | undefined,
    onKeyDown: (onKeydown ?? onKeyDown) as ((event: KeyboardEvent) => void) | undefined,
    onClick: onClick as ((event: MouseEvent) => void) | undefined,
    rest,
  };
});

const controlProps = computed(() =>
  withholdCallerHandlers(nativeAttrs.value.rest, isDisabled.value),
);

/** 官方 chainEventHandlers(preventDisabledEnter, onKeyDownProp)。 */
function handleNativeSegmentKeyDown(event: KeyboardEvent): void {
  if (isDisabled.value && event.key === 'Enter') event.preventDefault();
  nativeAttrs.value.onKeyDown?.(event);
}

const nativeSegmentProps = computed(() => ({
  ...controlProps.value,
  onFocus: nativeAttrs.value.onFocus,
  onBlur: nativeAttrs.value.onBlur,
  onKeydown: handleNativeSegmentKeyDown,
  onClick: isDisabled.value ? undefined : nativeAttrs.value.onClick,
}));
const nameAttr = computed(() => nativeAttrs.value.rest.name as string | undefined);
const formAttr = computed(() => nativeAttrs.value.rest.form as string | undefined);

// ---------------------------------------------------------------------------
// 受控/非受控值
// ---------------------------------------------------------------------------
const instance = getCurrentInstance();
const internalValue = ref(props.defaultValue);
const value = computed(() => {
  // Read both reactive values so an explicit undefined is still controlled.
  const external = props.value;
  const internal = internalValue.value;
  return Object.hasOwn(instance?.vnode.props ?? {}, 'value') ? external : internal;
});

const pendingAction = shallowRef<{value: ISOTimeString | undefined} | null>(null);
let pendingActionCount = 0;
const shownValue = computed(() => pendingAction.value == null ? value.value : pendingAction.value.value);

function fireChange(next: ISOTimeString | undefined): void {
  if (!Object.hasOwn(instance?.vnode.props ?? {}, 'value')) internalValue.value = next;
  emit('update:value', next);
  emit('change', next);
  if (props.changeAction) {
    const action = props.changeAction;
    pendingActionCount += 1;
    pendingAction.value = {value: next};
    void runChangeAction();
    async function runChangeAction() {
      try {
        await action(next);
      } catch (error) {
        const handler = instance?.appContext.config.errorHandler;
        if (handler) handler(error, instance?.proxy ?? null, 'TimeInput changeAction');
        else console.error(error);
      } finally {
        pendingActionCount -= 1;
        if (pendingActionCount === 0) pendingAction.value = null;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// ids
// ---------------------------------------------------------------------------
const generatedID = useId();
const id = computed(() => nativeAttrs.value.id ?? generatedID);
const fieldLabelID = useId();
const inputLabelID = useId();
const descriptionID = useId();
const statusMessageID = useId();

const isDisabled = computed(() => props.isDisabled || !!toValue(groupState)?.isDisabled);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});
const isBusy = computed(() => props.isLoading || (pendingAction.value != null && shownValue.value !== value.value));
const isPickerDisabled = computed(() => isDisabled.value || (surface.value === 'sheet' && props.isLoading));

// ---------------------------------------------------------------------------
// 小时制 / 显示格式化
// ---------------------------------------------------------------------------
const hourFormat = computed(() => resolveHourFormat(locale.value, props.hourFormat));
const pickerPlaceholder = computed(() => props.placeholder ?? t('@astryx.timeInput.placeholder'));
const sheetDisplayValue = computed(() => shownValue.value
  ? formatDisplayTime(shownValue.value, props.hasSeconds)
  : '');

function formatDisplayTime(
  time: ISOTimeString,
  includeSeconds: boolean,
): string {
  return formatLocaleTime(time, locale.value, hourFormat.value, includeSeconds);
}

// ---------------------------------------------------------------------------
// 草稿编辑
// ---------------------------------------------------------------------------
const isFocused = ref(false);
const forwardEntryError = (error: TimeInputEntryError | null) => emit('entry-error-change', error);
const typedTime = useTypedTime({
  value,
  locale,
  hourFormat,
  hasSeconds: () => props.hasSeconds,
  min: () => props.min,
  max: () => props.max,
  isDisabled,
  isLocked: () => isDisabled.value || isBusy.value,
  hasTypedField: () => surface.value === 'typed',
  errorMessage: () => t('@astryx.timeInput.invalidTime'),
  isStatusAnnounced: () => !inputGroup.value || (props.status?.type === 'error' && !!props.status.message),
  status: () => props.status,
  entryErrorBehavior: () => props.entryErrorBehavior ?? formLayout.value.defaultEntryErrorBehavior ?? 'complete',
  getEntryErrorCallback: () => props.onEntryErrorChange ? forwardEntryError : undefined,
});
const {pendingInput, alertMessage, isRejected, isNameOnHiddenInput} = typedTime;
const fieldStatus = computed(() => inputGroup.value ? props.status : typedTime.fieldStatus.value);

// 展示值：草稿优先，否则格式化已提交值
const displayValue = computed(() => {
  if (pendingInput.value !== null) return pendingInput.value;
  return shownValue.value ? formatDisplayTime(shownValue.value, props.hasSeconds) : '';
});

// 受控语义：显示值变化且没有草稿时把 DOM 值拉回显示值
watch(displayValue, next => {
  const input = inputEl.value;
  if (surface.value === 'typed' && input != null && pendingInput.value === null && input.value !== next) {
    input.value = next;
  }
});

const displayPlaceholder = computed(() => {
  if (!isDisabled.value && isFocused.value && !displayValue.value) {
    return hourFormat.value === '12h'
      ? t('@astryx.dateTimeInput.timeHint12h')
      : t('@astryx.dateTimeInput.timeHint24h');
  }
  return props.placeholder ?? t('@astryx.timeInput.placeholder');
});

watch([inputGroup, () => props.status?.message, () => props.status?.type], ([group, message, type]) => {
  if (group && message) announce(message, type === 'error' ? 'assertive' : 'polite');
}, {immediate: true, flush: 'post'});

// ---------------------------------------------------------------------------
// 状态图标（attached 显示；tooltip 变体改为可聚焦按钮 + 可见浮层；detached 不显示）
// ---------------------------------------------------------------------------
const {statusIcon, describedBy: statusTooltipID} = useInputStatusIcon(() => ({
  status: fieldStatus.value,
  statusVariant: props.statusVariant,
  isInGroup: !!inputGroup.value,
}));
const TimeStatusIcon = () => statusIcon.value;
const disabledTooltipId = useId() + '-description';
const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);

// ---------------------------------------------------------------------------
// aria 连线
// ---------------------------------------------------------------------------
const inputAria = computed(() =>
  getInputARIA(inputLabelID, [
    props.description ? descriptionID : null,
    props.statusVariant !== 'tooltip' && fieldStatus.value?.message
      ? statusMessageID
      : null,
    statusTooltipID.value,
    showsDisabledMessage.value ? disabledTooltipId : null,
  ], inputGroup.value),
);

const controlLabelledBy = computed(() =>
  nativeAttrs.value.ariaLabelledBy != null
    ? joinAriaIDs(
        inputAria.value.ariaLabelledBy ?? fieldLabelID,
        nativeAttrs.value.ariaLabelledBy,
      )
    : inputAria.value.ariaLabelledBy,
);

const resolvedDescribedBy = computed(
  () =>
    [
      inputAria.value.ariaDescribedBy,
      nativeAttrs.value.ariaDescribedBy,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
);

// ---------------------------------------------------------------------------
// Field 外壳
// ---------------------------------------------------------------------------
const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  labelID: nativeAttrs.value.ariaLabelledBy != null ? fieldLabelID : undefined,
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
  themeProps('time-input', {
    size: size.value,
    status: fieldStatus.value?.type ?? null,
    disabled: isDisabled.value ? 'disabled' : null,
  }),
);

const wrapperClass = computed(() =>
  cx(
    wrapperTheme.value.class,
    'astryx-field-input__box',
    'astryx-field-input__box--text-field',
    `astryx-field-input__box--size-${size.value}`,
    isDisabled.value && 'astryx-field-input__box--disabled',
    isDisabled.value && inputDisabledFocusStyles.withinRing,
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
    'astryx-time-input__input',
    isDisabled.value && 'astryx-time-input__input--disabled',
    isRejected.value && 'astryx-time-input__input--invalid',
  ),
);

const clearLabel = computed(() => t('@astryx.timeInput.clearLabel', {label: props.label}));

// ---------------------------------------------------------------------------
// 输入 / 焦点 / 键盘
// ---------------------------------------------------------------------------
const inputEl = ref<HTMLInputElement | null>(null);
const nativeTimeSegment = ref<InstanceType<typeof NativeTimeSegment> | null>(null);
const controlInputEl = computed(() =>
  surface.value === 'native' ? nativeTimeSegment.value?.el ?? null : inputEl.value);
const containerEl = ref<HTMLDivElement | null>(null);
const sheetEl = ref<InstanceType<typeof TouchTimeField> | null>(null);
const isSheetOpen = ref(false);
const sheetFinalFocusRef = {get current() { return inputEl.value; }};
const sheetInputAttrs = computed(() => ({
  role: 'combobox',
  inputmode: 'none' as const,
  autocomplete: 'off',
  'aria-expanded': isSheetOpen.value,
  'aria-haspopup': 'dialog' as const,
  'aria-autocomplete': 'none' as const,
}));

useBusyAnnouncement(
  () => isBusy.value,
  () => t('@astryx.spinner.loading'),
  computed(() => {
    if (surface.value === 'typed') return containerEl.value;
    return isSheetOpen.value ? sheetEl.value?.bodyEl : controlInputEl.value;
  }),
);

function openPicker(): void {
  if (!isPickerDisabled.value) isSheetOpen.value = true;
}

function handleInputClick(event: MouseEvent): void {
  if (isPickerDisabled.value) return;
  if (surface.value === 'sheet') openPicker();
  nativeAttrs.value.onClick?.(event);
}

function handleSurfaceFocus(event: FocusEvent): void {
  if (surface.value === 'typed') handleFocus(event);
  else nativeAttrs.value.onFocus?.(event);
}

function handleSurfaceBlur(event: FocusEvent): void {
  if (surface.value === 'typed') handleBlur(event);
  else nativeAttrs.value.onBlur?.(event);
}

function handleSurfaceKeyDown(event: KeyboardEvent): void {
  if (surface.value === 'typed') {
    handleKeyDown(event);
    return;
  }
  // The read-only sheet input opens through click. Keep disabled Enter
  // from submitting an enclosing form before forwarding the event.
  if (isPickerDisabled.value && event.key === 'Enter') {
    event.preventDefault();
  }
  nativeAttrs.value.onKeyDown?.(event);
}

watch(surface, () => {
  isSheetOpen.value = false;
  isFocused.value = false;
  typedTime.setSurfaceRejected(false);
});

function handleInputChange(event: Event): void {
  const time = typedTime.handleChange((event.target as HTMLInputElement).value);
  if (time !== null) fireChange(time);
}

function handleFocus(event: FocusEvent): void {
  if (!isDisabled.value) isFocused.value = true;
  nativeAttrs.value.onFocus?.(event);
}

function handleBlur(event: FocusEvent): void {
  isFocused.value = false;
  const time = typedTime.commit('blur');
  if (time !== null) fireChange(time);
  nativeAttrs.value.onBlur?.(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (isDisabled.value) {
    if (event.key === 'Enter') event.preventDefault();
    nativeAttrs.value.onKeyDown?.(event);
    return;
  }
  if (isImeKeyEvent(event)) {
    nativeAttrs.value.onKeyDown?.(event);
    return;
  }
  if (event.key === 'Enter') {
    const time = typedTime.commit('enter');
    if (time !== null) fireChange(time);
    nativeAttrs.value.onKeyDown?.(event);
    return;
  }
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    let currentTime = value.value;
    if (!currentTime) {
      const now = new Date();
      currentTime = formatISOTime(
        {hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds()},
        props.hasSeconds,
      );
    }
    const delta = event.key === 'ArrowUp' ? props.increment : -props.increment;
    const newTime = adjustTime(currentTime, delta, props.hasSeconds);
    if (isTimeInRange(newTime, props.min, props.max)) {
      typedTime.reset();
      fireChange(newTime);
      announce(formatDisplayTime(newTime, props.hasSeconds));
    }
    nativeAttrs.value.onKeyDown?.(event);
    return;
  }
  nativeAttrs.value.onKeyDown?.(event);
}

function handleClear(event?: MouseEvent): void {
  fireChange(undefined);
  if (surface.value === 'sheet') return;
  if (surface.value === 'native') {
    typedTime.setSurfaceRejected(false);
    return;
  }
  typedTime.reset();
  const input = inputEl.value;
  if (input == null) return;
  if (event == null || event.detail === 0) {
    input.focus();
  } else {
    const view = input.ownerDocument.defaultView;
    const focus = () => {
      if (inputEl.value === input && input.isConnected) input.focus({preventScroll: true});
    };
    if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(focus);
    else setTimeout(focus, 0);
  }
}

const {onClick: handleWrapperClick, onMouseUp: handleWrapperMouseUp} =
  useInputContainer({
    containerRef: containerEl,
    inputRef: inputEl,
    disabled: () => isDisabled.value,
  });

function handleSurfaceWrapperClick(event: MouseEvent): void {
  if (surface.value === 'typed') handleWrapperClick(event);
}

function handleSurfaceWrapperMouseUp(event: MouseEvent): void {
  if (surface.value === 'typed') handleWrapperMouseUp(event);
}

const inputAttrs = controlProps;

defineExpose({
  el: controlInputEl,
  focus: () => controlInputEl.value?.focus(),
  blur: () => controlInputEl.value?.blur(),
  select: () => {
    if (surface.value !== 'native') inputEl.value?.select();
  },
});

onMounted(() => {
  if (props.hasAutoFocus && surface.value === 'typed') inputEl.value?.focus();
});
</script>

<style>
@layer astryx-base {

  /* 官方 TimeInput.tsx styles.icon */
  .astryx-time-input__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  /* 官方 styles.input */
  .astryx-time-input__input {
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
      .astryx-time-input__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-time-input__input::placeholder {
    color: var(--color-text-secondary);
  }
  .astryx-time-input__input--disabled {
    cursor: default;
  }
  .astryx-time-input__input--invalid {
    color: var(--color-text-secondary);
  }


  /* Official TouchTimeField sheet controls. */
  .astryx-time-input__sheet-icon-button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    cursor: pointer;
    flex-shrink: 0;
  }
  .astryx-time-input__sheet-icon-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-time-input__sheet-icon-button:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-time-input__sheet-input {
    display: block;
    flex: 1;
    min-width: 0;
    border-width: 0;
    border-style: none;
    padding: 0;
    background-color: transparent;
    outline: none;
    cursor: pointer;
  }
  .astryx-time-input__sheet-input:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-time-input__sheet-body {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    gap: var(--spacing-2);
    padding-inline: var(--spacing-4);
    padding-top: 0;
    padding-bottom: var(--spacing-4);
  }
  .astryx-time-input__wheels {
    display: flex;
    width: 100%;
    min-width: 0;
    height: calc(6 * 44px);
    gap: var(--spacing-2);
  }
  .astryx-time-input__sheet-footer {
    display: flex;
    margin-top: auto;
    padding-top: var(--spacing-1);
  }

  /* 官方 TimeInput sizeStyles */
  .astryx-time-input[data-size='sm'] {
    height: var(--size-element-sm);
    min-width: 120px;
  }
  .astryx-time-input[data-size='md'] {
    height: var(--size-element-md);
    min-width: 120px;
  }
  .astryx-time-input[data-size='lg'] {
    height: var(--size-element-lg);
    min-width: 120px;
  }
}
</style>
