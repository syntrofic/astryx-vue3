<template>
  <DateInputSurface
    :has-field-box="!inputGroup"
    :field-props="fieldProps"
    :container-class-name="containerClassName"
    :container-style="containerStyle">
    <div
      ref="fieldEl"
      :class="wrapperClass"
      :data-size="size"
      :data-status="fieldStatus?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :style="controlStyle"
      v-bind="inputGroup ? inputGroupItemProps : undefined">
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <button
        type="button"
        :aria-disabled="isEffectivelyDisabled || undefined"
        :aria-label="strings.openCalendar"
        tabindex="-1"
        :class="toggleClass"
        @click="openPicker">
        <Icon
          icon="calendar"
          size="sm"
          color="secondary"
          v-bind="toggleIconTheme" />
      </button>
      <span :class="slotClass">
        <input class="astryx-text__page-align" :dir="(inputAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
          ref="inputEl"
          v-bind="inputAttrs"
          :id="id"
          type="date"
          :min="min"
          :max="max"
          :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
          :readonly="isEffectivelyDisabled || undefined"
          :aria-labelledby="inputLabelledBy"
          :aria-describedby="resolvedDescribedBy"
          :aria-required="isEffectivelyRequired ? 'true' : undefined"
          :aria-invalid="fieldStatus?.type === 'error' || !isInputValid ? 'true' : undefined"
          :aria-busy="isBusy || undefined"
          :class="inputClass"
          @input="handleNativeInput"
          @change="handleNativeInput"
          @focus="handleFocus"
          @blur="handleBlur"
          @keydown="handleKeyDown" />
        <span
          v-if="showsOverlay"
          aria-hidden="true"
          :dir="getLocaleDirection(locale)" class="astryx-text__page-align" :class="overlayClass">
          {{ overlayText }}
        </span>
      </span>
      <VisuallyHidden as="div" role="alert" aria-live="assertive">
        {{ alertMessage }}
      </VisuallyHidden>
      <DateInputClearButton
        v-if="showClear"
        :label="clearLabel"
        :onClick="handleClear" />
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <DateInputStatusIcon
        :status="fieldStatus"
        :status-variant="statusVariant"
        :is-in-group="inputGroup != null"
        :tooltip-id="statusTooltipId" />
      <Tooltip
        v-if="showsDisabledMessage"
        :id="disabledMessageTooltipId"
        :anchor="fieldEl"
        :content="disabledMessage"
        placement="above"
        :focus-trigger="'always'" />
    </div>
  </DateInputSurface>
</template>

<script setup lang="ts">
import {getLocaleDirection, useLocale} from '../../i18n';
const locale = useLocale();
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/NativeDateField.tsx（776 行）

/**
 * @file NativeDateField.vue
 * @input DateInputProps 全集（label/value/format/min/max/status/hasClear/…）
 * @output OS picker 的 native 表面：与其它 Astryx 输入同壳的 Field 盒子 +
 *   `<input type="date">` + 自绘文本 overlay（保证 `format`/`placeholder` 生效）+
 *   日历图标按钮 + 清除/状态/加载。
 * @position DateInput 的三个表面之一；`presentation="native"`（或废弃
 *   `nativePicker="always"`）或粗指针下的 `adaptive-native` 时由 DateInput.vue 选择。
 *
 * 行为要点（官方注释逐条对应）：
 * - 控件 UNCONTROLLED：挂载时写一次 value，之后仅在未聚焦时同步外部 value
 *   （iOS 在 picker 打开时写值会让 sheet 与控件失联）；
 * - 原生 `input`/`change` 事件都要读（React 合成 change 在 iOS picker 上不可靠）；
 * - 同一次提交可能从两条路径到达，用 `lastCommit` + `commitEpoch` 去重；
 * - 超出 min/max/dateConstraints 的日期被拒绝（iOS 的 min/max 只是校验标志，
 *   不 clamp），拒绝消息由 Field status 与 VisuallyHidden alert 表达；
 * - native 输入不报告键入错误（无 typed 文本）。
 *
 * 已登记偏差（TEMP-PENDING，见 docs/parity/DateInput.md）：
 */

