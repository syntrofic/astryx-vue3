<template>
  <Field v-bind="fieldBindings">
    <div
      ref="controlEl"
      v-bind="controlTheme"
      :class="controlClasses"
      :style="controlStyle"
      @pointerenter="preloadOnPointerEnter"
      @pointerdown="preloadSurface"
      @focusin="preloadSurface"
      @focusout="handleFieldBlur">
      <button
        type="button"
        class="astryx-date-range-input__icon-button"
        :class="[focusOutlineStyles.focusVisible, isEffectivelyDisabled && 'astryx-date-range-input__icon-button--disabled']"
        :aria-disabled="isEffectivelyDisabled || undefined"
        :aria-label="isOpen ? closeCalendarLabel : openCalendarLabel"
        tabindex="-1"
        @click="handleToggle">
        <Icon
          icon="calendar"
          size="sm"
          color="secondary"
          v-bind="toggleIconTheme" />
      </button>
      <button
        v-bind="controlAttrs"
        :id="id"
        ref="triggerRef"
        type="button"
        :autocapitalize="autoCapitalize"
        :enterkeyhint="enterKeyHint"
        :inputmode="inputMode"
        class="astryx-date-range-input__trigger"
        :class="triggerClasses"
        :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
        :aria-label="(ariaLabelProp as string | undefined) ?? triggerAriaLabel"
        :aria-labelledby="ariaLabelledByProp != null ? joinedLabelledBy : undefined"
        :aria-describedby="ariaDescribedBy"
        :aria-invalid="status?.type === 'error' ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :aria-expanded="isOpen"
        aria-haspopup="dialog"
        :aria-controls="popover.isOpen ? popoverId : undefined"
        @click="handleTriggerClick">
        {{ displayValue || placeholder }}
      </button>
      <InputClearButton
        v-if="hasClear && currentValue !== null && !isEffectivelyDisabled"
        :label="clearLabel"
        :onClick="handleClear" />
      <VisuallyHidden v-if="ariaLabelledByProp != null" :id="triggerNameID">
        {{ ariaLabelProp ?? triggerAriaLabel }}
      </VisuallyHidden>
      <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
      <component :is="statusIcon" v-if="statusIcon" />
    </div>
    <VisuallyHidden v-if="isEffectivelyRequired" :id="requiredID">
      {{ requiredText }}
    </VisuallyHidden>
    <DateRangePopover>
      <component
        :is="calendarFrame"
        v-if="popover.isOpen && calendarFrame"
        v-bind="pickerProps"
        :value="currentValue"
        :optimistic-value="optimisticValue"
        :number-of-months="numberOfMonths"
        @select="handleRangeSelect" />
    </DateRangePopover>
    <component
      :is="sheetFrame"
      v-if="sheetFrame"
      v-bind="pickerProps"
      :is-open="sheetOpen"
      :label="label"
      :value="optimisticValue"
      :is-commit-blocked="isEffectivelyDisabled"
      :final-focus-ref="triggerRef"
      @open-change="setSheetOpen"
      @range-complete="fireChange"
      @settled="releaseSheet" />
    <DisabledMessageTooltip v-if="showsDisabledMessage" />
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/DateRangeInput/DateRangeInput.tsx

/**
 * @file DateRangeInput.vue
 * @input props：label/description/optional/required/disabled、value|defaultValue、
 *   min/max/dateConstraints/maxRangeSpan/minRangeSpan、presets、hasClear、
 *   size/status/statusVariant/width、numberOfMonths/weekStartsOn/calendar
 * @output Field 外壳 + 视觉控件盒 `.astryx-date-range-input`
 *   （`data-size`/`data-status`/`data-disabled`）+ 日历切换按钮 + 范围触发器
 *   + 清除按钮 + Spinner + 状态图标 + 弹出层（预设区间 + 双月 range 日历）
 * @position Tier 3 输入控件：单标签下的日期范围选择。
 *
 * 受控/非受控（ADR-5 + docs/02 §4）：`value` 提供即受控；同时接受
 * `defaultValue`（Vue 增补）并 emit `update:value` / `change`。
 *
 * 已登记偏差见 docs/parity/DateRangeInput.md。
 */

