<template>
  <slot v-if="mode === 'render'" name="trigger" v-bind="triggerSlotProps" />
  <div v-else-if="mode === 'auto'" ref="wrapperEl" class="astryx-popover__anchor">
    <slot />
  </div>

  <template v-if="usesSheet">
    <PopoverSheet
      v-if="!isHydrating"
      v-bind="attrs"
      :open="open"
      :id="sheetId"
      :label="sheetLabel"
      :padding="padding"
      :has-close-button="hasCloseButton"
      :close-button-label="resolvedCloseButtonLabel"
      :has-escape-dismiss="hasEscapeDismiss"
      :final-focus-ref="sheetFinalFocus"
      :xstyle="xstyle"
      :class-name="className"
      :style="style"
      :data-testid="dataTestid"
      @open-change="onSurfaceOpenChange"
      @surface-change="setSurface"
      @settled="releaseSheet">
      <slot name="content"><ContentValue /></slot>
    </PopoverSheet>
  </template>
  <PopoverSurface
    v-else
    v-bind="attrs"
    has-touch-motion
    viewport-fit
    :open="open"
    :anchor="surfaceAnchor"
    :get-trigger="() => sheetFinalFocus.current"
    :waits-for-anchor="mode !== 'sibling' || anchor !== undefined || anchorRef !== undefined"
    :layer-id="id"
    :placement="placement"
    :alignment="alignment"
    :role="role"
    :is-modal="isModal"
    :label="label ?? triggerText"
    :width="width"
    :padding="padding"
    :has-close-button="hasCloseButton"
    :close-button-label="resolvedCloseButtonLabel"
    :has-auto-focus="hasAutoFocus"
    :has-light-dismiss="hasLightDismiss"
    :has-escape-dismiss="hasEscapeDismiss"
    :xstyle="xstyle"
    :class-name="className"
    :style="style"
    :data-testid="dataTestid"
    @update:open="onSurfaceOpenChange"
    @surface-change="setSurface">
    <slot name="content"><ContentValue /></slot>
  </PopoverSurface>
</template>

<script lang="ts">
import {defineAsyncComponent} from 'vue';

const PopoverSheet = defineAsyncComponent({
  loader: () => import('./PopoverSheet.vue'),
  suspensible: false,
});
</script>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/Popover.tsx（1163 行）+ usePopover.tsx（918 行，核心子集）

/**
 * @file Popover.vue
 * @input 触发器（默认插槽 / trigger 作用域插槽 / 外部 anchor）/ content / 方位 /
 *   受控状态 / width / padding / label / role / 关闭策略 / presentation
 * @output 官方 Popover 的 Vue 版：按钮 + dialog ARIA 模式、CSS anchor 定位、
 *   隐藏兜底关闭按钮、light dismiss / Escape / 自动聚焦
 * @position Core 组件；组合 PopoverSurface + Layer。
 *
 * 三种触发器模式（对齐官方）：
 * - 自动模式（默认插槽）：必须包含 `<button>` 或 `[role="button"]`；组件找到它并
 *   自动挂 click / keydown（role=button 的 Enter/Space）与 ARIA 属性；
 * - 渲染函数模式（官方 children 为函数）：Vue 用 `#trigger="triggerProps"` 作用域
 *   插槽 + `v-bind="triggerProps"`；
 * - sibling 模式：传 `anchor` 且无默认插槽，直接锚定外部元素。
 *
 * 官方 DOM（SSR，关闭态）：`<div class="anchorWrapper">children</div>` + 惰性
 * `<template>` marker；打开时 marker 处解析为（或 portal 到）带 popover 属性的层。
 *
 * 锚定表面保留挂载。首次显示时等待锚点，滚动停稳后重新选位。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  isRef,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
} from 'vue';
import {resolveAnchor, useLayerId} from '../Layer';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Popover/Popover.generated';
import type {PopoverProps, PopoverTriggerRenderProps} from './Popover.types';
import PopoverSurface from './PopoverSurface.vue';
import {usePresentationHold} from './usePresentationHold';

registerEnglishFallback(english);

defineOptions({name: 'AstryxPopover', inheritAttrs: false});

const props = withDefaults(defineProps<PopoverProps>(), {
  // Boolean props 缺省会被 Vue 转成 false；显式 undefined 保留受控语义。
  isOpen: undefined,
  isEnabled: true,
  placement: 'below',
  alignment: 'start',
  padding: 3,
  role: 'dialog',
  isModal: true,
  hasCloseButton: true,
  hasAutoFocus: true,
  hasLightDismiss: true,
  hasEscapeDismiss: true,
  presentation: 'popover',
});

const emit = defineEmits<{
  (e: 'update:open', open: boolean): void;
  (e: 'openChange', open: boolean): void;
}>();

const slots = useSlots();
// 官方 Pick<BaseProps,'xstyle'|'className'|'style'> 之外的调用方 attrs
// （class/style/id/data-*/aria-*/事件）落到同一落点：弹层表面
// （sheet 呈现时经 PopoverSheet → BottomSheet 面板）。
const attrs = useAttrs();
const t = useComponentTranslator();
const isHydrating = useIsHydrating();
const ContentValue = () => props.content ?? null;

