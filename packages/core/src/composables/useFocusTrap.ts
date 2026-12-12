// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useFocusTrap.ts

/**
 * @file useFocusTrap.ts
 * @output useFocusTrap / useFocusTrapInternal / useFocusRegionContainment /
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
 * - Escape 交给共享 layer dismissal 栈（`Layer/useLayerDismissal`）：trap 自身
 *   不监听 Escape，栈把每次按键路由给最上层注册层。没有 `onEscape` 的 trap 不可
 *   dismiss、不入栈。
 * - 共享 focusReturn 跟踪 opener、trigger、anchor 和移除后的焦点修复。
 *   Modal dialog 的关闭后恢复由其原生宿主处理。
 *
 * Vue ↔ React 适配（合法映射）：
 * - `isActive` / `tracksFocusWhile` / `restoresFocus` 接受 `MaybeRefOrGetter`，
 *   React 版通过重新渲染传递最新值；行为等价。
 * - `containerRef` 是 Vue `Ref<T | null>`（模板 ref），对应 React `RefObject`。
 * - `tracksFocusWhile` / `restoresFocus` 是 Vue 侧内部扩展（Layer.vue 的
 *   `returnFocus` prop 与「打开期间跟踪、trap 只在 trapFocus 时包含」需要），
 *   仅出现在 InternalFocusTrapOptions 上，公开 `useFocusTrap` 签名与官方一致。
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
import {getFocusableElements, inTabOrder} from './focusableSelector';
import {isHTMLElement, isModalDialog} from './nodeType';
import {
  cancelLayerFocus,
  moveFocusOutOfHiddenLayer,
  prepareFocusRepairOnRemoval,
  restoreLayerFocus,
  trackLayerFocus,
  type LayerFocusRecord,
} from '../utils/focusReturn';
import {sharedState} from '../utils/sharedRealm';
import {useLayerDismissal} from '../components/Layer/useLayerDismissal';

// 与官方一致：重新导出给需要自行走 Tab 停靠点的模块。
export {getFocusableElements};

// 已挂载的 Escape-dismissible 焦点陷阱数。`hasActiveFocusTrapEscape` 早于共享
// 栈存在，必须继续只统计焦点陷阱 —— 栈现在还承载了从不困住焦点的层族
// （tooltip、hover card），把它们算进去会误报「上方有 trap」。各 Core 副本共享。
const escapeTraps = sharedState('hooks/use-focus-trap/escape-traps', 1, () => ({
  count: 0,
}));

/**
 * 当前是否有「可被 Escape 关闭」的焦点陷阱处于激活状态。
 *
 * @deprecated 官方的焦点陷阱不再拥有 Escape 协调 —— 所有覆盖层共用同一个
 *   dismissal 栈。保留该只读兼容信号。
 */
export function hasActiveFocusTrapEscape(): boolean {
  return escapeTraps.count > 0;
}

/**
 * 为「Escape 由别处（共享栈）协调」的焦点陷阱维护已弃用的兼容信号。
 * 官方保留该内部 hook 以让 `hasActiveFocusTrapEscape` 读数准确。
 */
