<template>
  <!-- 内联预览路径（官方 isInline）：无 <dialog>、无遮罩、无模态行为 -->
  <template v-if="isInline">
    <!-- Official styles.inlineWrapper is a 400px-wide shell; the surface inside
         clamps with max-width. Keeping both on one flex item lets showcase
         gutters shrink the dialog below official (313 vs 358 on a 390px phone). -->
    <div
      v-if="isOpen"
      class="astryx-dialog__inline-wrap"
      :style="sizingStyle">
      <div
        v-bind="inlineAttrs"
        :class="inlineClass"
        :style="inlineStyle">
        <div ref="innerEl" :class="innerClass" :style="innerStyle">
          <LayerContentBoundary>
            <DialogLayoutBoundary><slot><DialogChildren /></slot></DialogLayoutBoundary>
          </LayerContentBoundary>
        </div>
      </div>
    </div>
  </template>

  <!-- 标准模态路径：原生 <dialog> + showModal() -->
  <dialog
    v-else
    ref="dialogEl"
    v-bind="dialogAttrs"
    :class="rootClass"
    :style="rootStyle"
    @cancel="handleCancel"
    @click="handleDialogClick"
    @pointerdown.capture="handlePointerDownCapture"
    @pointerup.capture="handlePointerUpCapture"
    @pointercancel.capture="handlePointerCancelCapture">
    <div ref="innerEl" :class="innerClass" :style="innerStyle">
      <ModalAnnounceProvider :dialog="dialogEl" :is-open="isOpen">
        <LayerContentBoundary>
          <DialogLayoutBoundary><slot><DialogChildren /></slot></DialogLayoutBoundary>
        </LayerContentBoundary>
      </ModalAnnounceProvider>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Dialog/Dialog.tsx（1087 行）

/**
 * @file Dialog.vue
 * @input isOpen / isInline / width / maxHeight / position / variant / purpose /
 *   padding / xstyle / className / style + 默认插槽 + 原生 attrs
 * @output 原生 `<dialog>` 模态：稳定类 .astryx-dialog + data-variant；
 *   role=alertdialog（purpose=required）、aria-modal、aria-labelledby（由
 *   DialogHeader 标题驱动）、::backdrop 遮罩；共享关闭栈 / 滚动锁 / 焦点包含 /
 *   入场动画。
 * @position 遮罩层家族核心；AlertDialog 直接组合它。
 *
 * 关键行为（逐条对齐官方源码注释）：
 * - 服务端与水合首帧渲染关闭态（`isOpen && (isInline || !isHydrating)`）；
 *   水合后首个打开不播入场动画（useSettledOpen）。
 * - `showModal()` 后按 `data-autofocus` 聚焦：显式子请求优先，其次
 *   `data-autofocus="dialog-title"`（DialogHeader 标题）。
 * - Escape 交给共享关闭栈（`useLayerDismissal`）：required 用 `block` 吞键；
 *   form/info 关闭。`cancel` 事件先 preventDefault，再按关闭栈规则应答。
 * - 遮罩点击：pointerdown 与 pointerup 都落在 `<dialog>` 本身才关闭（purpose=info）。
 * - 关闭时把焦点还给打开它的元素（简化版 focus return）。
 *
 * - 共享遮罩按压控制器检查所属文档和已关闭的上层 popover。
 */

