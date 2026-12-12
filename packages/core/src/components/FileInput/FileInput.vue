<template>
  <Field v-bind="fieldProps">
    <div :ref="bindDisabledTooltip" v-bind="containerProps">
      <!-- 视觉隐藏的真实按钮：承载可访问名/aria，是字段的可聚焦控件 -->
      <VisuallyHidden>
        <button
          ref="triggerEl"
          type="button"
          tabindex="0"
          :aria-disabled="isSelectionDisabled ? 'true' : undefined"
          :aria-label="triggerLabel"
          :aria-busy="isBusy ? 'true' : undefined"
          :aria-invalid="status?.type === 'error' ? 'true' : undefined"
          v-bind="triggerAriaProps()"
          :aria-describedby="triggerDescribedBy"
          @click="handleClick"
          @keydown="handleKeyDown" />
      </VisuallyHidden>
      <!-- 视觉隐藏的原生文件输入：保留 input[type=file] 的全部原生语义 -->
      <input
        ref="inputEl"
        v-bind="inputAttrs()"
        :id="id"
        type="file"
        :accept="accept"
        :multiple="isMultiple"
        :form="isDisabled ? '' : undefined"
        aria-hidden="true"
        tabindex="-1"
        class="astryx-file-input__hidden-input"
        @click="handleInputClick"
        @change="handleInputChange" />

      <template v-if="isDropzone">
        <template v-if="isBusy">
          <Spinner size="md" aria-hidden="true" />
        </template>
        <template v-else-if="hasFiles">
          <div
            class="astryx-file-input__file-name-text astryx-file-input__file-name-dropzone">
            {{ fileNames }}
          </div>
        </template>
        <template v-else>
          <Icon
            icon="upload"
            size="md"
            color="secondary"
            v-bind="iconTheme" />
          <span class="astryx-file-input__placeholder-text">{{
            isDragOver ? DROP_HINT : displayPlaceholder
          }}</span>
        </template>
      </template>

      <template v-else>
        <template v-if="isBusy">
          <span class="astryx-file-input__file-name-text">{{
            fileNames ?? displayPlaceholder
          }}</span>
          <Spinner size="sm" aria-hidden="true" />
        </template>
        <template v-else>
          <Icon
            icon="upload"
            size="sm"
            color="secondary"
            v-bind="iconTheme" />
          <span :class="fileNameClasses">{{ fileNames ?? displayPlaceholder }}</span>
          <Icon
            v-if="showStatusIcon"
            :icon="statusIconName"
            size="md"
            :color="status!.type"
            v-bind="statusIconTheme" />
        </template>
      </template>

      <template v-if="hasStatusTooltip">
        <button
          :ref="bindStatusTooltip"
          type="button"
          class="astryx-file-input__status-button"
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
        <component :is="statusTooltip.renderTooltip(status?.message)" />
      </template>

      <FileInputClearButton
        v-if="showClear"
        :label="clearLabel"
        :onClick="handleClear" />
    </div>

    <VisuallyHidden v-if="conveysRequired" :id="requiredID">
      {{ REQUIRED_TEXT }}
    </VisuallyHidden>

    <component
      v-if="showsDisabledMessage"
      :is="disabledTooltip.renderTooltip(disabledMessage)" />
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FileInput/FileInput.tsx（1046 行）

