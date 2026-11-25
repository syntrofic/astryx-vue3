// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/layerHost.ts

/**
 * @file layerHost.ts
 * @input 层的意图内联父元素
 * @output 官方 corrective portal 解析器
 * @position Layer 运行时；useLayer 用它决定层留在原位置还是挂到最近的安全宿主。
 *
 * 与官方逐条保留：不安全祖先的两类原因（HTML 解析器会把块内容搬出 <p>/<a>、
 * 交互祖先会吞掉层内交互）+ 内联格式化上下文会继承排版。
 *
 * 裁剪（登记在 docs/parity/Layer.md）：
 * - 官方会读到最近的 `<dialog>` 边界、renderer-managed root 标记
 *   （`data-astryx-layer-portal-boundary`）与 layer root 标记
 *   （`data-astryx-layer-root`）；Vue 版仍写 `data-astryx-layer-root` 标记并读它，
 *   但 renderer-managed root 由未移植的 RichText 子系统写入，这里只按 tag 判断。
 * - 官方「关闭状态下也保留 marker、hydration 后再解析」的多帧收敛逻辑未移植：
 *   Vue 版在打开时解析一次（打开期间宿主不会移动）。
 */

const UNSAFE_HOSTS = new Set([
  // 只允许 phrasing content 的容器
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'dt',
  'pre',
  'legend',
  'data',
  'dfn',
  'meter',
  'output',
  'progress',
  'option',
  'optgroup',
  // 直接子元素受限的结构容器（inert <template> marker 合法，最终 div/span 不合法）
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'colgroup',
  'ul',
  'ol',
  'menu',
  'dl',
  'select',
  'datalist',
  'picture',
  'hgroup',
  'ruby',
  'rt',
  'rp',
  // 交互容器
  'a',
  'button',
  'label',
  'summary',
  // 内联格式化上下文（会继承 font-size / text-align）
  'span',
  'em',
  'strong',
  'b',
  'i',
  'u',
  's',
  'small',
  'mark',
  'code',
  'kbd',
  'samp',
  'var',
  'sub',
  'sup',
  'abbr',
  'cite',
  'q',
  'time',
  'bdi',
  'bdo',
  'ins',
  'del',
]);

const LAYER_ROOT_ATTRIBUTE = 'data-astryx-layer-root';

/** 是否为层根（官方 `isLayerRoot`）。 */
export function isLayerRoot(element: Element): boolean {
  return element.hasAttribute(LAYER_ROOT_ATTRIBUTE);
}

export function hasLayerRootWithin(element: Element): boolean {
  return isLayerRoot(element) || element.querySelector(`[${LAYER_ROOT_ATTRIBUTE}]`) != null;
}

/**
 * 返回层的 corrective portal 目标；null 表示层留在原位置。
 *
 * 从实际渲染位置向上走（而不是从 trigger、也不是直接 body），保留两件层在
 * 原位置继承到的东西：主题（祖先上的 theme scope / 自定义属性）与 Tab 顺序。
 * 遇到最近的 `<dialog>` 停止：越过它会让层离开浏览器的模态顶层。
 */
export function resolveLayerPortalTarget(
  inlineParent: HTMLElement | null,
): HTMLElement | null {
  if (!inlineParent) {
    return null;
  }

  let outermostUnsafe: HTMLElement | null = null;
  let isLayerOwned = false;
  let node: HTMLElement | null = inlineParent;
  while (node) {
    const tagName = node.tagName.toLowerCase();
    if (tagName === 'dialog') {
      break;
    }
    if (isLayerRoot(node)) isLayerOwned = true;
    if (UNSAFE_HOSTS.has(tagName)) {
      outermostUnsafe = node;
      isLayerOwned = false;
    } else if (outermostUnsafe && !isLayerOwned && node.getAttribute('data-astryx-layer-portal-boundary') === 'external') {
      outermostUnsafe = node;
    }
    node = node.parentElement;
  }

  return outermostUnsafe?.parentElement ?? null;
}

/** 层根标记（官方 `layerRootProps`）。内部属性，不导出到包入口。 */
export const layerRootProps: Readonly<Record<string, string>> = {
  [LAYER_ROOT_ATTRIBUTE]: '',
};
