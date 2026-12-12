<template>
  <dialog
    ref="dialogEl"
    v-bind="dialogAttrs"
    :class="rootClass"
    :style="rootStyle"
    @cancel="handleCancel"
    @click="handleClick"
    @pointerdown.capture="handlePointerDownCapture"
    @pointerup.capture="handlePointerUpCapture"
    @pointercancel.capture="handlePointerCancelCapture">
    <div ref="contentEl" tabindex="-1" :class="contentClass">
      <ModalAnnounceProvider :dialog="dialogEl" :is-open="isOpen && hasScrim">
        <LayerDepthProvider>
          <LayerContentBoundary><slot /></LayerContentBoundary>
        </LayerDepthProvider>
      </ModalAnnounceProvider>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Drawer/Drawer.tsx（687 行）
//           + useDrawerDialogPresence.ts

/**
 * @file Drawer.vue
 * @input isOpen / side / width / experimental / label / hasScrim / purpose /
 *   padding / xstyle / className / style + 默认插槽 + 原生 attrs
 * @output 原生 `<dialog>` 侧边抽屉：稳定类 .astryx-drawer + data-side；
 *   有 scrim 时 showModal（模态、焦点包含、::backdrop、滚动锁），
 *   `hasScrim={false}` 时 showPopover('manual')（非模态，页面仍可交互）；
 *   水平轴只支持 start/end，打开/关闭用 transform 过渡。
 * @position 遮罩层家族；DrawerHeader 组合在 Layout header 槽里使用。
 *
 * 关键行为（对齐官方源码注释）：
 * - 服务端/水合首帧渲染关闭态；水合后首个打开「静默」打开（无 slide-in）。
 * - 关闭先把面板滑出，再离开原生宿主并在同一任务隐藏，最后将焦点交还给开启控件。
 * - `side` 在关闭期间锁定（exitSide）：消费方常在关闭时清空 `side` 来源状态，
 *   否则面板会在中途瞬移到另一侧。
 * - Escape 交给共享关闭栈；required 以 `block` 吞键；scrim 点击只在 purpose=info。
 * - 滚动锁只作用于模态抽屉；非模态抽屉不锁页面。
 *
 * - 非模态路径在退出及焦点归还后补发原生 close 事件。
 */

