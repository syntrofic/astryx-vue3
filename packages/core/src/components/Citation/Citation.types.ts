// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Citation/Citation.tsx（CitationProps）

/** @file Citation.types.ts */
import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

export interface CitationSource {
  title?: string;
  /** 来源 URL（安全 URL 才渲染为链接）。 */
  url?: string;
  /** favicon / logo 图片地址（icon 圆形容器内的 `<img src>`）。 */
  src?: string;
  /** 来源图标：非字符串节点原样渲染；字符串按图片 URL 处理（向后兼容）。 */
  icon?: VNodeChild;
}

export interface CitationProps extends /* @vue-ignore */ BaseProps<HTMLElement> {
  /** Additional class on the citation element. */
  className?: string;
  /** Receives the native citation anchor or span. */
  elementRef?: VueRef<HTMLElement>;

  source: CitationSource;
  /** 引用序号（number 变体显示；aria-label 中使用）。 */
  number: number;
  /** 展示形态。@default 'label' */
  variant?: 'label' | 'number';
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
