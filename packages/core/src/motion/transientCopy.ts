// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/transientCopy.ts（368 行，逐函数等价）

/**
 * @file transientCopy.ts
 * @input DOM
 * @output `isCopyable`、`inertCopy`、`restoreScrollOffsets`、`keepInherited`、
 *   `placeOver`、`visiblePartCopy`、`wrapText`：Core 如何制作、布局并淡出一份
 *   旧内容的瞬态副本（基于 inertClone.ts 的克隆）
 * @position motion foundation（DOM，无 Vue）；swap 的副本机制（spec:AST-105 FR8）
 *   与 Layer 的离场副本共用。
 *
 * 副本不参与页面：inert、对辅助技术隐藏、无 id/test id、不加入表单或 radio 组、
 * 不加载 frame/media；布局它不改变任何祖先位置，缩放的宿主按旧尺寸绘制。克隆会
 * 重新开始每个 CSS 动画、不跑 transition（除 `@starting-style`），副本按原状态
 * 续跑。放在元素祖先之外的宿主时，保留与原处不同的继承属性与自定义属性。
 */

import {
  carryAnimations,
  saveAnimations,
  type SavedAnimations,
} from './carryAnimations';
import {inertClone} from './inertClone';

/** 超过这么多元素就不复制旧内容：新内容直接入场。 */
const MAX_COPIED_ELEMENTS = 1500;

/** `element` 是否小到可以复制。 */
export function isCopyable(element: Element): boolean {
  return element.getElementsByTagName('*').length <= MAX_COPIED_ELEMENTS;
}

/** 副本放到祖先之外时携带的继承属性。 */
const INHERITED_PROPERTIES = [
  'color',
  'color-scheme',
  'cursor',
  'direction',
  'font-family',
  'font-feature-settings',
  'font-size',
  'font-stretch',
  'font-style',
  'font-variant',
  'font-variation-settings',
  'font-weight',
  'hyphens',
  'letter-spacing',
  'line-height',
  'list-style-type',
  'overflow-wrap',
  'tab-size',
  'text-align',
  'text-indent',
  'text-shadow',
  'text-transform',
  'visibility',
  'white-space',
  'word-break',
  'word-spacing',
  'writing-mode',
];

/** 每份副本制作时从其元素读到的继承值。 */
const inheritedValues = new WeakMap<Element, Map<string, string>>();

/** computed line-height 相对 font-size 的倍数，`normal` 为 null。 */
function lineHeightFactor(style: CSSStyleDeclaration): number | null {
  const lineHeight = parseFloat(style.getPropertyValue('line-height'));
  const fontSize = parseFloat(style.getPropertyValue('font-size'));
  return Number.isFinite(lineHeight) && fontSize > 0
    ? Math.round((lineHeight / fontSize) * 1000) / 1000
    : null;
}

/** 元素的继承属性与自定义属性（按 computed 值）。 */
function readInherited(element: Element): Map<string, string> {
  const values = new Map<string, string>();
  const style = getComputedStyle(element);
  for (const name of INHERITED_PROPERTIES) {
    values.set(name, style.getPropertyValue(name));
  }
  // 无单位 line-height 继承为倍数，但 computed style 报像素。typed style map
  // 能区分倍数与长度；没有它时用像素/字号作为倍数。
  if (typeof element.computedStyleMap === 'function') {
    const lineHeight = element.computedStyleMap().get('line-height');
    if (
      lineHeight != null &&
      'unit' in lineHeight &&
      lineHeight.unit === 'number' &&
      'value' in lineHeight
    ) {
      values.set('line-height', String(lineHeight.value));
    }
  } else {
    const factor = lineHeightFactor(style);
    if (factor != null) {
      values.set('line-height', String(factor));
    }
  }
  for (let index = 0; index < style.length; index++) {
    const name = style[index];
    if (name != null && name.startsWith('--')) {
      values.set(name, style.getPropertyValue(name));
    }
  }
  return values;
}

/** 副本布局后要恢复的滚动位置（克隆不带）。 */
const scrollOffsets = new WeakMap<
  HTMLElement,
  ReadonlyArray<readonly [Element, number, number]>
>();

/** 副本元素的 CSS 动画/transition 与子树元素到副本的映射（布局后 `placeOver` 续跑）。 */
const carriedMotion = new WeakMap<
  HTMLElement,
  {saved: SavedAnimations; copyOf: ReadonlyMap<Element, Element>}
>();

/**
 * 不参与页面的副本（见文件头）；滚动后代保留偏移，CSS 动画/transition 在布局后
 * 从原处续跑。
 */
export function inertCopy(element: HTMLElement): HTMLElement | null {
  const copy = inertClone(element);
  if (copy == null) {
    return null;
  }
  const sourceNodes = [element, ...element.querySelectorAll('*')];
  const copyNodes = [copy, ...copy.querySelectorAll('*')];
  const offsets: [Element, number, number][] = [];
  sourceNodes.forEach((source, index) => {
    const target = copyNodes[index];
    if (
      target != null &&
      (source.scrollTop !== 0 || source.scrollLeft !== 0)
    ) {
      offsets.push([target, source.scrollTop, source.scrollLeft]);
    }
  });
  scrollOffsets.set(copy, offsets);
  inheritedValues.set(copy, readInherited(element));
  carriedMotion.set(copy, {
    saved: saveAnimations(element),
    copyOf: new Map(
      sourceNodes.flatMap((node, index) => {
        const target = copyNodes[index];
        return target == null ? [] : [[node, target] as const];
      }),
    ),
  });
  return copy;
}

