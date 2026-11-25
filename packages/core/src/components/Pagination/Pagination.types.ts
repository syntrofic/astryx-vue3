// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Pagination/Pagination.tsx（类型部分）

import type {XStyle} from '../../utils';
import type {LinkComponentType} from '../Link';

/**
 * Pagination 的可扩展变体映射（官方 `PaginationVariantMap`）。
 * 主题包可通过 TypeScript 模块增强追加自定义变体。
 */
export interface PaginationVariantMap {
  pages: true;
  count: true;
  compact: true;
  dots: true;
  input: true;
  none: true;
}

/** 官方 `PaginationVariant`。 */
export type PaginationVariant = keyof PaginationVariantMap;

/** 官方 `PaginationSize`。 */
export type PaginationSize = 'sm' | 'md';

/** 官方 `PaginationProps` 的 Vue 映射（BaseProps 走 attrs 透传）。 */
export interface PaginationProps {
  'data-testid'?: string;
  /** Additional class on the pagination navigation. */
  className?: string;

  /** 当前页（受控，required）。 */
  page: number;
  /** 页码变化回调。 */
  onChange?: (page: number) => void;
  /** 页码变化后的异步动作（官方 changeAction）。 */
  changeAction?: (page: number) => void | Promise<void>;
  /** 返回某页 URL；提供时控件渲染为链接。 */
  getPageHref?: (page: number, pageSize?: number) => string;
  /** 分页链接使用的组件，覆盖 LinkProvider 的默认设置。 */
  as?: LinkComponentType;
  /** 条目总数，未提供 totalPages 时用于计算。 */
  totalItems?: number;
  /** 页数（已知页数、未知条目数时使用）。 */
  totalPages?: number;
  /** 游标分页：是否还有下一页。 */
  hasMore?: boolean;
  /** 每页条目数，默认 10。 */
  pageSize?: number;
  /** 每页条目数选项。 */
  pageSizeOptions?: number[];
  /** 每页条目数变化回调。 */
  onPageSizeChange?: (pageSize: number) => void;
  /** 视觉变体，默认 `pages`。 */
  variant?: PaginationVariant;
  /** `input` 变体里页码框前的名词，默认取 catalog `@astryx.pagination.pageLabel`（"Page"）。 */
  pageLabel?: string;
  /** 是否显示首页/末页按钮（input 默认显示；compact 需显式 true）。 */
  hasFirstLast?: boolean;
  /** 上一页/下一页每次前进的页数，默认 1。 */
  step?: number;
  /** 当前页两侧显示的页码数，默认 1。 */
  siblingCount?: number;
  /** 控件尺寸，默认 `md`。 */
  size?: PaginationSize;
  /** 是否禁用，默认 false。 */
  isDisabled?: boolean;
  /** 导航 landmark 的无障碍名称，默认 "Pagination"。 */
  label?: string;
  /** 测试 id（官方 `data-testid`）。 */
  testId?: string;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
}