import {computed, inject, nextTick, onMounted, ref, ssrContextKey, useId, watch} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Icon} from '../Icon';
import {Tooltip} from '../Tooltip';
import {useLayerId} from '../Layer';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {
  inputDisabledFocusStyles,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
  inputRowSizeStyles,
  useResolvedRequired,
  type FieldProps,
} from '../Field';
import {
  groupStyles,
  inputGroupItemProps,
  useInputGroup,
  useInputGroupInternal,
} from '../InputGroup';
import {useSize} from '../SizeContext';
import {hasEditableDateSegments} from './nativeDateSegments';
import {TOUCH_QUERY, useMediaQuery} from '../../composables';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useNativeDateRejectionStatus} from '../../composables/useEntryErrorReport';
import DateInputSurface from './DateInputSurface.vue';
import DateInputStatusIcon from './DateInputStatusIcon.vue';
import DateInputClearButton from './DateInputClearButton.vue';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {
  createDateConstraintCheck,
  useTypedDate,
} from './DateInput.useTypedDate';
import {
  formatSharedDate,
  plainDateFromISO,
  plainDateToISO,
  type PlainDate,
} from './DateInput.date';
import {useDateInputStrings} from './DateInput.strings';
import {useDateInputAttrs} from './useDateInputAttrs';
import {useDateInputState} from './useDateInputState';
import type {DateInputProps, ISODateString} from './DateInput.types';

defineOptions({name: 'AstryxNativeDateField', inheritAttrs: false});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const props = withDefaults(defineProps<DateInputProps>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isLoading: false,
  size: undefined,
  statusVariant: 'attached',
  hasClear: false,
  numberOfMonths: 1,
  weekStartsOn: 0,
  format: 'date_long',
  presentation: undefined,
  defaultValue: undefined,
});

const strings = useDateInputStrings();
const {rest: restProps, container} = useDateInputAttrs(props);
// ssrContextKey 只在 renderToString 的 setup 中有提供；jsdom 里跑 SSR 测试时
// window 仍存在，不能拿 typeof window 判断。直接 inject 避免 useSSRContext 在
// 客户端对缺失上下文打开发期警告。
const isSSR = inject(ssrContextKey, null) != null;

// ---------------------------------------------------------------------------
// 尺寸 / 组 / 禁用
// ---------------------------------------------------------------------------
const inputGroup = useInputGroup();
const inputGroupInternal = useInputGroupInternal();
const size = useSize(() => props.size, 'md');
const isDisabled = computed(
  () => props.isDisabled || inputGroupInternal.isDisabled,
);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

// ---------------------------------------------------------------------------
// 受控 / 非受控值（与 pointer surface 同一语义）
// ---------------------------------------------------------------------------
const {currentValue, shownValue, isBusy, change} = useDateInputState();
const isEffectivelyDisabled = computed(
  () => isDisabled.value || props.isLoading,
);

// ---------------------------------------------------------------------------
// ids / aria
// ---------------------------------------------------------------------------
const generatedID = useId();
const idFromAttrs = computed(
  () => restProps.value.id as string | undefined,
);
const id = computed(() => idFromAttrs.value ?? generatedID);
const fieldLabelID = useId();
const inputLabelID = useId();
const descriptionID = useId();
const statusMessageID = useId();
const inputEl = ref<HTMLInputElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => strings.loading, inputEl);
const fieldEl = ref<HTMLElement | null>(null);

const ariaDescribedByProp = computed(
  () => restProps.value['aria-describedby'] as
    | string
    | undefined,
);
const ariaLabelledByProp = computed(
  () => restProps.value['aria-labelledby'] as
    | string
    | undefined,
);

const inputAria = computed(() =>
  getInputARIA(inputLabelID, [ariaDescribedByProp.value], inputGroup),
);
const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? joinAriaIDs(
        inputAria.value.ariaLabelledBy ?? fieldLabelID,
        ariaLabelledByProp.value,
      )
    : inputAria.value.ariaLabelledBy,
);

// ---------------------------------------------------------------------------
// 约束 / 格式 / 拒绝
// ---------------------------------------------------------------------------
const min = computed(() => props.min);
const max = computed(() => props.max);
const isDateDisabled = createDateConstraintCheck(min, max, computed(() => props.dateConstraints));

const resolvedPlaceholder = computed(
  () => props.placeholder ?? strings.placeholder,
);

const typedDate = useTypedDate({
  source: 'DateInput',
  // The native control is Gregorian by specification; DateInput only routes
  // the Gregorian calendars here (`calendarPickerPresentation`).
  calendar: 'gregory',
  format: () => props.format,
  min,
  max,
  isDateDisabled,
});

const isTouchPointer = useMediaQuery(TOUCH_QUERY, false);