/**
 * @file FileInput.vue
 * @input props：label / value / onChange / changeAction / accept / isMultiple /
 *   maxSize / maxFiles / isDisabled / disabledMessage / isRequired / isLoading /
 *   status / statusVariant / description / placeholder / mode / isOptional /
 *   width / labelTooltip / container* / control* / id
 * @output Field 外壳（label/description/status）+ 可视控制盒 `.astryx-file-input`
 *   （data-mode / data-status）+ 视觉隐藏的真实 `<button>`（可访问名与 aria，
 *   包括 aria-disabled / aria-busy / aria-invalid / aria-describedby）+
 *   视觉隐藏的原生 `<input type="file">`（accept / multiple / form / files 事件，
 *   aria-hidden + tabindex=-1）+ 图标/占位/文件名/Spinner/清除按钮 + 拖拽态样式
 * @position Tier 3 文件上传输入控件。
 *
 * 官方行为映射（逐条）：
 * - 点击/Enter/Space 打开文件选择器（disabled/busy 时阻止）；容器点击用
 *   clickable-container 语义忽略清除按钮等嵌套交互元素。
 * - `dropzone` 模式支持 dragenter/over/leave/drop；拖入高亮 `isDragOver`，
 *   拖拽离开只在实际离开容器时结束高亮（relatedTarget 判定）。
 * - 选择后 `validateFiles`（accept → maxSize → maxFiles）聚合错误为一条 error
 *   status；有效文件经 `update:value` / `change` 上抛；成功选择播报一次
 *   （busy 期间不重复播报 loading）。
 * - `changeAction` 期间进入 busy（Spinner + aria-busy），结束回到受控值。
 *
 * 已登记偏差（docs/parity/FileInput.md）：
 */

import {useInputStatusTooltipPress} from '../../composables/useInputStatusIcon';
import {
  computed,
  nextTick,
  ref,
  shallowRef,
  toRaw,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
  type CSSProperties,
  type ComponentPublicInstance,
} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {Field, useFieldInputStyling, useResolvedRequired} from '../Field';
import type {FieldProps, FieldStatusPlacement} from '../Field';
import {Icon} from '../Icon';
import type {IconName} from '../Icon';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {useTooltip} from '../Tooltip';
import FileInputClearButton from './FileInputClearButton.vue';
import {validateFiles} from './FileInput.parts';
import {useAnnounce, useBusyAnnouncement, useClickableContainer} from '../../composables';
import {isHTMLElement, isNode} from '../../composables/nodeType';
import {registerEnglishFallback, useComponentTranslator, useListFormatter} from '../../i18n';
import english from '../../i18n/generated-english/FileInput/FileInput.generated';
import inputStatusIconEnglish from '../../i18n/generated-english/hooks/useInputStatusIcon.generated';
import type {FileInputProps, FileInputStatus} from './FileInput.types';

registerEnglishFallback(english);
registerEnglishFallback(inputStatusIconEnglish);

defineOptions({name: 'FileInput', inheritAttrs: false});

const props = withDefaults(defineProps<FileInputProps>(), {
  isLabelHidden: false,
  isMultiple: false,
  isDisabled: false,
  isRequired: false,
  isLoading: false,
  isOptional: false,
  mode: 'input',
});

// 官方 `useComponentTranslator()`：文案来自 Provider catalog（en fallback 见 generated-english）。
const t = useComponentTranslator();
const formatList = useListFormatter();

const emit = defineEmits<{
  (e: 'update:value', files: File | File[] | null): void;
  (e: 'change', files: File | File[] | null): void;
}>();

const attrs = useAttrs();

const {container} = useFieldInputStyling('FileInput', attrs, {
  get containerXstyle() { return props.containerXstyle; },
  get containerClassName() { return props.containerClassName; },
  get containerStyle() { return props.containerStyle; },
});
const containerEl = shallowRef<HTMLDivElement | null>(null);

// ---------------------------------------------------------------------------
// ids（官方 useId 顺序：id / descriptionID / statusMessageID / requiredID）
// ---------------------------------------------------------------------------
const generatedID = useId();
const id = computed(() => props.id ?? generatedID);
const descriptionID = useId();
const statusMessageID = useId();
const requiredID = useId();

// ---------------------------------------------------------------------------
// 状态与派生值
// ---------------------------------------------------------------------------
const validationError = ref<string | null>(null);

const status = computed<FileInputStatus | undefined>(
  () =>
    props.status ??
    (validationError.value
      ? {type: 'error', message: validationError.value}
      : undefined),
);

/** 官方：dropzone 的未指定 statusVariant 默认 detached（不支持 attached）。 */
const statusVariant = computed<FieldStatusPlacement>(
  () =>
    props.statusVariant ??
    (props.mode === 'dropzone' ? 'detached' : 'attached'),
);

const isDisabled = computed(() => props.isDisabled);
const isDropzone = computed(() => props.mode === 'dropzone');