import {useTooltip} from '../Tooltip';
import {useMediaQuery} from '../../composables/useMediaQuery';
import {calendarLoader, sheetLoader} from './DateRangeSheet';
import {devPropError} from '../../composables/devWarning';
import {useSize} from '../SizeContext';
import {
  computed,
  defineComponent,
  getCurrentInstance,
  onBeforeUnmount,
  onBeforeUpdate,
  ref,
  shallowRef,
  toRaw,
  useAttrs,
  useId,
  watch,
  type CSSProperties,
} from 'vue';
import {focusOutlineStyles, themeProps, toStyle} from '../../utils';
import {
  Field,
  InputClearButton,
  useFieldInputStyling,
  useResolvedRequired,
  inputWrapperClasses,
  type FieldProps,
} from '../Field';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {usePopover} from '../Popover';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useInputStatusIcon} from '../../composables/useInputStatusIcon';
import {
  registerEnglishFallback,
  useCalendarSystem,
  useComponentTranslator,
  useLocale,
} from '../../i18n';
import english from '../../i18n/generated-english/DateRangeInput/DateRangeInput.generated';
import {
  type CalendarSystem,
  type DateRange,
  DATE_FORMAT_SHORT,
  DATE_FORMAT_SHORT_WITH_YEAR,
  calendarMonthStartYear,
  formatCalendarDate,
  type ISODateString,
  plainDateFromISO,
  useToday,
} from './DateRangeInput.dateUtils';
import type {
  DateRangeInputProps,
} from './DateRangeInput.types';

registerEnglishFallback(english);
registerEnglishFallback({
  '@astryx.dateRangeInput.rangeValue': '{start} – {end}',
  '@astryx.dateRangeInput.triggerLabel': '{label}: {value}',
});

defineOptions({name: 'AstryxDateRangeInput', inheritAttrs: false});

const props = withDefaults(defineProps<DateRangeInputProps>(), {
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  value: undefined,
  defaultValue: null,
  isLoading: false,
  hasClear: true,
  placeholder: undefined,
  statusVariant: 'attached',
  numberOfMonths: 2,
  presentation: 'adaptive-bottom-sheet',
  weekStartsOn: 0,
  disabledMessage: undefined,
  changeAction: undefined,
  dateConstraints: undefined,
  maxRangeSpan: undefined,
  minRangeSpan: undefined,
  presets: undefined,
  width: undefined,
  labelTooltip: undefined,
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  (e: 'update:value', value: DateRange | null): void;
  (e: 'change', value: DateRange | null): void;
}>();

const attrs = useAttrs();
const {container} = useFieldInputStyling('DateRangeInput', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});

const triggerAttrs = computed(() => {
  const {
    id,
    'aria-describedby': describedBy,
    'aria-label': label,
    'aria-labelledby': labelledBy,
    class: _class, style: _style, xstyle: _xstyle, className: _className, ref: _ref,
    ...rest
  } = attrs;
  return {
    id: id as string | undefined,
    describedBy: describedBy as string | undefined,
    label: label as string | undefined,
    labelledBy: labelledBy as string | undefined,
    rest,
  };
});
const controlAttrs = computed(() => triggerAttrs.value.rest);
const ariaLabelProp = computed(() => triggerAttrs.value.label);
const ariaLabelledByProp = computed(() => triggerAttrs.value.labelledBy);

// ---- ids ----------------------------------------------------------------
const generatedId = useId();
const id = computed(() => triggerAttrs.value.id ?? generatedId);
const triggerNameID = useId();
const descriptionID = useId();
const statusMessageID = useId();
const requiredID = useId();

