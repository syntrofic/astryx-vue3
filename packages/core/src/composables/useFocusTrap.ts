// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useFocusTrap.ts

/**
 * @file useFocusTrap.ts
 * @output useFocusTrap / useFocusRegionContainment /
 *   useFocusTrapEscapeCompatibilitySignal / hasActiveFocusTrapEscape /
 *   collapseRadioGroups / getFocusableElements（re-export）
 * @position 焦点陷阱与 Tab 包含逻辑。Dialog / BottomSheet / Drawer / Lightbox /
 *   Popover / DropdownMenu / MobileNav / SideNav 依赖。
 *
 * 基于 WAI-ARIA dialog 模式：
 * https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 *
 * 官方语义（逐条保留）：
 * - 只包含「已经位于容器内」的焦点；不把页面别处按下的 Tab 拉进来（listbox
 *   popup、非模态 popover 打开时焦点可以合法地在外面）。
 * - 嵌套 region 中由最内层持有焦点者响应 Tab；打开的 `<dialog open>` 嵌套时为
 *   自己的焦点上下文。
 * - Ctrl+Tab / Meta+Tab 交给浏览器/系统；`defaultPrevented` 的 Tab 不拦截；
 *   命名 radio 组按浏览器 Tab 语义折叠（collapseRadioGroups）。
 * - 键盘导航导致焦点逃出容器时拉回；鼠标点击逃出不拉回（交给 light dismiss）。
 * - 容器的程序化初始焦点（容器自身或 tabindex=-1 的标题）也按文档顺序决定
 *   Tab/Shift+Tab 的边缘。
 *
 * 语义差异（Vue ↔ React / 未移植部分，登记在 docs/parity/composables.md）：
 * - 官方把 Escape 交给共享的 layer dismissal 栈（`Layer/useLayerDismissal`），
 *   trap 自身**不监听** Escape；Vue 版该栈尚未移植，因此当调用方提供
 *   `onEscape` 且 trap 激活时，trap 自己监听 document keydown 的 Escape。
 *   等 Layer 移植后应删除这段监听并改为加入共享栈（接口保持 `onEscape`）。
 *   同时保留官方的 `hasActiveFocusTrapEscape` 兼容计数。
 * - 共享 focusReturn 跟踪 opener、trigger、anchor 和移除后的焦点修复。
 *   Modal dialog 的关闭后恢复由其原生宿主处理。
 * - `isActive` 与 `onEscape` 在 Vue 版是响应式的（`MaybeRefOrGetter`），
 *   React 版通过重新渲染传递；行为等价。
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  toValue,
  watch,
  watchEffect,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {getFocusableElements} from './focusableSelector';
import {isHTMLElement} from './nodeType';
import {
  cancelLayerFocus,
  moveFocusOutOfHiddenLayer,
  prepareFocusRepairOnRemoval,
  restoreLayerFocus,
  trackLayerFocus,
  type LayerFocusRecord,
} from '../utils/focusReturn';

// 与官方一致：重新导出给需要自行走 Tab 停靠点的模块。
export {getFocusableElements};

/**
 * 当前是否有「可被 Escape 关闭」的焦点陷阱处于激活状态。
 *
 * @deprecated 官方的焦点陷阱不再拥有 Escape 协调 —— 所有覆盖层共用同一个
 *   dismissal 栈。Vue 版在 Layer 移植前保留该只读兼容信号。
 */
export function hasActiveFocusTrapEscape(): boolean {
  return escapeTraps.count > 0;
}

const escapeTraps = {count: 0};

/**
 * 为「Escape 由别处（共享栈）协调」的焦点陷阱维护已弃用的兼容信号。
 * 官方保留该内部 hook 以让 `hasActiveFocusTrapEscape` 读数准确。
 */
export function useFocusTrapEscapeCompatibilitySignal(
  isActive: MaybeRefOrGetter<boolean>,
): void {
  // 同步模块级计数；兼容信号读它。
  watchEffect(onCleanup => {
    if (!toValue(isActive)) {
      return;
    }
    escapeTraps.count += 1;
    onCleanup(() => {
      escapeTraps.count -= 1;
    });
  });
}