// 官方 useResolvedRequired（含 FormLayout defaultOptionality）
const conveysRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

// ---------------------------------------------------------------------------
// busy（官方 useOptimistic + useTransition 的 Vue 等价物）
// ---------------------------------------------------------------------------
const pendingValue = shallowRef<File | File[] | null | undefined>(undefined);
let pendingActions = 0;
const isBusy = computed(
  () => props.isLoading || toRaw(optimisticValue.value) !== toRaw(props.value ?? null),
);
const isSelectionDisabled = computed(() => isDisabled.value || isBusy.value);

const optimisticValue = computed<File | File[] | null>(() =>
  pendingValue.value !== undefined
    ? (pendingValue.value as File | File[] | null)
    : (props.value ?? null),
);

const isDragOver = ref(false);
// 官方渲染期守卫：进入禁用/忙碌后拖拽高亮立即结束。
watch(isSelectionDisabled, disabled => {
  if (disabled && isDragOver.value) isDragOver.value = false;
});

// ---------------------------------------------------------------------------
// 播报（官方 useAnnounce + useBusyAnnouncement；成功选择播报一次，busy 不重复）
// ---------------------------------------------------------------------------
const announce = useAnnounce();
const isPickAnnounced = ref(false);
watch(isBusy, busy => {
  if (!busy) isPickAnnounced.value = false;
});
const settleBusy = useBusyAnnouncement(
  () => isBusy.value && !isPickAnnounced.value,
  () => t('@astryx.spinner.loading'),
  containerEl,
);

// ---------------------------------------------------------------------------
// 选择 / 清除
// ---------------------------------------------------------------------------
function emitFiles(files: File | File[] | null): void {
  emit('update:value', files);
  emit('change', files);
}

async function runChangeAction(files: File | File[] | null): Promise<void> {
  const action = props.changeAction;
  if (!action) return;
  pendingActions++;
  pendingValue.value = files;
  try {
    await action(files);
  } finally {
    pendingActions--;
    if (pendingActions === 0) pendingValue.value = undefined;
  }
}

async function handleFiles(fileList: File[]): Promise<void> {
  if (isSelectionDisabled.value) return;

  const {valid, errors} = validateFiles(
    fileList,
    props.accept,
    props.maxSize,
    props.maxFiles,
    props.isMultiple,
    t,
  );

  if (errors.length > 0) {
    // 每个被拒文件都被识别，合并为一条状态消息（WCAG 3.3.1）。
    validationError.value = formatList(errors);
  } else {
    validationError.value = null;
  }

  if (valid.length === 0) {
    emitFiles(null);
    return;
  }

  const result = (props.isMultiple ? valid : valid[0]) as File | File[];
  emitFiles(result);

  // 成功选择（无错误）礼貌播报；错误由 FieldStatus assertive 播报，避免双重播报。
  if (errors.length === 0) {
    settleBusy();
    isPickAnnounced.value = true;
    void nextTick(() => {
      if (!isBusy.value) isPickAnnounced.value = false;
    });
    const first = valid[0];
    announce(
      valid.length === 1 && first != null
        ? t('@astryx.fileInput.fileSelected', {fileName: first.name})
        : t('@astryx.fileInput.filesSelected', {count: valid.length}),
    );
  }

  await runChangeAction(result);
}

function handleInputChange(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const fileList = Array.from(target.files ?? []);
  const change = handleFiles(fileList);
  if (inputEl.value != null) inputEl.value.value = '';
  return change;
}

/** 官方：label/description 点击直接激活原生 input；disabled/busy 时取消。 */
function handleInputClick(event: MouseEvent): void {
  if (isSelectionDisabled.value) {
    event.preventDefault();
    return;
  }
  const caller = attrs.onClick as
    | ((event: MouseEvent) => void)
    | undefined;
  caller?.(event);
}