// ---- i18n ---------------------------------------------------------------
const t = useComponentTranslator();
const locale = useLocale();
const openCalendarLabel = computed(() => t('@astryx.dateInput.openCalendar'));
const closeCalendarLabel = computed(() => t('@astryx.dateInput.toggleCalendarClose'));
const dialogLabel = computed(() => t('@astryx.dateRangeInput.dialogLabel'));
const requiredText = computed(() => t('@astryx.field.required'));
const placeholder = computed(
  () => props.placeholder ?? t('@astryx.dateRangeInput.placeholder'),
);
const clearLabel = computed(() =>
  t('@astryx.dateInput.clear', {label: props.label}),
);

// ---- 受控 / 非受控 -------------------------------------------------------
const instance = getCurrentInstance();
const hasSuppliedValue = () => Object.hasOwn(instance?.vnode.props ?? {}, 'value');
const isControlled = shallowRef(hasSuppliedValue());
onBeforeUpdate(() => { isControlled.value = hasSuppliedValue(); });
const internalValue = shallowRef<DateRange | null>(props.defaultValue ?? null);
const currentValue = computed<DateRange | null>(() => {
  const value = props.value;
  if (import.meta.env.DEV && value != null &&
    (typeof value.start !== 'string' || typeof value.end !== 'string')) {
    throw devPropError(
      'DateRangeInput',
      'value',
      "must be null or {start, end} with ISO date strings, for example value={{start: '2026-01-01', end: '2026-01-31'}}. Pass strings, not Date objects.",
    );
  }
  return isControlled.value ? value ?? null : internalValue.value;
});

const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

// 官方 useOptimistic/useTransition 的近似：changeAction 进行中保持 optimistic 值。
const pending = shallowRef<{value: DateRange | null} | null>(null);
let pendingActionCount = 0;
const optimisticValue = computed(() =>
  pending.value === null ? currentValue.value : pending.value.value,
);
const isBusy = computed(() =>
  props.isLoading || toRaw(optimisticValue.value) !== toRaw(currentValue.value),
);
const isEffectivelyDisabled = computed(
  () => props.isDisabled || isBusy.value,
);
const showsDisabledMessage = computed(
  () => props.isDisabled && !!props.disabledMessage,
);
const disabledTooltip = useTooltip({
  placement: 'above',
  focusTrigger: 'always',
  get isEnabled() { return showsDisabledMessage.value; },
});
const disabledMessageID = disabledTooltip.describedBy;
const DisabledMessageTooltip = () => disabledTooltip.renderTooltip(props.disabledMessage);

// ---- 显示值 --------------------------------------------------------------
const today = useToday();
const resolvedCalendar = useCalendarSystem(
  () => props.calendar as CalendarSystem | undefined,
  'DateRangeInput',
);
const calendarMin = computed(() => props.min as ISODateString | undefined);
const calendarMax = computed(() => props.max as ISODateString | undefined);

function yearOf(date: {year: number; month: number; day: number}): number {
  return calendarMonthStartYear(resolvedCalendar.value, date);
}

const displayValue = computed(() => {
  const range = optimisticValue.value;
  if (!range) {
    return '';
  }
  const start = plainDateFromISO(range.start);
  const end = plainDateFromISO(range.end);
  const sameYear =
    today.value != null &&
    yearOf(start) === yearOf(end) &&
    yearOf(start) === yearOf(today.value);
  const fmt = sameYear ? DATE_FORMAT_SHORT : DATE_FORMAT_SHORT_WITH_YEAR;
  return t('@astryx.dateRangeInput.rangeValue', {
    start: formatCalendarDate(resolvedCalendar.value, start, fmt, locale.value),
    end: formatCalendarDate(resolvedCalendar.value, end, fmt, locale.value),
  });
});

const triggerAriaLabel = computed(() => t('@astryx.dateRangeInput.triggerLabel', {
  label: props.label,
  value: optimisticValue.value ? displayValue.value : placeholder.value,
}));

