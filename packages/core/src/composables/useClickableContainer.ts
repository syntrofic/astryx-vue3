// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useClickableContainer.ts 的
//   「代理点击 / 嵌套按压取消」子集（同步移植 src/utils/pressFeedback.ts 的
//   cancelPress、src/privateAttributes/pressBox.stylex.ts 的 pressBoxesIn 判定）

/**
 * @file useClickableContainer.ts
 * @output PRESSABLE_CONTAINER_ATTRIBUTE / INTERACTIVE_SELECTORS /
 *   hasInteractiveAncestor / hasTextSelection / proxySurfaceClick /
 *   cancelNestedPress / chainEventHandlers
 * @position 共享 composable：Item 的委托模式（`interactiveEl`）与链接行表面点击
 *   的规则；ClickableCard / SelectableCard 的同源副本后续合并到此（不在本批次
 *   写入范围）。
 *
 * 官方 Item 用 `useClickableContainerProxy`（无 marker 版本的 hook），只取
 * `onClick` / `onPointerDown` 两个 handler：委托模式把根表面点击代理给嵌套控件，
 * List 链接行把行内边距上的点击代理给行自己的 anchor。
 *
 * 语义差异：官方 `hasInteractiveAncestor` 还通过 `isLayerSurface`（Tooltip/HoverCard
 * 表面的 WeakSet）判定；Vue 版以「最近的 `data-astryx-layer-root`」近似（与
 * ClickableCard 副本一致）。
 */