function handleClear(event: MouseEvent): Promise<void> {
  event.stopPropagation();
  validationError.value = null;
  isPickAnnounced.value = false;
  emitFiles(null);
  const change = runChangeAction(null);
  const input = inputEl.value;
  if (input == null) return change;
  input.value = '';
  const view = input.ownerDocument.defaultView;
  const trigger = triggerEl.value;
  if (event.detail === 0) {
    trigger?.focus();
  } else if (typeof view?.requestAnimationFrame === 'function') {
    // 延后到按钮卸载之后，避免 iOS Safari 点击时页面滚动跳回顶部。
    view.requestAnimationFrame(() => {
      trigger?.focus({preventScroll: true});
    });
  } else {
    trigger?.focus({preventScroll: true});
  }
  return change;
}

function handleClick(): void {
  if (!isSelectionDisabled.value) inputEl.value?.click();
}

/** 官方显式键盘激活（Enter/Space），保证合成 keydown 也能打开选择器。 */
function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (!isSelectionDisabled.value) inputEl.value?.click();
  }
}

// ---------------------------------------------------------------------------
// 拖拽（官方 dragDropProps 仅在 dropzone 模式接线）
// ---------------------------------------------------------------------------
function handleDragEnter(event: DragEvent): void {
  if (!isDropzone.value) return;
  event.preventDefault();
  event.stopPropagation();
  if (isSelectionDisabled.value) {
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
  } else {
    isDragOver.value = true;
  }
}

function handleDragOver(event: DragEvent): void {
  if (!isDropzone.value) return;
  event.preventDefault();
  event.stopPropagation();
  if (isSelectionDisabled.value) {
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
  } else {
    isDragOver.value = true;
  }
}

function handleDragLeave(event: DragEvent): void {
  if (!isDropzone.value) return;
  event.preventDefault();
  event.stopPropagation();
  const current = event.currentTarget as Node | null;
  const related = event.relatedTarget;
  if (isNode(related) && current != null && current.contains(related)) {
    return;
  }
  isDragOver.value = false;
}

function handleDrop(event: DragEvent): Promise<void> | undefined {
  if (!isDropzone.value) return;
  event.preventDefault();
  event.stopPropagation();
  isDragOver.value = false;
  if (isSelectionDisabled.value) return;
  const fileList = Array.from(event.dataTransfer?.files ?? []);
  if (fileList.length > 0) return handleFiles(fileList);
}

const dragHandlers = computed<Record<string, (event: DragEvent) => void | Promise<void>>>(
  () => {
    const handlers: Record<string, (event: DragEvent) => void | Promise<void>> = {};
    if (!isDropzone.value) return handlers;
    handlers.onDragenter = handleDragEnter;
    handlers.onDragover = handleDragOver;
    handlers.onDragleave = handleDragLeave;
    handlers.onDrop = handleDrop;
    return handlers;
  },
);

// ---------------------------------------------------------------------------
// 容器点击（官方 useClickableContainer；禁用时不接线）
// ---------------------------------------------------------------------------
const {
  onClick: onContainerClick,
  onMouseUp: onContainerMouseUp,
  onPointerDown: onContainerPointerDown,
} = useClickableContainer(() => ({
  containerRef: containerEl,
  onClick: handleClick,
  disabled: isSelectionDisabled.value,
}));

// ---------------------------------------------------------------------------
// 图标 / 文案
// ---------------------------------------------------------------------------
const iconTheme = computed(() =>
  themeProps('file-input-icon', {mode: props.mode}),
);

const STATUS_ICON: Record<'warning' | 'error' | 'success', IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

/**
 * 官方 useInputStatusIcon：attached 显示普通图标，detached 不显示；
 * tooltip 变体有消息时渲染可聚焦状态按钮和提示浮层。
 */
const showStatusIcon = computed(
  () =>
    status.value != null &&
    statusVariant.value !== 'detached' &&
    (statusVariant.value !== 'tooltip' || !status.value.message),
);
const statusIconName = computed<IconName>(() =>
  status.value ? STATUS_ICON[status.value.type] : 'error',
);
const statusIconTheme = computed(() =>
  themeProps('input-status-icon', {
    size: 'md',
    status: status.value?.type,
  }),
);

