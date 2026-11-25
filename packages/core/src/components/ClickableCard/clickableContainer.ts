// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useClickableContainer.ts
//   （同步移植 src/utils/safeUrl.ts 的导航规则子集）

/**
 * @file clickableContainer.ts
 * @output useClickableContainer / hasInteractiveAncestor / hasTextSelection /
 *   matchesInteractiveSelectors / chainEventHandlers / disabledInteractionProps /
 *   isSafeUrl
 * @position 可点击容器的「嵌套交互元素不触发容器动作」规则（Vue 版）。
 *
 * TEMP-PENDING：官方 `useClickableContainer` / `chainEventHandlers` /
 * `disabledInteraction` / `safeUrl` 属于 hooks/utils 目录，本批次写入范围只有
 * 组件目录，因此本文件是逐条移植的组件内副本。待 Tier 0 的
 * `composables/useClickableContainer.ts` + `utils/safeUrl.ts` 合并后删除本文件并
 * 改为从共享模块导入（与 Link/safeUrl.ts 的 TEMP-PENDING 同一策略）。
 * SelectableCard 内有一份同源副本（组件目录之间禁止 import 私有文件）。
 */

import {onMounted} from 'vue';
import {cancelPress} from '../../composables';

/** 标记容器为可点击（客户端 effect 写入；SSR 不输出该属性）。 */
export const PRESSABLE_CONTAINER_ATTRIBUTE = 'data-pressable-container';

/** 官方 `PRESSABLE_ATTRIBUTE`（触摸按压表面标记）。 */
const PRESSABLE_ATTRIBUTE = 'data-astryx-pressable';
/** 官方 `pressBox.stylex.ts` 的私有标记（控制盒所在元素）。 */
const PRESS_BOX_ATTRIBUTE = 'data-astryx-press-box';
/** 官方 `layerRoot.stylex.ts` 的私有标记（浮层内容根）。 */
const LAYER_ROOT_ATTRIBUTE = 'data-astryx-layer-root';

/**
 * 与官方一致的交互元素清单：命中这些（或其子孙）的点击不冒泡到容器。
 */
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

/**
 * 从 `el` 向上（不含 `rootEl` 与 body）找最近的交互元素。
 */
export function innermostInteractive(
  el: Element,
  rootEl: Element | null,
  isInteractive: (element: Element) => boolean = matchesInteractiveSelectors,
): Element | null {
  let current: Element | null = el;
  while (current != null && current !== rootEl && current !== document.body) {
    if (isInteractive(current)) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * 点击目标是否属于嵌套的交互元素/浮层表面（属于它们，就不属于容器）。
 *
 * Vue 差异：官方 `isLayerSurface` 用 WeakSet 注册 Tooltip/HoverCard 表面；
 * 本版本以「最近的 `data-astryx-layer-root`」近似（层根同样阻止点击冒泡），
 * 见 parity 文档。
 */
export function hasInteractiveAncestor(el: Element, rootEl: Element): boolean {
  const interactive = innermostInteractive(el, rootEl);
  if (interactive != null) return true;
  return el.closest(`[${LAYER_ROOT_ATTRIBUTE}]`) != null;
}

/** 容器内存在文本选区时不触发容器动作（拖动选择文本不应导航）。 */
export function hasTextSelection(node: Element): boolean {
  if (typeof document === 'undefined' || !('getSelection' in document)) {
    return false;
  }
  const selection = document.getSelection();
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
    !(target instanceof Element) ||
    target === event.currentTarget ||
    !hasInteractiveAncestor(target, container) ||
    ownAction?.contains(target) === true
  ) {
    return;
  }
  cancelPress(container);
}

/** 依次调用所有 handler（官方 `chainEventHandlers`：前者的 preventDefault 不跳过后者）。 */
export function chainEventHandlers<E extends Event>(
  ...handlers: (((event: E) => void) | undefined)[]
): (event: E) => void {
  return (event: E) => {
    for (const handler of handlers) {
      handler?.(event);
    }
  };
}

/** 让可聚焦的 aria-disabled 控件保持惰性（官方 `disabledInteractionProps`）。 */
export function disabledInteractionProps(): {
  onClick: (event: MouseEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
} {
  return {
    onClick: event => {
      event.preventDefault();
      event.stopPropagation();
    },
    onKeyDown: event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
      }
    },
  };
}

