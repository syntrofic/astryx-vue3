// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file resolveAnchor.ts
 * @input 模板 ref / props 收到的值（DOM 元素、组件实例、暴露对象或 null）
 * @output 真实 HTMLElement，或 null
 * @position Layer 锚点解析的共享防御工具。Vue 的模板 ref 指向组件时拿到的是
 *   **组件实例**（`instanceof HTMLElement` 为 false）；把实例直接当锚点传给
 *   Layer 会被丢弃，层退回无锚定定位（菜单/弹层落到视口默认位置，G28）。
 *
 * 官方 React 侧 `Button` 等等价组件用 `forwardRef` 把 ref 转发到 DOM 元素，
 * 因此消费方写 `ref={...}` 天然拿到元素；Vue 没有这个转发语义，消费方（以及
 * 组件的公开 `#trigger` / renderTrigger 契约）必须经本函数解析。
 *
 * 解析顺序（与全库既有局部实现一致）：
 * 1. 值本身是元素 → 直接用；
 * 2. 组件实例的 `$el`（Vue 组件实例根元素）；
 * 3. 组件 `defineExpose({el})` 约定暴露的元素 ref（本项目浮动层消费方广泛使用）。
 */

import {isElement, isHTMLElement} from '../../composables/nodeType';

/** 把模板 ref 的值解析成真实 HTMLElement。 */
export function resolveAnchor(value: unknown): HTMLElement | null {
  if (isHTMLElement(value)) {
    return value;
  }
  if (value == null || typeof value !== 'object') {
    return null;
  }
  const exposed = value as {$el?: unknown; el?: unknown};
  if (isHTMLElement(exposed.$el)) {
    return exposed.$el;
  }
  if (isHTMLElement(exposed.el)) {
    return exposed.el;
  }
  return null;
}


/** Positioning accepts an SVG root with a CSS layout box, as well as HTML. */
export function resolvePositionAnchor(value: unknown): HTMLElement | SVGSVGElement | null {
  const html = resolveAnchor(value);
  if (html) return html;
  if (!isElement(value) || value.localName !== 'svg' ||
      value.namespaceURI !== 'http://www.w3.org/2000/svg') return null;
  const parent = value.parentElement;
  return !parent || parent.namespaceURI !== value.namespaceURI || parent.localName === 'foreignObject'
    ? value as SVGSVGElement
    : null;
}
