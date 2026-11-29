// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MobileNav/MobileNavToggle.tsx（类型部分）

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 官方 `MobileNavToggleProps` 的 Vue 映射。 */
export interface MobileNavToggleProps {
  /** 自定义内容替代默认汉堡图标。Vue 推荐默认插槽。 */
  children?: VNodeChild;
  /**
   * 按钮的可访问名称。
   * @default catalog `@astryx.mobileNav.toggle.open`（'Open navigation'）
   */
  label?: string;
  /** 按钮测试 id。 */
  'data-testid'?: string;
  /** 点击回调（先于 toggle 执行，官方 composeEventHandlers 顺序）。 */
  onClick?: (event: MouseEvent) => void;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
