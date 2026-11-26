// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/HoverCard/useHoverCard.tsx（769 行，核心子集）

/**
 * @file useHoverCard.ts
 * @input placement / alignment / delay / hideDelay / focusTrigger / touchTrigger /
 *   isEnabled / label / isOpen / isDefaultOpen / onShow / onHide
 * @output positionRef / interactionRef / ref / id / anchorId / isOpen /
 *   show / hide / renderHoverCard
 * @position HoverCard 行为核心（官方 hook 的 Vue 投影）；HoverCard.vue 与
 *   Timestamp 的悬停卡片共用。
 *
 * 用途：把「hover/focus 触发的卡片」挂到**既有元素**上而不改变其 DOM——
 * 调用方把 `positionRef` / `interactionRef` 绑到自己的元素，再用
 * `renderHoverCard(content)` 的返回值渲染浮层。
 *
 * 官方语义（逐条保留）：
 * - hover 延迟显示（默认 300ms），离开后按 hideDelay（默认 200ms）隐藏；
 * - 指针进入卡片表面时取消隐藏计时（WCAG 1.4.13）；
 * - 焦点按共享 focusTrigger 策略打开，Escape 关闭时从卡片归还焦点；
 * - 触摸使用共享 tap 管理，不参与 hover 计时；
 * - 命令式 show/hide 直接操作层；响应式 isOpen 变化重新同步层；
 * - 具名卡片 role="dialog" + aria-label，未具名 role="group"；
 * - 卡片固定用 `placement: 'above'`、`offset: var(--spacing-1)`。
 *
 * Vue 语义差异：
 * - `renderHoverCard` 返回 VNode（官方返回 ReactNode），消费者用
 *   `<component :is="..."/>` 或渲染函数渲染；
 * - Layer 的关闭（Escape / 外部按下）经 `update:open` 回灌到本 hook 的隐藏，
 *   与 HoverCard.vue 原先的 `@update:open` 接线一致；
 * - 表面样式（背景/圆角/阴影 + 内容内边距）随本模块 side-effect import 提供，
 *   不依赖 HoverCard.vue 是否被加载。
 */

import {
  computed,
  h,
  onScopeDispose,
  ref,
  shallowRef,
  toValue,
  watch,
  type VNode,
} from 'vue';
import {Layer, resolveAnchor, useLayerId} from '../Layer';
import {useTouchTriggerInternal} from '../Layer/useTouchTrigger';
import {createTriggerFocusGate} from '../Tooltip/triggerFocus';
import type {LayerDismissReason} from '../Layer/Layer.types';
import {cx, toStyle} from '../../utils';
import {isNode} from '../../composables/nodeType';
import './hoverCard.css';
import type {
  HoverCardContent,
  HoverCardOptions,
  HoverCardRenderProps,
  HoverCardReturn,
} from './HoverCard.types';

/** 卡片表面的稳定类名（官方 `themeProps('hover-card').className`）。 */
const HOVER_CARD_CLASS = 'astryx-hover-card';

function resolveContent(
  content: HoverCardContent | (() => HoverCardContent),
): HoverCardContent {
  return typeof content === 'function' ? content() : content;
}

