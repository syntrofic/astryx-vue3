// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/presentation.ts（201 行，逐函数等价）

/**
 * @file presentation.ts
 * @input 动画器报告「translate 在合成器上运行时元素绘制位置与引擎命中测试位置
 *   相差多少」，以及如何让引擎按绘制位置命中
 * @output 手势宿主在 touch-down 时读取的注册表：把触摸送到绘制处。导出
 *   registerPresentedOffset、batchPresented、presentedElements、presentedOffsetOf、
 *   resolvePresented、watchPresentedElements 与两个 resolve 写入辅助
 * @position motion foundation（DOM，无 Vue）。由 animator.ts 与 animatedLayout.ts
 *   写入，手势宿主读取；core 内部。
 *
 * iOS WebKit 会把被 Web Animations transform 在合成器上移动的元素命中测试在动画
 * 开始处（事件目标、elementFromPoint、getBoundingClientRect 整条曲线都不动），
 * 而 UIKit 的可打断动画则在绘制处可命中。这个注册表让宿主按绘制处校正。
 * 只处理平移：scale/rotate 仍按未变换盒子命中。
 *
 * 语义差异（Vue 版）：官方 `utils/sharedRealm` 的跨副本共享改为模块级 Map；
 * `utils/flatTree.parentAcrossShadow` 在本文件内实现（slot/ShadowRoot 上溯）。
 */

/** 元素绘制位置与引擎命中位置的差，CSS px。 */
export interface PresentedOffset {
  readonly x: number;
  readonly y: number;
}

/** 动画器为一个移动中的元素报告的内容。 */
export interface PresentedSource {
  /** `time`（默认现在）时的偏移，逐次读取（motion 仍在进行）。 */
  offset(time?: number): PresentedOffset;
  /** 让引擎按当前绘制位置命中（一次 style 写入），偏移从此处重新起算。 */
  resolve(): void;
}

const ZERO: PresentedOffset = {x: 0, y: 0};

const presented = {
  sources: new Map<Element, PresentedSource>(),
  watchers: new Set<() => void>(),
  batchDepth: 0,
  isChanged: false,
};
const {sources, watchers} = presented;

/** 通知所有 watcher 报告集合变化；一个抛错不阻止其它。 */
function notifyWatchers(): void {
  if (presented.batchDepth > 0) {
    presented.isChanged = true;
    return;
  }
  for (const watcher of [...watchers]) {
    try {
      watcher();
    } catch (error) {
      queueMicrotask(() => {
        throw error;
      });
    }
  }
}

/**
 * 运行 `apply`（报告/移除元素），结束时若有变化只通知一次 watcher：一次布局变化
 * 的所有移动只付一次通知。
 */
export function batchPresented(apply: () => void): void {
  presented.batchDepth += 1;
  try {
    apply();
  } finally {
    presented.batchDepth -= 1;
    if (presented.batchDepth === 0 && presented.isChanged) {
      presented.isChanged = false;
      notifyWatchers();
    }
  }
}

/** 元素开始/停止被报告时调用 `listener`；返回停止函数。 */
export function watchPresentedElements(listener: () => void): () => void {
  watchers.add(listener);
  return () => {
    watchers.delete(listener);
  };
}

/** 报告一个绘制位置与命中位置不同的元素；返回移除报告的调用。 */
export function registerPresentedOffset(
  element: Element,
  source: PresentedSource,
): () => void {
  sources.set(element, source);
  notifyWatchers();
  return () => {
    if (sources.get(element) === source) {
      sources.delete(element);
      notifyWatchers();
    }
  };
}

/** 当前被报告的元素。 */
export function presentedElements(): ReadonlyArray<Element> {
  return sources.size === 0 ? [] : [...sources.keys()];
}

/** 沿 flat tree（跨 slot 与 shadow root）向上：父节点或 shadow host。 */
function parentAcrossShadow(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot != null) {
    return node.assignedSlot;
  }
  if (node.parentNode != null) {
    return node.parentNode;
  }
  if (node instanceof ShadowRoot) {
    return node.host;
  }
  return null;
}

function isElement(node: Node): node is Element {
  return node.nodeType === 1;
}

/**
 * `element` 绘制位置与引擎命中位置的距离：它自己的偏移加上 flat tree 上移动中的
 * 祖先偏移（跨 slot / shadow root），现在或 `time`。
 */
export function presentedOffsetOf(
  element: Element,
  time?: number,
): PresentedOffset {
  if (sources.size === 0) {
    return ZERO;
  }
  let x = 0;
  let y = 0;
  for (
    let node: Node | null = element;
    node != null;
    node = parentAcrossShadow(node)
  ) {
    const source = isElement(node) ? sources.get(node) : undefined;
    if (source != null) {
      const offset = source.offset(time);
      x += offset.x;
      y += offset.y;
    }
  }
  return {x, y};
}

/** 写入后让 WebKit 重新解析移动元素 transform 的自定义属性。 */
const RESOLVE_PROPERTY = '--astryx-presented';

/** 让 iOS WebKit 重新解析 `element` 的 transform（写入一个尚不存在的新值）。 */
export function writePresentedResolve(element: ElementCSSInlineStyle): void {
  const last = Number(element.style.getPropertyValue(RESOLVE_PROPERTY)) || 0;
  element.style.setProperty(RESOLVE_PROPERTY, String(last + 1));
}

/** 移除 `element` 的 resolve 写入。 */
export function clearPresentedResolve(element: ElementCSSInlineStyle): void {
  element.style.removeProperty(RESOLVE_PROPERTY);
}

/** 让引擎按绘制位置命中每个 `elements`；下一次命中测试（elementFromPoint）落地写入。 */
export function resolvePresented(elements: Iterable<Element>): void {
  for (const element of elements) {
    sources.get(element)?.resolve();
  }
}
