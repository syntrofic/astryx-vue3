// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/index.ts

/**
 * @file TabList 组件导出
 * @output 对应官方 `src/TabList/index.ts` 的导出集合：
 *   TabList / Tab / TabMenu 组件，TabListProps / TabListOverflow /
 *   TabProps / TabMenuProps / TabMenuOption，useTabListContext，
 *   TabListSize / TabListLayout / TabListPattern。
 * @position `@syntrofic/core/TabList` 子路径入口。
 */

import TabList from './TabList.vue';
import Tab from './Tab.vue';
import TabMenu from './TabMenu.vue';
// 官方这些组件从共享 utils（focusOutline）/ internal（touchHitArea）取样式，
// 不在本组件 CSS spec 内：独立 CSS 引入（同 ClickableCard 的处理方式）。
import './tab-extra.css';

export type {
  TabListProps,
  TabListOverflow,
  TabListEdge,
} from './TabList.types';
export type {TabProps} from './Tab.types';
export type {TabMenuProps, TabMenuOption} from './TabMenu.types';
export type {
  TabListSize,
  TabListLayout,
  TabListPattern,
  TabListContextValue,
} from './TabListContext';
export {useTabListContext} from './TabListContext';

export {TabList, Tab, TabMenu};