/** 把副本的滚动后代与副本放到 `inertCopy` 时元素所在的位置（立即滚动）。 */
export function restoreScrollOffsets(copy: HTMLElement): void {
  for (const [node, top, left] of scrollOffsets.get(copy) ?? []) {
    if (typeof (node as HTMLElement).scrollTo === 'function') {
      (node as HTMLElement).scrollTo({top, left, behavior: 'instant'});
    } else {
      (node as HTMLElement).scrollTop = top;
      (node as HTMLElement).scrollLeft = left;
    }
  }
}

/** 在新宿主 `host` 传的值不同处，把副本在原处继承到的值写上去。 */
export function keepInherited(copy: HTMLElement, host: Element): void {
  const hostStyle = getComputedStyle(host);
  for (const [name, value] of inheritedValues.get(copy) ?? []) {
    if (
      value !== '' &&
      (name === 'line-height' || hostStyle.getPropertyValue(name) !== value)
    ) {
      copy.style.setProperty(name, value);
    }
  }
}

/**
 * 把 `element` 绝对定位地铺在 `rect`（视口坐标）上，作为 `host` 的子节点
 * （`beforeNode` 之前，否则最后），不改变任何祖先的位置。之后恢复滚动后代偏移，
 * 并在副本上续跑元素原有的 CSS 动画/transition。
 */
export function placeOver(
  element: HTMLElement,
  host: Element,
  rect: DOMRect,
  beforeNode: Node | null = null,
): {x: number; y: number} {
  Object.assign(element.style, {
    position: 'absolute',
    boxSizing: 'border-box',
    margin: '0px',
    left: '0px',
    top: '0px',
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  host.insertBefore(element, beforeNode);
  keepInherited(element, host);
  // rect 是视口像素，副本样式在宿主自己的尺度里：origin 与宿主 scale。
  const origin = element.getBoundingClientRect();
  const layoutWidth =
    Math.abs(element.offsetWidth - rect.width) < 1
      ? rect.width
      : element.offsetWidth;
  const layoutHeight =
    Math.abs(element.offsetHeight - rect.height) < 1
      ? rect.height
      : element.offsetHeight;
  const scaleX =
    origin.width > 0 && layoutWidth > 0 ? origin.width / layoutWidth : 1;
  const scaleY =
    origin.height > 0 && layoutHeight > 0 ? origin.height / layoutHeight : 1;
  element.style.width = `${rect.width / scaleX}px`;
  element.style.height = `${rect.height / scaleY}px`;
  element.style.left = `${(rect.left - origin.left) / scaleX}px`;
  element.style.top = `${(rect.top - origin.top) / scaleY}px`;
  restoreScrollOffsets(element);
  const carried = carriedMotion.get(element);
  if (carried != null) {
    carriedMotion.delete(element);
    carryAnimations(
      carried.saved,
      element,
      node => carried.copyOf.get(node) ?? null,
    );
  }
  return {x: scaleX, y: scaleY};
}

/** `element` 可见部分作为副本：内容按原滚动位置放进可见部分大小的 holder，并给出它当初显示的位置。 */
export function visiblePartCopy(element: HTMLElement): {
  copy: HTMLElement;
  rect: DOMRect;
} | null {
  const content = inertCopy(element);
  if (content == null) {
    return null;
  }
  content.removeAttribute('role');
  content.removeAttribute('tabindex');
  Object.assign(content.style, {
    position: 'absolute',
    top: `${-element.scrollTop}px`,
    left: `${-element.scrollLeft}px`,
    boxSizing: 'border-box',
    width: `${element.clientWidth}px`,
    height: 'auto',
    padding: getComputedStyle(element).padding,
    borderWidth: '0px',
    margin: '0px',
    overflow: 'visible',
    translate: 'none',
  });
  const holder = element.ownerDocument.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.setAttribute('inert', '');
  Object.assign(holder.style, {overflow: 'hidden', pointerEvents: 'none'});
  holder.appendChild(content);
  scrollOffsets.set(
    holder,
    (scrollOffsets.get(content) ?? []).filter(([node]) => node !== content),
  );
  const values = inheritedValues.get(content);
  if (values != null) {
    inheritedValues.set(holder, values);
  }
  const carried = carriedMotion.get(content);
  if (carried != null) {
    carriedMotion.set(holder, carried);
    carriedMotion.delete(content);
  }
  const box = element.getBoundingClientRect();
  return {
    copy: holder,
    rect: DOMRect.fromRect({
      x: box.left + element.clientLeft,
      y: box.top + element.clientTop,
      width: element.clientWidth,
      height: element.clientHeight,
    }),
  };
}

const SVG = 'http://www.w3.org/2000/svg';

/**
 * 让副本的文字能淡出的元素：每段 HTML 文本包进自己的 span，SVG `text` 元素保持
 * 原样（span 在 SVG 里不渲染）。
 */
export function wrapText(copy: HTMLElement): Element[] {
  const walker = copy.ownerDocument.createTreeWalker(copy, 4);
  const texts: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.textContent?.trim()) {
      texts.push(node as Text);
    }
  }
  const faded = new Set<Element>();
  for (const text of texts) {
    const parent = text.parentElement;
    // 不以文本渲染的文本（样式表、脚本、textarea 默认值、title）原地不动。
    if (parent?.closest('style, script, textarea, title, noscript') != null) {
      continue;
    }
    if (parent?.namespaceURI === SVG) {
      const svgText = parent.closest('text');
      if (svgText != null) {
        faded.add(svgText);
      }
      continue;
    }
    const span = copy.ownerDocument.createElement('span');
    text.replaceWith(span);
    span.appendChild(text);
    faded.add(span);
  }
  return [...faded];
}
