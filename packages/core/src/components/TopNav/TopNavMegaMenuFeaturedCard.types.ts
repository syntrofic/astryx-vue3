// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenuFeaturedCard.tsx（类型部分）

import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/** 官方 `TopNavMegaMenuFeaturedCardProps`（`BaseProps<HTMLDivElement>`）。 */
export interface TopNavMegaMenuFeaturedCardProps {
  /** 卡片标题。 */
  title: string;
  /** 标题下方描述。 */
  description?: string;
  /** 卡片顶部图片 URL。 */
  image?: string;
  /**
   * 图片 alt 文本。省略时图片显式装饰（alt="" + role="presentation" + aria-hidden），
   * 与 Avatar 对无名图片的处理一致。
   */
  imageAlt?: string;
  /** CTA 链接文案。 */
  linkLabel?: string;
  /** CTA 链接 URL。 */
  linkHref?: string;
  /** 标准 body 下方追加的自定义内容。Vue 推荐默认插槽。 */
  children?: VNodeChild | Component;
  /** 普通 CSS 属性对象（ADR-5）。 */
  xstyle?: XStyle;
  className?: string;
}