import {useModalOutlet} from '../Layer/modalOutlet';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {LayerContentBoundary, LayerDepthProvider} from '../Layer/layerScopedContext';
import {
  computed,
  ref,
  shallowRef,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {useFocusRegionContainment, useIsHydrating, useScrollLock} from '../../composables';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {useLayerDepth, useLayerDismissal} from '../Layer';
import '../Layout/layout.css';
import type {DrawerProps} from './Drawer.types';
import {useBackdropPress} from '../Layer/useBackdropPress';
import {useSettledOpen} from './useSettledOpen';
import {DRAWER_RENDERED_CLASS, useDrawerDialogPresence} from './useDrawerDialogPresence';

defineOptions({name: 'AstryxDrawer', inheritAttrs: false});

const props = withDefaults(defineProps<DrawerProps>(), {
  side: 'end',
  width: 400,
  hasScrim: true,
  purpose: 'info',
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
}>();

const attrs = useAttrs();

const MOBILE_BREAKPOINT = 640;
const MOBILE_PAGE_REVEAL = 56;
const MOBILE_WIDTH_FULL = '100dvw';

// ---- 水合 / 打开态 / 静默打开 -------------------------------------------------
const isHydrating = useIsHydrating();
const isOpen = computed(() => props.isOpen && !isHydrating.value);
const {settled} = useSettledOpen(
  () => props.isOpen,
  () => isOpen.value,
  false,
);
const opensSettled = computed(() => settled.value && isOpen.value);

// Keep the last visible side and native host throughout the exit.
const rendered = ref(false);
const exitSide = shallowRef<'start' | 'end'>(props.side);
const exitHasScrim = ref(props.hasScrim);
watch(
  [isOpen, () => props.side, () => props.hasScrim],
  ([open, side, modal]) => {
    if (!open) return;
    exitSide.value = side;
    exitHasScrim.value = modal;
  },
);
const anchoredSide = computed(() => (isOpen.value ? props.side : exitSide.value));
const hasHostScrim = computed(() => !isOpen.value && rendered.value ? exitHasScrim.value : props.hasScrim);

const theme = computed(() => themeProps('drawer', {side: anchoredSide.value}));

// ---- 样式 ---------------------------------------------------------------------
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

const widthValue = computed(() =>
  typeof props.width === 'number' ? `${props.width}px` : props.width,
);
const mobileWidth = computed(() => {
  if (props.experimental?.isFullWidthOnMobile) return MOBILE_WIDTH_FULL;
  return `min(${widthValue.value}, calc(100dvw - ${MOBILE_PAGE_REVEAL}px))`;
});

const sizingStyle = computed(
  () =>
    ({
      '--astryx-drawer-width': widthValue.value,
      '--astryx-drawer-mobile-width': mobileWidth.value,
    }) as CSSProperties,
);

const rootStyle = computed(() =>
  toStyle(props.xstyle as XStyle, sizingStyle.value, props.style, callerStyle.value),
);

const rootClass = computed(() =>
  cx(
    theme.value.class,
    props.className,
    callerClass.value,
    rendered.value && DRAWER_RENDERED_CLASS,
    isOpen.value && 'astryx-drawer--open',
    opensSettled.value && 'astryx-drawer--settled',
    hasHostScrim.value && 'astryx-drawer--scrim',
    hasHostScrim.value && isOpen.value && 'astryx-drawer--scrim-open',
  ),
);

const contentClass = computed(() => {
  const classes = ['astryx-drawer__content', 'astryx-drawer__content--safe-area'];
  if (props.padding == null) {
    classes.push('astryx-drawer__content--theme-padding');
  } else {
    const suffix = String(props.padding).replace('.', '-');
    classes.push(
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
    onKeyDown: onKeyDownProp,
    onPointerDownCapture: _down,
    onPointerUpCapture: _up,
    onPointerCancelCapture: _cancel,
    open: _open,
    'aria-label': _ariaLabel,
    'aria-modal': _ariaModal,
    popover: _popover,
    role: _role,
    ...rest
  } = attrs as Record<string, unknown>;
  const out: Record<string, unknown> = {
    ...rest,
    'data-side': theme.value['data-side'],
    'data-astryx-layer-root': '',
    'aria-label': props.label,
  };
  const testId =
    props['data-testid'] ?? (props as Record<string, unknown>).dataTestid;
  if (testId != null) out['data-testid'] = testId;
  if (onKeyDownProp != null) out.onKeyDown = onKeyDownProp;
  if (!hasHostScrim.value) out.popover = 'manual';
  if (hasHostScrim.value && !isHydrating.value) out['aria-modal'] = 'true';
  if (props.purpose === 'required' && hasHostScrim.value) out.role = 'alertdialog';
  return out;
});

// ---- 原生宿主 / 焦点 -----------------------------------------------------------
const dialogEl = ref<HTMLDialogElement | null>(null);
const contentEl = ref<HTMLDivElement | null>(null);
useDrawerDialogPresence(dialogEl, () => isOpen.value, () => props.hasScrim, rendered);

/** 请求关闭：受控组件只报告（与官方 onOpenChange 一致）。 */
function requestClose(): void {
  emit('update:isOpen', false);
  emit('openChange', false);
}

// ---- 关闭栈 / 滚动锁 / 焦点包含 / 遮罩点击 -----------------------------------
const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => rendered.value,
  escapeBehavior: () => props.purpose !== 'required' ? 'close' : 'block',
  onDismiss: requestClose,
  getContainer: () => dialogEl.value,
});

useScrollLock(() => isOpen.value && props.hasScrim);
useFocusRegionContainment(dialogEl, () => isOpen.value && props.hasScrim);

const backdrop = useBackdropPress(requestClose, () => hasHostScrim.value && props.purpose === 'info');

function handleCancel(event: Event): void {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (shouldDismissOnCloseRequest() && props.purpose !== 'required') requestClose();
}

function handleClick(event: MouseEvent): void {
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
  /** 根元素 `<dialog>`。 */
  el: dialogEl,
  /** 滚动内容区。 */
  contentEl,
  isOpen: () => isOpen.value,
});
useModalOutlet(dialogEl, () => isOpen.value && props.hasScrim);
</script>

