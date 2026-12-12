// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx（核心子集）

/**
 * @file useLayer.ts
 * @input mode / 放置方位 / 对齐 / offset / 打开状态 / 关闭策略 / 锚点
 * @output 打开状态与命令式 show/hide、稳定的 id / anchorId、层容器的 class /
 *   style / attrs、popover API 同步、入场落点写入
 * @position 全库浮层基础设施的唯一实现；Layer.vue 直接使用，Tooltip /
 *   HoverCard / Popover 经 Layer.vue 使用；高级用法可直接使用本 composable。
 *
 * 官方策略（逐条保留）：
 * - CSS Anchor Positioning + Popover API：trigger 上写 `anchor-name`，层写
 *   `position-anchor` + `position-try-fallbacks` + self-alignment，flip/shift 全由
 *   CSS 的 anchor() / flip-* / @position-try 完成，RTL 自动镜像。
 * - 显示时 `showPopover()` 把层提升到 top layer（逃出祖先裁剪与层叠上下文），
 *   并把 trigger 作为 invoker `source`（浏览器支持时）；不支持时回退 `display:block`。
 * - 关闭栈：Escape / 外部按下的路由交给 useLayerDismissal（一次只关栈顶一层）。
 * - 入场动画的落点侧（layerEntranceSide）在显示后写入 CSS 变量。
 * - 层内容边界的两条 reset（text / structure）由 Layer.vue 的静态 CSS 承担。
 *
 * Layer.vue 渲染 Vue 插槽并处理 corrective portal。运行时负责等待锚点、滚动后的
 * 重定位、关闭期间的 DOM 保留和软键盘上方的限高。
 */