export function useFocusTrapEscapeCompatibilitySignal(
  isActive: MaybeRefOrGetter<boolean>,
): void {
  // SSR：官方 useEffect 不在服务端运行，服务端渲染不注册。
  if (typeof window === 'undefined') {
    return;
  }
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
export function precedes(a: Node, b: Node): boolean {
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
// 嵌套 region 不会同时应答一次按键。各 Core 副本共享。
const activeRegionContainers = sharedState(
  'hooks/use-focus-trap/active-region-containers',
  1,
  () => new Set<HTMLElement>(),
);

/** Innermost active focus region holding this element. */
export function focusRegionAround(element: Element): HTMLElement | null {
  let innermost: HTMLElement | null = null;
  for (const container of activeRegionContainers) {
    if (
      container.contains(element) &&
      (innermost == null || innermost.contains(container))
    ) {
      innermost = container;
    }
  }
  return innermost;
}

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
 * 内部 API：不从 hooks 入口再导出。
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
      inTabOrder([...focusable].sort((a, b) => (precedes(a, b) ? -1 : 1))),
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
  /** Escape 按下时的回调。 */
  onEscape?: () => void;
}

/** `useFocusTrap` 的返回值。 */
export interface UseFocusTrapReturn<
  T extends HTMLElement = HTMLElement,
> {
  /** 挂到「应当困住焦点」的容器元素上的 ref（`:ref="containerRef"`）。 */
  containerRef: Ref<T | null>;
  /** 聚焦容器内第一个可聚焦元素。 */
  focusFirst: () => void;
}

/**
 * 在容器元素内困住焦点，实现 WAI-ARIA dialog 焦点陷阱模式：
 * - 监听容器所属 document 的焦点事件，逃出即拉回；
 * - Tab / Shift+Tab 两端回绕；
 * - 失活或卸载时把焦点还给激活前的元素（焦点已自行离开、或从未进入的除外），
 *   共享的 focusReturn 链负责 opener / trigger / anchor 的取舍。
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
  return useFocusTrapInternal<T>(options);
}

/**
 * 包内部选项；不从包入口再导出（对应官方 InternalFocusTrapOptions）。
 * `tracksFocusWhile` / `restoresFocus` 是 Vue 侧扩展，供 Layer 这类
 * 「打开期间要跟踪、但 trap 只在 trapFocus 时包含」的宿主使用。
 */
export interface InternalFocusTrapOptions extends UseFocusTrapOptions {
  /**
   * 失活时要恢复焦点的元素，在激活时读取。对「激活前已把焦点移进层内」的
   * 覆盖层，激活时的焦点已在内部，所以由覆盖层指定 opener。返回 null 则回退
   * 到激活时聚焦的元素。
   */
  getRestoreTarget?: () => HTMLElement | null;
  /** opener 消失时组件自己的替身，在失活时读取，排在 opener 与 trigger 之后。 */
  getRestoreFallback?: () => HTMLElement | null;
  /**
   * 替代共享移动的自定义聚焦函数，让调用方知道哪次聚焦属于归还。
   */
  restoreFocusTo?: (element: HTMLElement) => void;
  /** 覆盖层当前的 trigger，应对 opener 重新挂载。 */
  getTrigger?: () => HTMLElement | null;
  /** 覆盖层当前的 anchor（不是 trigger 时）。 */
  getAnchor?: () => Element | null;
  /** trigger 的 `aria-controls` 所指的 id。 */
  layerId?: string | null;
  /**
   * Vue 扩展：焦点跟踪（opener 记录 / 归还链）的激活条件；缺省与 `isActive`
   * 相同。Layer 用它把「打开即记录」与「trapFocus 才包含焦点」解耦。
   */
  tracksFocusWhile?: MaybeRefOrGetter<boolean>;
  /**
   * Vue 扩展：false 时既不开始记录、失活/卸载也只取消记录而不归还焦点
   * （宿主自己处理焦点恢复，或明确关闭归还）。
   */
  restoresFocus?: MaybeRefOrGetter<boolean>;
}

export interface InternalFocusTrapReturn<
  T extends HTMLElement = HTMLElement,
> extends UseFocusTrapReturn<T> {
  /**
   * 立即执行焦点返回（覆盖层开始关闭、且仍持有焦点时调用）。
   * 之后的失活清理发现记录已结束，无事可做。
   */
  returnFocus: () => void;
  /**
   * 在层保持打开的状态下把焦点移出容器：先尝试 `first` 中第一个可聚焦者，
   * 再沿焦点归还链。
   */
  moveFocusOut: (first: ReadonlyArray<Element | null>) => boolean;
}

/**
 * `useFocusTrap` 的内部形态：公开 API 委托给它，包内的覆盖层
 * （Popover 等）通过它接入焦点归还链。
 */
export function useFocusTrapInternal<T extends HTMLElement = HTMLElement>(
  options: InternalFocusTrapOptions,
): InternalFocusTrapReturn<T> {
  const containerRef: Ref<T | null> = shallowRef<T | null>(null);

  // 与官方一致：一个表达式同时驱动共享栈注册与已弃用的兼容计数，两者不会对
  // 「本 trap 是否激活」产生分歧。没有 onEscape 的 trap 不可 dismiss、不入栈，
  // 按键继续向下传给底下的层。
  const isEscapeTrap = computed(
    () => toValue(options.isActive) && options.onEscape != null,
  );

  // Tab / Shift+Tab 在激活期间于容器内回绕。
  useFocusRegionContainment(
    containerRef as Readonly<Ref<HTMLElement | null>>,
    options.isActive,
  );

  // 加入共享 layer dismissal 栈：trap 自己不监听 Escape，栈持有一份监听器并
  // 把每次按键路由给最上层（DOM 嵌套 + 深度 + 注册顺序）。
  useLayerDismissal({
    isActive: isEscapeTrap,
    onDismiss: () => {
      options.onEscape?.();
    },
    // trap 自己不渲染，无法包一层 depth provider；把容器交给栈，两个 DOM 嵌套
    // 的 trap 仍按正确次序应答。
    getContainer: () => containerRef.value,
  });

  useFocusTrapEscapeCompatibilitySignal(isEscapeTrap);

  /** 聚焦容器内第一个可聚焦元素。 */
  const focusFirst = (): void => {
    const container = containerRef.value;
    if (container != null) {
      focusFirstDescendant(container);
    }
  };

  /**
   * 共享层焦点归还（`utils/focusReturn`）。激活时记录 opener 及其替身；
   * 失活 —— 或提前的 `returnFocus` —— 归还关闭时会被遗落的焦点。覆盖层是
   * 命令式打开的（`showPopover()`），浏览器只为 opener 仍在的 auto popover
   * 恢复焦点，所以归还由 trap 拥有。从未进入容器的焦点（保持焦点在输入框的
   * listbox popup）或已自行离开的焦点不被移动。
   */
  let focusReturnRecord: LayerFocusRecord | null = null;
  // 移除修复在记录建立时就装好：观察器必须先于 DOM 拆除就位。
  let repairOnRemoval: ((repair: () => void) => void) | null = null;

  const tracksFocus = (): boolean =>
    toValue(options.tracksFocusWhile ?? options.isActive);

  const beginTracking = (): void => {
    if (focusReturnRecord != null || toValue(options.restoresFocus) === false) {
      return;
    }
    const container = containerRef.value;
    focusReturnRecord = trackLayerFocus({
      getLayer: () => containerRef.value ?? container,
      opener: options.getRestoreTarget?.() ?? null,
      getTrigger: () => options.getTrigger?.() ?? null,
      getRestoreFallback: () => options.getRestoreFallback?.() ?? null,
      getAnchor: () => options.getAnchor?.() ?? null,
      layerId: options.layerId ?? null,
      focus:
        options.restoreFocusTo == null
          ? undefined
          : element => options.restoreFocusTo?.(element),
      doc: container?.ownerDocument,
    });
    repairOnRemoval =
      container == null ? null : prepareFocusRepairOnRemoval(container);
  };

  /** 失活/卸载清理，顺序与官方 effect cleanup 一致。 */
  const endTracking = (): void => {
    const record = focusReturnRecord;
    const repair = repairOnRemoval;
    focusReturnRecord = null;
    repairOnRemoval = null;
    if (record == null || record.isDone) {
      return;
    }
    if (toValue(options.restoresFocus) === false) {
      cancelLayerFocus(record);
      return;
    }
    const container = containerRef.value;
    // 退出全程保持 modal 的 <dialog>（滑出的 scrim Drawer）把归还交给
    // dialog 自己的关闭：页面其余部分仍是 inert。
    if (container != null && isModalDialog(container)) {
      cancelLayerFocus(record);
      return;
    }
    if (container == null || container.isConnected) {
      restoreLayerFocus(record);
      cancelLayerFocus(record);
      return;
    }
    // 激活期间被移除（连同宿主或整个视图）。仍在页面上的 opener 立即接焦点；
    // 否则归还需等移除完成，避免落在同一次移除正在带走的元素上。
    if (restoreLayerFocus(record, {isOpenerOnly: true})) {
      return;
    }
    repair?.(() => {
      restoreLayerFocus(record, {warnsWhenNothingQualifies: false});
    });
    queueMicrotask(() => cancelLayerFocus(record));
  };

  watch(
    [containerRef, tracksFocus],
    ([, tracking]) => {
      if (tracking) {
        beginTracking();
      } else {
        endTracking();
      }
    },
    {flush: 'post'},
  );

  onMounted(() => {
    // `watch` 只追踪变化：挂载时就处于激活态的 trap（SSR 水合、初始打开）
    // 在这里补记，与官方 effect 的首跑对应。容器尚未就位也照记 —— 记录通过
    // getLayer 闭包在归还时再解析元素。
    if (tracksFocus()) {
      beginTracking();
    }
  });
  onBeforeUnmount(endTracking);

  /** 立即执行焦点返回；记录保留，失活清理凭 isDone 跳过。 */
  const returnFocus = (): void => {
    const record = focusReturnRecord;
    if (record != null) {
      restoreLayerFocus(record);
    }
  };

  const moveFocusOut = (first: ReadonlyArray<Element | null>): boolean => {
    const record = focusReturnRecord;
    if (record == null) {
      return false;
    }
    // 并行开发过渡：个别调用方仍按旧签名传单个元素；归一化为列表后语义相同。
    const list: ReadonlyArray<Element | null> = Array.isArray(first)
      ? first
      : ([first] as unknown as Array<Element | null>);
    return moveFocusOutOfHiddenLayer(record, list);
  };

  return {containerRef, focusFirst, returnFocus, moveFocusOut};
}
