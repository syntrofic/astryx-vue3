<template>
  <Field v-bind="fieldProps">
    <div
      ref="containerEl"
      :class="wrapperClass"
      :data-size="size"
      :data-status="status?.type ?? undefined"
      :data-disabled="isDisabled ? 'disabled' : undefined"
      :data-readonly="isReadOnly ? 'readonly' : undefined"
      :style="controlStyle"
      @click="handleWrapperClick"
      @mouseup="handleWrapperMouseUp">
      <span v-if="hasStartIcon" class="astryx-text-area__start-icon">
        <StartIcon v-if="hasPropIcon" />
        <slot v-else name="start-icon" />
      </span>
      <textarea
        ref="textareaEl"
        v-bind="inputAttrs()"
        :id="id"
        :name="isDisabled ? undefined : htmlName"
        :value="displayValue"
        :placeholder="placeholder"
        :rows="rows"
        :maxlength="htmlMaxLength"
        :autocomplete="autoComplete"
        :aria-disabled="isDisabled ? 'true' : undefined"
        :readonly="isReadOnly || isDisabled || undefined"
        :spellcheck="hasSpellCheck"
        :autofocus="hasAutoFocus"
        :data-autofocus="hasAutoFocus || undefined"
        :aria-labelledby="inputLabelledBy"
        :aria-describedby="resolvedDescribedBy"
        :aria-required="isEffectivelyRequired ? 'true' : undefined"
        :aria-invalid="isInvalid ? 'true' : undefined"
        :aria-busy="isBusy || undefined"
        :class="textareaClass"
        @input="handleInput"
        @paste="handlePaste"
        @focus="onFocus"
        @blur="onBlur" />
      <span v-if="isBusy || showStatusIcon || hasStatusTooltip" class="astryx-text-area__end-slot">
        <Spinner v-if="isBusy" size="sm" aria-hidden="true" />
        <template v-if="hasStatusTooltip">
          <button
            ref="statusButtonEl"
            type="button"
            class="astryx-text-area__status-button"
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
      </span>
      <div
        v-if="maxLength != null"
        :id="counterID"
        :class="[
          'astryx-text-area-counter',
          'astryx-text-area__counter',
          valueLength > maxLength && 'astryx-text-area__counter--error',
        ]">
        <Icon v-if="valueLength > maxLength" icon="warning" size="sm" />
        {{ t('@astryx.textArea.counter', {count: valueLength, limit: maxLength}) }}
      </div>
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
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TextArea/TextArea.tsx（776 行）

/**
 * @file TextArea.vue
 * @input props：value/defaultValue + label/description/status/rows/size/maxLength/…
 * @output 多行文本输入：Field 外壳 + 可视控制盒 `.astryx-text-area`（data-size/
 *   data-status/data-disabled/data-readonly）+ 原生 `<textarea>` + 状态图标/Spinner/
 *   字符计数器（超限有非颜色提示与 aria-invalid）。
 * @position Tier 3 输入控件；与 TextInput 同族。
 */

import {useInputStatusTooltipPress} from '../../composables/useInputStatusIcon';
import {useAnnounce} from '../../composables/useAnnounce';
import {characterCount} from '../../utils/characters';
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
import {cx, themeProps, toStyle} from '../../utils';
import {Icon, renderIconSlot, type IconName} from '../Icon';
import {Tooltip} from '../Tooltip';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {Field, useFieldInputStyling, useResolvedRequired, type FieldProps} from '../Field';
import {useBusyAnnouncement, useControllableState} from '../../composables';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TextArea/TextArea.generated';
import inputStatusIconEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';
import {getInputARIA} from '../../utils/inputAria';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {useInputContainer} from '../../composables/useInputContainer';
import {textChangeEvent} from '../TextInput';
import type {TextAreaChangeEvent, TextAreaProps, TextAreaStatusType} from './TextArea.types';

registerEnglishFallback(english);
registerEnglishFallback(inputStatusIconEnglish);

defineOptions({name: 'AstryxTextArea', inheritAttrs: false});

const t = useComponentTranslator();

const props = withDefaults(defineProps<TextAreaProps>(), {
  rows: 3,
  statusVariant: 'attached',
  isLabelHidden: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  isReadOnly: false,
  isLoading: false,
  hasSpellCheck: true,
  hasAutoFocus: false,
  hasAutoCorrect: undefined,
});

const size = useSize(() => props.size, 'md');

const emit = defineEmits<{
  'update:value': [value: string];
  change: [value: string, event: TextAreaChangeEvent];
}>();

