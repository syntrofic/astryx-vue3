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
      v-bind="inputGroup ? inputGroupItemProps : undefined"
      @click="handleWrapperClick"
      @mouseup="handleWrapperMouseUp"
      @focusout="handleFieldBlur">
      <VisuallyHidden v-if="inputGroup" :id="inputLabelID">{{ label }}</VisuallyHidden>
      <button
        type="button"
        :aria-label="isOpen ? strings.closeCalendar : strings.openCalendar"
        :aria-disabled="isEffectivelyDisabled || undefined"
        :aria-describedby="showsDisabledMessage ? disabledMessageTooltipId : undefined"
        :class="toggleClass"
        class="astryx-date-input__toggle"
        @click="handleToggle">
        <Icon
          icon="calendar"
          size="sm"
          color="secondary"
          v-bind="toggleIconTheme" />
      </button>
      <input class="astryx-text__page-align" :dir="(inputAttrs.dir as string | undefined) ?? getLocaleDirection(locale)"
        ref="inputEl"
        v-bind="inputAttrs"
        :id="id"
        type="text"
        role="combobox"
        :name="typed.hiddenFormValue === null ? nameAttr : undefined"
        :value="typed.displayValue"
        :placeholder="typed.formatHint ?? resolvedPlaceholder"
        :aria-disabled="isEffectivelyDisabled ? 'true' : undefined"
        :readonly="isEffectivelyDisabled || undefined"
        :aria-labelledby="inputLabelledBy"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="fieldStatus?.type === 'error' || typed.isInvalid ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :aria-expanded="isOpen"
        aria-haspopup="dialog"
        :aria-controls="isOpen ? popoverId : undefined"
        aria-autocomplete="none"
        autocomplete="off"
        :class="inputClass"
        @input="handleInputChange"
        @focus="handleFocus"
        @blur="handleBlur"
        @click="handleInputClick"
        @keydown="handleInputKeyDown" />
      <VisuallyHidden
        v-if="typed.calendarDescription != null"
        :id="calendarDescriptionID">
        {{ typed.calendarDescription }}
      </VisuallyHidden>
      <input
        v-if="typed.hiddenFormValue !== null && nameAttr != null"
        type="hidden"
        :name="nameAttr"
        :form="formAttr"
        :value="typed.hiddenFormValue" />
      <VisuallyHidden as="div" role="alert" aria-live="assertive">
        {{ typed.alertMessage }}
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
      <Layer
        ref="layerEl"
        :id="popoverId"
        :open="isOpen"
        :anchor="fieldEl"
        placement="below"
        alignment="start"
        offset="var(--spacing-1)"
        :light-dismiss="false"
        :dismiss-on-outside-press="false"
        :dismiss-on-escape="true"
        :trap-focus="true"
        :autofocus="false"
        :return-focus="false"
        @layer-element-change="ensurePopoverStyles"
        @presented="handleCalendarPresented"
        @update:open="handleLayerOpenChange">
        <div
          ref="popoverEl"
          class="astryx-popover astryx-date-input__popover"
          role="dialog"
          aria-modal="true"
          :aria-label="strings.dialogLabel"
          tabindex="-1">
          <Calendar
            v-if="isOpen"
            ref="calendarEl"
            :calendar="typed.calendar"
            mode="single"
            :value="shownValue ?? null"
            :min="min"
            :max="max"
            :date-constraints="dateConstraints"
            :week-starts-on="resolvedWeekStartsOn"
            :number-of-months="numberOfMonths"
            @change="handleCalendarChange" />
          <div
            data-astryx-popover-fallback-close=""
            class="astryx-date-input__fallback-close-wrapper">
            <Button
              variant="secondary"
              :label="strings.closeCalendar"
              @click="closeCalendar()" />
          </div>
        </div>
      </Layer>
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
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/DateInput.tsx（1251 行，
// PointerDateField 主路径）+ useTypedDate.ts。native / touch 表面在
// NativeDateField.vue / TouchDateField.vue，表面选择见 DateInput.vue。