<style>
@layer astryx-base {
  /* ---- 根：原生 dialog 就是面板（官方 styles.dialog） ---- */
  .astryx-drawer {
    position: fixed;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    border-radius: 0;
    max-width: none;
    max-height: none;
    box-sizing: border-box;
    flex-direction: column;
    background-color: var(--color-background-surface);
    color: var(--color-text-primary);
    box-shadow: var(--shadow-high);
    overflow: clip;
    outline: none;
    top: 0;
    bottom: 0;
    height: 100dvh;
    display: none;
    transition-property: transform;
    transition-duration: calc(var(--duration-medium) * (1 - var(--_astryx-reduced-motion, 0)) + 0.01s * var(--_astryx-reduced-motion, 0));
    transition-timing-function: var(--ease-standard);
    /* 官方 layerTextReset + layerStructureReset */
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

  @media (prefers-reduced-motion: reduce) {
    .astryx-drawer {
      transition-duration: 0.01s;
    }
  }

  .astryx-drawer--rendered {
    display: flex;
  }

  /* 动态宽度（ADR-4「类 + 内联变量」；移动端 ≤640px 保留 56px 页面露出） */
  .astryx-drawer[data-side] {
    width: var(--astryx-drawer-width);
    max-width: 100dvw;
  }

  @media (max-width: 640px) {
    .astryx-drawer[data-side] {
      width: var(--astryx-drawer-mobile-width);
    }
  }

  /* 关闭态 transform：贴边收起；打开态 translateX(0) + @starting-style 入场 */
  .astryx-drawer[data-side='end'] {
    inset-inline-end: 0;
    inset-inline-start: auto;
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
    transform: translateX(100%);
  }

  .astryx-drawer[data-side='end']:dir(rtl) {
    transform: translateX(-100%);
  }

  .astryx-drawer[data-side='start'] {
    inset-inline-start: 0;
    inset-inline-end: auto;
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
    transform: translateX(-100%);
  }

  .astryx-drawer[data-side='start']:dir(rtl) {
    transform: translateX(100%);
  }

  .astryx-drawer[data-side].astryx-drawer--open {
    transform: translateX(0);
  }

  @starting-style {
    .astryx-drawer[data-side='end'].astryx-drawer--open {
      transform: translateX(100%);
    }

    .astryx-drawer[data-side='start'].astryx-drawer--open {
      transform: translateX(-100%);
    }

    .astryx-drawer[data-side='end'].astryx-drawer--open:dir(rtl) {
      transform: translateX(-100%);
    }

    .astryx-drawer[data-side='start'].astryx-drawer--open:dir(rtl) {
      transform: translateX(100%);
    }
  }

  .astryx-drawer--open.astryx-drawer--settled {
    transition-duration: 0.01s;
  }

  .astryx-drawer--open.astryx-drawer--settled::backdrop {
    transition-duration: 0.01s;
  }

  /* scrim via ::backdrop */
  .astryx-drawer--scrim::backdrop {
    background-color: var(--color-overlay);
    opacity: 0;
    transition-property: opacity;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-drawer--scrim::backdrop {
      transition-duration: 0.01s;
    }
  }

  .astryx-drawer--scrim-open::backdrop {
    opacity: 1;
  }

  @starting-style {
    .astryx-drawer--scrim-open::backdrop {
      opacity: 0;
    }
  }

  /* ---- 内容区 / 滚动容器（官方 styles.content + contentSafeArea） ---- */
  .astryx-drawer__content {
    flex-grow: 1;
    min-height: 0;
    width: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    touch-action: pan-y;
    outline: none;
    background-color: var(--color-background-surface);
    box-sizing: border-box;
    padding-inline-start: var(--container-padding-inline-start);
    padding-inline-end: var(--container-padding-inline-end);
    padding-top: var(--container-padding-block-start);
    padding-bottom: var(--container-padding-block-end);
  }

  .astryx-drawer__content--safe-area {
    padding-bottom: calc(var(--container-padding-block-end, 0px) + env(safe-area-inset-bottom, 0px));
  }

  .astryx-drawer__content--theme-padding {
    --container-padding-inline-start: var(
      --astryx-drawer-padding-inline-start,
      var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4)))
    );
    --container-padding-inline-end: var(
      --astryx-drawer-padding-inline-end,
      var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4)))
    );
    --container-padding-block-start: var(
      --astryx-drawer-padding-block-start,
      var(--astryx-drawer-padding, var(--spacing-4))
    );
    --container-padding-block-end: var(
      --astryx-drawer-padding-block-end,
      var(--astryx-drawer-padding, var(--spacing-4))
    );
  }
}
</style>