import {notifyTopLayerEntry, useModalOutlet} from '../Layer/modalOutlet';
import {holdEntranceInput} from '../Layer/holdEntranceInput';
import {
  cancelLayerFocus,
  focusForLastInput,
  focusForLastInputTemporarily,
  isLayerFocusStranded,
  prepareFocusRepairOnRemoval,
  restoreLayerFocus,
  trackLayerFocus,
  type LayerFocusRecord,
} from '../../utils/focusReturn';
import {trackInteractionModalityIn} from '../../utils/interactionModality';
import {deepActiveElement} from '../../composables/flatTree';
import {isHTMLElement} from '../../composables/nodeType';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {LayerContentBoundary} from '../Layer/layerScopedContext';
import {
  computed,
  onBeforeUnmount,
  ref,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {useFocusRegionContainment, useIsHydrating, useScrollLock} from '../../composables';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {provideLayerDepth, useLayerDepth, useLayerDismissal, useLayerId} from '../Layer';
import '../Layout/layout.css';
import {DialogLayoutBoundary} from './Dialog.context';
import type {DialogProps} from './Dialog.types';
import {useBackdropPress} from '../Layer/useBackdropPress';
import {useSettledOpen} from './useSettledOpen';

defineOptions({name: 'AstryxDialog', inheritAttrs: false});

const props = withDefaults(defineProps<DialogProps>(), {
  isInline: false,
  width: 400,
  maxHeight: '75dvh',
  variant: 'standard',
  purpose: 'info',
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
}>();

const attrs = useAttrs();
const DialogChildren = () => props.children;

// ---- 常量（逐条来自官方源码） ------------------------------------------------
const STANDARD_DIALOG_VIEWPORT_GUTTER = 'var(--spacing-4)';
const STANDARD_DIALOG_VIEWPORT_MAX_WIDTH = `calc(100dvw - ${STANDARD_DIALOG_VIEWPORT_GUTTER} - ${STANDARD_DIALOG_VIEWPORT_GUTTER})`;
const STANDARD_DIALOG_MAX_WIDTH = `min(100%, ${STANDARD_DIALOG_VIEWPORT_MAX_WIDTH})`;

function formatSizeValue(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

function formatPosition(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

// ---- 水合 / 打开态 / 静默打开 -------------------------------------------------
const isHydrating = useIsHydrating();
const isOpen = computed(() => props.isOpen && (props.isInline || !isHydrating.value));
const {settled} = useSettledOpen(
  () => props.isOpen && !props.isInline,
  () => isOpen.value,
  false,
);
const opensSettled = computed(() => settled.value && isOpen.value);

// ---- 结构 / 尺寸 --------------------------------------------------------------
const isFullscreen = computed(() => props.variant === 'fullscreen');
const standardSizing = computed(() =>
  isFullscreen.value
    ? null
    : {
        width: formatSizeValue(props.width),
        maxWidth: STANDARD_DIALOG_MAX_WIDTH,
        maxHeight: formatSizeValue(props.maxHeight),
      },
);
const hasPosition = computed(() => props.position != null && !isFullscreen.value);

const theme = computed(() => themeProps('dialog', {variant: props.variant}));

// ---- 无障碍名 / 标题 id -------------------------------------------------------
const hasConsumerName = computed(
  () => attrs['aria-label'] != null || attrs['aria-labelledby'] != null,
);
const titleId = useLayerId();

function queryTitle(node: Element): Element | null {
  try {
    return node.querySelector(`#${CSS.escape(titleId)}`);
  } catch {
    return null;
  }
}

/**
 * DialogHeader 标题挂载/卸载时同步默认 aria-labelledby（官方 syncDefaultName）。
 * 调用方显式 aria-label / aria-labelledby 永远优先。
 */
function syncDefaultName(isTitleMounted?: boolean): void {
  const node = dialogEl.value;
  if (node == null || hasConsumerName.value) return;
  if (isTitleMounted === undefined) {
    if (queryTitle(node) != null) node.setAttribute('aria-labelledby', titleId);
    else node.removeAttribute('aria-labelledby');
    return;
  }
  if (isTitleMounted) {
    node.setAttribute('aria-labelledby', titleId);
  } else if (node.getAttribute('aria-labelledby') === titleId) {
    node.removeAttribute('aria-labelledby');
  }
}

provideLayerDepth(useLayerDepth());
// 标题 id 与同步函数通过 DialogContext 交给 DialogHeader。
import {DialogContext} from './Dialog.context';
import {inject, provide} from 'vue';
provide(DialogContext, {
  get isInline() {
    return props.isInline;
  },
  titleId,
  syncDefaultName,
});

// ---- 根元素 refs / 焦点记录 ---------------------------------------------------
const dialogEl = ref<HTMLDialogElement | null>(null);
useElementRef(() => dialogEl.value, () => props.elementRef);
const innerEl = ref<HTMLDivElement | null>(null);
let focusRecord: LayerFocusRecord | null = null;
let presentedDialog: HTMLDialogElement | null = null;
let releaseEntrance: (() => void) | null = null;

watch(dialogEl, (dialog, _, cleanup) => {
  if (dialog) cleanup(trackInteractionModalityIn(dialog.ownerDocument));
}, {flush: 'post'});

// ---- 样式 ---------------------------------------------------------------------
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

const rootClass = computed(() =>
  cx(
    theme.value.class,
    props.className,
    callerClass.value,
    isOpen.value && 'astryx-dialog--open',
    opensSettled.value && 'astryx-dialog--settled',
    hasPosition.value && 'astryx-dialog--positioned',
  ),
);

const inlineClass = computed(() =>
  cx(
    theme.value.class,
    'astryx-dialog__inline',
    props.className,
    callerClass.value,
  ),
);

const sizingStyle = computed(() => {
  const sizing = standardSizing.value;
  if (!sizing) return undefined;
  return {
    '--astryx-dialog-width': sizing.width,
    '--astryx-dialog-max-width': sizing.maxWidth,
    '--astryx-dialog-max-height': sizing.maxHeight,
  } as CSSProperties;
});

const positionStyle = computed(() => {
  if (!hasPosition.value) return undefined;
  const position = props.position as {
    top?: number | string;
    bottom?: number | string;
    start?: number | string;
    end?: number | string;
  };
  return {
    '--astryx-dialog-top': position.top !== undefined ? formatPosition(position.top) : 'auto',
    '--astryx-dialog-inset-inline-start':
      position.start !== undefined ? formatPosition(position.start) : 'auto',
    '--astryx-dialog-inset-inline-end':
      position.end !== undefined ? formatPosition(position.end) : 'auto',
    '--astryx-dialog-bottom':
      position.bottom !== undefined ? formatPosition(position.bottom) : 'auto',
  } as CSSProperties;
});

/**
 * `style` / attrs style 在 Vue 里可以是字符串。对象经 `toStyle` 合并，字符串
 * 保持原样并入数组（Vue 的 style 绑定按数组顺序应用，后者覆盖前者）。
 */
function mergeStyleValues(
  ...inputs: (XStyle | string | undefined)[]
): string | CSSProperties | (string | CSSProperties)[] | undefined {
  const out: (string | CSSProperties)[] = [];
  let buffer: Record<string, unknown> | null = null;
  const flush = (): void => {
    if (buffer != null && Object.keys(buffer).length > 0) {
      out.push(buffer as CSSProperties);
    }
    buffer = null;
  };
  for (const input of inputs) {
    if (input == null) continue;
    if (typeof input === 'string') {
      flush();
      out.push(input);
      continue;
    }
    const merged = toStyle(input);
    if (merged != null) {
      buffer = {...(buffer ?? {}), ...merged};
    }
  }
  flush();
  if (out.length === 0) return undefined;
  if (out.length === 1) return out[0];
  return out;
}

const rootStyle = computed(() =>
  mergeStyleValues(props.xstyle as XStyle, sizingStyle.value, positionStyle.value, props.style, callerStyle.value as string | CSSProperties | undefined),
);

const inlineStyle = computed(() =>
  mergeStyleValues(props.xstyle as XStyle, sizingStyle.value, props.style, callerStyle.value as string | CSSProperties | undefined),
);

const innerStyle = computed(() => {
  const sizing = standardSizing.value;
  return sizing
    ? ({'--astryx-dialog-container-max-height': sizing.maxHeight} as CSSProperties)
    : undefined;
});

const innerClass = computed(() => {
  const classes: string[] = ['astryx-dialog__inner'];
  if (props.padding == null) {
    classes.push('astryx-dialog__inner--theme-padding');
    if (isFullscreen.value) classes.push('astryx-dialog__inner--fullscreen-safe-area');
  } else {
    const suffix = String(props.padding).replace('.', '-');
    classes.push(
      'astryx-dialog__inner--explicit-padding',
      `astryx-layout__container-padding-inline-${suffix}`,
      `astryx-layout__container-padding-block-start-${suffix}`,
      `astryx-layout__container-padding-block-end-${suffix}`,
    );
    if (props.padding !== 4) classes.push(`astryx-layout__padding-${suffix}`);
  }
  return classes.join(' ');
});

// ---- attrs 分流 ---------------------------------------------------------------
function readHandler(name: string): ((event: Event) => void) | undefined {
  const value =
    (attrs[name] as unknown) ??
    (attrs[name.charAt(0).toUpperCase() + name.slice(1)] as unknown);
  return typeof value === 'function' ? (value as (event: Event) => void) : undefined;
}

const dialogAttrs = computed<Record<string, unknown>>(() => {
  const {
    class: _class,
    style: _style,
    onClick: _onClick,
    onCancel: _onCancel,
    onPointerDownCapture: _down,
    onPointerUpCapture: _up,
    onPointerCancelCapture: _cancel,
    open: _open,
    role: callerRole,
    'aria-modal': _ariaModal,
    ...rest
  } = attrs as Record<string, unknown>;
  const out: Record<string, unknown> = {
    ...rest,
    'data-variant': theme.value['data-variant'],
    'data-astryx-layer-root': '',
  };
  // 官方：purpose=required 强制 alertdialog，其余保留调用方 role。
  if (props.purpose === 'required') out.role = 'alertdialog';
  else if (callerRole != null) out.role = callerRole;
  // 官方：水合首帧不写 aria-modal；客户端（无论开关）恒为 true。
  if (!isHydrating.value) out['aria-modal'] = 'true';
  // 官方显式读取 data-testid 并放到根元素。
  const testId =
    (props as Record<string, unknown>)['data-testid'] ??
    (props as Record<string, unknown>).dataTestid;
  if (testId != null) out['data-testid'] = testId;
  return out;
});

const inlineAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  const out: Record<string, unknown> = {...rest, 'data-variant': theme.value['data-variant']};
  const testId =
    (props as Record<string, unknown>)['data-testid'] ??
    (props as Record<string, unknown>).dataTestid;
  if (testId != null) out['data-testid'] = testId;
  return out;
});

// ---- 打开/关闭：showModal / close / 初始焦点 / 焦点返回 -----------------------
const allowEscape = computed(() => props.purpose !== 'required');
const allowBackdropClick = computed(() => props.purpose === 'info');

function isNativeDialogOpen(dialog: HTMLDialogElement): boolean {
  if (typeof dialog.open === 'boolean') return dialog.open;
  return dialog.hasAttribute('open');
}

function showHost(dialog: HTMLDialogElement): void {
  const fn = (dialog as unknown as {showModal?: () => void}).showModal;
  if (typeof fn === 'function') {
    fn.call(dialog);
    notifyTopLayerEntry();
  }
  else dialog.setAttribute('open', '');
}

function closeHost(dialog: HTMLDialogElement): void {
  const fn = (dialog as unknown as {close?: () => void}).close;
  if (typeof fn === 'function') fn.call(dialog);
  else dialog.removeAttribute('open');
}

function focusFirstAutofocusTarget(dialog: HTMLDialogElement): void {
  const targets = [
    ...dialog.querySelectorAll<HTMLElement>(
      '[data-autofocus]:not([data-autofocus="dialog-title"])',
    ),
    ...dialog.querySelectorAll<HTMLElement>('[data-autofocus="dialog-title"]'),
  ];
  for (const target of targets) {
    if (target.closest('dialog') !== dialog) continue;
    const hidden = target.closest('[hidden], [inert], [aria-hidden="true"]');
    if (hidden != null && dialog.contains(hidden)) continue;
    focusForLastInput(target);
    if (target.ownerDocument.activeElement === target) return;
  }
}

function getDialogDirection(triggerEl: HTMLElement): {x: number; y: number} {
  const rect = triggerEl.getBoundingClientRect();
  const view = triggerEl.ownerDocument.defaultView ?? window;
  const dx = rect.left + rect.width / 2 - view.innerWidth / 2;
  const dy = rect.top + rect.height / 2 - view.innerHeight / 2;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  return {
    x: Math.round((dx / dist) * 16),
    y: Math.round((dy / dist) * 16),
  };
}

/** 请求关闭：受控组件只报告，状态由调用方决定（与官方 onOpenChange 一致）。 */
function requestClose(): void {
  emit('update:isOpen', false);
  emit('openChange', false);
}

function returnFocusAfterClose(dialog: HTMLDialogElement): void {
  releaseEntrance?.();
  releaseEntrance = null;
  const record = focusRecord;
  focusRecord = null;
  presentedDialog = null;
  const wasStranded = record !== null && isLayerFocusStranded(record);
  if (isNativeDialogOpen(dialog)) closeHost(dialog);
  if (record) restoreLayerFocus(record, {wasStranded});
}

watch(
  [dialogEl, isOpen, () => props.isInline],
  ([dialog, open, inline]) => {
    if (presentedDialog && (presentedDialog !== dialog || !open || inline)) {
      returnFocusAfterClose(presentedDialog);
    }
    if (!dialog || !open || inline || presentedDialog === dialog) return;

    const dialogDocument = dialog.ownerDocument;
    const doc = dialogDocument.hasFocus() ? dialogDocument : document;
    const active = deepActiveElement(doc);
    const opener = isHTMLElement(active) && active !== doc.body && !dialog.contains(active) ? active : null;
    presentedDialog = dialog;
    focusRecord = trackLayerFocus({
      getLayer: () => dialog,
      opener,
      doc,
      isFocusMovedInOnOpen: true,
      focus: element => focusForLastInputTemporarily(element, {preventScroll: true}),
    });

    const direction = opener ? getDialogDirection(opener) : {x: 0, y: 16};
    dialog.style.setProperty('--dialog-dir-x', `${direction.x}px`);
    dialog.style.setProperty('--dialog-dir-y', `${direction.y}px`);

    if (!isNativeDialogOpen(dialog)) {
      showHost(dialog);
      focusFirstAutofocusTarget(dialog);
    }
    releaseEntrance = holdEntranceInput(dialog);
  },
  {flush: 'post', immediate: true},
);

// 标题挂载/卸载后同步默认 aria-labelledby（与官方 callback ref 语义一致）。
watch(
  () => [isOpen.value, hasConsumerName.value] as const,
  () => {
    if (typeof window === 'undefined' || !isOpen.value) return;
    syncDefaultName();
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  releaseEntrance?.();
  releaseEntrance = null;
  const dialog = presentedDialog;
  const record = focusRecord;
  presentedDialog = null;
  focusRecord = null;
  if (!dialog || !record) return;
  prepareFocusRepairOnRemoval(dialog)(() => {
    restoreLayerFocus(record, {warnsWhenNothingQualifies: false});
  });
  queueMicrotask(() => cancelLayerFocus(record));
});

// ---- 关闭栈 / 滚动锁 / 焦点包含 / 遮罩点击 -----------------------------------
const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => isOpen.value,
  isEnabled: () => !props.isInline,
  escapeBehavior: () => allowEscape.value ? 'close' : 'block',
  onDismiss: requestClose,
  getContainer: () => dialogEl.value,
});

