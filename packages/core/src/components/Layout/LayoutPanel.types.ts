// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/LayoutPanel.tsx（类型部分）

/**
 * @file LayoutPanel.types.ts
 * @output LayoutPanelProps
 * @position LayoutPanel 的公共类型，与官方 `.d.ts` 对齐。
 */

/** HTML ARIA role（官方 `React.AriaRole`；Vue 无对应导出，用 string 收窄到官方常用值）。 */
type AriaRole = string;
import type {VNodeChild} from 'vue';
import type {SizeValue, SpacingStep, XStyle} from '../../utils';
import type {ResizableProps, ResizableRegion} from '../Resizable';

export type {SizeValue};

/** 官方 `LayoutPanelProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface LayoutPanelProps {
  /** Additional class on the panel. */
  className?: string;

  /** 面板内容（默认插槽）。 */
  children?: VNodeChild;
  /** 是否画主题分隔线（start 面板画 end 边，end 面板画 start 边）。 */
  hasDivider?: boolean;
  /** 四边内边距（spacing step），替换自动 inset 与共享 gap；`0` = 全出血。 */
  padding?: SpacingStep;
  /** 是否允许面板滚动；默认 true。 */
  isScrollable?: boolean;
  /** landmark 的无障碍名称（滚动区域也用它命名）。 */
  label?: string;
  /** ARIA landmark 角色（顶层布局用 `navigation` / `complementary`）。 */
  role?: AriaRole;
  /** 面板宽度；数字按 px，字符串原样。 */
  width?: SizeValue;
  /**
   * 官方 `useResizable()` 的返回值或其 `props`，由 hook 驱动宽度；提供时
   * `width` 被忽略。相邻应放一个 `ResizeHandle`。折叠时面板先移焦点、随后
   * 变为 `inert` 且对辅助技术隐藏（见官方 LayoutPanel 的 focus-leaving 序列）。
   */
  resizable?: ResizableRegion | ResizableProps;
  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
}