/**
 * @file DateInput.vue
 * @input props：value/defaultValue + label/description/status/format/min/max/
 *   dateConstraints/hasClear/weekStartsOn/numberOfMonths/… + Field 家族样式
 * @output 日期输入（pointer surface）：Field 外壳（label/description/status）+
 *   可视控制盒 `.astryx-date-input`（data-size/data-status/data-disabled）+
 *   日历图标按钮 + `<input type="text" role="combobox">` + 日历弹层（Layer +
 *   最小 Gregorian 月历）+ 清除/状态/加载。
 * @position Tier 3 输入控件；DateInput 主路径实现。
 *
 * 受控/非受控（docs/02 §4）：
 * - `value` 提供即受控；`defaultValue` 为非受控初始值（Vue 增补，官方无）；
 * - 任何变化触发 `update:value`（`v-model:value`）与 `change` 事件；
 *   同时保留官方 `onChange` 回调 prop。
 *
 * 已登记偏差（详见 README / docs/parity/DateInput.md）：
 * - 历法：官方 16 种 ECMA-402 历法全部支持（显示/键入解析/`calendarDescription`），
 *   日历弹层传 `typed.calendar`；
 * - i18n：日期格式化/解析随 Provider locale，UI 文案仍是本地英文 shim。
 */

import {
  computed,
  nextTick,
  onMounted,
  ref,
  useId,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, isFocusDetached, themeProps, toStyle} from '../../utils';
import {containsAlongFlatTree} from '../../composables/flatTree';
import {activeElementFor, isDocument, isNode, isShadowRoot} from '../../composables/nodeType';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {Layer} from '../Layer';
import {noteOutsideDismissal, watchOutsidePress} from '../Layer/outsidePress';
import {
  inputDisabledFocusStyles,
  inputStatusBorderStyles,
  inputStatusFocusWithinStyles,
  inputStatusHoverShadowStyles,
  inputWrapperStyles,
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
import {
  FOCUSABLE_SELECTOR,
  isDisabledWithin,
  preferTabStops,
} from '../../composables';
import {Calendar} from '../Calendar';
import {Tooltip} from '../Tooltip';
import {useLayerId} from '../Layer';
import DateInputSurface from './DateInputSurface.vue';
import DateInputStatusIcon from './DateInputStatusIcon.vue';
import DateInputClearButton from './DateInputClearButton.vue';
import {ensureDateInputPopoverStyles} from './DateInput.popoverStyles';
import {getInputARIA, joinAriaIDs} from '../../utils/inputAria';
import {isImeKeyEvent} from '../../composables/platform';
import {useInputContainer} from '../../composables/useInputContainer';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {
  createDateConstraintCheck,
  useTypedDateField,
} from './DateInput.useTypedDate';
import {normalizeDayOfWeek} from './DateInput.date';
import {useDateInputStrings} from './DateInput.strings';
import {useFormLayoutContext} from '../FormLayout';
import {useDateInputAttrs} from './useDateInputAttrs';
import {useDateInputState} from './useDateInputState';
import type {
  DateInputProps,
  DayOfWeek,
  ISODateString,
} from './DateInput.types';

defineOptions({name: 'AstryxDateInputPointerField', inheritAttrs: false});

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
  presentation: 'adaptive-native',
  defaultValue: undefined,
});

const strings = useDateInputStrings();

const {rest: restProps, container} = useDateInputAttrs(props);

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
// 受控 / 非受控值（Vue 增补：defaultValue）
// ---------------------------------------------------------------------------
const {currentValue, shownValue, isBusy, change} = useDateInputState();
const isEffectivelyDisabled = computed(
  () => isDisabled.value || isBusy.value,
);

// ---------------------------------------------------------------------------
// ids（官方 useId 顺序：id / fieldLabelID / inputLabelID / descriptionID /
// statusMessageID / calendarDescriptionID / popover id）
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
const calendarDescriptionID = useId();
const popoverId = useId();
const layerEl = ref<InstanceType<typeof Layer> | null>(null);
const calendarEl = ref<InstanceType<typeof Calendar> | null>(null);
const popoverEl = ref<HTMLElement | null>(null);
const fieldEl = ref<HTMLElement | null>(null);
const inputEl = ref<HTMLInputElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => strings.loading, inputEl);

// ---------------------------------------------------------------------------
// aria 连线（官方 getInputARIA + joinAriaIDs）
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// 日历 / presentation / 约束
// ---------------------------------------------------------------------------
// `calendar` 由 DateInput.vue 解析（自身 prop → Provider → gregory）后下传；
// 16 种 ECMA-402 历法全部可用（i18n/calendarSystem.ts 的纯 TS 实现）。
const min = computed(() => props.min);
const max = computed(() => props.max);
const constraints = computed(() => props.dateConstraints);
const dateConstraints = constraints;
const isDateDisabled = createDateConstraintCheck(min, max, constraints);