// A native rejection is held until Enter or blur commits the picker edit.
const refusedHeld = ref<ISODateString | null>(null);
const refusedShown = ref<ISODateString | null>(null);
const commits = ref(0);
const isPickerLocked = computed(() => isEffectivelyDisabled.value || isBusy.value);

const rejectionMessage = computed<string | null>(() => {
  if (isPickerLocked.value || refusedShown.value === null) return null;
  return typedDate.errorMessage({
    kind: 'outOfRange',
    date: plainDateFromISO(refusedShown.value),
    isComplete: true,
  });
});

const {isRejected, fieldStatus, alertMessage} = useNativeDateRejectionStatus(
  rejectionMessage,
  () => props.status,
  () => props.onEntryErrorChange != null,
  inputGroup === null,
);
const isInputValid = computed(() => !isRejected.value);

function refuse(date: PlainDate): void {
  const held = plainDateToISO(date);
  if (refusedHeld.value !== held) refusedHeld.value = held;
}

function clearRejection(): void {
  refusedHeld.value = null;
  refusedShown.value = null;
}

watch([currentValue, commits], ([next, epoch], [previous, previousEpoch]) => {
  if (!Object.is(next, previous) && epoch === previousEpoch) clearRejection();
});

function commitRejection(): void {
  if (isPickerLocked.value) return;
  commits.value += 1;
  if (refusedHeld.value === null) return;
  refusedShown.value = refusedHeld.value;
  refusedHeld.value = null;
}

// ---------------------------------------------------------------------------
// 值变化
// ---------------------------------------------------------------------------
function fireChange(newValue: ISODateString | undefined): void {
  if (isEffectivelyDisabled.value || isBusy.value) return;
  change(newValue);
}

// ---------------------------------------------------------------------------
// native 控件：uncontrolled + 事件去重
// ---------------------------------------------------------------------------
const nativeValue = computed(() =>
  shownValue.value && ISO_DATE.test(shownValue.value)
    ? shownValue.value
    : '',
);

const lastCommit = ref<{text: string; epoch: number} | null>(null);
const commitEpoch = ref(0);
const prevValue = ref(currentValue.value);
watch(currentValue, next => {
  if (next !== prevValue.value) {
    prevValue.value = next;
    // 官方在每次外部值变化时推进 commit epoch，与焦点无关；焦点只阻止
    // 物理写回，不应让旧 input/change 去重记录跨值代际存活。
    commitEpoch.value += 1;
  }
});

const formatValue = computed(() =>
  nativeValue.value ? typedDate.formatCommitted(nativeValue.value) : '',
);

const overlayText = computed(() =>
  nativeValue.value ? formatValue.value : resolvedPlaceholder.value,
);

const isFocused = ref(false);
/** 浏览器原生日期字段能否直接编辑分段。 */
const isSegmentEditable = ref(false);
const showsOverlay = computed(
  () => overlayText.value !== '' && !(isFocused.value && isSegmentEditable.value),
);

function commitValue(newText: string): void {
  if (isEffectivelyDisabled.value || isBusy.value) return;
  const last = lastCommit.value;
  if (
    last !== null &&
    last.epoch === commitEpoch.value &&
    last.text === newText
  ) {
    return;
  }
  lastCommit.value = {text: newText, epoch: commitEpoch.value};

  if (!newText) {
    clearRejection();
    if (currentValue.value !== undefined) fireChange(undefined);
    return;
  }
  const parsedISO = newText as ISODateString;
  let parsed: PlainDate;
  try {
    parsed = plainDateFromISO(parsedISO);
  } catch {
    return;
  }
  if (isDateDisabled(parsed)) {
    refuse(parsed);
    return;
  }
  clearRejection();
  const iso = plainDateToISO(parsed);
  if (iso !== currentValue.value) fireChange(iso);
}

function handleNativeInput(event: Event): void {
  commitValue((event.target as HTMLInputElement).value);
}

function handleFocus(): void {
  isSegmentEditable.value = hasEditableDateSegments(isTouchPointer.value);
  isFocused.value = true;
}

function handleBlur(): void {
  const domValue = inputEl.value?.value;
  isFocused.value = false;
  if (domValue !== undefined && domValue !== nativeValue.value) {
    commitValue(domValue);
  }
  commitRejection();
  // 重新同步控件（拒绝后的回弹）
  syncNativeValue();
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter') commitRejection();
}

function syncNativeValue(): void {
  const input = inputEl.value;
  if (input != null && input.value !== nativeValue.value) {
    input.value = nativeValue.value;
  }
}

watch(nativeValue, () => {
  if (!isFocused.value) void nextTick(syncNativeValue);
});

