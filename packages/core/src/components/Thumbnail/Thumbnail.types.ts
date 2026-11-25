// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Thumbnail/Thumbnail.tsx（579 行）+ index.ts（类型部分）

/**
 * @file Thumbnail.types.ts
 * @output ThumbnailProps
 * @position Thumbnail 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {XStyle} from '../../utils';

/**
 * 官方 `ThumbnailProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 的 `className` / `style` / `aria-*` / `data-*` /
 * 其余原生事件走 Vue attrs 透传（ADR-5）。`onClick` / `onRemove` 是官方
 * 语义性回调（它们决定组件是否可交互/是否渲染删除按钮），因此保留为 props。
 */
export interface ThumbnailProps {
  'data-testid'?: string;
  /** Additional class on the thumbnail container. */
  className?: string;

  /**
   * 缩略图图片地址。
   * 加载中显示骨架屏、成功显示图片、失败显示占位图。
   */
  src?: string;

  /**
   * 图片替代文本。
   *
   * 省略时图片被显式视为装饰性（`alt=""` + `role="presentation"` +
   * `aria-hidden`，与 Avatar 一致）并从无障碍树隐藏。图片承载内容时应提供
   * `alt`；未提供时屏幕阅读器只听到 `label`（文件名），两者都缺失时回落到
   * 通用 "Thumbnail"，并触发开发期警告。
   */
  alt?: string;

  /**
   * 缩略图的无障碍标签（如文件名）。不视觉渲染——悬停时以 tooltip 展示，
   * 作为缩略图 group 的可访问名，也是删除按钮可访问名的一部分。
   */
  label?: string;

  /**
   * 删除按钮点击回调。提供时右上角出现覆盖式关闭按钮。
   */
  onRemove?: (event: MouseEvent) => void;

  /**
   * 打开灯箱/详情视图的点击回调。提供时缩略图渲染为可交互。
   */
  onClick?: (event: MouseEvent) => void;

  /**
   * 是否处于加载状态。不论 `src` 是否存在都显示骨架屏/上传遮罩；
   * 用于上传/处理中、图片 URL 还不可用的阶段。
   *
   * @default false
   */
  isLoading?: boolean;

  /**
   * 是否处于禁用状态。
   *
   * @default false
   */
  isDisabled?: boolean;

  /**
   * 删除按钮何时可见：
   * - `'hover'`：悬停时显示，键盘聚焦时也显示（保持可达）；粗指针（手机/平板）
   *   下常显。默认。
   * - `'always'`：始终显示。
   *
   * 仅在设置了 `onRemove` 时生效。
   *
   * @default 'hover'
   */
  showRemoveOn?: 'always' | 'hover';

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
