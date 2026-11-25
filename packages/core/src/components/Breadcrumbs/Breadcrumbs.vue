<template>
  <nav :ref="setRootEl" v-bind="rootProps()">
    <ol class="astryx-breadcrumbs__list">
      <slot />
    </ol>
  </nav>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/Breadcrumbs.tsx（174 行）

/**
 * @file Breadcrumbs.vue
 * @input children → 默认插槽；separator / variant / label / xstyle / className / style
 * @output 语义化面包屑导航：`<nav aria-label>` + `<ol>`；
 *   根元素稳定类名 `.astryx-breadcrumbs` + `data-variant`；
 *   通过 provide 向 BreadcrumbItem 传递 variant / separator
 * @position 组件入口；被 index.ts 导出。
 *
 * DOM 契约（官方 SSR，逐字符）：
 * `<nav aria-label="Breadcrumb" class="astryx-breadcrumbs" data-variant="default">`
 *   → `<ol>`（仅内部类，无稳定主题类）
 * 官方每个 item 自带前导分隔符（由 `:first-child` 隐藏），因此 `<ol>` 直接放 children。
 *
 * 官方实现要点（逐条对齐）：
 * - `label ?? t('@astryx.breadcrumbs.label')`：共享 i18n（`useComponentTranslator`
 *   + `generated-english/Breadcrumbs`），无 Provider 时英文回退 `'Breadcrumb'`。
 * - `themeProps('breadcrumbs', {variant})` → class + `data-variant`（默认值也输出）。
 * - `mergeProps(themeProps, stylex.props(navStyles.root, xstyle), className, style)`
 *   之后展开 `{...rest}`：调用方 `data-*` / aria 覆盖在最后。
 * - `<ol>` 只有 `listStyles.root`（display:flex / align-items:center / flex-wrap:wrap /
 *   list-style:none / margin:0 / padding:0 / gap:var(--spacing-1)）。
 */

import {
  cloneVNode,
  computed,
  provide,
  ref,
  useAttrs,
  useSlots,
  type ComponentPublicInstance,
  type CSSProperties,
} from 'vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Breadcrumbs/Breadcrumbs.generated';
import {cx, themeProps, toStyle} from '../../utils';
import type {BreadcrumbsProps} from './Breadcrumbs.types';
import {
  BreadcrumbContextKey,
  type BreadcrumbContextValue,
} from './breadcrumbContext';

defineOptions({name: 'AstryxBreadcrumbs', inheritAttrs: false});

const props = withDefaults(defineProps<BreadcrumbsProps>(), {
  separator: '/',
  variant: 'default',
});

const attrs = useAttrs();
const slots = useSlots();


registerEnglishFallback(english);
const t = useComponentTranslator();

// 官方 `labelFromProps ?? t('@astryx.breadcrumbs.label')`。
const label = computed(() => props.label ?? t('@astryx.breadcrumbs.label'));

const theme = computed(() => themeProps('breadcrumbs', {variant: props.variant}));

/**
 * 官方 `useMemo(() => ({variant, separator}), [variant, separator])`。
 * `#separator` 插槽是官方 ReactNode separator 的 Vue 投影（同一节点在每个 item 重复渲染）。
 */
provide(
  BreadcrumbContextKey,
  computed<BreadcrumbContextValue>(() => ({
    variant: props.variant,
    separator: props.separator,
    get separatorSlot() {
      const render = slots.separator;
      return render && (() => render().map(node => cloneVNode(node)));
    },
  })),
);

// 根元素 ref（官方 ref 转发语义）。
const rootEl = ref<HTMLElement | null>(null);

function setRootEl(el: Element | ComponentPublicInstance | null): void {
  rootEl.value = el instanceof HTMLElement ? el : null;
}

function rootProps(): Record<string, unknown> {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const merged: Record<string, unknown> = {};
  // 官方 JSX 顺序：aria-label → mergeProps(themeProps, stylex, className, style) → {...rest}。
  merged['aria-label'] = label.value;
  Object.assign(merged, theme.value);
  // 官方 className / style 在 rest 之前合并（stylex.props 的 xstyle 先于 style）。
  const style = toStyle(props.xstyle, props.style, callerStyle as CSSProperties | undefined);
  if (style !== undefined) merged.style = style;
  // rest 最后展开：调用方可覆盖 aria-label / data-*（class/style 除外）。
  Object.assign(merged, rest);
  merged.class = cx(theme.value.class, props.className, callerClass as string | undefined);
  return merged;
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 Breadcrumbs.tsx stylex.create 逐条翻译
   * ========================================================================== */

  /* ---- navStyles.root ------------------------------------------------------ */
  .astryx-breadcrumbs {
    display: block;
  }

  /* ---- listStyles.root ----------------------------------------------------- */
  .astryx-breadcrumbs__list {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    list-style: none;
    margin: 0;
    padding: 0;
    gap: var(--spacing-1);
  }
}
</style>