import {notePopoverSource, popoverSourceOptions} from '../../composables/focusableSelector';
import {
  computed,
  h,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  shallowRef,
  toValue,
  watch,
  watchEffect,
  useId,
  type ComputedRef,
  type CSSProperties,
  type MaybeRefOrGetter,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue';
import type {
  LayerAlignment,
  LayerContextRenderProps,
  LayerFixedRenderProps,
  LayerDismissReason,
  LayerEscapeBehavior,
  LayerMode,
  LayerPlacement,
} from './Layer.types';
import {
  addAnchorName,
  removeAnchorName,
} from './layerAnchorName';
import {
  layerEntranceSide,
  readLayerEntranceSide,
  writeLayerEntranceSide,
} from './layerEntranceSide';
import {
  anchorClearAlignment,
  ensureSlideRules,
  getAnchorClearFallbacks,
  getPositionTryFallbacks,
  getSelfAlignment,
  LAYER_CLEARANCE_PROPERTY,
  LAYER_LIFT_PROPERTY,
  layerViewportBlockFit,
  toCssLength,
} from './layerPositioning';
import {useLayerDismissalStack} from './useLayerDismissal';
import {keepAnchorClear, observeLayerAnchor, waitForLayerAnchor} from './layerAnchorLifecycle';
import {animationNames, closeTransitionKeepsShown, exitAnimations} from './layerExitPresence';
import {
  afterRelease,
  claimContextMenuPress,
  currentGesture,
  currentGestureHasClicked,
  isReleaseInFlight,
  listenForGestures,
} from './gestureCounter';
import {
  afterPopoverOperations,
  isBrowserHideInFlight,
  isPopoverOperationInFlight,
  observeBrowserHide,
  runPopoverOperation,
} from './popoverOperations';
import {isHTMLElement, isShownAsPopover} from '../../composables/nodeType';
import Layer from './Layer.vue';
import {
  LAYER_ANCHORED_ATTRIBUTE,
  LAYER_KEYBOARD_CAP_PROPERTY,
  LAYER_KEYBOARD_INSET_PROPERTY,
  LAYER_KEYBOARD_OVERFLOW_PROPERTY,
  useLayerKeyboardClearance,
} from './useLayerKeyboardClearance';

export interface UseLayerOptions {
  /** 定位策略。 @default 'context' */
  mode?: MaybeRefOrGetter<LayerMode>;
  lazyMount?: boolean;
  keepsMountAfterShow?: boolean;
  waitsForAnchor?: MaybeRefOrGetter<boolean>;
  onOpenPendingChange?: (isPending: boolean) => void;
  writesEntranceSide?: boolean;
  /** false 时层容器不播放内置入场动画（官方 useLayer 从不自带动画）。 @default true */
  hasEntranceAnimation?: boolean;
  watchesOutsidePans?: (layer: HTMLElement) => () => void;
  onPlacedAfresh?: () => void;
  /** 放置方位。 @default 'above' */
  placement?: MaybeRefOrGetter<LayerPlacement>;
  /** 沿放置轴对齐。 @default 'center' */
  alignment?: MaybeRefOrGetter<LayerAlignment>;
  /** 与锚点的间距：数字 = px，字符串 = CSS 长度。 */
  offset?: MaybeRefOrGetter<number | string | null | undefined>;
  /** 固定模式坐标。 */
  x?: MaybeRefOrGetter<number | undefined>;
  y?: MaybeRefOrGetter<number | undefined>;
  /** 层容器 id 覆盖（官方 useId 的可替换点；Tooltip 等需要提前引用 id 时传入）。 */
  id?: string;
  /** 受控打开状态；提供即受控（本 composable 不写内部状态）。 */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** 非受控初始打开状态。 @default false */
  defaultOpen?: boolean;
  /** 锚点元素（读时求值）。Layer.vue 通过 setTrigger / anchor 传入。 */
  anchor?: MaybeRefOrGetter<HTMLElement | SVGSVGElement | null>;
  /** `positioning: 'custom'` 时只写 position-anchor，不派生几何（官方同款逃生舱）。 */
  positioning?: MaybeRefOrGetter<'anchor' | 'custom' | undefined>;
  /** 原生 Popover light-dismiss：popover="auto"。 @default false */
  lightDismiss?: boolean;
  /** Escape 行为：false → 'block'（吞掉 Escape，不下传）。 @default true */
  dismissOnEscape?: boolean;
  /** 外部按下关闭。 @default false */
  dismissOnOutsidePress?: boolean;
  shouldDismissOutsidePress?: (event: PointerEvent) => boolean;
  hasCustomOutsidePress?: () => boolean;
  /** Escape 行为覆盖（官方 `escapeBehavior`）。 */
  escapeBehavior?: LayerEscapeBehavior;
  /** @internal Leave Escape to the next eligible surface. */
  passesEscapeThrough?: boolean;
  isEscapeInScope?: (surface: Element | null) => boolean;
  /** @internal Let a passive surface stay out of the dismissal stack. */
  isDismissalEnabled?: boolean;
  /** 工具提示等「绝不压住锚点」的组合 fallback。 @default false */
  keepsAnchorClear?: boolean;
  /** 内容溢出时滚动（官方 keepsAnchorClear 的可见行为；样式在 layerAnimations 里）。 @default false */
  scrollsOnOverflow?: boolean;
  /** 嵌套深度（关闭栈排序）。 @default 0 */
  depth?: number;
  /** Internal bridge for controlled Vue component bindings. */
  onOpenRequest?: (open: boolean) => void;
  /** Called once the surface has presented. */
  onShow?: () => void;
  onPresented?: (layer: HTMLElement) => void;
  getNativeInvoker?: () => HTMLElement | null;
  onBeforeNativeShow?: (layer: HTMLElement) => void;
  onBeforeNativeHide?: () => void;
  isRehosting?: () => boolean;
  /** 关闭回调。 */
  onHide?: () => void;
  /** 被关闭栈 / 浏览器关闭时回调（受控模式下由消费者决定是否关闭）。 */
  onDismiss?: (reason: LayerDismissReason) => void;
}

export interface UseLayerReturn {
  ref: ((el: HTMLElement | null) => void) | undefined;
  render: (children: VNodeChild, props?: LayerContextRenderProps | LayerFixedRenderProps) => VNode;
  /** 当前打开状态（只读）。 */
  isOpen: Readonly<Ref<boolean>>;
  isOpenRequested: Readonly<Ref<boolean>>;
  isOpenPending: Readonly<Ref<boolean>>;
  retainsElement: Readonly<Ref<boolean>>;
  show: () => void;
  hide: (reason?: LayerDismissReason) => void;
  toggle: () => void;
  /** 唯一 id（官方 useId 语义）。 */
  id: string;
  /** CSS anchor name（锚点元素上写、层上读）。 */
  anchorId: string;
  /** 层容器元素（只读）。 */
  layerRef: Readonly<Ref<HTMLElement | null>>;
  /** 触发器 / 锚点元素（只读）。 */
  triggerRef: Readonly<Ref<HTMLElement | null>>;
  /** 登记锚点元素（模板 ref / v-bind:ref 用）。 */
  setTrigger: (el: HTMLElement | null) => void;
  /** 登记层容器元素（Layer.vue 的模板 ref 用）。 */
  setLayer: (el: HTMLElement | null) => void;
  /** 层容器的内部 BEM 类（放置/对齐/模式修饰符）。 */
  layerClassName: ComputedRef<string>;
  /** 层容器的内联样式（position-anchor / fallback / self-alignment / 键盘变量）。 */
  layerStyle: ComputedRef<CSSProperties>;
  /** 层容器的运行时属性（id / popover / role / aria-label / 层根标记）。 */
  layerAttrs: ComputedRef<Record<string, unknown>>;
  /** 写入本次显示的入场落点侧（显示后、首帧前调用；Layer.vue 自动调用）。 */
  updateEntrance: () => Promise<void>;
}

/** 是否支持 Popover API（SSR / jsdom 安全）。 */
function supportsPopover(el: HTMLElement): boolean {
  return (
    typeof (el as unknown as {showPopover?: unknown}).showPopover === 'function'
  );
}

function showPopoverElement(el: HTMLElement, invoker: HTMLElement | null): boolean {
  if (!supportsPopover(el)) {
    el.style.display = 'block';
    return true;
  }
  if (isShownAsPopover(el)) return true;
  const doc = el.ownerDocument;
  const duringBrowserHide = isBrowserHideInFlight(doc);
  try {
    runPopoverOperation(doc, () => {
      const show = el.showPopover as (options?: {source?: HTMLElement}) => void;
      const view = invoker?.ownerDocument.defaultView;
      const source = view && invoker instanceof view.HTMLElement && invoker.ownerDocument === doc
        ? invoker
        : undefined;
      const {options, wasRead} = popoverSourceOptions(source ?? null);
      show.call(el, options);
      notePopoverSource(el, wasRead() ? source ?? null : null);
    });
  } catch (error) {
    if (duringBrowserHide && (error as {name?: unknown})?.name === 'InvalidStateError') return false;
    throw error;
  }
  return true;
}

function hidePopoverElement(el: HTMLElement): void {
  notePopoverSource(el, null);
  if (supportsPopover(el)) runPopoverOperation(el.ownerDocument, () => el.hidePopover());
  else el.style.display = 'none';
}

/**
 * 官方 useLayer 的 Vue 投影。Layer.vue 用它实现 Teleport + 关闭栈 + 焦点/滚动锁。
 */
export interface ContextLayerOptions extends UseLayerOptions {
  mode: 'context';
}
export interface FixedLayerOptions extends UseLayerOptions {
  mode: 'fixed';
}
export interface ContextLayerReturn extends UseLayerReturn {
  ref: (el: HTMLElement | null) => void;
}
export interface FixedLayerReturn extends UseLayerReturn {
  ref: undefined;
}

export function useLayer(options: ContextLayerOptions): ContextLayerReturn;
export function useLayer(options: FixedLayerOptions): FixedLayerReturn;
export function useLayer(options?: UseLayerOptions): UseLayerReturn;
export function useLayer(options: UseLayerOptions = {}): UseLayerReturn {
  const mode = computed<LayerMode>(() => toValue(options.mode) ?? 'context');
  const placement = computed<LayerPlacement>(
    () => toValue(options.placement) ?? 'above',
  );
  const alignment = computed<LayerAlignment>(
    () => toValue(options.alignment) ?? 'center',
  );
  const offset = computed<number | string | null>(() =>
    toValue(options.offset) ?? null,
  );
  const positioning = computed(() => toValue(options.positioning) ?? 'anchor');

  const generatedId = useId();
  const id = options.id ?? generatedId;
  const anchorId = `--astryx-layer-${id.replace(/:/g, '')}`;

  const internalOpen = ref(options.defaultOpen === true);
  const controlledOpen = computed(() => toValue(options.open));
  const isOpenRequested = computed(() => controlledOpen.value ?? internalOpen.value);
  const anchorReady = shallowRef(false);
  const isOpenPending = shallowRef(false);
  const retainsElement = shallowRef(false);
  const usesRender = ref(false);
  let dismissedGesture: number | null = null;
  let dismissedTrigger: Element | null = null;
  let forgetDismissal: (() => void) | undefined;
  const isOpen = computed(() => isOpenRequested.value && anchorReady.value);
  const layerRef = shallowRef<HTMLElement | null>(null);
  const positionAnchor = shallowRef(toValue(options.anchor) ?? null);
  const triggerRef = shallowRef<HTMLElement | null>(
    isHTMLElement(positionAnchor.value) ? positionAnchor.value : null,
  );

  function setPending(next: boolean): void {
    if (isOpenPending.value === next) return;
    isOpenPending.value = next;
    options.onOpenPendingChange?.(next);
  }

  watch(
    [isOpenRequested, positionAnchor, mode, () => toValue(options.waitsForAnchor)],
    ([requested, anchor, currentMode, waits], previous, cleanup) => {
      let stopRelease: (() => void) | undefined;
      let stopAnchor: (() => void) | undefined;
      cleanup(() => {
        stopRelease?.();
        stopAnchor?.();
      });
      if (!requested) {
        anchorReady.value = false;
        setPending(false);
        return;
      }
      // Existing surfaces track replacement anchors without replaying entrance.
      if (previous?.[0] && anchorReady.value) return;
      const ready = () => {
        const doc = anchor?.ownerDocument ?? layerRef.value?.ownerDocument ??
          (typeof document === 'undefined' ? null : document);
        setPending(false);
        if (doc && currentMode === 'context' && options.lightDismiss === true && isReleaseInFlight()) {
          stopRelease = afterRelease(doc, () => { anchorReady.value = true; });
        } else {
          anchorReady.value = true;
        }
      };
      if (currentMode === 'fixed' || (anchor == null && !waits)) {
        ready();
        return;
      }
      if (!anchor) {
        setPending(true);
        return;
      }
      let hasLayout = false;
      stopAnchor = waitForLayerAnchor(anchor, () => {
        hasLayout = true;
        ready();
      });
      if (!hasLayout) setPending(true);
    },
    {flush: 'sync', immediate: true},
  );

  const setTrigger = (el: HTMLElement | null): void => {
    triggerRef.value = el;
    positionAnchor.value = el;
  };
  const setLayer = (el: HTMLElement | null): void => {
    layerRef.value = el;
    // 层打开期间 runtime 替换元素时，软键盘 cap 跟随新元素（官方 followLayerElement）。
    keyboardClearance.followLayerElement();
  };

  // ---- 软键盘 clearance：官方 useLayerKeyboardClearance --------------------
  // 只有 anchor 定位的 context 层会被 cap；fixed 层自己拥有几何。
  const isAnchoredLayer = computed(
    () => mode.value === 'context' && positioning.value === 'anchor',
  );
  const keyboardClearance = useLayerKeyboardClearance(() => isOpen.value && !usesRender.value, layerRef);
  const fitsViewportBlock = shallowRef(false);

  // Layer.vue 的 `anchor` prop 与组件内部的 setTrigger 二选一。
  watchEffect(() => {
    if (options.anchor !== undefined) {
      const anchor = toValue(options.anchor) ?? null;
      triggerRef.value = isHTMLElement(anchor) ? anchor : null;
      positionAnchor.value = anchor;
    }
  });

  function fitViewportCappedLayer(layer: HTMLElement, anchor: Element | null): void {
    if (!isAnchoredLayer.value || options.keepsAnchorClear === true) {
      fitsViewportBlock.value = false;
      return;
    }
    const side = placement.value;
    const view = layer.ownerDocument.defaultView;
    const rect = anchor?.getBoundingClientRect();
    const wasFitted = fitsViewportBlock.value;
    let fit = false;
    if (view && rect && (side === 'above' || side === 'below') &&
        rect.bottom > 0 && rect.top < view.innerHeight &&
        rect.right > 0 && rect.left < view.innerWidth) {
      const cap = Number.parseFloat(view.getComputedStyle(layer).maxBlockSize);
      // A viewport-height box cannot fit on either side of its visible
      // anchor. Chromium can retain a flipped inset and clip its last rows.
      fit = cap > 0 && layer.offsetHeight >= cap - 1;
    }
    fitsViewportBlock.value = fit;
    if (fit || wasFitted) {
      layer.style.setProperty('position-try-fallbacks',
        fit ? layerViewportBlockFit : getPositionTryFallbacks(side));
    }
  }

  function placeEntrance(layer: HTMLElement, anchor: Element | null): void {
    fitViewportCappedLayer(layer, anchor);
    const boxes = isAnchoredLayer.value && options.keepsAnchorClear === true
      ? keepAnchorClear(layer, anchor)
      : null;
    if (options.writesEntranceSide === true) return;
    if (!anchor || !isAnchoredLayer.value) {
      writeLayerEntranceSide(layer, null);
      return;
    }
    writeLayerEntranceSide(
      layer,
      boxes ? layerEntranceSide(boxes.layer, boxes.anchor) : readLayerEntranceSide(layer, anchor),
    );
  }

  const updateEntrance = async (): Promise<void> => {
    await nextTick();
    const layer = layerRef.value;
    if (layer && isOpen.value) placeEntrance(layer, positionAnchor.value);
  };

  const notifyDismiss = (reason: LayerDismissReason): void => {
    options.onDismiss?.(reason);
  };

  const setOpen = (next: boolean, reason?: LayerDismissReason): void => {
    if (next === isOpenRequested.value) return;
    if (next && dismissedGesture === currentGesture() && dismissedTrigger === positionAnchor.value) return;
    if (controlledOpen.value === undefined) internalOpen.value = next;
    options.onOpenRequest?.(next);
    if (!next && reason != null) notifyDismiss(reason);
  };

  const show = (): void => setOpen(true);
  const hide = (reason: LayerDismissReason = 'api'): void => setOpen(false, reason);
  const toggle = (): void => setOpen(!isOpenRequested.value);

  watch(isOpen, (open, wasOpen) => {
    if (wasOpen && !open) options.onHide?.();
  });

  // ---- 关闭栈 -------------------------------------------------------------
  useLayerDismissalStack({
    isActive: () => !usesRender.value && isOpen.value && mode.value === 'context',
    isEnabled: () => options.isDismissalEnabled ?? true,
    onDismiss: reason => setOpen(false, reason),
    escapeBehavior: () => options.dismissOnEscape === false ? 'block' : (options.escapeBehavior ?? 'close'),
    passesEscapeThrough: () => options.passesEscapeThrough ||
      options.isEscapeInScope?.(layerRef.value) === false,
    getContainer: () => layerRef.value,
    getTrigger: () => positionAnchor.value,
    dismissOnOutsidePress: options.dismissOnOutsidePress === true,
    shouldDismissOutsidePress: event => {
      if (options.shouldDismissOutsidePress && (options.hasCustomOutsidePress?.() ?? true)) {
        return options.shouldDismissOutsidePress(event);
      }
      const layer = layerRef.value;
      // Give native auto popovers one outside-dismiss path. Closing the child
      // here on pointerup would let the browser dismiss its parent afterward.
      return !(options.lightDismiss && layer && supportsPopover(layer) && isShownAsPopover(layer));
    },
    depth: options.depth,
  });

  watch(
    [() => isOpen.value || retainsElement.value, positionAnchor, usesRender],
    ([anchors, trigger, rendersLayer], _, cleanup) => {
      if (!anchors || !trigger || rendersLayer) return;
      addAnchorName(trigger, anchorId);
      cleanup(() => removeAnchorName(trigger, anchorId));
    },
    {flush: 'post'},
  );

  const anchorInView = shallowRef(true);
  watch(
    [isOpen, layerRef, positionAnchor, isAnchoredLayer, usesRender],
    ([open, layer, anchor, anchored, rendersLayer], previous, cleanup) => {
      if (!open || !layer || !anchor || !anchored || rendersLayer) {
        anchorInView.value = true;
        return;
      }
      if (previous?.[0] && previous[1] === layer && previous[2] !== anchor) {
        placeEntrance(layer, anchor);
      }
      cleanup(observeLayerAnchor(
        layer,
        anchor,
        options.keepsAnchorClear === true,
        inView => { anchorInView.value = inView; },
        () => options.onPlacedAfresh?.(),
      ));
    },
    {flush: 'post'},
  );

  // ---- popover 显示 / 隐藏 + 浏览器自行关闭的同步 -------------------------
  let boundPopover: HTMLElement | null = null;
  let presentedPopover: HTMLElement | null = null;
  let hasPresentedOpen = false;
  let closeKeepsShown = false;
  let exitIdentity: object | null = null;
  let removeToggleListener: (() => void) | null = null;
  let stopOutsidePans: (() => void) | undefined;

  function rememberDismissal(doc: Document) {
    forgetDismissal?.();
    if (currentGestureHasClicked()) return;
    dismissedGesture = currentGesture();
    dismissedTrigger = positionAnchor.value;
    const view = doc.defaultView;
    let timer: number | undefined;
    const forget = () => {
      dismissedGesture = null;
      dismissedTrigger = null;
      doc.removeEventListener('click', afterClick, true);
      if (timer !== undefined) view?.clearTimeout(timer);
      forgetDismissal = undefined;
    };
    const afterClick = () => {
      doc.removeEventListener('click', afterClick, true);
      if (view) timer = view.setTimeout(forget, 0);
      else forget();
    };
    doc.addEventListener('click', afterClick, true);
    forgetDismissal = forget;
  }

  function finishExit(layer: HTMLElement) {
    const exit = {};
    exitIdentity = exit;
    const finish = () => {
      if (exitIdentity !== exit || isOpen.value) return;
      exitIdentity = null;
      retainsElement.value = false;
    };
    const running = closeKeepsShown ? exitAnimations(layer) : [];
    if (running.length === 0) finish();
    else void Promise.allSettled(running.map(animation => animation.finished)).then(finish);
  }

  const onToggle = (event: Event): void => {
    const layer = boundPopover;
    if (
      (event as ToggleEvent).newState !== 'closed' || !layer || event.target !== layer
      || !isOpen.value || options.isRehosting?.() || !layer.isConnected || isShownAsPopover(layer)
    ) return;
    presentedPopover = null;
    rememberDismissal(layer.ownerDocument);
    setOpen(false, 'popover');
  };

  const onBeforeToggle = (event: Event): void => {
    const layer = boundPopover;
    if (!layer || event.target !== layer || (event as ToggleEvent).newState !== 'closed') return;
    if (isOpen.value) observeBrowserHide(layer);
    if (!options.isRehosting?.()) options.onBeforeNativeHide?.();
  };

  const bindPopover = (el: HTMLElement | null): void => {
    if (boundPopover === el) {
      return;
    }
    removeToggleListener?.();
    removeToggleListener = null;
    boundPopover = el;
    if (!el) {
      return;
    }
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('toggle', onToggle);
      el.addEventListener('beforetoggle', onBeforeToggle);
      removeToggleListener = () => {
        el.removeEventListener('toggle', onToggle);
        el.removeEventListener('beforetoggle', onBeforeToggle);
      };
    }
  };

  onMounted(() => listenForGestures(positionAnchor.value?.ownerDocument ?? layerRef.value?.ownerDocument ?? document));
  watch([positionAnchor, layerRef], ([anchor, layer]) => {
    listenForGestures(anchor?.ownerDocument ?? layer?.ownerDocument);
  }, {flush: 'sync'});

  watch(
    [layerRef, isOpen, usesRender],
    ([layer, open, rendersLayer]) => {
      if (!open) hasPresentedOpen = false;
      if (rendersLayer) {
        bindPopover(null);
        return;
      }
      bindPopover(layer);
      stopOutsidePans?.();
      stopOutsidePans = undefined;
      if (!layer) {
        presentedPopover = null;
        return;
      }
      const doc = layer.ownerDocument;
      const present = () => {
        if (!isOpen.value || layerRef.value !== layer || !layer.isConnected) return;
        if (mode.value === 'context') ensureSlideRules(doc);
        if (isPopoverOperationInFlight(doc)) {
          afterPopoverOperations(doc, present);
          return;
        }
        const closedTransition = closeTransitionKeepsShown(layer);
        const closedKeyframes = animationNames(layer);
        if (!hasPresentedOpen) options.onBeforeNativeShow?.(layer);
        if (!showPopoverElement(layer, options.getNativeInvoker ? options.getNativeInvoker() : triggerRef.value)) {
          afterPopoverOperations(doc, present);
          return;
        }
        exitIdentity = null;
        presentedPopover = layer;
        retainsElement.value = true;
        closeKeepsShown = closedTransition
          || (closedKeyframes !== 'none' && closedKeyframes !== animationNames(layer));
        if (options.lightDismiss) {
          claimContextMenuPress(layer);
          stopOutsidePans = options.watchesOutsidePans?.(layer);
        }
        placeEntrance(layer, positionAnchor.value);
        if (!hasPresentedOpen) {
          hasPresentedOpen = true;
          options.onPresented?.(layer);
          options.onShow?.();
        }
      };
      if (open) {
        present();
        return;
      }
      if (presentedPopover === layer) {
        presentedPopover = null;
        if (!supportsPopover(layer)) options.onBeforeNativeHide?.();
        hidePopoverElement(layer);
      } else if (!supportsPopover(layer)) {
        // Popover API 的关闭态本身不渲染盒；无 API 的引擎需要同一初始语义。
        // 不能用 v-show 承担它：Vue 把指令 updated 排进 post queue，会在本
        // watcher 写入 display:block 后又把它重置掉。
        hidePopoverElement(layer);
      }
      finishExit(layer);
    },
    {flush: 'post'},
  );

  // 解除 toggle 监听（watch 的 cleanup 不便跨元素，卸载时兜底）。
  onBeforeUnmount(() => {
    removeToggleListener?.();
    removeToggleListener = null;
    boundPopover = null;
    exitIdentity = null;
    stopOutsidePans?.();
    forgetDismissal?.();
    setPending(false);
  });

  // ---- class / style / attrs ---------------------------------------------
  const layerClassName = computed<string>(() => {
    const parts = ['astryx-layer__root'];
    if (mode.value === 'fixed') {
      parts.push('astryx-layer__mode-fixed');
    } else {
      parts.push('astryx-layer__mode-context');
      if (!anchorInView.value) parts.push('astryx-layer__held');
      parts.push(`astryx-layer__placement-${placement.value}`);
      parts.push(`astryx-layer__align-${alignment.value === 'center' ? 'center' : alignment.value}`);
      if (options.keepsAnchorClear === true) {
        parts.push('astryx-layer__anchor-clear');
      }
      if (positioning.value === 'custom') {
        parts.push('astryx-layer__positioning-custom');
      }
    }
    if (options.scrollsOnOverflow === true) {
      parts.push('astryx-layer__scrolls-on-overflow');
    }
    if (options.hasEntranceAnimation === false) {
      parts.push('astryx-layer__no-entrance');
    }
    return parts.join(' ');
  });

  const layerStyle = computed<CSSProperties>(() => {
    // 每个层都写自己的键盘三变量：嵌套层不继承外层 cap / inset。
    // cap / lift / inset 来自 useLayerKeyboardClearance（真实 visualViewport 监听）；
    // 未 cap（桌面 / 无键盘 / 非 anchored）时是官方的默认值。
    const cap = keyboardClearance.cap.value;
    const keyboardInset = keyboardClearance.inset.value;
    const keyboardLift = keyboardClearance.lift.value;
    const style: Record<string, string | number> = {
      [LAYER_KEYBOARD_CAP_PROPERTY]: cap == null ? '100vh' : `${cap}px`,
      [LAYER_KEYBOARD_OVERFLOW_PROPERTY]: cap == null ? 'visible' : 'auto',
      [LAYER_KEYBOARD_INSET_PROPERTY]: keyboardInset == null ? 'initial' : `${keyboardInset}px`,
      // 每个 anchored 层写自己的 lift，嵌套层不继承宿主的 lift。
      [LAYER_LIFT_PROPERTY]: keyboardLift == null ? '0px' : `${keyboardLift}px`,
    };
    if (mode.value === 'fixed') {
      style.top = `${toValue(options.y) ?? 0}px`;
      style.left = `${toValue(options.x) ?? 0}px`;
      return style as CSSProperties;
    }
    style['position-anchor'] = anchorId;
    if (positioning.value === 'anchor') {
      const clearFallbacks =
        options.keepsAnchorClear === true
          ? getAnchorClearFallbacks(placement.value)
          : '';
      style['position-try-fallbacks'] =
        clearFallbacks || (fitsViewportBlock.value && anchorInView.value
          ? layerViewportBlockFit : getPositionTryFallbacks(placement.value));
      Object.assign(style, getSelfAlignment(placement.value, alignment.value, anchorInView.value));
      if (clearFallbacks !== '') {
        style['align-self'] = anchorClearAlignment(placement.value);
      }
      const clearance =
        offset.value == null ? null : toCssLength(offset.value);
      style[LAYER_CLEARANCE_PROPERTY] = clearance ?? '0px';
    }
    return style as CSSProperties;
  });

  const layerAttrs = computed<Record<string, unknown>>(() => {
    const attrs: Record<string, unknown> = {
      id,
      popover: options.lightDismiss === true ? 'auto' : 'manual',
      'data-astryx-layer-root': '',
    };
    // 官方在 anchor 定位的层上渲染该属性；软键盘 cap 在测量时读它。
    if (isAnchoredLayer.value) {
      attrs[LAYER_ANCHORED_ATTRIBUTE] = '';
    }
    return attrs;
  });

  function render(
    children: VNodeChild,
    props: LayerContextRenderProps | LayerFixedRenderProps = {},
  ): VNode {
    usesRender.value = true;
    const context = props as LayerContextRenderProps;
    const fixed = props as Partial<LayerFixedRenderProps>;
    return h(Layer, {
      ...props,
      open: isOpen.value,
      mode: mode.value,
      id,
      anchor: positionAnchor.value,
      ariaLabel: context['aria-label'] ?? context.ariaLabel,
      positioning: context.positioning ?? positioning.value,
      placement: context.placement ?? placement.value,
      alignment: context.alignment ?? alignment.value,
      offset: context.offset ?? offset.value ?? undefined,
      x: fixed.x ?? toValue(options.x),
      y: fixed.y ?? toValue(options.y),
      lightDismiss: options.lightDismiss,
      returnFocus: false,
      escapeBehavior: options.escapeBehavior,
      passesEscapeThrough: options.passesEscapeThrough,
      isEscapeInScope: options.isEscapeInScope,
      isDismissalEnabled: options.isDismissalEnabled,
      dismissOnEscape: options.dismissOnEscape,
      dismissOnOutsidePress: options.dismissOnOutsidePress === true,
      shouldDismissOutsidePress: options.shouldDismissOutsidePress,
      keepsAnchorClear: options.keepsAnchorClear,
      scrollsOnOverflow: options.scrollsOnOverflow,
      keepsMounted: mode.value === 'context' && options.lazyMount !== true,
      keepsMountAfterShow: options.keepsMountAfterShow,
      writesEntranceSide: options.writesEntranceSide,
      watchesOutsidePans: options.watchesOutsidePans,
      onPlacedAfresh: options.onPlacedAfresh,
      onPresented: (layer: HTMLElement) => {
        options.onPresented?.(layer);
        options.onShow?.();
      },
      onLayerElementChange: setLayer,
      'onUpdate:open': (open: boolean) => setOpen(open),
      onDismiss: (reason: LayerDismissReason) => {
        const doc = layerRef.value?.ownerDocument;
        if (doc && reason === 'popover') rememberDismissal(doc);
        notifyDismiss(reason);
      },
    }, {default: () => children});
  }

  return {
    ref: mode.value === 'context' ? setTrigger : undefined,
    render,
    isOpen,
    isOpenRequested,
    isOpenPending,
    retainsElement,
    show,
    hide,
    toggle,
    id,
    anchorId,
    layerRef,
    triggerRef,
    setTrigger,
    setLayer,
    layerClassName,
    layerStyle,
    layerAttrs,
    updateEntrance,
  };
}