// tooltip 变体：可聚焦状态按钮 + 可见浮层（官方 useInputStatusIcon.tsx）
const hasStatusTooltip = computed(
  () => statusVariant.value === 'tooltip' && !!status.value?.message,
);
const statusButtonLabel = computed(() => {
  const type = status.value?.type;
  return type ? t(`@astryx.input.statusButton.${type}`) : '';
});
const statusTooltipPress = useInputStatusTooltipPress(hasStatusTooltip);
const statusTooltip = useTooltip({
  placement: 'above',
  get isOpen() { return statusTooltipPress.open.value; },
  get isEnabled() { return hasStatusTooltip.value; },
});
const statusTooltipID = computed(() => statusTooltip.describedBy);
function bindStatusTooltip(element: Element | ComponentPublicInstance | null) {
  statusTooltip.ref(element as HTMLButtonElement | null);
}

const DROP_HINT = computed(() => t('@astryx.fileInput.dropHint'));
const REQUIRED_TEXT = computed(() => t('@astryx.fileInput.required'));

const displayPlaceholder = computed(
  () =>
    props.placeholder ??
    (props.isMultiple
      ? t('@astryx.fileInput.placeholderMultiple')
      : t('@astryx.fileInput.placeholder')),
);

const hasFiles = computed(
  () =>
    optimisticValue.value != null &&
    (Array.isArray(optimisticValue.value)
      ? optimisticValue.value.length > 0
      : true),
);

const fileNames = computed<string | null>(() => {
  if (!hasFiles.value) return null;
  const value = optimisticValue.value;
  if (Array.isArray(value)) return value.map(file => file.name).join(', ');
  return value?.name ?? '';
});

const triggerLabel = computed(() =>
  hasFiles.value && fileNames.value
    ? t('@astryx.fileInput.triggerWithFiles', {
        label: props.label,
        fileNames: fileNames.value,
      })
    : props.label,
);

const clearLabel = computed(() =>
  t('@astryx.fileInput.clearLabel', {label: props.label}),
);

const showClear = computed(
  () => hasFiles.value && !isDisabled.value && !isBusy.value,
);

// ---------------------------------------------------------------------------
// 状态图标主题 / 文件名样式
// ---------------------------------------------------------------------------
const fileNameClasses = computed<string>(() =>
  hasFiles.value
    ? cx(
        'astryx-file-input__file-name-text',
        'astryx-file-input__file-name-compact',
      )
    : cx(
        'astryx-file-input__placeholder-text',
        'astryx-file-input__placeholder-compact',
      ),
);

// ---------------------------------------------------------------------------
// aria 连线（官方 ariaDescribedBy / triggerDescribedBy / triggerAriaProps）
// ---------------------------------------------------------------------------
const callerDescribedBy = computed(() => {
  const value = attrs['aria-describedby'];
  return value == null ? undefined : String(value);
});

/** tooltip 变体的 status 描述 id（沿官方 useInputStatusIcon.describedBy）。 */
const statusTooltipDescribedBy = computed<string | undefined>(() =>
  hasStatusTooltip.value ? statusTooltipID.value : undefined,
);

const ariaDescribedBy = computed(() =>
  [
    props.description ? descriptionID : null,
    statusVariant.value !== 'tooltip' && status.value?.message
      ? statusMessageID
      : null,
    statusTooltipDescribedBy.value,
    conveysRequired.value ? requiredID : null,
    showsDisabledMessage.value ? disabledTooltip.describedBy : null,
  ]
    .filter((value): value is string => Boolean(value))
    .join(' ') || undefined,
);

const triggerDescribedBy = computed(
  () =>
    [callerDescribedBy.value, ariaDescribedBy.value]
      .filter(Boolean)
      .join(' ') || undefined,
);

/** 官方：调用方其余 aria-* 属性复制到 trigger（由 trigger 自己的组合属性除外）。 */
const TRIGGER_ARIA_EXCLUDED = new Set([
  'aria-describedby',
  'aria-label',
  'aria-labelledby',
  'aria-hidden',
  'aria-disabled',
  'aria-busy',
  'aria-invalid',
]);

function triggerAriaProps(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key.startsWith('aria-') &&
      !TRIGGER_ARIA_EXCLUDED.has(key) &&
      value != null
    ) {
      out[key] = value;
    }
  }
  return out;
}