export function useHoverCard(options: HoverCardOptions = {}): HoverCardReturn {
  // 选项统一在读取时求值（Vue props 是响应式的；与官方每次渲染读 props 等价）。
  const placement = computed(() => toValue(options.placement) ?? 'above');
  const alignment = computed(() => toValue(options.alignment) ?? 'center');
  const label = computed(() => toValue(options.label) ?? '');
  const externalOpen = computed(() => toValue(options.isOpen));
  const isControlled = computed(() => externalOpen.value !== undefined);

  const requested = ref(externalOpen.value ?? toValue(options.isDefaultOpen) === true);
  const isOpen = computed(() => requested.value);
  const isEnabled = computed(() => toValue(options.isEnabled) !== false);
  const focusTrigger = computed(() => toValue(options.focusTrigger) ?? 'auto');
  const touchTrigger = computed(() => toValue(options.touchTrigger) ?? 'auto');
  let presented = false;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  function clearTimeouts(): void {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    showTimer = hideTimer = undefined;
  }

  const id = useLayerId();
  // 与 Layer 内部生成规则一致：`--astryx-layer-${id.replace(/:/g, '')}`。
  const anchorId = `--astryx-layer-${id.replace(/:/g, '')}`;

  // ---- 触发器接线 ----------------------------------------------------------
  const triggerEl = shallowRef<HTMLElement | null>(null);
  const interactionEl = shallowRef<HTMLElement | null>(null);
  const contentEl = shallowRef<HTMLElement | null>(null);
  const touch = useTouchTriggerInternal(() => ({
    touchTrigger: touchTrigger.value,
    isEnabled: isEnabled.value,
    isControlled: isControlled.value,
    isOpen: isOpen.value,
    layerId: id,
    triggerRef: interactionEl,
    show,
    hide,
  }));

  let attachedEl: HTMLElement | null = null;
  let detachListeners: (() => void) | null = null;
  let disposed = false;

  const positionRef: HoverCardReturn['positionRef'] = (target): void => {
    if (!disposed) triggerEl.value = resolveAnchor(target);
  };

  function surfaceElement(): HTMLElement | null {
    return contentEl.value?.closest<HTMLElement>('.astryx-hover-card') ??
      (interactionEl.value ?? triggerEl.value)?.ownerDocument.getElementById(id) ?? null;
  }

  const onPointerEnter = touch.handlePointerEnter;
  function onPointerDown(event: PointerEvent): void {
    if (touch.handlePointerDown(event)) {
      clearTimeouts();
    }
  }

  function onMouseEnter(): void {
    // 触摸会合成 mouseenter；触摸路径已决定开关，hover 不得再触发。
    if (touch.isTouchInteraction()) return;
    if (!isEnabled.value || externalOpen.value === false) return;
    clearTimeouts();
    showTimer = setTimeout(() => {
      if (isEnabled.value && externalOpen.value !== false) show();
    }, toValue(options.delay) ?? 300);
  }

  function onMouseLeave(event: MouseEvent): void {
    if (touch.isTouchInteraction()) return;
    const next = event.relatedTarget;
    // 移到卡片表面上：由卡片自己的 mouseenter 接管（保持打开）。
    if (isNode(next) && surfaceElement()?.contains(next)) return;
    scheduleHide();
  }

  let focusGate = createTriggerFocusGate();
  let restoringFocus = false;
  let hoveringContent = false;

  function onFocusIn(event: FocusEvent): void {
    if (!focusGate.focusIn(event, focusTrigger.value) || restoringFocus ||
      touch.isTouchInteraction() || !isEnabled.value) return;
    if (externalOpen.value === false) return;
    show();
  }

  function onFocusOut(event: FocusEvent): void {
    if (!focusGate.focusOut(event, focusTrigger.value)) return;
    const next = event.relatedTarget;
    if (isNode(next) && (interactionEl.value?.contains(next) || surfaceElement()?.contains(next))) return;
    scheduleHide();
  }

  function restoreCardFocus(): void {
    const card = surfaceElement();
    const trigger = interactionEl.value;
    if (!trigger || !card?.contains(card.ownerDocument.activeElement)) return;
    restoringFocus = true;
    try {
      trigger.focus();
    } finally {
      restoringFocus = false;
    }
  }

  function scheduleHide(): void {
    if (externalOpen.value === true || hoveringContent) return;
    clearTimeouts();
    hideTimer = setTimeout(() => {
      if (externalOpen.value !== true && !hoveringContent) hide();
    }, toValue(options.hideDelay) ?? 200);
  }

  function hide(): void {
    clearTimeouts();
    hoveringContent = false;
    touch.clearTapOpen();
    requested.value = false;
  }

  function show(): void {
    clearTimeouts();
    requested.value = true;
  }

  watch(externalOpen, open => {
    if (open === undefined) return;
    if (open) {
      show();
    } else {
      hide();
      restoreCardFocus();
    }
  }, {flush: 'sync'});

  watch(isOpen, open => {
    if (!open && presented) {
      presented = false;
      options.onHide?.();
    }
  }, {flush: 'post'});

  watch(isEnabled, enabled => {
    if (!enabled) clearTimeouts();
  });

  const interactionRef: HoverCardReturn['interactionRef'] = (target): void => {
    if (disposed) return;
    const el = resolveAnchor(target);
    if (el === attachedEl && detachListeners != null) return;
    detachListeners?.();
    detachListeners = null;
    clearTimeouts();
    attachedEl = el;
    focusGate = createTriggerFocusGate();
    interactionEl.value = el;
    if (!el) return;

    el.addEventListener('pointerenter', onPointerEnter);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('mouseenter', onMouseEnter);
    el.addEventListener('mouseleave', onMouseLeave);
    el.addEventListener('focusin', onFocusIn);
    el.addEventListener('focusout', onFocusOut);
    detachListeners = () => {
      el.removeEventListener('pointerenter', onPointerEnter);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('mouseenter', onMouseEnter);
      el.removeEventListener('mouseleave', onMouseLeave);
      el.removeEventListener('focusin', onFocusIn);
      el.removeEventListener('focusout', onFocusOut);
    };
  };

  const refCb: HoverCardReturn['ref'] = (target): void => {
    positionRef(target);
    interactionRef(target);
  };

  // 消费者忘记解绑时兜底：卸载即摘掉交互监听并释放锚点。
  onScopeDispose(() => {
    disposed = true;
    detachListeners?.();
    detachListeners = null;
    attachedEl = null;
    clearTimeouts();
    triggerEl.value = null;
    interactionEl.value = null;
  });

  // ---- 卡片内容 wrapper（官方 renderHoverCard 的 onMouseEnter/onMouseLeave） --
  function handleContentMouseEnter(): void {
    if (touch.isTouchInteraction()) return;
    hoveringContent = true;
    clearTimeouts();
  }

  function handleContentMouseLeave(): void {
    if (touch.isTouchInteraction()) return;
    hoveringContent = false;
    scheduleHide();
  }

  function handleContentFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (isNode(next) && (contentEl.value?.contains(next) || interactionEl.value?.contains(next))) return;
    scheduleHide();
  }

  // ---- 渲染 ----------------------------------------------------------------
  const renderHoverCard = (
    content: HoverCardContent | (() => HoverCardContent),
    renderProps: HoverCardRenderProps = {},
  ): VNode => {
    const ariaLabel = label.value;
    const layerProps: Record<string, unknown> = {
      // 调用方 attrs 先铺底，内部接线的 id/role/ariaLabel 显式覆盖。
      ...renderProps.attrs,
      as: 'div',
      id,
      open: isOpen.value,
      returnFocus: false,
      onPresented: () => {
        if (!isOpen.value || presented) return;
        presented = true;
        options.onShow?.();
      },
      anchor: triggerEl.value,
      placement: renderProps.placement ?? placement.value,
      alignment: renderProps.alignment ?? alignment.value,
      offset: 'var(--spacing-1)',
      role: ariaLabel ? 'dialog' : 'group',
      ariaLabel: ariaLabel || undefined,
      className: cx(HOVER_CARD_CLASS, renderProps.className),
      xstyle: toStyle(renderProps.xstyle),
      style: renderProps.style,
      scrollsOnOverflow: true,
      dismissOnOutsidePress: true,
      shouldDismissOutsidePress: (event: PointerEvent) =>
        !touch.isTapOpen() || (event.pointerType !== 'touch' && event.pointerType !== 'pen'),
      // Layer 的关闭（Escape / 外部按下）回灌到 hook：受控层的 open 由本 hook
      // 拥有，Layer 只能报告。
      'onUpdate:open': (next: boolean) => {
        if (next) return;
        if (isControlled.value) {
          clearTimeouts();
          touch.clearTapOpen();
          options.onHide?.();
        } else {
          hide();
        }
      },
      onDismiss: (reason: LayerDismissReason) => {
        if (reason === 'escape' && !isControlled.value) restoreCardFocus();
      },
    };

    return h(
      Layer,
      layerProps,
      {
        default: () =>
          h(
            'div',
            {
              class: 'astryx-hover-card__content',
              ref: contentEl,
              onMouseenter: handleContentMouseEnter,
              onMouseleave: handleContentMouseLeave,
              onFocusout: handleContentFocusOut,
            },
            [resolveContent(content)],
          ),
      },
    );
  };

  return {
    ref: refCb,
    positionRef,
    interactionRef,
    anchorId,
    id,
    describedBy: id,
    isOpen,
    show,
    hide,
    renderHoverCard,
  };
}
