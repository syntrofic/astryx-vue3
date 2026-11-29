// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNav.tsx（类型部分）

import type {StyleValue, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';
import type {ResizableConfig, ResizableRegion} from '../Resizable';
import type {SideNavCollapsibleConfig, SideNavImperativeCollapseHandle} from './sideNavContexts';

export type {SideNavCollapsibleConfig};

/** 官方 `SideNavProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface SideNavProps {
  'data-testid'?: string;
  /** Additional classes on the navigation surface. */
  className?: string;
  /** Inline styles applied after xstyle on the navigation surface. */
  style?: StyleValue;
  /** 吸顶区头部（通常放 SideNavHeading）。Vue 推荐 `#header` 插槽。 */
  header?: VNodeChild;
  /** 吸顶区、header 之下的内容。Vue 推荐 `#topContent` 插槽。 */
  topContent?: VNodeChild;
  /** 可滚动区内容（默认插槽）。 */
  children?: VNodeChild;
  /** 吸底区内容。Vue 推荐 `#footer` 插槽。 */
  footer?: VNodeChild;
  /** 吸底区的图标行。Vue 推荐 `#footerIcons` 插槽。 */
  footerIcons?: VNodeChild;
  /**
   * 折叠配置：`true` 启用（内置折叠按钮）、对象可配置受控/默认折叠/按钮开关。
   * @default false
   */
  collapsible?: boolean | SideNavCollapsibleConfig;
  /** @deprecated Use declarative controlled collapse instead. */
  handleRef?: VueRef<SideNavImperativeCollapseHandle>;
  /**
   * 内联末端的拖拽调整大小手柄（官方 `resizable`）。
   *
   * - `true` — 默认值（初始 260px、范围 180–480px）
   * - 对象 — `ResizableConfig`（尺寸/持久化/宽度变化回调/折叠状态）
   * - `useResizable()` 的输出 — 调用方的区域拥有宽度与折叠状态
   *
   * 与 `collapsible` 同时携带折叠状态时 `resizable` 胜出（开发警告点名冲突键）。
   * @default false
   */
  resizable?: boolean | ResizableConfig | ResizableRegion;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}
