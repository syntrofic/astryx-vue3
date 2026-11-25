// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useClickableContainer.ts（容器规则子集）

/**
 * @file selectableContainer.ts
 * @output useSelectableContainer / hasInteractiveAncestor / hasTextSelection /
 *   chainEventHandlers
 * @position SelectableCard 的「嵌套交互元素不切换选中」规则（Vue 版），
 *   对应官方 `useClickableContainer` 在无 href 场景的使用方式。
 *
 * TEMP-PENDING：官方 hook 属于 hooks 目录，本批次写入范围只有组件目录，因此这里
 * 是逐条移植的组件内副本（ClickableCard 内有一份同源副本；组件目录之间禁止
 * import 私有文件）。待 Tier 0 的 `composables/useClickableContainer.ts` 合并后
 * 删除本文件并改为从共享模块导入。
 */

import {onMounted} from 'vue';
import {cancelPress} from '../../composables';

/** 标记容器为可点击（官方 effect 写入；SSR 不输出该属性）。 */
export const PRESSABLE_CONTAINER_ATTRIBUTE = 'data-pressable-container';

const PRESSABLE_ATTRIBUTE = 'data-astryx-pressable';
const PRESS_BOX_ATTRIBUTE = 'data-astryx-press-box';
const LAYER_ROOT_ATTRIBUTE = 'data-astryx-layer-root';

/** 与官方一致的交互元素清单。 */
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

/** 该元素是否按官方清单属于交互元素。 */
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
): Element | null {
  let current: Element | null = el;
  while (current != null && current !== rootEl && current !== document.body) {
    if (matchesInteractiveSelectors(current)) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * 点击目标是否属于嵌套的交互元素/浮层表面。
 *
 * Vue 差异：官方 `isLayerSurface` 用 WeakSet 注册 Tooltip/HoverCard 表面；
 * 本版本以「最近的 `data-astryx-layer-root`」近似（见 parity 文档）。
 */
export function hasInteractiveAncestor(el: Element, rootEl: Element): boolean {
  if (innermostInteractive(el, rootEl) != null) return true;
  return el.closest(`[${LAYER_ROOT_ATTRIBUTE}]`) != null;
}

/** 容器内存在文本选区时不触发容器动作。 */
export function hasTextSelection(node: Element): boolean {
  if (typeof document === 'undefined' || !('getSelection' in document)) {
    return false;
  }
  const selection = document.getSelection();
  if (selection == null || selection.isCollapsed) return false;
  return node.contains(selection.anchorNode);
}

/** 容器自己拥有的控制盒。 */
function pressBoxesIn(surface: Element): Element[] {
  return Array.from(surface.querySelectorAll(`[${PRESS_BOX_ATTRIBUTE}]`)).filter(
    box => box.closest(`[${PRESSABLE_ATTRIBUTE}]`) === surface,
  );
}

/** 按压规则：落在嵌套交互元素上的按压不激活容器。 */
export function cancelNestedPress(
  event: PointerEvent,
  container: Element | null,
  ownAction: Element | null,
): void {
  const target = event.target;
  if (
    container == null ||
    (event.pointerType !== 'touch' && pressBoxesIn(container).length === 0) ||
    !(target instanceof Element) ||
    target === event.currentTarget ||
    !hasInteractiveAncestor(target, container) ||
    ownAction?.contains(target) === true
  ) {
    return;
  }
  cancelPress(container);
}

/** 依次调用所有 handler（前者 preventDefault 不跳过后者）。 */
export function chainEventHandlers<E extends Event>(
  ...handlers: (((event: E) => void) | undefined)[]
): (event: E) => void {
  return (event: E) => {
    for (const handler of handlers) {
      handler?.(event);
    }
  };
}

export interface UseSelectableContainerOptions {
  /** 外层容器元素。 */
  getContainer: () => HTMLElement | null;
  /** 容器内主交互元素（隐藏 input）。 */
  getInteractive?: () => HTMLElement | null;
  /** 容器表面点击处理器（官方 `useClickableContainer({onClick})`）。 */
  onClick: (event: MouseEvent) => void;
  /** 是否禁用（getter）。 */
  getDisabled?: () => boolean;
}

export interface SelectableContainerResult {
  onClick: (event: MouseEvent) => void;
  onMouseUp: (event: MouseEvent) => void;
  onPointerDown: (event: PointerEvent) => void;
}

/**
 * 容器表面的点击规则：文本选区 / 嵌套交互元素上的点击不属于容器。
 * 中间键 mouseup 与按压取消同官方 hook（无 href，mouseup 只做禁用判断）。
 */
export function useSelectableContainer(
  options: UseSelectableContainerOptions,
): SelectableContainerResult {
  const {getContainer, onClick: onClickProp, getDisabled} = options;
  const getInteractive =
    options.getInteractive ?? ((): HTMLElement | null => null);
  const disabled = (): boolean => getDisabled?.() ?? false;

  onMounted(() => {
    getContainer()?.setAttribute(PRESSABLE_CONTAINER_ATTRIBUTE, 'true');
  });

  const onClick = (event: MouseEvent): void => {
    if (disabled()) return;
    const containerEl = getContainer();
    if (!containerEl) return;
    if (hasTextSelection(containerEl)) return;
    const eventTarget = event.target;
    if (!(eventTarget instanceof Element)) return;
    if (
      eventTarget !== event.currentTarget &&
      hasInteractiveAncestor(eventTarget, containerEl)
    ) {
      return;
    }
    onClickProp(event);
  };

  const onMouseUp = (_event: MouseEvent): void => {
    // 无 href：官方 hook 的 onMouseUp 只做禁用判断（无导航）。
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (disabled()) return;
    cancelNestedPress(event, getContainer(), getInteractive() ?? null);
  };

  return {onClick, onMouseUp, onPointerDown};
}
