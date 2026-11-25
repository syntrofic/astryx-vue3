// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
// - src/TreeList/TreeList.tsx L198-L239（collectExpandedKeys / findInitialTabbableId）
// - src/utils/isRenderable.ts（isRenderable）

/**
 * @file treeListUtils.ts
 * @input 无（纯函数）
 * @output isRenderable / collectExpandedKeys / findInitialTabbableId
 * @position TreeList 家族内部工具；官方这些 helper 分散在 utils/hooks
 *   （写入范围只允许组件目录，故按官方源码逐条内联并注释来源）。

 */

import type {TreeListItemData} from './TreeList.types';

/**
 * 官方 `isRenderable`：null/undefined/boolean/'' 视为空，其余为可渲染内容。
 * （React 语义；Vue 插槽内容同样按此判定，保证 header/startContent/endContent 分支一致。）
 */
export function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** Recursively collect IDs of items marked as `isExpanded`.（官方 TreeList.tsx L198-L210） */
export function collectExpandedKeys(items: TreeListItemData[]): string[] {
  const keys: string[] = [];
  for (const item of items) {
    if (item.isExpanded && item.children != null && item.children.length > 0) {
      keys.push(item.id);
    }
    if (item.children != null) {
      keys.push(...collectExpandedKeys(item.children));
    }
  }
  return keys;
}

/**
 * Compute the initial roving-tabindex seed: the first selected enabled item in
 * document order, else the first enabled item, else the first item.
 * （官方 TreeList.tsx L219-L239；hook 挂载后接管 tab stop。）
 */
export function findInitialTabbableId(
  items: TreeListItemData[],
): string | undefined {
  let firstEnabled: string | undefined;
  const walk = (list: TreeListItemData[]): string | undefined => {
    for (const item of list) {
      if (item.isSelected && item.isDisabled !== true) {
        return item.id;
      }
      if (firstEnabled == null && item.isDisabled !== true) {
        firstEnabled = item.id;
      }
      if (item.children != null && item.children.length > 0) {
        const selected = walk(item.children);
        if (selected != null) {
          return selected;
        }
      }
    }
    return undefined;
  };
  return walk(items) ?? firstEnabled ?? items[0]?.id;
}

