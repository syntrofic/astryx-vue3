// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Outline/useOutlineFromDOM.ts（73 行）

/**
 * @file useOutlineFromDOM.ts
 * @input 容器元素引用 + DOM 里的 h1-h6
 * @output useOutlineFromDOM —— 从容器 DOM 构建 OutlineItem[]
 * @position 官方公开 hook 的 Vue 等价物；用于「标题已在 DOM 里」的场景。
 *
 * 官方语义（保留）：
 * - 按文档顺序收集容器内 `h1,h2,h3,h4,h5,h6`，level 取 tagName 数字，
 *   label 取 `textContent.trim()`，过滤空 id / 空 label；
 * - 用 MutationObserver 监听 childList/subtree/characterData/attributes(id)，
 *   容器内容变化时重建列表；
 * - 容器引用变化时重新收集并重连 observer。
 *
 * 语义差异（Vue ↔ React）：
 * - 首次调用采集已有容器，模板引用就绪或替换后重新采集。
 * - `MutationObserver` 使用容器所属文档的实例，作用域销毁时断开。
 */

import {onMounted, onScopeDispose, ref, watch, type Ref} from 'vue';
import type {OutlineItem} from './Outline.types';

/** 官方 `collectOutlineItems`。 */
function collectOutlineItems(container: HTMLElement | null): OutlineItem[] {
  if (container == null) {
    return [];
  }

  return Array.from(container.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    .map(heading => {
      const level = Number(heading.tagName.slice(1));
      const label = heading.textContent?.trim() ?? '';
      return {
        id: heading.id,
        label,
        level,
      };
    })
    .filter(item => item.id !== '' && item.label !== '');
}

/**
 * 从 DOM 容器内的 h1-h6 构建 outline 条目。
 *
 * @param containerRef 容器元素（通常来自 `useTemplateRef`）。
 */
export function useOutlineFromDOM(
  containerRef: Readonly<Ref<HTMLElement | null>>,
): Ref<OutlineItem[]> {
  const items = ref<OutlineItem[]>(collectOutlineItems(containerRef.value));
  let observer: MutationObserver | null = null;

  function collect(): void {
    items.value = collectOutlineItems(containerRef.value);
  }

  function observe(): void {
    observer?.disconnect();
    observer = null;
    collect();
    const container = containerRef.value;
    const Observer = container?.ownerDocument.defaultView?.MutationObserver;
    if (container == null || !Observer) {
      return;
    }
    observer = new Observer(() => collect());
    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id'],
    });
  }

  onMounted(observe);

  // 容器引用变化时重新收集并重连 observer（官方 useEffect 依赖 [containerRef]）。
  watch(containerRef, observe, {flush: 'post'});

  onScopeDispose(() => {
    observer?.disconnect();
    observer = null;
  });

  return items;
}
