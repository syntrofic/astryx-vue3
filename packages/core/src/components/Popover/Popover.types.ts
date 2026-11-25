// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/Popover.tsx + usePopover.tsx（类型面）

/**
 * @file Popover.types.ts
 * @input 无（纯类型）
 * @output Popover / usePopover 的类型面
 * @position Popover 模块类型唯一来源。
 */

import type {ComponentPublicInstance, CSSProperties, Ref, VNode} from 'vue';
import type {LayerAlignment, LayerPlacement} from '../Layer/Layer.types';
import type {XStyle} from '../../utils';

export type {LayerAlignment, LayerPlacement};

/** 呈现表面（官方 `PopoverPresentation` / `AdaptivePresentation`）。 */
export type PopoverPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/** 弹层内容（官方 ReactNode 的 Vue 投影）。 */
export type PopoverContent = string | number | VNode | VNode[] | null | undefined;

/** 间距步进（官方 `SpacingStep`，0/0.5/1/1.5/2/3/4/5/6/8/10）。 */
export type SpacingStep = 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;

/** 渲染函数模式 / 精确定制触发器时拿到的属性（官方 `PopoverTriggerRenderProps`）。 */
export interface PopoverTriggerRenderProps {
  ref: (el: HTMLElement | null) => void;
  onClick: (event?: {detail?: number}) => void;
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
  'aria-controls': string;
}

/** Popover props（官方 `PopoverProps`；children → 默认插槽 / trigger 作用域插槽）。 */
export interface PopoverProps {
  /** 内容（官方 `content`；也可用同名插槽）。 */
  content?: PopoverContent;
  /** Vue 外部锚点；提供且无默认插槽时进入 sibling 模式。 */
  anchor?: HTMLElement | null;
  /** 外部锚点引用。Vue 模板引用解析为实际的 DOM 元素。 */
  anchorRef?: HTMLElement | ComponentPublicInstance | Readonly<Ref<unknown>> | {readonly current: unknown} | null;
  /** 放置方位。 @default 'below' */
  placement?: LayerPlacement;
  /** 沿放置轴对齐。 @default 'start' */
  alignment?: LayerAlignment;
  /** 受控打开状态；undefined = 非受控。 */
  isOpen?: boolean;
  /** Requests visibility changes through the same path as the open-change event. */
  onOpenChange?: (isOpen: boolean) => void;
  /** 是否启用。 @default true */
  isEnabled?: boolean;
  /** 宽度：数字 = px，字符串 = CSS 宽度；默认按触发器宽度并受视口约束。 */
  width?: number | string;
  /** 表面内边距（spacing 步进）。 @default 3 */
  padding?: SpacingStep;
  /** 对话框可访问名称。 */
  label?: string;
  /** 弹层内容容器的 ARIA role。 @default 'dialog' */
  role?: 'dialog' | 'none';
  /** dialog 是否模态（aria-modal）。 @default true */
  isModal?: boolean;
  /** 是否包含隐藏的兜底关闭按钮（键盘 Tab 越过后出现）。 @default true */
  hasCloseButton?: boolean;
  /** 兜底关闭按钮文案。 @default t('@astryx.popover.close') = 'Close popover' */
  closeButtonLabel?: string;
  /** 打开时是否把焦点移入内容。 @default true */
  hasAutoFocus?: boolean;
  /** 外部点击是否关闭。 @default true */
  hasLightDismiss?: boolean;
  /** Escape 是否关闭。 @default true */
  hasEscapeDismiss?: boolean;
  /** 呈现表面。 @default 'popover' */
  presentation?: PopoverPresentation;
  /** 普通 CSS 属性对象 / 数组，合并进弹层表面内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class（合并到弹层表面）。 */
  className?: string;
  /** 弹层表面内联样式。 */
  style?: CSSProperties;
  /** 测试 id。 */
  'data-testid'?: string;
}