import {toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {isSafeUrl} from '../utils/safeUrl';
import {isElement} from './nodeType';
import {cancelPress} from './pressFeedback';

/** 标记容器为可点击（官方 `PRESSABLE_CONTAINER_ATTRIBUTE`，逐字符一致）。 */
export const PRESSABLE_CONTAINER_ATTRIBUTE = 'data-pressable-container';

/** 官方 `PRESSABLE_ATTRIBUTE`（触摸按压表面标记）。 */
const PRESSABLE_ATTRIBUTE = 'data-astryx-pressable';
/** 官方 `pressBox.stylex.ts` 的私有标记（控制盒所在元素）。 */
const PRESS_BOX_ATTRIBUTE = 'data-astryx-press-box';
/** 官方 `layerRoot.stylex.ts` 的私有标记（浮层内容根）。 */
const LAYER_ROOT_ATTRIBUTE = 'data-astryx-layer-root';

/** 与官方逐字符一致的交互元素清单：命中这些（或其子孙）的点击不冒泡到容器。 */
export const INTERACTIVE_SELECTORS = [
  'button',
  'a',
  'input',
  'select',
  'textarea',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  `[${PRESSABLE_CONTAINER_ATTRIBUTE}]`,
].join(',');

const NON_INTERACTIVE_SELECTORS = '[aria-readonly="true"]';

/** 该元素是否按官方清单属于交互元素（排除只读标记）。 */
export function matchesInteractiveSelectors(element: Element): boolean {
  return (
    element.matches(INTERACTIVE_SELECTORS) &&
    !element.matches(NON_INTERACTIVE_SELECTORS)
  );
}

/** 从 `el` 向上（不含 `rootEl` 与 body）找最近的交互元素。 */
export function innermostInteractive(
  el: Element,
  rootEl: Element | null,
  isInteractive: (element: Element) => boolean = matchesInteractiveSelectors,
): Element | null {
  let current: Element | null = el;
  while (current != null && current !== rootEl && current !== el.ownerDocument.body) {
    if (isInteractive(current)) return current;
    current = current.parentElement;
  }
  return null;
}

/** 点击目标是否属于嵌套的交互元素/浮层表面（属于它们，就不属于容器）。 */
export function hasInteractiveAncestor(el: Element, rootEl: Element): boolean {
  return innermostInteractive(el, rootEl, element =>
    matchesInteractiveSelectors(element) || element.hasAttribute(LAYER_ROOT_ATTRIBUTE),
  ) != null;
}

/** 容器内存在文本选区时不触发容器动作（拖动选择文本不应导航）。 */
export function hasTextSelection(node: Element): boolean {
  const selection = node.ownerDocument.getSelection?.();
  if (selection == null || selection.isCollapsed) return false;
  return node.contains(selection.anchorNode);
}

/** 容器自己拥有的控制盒（CheckboxInput / RadioListItem 标记）。 */
function pressBoxesIn(surface: Element): Element[] {
  return Array.from(surface.querySelectorAll(`[${PRESS_BOX_ATTRIBUTE}]`)).filter(
    box => box.closest(`[${PRESSABLE_ATTRIBUTE}]`) === surface,
  );
}

/**
 * 官方 `useClickableContainerProxy` 的点击主体（无 href / onClick 分支）：
 * 点击代理给容器内主交互元素，并阻止事件继续冒泡。
 *
 * 返回 true 表示已代理。官方在此前还会检查文本选区与嵌套交互元素。
 */
export function proxySurfaceClick(
  event: MouseEvent,
  container: Element | null,
  interactive: HTMLElement | null,
): boolean {
  if (container == null) return false;
  if (hasTextSelection(container)) return false;
  const target = event.target;
  if (!isElement(target)) return false;
  if (target !== event.currentTarget && hasInteractiveAncestor(target, container)) {
    return false;
  }
  if (interactive == null) return false;
  interactive.dispatchEvent(
    new (interactive.ownerDocument.defaultView?.MouseEvent ?? MouseEvent)('click', {
      bubbles: event.bubbles,
      cancelable: event.cancelable,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      button: event.button,
    }),
  );
  event.stopPropagation();
  return true;
}

/**
 * 按压规则：落在嵌套交互元素上的按压不激活容器（触摸总是；鼠标/笔仅当容器
 * 拥有控制盒时）。不属于公开 API。
 */
export function cancelNestedPress(
  event: PointerEvent,
  container: Element | null,
  ownAction: Element | null,
): void {
  const target = event.target;
  if (
    container == null ||
    (event.pointerType !== 'touch' && pressBoxesIn(container).length === 0) ||
    !isElement(target) ||
    target === event.currentTarget ||
    !hasInteractiveAncestor(target, container) ||
    ownAction?.contains(target) === true
  ) {
    return;
  }
  cancelPress(container as HTMLElement);
}

/** 依次调用所有 handler（官方 `chainEventHandlers`：前者的 preventDefault 不跳过后者）。 */
export function chainEventHandlers<E extends Event>(
  ...handlers: (((event: E) => void) | undefined)[]
): (event: E) => void {
  return (event: E) => {
    for (const handler of handlers) handler?.(event);
  };
}


export interface UseClickableContainerOptions {
  containerRef: Readonly<Ref<HTMLElement | null>>;
  interactiveRef?: Readonly<Ref<HTMLElement | null>>;
  onClick?: (event: MouseEvent) => void;
  href?: string;
  target?: string;
  disabled?: boolean;
}

export interface ClickableContainerResult {
  onClick: (event: MouseEvent) => void;
  onMouseUp: (event: MouseEvent) => void;
  onPointerDown: (event: PointerEvent) => void;
}

/** Delegate clicks from the surface while preserving nested controls. */
export function useClickableContainer(
  options: MaybeRefOrGetter<UseClickableContainerOptions>,
): ClickableContainerResult {
  watch(
    () => toValue(options).containerRef.value,
    (element, _previous, onCleanup) => {
      if (!element) return;
      const previous = element.getAttribute(PRESSABLE_CONTAINER_ATTRIBUTE);
      element.setAttribute(PRESSABLE_CONTAINER_ATTRIBUTE, 'true');
      onCleanup(() => {
        if (previous == null) element.removeAttribute(PRESSABLE_CONTAINER_ATTRIBUTE);
        else element.setAttribute(PRESSABLE_CONTAINER_ATTRIBUTE, previous);
      });
    },
    {immediate: true, flush: 'post'},
  );
  return useClickableContainerProxy(options);
}

/** The same delegated handlers for callers that paint the container marker themselves. */
export function useClickableContainerProxy(
  options: MaybeRefOrGetter<UseClickableContainerOptions>,
): ClickableContainerResult {
  function surface(event: MouseEvent, current: UseClickableContainerOptions): HTMLElement | null {
    const element = current.containerRef.value;
    const target = event.target;
    if (current.disabled || !element || !isElement(target)) return null;
    return target === event.currentTarget || !hasInteractiveAncestor(target, element) ? element : null;
  }

  return {
    onClick(event) {
      const current = toValue(options);
      const element = surface(event, current);
      if (!element || hasTextSelection(element)) return;
      current.onClick?.(event);
      if (event.defaultPrevented) return;
      const {href, target, interactiveRef} = current;
      const inner = interactiveRef?.value ?? null;
      if (href != null && isSafeUrl(href)) {
        const view = element.ownerDocument.defaultView;
        if (target === '_blank' || event.ctrlKey || event.metaKey) {
          view?.open(href, '_blank', 'noopener');
        } else if (inner) {
          inner.click();
        } else if (view) {
          view.location.href = href;
        }
      } else if (href == null && current.onClick == null) {
        proxySurfaceClick(event, element, inner);
      }
    },
    onMouseUp(event) {
      const current = toValue(options);
      const element = surface(event, current);
      if (element && event.button === 1 && current.href != null && isSafeUrl(current.href)) {
        element.ownerDocument.defaultView?.open(current.href, '_blank', 'noopener');
      }
    },
    onPointerDown(event) {
      const current = toValue(options);
      if (!current.disabled) {
        cancelNestedPress(event, current.containerRef.value, current.interactiveRef?.value ?? null);
      }
    },
  };
}