const resolvedWeekStartsOn = computed<DayOfWeek>(() =>
  normalizeDayOfWeek(props.weekStartsOn ?? 0),
);

// ---------------------------------------------------------------------------
// typed entry（官方 useTypedDateField）
// ---------------------------------------------------------------------------
const resolvedPlaceholder = computed(
  () => props.placeholder ?? strings.placeholder,
);

const formLayout = useFormLayoutContext();
const typed = useTypedDateField({
  source: 'DateInput',
  calendar: () => props.calendar,
  value: currentValue,
  shownValue,
  format: () => props.format,
  min,
  max,
  isDateDisabled,
  onChange: newValue => fireChange(newValue),
  onClear: () => {
    if (currentValue.value !== undefined) fireChange(undefined);
  },
  isDisabled: isEffectivelyDisabled,
  status: () => props.status,
  isStatusAnnounced: !inputGroup,
  onEntryErrorChange: computed(() => props.onEntryErrorChange),
  hasPlaceholder: () => props.placeholder != null,
  entryErrorBehavior: () => props.entryErrorBehavior ?? formLayout.value.defaultEntryErrorBehavior ?? 'complete',
  onTypedDate: iso => calendarEl.value?.navigateTo(iso),
});

const fieldStatus = computed(() => typed.fieldStatus);

// ---------------------------------------------------------------------------
// 值变化（官方 fireChange：onChange → changeAction/optimistic）
// ---------------------------------------------------------------------------
function fireChange(newValue: ISODateString | undefined): void {
  if (isEffectivelyDisabled.value) return;
  change(newValue);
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

// 官方 `<Field {...container}>`：containerClassName/containerStyle 作用于 Field 根元素
const containerClassName = computed(() => container.value.className);
const containerStyle = computed(() => container.value.style);

// ---------------------------------------------------------------------------
// 控制盒（官方 mergeProps(themeProps('date-input', …), inputWrapperStyles…, sizeStyles…,
// status 类, group 类, controlClassName/controlStyle)）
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

const controlStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const inputClass = computed(() =>
  cx(
    'astryx-date-input__input',
    isEffectivelyDisabled.value && 'astryx-date-input__input--disabled',
    typed.isInvalid && 'astryx-date-input__input--invalid',
  ),
);

const toggleClass = computed(() =>
  cx(
    'astryx-date-input__toggle',
    isEffectivelyDisabled.value && 'astryx-date-input__toggle--disabled',
  ),
);

const toggleIconTheme = computed(() =>
  themeProps('date-input-toggle-icon', {
    state: isOpen.value ? 'expanded' : 'collapsed',
  }),
);

// ---------------------------------------------------------------------------
// 状态图标（官方 useInputStatusIcon 的 attached/detached 子集）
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
// aria 连线（官方 getInputARIA）
// ---------------------------------------------------------------------------
const inputAria = computed(() =>
  getInputARIA(
    inputLabelID,
    [ariaDescribedByProp.value],
    inputGroup,
  ),
);
const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? joinAriaIDs(
        inputAria.value.ariaLabelledBy ?? fieldLabelID,
        ariaLabelledByProp.value,
      )
    : inputAria.value.ariaLabelledBy,
);
const resolvedDescribedBy = computed(() =>
  joinAriaIDs(
    props.description ? descriptionID : null,
    typed.calendarDescription != null ? calendarDescriptionID : null,
    fieldStatus.value?.message && props.statusVariant !== 'tooltip'
      ? statusMessageID
      : null,
    statusHasTooltip.value ? statusTooltipId : null,
    showsDisabledMessage.value ? disabledMessageTooltipId : null,
    ariaDescribedByProp.value,
  ),
);

// ---------------------------------------------------------------------------
// 清除按钮（官方 hasClear && value !== undefined && !isEffectivelyDisabled）
// ---------------------------------------------------------------------------
const showClear = computed(
  () =>
    props.hasClear &&
    currentValue.value !== undefined &&
    !isEffectivelyDisabled.value,
);
const clearLabel = computed(() => strings.clear(props.label));

