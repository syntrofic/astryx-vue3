// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MobileNav/MobileNav.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * 官方 `MobileNavProps`（`Omit<BaseProps, 'title'>`）的 Vue 映射。
 * BaseProps 上的 attrs 走透传（`inheritAttrs: false` 时显式绑定）。
 */
export interface MobileNavProps {
  /** Additional classes on the navigation surface. */
  className?: string;
  xstyle?: XStyle;
  /**
   * 抽屉是否打开。在 AppShell 内由上下文管理；独立使用时可由该 prop 控制。
   */
  isOpen?: boolean;
  /**
   * 可见性变化回调。关闭原因（backdrop / Escape / 关闭按钮）都回调 false。
   * 在 AppShell 内由上下文管理。
   */
  onOpenChange?: (isOpen: boolean) => void;
  /** 抽屉头部内容：字符串渲染为标题，其它节点原样渲染。Vue 推荐 `#header` 插槽。 */
  header?: VNodeChild | Component;
  /**
   * 抽屉宽度（px）。
   * @default 320
   */
  width?: number;
  /**
   * 抽屉滑入的方向：`start` / `end` / `auto`（按 trigger 在视口内的位置决定）。
   * @default 'auto'
   */
  side?: 'start' | 'end' | 'auto';
  /** 抽屉的可访问名称；缺省取 header 字符串，再退到 catalog `@astryx.mobileNav.navigation`（'Navigation'）。 */
  label?: string;
  /** 测试 id。 */
  'data-testid'?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}

/** 抽屉宽度上限：视口的 85%（窄屏上留一条页面可见，作为关闭点击目标）。 */
export const MOBILE_NAV_MAX_WIDTH = '85vw';