useScrollLock(() => isOpen.value && !props.isInline);
useFocusRegionContainment(dialogEl, () => isOpen.value && !props.isInline);

const backdrop = useBackdropPress(requestClose, () => allowBackdropClick.value);

function handleCancel(event: Event): void {
  // 从内部冒泡上来的 cancel（如文件选择器被关闭）不是本 dialog 的关闭请求。
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (!shouldDismissOnCloseRequest()) return;
  if (allowEscape.value) requestClose();
}

function handleDialogClick(event: MouseEvent): void {
  backdrop.onClick(event);
  readHandler('onClick')?.(event);
}

function handlePointerDownCapture(event: PointerEvent): void {
  backdrop.onPointerDownCapture(event);
  readHandler('onPointerDownCapture')?.(event);
}

function handlePointerUpCapture(event: PointerEvent): void {
  backdrop.onPointerUpCapture(event);
  readHandler('onPointerUpCapture')?.(event);
}

function handlePointerCancelCapture(event: PointerEvent): void {
  backdrop.onPointerCancelCapture(event);
  readHandler('onPointerCancelCapture')?.(event);
}

defineExpose({
  /** 模态路径的原生 `<dialog>`。 */
  el: dialogEl,
  /** 内部容器元素。 */
  innerEl,
  /** 当前真正渲染的打开态（水合首帧为 false）。 */
  isOpen: () => isOpen.value,
  show: () => {
    const dialog = dialogEl.value;
    if (dialog && !props.isInline) showHost(dialog);
  },
  close: () => {
    const dialog = dialogEl.value;
    if (dialog && !props.isInline) closeHost(dialog);
  },
});
useModalOutlet(dialogEl, () => isOpen.value && !props.isInline);
</script>