function handleClear(event?: MouseEvent): void {
  fireChange(undefined);
  typed.reset();
  if (event == null || event.detail === 0) {
    inputEl.value?.focus();
  } else {
    const view = inputEl.value?.ownerDocument.defaultView;
    const focus = () => inputEl.value?.focus({preventScroll: true});
    if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(focus);
    else setTimeout(focus, 0);
  }
}

// ---------------------------------------------------------------------------
// 弹层（官方 usePopover 的 Vue 等价物：Layer + 手动外部点击/焦点返回）
// ---------------------------------------------------------------------------
const isOpen = ref(false);
let focusOnPresentation = false;

function ensurePopoverStyles(surface: HTMLElement | null = fieldEl.value): void {
  const root = surface?.getRootNode();
  if (isDocument(root) || isShadowRoot(root)) ensureDateInputPopoverStyles(root);
}

const FALLBACK_CLOSE_SELECTOR = '[data-astryx-popover-fallback-close]';

/**
 * 官方 `focusFirstContentControl`：聚焦弹层内容里第一个可聚焦控件
 * （优先 tab stop；跳过隐藏的兜底关闭按钮与禁用元素）。
 */
function focusFirstContentControl(): boolean {
  const container = popoverEl.value;
  if (container == null) return false;
  const focusable = preferTabStops(
    Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      element =>
        element.closest(FALLBACK_CLOSE_SELECTOR) == null &&
        !isDisabledWithin(element, container),
    ),
  );
  for (const element of focusable) {
    try {
      element.focus();
    } catch {
      continue;
    }
    if (activeElementFor(element) === element) return true;
  }
  return false;
}

function openCalendar(skipAutoFocus = false): void {
  if (isEffectivelyDisabled.value || isOpen.value) return;
  ensurePopoverStyles();
  focusOnPresentation = !skipAutoFocus;
  isOpen.value = true;
}

function handleCalendarPresented(): void {
  if (!isOpen.value || !focusOnPresentation) return;
  focusOnPresentation = false;
  focusFirstContentControl();
}

function closeCalendar(movingAway = false): void {
  if (!isOpen.value) return;
  focusOnPresentation = false;
  isOpen.value = false;
  if (!movingAway) {
    void nextTick(() => {
      const input = inputEl.value;
      if (!isOpen.value && input?.isConnected && isFocusDetached(input.ownerDocument)) input.focus();
    });
  }
}

function handleLayerOpenChange(open: boolean): void {
  if (!open) closeCalendar();
}

function isLabelFor(target: EventTarget | null): boolean {
  const node = target as Partial<HTMLLabelElement> | null;
  return (
    inputEl.value != null &&
    node != null &&
    node.nodeType === 1 &&
    node.localName === 'label' &&
    node.control === inputEl.value
  );
}

function isInsideOwnedLayer(target: EventTarget | null): boolean {
  return isNode(target) && (
    containsAlongFlatTree(fieldEl.value, target) ||
    containsAlongFlatTree(layerEl.value?.el ?? null, target) ||
    isLabelFor(target)
  );
}

watch([isOpen, fieldEl], ([open, field], _, onCleanup) => {
  if (!open || !field) return;
  onCleanup(watchOutsidePress(field, path => {
    const layer = layerEl.value?.el;
    return path.includes(field) || (layer != null && path.includes(layer)) || path.some(isLabelFor);
  }, () => closeCalendar(), {root: field.getRootNode()}));
}, {flush: 'post'});

const handleToggle = (): void => {
  if (isEffectivelyDisabled.value) return;
  if (isOpen.value) closeCalendar(false);
  else openCalendar(false);
};

const handleInputClick = (): void => {
  if (!isEffectivelyDisabled.value && !isOpen.value) openCalendar(true);
};

const handleInputChange = (event: Event): void => {
  typed.handleChange((event.target as HTMLInputElement).value);
};

function handleFocus(): void {
  typed.handleFocus();
}

function handleBlur(): void {
  typed.handleBlur();
}

function handleFieldBlur(event: FocusEvent): void {
  const next = event.relatedTarget;
  if (
    !isOpen.value ||
    next == null ||
    isInsideOwnedLayer(next)
  ) {
    return;
  }
  const doc = fieldEl.value?.ownerDocument;
  if (doc) noteOutsideDismissal(doc);
  closeCalendar(true);
}