const showsDisabledMessage = computed(
  () => isDisabled.value && !!props.disabledMessage,
);
const disabledTooltip = useTooltip({
  placement: 'above',
  focusTrigger: 'always',
  get isEnabled() { return showsDisabledMessage.value; },
});
function bindDisabledTooltip(element: Element | ComponentPublicInstance | null) {
  containerEl.value = isHTMLElement(element) ? element as HTMLDivElement : null;
  disabledTooltip.ref(containerEl.value);
}

// ---------------------------------------------------------------------------
// 原生 input 的透传属性（官方 {...rest}：data-* / name / aria-* / 事件…）
// ---------------------------------------------------------------------------
function inputAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const skip = new Set(['class', 'className', 'style', 'xstyle', 'onClick', 'onChange', 'id']);
  for (const [key, value] of Object.entries(attrs)) {
    if (skip.has(key)) continue;
    out[key] = value;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 控制盒（官方 mergeProps(themeProps('file-input', {mode, status}), stylex…,
// controlClassName, controlStyle)）
// ---------------------------------------------------------------------------
const containerProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('file-input', {
    mode: props.mode,
    status: status.value?.type ?? null,
  });
  const classList: ClassInput[] = [
    themeClass,
    isDropzone.value
      ? 'astryx-file-input__dropzone'
      : 'astryx-file-input__compact',
    isDropzone.value &&
      !isSelectionDisabled.value &&
      'astryx-file-input__dropzone-hover',
    isDropzone.value &&
      !isSelectionDisabled.value &&
      isDragOver.value &&
      'astryx-file-input__dropzone-active',
    isDropzone.value &&
      isDisabled.value &&
      'astryx-file-input__dropzone-disabled',
    !isDropzone.value &&
      isDisabled.value &&
      'astryx-file-input__compact-disabled',
    isBusy.value && 'astryx-file-input__busy',
    status.value != null &&
      `astryx-file-input__status-${status.value.type}`,
    props.controlClassName as ClassInput,
  ];
  const style = toStyle(props.controlXstyle, props.controlStyle);
  const handlers: Record<string, unknown> = {};
  if (!isSelectionDisabled.value) {
    handlers.onClick = onContainerClick;
    handlers.onMouseup = onContainerMouseUp;
    handlers.onPointerdown = onContainerPointerDown;
  }
  return {
    ...themeData,
    ...handlers,
    ...dragHandlers.value,
    class: cx(...classList),
    ...(style !== undefined ? {style} : {}),
  };
});

// ---------------------------------------------------------------------------
// Field 外壳（官方 <Field {...container} …>）
// ---------------------------------------------------------------------------
const fieldProps = computed<FieldProps & {class?: string; style?: CSSProperties}>(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: id.value,
  descriptionID: props.description ? descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: isDisabled.value,
  status: status.value
    ? {
        type: status.value.type,
        message: status.value.message,
        messageID: status.value.message ? statusMessageID : undefined,
      }
    : undefined,
  statusVariant: statusVariant.value,
  labelTooltip: props.labelTooltip,
  width: props.width,
  xstyle: container.value.xstyle,
  class: container.value.className,
  style: container.value.style,
}));

// ---------------------------------------------------------------------------
// refs / 暴露（官方 ref → 原生 input）
// ---------------------------------------------------------------------------
const inputEl = useTemplateRef<HTMLInputElement>('inputEl');
const triggerEl = useTemplateRef<HTMLButtonElement>('triggerEl');

defineExpose({
  el: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
  click: () => inputEl.value?.click(),
});
</script>