/** 命名原生 radio 的 name；其它元素与无名 radio（自身是 Tab 停靠点）返回 null。 */
function radioNameOf(el: Element): string | null {
  if (!el.matches('input[type="radio"][name]')) {
    return null;
  }
  return (el as HTMLInputElement).name || null;
}

/** 两个 radio 是否同一组：同 name 且同 form owner（或都无 form）。 */
function isSameRadioGroup(a: Element, b: Element): boolean {
  const name = radioNameOf(a);
  return (
    name != null &&
    name === radioNameOf(b) &&
    (a as HTMLInputElement).form === (b as HTMLInputElement).form
  );
}

/**
 * 去掉浏览器 Tab 会跳过的 radio，其余元素（以及每组保留的 radio）保持原位。
 * 命名组里浏览器只停在「已聚焦的 radio」，否则停在「已选中的 radio」；一组
 * 中没有选中项时保留全部 radio，于是向前进入落在第一个、向后进入落在最后一个。
 *
 * 导出给自行走 Tab 停靠点的菜单（DropdownMenu 的 header/footer），让它们跳过
 * radio 的方式与焦点 region 完全一致。
 */
export function collapseRadioGroups(
  elements: HTMLElement[],
  active: Element | null,
): HTMLElement[] {
  return elements.filter(el => {
    if (radioNameOf(el) == null) {
      return true;
    }
    if (active != null && isSameRadioGroup(el, active)) {
      return el === active;
    }
    return (
      (el as HTMLInputElement).checked ||
      !elements.some(
        other =>
          isSameRadioGroup(el, other) && (other as HTMLInputElement).checked,
      )
    );
  });
}

/** `a` 是否在文档顺序上位于 `b` 之前。 */
function precedes(a: Node, b: Node): boolean {
  return (
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  );
}

/** 尝试聚焦元素；成功返回 true。 */
function attemptFocus(element: HTMLElement): boolean {
  try {
    element.focus();
  } catch {
    // 某些元素可能抛错。
  }
  return element.ownerDocument.activeElement === element;
}

/**
 * 为一次 Tab 按键把焦点包到 `target`，仅在 target 真正拿到焦点时取消按键。
 * 浏览器拒绝的目标（被上层模态遮住的 inert 区域）让按键留给浏览器。
 */
function wrapFocus(event: KeyboardEvent, target: HTMLElement): void {
  if (attemptFocus(target)) {
    event.preventDefault();
  }
}

/** 聚焦容器内第一个可聚焦后代；找到并聚焦成功返回 true。 */
function focusFirstDescendant(container: HTMLElement): boolean {
  for (const element of getFocusableElements(container)) {
    if (attemptFocus(element)) {
      return true;
    }
  }
  return false;
}

/** 聚焦容器内最后一个可聚焦后代；找到并聚焦成功返回 true。 */
function focusLastDescendant(container: HTMLElement): boolean {
  const focusable = getFocusableElements(container);
  for (let i = focusable.length - 1; i >= 0; i--) {
    const element = focusable[i];
    if (element != null && attemptFocus(element)) {
      return true;
    }
  }
  return false;
}

// 所有焦点 region 共享的容器集合：持有焦点的最内层 region 响应 Tab，
// 嵌套 region 不会同时应答一次按键。
const activeRegionContainers = new Set<HTMLElement>();