/** 官方 `closeButtonLabelFromProps ?? t('@astryx.popover.close')`。 */
const resolvedCloseButtonLabel = computed(
  () => props.closeButtonLabel ?? t('@astryx.popover.close'),
);
const id = useLayerId();
const sheetId = `${id}-sheet`;

const surface = shallowRef<HTMLElement | null>(null);
function setSurface(element: HTMLElement | null): void {
  surface.value = element;
}
const wrapperEl = shallowRef<HTMLDivElement | null>(null);
const renderTriggerEl = shallowRef<HTMLElement | null>(null);
const propsAnchor = computed(() => {
  const source = props.anchorRef;
  const target = isRef(source) ? source.value : source && 'current' in source ? source.current : source;
  return resolveAnchor(target) ?? props.anchor ?? null;
});
const dataTestid = computed(() => getDataTestId(props));

const mode = computed<'sibling' | 'render' | 'auto'>(() => {
  if (slots.default === undefined && slots.trigger === undefined) return 'sibling';
  if (slots.trigger !== undefined) return 'render';
  return 'auto';
});

// ---- 打开状态 --------------------------------------------------------------
const surfaceAnchor = computed(() =>
  mode.value === 'sibling' ? propsAnchor.value :
    mode.value === 'render' ? renderTriggerEl.value : wrapperEl.value,
);

const isControlled = computed(() => props.isOpen !== undefined);
const internalOpen = ref(false);
const open = computed<boolean>(() =>
  isControlled.value ? props.isOpen === true : internalOpen.value,
);

const {usesSheet, isSheetPresented, releaseSheet} = usePresentationHold(() => props.presentation, open);
const triggerButton = shallowRef<HTMLElement | null>(null);
const triggerText = ref('');
const sheetFinalFocus = {get current() { return renderTriggerEl.value ?? triggerButton.value ?? propsAnchor.value; }};
const sheetLabel = computed(() => props.label ?? triggerText.value);

function setOpen(next: boolean): void {
  if (next === open.value) return;
  emit('update:open', next);
  emit('openChange', next);
  if (!isControlled.value) {
    internalOpen.value = next;
  }
}

function show(): void {
  if (!props.isEnabled) return;
  setOpen(true);
}

function close(): void {
  setOpen(false);
}

const toggle = (): void => {
  if (open.value) close();
  else show();
};

function onSurfaceOpenChange(next: boolean): void {
  // 层的关闭（Escape / light dismiss）同步回状态；层的显示由本组件驱动。
  if (!next) close();
}

// ---- 触发器接线（自动 / sibling / 渲染函数） --------------------------------
function findTriggerButton(el: HTMLElement): HTMLElement | null {
  if (el.matches('button, [role="button"]')) return el;
  return el.querySelector<HTMLElement>('button, [role="button"]');
}

function isTriggerDisabled(el: HTMLElement): boolean {
  const native = el as HTMLButtonElement;
  return (
    native.disabled === true ||
    el.getAttribute('aria-disabled') === 'true'
  );
}

