// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/TabListContext.ts

/**
 * @file TabListContext.ts
 * @input —
 * @output TabListContext + useTabListContext + 类型
 * @position TabList → Tab / TabMenu 共享 value/onChange/size/layout/pattern。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject} from 'vue';

export type TabListSize = 'sm' | 'md' | 'lg';
export type TabListLayout = 'hug' | 'fill';
/** 解析后的 ARIA 模式：nav（<nav> + aria-current）或 tabs（tablist + aria-selected）。 */
export type TabListPattern = 'nav' | 'tabs';

export interface TabListContextValue {
  value: string;
  onChange: (value: string) => void;
  size: TabListSize;
  layout: TabListLayout;
  pattern: TabListPattern;
}

export const TabListContext = createLayerScopedContext<TabListContextValue | null>(
  'TabListContext',
  1,
  null,
);

/** 官方 `useTabListContext`：不在 TabList 内时抛出。 */
export function useTabListContext(): TabListContextValue {
  const ctx = inject(TabListContext, null);
  if (ctx == null) {
    throw new Error(
      'useTabListContext must be used within TabList. ' +
        'Wrap your Tab/TabMenu in <TabList>.',
    );
  }
  return ctx;
}