function hasInnerRegionHolding(
  container: HTMLElement,
  active: Element,
): boolean {
  // region 内嵌套的、已打开的 <dialog> 是自己的焦点上下文（覆盖在 sheet 上的
  // 模态步骤）：由它应答 Tab，而不是外层。
  const dialog = active.closest('dialog[open]');
  if (dialog != null && dialog !== container && container.contains(dialog)) {
    return true;
  }
  for (const other of activeRegionContainers) {
    if (
      other !== container &&
      container.contains(other) &&
      other.contains(active)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * 焦点 region 的 Tab 包含：容器内按下的 Tab / Shift+Tab 在两端回绕；从容器外
 * 开始的 Tab 留给页面。region 嵌套时由持有焦点的最内层应答。
 *
 * `useFocusTrap` 组合本函数；Dialog / BottomSheet / Lightbox 直接调用它
 * （它们的原生生命周期已经拥有焦点进入与返回）。
 */
export function useFocusRegionContainment(
  containerRef: Readonly<Ref<HTMLElement | null>>,
  isActive: MaybeRefOrGetter<boolean>,
): void {
  const lastFocusRef = shallowRef<Element | null>(null);
  // 焦点变化是否由键盘（Tab）触发。
  let isKeyboardNavigation = false;
  const isMounted = shallowRef(false);
  let attachedDocument: Document | null = null;

  const handleFocus = (event: FocusEvent): void => {
    const container = containerRef.value;
    if (!container) {
      return;
    }
    const target = event.target as Node;
    if (container.contains(target)) {
      // 焦点在容器内：记录。
      lastFocusRef.value = target as Element;
    } else if (isKeyboardNavigation) {
      // 键盘导航逃出容器：拉回。
      const doc = container.ownerDocument;
      const focusedFirst = focusFirstDescendant(container);
      // 若回到同一元素（从首元素 Shift+Tab），改聚焦最后一个。
      if (focusedFirst && lastFocusRef.value === doc.activeElement) {
        focusLastDescendant(container);
      } else if (
        !focusedFirst &&
        isHTMLElement(lastFocusRef.value) &&
        container.contains(lastFocusRef.value)
      ) {
        // 模态面可能故意没有 tabbable 控件，初始焦点放在 tabIndex=-1 的标题或
        // 面板上：保留该程序化焦点目标，不让 Tab 逃出。
        attemptFocus(lastFocusRef.value);
      }
      lastFocusRef.value = doc.activeElement;
    }
    // 鼠标点击逃出：不拉回，交给 light dismiss。
    isKeyboardNavigation = false;
  };

  /**
   * Tab 键在边界回绕；同时记录正在发生键盘导航。
   * 这里不处理 Escape，也没有 IME guard：那属于共享 layer dismissal 栈的职责。
   */
  const handleKeyDown = (event: KeyboardEvent): void => {
    const container = containerRef.value;
    if (!container) {
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      // Ctrl+Tab / Meta+Tab 切换标签页或应用，不移动焦点。
      return;
    }
    if (event.defaultPrevented) {
      // 自己处理 Tab 的控件（编辑器缩进）保持焦点位置。
      return;
    }
    const doc = container.ownerDocument;
    const active = doc.activeElement;
    if (active == null || !container.contains(active)) {
      // trap 只包含已经在它里面的焦点，不把页面别处的 Tab 拉进来。
      return;
    }
    if (hasInnerRegionHolding(container, active)) {
      return;
    }
    // 标记键盘导航从 trap 内部开始，于是落到外面的焦点会被拉回。
    isKeyboardNavigation = true;

    const focusable = getFocusableElements(container);
    if (focusable.length === 0) {
      // 无处可去：把焦点留在当前程序化目标（如 tabIndex=-1 的 dialog 面板）。
      event.preventDefault();
      lastFocusRef.value = active;
      isKeyboardNavigation = false;
      return;
    }

    // jsdom 可能按选择器分组返回，不保证文档顺序。
    const stops = collapseRadioGroups(
      [...focusable].sort((a, b) => (precedes(a, b) ? -1 : 1)),
      active,
    );
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (first == null || last == null) {
      return;
    }

    if (doc.activeElement === container) {
      // 程序化初始焦点可能落在 trap 容器本身（没有内容控件的 dialog 面板）：
      // 移进 tabbable 循环，而不是让 Tab 逃到页面。
      wrapFocus(event, event.shiftKey ? last : first);
      return;
    }

    // 程序化焦点也可能落在非 Tab 停靠点（tabIndex=-1 的 dialog 标题）。它在
    // 文档顺序中的位置决定边缘：它之前没有 tabbable 说明 Shift+Tab 正在离开
    // region，它之后没有 tabbable 说明 Tab 正在离开。
    const isProgrammaticStop = !(focusable as Element[]).includes(active);
    if (event.shiftKey) {
      if (active === first || (isProgrammaticStop && precedes(active, first))) {
        wrapFocus(event, last);
      }
    } else if (active === last || (isProgrammaticStop && precedes(last, active))) {
      wrapFocus(event, first);
    }
  };

  const detach = (): void => {
    if (attachedDocument != null) {
      attachedDocument.removeEventListener('focus', handleFocus, true);
      attachedDocument.removeEventListener('keydown', handleKeyDown);
      attachedDocument = null;
    }
  };

  const attach = (): void => {
    detach();
    if (!isMounted.value || !toValue(isActive)) {
      return;
    }
    const container = containerRef.value;
    if (container == null) {
      return;
    }
    attachedDocument = container.ownerDocument;
    // capture 阶段拦截焦点，赶在它落定之前。
    attachedDocument.addEventListener('focus', handleFocus, true);
    attachedDocument.addEventListener('keydown', handleKeyDown);
  };

  const syncRegion = (): void => {
    const container = containerRef.value;
    if (!isMounted.value || container == null || !toValue(isActive)) {
      return;
    }
    activeRegionContainers.add(container);
  };

  onMounted(() => {
    isMounted.value = true;
    syncRegion();
    attach();
  });
  onBeforeUnmount(() => {
    isMounted.value = false;
    detach();
    const container = containerRef.value;
    if (container != null) {
      activeRegionContainers.delete(container);
    }
  });
  watch([containerRef, () => toValue(isActive)], () => {
    const container = containerRef.value;
    if (container != null && !toValue(isActive)) {
      activeRegionContainers.delete(container);
    }
    syncRegion();
    attach();
  }, {flush: 'post'});
}

/** `useFocusTrap` 的配置。 */
export interface UseFocusTrapOptions {
  /** 焦点陷阱当前是否激活。 */
  isActive: MaybeRefOrGetter<boolean>;
  tracksFocusWhile?: MaybeRefOrGetter<boolean>;
  /** Escape 按下时的回调。 */
  onEscape?: () => void;
  restoresFocus?: MaybeRefOrGetter<boolean>;
  /** Explicit opener when a caller moved focus inside before activation. */
  getRestoreTarget?: () => HTMLElement | null;
  getTrigger?: () => HTMLElement | null;
  getAnchor?: () => Element | null;
  getRestoreFallback?: () => HTMLElement | null;
  restoreFocusTo?: (element: HTMLElement) => void;
  layerId?: string | null;
}

/** `useFocusTrap` 的返回值。 */
export interface UseFocusTrapReturn<
  T extends HTMLElement = HTMLElement,
> {
  /** 挂到「应当困住焦点」的容器元素上的 ref（`:ref="containerRef"`）。 */
  containerRef: Ref<T | null>;
  /** 聚焦容器内第一个可聚焦元素。 */
  focusFirst: () => void;
  /** 立即执行焦点返回（覆盖层开始关闭、且仍持有焦点时调用）。 */
  returnFocus: () => void;
  moveFocusOut: (first?: HTMLElement | null) => void;
}

/**
 * 在容器元素内困住焦点，实现 WAI-ARIA dialog 焦点陷阱模式。
 *
 * @example
 * ```ts
 * const {containerRef, focusFirst} = useFocusTrap({
 *   isActive: () => props.isOpen,
 *   onEscape: () => emit('openChange', false),
 * });
 * onMounted(() => { if (props.isOpen) focusFirst(); });
 * // <div :ref="containerRef">…</div>
 * ```
 */
export function useFocusTrap<T extends HTMLElement = HTMLElement>(
  options: UseFocusTrapOptions,
): UseFocusTrapReturn<T> {
  const containerRef: Ref<T | null> = shallowRef<T | null>(null);
  const isMounted = shallowRef(false);

  // 与官方一致：一个表达式同时驱动共享栈注册与已弃用的兼容计数，两者不会对
  // 「本 trap 是否激活」产生分歧。没有 onEscape 的 trap 不可 dismiss。
  useFocusTrapEscapeCompatibilitySignal(
    computed(() => toValue(options.isActive) && options.onEscape != null),
  );

  // Tab / Shift+Tab 在激活期间于容器内回绕。
  useFocusRegionContainment(containerRef as Readonly<Ref<HTMLElement | null>>, options.isActive);

  const focusFirst = (): void => {
    const container = containerRef.value;
    if (container != null) {
      focusFirstDescendant(container);
    }
  };

  let focusReturnRecord: LayerFocusRecord | null = null;
  const tracksFocus = () => toValue(options.tracksFocusWhile ?? options.isActive);

  const beginFocusReturnRecord = (): void => {
    const container = containerRef.value;
    if (!container || focusReturnRecord || toValue(options.restoresFocus) === false) return;
    const ownerDocument = container.ownerDocument;
    const doc = ownerDocument.hasFocus() || typeof document === 'undefined' ? ownerDocument : document;
    focusReturnRecord = trackLayerFocus({
      getLayer: () => containerRef.value ?? container,
      opener: options.getRestoreTarget?.(),
      getTrigger: options.getTrigger,
      getAnchor: options.getAnchor,
      getRestoreFallback: options.getRestoreFallback,
      focus: options.restoreFocusTo,
      layerId: options.layerId,
      doc,
    });
  };

  const restoreFocus = (): void => {
    const record = focusReturnRecord;
    focusReturnRecord = null;
    if (!record) return;
    if (toValue(options.restoresFocus) !== false) restoreLayerFocus(record);
    else cancelLayerFocus(record);
  };

  watch(
    [containerRef, tracksFocus],
    ([container, isActive]) => {
      if (container && isActive) beginFocusReturnRecord();
      else restoreFocus();
    },
    {flush: 'post'},
  );

  // ---- Escape（临时偏差：官方由共享 layer dismissal 栈协调） ----
  let escapeDocument: Document | null = null;
  const handleEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' && event.key !== 'Esc') {
      return;
    }
    if (event.defaultPrevented || event.isComposing) {
      return;
    }
    options.onEscape?.();
  };
  const syncEscapeListener = (): void => {
    const shouldListen =
      isMounted.value &&
      toValue(options.isActive) &&
      options.onEscape != null &&
      containerRef.value != null;
    const doc = containerRef.value?.ownerDocument ?? null;
    if (!shouldListen || doc == null) {
      if (escapeDocument != null) {
        escapeDocument.removeEventListener('keydown', handleEscape);
        escapeDocument = null;
      }
      return;
    }
    if (escapeDocument === doc) {
      return;
    }
    const previous = escapeDocument;
    previous?.removeEventListener('keydown', handleEscape);
    escapeDocument = doc;
    doc.addEventListener('keydown', handleEscape);
  };

  onMounted(() => {
    isMounted.value = true;
    if (tracksFocus()) {
      // `watch(..., {immediate})` 在水合/首次渲染时容器可能尚未赋值，挂载后补记。
      if (focusReturnRecord == null) {
        beginFocusReturnRecord();
      }
    }
    syncEscapeListener();
  });
  watch([containerRef, () => toValue(options.isActive)], syncEscapeListener, {
    flush: 'post',
  });
  onBeforeUnmount(() => {
    isMounted.value = false;
    if (escapeDocument != null) {
      escapeDocument.removeEventListener('keydown', handleEscape);
      escapeDocument = null;
    }
    const record = focusReturnRecord;
    const container = containerRef.value;
    focusReturnRecord = null;
    if (!record) return;
    if (container && toValue(options.restoresFocus) !== false) {
      prepareFocusRepairOnRemoval(container)(() => {
        restoreLayerFocus(record, {warnsWhenNothingQualifies: false});
      });
      queueMicrotask(() => cancelLayerFocus(record));
    } else {
      cancelLayerFocus(record);
    }
  });

  /** 立即执行焦点返回（官方同名 API：覆盖层开始关闭且仍持有焦点时调用）。 */
  const returnFocus = (): void => {
    restoreFocus();
  };

  const moveFocusOut = (first: HTMLElement | null = null): void => {
    if (focusReturnRecord) moveFocusOutOfHiddenLayer(focusReturnRecord, [first]);
  };

  return {containerRef, focusFirst, returnFocus, moveFocusOut};
}