const joinedLabelledBy = computed(() =>
  [triggerNameID, ariaLabelledByProp.value]
    .flatMap(value =>
      typeof value === 'string' ? value.trim().split(/\s+/) : [],
    )
    .filter(Boolean)
    .filter((value, index, list) => list.indexOf(value) === index)
    .join(' '),
);

// ---- popover 状态 --------------------------------------------------------
const controlEl = shallowRef<HTMLElement | null>(null);
watch(controlEl, element => disabledTooltip.ref(element), {flush: 'post'});
const triggerRef = shallowRef<HTMLButtonElement | null>(null);
const popover = usePopover(() => ({
  anchorRef: controlEl,
  dialogLabel: dialogLabel.value,
  closeButtonLabel: t('@astryx.dateInput.closeCalendar'),
}));
const isTouch = useMediaQuery('(pointer: coarse)');
const sheetSurface = computed(() => props.presentation === 'bottom-sheet' ||
  (props.presentation === 'adaptive-bottom-sheet' && isTouch.value));
const sheetFrame = shallowRef<ReturnType<typeof sheetLoader.loaded>>();
const calendarFrame = shallowRef<ReturnType<typeof calendarLoader.loaded>>();
const sheetOpen = ref(false);
const isOpen = computed(() => popover.isOpen || sheetOpen.value);
const pickerProps = computed(() => ({
  calendar: resolvedCalendar.value,
  min: calendarMin.value,
  max: calendarMax.value,
  dateConstraints: props.dateConstraints,
  minRangeSpan: props.minRangeSpan,
  maxRangeSpan: props.maxRangeSpan,
  weekStartsOn: props.weekStartsOn,
  presets: props.presets,
  isDisabled: props.isDisabled,
  presetDescribedBy: showsDisabledMessage.value ? disabledMessageID : undefined,
}));

function preloadSurface(): void {
  void (sheetSurface.value ? sheetLoader : calendarLoader).load();
}

function preloadOnPointerEnter(event: PointerEvent): void {
  if (event.pointerType !== 'touch') preloadSurface();
}

function handleFieldBlur(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && !controlEl.value?.contains(event.relatedTarget)) cancelHeldOpen?.();
}

// Hold an activation until the surface is ready. Repeated presses keep one
// intent. Focus moving away, Escape, or an outside press cancels that intent.
let cancelHeldOpen: (() => void) | undefined;
function openWhenReady<T>(loader: {loaded(): T | undefined; load(): Promise<T | undefined>}, show: (component: T) => void): void {
  const field = controlEl.value;
  if (!field || cancelHeldOpen) return;
  const loaded = loader.loaded();
  if (loaded) {
    show(loaded);
    return;
  }
  const doc = field.ownerDocument;
  const outside = (event: Event) => {
    if (!event.composedPath().includes(field)) cancel();
  };
  const onEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') cancel();
  };
  const cancel = () => {
    doc.removeEventListener('pointerdown', outside, true);
    doc.removeEventListener('focusin', outside, true);
    doc.removeEventListener('keydown', onEscape, true);
    cancelHeldOpen = undefined;
  };
  cancelHeldOpen = cancel;
  doc.addEventListener('pointerdown', outside, true);
  doc.addEventListener('focusin', outside, true);
  doc.addEventListener('keydown', onEscape, true);
  void loader.load().then(frame => {
    if (cancelHeldOpen !== cancel) return;
    cancel();
    if (frame && field.isConnected && !isEffectivelyDisabled.value) show(frame);
  });
}
onBeforeUnmount(() => cancelHeldOpen?.());
watch(isEffectivelyDisabled, disabled => {
  if (disabled) cancelHeldOpen?.();
});

function setSheetOpen(open: boolean): void {
  sheetOpen.value = open;
}
function releaseSheet(): void {
  if (!sheetOpen.value) sheetFrame.value = undefined;
}
watch(sheetSurface, useSheet => {
  cancelHeldOpen?.();
  if (useSheet) popover.hide();
  else setSheetOpen(false);
});

