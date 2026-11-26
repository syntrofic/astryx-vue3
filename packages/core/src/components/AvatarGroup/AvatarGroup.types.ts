// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AvatarGroup/AvatarGroup.tsx（类型部分）

/**
 * @file AvatarGroup.types.ts
 * @output AvatarGroupProps
 * @position AvatarGroup 组件公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {XStyle} from '../../utils';
import type {AvatarShape, AvatarSize} from '../Avatar';

/**
 * 官方 `AvatarGroupProps` 的 Vue 映射。
 *
 * `children`（Avatar 列表，可选一个 AvatarGroupOverflow）→ **默认插槽**。
 * `aria-*` 和原生事件走 Vue attrs 透传（`ref` 用模板 ref）。
 */
export interface AvatarGroupProps {
  className?: string;
  'data-testid'?: string;
  /**
   * 通过上下文应用到所有头像的尺寸。**组的 size 总是优先于每个子 Avatar 自己的
   * `size`（包括组使用默认值时）**，请在这里设置尺寸而不是在子元素上。
   * @default 'md'
   */
  size?: AvatarSize;

  /**
   * 通过上下文应用到所有头像的形状，覆盖每个子 Avatar 自己的 `shape`，保证组
   * 视觉统一；同时应用到 `AvatarGroupOverflow` 的 "+N" 指示器。
   * @default 'circle'
   */
  shape?: AvatarShape;

  /**
   * 布局自定义样式（官方 StyleXStyles → Vue 普通 CSS 对象/数组，ADR-5）。
   */
  xstyle?: XStyle;
}
