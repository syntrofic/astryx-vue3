<template>
  <div ref="rootEl" v-bind="theme" :class="[rootClasses, props.className]" :style="xstyleStyle">
    <img
      v-if="image"
      :src="image"
      :alt="imageAlt ?? ''"
      :role="imageAlt ? undefined : 'presentation'"
      :aria-hidden="imageAlt ? undefined : 'true'"
      :class="imageClass" />
    <div :class="bodyClass">
      <span :class="titleClass">{{ title }}</span>
      <span v-if="description" :class="descriptionClass">{{ description }}</span>
      <component
        :is="LinkComponent"
        v-if="linkLabel && linkHref"
        :href="linkHref"
        :class="linkClass"
        @click="handleLinkClick">
        {{ linkLabel }} <span :class="linkArrowClass">→</span>
      </component>
      <slot><RenderNode :node="children" /></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenuFeaturedCard.tsx（206 行）

/**
 * @file TopNavMegaMenuFeaturedCard.vue
 * @input title / description / image / imageAlt / linkLabel / linkHref /
 *   children
 * @output mega menu featured 槽的标准推荐卡片（可选图片 + 标题 + 描述 + CTA）
 * @position TopNav 家族 mega menu 推荐卡。
 *
 * 已登记偏差（docs/parity/TopNavMegaMenuFeaturedCard.md）：
 * - CTA 的「键盘/手指/笔选中关闭面板」已实现（pickCloses 最小输入流）；
 *   `rtlStyles.mirror` 用 `[dir="rtl"]` 选择器等价实现（官方 StyleX 原子类）。
 */
defineOptions({name: 'TopNavMegaMenuFeaturedCard', inheritAttrs: true});

import {computed, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useLinkComponent} from '../Link';
import RenderNode from './renderNode';
import {pickCloses, useTopNavMegaMenuClose} from './topNavContexts';
import type {TopNavMegaMenuFeaturedCardProps} from './TopNavMegaMenuFeaturedCard.types';

const props = defineProps<TopNavMegaMenuFeaturedCardProps>();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

const LinkComponent = useLinkComponent();
const closePanel = useTopNavMegaMenuClose();

const theme = computed(() => themeProps('top-nav-mega-menu-featured-card'));
const xstyleStyle = computed(() => toStyle(props.xstyle));
const rootClasses = computed(() => 'astryx-top-nav-mega-menu-featured-card__root');
const imageClass = 'astryx-top-nav-mega-menu-featured-card__image';
const bodyClass = 'astryx-top-nav-mega-menu-featured-card__body';
const titleClass = 'astryx-top-nav-mega-menu-featured-card__title';
const descriptionClass = 'astryx-top-nav-mega-menu-featured-card__description';
const linkClass = 'astryx-top-nav-mega-menu-featured-card__link';
const linkArrowClass = 'astryx-top-nav-mega-menu-featured-card__link-arrow';

function handleLinkClick(event?: MouseEvent): void {
  if (pickCloses((event?.currentTarget as Element | null | undefined) ?? null)) {
    closePanel.value?.();
  }
}
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: root */
  .astryx-top-nav-mega-menu-featured-card__root {
    display: flex;
    flex-direction: column;
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: image */
  .astryx-top-nav-mega-menu-featured-card__image {
    width: 100%;
    height: 140px;
    object-fit: cover;
    display: block;
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: body */
  .astryx-top-nav-mega-menu-featured-card__body {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2);
    padding: var(--spacing-4);
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: title */
  .astryx-top-nav-mega-menu-featured-card__title {
    font-size: var(--text-label-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: description */
  .astryx-top-nav-mega-menu-featured-card__description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: link */
  .astryx-top-nav-mega-menu-featured-card__link {
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-accent);
    text-decoration: none;
  }

  /* src/TopNav/TopNavMegaMenuFeaturedCard.tsx :: linkArrow（rtlStyles.mirror 等价） */
  .astryx-top-nav-mega-menu-featured-card__link-arrow {
    display: inline-block;
  }
  [dir='rtl'] .astryx-top-nav-mega-menu-featured-card__link-arrow {
    transform: scaleX(-1);
  }
}
</style>