function handleTriggerClick(event?: {detail?: number; preventDefault?: () => void}): void {
  if (!props.isEnabled) return;
  const trigger =
    mode.value === 'sibling'
      ? triggerButton.value
      : mode.value === 'render'
        ? renderTriggerEl.value
        : wrapperEl.value
          ? findTriggerButton(wrapperEl.value)
          : null;
  if (trigger && isTriggerDisabled(trigger)) return;
  void event;
  toggle();
}

function applyTriggerAria(el: HTMLElement | null): void {
  if (!el) return;
  el.setAttribute('aria-haspopup', usesSheet.value || props.role !== 'none' ? 'dialog' : 'true');
  el.setAttribute('aria-expanded', String(open.value));
  if (open.value) el.setAttribute('aria-controls', isSheetPresented.value ? sheetId : id);
  else el.removeAttribute('aria-controls');
}

let detachTrigger: (() => void) | null = null;

function wireTrigger(): void {
  let container: HTMLElement | null = null;
  if (mode.value === 'sibling') container = propsAnchor.value;
  else if (mode.value === 'auto') container = wrapperEl.value;
  const button = container ? findTriggerButton(container) : null;
  const labelSource = mode.value === 'render' ? renderTriggerEl.value : button ?? container;
  triggerText.value = (labelSource?.getAttribute('aria-label') ?? labelSource?.textContent)?.trim() ?? '';
  if (button === triggerButton.value && detachTrigger != null) {
    applyTriggerAria(button);
    return;
  }
  detachTrigger?.();
  detachTrigger = null;
  triggerButton.value = button;
  if (!button) return;
  applyTriggerAria(button);

  const onClick = (event: MouseEvent): void => {
    void event;
    handleTriggerClick();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (button.tagName === 'BUTTON') return; // 原生 button 自己合成 click
    if (button.getAttribute('role') !== 'button') return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      if (event.repeat) return;
      handleTriggerClick();
    }
  };
  button.addEventListener('click', onClick);
  button.addEventListener('keydown', onKeyDown);
  detachTrigger = () => {
    button.removeAttribute('aria-haspopup');
    button.removeAttribute('aria-expanded');
    button.removeAttribute('aria-controls');
    button.removeEventListener('click', onClick);
    button.removeEventListener('keydown', onKeyDown);
  };
}

function setRenderTrigger(el: unknown): void {
  // 作用域插槽的 `ref` 可能被绑到组件上（README 示例即 `<MyTrigger :ref="ref">`）：
  // Vue 给的是组件实例，经 `resolveAnchor` 解析到根元素（G28 同类）。
  renderTriggerEl.value = resolveAnchor(el);
}

watch(
  [open, mode, wrapperEl, propsAnchor, renderTriggerEl, usesSheet, isSheetPresented, () => props.role],
  wireTrigger,
  {flush: 'post'},
);

onMounted(wireTrigger);
onUpdated(wireTrigger);

onBeforeUnmount(() => {
  detachTrigger?.();
  detachTrigger = null;
});

// ---- trigger 作用域插槽 props -------------------------------------------------
const triggerSlotProps = computed<PopoverTriggerRenderProps>(() => ({
  ref: setRenderTrigger,
  onClick: (event?: {detail?: number}) => handleTriggerClick(event),
  'aria-haspopup': 'dialog',
  'aria-expanded': open.value,
  'aria-controls': usesSheet.value ? sheetId : id,
}));

defineExpose({
  isOpen: open,
  show,
  hide: close,
  toggle,
  id,
  triggerEl: computed(() =>
    mode.value === 'render' ? renderTriggerEl.value : triggerButton.value,
  ),
  /** 表面元素（官方 ref 转发语义）。 */
  surface,
});
</script>

<style>
@layer astryx-base {
  /* ---- anchorWrapper（官方 Popover.stylex.ts） ---------------------------
   * 稳定锚点包裹：inline-flex 只为生成 CSS anchor 定位用的盒子，不影响布局；
   * 触发器（如 Button）渲染在其内部，按下态 transform 不会移动锚点。 */
  .astryx-popover__anchor {
    display: inline-flex;
  }
}
</style>