const popoverId = popover.id;
watch(triggerRef, element => popover.triggerRef(element), {flush: 'post'});
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), triggerRef);

const DateRangePopover = defineComponent({
  setup(_props, {slots}) {
    return () => popover.render(
      () => slots.default?.(),
      {placement: 'below', alignment: 'start'},
    );
  },
});

function handleToggle(): void {
  if (isEffectivelyDisabled.value) return;
  if (sheetSurface.value) {
    if (sheetOpen.value) setSheetOpen(false);
    else openWhenReady(sheetLoader, frame => {
      sheetFrame.value = frame;
      setSheetOpen(true);
    });
  } else if (popover.isOpen) popover.hide();
  else openWhenReady(calendarLoader, frame => {
    calendarFrame.value = frame;
    popover.show();
  });
}

function handleTriggerClick(event: MouseEvent): void {
  if (isEffectivelyDisabled.value) {
    return;
  }
  handleToggle();
  props.onClick?.(event as MouseEvent & {readonly currentTarget: HTMLButtonElement});
}

// ---- 变更 ----------------------------------------------------------------
function fireChange(next: DateRange | null): void {
  if (isEffectivelyDisabled.value) {
    return;
  }
  if (!isControlled.value) internalValue.value = next;
  emit('update:value', next);
  emit('change', next);
  const action = props.changeAction;
  if (action) {
    const operation = {value: next};
    pendingActionCount += 1;
    pending.value = operation;
    void settleChange(operation, action);
  }
}

async function settleChange(
  operation: {value: DateRange | null},
  action: NonNullable<DateRangeInputProps['changeAction']>,
): Promise<void> {
  try {
    await action(operation.value);
  } catch (error) {
    const handler = instance?.appContext.config.errorHandler;
    if (handler) handler(error, instance?.proxy ?? null, 'DateRangeInput changeAction');
    else console.error(error);
  } finally {
    pendingActionCount -= 1;
    if (pendingActionCount === 0) pending.value = null;
  }
}

function handleRangeSelect(range: DateRange): void {
  if (props.isDisabled) {
    return;
  }
  fireChange(range);
  popover.hide();
}

function handleClear(event: MouseEvent): void {
  event.stopPropagation();
  fireChange(null);
  // 键盘激活（detail 0）后清除按钮卸载：把焦点交还触发器。
  if (event.detail === 0) {
    triggerRef.value?.focus();
  }
}

// ---- aria ---------------------------------------------------------------
const {statusIcon, describedBy: statusTooltipId} = useInputStatusIcon(() => ({
  status: props.status,
  statusVariant: props.statusVariant,
}));

const ariaDescribedBy = computed(() => {
  const ids = [
    props.description ? descriptionID : null,
    props.statusVariant !== 'tooltip' && props.status?.message
      ? statusMessageID
      : null,
    statusTooltipId.value,
    isEffectivelyRequired.value ? requiredID : null,
    showsDisabledMessage.value ? disabledMessageID : null,
    triggerAttrs.value.describedBy ?? null,
  ]
    .flatMap(value =>
      typeof value === 'string' ? value.trim().split(/\s+/) : [],
    )
    .filter(Boolean);
  const unique = ids.filter((value, index, list) => list.indexOf(value) === index);
  return unique.length > 0 ? unique.join(' ') : undefined;
});