// ---- 官方 utils/safeUrl.ts 的导航规则子集（TEMP-PENDING）----

function normalizeUrl(url: string): string {
  // eslint-disable-next-line no-control-regex -- 检查 scheme 时去掉浏览器忽略的控制字符
  return url.replace(/[\x00-\x1f\x7f]/g, '').trim();
}

function comparableUrl(normalized: string): string {
  return normalized.toLowerCase().replace(/^([a-z][a-z\d+.-]*:) +/, '$1');
}

/** 返回归一化后的导航 URL；被阻断的 scheme 返回 null。 */
export function sanitizeUrl(url: string): string | null {
  const normalized = normalizeUrl(url);
  const lower = comparableUrl(normalized);
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return null;
  }
  return normalized;
}

/** 只检查导航串是否安全，不改变交给 sink 的值。 */
export function isSafeUrl(url: string): boolean {
  return sanitizeUrl(url) !== null;
}

export interface UseClickableContainerOptions {
  /** 外层容器元素（模板 ref 解包）。 */
  getContainer: () => HTMLElement | null;
  /** 容器内主交互元素（隐藏按钮/链接）。 */
  getInteractive?: () => HTMLElement | null;
  /** 点击处理器（官方 `onClick`）。 */
  getOnClick?: () => ((event: MouseEvent) => void) | undefined;
  /** 导航地址（getter：props 变化后仍读到最新值）。 */
  getHref?: () => string | undefined;
  /** 链接 target（getter）。 */
  getTarget?: () => string | undefined;
  /** 是否禁用（getter）。 */
  getDisabled?: () => boolean;
}

export interface ClickableContainerResult {
  onClick: (event: MouseEvent) => void;
  onMouseUp: (event: MouseEvent) => void;
  onPointerDown: (event: PointerEvent) => void;
}

/**
 * 让容器元素可点击，同时保留嵌套交互元素的独立行为。
 *
 * 点击容器表面 → 调用 `onClick` / 导航；点击嵌套 button/link → 什么都不做。
 */
export function useClickableContainer(
  options: UseClickableContainerOptions,
): ClickableContainerResult {
  const {getContainer, getOnClick, getHref, getTarget, getDisabled} = options;
  const getInteractive =
    options.getInteractive ?? ((): HTMLElement | null => null);
  const disabled = (): boolean => getDisabled?.() ?? false;
  const href = (): string | undefined => getHref?.();
  const target = (): string | undefined => getTarget?.();
  const onClickProp = (): ((event: MouseEvent) => void) | undefined => getOnClick?.();

  // 标记容器为 pressable（官方在 effect 里 setAttribute；SSR 不写）。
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

    const url = href();
    const propHandler = onClickProp();
    propHandler?.(event);
    if (event.defaultPrevented) return;

    if (url != null && isSafeUrl(url)) {
      const shouldOpenNewTab =
        target() === '_blank' || event.ctrlKey || event.metaKey;
      if (shouldOpenNewTab) {
        window.open(url, '_blank', 'noopener');
      } else {
        const interactive = getInteractive();
        if (interactive) {
          // 代理给隐藏链接，让 router link 组件接管导航（同官方行为）。
          interactive.click();
        } else {
          window.location.href = url;
        }
      }
    }

    // 没有显式 handler 时把点击代理给主交互元素。
    const interactive = getInteractive();
    if (url == null && propHandler == null && interactive) {
      interactive.dispatchEvent(
        new MouseEvent('click', {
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
    }
  };

  const onMouseUp = (event: MouseEvent): void => {
    if (disabled()) return;
    const containerEl = getContainer();
    if (!containerEl) return;
    const eventTarget = event.target;
    if (!(eventTarget instanceof Element)) return;
    const isMiddleClick = event.button === 1;
    const url = href();
    if (
      isMiddleClick &&
      url != null &&
      isSafeUrl(url) &&
      (eventTarget === event.currentTarget ||
        !hasInteractiveAncestor(eventTarget, containerEl))
    ) {
      window.open(url, '_blank', 'noopener');
    }
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (disabled()) return;
    cancelNestedPress(event, getContainer(), getInteractive() ?? null);
  };

  return {onClick, onMouseUp, onPointerDown};
}