function handleInputKeyDown(event: KeyboardEvent): void {
  if (isImeKeyEvent(event)) return;
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault();
    closeCalendar(false);
    return;
  }
  if (event.key === 'ArrowDown' && !isOpen.value) {
    event.preventDefault();
    if (!isEffectivelyDisabled.value) openCalendar(true);
    return;
  }
  if (event.key === 'Enter' && (typed.isPending || isEffectivelyDisabled.value)) {
    event.preventDefault();
    typed.commit();
  }
}

// 官方 handleDateSelect：日历选择后写值、清草稿、关闭弹层
function handleCalendarChange(value: unknown): void {
  if (isDisabled.value) return;
  if (typeof value !== 'string') return;
  const selectedDate = value as ISODateString;
  fireChange(selectedDate);
  typed.reset();
  closeCalendar(false);
}

// ---------------------------------------------------------------------------
// wrapper 点击聚焦（官方 useInputContainer）
// ---------------------------------------------------------------------------
const {onClick: handleWrapperClick, onMouseUp: handleWrapperMouseUp} =
  useInputContainer({
    containerRef: fieldEl,
    inputRef: inputEl,
    disabled: () => isEffectivelyDisabled.value,
  });

// ---------------------------------------------------------------------------
// 原生属性透传（base props 落在 input 上，官方约定）
// ---------------------------------------------------------------------------
const nameAttr = computed(
  () => restProps.value.name as string | undefined,
);
const formAttr = computed(
  () => restProps.value.form as string | undefined,
);
const inputAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  const skip = new Set([
    'class',
    'style',
    'id',
    'name',
    'form',
    'aria-describedby',
    'aria-labelledby',
  ]);
  for (const [key, value] of Object.entries(restProps.value)) {
    if (skip.has(key) || (key === 'onClick' && isEffectivelyDisabled.value)) continue;
    out[key] = value;
  }
  return out;
});

// 官方 useMediaQuery 的 SSR 语义：服务端始终渲染 pointer surface —— 表面选择
// 在 DateInput.vue（切换器）里完成，这里只负责 pointer surface 本身。
onMounted(() => {
  ensurePopoverStyles();
});

defineExpose({
  /** 暴露内部 input 元素（官方 ref 转发到日期输入）。 */
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  select: () => inputEl.value?.select(),
  /** 官方 popover 语义的打开/关闭（内部 API）。 */
  open: () => openCalendar(false),
  close: () => closeCalendar(false),
});
</script>

<style>
@layer astryx-base {
  /* 官方 DateInput.tsx sizeStyles.sm/md/lg */
  .astryx-date-input--size-sm {
    height: var(--size-element-sm);
    min-width: 180px;
  }
  .astryx-date-input--size-md {
    height: var(--size-element-md);
    min-width: 180px;
  }
  .astryx-date-input--size-lg {
    height: var(--size-element-lg);
    min-width: 180px;
  }

  /* 官方 DateInput.tsx styles.iconButton */
  .astryx-date-input__toggle {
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

  .astryx-date-input__toggle[aria-disabled='true'],
  .astryx-date-input__toggle--disabled {
    cursor: default;
  }

  .astryx-date-input__toggle:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 DateInput.tsx styles.input */
  .astryx-date-input__input {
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
      .astryx-date-input__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  .astryx-date-input__input::placeholder {
    color: var(--color-text-secondary);
  }

  /* 官方 DateInput.tsx styles.inputDisabled */
  .astryx-date-input__input--disabled {
    cursor: default;
  }

  /* 官方 DateInput.tsx styles.inputInvalid */
  .astryx-date-input__input--invalid {
    color: var(--color-text-secondary);
  }

  /*
   * 弹层内容容器（官方 usePopover 的 contentWrapper：position: relative）。
   * 表面视觉（背景/圆角/阴影）由 DateInput.popoverStyles.ts 运行时注入，
   * 对应官方 Popover 的 StyleX 模块（不在 DateInput spec 内，避免 L3 假失败）。
   */
  /* 官方 usePopover 的 contentWrapper 只有 position: relative；焦点轮廓抑制
     由 `.astryx-popover` 基础规则的 longhand（focusOutlineProps）承担，本元素
     不另写 `outline` 简写（官方无此声明）。 */
  .astryx-date-input__popover {
    position: relative;
  }
}
</style>