// ---- 样式类 --------------------------------------------------------------
const controlTheme = computed(() =>
  themeProps('date-range-input', {
    size: size.value,
    status: props.status?.type ?? null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

const controlClasses = computed(() => [
  ...inputWrapperClasses({
    size: size.value,
    status: props.status?.type ?? null,
    isTextField: true,
    isDisabled: isEffectivelyDisabled.value,
    hasStatusHoverShadow: !!props.status && !isEffectivelyDisabled.value,
    hasStatusFocusWithin: !!props.status,
    disabledFocusRing: isEffectivelyDisabled.value ? 'withinRing' : null,
  }),
  props.controlClassName,
]);

const triggerClasses = computed(() => [
  !displayValue.value ? 'astryx-date-range-input__trigger--placeholder' : null,
  isEffectivelyDisabled.value
    ? 'astryx-date-range-input__trigger--disabled'
    : null,
]);

const controlStyle = computed<CSSProperties | undefined>(
  () => toStyle(props.controlXstyle, props.controlStyle),
);

const toggleIconTheme = computed(() =>
  themeProps('date-range-input-toggle-icon', {
    state: isOpen.value ? 'expanded' : 'collapsed',
  }),
);

// ---- Field props ---------------------------------------------------------
const fieldProps = computed<FieldProps>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: isEffectivelyDisabled.value,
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
}));

const fieldBindings = computed(() => ({...container.value, ...fieldProps.value}));

defineExpose({
  el: triggerRef,
  focus: () => triggerRef.value?.focus(),
  blur: () => triggerRef.value?.blur(),
});
</script>

<style>
@layer astryx-base {
  /* 官方 DateRangeInput.tsx styles.trigger */
  .astryx-date-range-input__trigger {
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
    cursor: pointer;
    text-align: start;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-date-range-input__trigger {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-date-range-input__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-date-range-input__trigger--placeholder {
    color: var(--color-text-secondary);
  }
  .astryx-date-range-input__trigger--disabled {
    cursor: default;
  }

  /* 官方 styles.iconButton */
  .astryx-date-range-input__icon-button {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    cursor: pointer;
    border-radius: var(--radius-element);
  }
  .astryx-date-range-input__icon-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-date-range-input__icon-button--disabled {
    cursor: default;
  }

  /* 官方 styles.popoverScroll（firstThatWorks：dvb 优先，vh 兜底） */
  .astryx-date-range-input__popover-scroll {
    overflow-y: auto;
    overscroll-behavior: contain;
    max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
  }
  @supports (block-size: 1dvb) {
    .astryx-date-range-input__popover-scroll {
      max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    }
  }

  /* 官方 styles.popoverLayout */
  .astryx-date-range-input__popover-layout {
    display: flex;
    flex-wrap: wrap;
    overflow: clip;
  }

  /* 官方 styles.presetSidebar */
  .astryx-date-range-input__preset-sidebar {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    padding: var(--spacing-3);
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border-emphasized);
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border-emphasized);
    margin-inline-end: calc(-1 * var(--border-width));
    margin-bottom: calc(-1 * var(--border-width));
    flex-grow: 1;
    min-width: 140px;
  }

  /* 官方 styles.calendarPane */
  .astryx-date-range-input__calendar-pane {
    margin-inline-start: var(--border-width);
    flex-basis: min-content;
    flex-grow: 1000000;
  }

  /* 官方 styles.presetButton */
  .astryx-date-range-input__preset-button {
    display: block;
    width: 100%;
    padding: var(--spacing-1) var(--spacing-2);
    margin: 0;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    background-color: transparent;
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    cursor: pointer;
    text-align: start;
  }
  .astryx-date-range-input__preset-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-date-range-input__preset-button:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      background-color: var(--color-overlay-hover);
    }
  }
  .astryx-date-range-input__preset-button--active {
    background-color: var(--color-accent-muted);
    color: var(--color-text-accent);
  }
  .astryx-date-range-input__preset-button--disabled {
    color: var(--color-text-disabled);
    cursor: default;
    background-color: transparent;
  }

  /* 官方 sizeStyles.{sm,md,lg} */
  .astryx-date-range-input[data-size='sm'] {
    height: var(--size-element-sm);
    min-width: 180px;
  }
  .astryx-date-range-input[data-size='md'] {
    height: var(--size-element-md);
    min-width: 180px;
  }
  .astryx-date-range-input[data-size='lg'] {
    height: var(--size-element-lg);
    min-width: 180px;
  }
}
</style>
