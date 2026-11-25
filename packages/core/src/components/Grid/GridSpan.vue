<template>
  <div ref="rootEl" v-bind="rootProps">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import type {GridSpanProps} from './Grid.types';

/**
 * GridSpan — 控制网格项跨越多少列 / 行。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Grid/GridSpan.tsx`（108 行）。
 * DOM 契约（与官方逐字符一致）：
 * - 单一根 `div`，稳定类 `astryx-grid-span`（官方 `themeProps('grid-span')`，无 data-*）
 * - `columns` / `rows` 是官方**显式内联样式**（`grid-column: span N` / `1 / -1`、
 *   `grid-row: span N`），无法用 CSS 变量间接替代——官方 DOM 就是内联，parity:dom
 *   按 `style` 声明比对，因此这里同样内联。
 * - 内联样式顺序照抄官方 `{...style, ...inlineStyle}`：调用方 `style` 先、span 后
 *   （即 `columns`/`rows` 覆盖调用方 `style` 里的同属性）。
 */
defineOptions({name: 'GridSpan', inheritAttrs: false});

const props = defineProps<GridSpanProps>();

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/** 官方 `themeProps('grid-span')`：稳定类，无 data-*。 */
const theme = computed(() => themeProps('grid-span'));

/** 官方 `inlineStyle`：columns → grid-column；rows → grid-row。 */
const spanStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {};
  if (props.columns != null) {
    style.gridColumn = props.columns === 'full' ? '1 / -1' : `span ${props.columns}`;
  }
  if (props.rows != null) {
    style.gridRow = `span ${props.rows}`;
  }
  return style;
});

/** 根元素 props：官方 `mergeProps(themeProps, stylex.props(base, xstyle), className, style)`。 */
const rootProps = computed(() => {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass} = theme.value;
  // 无内联样式时不输出 style 属性（Vue SSR 对 `style: undefined` 会渲染 `style=""`，
  // 而官方无 style 时完全不带该属性）。
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
    spanStyle.value,
  );
  return {
    ...rest,
    class: cx(themeClass, props.className, consumerClass as ClassInput),
    // toStyle 对空对象也返回 `{}`（truthy），这里按「有声明」判定，避免 SSR 输出 `style=""`。
    ...(mergedStyle && Object.keys(mergedStyle).length > 0 ? {style: mergedStyle} : {}),
  };
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 baseStyles.span。 */
  .astryx-grid-span {
    /* 防止 grid 中溢出 */
    min-width: 0;
    /* 让跨度单元填满网格单元格并拉伸子元素 */
    display: grid;
    /* 隐式 `auto` 列会被子元素 min-content 撑宽；0 下限把内容限制在跨度内。 */
    grid-template-columns: minmax(0, 1fr);
    height: 100%;
  }
}
</style>
