// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/layoutViewport.ts

/**
 * @file layoutViewport.ts
 * @input 一个 window：innerHeight / innerWidth、visualViewport 的 width / scale，
 *   以及 document 根盒
 * @output layoutViewportHeight（布局视口的 CSS px 高度，减去经典横向滚动条）
 *   与 __resetLayoutViewportForTest
 * @position composables 内部的共享测量；键盘模块（keyboardHeight）与
 *   BottomSheet 的键盘遮挡读数共用。官方位置是 `utils/layoutViewport.ts`，
 *   因写入范围限制放在 composables；对外行为逐行一致。
 *
 * 为什么不能直接用 `innerHeight`：WebKit 在捏合缩放时把 innerHeight/innerWidth
 * 报成「缩放后的视觉视口 px」，而元素 rect 与 visualViewport.height * scale
 * 始终是布局 px。用 `innerWidth` 与 visualViewport.width 的接近程度判断当前
 * 单位，再换算回布局 px（官方注释见原文件）。
 */

/**
 * 布局视口的 CSS px 高度，单位与元素 rect 一致。
 *
 * @example
 * ```ts
 * const viewport = layoutViewportHeight(window);
 * ```
 */
export function layoutViewportHeight(win: Window): number {
  const viewport = win.visualViewport;
  const width = viewport?.width ?? 0;
  if (viewport == null || !(width > 0)) {
    return win.innerHeight - horizontalScrollbarHeight(win);
  }
  const scale = viewport.scale;
  // `innerWidth` 的单位：在缩放生效的引擎里等于 visualViewport.width，否则等于
  // width * scale。`innerWidth` 是整数、width 是小数，两者都不会精确相等，取更近
  // 的一侧即可，无需容差。scale 为 1 时两种宽度相同，直接用 innerHeight。
  const fromVisual = Math.abs(win.innerWidth - width);
  const fromLayout = Math.abs(win.innerWidth - width * scale);
  const height = fromVisual < fromLayout ? win.innerHeight * scale : win.innerHeight;
  return height - horizontalScrollbarHeight(win);
}

/**
 * document 的经典横向滚动条占用的 CSS px。它计入 `innerHeight`、但不计入
 * visualViewport 的高度。仅在页面比窗口宽、且滚动条占位时 > 0；移动端覆盖式
 * 滚动条恒为 0，因此隐藏工具栏带来的额外高度不会被误当成滚动条。
 */
function horizontalScrollbarHeight(win: Window): number {
  const root = win.document.documentElement;
  const gap = win.innerHeight - root.clientHeight;
  if (!(gap > 0) || root.scrollWidth <= root.clientWidth) {
    return 0;
  }
  return Math.min(gap, scrollbarThickness(win.document));
}

// 每个 document 与 devicePixelRatio 组合只测量一次：测量会写探针并强制布局。
let thicknesses = new WeakMap<
  Document,
  {devicePixelRatio: number; thickness: number}
>();

/** 滚动框实际占用的宽度：覆盖式滚动条为 0。 */
function scrollbarThickness(doc: Document): number {
  const devicePixelRatio = doc.defaultView?.devicePixelRatio ?? 1;
  const known = thicknesses.get(doc);
  if (known != null && known.devicePixelRatio === devicePixelRatio) {
    return known.thickness;
  }
  const thickness = measureScrollbarThickness(doc);
  thicknesses.set(doc, {devicePixelRatio, thickness});
  return thickness;
}

function measureScrollbarThickness(doc: Document): number {
  const probe = doc.createElement('div');
  probe.style.position = 'absolute';
  probe.style.top = '-200px';
  probe.style.width = '100px';
  probe.style.height = '100px';
  probe.style.overflow = 'scroll';
  probe.style.visibility = 'hidden';
  (doc.body ?? doc.documentElement).append(probe);
  const thickness = probe.offsetHeight - probe.clientHeight;
  probe.remove();
  return thickness;
}

/** 清空已测量的滚动条宽度。仅测试用。 */
export function __resetLayoutViewportForTest(): void {
  thicknesses = new WeakMap();
}
