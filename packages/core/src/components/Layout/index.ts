// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Layout 家族组件 + 共享 padding/container 声明
 * @output Layout 模块公开入口
 * @position Layout 子路径，同时提供盒模型工具与布局基础组件。
 *
 * 共享 padding 机制：`layout.css` + `padding.ts`（Stack / Center 等复用）。
 */

import './layout.css';

export {container, type ContainerComponent, type ContainerOptions, type SpacingToken} from './container.stylex';
export {overlayPaddingReset} from './padding.stylex';
export {edgeCompSlot, EDGE_COMP_ATTR} from './edgeCompensation.stylex';
export {
  stack,
  type StackOptions,
  type StackDirection,
  type StackCrossAlignment,
  type StackMainAlignment,
  type StackWrap,
  type SpacingStep,
} from '../Stack/stack.stylex';
export {stackItem, type StackItemOptions, type StackItemCrossAlignSelf, type StackItemSize} from '../Stack/stackItem.stylex';
export {Stack, HStack, VStack, StackItem} from '../Stack';
export type {StackProps, StackAlignment, HStackProps, VStackProps, StackItemProps} from '../Stack';
export {Card, type CardProps} from '../Card';
export {Section, type SectionProps, type SectionVariant} from '../Section';
export type {SizeValue} from '../../utils/types';

export {SPACING_STEPS, LAYOUT_CLASS_PREFIX, spacingStepSuffix, layoutStyleClass, paddingEdgeClass, paddingClasses, type PaddingEdge} from './padding';
export {layoutStyleKey, sanitizeStyleKey, classes, spacingKey} from './layoutStyles';

export {default as Layout} from './Layout.vue';
export type {LayoutProps, LayoutHeight} from './Layout.types';

export {default as LayoutHeader} from './LayoutHeader.vue';
export type {LayoutHeaderProps} from './LayoutHeader.types';

export {default as LayoutFooter} from './LayoutFooter.vue';
export type {LayoutFooterProps} from './LayoutFooter.types';

export {default as LayoutContent} from './LayoutContent.vue';
export type {LayoutContentProps} from './LayoutContent.types';

export {default as LayoutPanel} from './LayoutPanel.vue';
export type {LayoutPanelProps} from './LayoutPanel.types';

export {
  DEFAULT_LAYOUT_SLOTS,
  LayoutAreaContext,
  LayoutContainerContext,
  LayoutDividerContext,
  LayoutSlotsContext,
  LayoutAreaProvider,
  useLayoutArea,
  useLayoutContainer,
  useLayoutDivider,
  useLayoutSlots,
} from './contexts';
export type {
  LayoutArea,
  LayoutContainer,
  LayoutDividerContextValue,
  LayoutSlots,
} from './contexts';