<style>
@layer astryx-base {
  /* 官方 useInputStatusIcon styles.statusButton：tooltip 变体的可聚焦状态按钮 */
  .astryx-file-input__status-button {
    display: inline-flex;
    align-items: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    border-radius: var(--radius-full);
  }

  .astryx-file-input__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }


  /* 官方 styles.dropzone */
  .astryx-file-input__dropzone {
    box-sizing: border-box;
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-2);
    padding-block: var(--spacing-6);
    padding-inline: var(--spacing-4);
    border-width: var(--border-width);
    border-style: dashed;
    border-color: var(--color-border-control);
    border-radius: var(--radius-element);
    background-color: var(--color-background-surface);
    transition-property: border-color, box-shadow, background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    cursor: pointer;
    outline: none;
  }

  /* 官方 dropzone 的 :focus-within 条件值 */
  .astryx-file-input__dropzone:focus-within {
    border-color: var(--color-accent);
  }

  /* 官方 dropzone 的 reduced-motion 条件值 */
  @media (prefers-reduced-motion: reduce) {
    .astryx-file-input__dropzone {
      transition-duration: 0s;
    }
  }

  /* 官方 dropzone 的禁用 cursor 条件值 */
  .astryx-file-input__dropzone:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 styles.dropzoneHover（仅 hover-capable 指针） */
  @media (hover: hover) {
    .astryx-file-input__dropzone-hover:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--color-accent) 20%, transparent);
    }
  }

  /* 官方 styles.dropzoneActive */
  .astryx-file-input__dropzone-active {
    border-color: var(--color-accent);
    background-color: var(--color-accent-muted);
  }

  /* 官方 styles.dropzoneDisabled */
  .astryx-file-input__dropzone-disabled {
    cursor: default;
    opacity: 0.5;
    border-color: var(--color-border-control);
  }

  .astryx-file-input__dropzone-disabled:focus-within {
    border-color: var(--color-accent);
  }

  /* 官方 styles.compact */
  .astryx-file-input__compact {
    min-height: var(--size-element-md);
    box-sizing: border-box;
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-block: max(0px, calc((var(--size-element-md) - var(--text-body-size) * var(--text-body-leading) - 2 * var(--border-width)) / 2));
    padding-inline: var(--spacing-2);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border-control);
    border-radius: var(--radius-element);
    background-color: var(--color-background-surface);
    transition-property: border-color, box-shadow;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    box-shadow: none;
    cursor: pointer;
    outline: none;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-file-input__compact {
        padding-block: max(0px, calc((var(--size-element-md) - max(1rem, var(--text-body-size)) * var(--text-body-leading) - 2 * var(--border-width)) / 2));
      }
    }
  }

  .astryx-file-input__compact:focus-within {
    border-color: var(--color-accent);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-file-input__compact {
      transition-duration: 0s;
    }
  }

  .astryx-file-input__compact:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 compact 的 hover box-shadow 条件值（排除 focus-within） */
  @media (hover: hover) {
    .astryx-file-input__compact:hover:not(:focus-within):where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--color-accent) 20%, transparent);
    }
  }

  /* 官方 styles.compactDisabled */
  .astryx-file-input__compact-disabled {
    cursor: default;
    opacity: 0.5;
    border-color: var(--color-border-control);
  }

  .astryx-file-input__compact-disabled:focus-within {
    border-color: var(--color-accent);
  }

  /* 官方 styles.busy */
  .astryx-file-input__busy {
    cursor: default;
    box-shadow: none;
  }

  /* 官方 styles.hiddenInput */
  .astryx-file-input__hidden-input {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  /* 官方 styles.placeholderText */
  .astryx-file-input__placeholder-text {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-secondary);
    text-align: center;
    user-select: none;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-file-input__placeholder-text {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  /* 官方 styles.fileNameText */
  .astryx-file-input__file-name-text {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
    min-width: 0;
  }

  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-file-input__file-name-text {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  /* 官方 styles.fileNameDropzone */
  .astryx-file-input__file-name-dropzone {
    text-align: center;
    white-space: normal;
  }

  /* 官方 styles.fileNameCompact */
  .astryx-file-input__file-name-compact {
    text-align: start;
  }

  /* 官方 styles.placeholderCompact */
  .astryx-file-input__placeholder-compact {
    overflow-wrap: break-word;
    text-align: start;
    flex: 1;
    min-width: 0;
  }

  /* 官方 statusBorderStyles.warning / error / success */
  .astryx-file-input__status-warning {
    border-color: var(--color-border-warning);
  }

  .astryx-file-input__status-error {
    border-color: var(--color-border-error);
  }

  .astryx-file-input__status-success {
    border-color: var(--color-border-success);
  }
}
</style>