onMounted(() => {
  syncNativeValue();
});

// ---------------------------------------------------------------------------
// 打开 OS picker
// ---------------------------------------------------------------------------
function openPicker(): void {
  if (isEffectivelyDisabled.value) return;
  const input = inputEl.value;
  if (input == null) return;
  input.focus();
  const maybeShow = (input as HTMLInputElement & {showPicker?: () => void})
    .showPicker;
  if (typeof maybeShow === 'function') {
    try {
      maybeShow.call(input);
    } catch {
      // 没有 transient user activation（或跨域 iframe）：focus 已是兜底。
    }
  }
}

// ---------------------------------------------------------------------------
// Field 外壳 props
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
}));

const containerClassName = computed(() => container.value.className);
const containerStyle = computed(() => container.value.style);

// ---------------------------------------------------------------------------
// 控制盒（official mergeProps(themeProps('date-input'), inputWrapperStyles…,
// sizeStyles, styles.wrapper, …)）
// ---------------------------------------------------------------------------
const wrapperTheme = computed(() =>
  themeProps('date-input', {
    size: size.value,
    status: fieldStatus.value?.type ?? null,
    disabled: isDisabled.value ? 'disabled' : null,
  }),
);

const wrapperClass = computed(() =>
  cx(
    wrapperTheme.value.class,
    inputWrapperStyles.base,
    inputWrapperStyles.textField,
    `astryx-date-input--size-${size.value}`,
    inputRowSizeStyles[size.value],
    'astryx-date-input__native-wrapper',
    isDisabled.value && inputWrapperStyles.disabled,
    isEffectivelyDisabled.value && inputDisabledFocusStyles.inputFocusRing,
    fieldStatus.value &&
      inputStatusBorderStyles[fieldStatus.value.type as 'warning' | 'error' | 'success'],
    fieldStatus.value &&
      !isEffectivelyDisabled.value &&
      inputStatusHoverShadowStyles[
        fieldStatus.value.type as 'warning' | 'error' | 'success'
      ],
    fieldStatus.value &&
      inputStatusFocusWithinStyles[
        fieldStatus.value.type as 'warning' | 'error' | 'success'
      ],
    inputGroup != null && groupStyles.inGroup,
    props.controlClassName,
  ),
);

const controlStyle = computed(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const slotClass = 'astryx-date-input__native-slot';

const toggleClass = computed(() =>
  cx(
    'astryx-date-input__toggle',
    isEffectivelyDisabled.value && 'astryx-date-input__toggle--disabled',
  ),
);

const toggleIconTheme = computed(() =>
  themeProps('date-input-toggle-icon', {state: 'collapsed'}),
);

const inputClass = computed(() =>
  cx(
    'astryx-date-input__native-input',
    showsOverlay.value && 'astryx-date-input__native-input--text-hidden',
    isEffectivelyDisabled.value && 'astryx-date-input__native-input--disabled',
    !isInputValid.value && 'astryx-date-input__native-input--invalid',
  ),
);

const overlayClass = computed(() =>
  cx(
    'astryx-date-input__native-overlay',
    nativeValue.value
      ? 'astryx-date-input__native-overlay--value'
      : 'astryx-date-input__native-overlay--placeholder',
    isEffectivelyDisabled.value && 'astryx-date-input__native-overlay--disabled',
    !isInputValid.value &&
      nativeValue.value !== '' &&
      'astryx-date-input__native-overlay--invalid',
  ),
);

// ---------------------------------------------------------------------------
// 状态 affordance / 禁用原因 tooltip（官方 useInputStatusIcon + useTooltip）
// ---------------------------------------------------------------------------
/** 状态 tooltip 的表面 id（官方 `useInputStatusIcon().describedBy`）。 */
const statusTooltipId = useLayerId() + '-description';
/** 禁用原因 tooltip 的表面 id（官方 `disabledMessageTooltip.describedBy`）。 */
const disabledMessageTooltipId = useLayerId() + '-description';
const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);
const statusHasTooltip = computed(
  () => props.statusVariant === 'tooltip' && !!fieldStatus.value?.message,
);

// ---------------------------------------------------------------------------
// 描述连线 / 清除
// ---------------------------------------------------------------------------
const resolvedDescribedBy = computed(() =>
  joinAriaIDs(
    props.description ? descriptionID : null,
    fieldStatus.value?.message && props.statusVariant !== 'tooltip'
      ? statusMessageID
      : null,
    statusHasTooltip.value ? statusTooltipId : null,
    showsDisabledMessage.value ? disabledMessageTooltipId : null,
    ariaDescribedByProp.value,
  ),
);