const attrs = useAttrs();
const {container} = useFieldInputStyling('TextArea', attrs, {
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
// ids（官方 useId 顺序：id / fieldLabelID / descriptionID / statusMessageID / counterID）
// ---------------------------------------------------------------------------
const generatedID = useId();
const idFromAttrs = computed(
  () => attrs.id as string | undefined,
);
const id = computed(() => idFromAttrs.value ?? generatedID);
const fieldLabelID = useId();
const descriptionID = useId();
const statusMessageID = useId();
const counterID = useId();


const isDisabled = computed(() => props.isDisabled);
const isReadOnly = computed(() => props.isReadOnly);
const isEffectivelyRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

// ---------------------------------------------------------------------------
// busy / 字符计数
// ---------------------------------------------------------------------------
const pendingValue = ref<string | null>(null);
const displayValue = computed(() => pendingValue.value ?? currentValue.value);
const isBusy = computed(() => props.isLoading || displayValue.value !== currentValue.value);
let actionRevision = 0;

// 受控语义：prop 未跟随时把 DOM 值拉回 prop
watch(() => displayValue.value, next => {
  const textarea = textareaEl.value;
  if (textarea != null && textarea.value !== next) textarea.value = next;
});

const COUNTER_WARNING_THRESHOLD = 0.8;
const announce = useAnnounce();
let counterZone: 'under' | 'near' | 'over' | null = null;

function announceCounter(value: string): void {
  const {maxLength} = props;
  if (maxLength == null) return;

  const length = characterCount(value);
  const zone = length > maxLength ? 'over'
    : length >= maxLength * COUNTER_WARNING_THRESHOLD ? 'near' : 'under';
  if (zone === counterZone) return;
  counterZone = zone;
  if (zone === 'over') {
    announce(t('@astryx.textArea.charactersOverLimit', {count: length - maxLength}), 'assertive');
  } else if (zone === 'near') {
    announce(t('@astryx.textArea.charactersRemaining', {count: maxLength - length}));
  }
}

const valueLength = computed(() =>
  props.maxLength != null ? characterCount(displayValue.value) : 0,
);

const isInvalid = computed(
  () =>
    props.status?.type === 'error' ||
    (props.maxLength != null && valueLength.value > props.maxLength),
);

// ---------------------------------------------------------------------------
// 状态图标（attached 显示；tooltip 变体改为可聚焦按钮 + 可见浮层；detached 不显示）
// ---------------------------------------------------------------------------
const STATUS_ICON: Record<TextAreaStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};
const showStatusIcon = computed(
  () =>
    props.status != null &&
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
  () => props.statusVariant === 'tooltip' && !!props.status?.message,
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
// aria 连线
// ---------------------------------------------------------------------------
const ariaDescribedByProp = computed(
  () => attrs['aria-describedby'] as string | undefined,
);
const ariaLabelledByProp = computed(
  () => attrs['aria-labelledby'] as string | undefined,
);

const hasMessagelessError = computed(
  () => props.status?.type === 'error' && !props.status.message,
);

const inputAria = computed(() =>
  getInputARIA(inputLabelID, [
    props.description ? descriptionID : null,
    (props.statusVariant !== 'tooltip' && props.status?.message) ||
    hasMessagelessError.value
      ? statusMessageID
      : null,
    hasStatusTooltip.value ? statusTooltipID : null,
    showsDisabledMessage.value ? disabledTooltipID : null,
    props.maxLength != null ? counterID : null,
  ]),
);

// inputLabelID 仅用于组内 label（InputGroup 尚未落地时保持官方占位语义）
const inputLabelID = useId();

const inputLabelledBy = computed(() =>
  ariaLabelledByProp.value != null
    ? [fieldLabelID, ariaLabelledByProp.value].filter(Boolean).join(' ')
    : undefined,
);

const resolvedDescribedBy = computed(
  () =>
    [ariaDescribedByProp.value, inputAria.value.ariaDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined,
);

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
// 控制盒
// ---------------------------------------------------------------------------
const wrapperTheme = computed(() =>
  themeProps('text-area', {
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
    // 官方 TextArea 只应用 inputWrapperStyles.base + textField + 自己的
    // styles.wrapper（wrapper 是「裸定位上下文」，padding 归零）；**不应用**
    // inputRowSizeStyles[size] 的单行定高。若沿用 `--size-*` 类，多行 textarea
    // 会把定高盒撑出（L5：整块 800×56 而非 94）；尺寸内边距由 textarea 自己的
    // `__textarea--size-*` 规则承担。
    isDisabled.value && 'astryx-field-input__box--disabled',
    isDisabled.value && 'astryx-field-input__ring',
    props.status && `astryx-field-input__box--status-${props.status.type}`,
    props.status &&
      !isDisabled.value &&
      `astryx-field-input__box--status-hover-${props.status.type}`,
    props.status && `astryx-field-input__box--status-focus-within-${props.status.type}`,
    props.controlClassName,
  ),
);

const controlStyle = computed<CSSProperties | undefined>(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

const textareaClass = computed(() =>
  cx(
    'astryx-text-area-control',
    themeProps('text-area-control').class,
    'astryx-text-area__textarea',
    size.value === 'lg' && 'astryx-text-area__textarea--size-lg',
    isDisabled.value && 'astryx-text-area__textarea--disabled',
    hasStartIcon.value && 'astryx-text-area__textarea--with-start-icon',
    (isBusy.value || showStatusIcon.value) && 'astryx-text-area__textarea--with-status',
    isBusy.value && showStatusIcon.value && 'astryx-text-area__textarea--with-busy-status',
    props.maxLength != null && 'astryx-text-area__textarea--with-counter',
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
// 输入 / 粘贴
// ---------------------------------------------------------------------------
const textareaEl = ref<HTMLTextAreaElement | null>(null);
useMobileKeyboard(textareaEl);
const containerEl = ref<HTMLDivElement | null>(null);
useBusyAnnouncement(() => isBusy.value, () => t('@astryx.spinner.loading'), containerEl);

async function handleInput(event: Event): Promise<void> {
  if (isDisabled.value || isReadOnly.value) return;
  const target = event.target as HTMLTextAreaElement;
  const newValue = target.value;
  announceCounter(newValue);
  const change = textChangeEvent(event) as TextAreaChangeEvent;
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
      if (textareaEl.value === target && target.value !== displayValue.value) target.value = displayValue.value;
    }
  } else {
    await nextTick();
    if (textareaEl.value === target && target.value !== displayValue.value) target.value = displayValue.value;
  }
}

function handlePaste(event: ClipboardEvent): void {
  if (isDisabled.value) return;
  props.onPaste?.(event);
}

const onFocus = (event: FocusEvent): void => props.onFocus?.(event);
const onBlur = (event: FocusEvent): void => props.onBlur?.(event);

// ---------------------------------------------------------------------------
// wrapper 点击聚焦
// ---------------------------------------------------------------------------
const {onClick: handleWrapperClick, onMouseUp: handleWrapperMouseUp} =
  useInputContainer({
    containerRef: containerEl,
    inputRef: textareaEl,
    disabled: () => isDisabled.value || isBusy.value,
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
    'onPaste',
    'onFocus',
    'onBlur',
  ]);
  for (const [key, value] of Object.entries(withholdCallerHandlers(attrs, isDisabled.value))) {
    if (skip.has(key)) continue;
    out[key] = value;
  }
  Object.assign(out, traitAttrs.value);
  return out;
}

defineExpose({
  el: textareaEl,
  focus: () => textareaEl.value?.focus(),
  blur: () => textareaEl.value?.blur(),
  select: () => textareaEl.value?.select(),
});

onMounted(() => {
  if (props.hasAutoFocus) textareaEl.value?.focus();
});
</script>

<style>
@layer astryx-base {
  /* 官方 useInputStatusIcon styles.statusButton：tooltip 变体的可聚焦状态按钮 */
  .astryx-text-area__status-button {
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

  .astryx-text-area__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }


  /* 官方 TextArea.tsx styles.wrapper */
  .astryx-text-area {
    z-index: 1;
    display: block;
    padding-block: 0;
    padding-inline: 0;
    --_textarea-inline-padding: var(--spacing-2);
  }

  /* 官方 styles.textarea */
  .astryx-text-area__textarea {
    display: block;
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
    border-width: 0;
    border-style: none;
    padding-block: var(--spacing-1);
    padding-inline: var(--_textarea-inline-padding);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    outline: none;
    resize: vertical;
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-text-area__textarea {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-text-area__textarea::placeholder {
    color: var(--color-text-secondary);
  }
  .astryx-text-area__textarea--disabled {
    cursor: default;
  }
  .astryx-text-area__textarea--size-lg {
    padding-block: var(--spacing-2);
  }
  .astryx-text-area__textarea--with-start-icon {
    padding-inline-start: calc(var(--_textarea-inline-padding) + var(--spacing-6));
  }
  .astryx-text-area__textarea--with-status {
    padding-inline-end: calc(var(--_textarea-inline-padding) + var(--spacing-6));
  }
  .astryx-text-area__textarea--with-busy-status {
    padding-inline-end: calc(var(--_textarea-inline-padding) + var(--spacing-12));
  }
  .astryx-text-area__textarea--with-counter {
    padding-bottom: var(--spacing-7);
  }

  /* 官方 styles.startIcon */
  .astryx-text-area__start-icon {
    position: absolute;
    top: var(--spacing-2);
    inset-inline-start: var(--_textarea-inline-padding);
    pointer-events: none;
    display: flex;
  }

  /* 官方 styles.endSlot */
  .astryx-text-area__end-slot {
    position: absolute;
    top: var(--spacing-2);
    inset-inline-end: var(--_textarea-inline-padding);
    pointer-events: none;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }

  /* 官方 styles.counter / counterError */
  .astryx-text-area__counter {
    position: absolute;
    bottom: var(--spacing-1);
    inset-inline-end: var(--_textarea-inline-padding);
    pointer-events: none;
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-text-area__counter--error {
    color: var(--color-text-error);
  }
}
</style>