<style>
@layer astryx-base {
  /* ---- 根：原生 dialog 表面（官方 styles.dialog） ---- */
  .astryx-dialog:not(.astryx-dialog__inline) {
    position: fixed;
    margin: auto;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: var(--color-background-surface);
    color: var(--color-text-primary);
    --_dialog-radius: var(--radius-container);
    --_dialog-radius-top-left: initial;
    --_dialog-radius-top-right: initial;
    --_dialog-radius-bottom-right: initial;
    --_dialog-radius-bottom-left: initial;
    --_dialog-radius-start-start: initial;
    --_dialog-radius-start-end: initial;
    --_dialog-radius-end-start: initial;
    --_dialog-radius-end-end: initial;
    border-radius: var(--_dialog-radius);
    box-shadow: var(--shadow-high);
    display: none;
    flex-direction: column;
    height: fit-content;
    overscroll-behavior: contain;
    opacity: 0;
    animation-duration: var(--duration-medium-max);
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    /* 官方 layerTextReset + layerStructureReset（共享 Layer 模块） */
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    font-style: normal;
    text-align: start;
    text-align-last: auto;
    text-indent: 0;
    text-transform: none;
    letter-spacing: normal;
    word-spacing: normal;
    text-shadow: none;
    white-space: normal;
    word-break: normal;
    overflow-wrap: normal;
    hyphens: manual;
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
  }

  @media (forced-colors: active) {
    .astryx-dialog:not(.astryx-dialog__inline) {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-dialog:not(.astryx-dialog__inline) {
      animation-duration: 200ms;
      animation-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
    }
  }

  /* 动态尺寸：ADR-4「类 + 内联 CSS 变量」形态（与官方 stylex 动态类一致） */
  .astryx-dialog[data-variant='standard'] {
    width: var(--astryx-dialog-width);
    max-width: var(--astryx-dialog-max-width);
    max-height: var(--astryx-dialog-max-height);
  }

  /* 打开态（官方 styles.open）
   * 选择器必须与基础规则 `.astryx-dialog:not(.astryx-dialog__inline)`（特异性 0,2,0）
   * 同级并排在后面，才能复刻官方 StyleX「后应用的 style 对象覆盖先应用的」：
   * 单类 `.astryx-dialog--open`（0,1,0）会被基础规则的 display:none / opacity:0 压住，
   * 导致 showModal() 后弹窗不可见（L5 交互态 2026-11-25 发现）。 */
  .astryx-dialog.astryx-dialog--open {
    display: flex;
    opacity: 1;
    animation-name: astryx-dialog-enter-directional;
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-dialog.astryx-dialog--open {
      animation-name: astryx-dialog-enter-fullscreen;
    }
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-dialog.astryx-dialog--open {
      animation-name: none;
    }
  }

  /* 页面加载时就存在：无入场动效（官方 styles.openSettled） */
  .astryx-dialog--open.astryx-dialog--settled {
    animation-name: none;
  }

  .astryx-dialog:not(.astryx-dialog__inline)::backdrop {
    background-color: var(--color-overlay);
  }

  /* 全屏变体（官方 styles.fullscreen / fullscreenOpen） */
  .astryx-dialog:not(.astryx-dialog__inline)[data-variant='fullscreen'] {
    width: 100dvw;
    height: 100dvh;
    max-width: 100dvw;
    max-height: 100dvh;
    --_dialog-radius: 0px;
    border-radius: 0;
    border-width: 0;
    margin: 0;
    inset: 0;
  }

  .astryx-dialog:not(.astryx-dialog__inline)[data-variant='fullscreen'].astryx-dialog--open {
    animation-name: astryx-dialog-enter-fullscreen;
  }

  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-dialog:not(.astryx-dialog__inline)[data-variant='fullscreen'].astryx-dialog--open {
      animation-name: none;
    }
  }

  /* 静态定位（官方 dynamicStyles.position；值走内联变量） */
  .astryx-dialog--positioned {
    margin: 0;
    top: var(--astryx-dialog-top);
    inset-inline-start: var(--astryx-dialog-inset-inline-start);
    inset-inline-end: var(--astryx-dialog-inset-inline-end);
    bottom: var(--astryx-dialog-bottom);
  }

  @keyframes astryx-dialog-enter-directional {
    from {
      opacity: 0;
      transform: translate(var(--dialog-dir-x, 0px), var(--dialog-dir-y, 16px)) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translate(0, 0) scale(1);
    }
  }

  @keyframes astryx-dialog-enter-fullscreen {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  /* ---- 内层：官方 styles.inner + innerCorners + container() ---- */
  .astryx-dialog__inner {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    border-radius: inherit;
    box-sizing: border-box;
    padding-inline-start: var(--container-padding-inline-start);
    padding-inline-end: var(--container-padding-inline-end);
    padding-top: var(--container-padding-block-start);
    padding-bottom: var(--container-padding-block-end);
    max-height: var(--astryx-dialog-container-max-height);
    --_container-host-radius: var(--_dialog-radius);
    --_container-host-radius-top-left: var(--_dialog-radius-top-left);
    --_container-host-radius-top-right: var(--_dialog-radius-top-right);
    --_container-host-radius-bottom-right: var(--_dialog-radius-bottom-right);
    --_container-host-radius-bottom-left: var(--_dialog-radius-bottom-left);
    --_container-host-radius-start-start: var(--_dialog-radius-start-start);
    --_container-host-radius-start-end: var(--_dialog-radius-start-end);
    --_container-host-radius-end-start: var(--_dialog-radius-end-start);
    --_container-host-radius-end-end: var(--_dialog-radius-end-end);
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
  }

  .astryx-dialog__inner--theme-padding {
    --container-padding-inline-start: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
    --container-padding-inline-end: var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
    --container-padding-block-start: var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, var(--spacing-4)));
    --container-padding-block-end: var(--astryx-dialog-padding-block-end, var(--astryx-dialog-padding, var(--spacing-4)));
    --layout-padding-outer-x: var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4)));
    --layout-padding-outer-y: var(--astryx-dialog-padding, var(--spacing-4));
    --layout-padding-inner-x: var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4)));
    --layout-padding-inner-y: var(--astryx-dialog-padding, var(--spacing-4));
  }

  .astryx-dialog__inner--explicit-padding {
    --layout-padding-outer-x: var(--container-padding-inline-start);
    --layout-padding-outer-y: var(--container-padding-block-start);
    --layout-padding-inner-x: var(--container-padding-inline-start);
    --layout-padding-inner-y: var(--container-padding-block-start);
  }

  /* 全屏 + 主题默认 padding：安全区兜底（官方 styles.fullscreenSafeArea） */
  .astryx-dialog__inner--fullscreen-safe-area {
    padding-top: var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-top, 0px))));
    padding-bottom: var(--astryx-dialog-padding-block-end, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-bottom, 0px))));
    padding-inline-start: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-left, 0px)))));
    padding-inline-end: var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-right, 0px)))));
  }

  .astryx-dialog__inner--fullscreen-safe-area:dir(rtl) {
    padding-inline-start: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-right, 0px)))));
    padding-inline-end: var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, max(var(--spacing-4), env(safe-area-inset-left, 0px)))));
  }

  /* ---- 内联预览路径（官方 layerTextReset + layerStructureReset + styles.inlineWrapper） ---- */
  .astryx-dialog__inline {
    /* 官方内联路径同样先组合 layerTextReset / layerStructureReset（Dialog.tsx inline rendering path） */
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    font-style: normal;
    text-align: start;
    text-align-last: auto;
    text-indent: 0;
    text-transform: none;
    letter-spacing: normal;
    word-spacing: normal;
    text-shadow: none;
    white-space: normal;
    word-break: normal;
    overflow-wrap: normal;
    hyphens: manual;
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
    padding: 0;
    background-color: var(--color-background-surface);
    --_dialog-radius: var(--radius-container);
    --_dialog-radius-top-left: initial;
    --_dialog-radius-top-right: initial;
    --_dialog-radius-bottom-right: initial;
    --_dialog-radius-bottom-left: initial;
    --_dialog-radius-start-start: initial;
    --_dialog-radius-start-end: initial;
    --_dialog-radius-end-start: initial;
    --_dialog-radius-end-end: initial;
    border-radius: var(--_dialog-radius);
    box-shadow: var(--shadow-high);
    border-width: 0;
    border-style: none;
    display: flex;
    flex-direction: column;
    height: fit-content;
    overscroll-behavior: contain;
  }

  @media (forced-colors: active) {
    .astryx-dialog__inline {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }

  .astryx-dialog__inline-wrap {
    width: var(--astryx-dialog-width);
    flex-shrink: 0;
  }

  .astryx-dialog__inline[data-variant='standard'] {
    width: 100%;
    max-width: var(--astryx-dialog-max-width);
    max-height: var(--astryx-dialog-max-height);
  }

  .astryx-dialog__inline[data-variant='fullscreen'] {
    width: 100dvw;
    height: 100dvh;
    max-width: 100dvw;
    max-height: 100dvh;
    --_dialog-radius: 0px;
    border-radius: 0;
    border-width: 0;
    margin: 0;
    inset: 0;
  }
}
</style>