const showClear = computed(
  () =>
    props.hasClear &&
    currentValue.value !== undefined &&
    !isEffectivelyDisabled.value &&
    !isBusy.value,
);
const clearLabel = computed(() => strings.clear(props.label));

function handleClear(): void {
  // 官方：不清除后聚焦（聚焦会立刻拉起 OS picker）。拒绝态也不在这里
  // 直接清：只有值替换（或控件之后报告空值/有效值）才结束它；受控调用方
  // 拒绝这次 clear 时，已展示的拒绝必须保留。
  fireChange(undefined);
}

// ---------------------------------------------------------------------------
// 原生属性透传（base props 落在 date input 上）
// ---------------------------------------------------------------------------
const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  const skip = new Set([
    'class',
    'style',
    'id',
    'aria-describedby',
    'aria-labelledby',
  ]);
  for (const [key, value] of Object.entries(restProps.value)) {
    if (skip.has(key) || (key === 'onClick' && isEffectivelyDisabled.value)) continue;
    out[key] = value;
  }
  // SSR markup 需要初始 value；客户端 vnode 永远不能携带 `value`。
  // Vue runtime 对名为 value 的 dynamic prop 每次 patch 都会写 DOM（即使前后
  // vnode 值相同），正中官方注释的 iOS picker 断连问题。CSR/hydration 的
  // 初始值由 mounted 后的 syncNativeValue() 写入一次。
  if (isSSR) out.value = nativeValue.value;
  return out;
});

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  select: () => inputEl.value?.select(),
});
</script>

<style>
@layer astryx-base {
  /* 官方 NativeDateField.tsx styles.wrapper（Field 盒子内 flex 行间距） */
  .astryx-date-input__native-wrapper {
    gap: var(--spacing-2);
  }

  /* 官方 NativeDateField.tsx styles.slot（overlay 的定位上下文） */
  .astryx-date-input__native-slot {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
  }

  /* 官方 NativeDateField.tsx styles.input */
  .astryx-date-input__native-input {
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
    height: calc(var(--text-body-size) * var(--text-body-leading));
    height: 1lh;
    -webkit-appearance: none;
    appearance: none;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-input__native-input {
        font-size: max(1rem, var(--text-body-size));
        height: calc(max(1rem, var(--text-body-size)) * var(--text-body-leading));
        height: 1lh;
      }
    }
  }

  /* Chromium 在控件内再画一个日历图标；这个表面自带 toggle 按钮 */
  .astryx-date-input__native-input::-webkit-calendar-picker-indicator {
    display: none;
  }

  /* iOS 的 date 控件自带内边距/居中，重置到与文本输入同一基线 */
  .astryx-date-input__native-input::-webkit-date-and-time-value {
    text-align: start;
    margin-block: 0;
    margin-inline: 0;
    padding-block: 0;
    padding-inline: 0;
    line-height: inherit;
    min-height: 0;
  }

  .astryx-date-input__native-input::-webkit-datetime-edit {
    padding-block: 0;
    padding-inline: 0;
    line-height: inherit;
  }

  /* 官方 inputTextHidden：藏掉引擎自绘的价值，改用 overlay 文本 */
  .astryx-date-input__native-input--text-hidden {
    color: transparent;
    -webkit-text-fill-color: transparent;
  }

  /* 官方 NativeDateField.tsx styles.inputDisabled */
  .astryx-date-input__native-input--disabled {
    cursor: default;
  }

  /* 官方 NativeDateField.tsx styles.inputInvalid */
  .astryx-date-input__native-input--invalid {
    color: var(--color-text-secondary);
  }

  /* 官方 NativeDateField.tsx styles.overlay */
  .astryx-date-input__native-overlay {
    position: absolute;
    inset-inline-start: 0;
    inset-inline-end: 0;
    inset-block: 0;
    display: block;
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    pointer-events: none;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-input__native-overlay {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  /* 官方 overlayValue / overlayPlaceholder / disabled / invalid 叠加顺序 */
  .astryx-date-input__native-overlay--value {
    color: var(--color-text-primary);
  }

  .astryx-date-input__native-overlay--placeholder {
    color: var(--color-text-secondary);
  }

  .astryx-date-input__native-overlay--disabled {
    cursor: default;
  }

  .astryx-date-input__native-overlay--invalid {
    color: var(--color-text-secondary);
  }
}
</style>
