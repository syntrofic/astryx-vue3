<template>
  <div ref="rootEl" v-bind="rootProps">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {ClassInput, SpacingStep} from '../../utils';
import type {GridColumns, GridProps} from './Grid.types';

/**
 * Grid — CSS Grid 布局容器（固定列 / 响应式 auto-fill、auto-fit 列）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Grid/Grid.tsx`（486 行）。
 * DOM 契约（与官方逐字符一致）：
 * - 单一根 `div`，稳定类 `astryx-grid`
 * - `data-columns`（仅 `columns` 为**数字**时输出，官方 `columnsVariant`）、
 *   `data-gap`、`data-align`、`data-justify`（非 null 时输出）
 * - `grid-template-columns` 走**内联 CSS 变量** `--astryx-grid-template-columns`
 *   + `@layer astryx-base` 类规则（ADR-4）；官方注释明确这是为了消费者的
 *   `xstyle` / `@media` 覆写仍能生效（原始内联 `grid-template-columns` 会压过类规则）。
 * - `rowHeight` 走内联 CSS 变量 `--astryx-grid-auto-rows` + 条件类规则（官方
 *   `dynamicStyles.autoRows`）。
 * - `width` / `height` / `maxWidth` / `minHeight` 是官方**显式内联样式**
 *   （数字 → px），且官方放在调用方 `style` 之后：`{...style, ...inlineStyle}`。
 *
 * 动态样式全部使用 CSS 变量 + 静态类规则（ADR-4），不用内联 `grid-template-columns`。
 */
defineOptions({name: 'Grid', inheritAttrs: false});

const props = defineProps<GridProps>();

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/** 官方 `spacingVarNames`：SpacingStep → 间距令牌变量名。 */
const spacingVarNames: Record<SpacingStep, string> = {
  0: '--spacing-0',
  0.5: '--spacing-0-5',
  1: '--spacing-1',
  1.5: '--spacing-1-5',
  2: '--spacing-2',
  3: '--spacing-3',
  4: '--spacing-4',
  5: '--spacing-5',
  6: '--spacing-6',
  8: '--spacing-8',
  10: '--spacing-10',
};

/**
 * 官方 `buildCappedTemplate`：把列**数量**上限 `max` 放到每条轨道的 **min** 上，
 * 轨道 max 保持 `1fr`，从而「存在的列」始终铺满整行（移动端单列不留死区）。
 */
function buildCappedTemplate(
  minWidth: number,
  maxCols: number,
  repeatMode: 'auto-fill' | 'auto-fit',
  gap: SpacingStep | undefined,
  columnGap: SpacingStep | undefined,
): string {
  const gapVar =
    columnGap != null
      ? spacingVarNames[columnGap]
      : gap != null
        ? spacingVarNames[gap]
        : null;

  const perColumn = gapVar
    ? `calc((100% - ${maxCols - 1} * var(${gapVar})) / ${maxCols})`
    : `calc(100% / ${maxCols})`;

  const trackMin = `min(100%, max(${minWidth}px, ${perColumn}))`;

  return `repeat(${repeatMode}, minmax(${trackMin}, 1fr))`;
}

/**
 * 官方 `grid-template-columns` 值的计算（逐分支照抄）：
 * - object → 响应式（auto-fill / auto-fit，max 上限）
 * - number > 0 → `repeat(N, 1fr)`
 * - 其它 → `1fr`
 */
const gridTemplateColumns = computed<string>(() => {
  const columns: GridColumns | undefined = props.columns;
  if (typeof columns === 'object' && columns != null) {
    const repeatMode = columns.repeat === 'fit' ? 'auto-fit' : 'auto-fill';
    if (columns.max != null && columns.max > 0) {
      return buildCappedTemplate(
        columns.minWidth,
        columns.max,
        repeatMode,
        props.gap,
        props.columnGap,
      );
    }
    return `repeat(${repeatMode}, minmax(min(100%, ${columns.minWidth}px), 1fr))`;
  }
  if (typeof columns === 'number' && columns > 0) {
    return `repeat(${columns}, 1fr)`;
  }
  return '1fr';
});

/** 官方 `themeProps('grid', {columns: columnsVariant, gap, align, justify})`。 */
const theme = computed(() =>
  themeProps('grid', {
    columns: typeof props.columns === 'number' ? props.columns : undefined,
    gap: props.gap,
    align: props.align,
    justify: props.justify,
  }),
);

/** 官方 `columnGapStyles[columnGap]`：内部类（官方不反射 data-columnGap）。 */
const columnGapClass = computed(() => {
  if (props.columnGap == null) return undefined;
  return `astryx-grid__column-gap-${String(props.columnGap).replace('.', '-')}`;
});

/** 官方 `rowGapStyles[rowGap]`：内部类（官方不反射 data-rowGap）。 */
const rowGapClass = computed(() => {
  if (props.rowGap == null) return undefined;
  return `astryx-grid__row-gap-${String(props.rowGap).replace('.', '-')}`;
});

/**
 * 动态尺寸的内联 CSS 变量（官方 `dynamicStyles`）：
 * - `templateColumns` 总是内联（默认 `1fr` 也输出一个变量，官方 SSR 实测如此）；
 * - `autoRows` 仅在 `rowHeight != null` 时输出。
 */
const dynamicStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    [cssVar('grid-template-columns')]: gridTemplateColumns.value,
  };
  if (props.rowHeight != null) {
    style[cssVar('grid-auto-rows')] = `${props.rowHeight}px`;
  }
  return style as CSSProperties;
});

/** 官方 `inlineStyle`：width/height/maxWidth/minHeight，数字 → px。 */
const sizingStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {};
  const toCss = (value: number | string) =>
    typeof value === 'number' ? `${value}px` : value;
  if (props.width != null) style.width = toCss(props.width);
  if (props.height != null) style.height = toCss(props.height);
  if (props.maxWidth != null) style.maxWidth = toCss(props.maxWidth);
  if (props.minHeight != null) style.minHeight = toCss(props.minHeight);
  return style;
});

/**
 * 根元素 props。官方顺序：
 * `{...props}`（调用方 attrs）→ `mergeProps(themeProps, stylex.props(…, xstyle), className, style)`
 * → `style = {...style, ...inlineStyle}`。即：动态变量 → xstyle → 调用方 style → 内联 sizing
 * （sizing 最后，覆盖调用方同值）。
 */
const rootProps = computed(() => {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  return {
    ...rest,
    ...themeData,
    class: cx(
      themeClass,
      props.rowHeight != null && 'astryx-grid__auto-rows',
      rowGapClass.value,
      columnGapClass.value,
      props.className,
      consumerClass as ClassInput,
    ),
    style: toStyle(
      dynamicStyle.value,
      props.xstyle,
      normalizeStyle(consumerStyle) as CSSProperties | undefined,
      sizingStyle.value,
    ),
  };
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 baseStyles.grid + dynamicStyles.templateColumns（变量间接，ADR-4）。 */
  .astryx-grid {
    display: grid;
    grid-template-columns: var(--astryx-grid-template-columns);
  }

  /* 官方 dynamicStyles.autoRows(rowHeight)：条件类 + 内联变量。 */
  .astryx-grid__auto-rows {
    grid-auto-rows: var(--astryx-grid-auto-rows);
  }

  /* 官方 gapStyles / rowGapStyles / columnGapStyles：令牌逐项照抄。
     gap 走官方反射的 data-gap 选择器（主题可覆写）；rowGap/columnGap 官方不反射
     data-*，因此用内部结构类。 */
  .astryx-grid[data-gap='0'] {
    gap: var(--spacing-0);
  }
  .astryx-grid[data-gap='0.5'] {
    gap: var(--spacing-0-5);
  }
  .astryx-grid[data-gap='1'] {
    gap: var(--spacing-1);
  }
  .astryx-grid[data-gap='1.5'] {
    gap: var(--spacing-1-5);
  }
  .astryx-grid[data-gap='2'] {
    gap: var(--spacing-2);
  }
  .astryx-grid[data-gap='3'] {
    gap: var(--spacing-3);
  }
  .astryx-grid[data-gap='4'] {
    gap: var(--spacing-4);
  }
  .astryx-grid[data-gap='5'] {
    gap: var(--spacing-5);
  }
  .astryx-grid[data-gap='6'] {
    gap: var(--spacing-6);
  }
  .astryx-grid[data-gap='8'] {
    gap: var(--spacing-8);
  }
  .astryx-grid[data-gap='10'] {
    gap: var(--spacing-10);
  }

  .astryx-grid__row-gap-0 {
    row-gap: var(--spacing-0);
  }
  .astryx-grid__row-gap-0-5 {
    row-gap: var(--spacing-0-5);
  }
  .astryx-grid__row-gap-1 {
    row-gap: var(--spacing-1);
  }
  .astryx-grid__row-gap-1-5 {
    row-gap: var(--spacing-1-5);
  }
  .astryx-grid__row-gap-2 {
    row-gap: var(--spacing-2);
  }
  .astryx-grid__row-gap-3 {
    row-gap: var(--spacing-3);
  }
  .astryx-grid__row-gap-4 {
    row-gap: var(--spacing-4);
  }
  .astryx-grid__row-gap-5 {
    row-gap: var(--spacing-5);
  }
  .astryx-grid__row-gap-6 {
    row-gap: var(--spacing-6);
  }
  .astryx-grid__row-gap-8 {
    row-gap: var(--spacing-8);
  }
  .astryx-grid__row-gap-10 {
    row-gap: var(--spacing-10);
  }

  .astryx-grid__column-gap-0 {
    column-gap: var(--spacing-0);
  }
  .astryx-grid__column-gap-0-5 {
    column-gap: var(--spacing-0-5);
  }
  .astryx-grid__column-gap-1 {
    column-gap: var(--spacing-1);
  }
  .astryx-grid__column-gap-1-5 {
    column-gap: var(--spacing-1-5);
  }
  .astryx-grid__column-gap-2 {
    column-gap: var(--spacing-2);
  }
  .astryx-grid__column-gap-3 {
    column-gap: var(--spacing-3);
  }
  .astryx-grid__column-gap-4 {
    column-gap: var(--spacing-4);
  }
  .astryx-grid__column-gap-5 {
    column-gap: var(--spacing-5);
  }
  .astryx-grid__column-gap-6 {
    column-gap: var(--spacing-6);
  }
  .astryx-grid__column-gap-8 {
    column-gap: var(--spacing-8);
  }
  .astryx-grid__column-gap-10 {
    column-gap: var(--spacing-10);
  }

  /* 官方 alignStyles / justifyStyles：枚举值走 themeProps 反射的 data-*（ADR-4）。 */
  .astryx-grid[data-align='start'] {
    align-items: start;
  }
  .astryx-grid[data-align='center'] {
    align-items: center;
  }
  .astryx-grid[data-align='end'] {
    align-items: end;
  }
  .astryx-grid[data-align='stretch'] {
    align-items: stretch;
  }

  .astryx-grid[data-justify='start'] {
    justify-items: start;
  }
  .astryx-grid[data-justify='center'] {
    justify-items: center;
  }
  .astryx-grid[data-justify='end'] {
    justify-items: end;
  }
  .astryx-grid[data-justify='stretch'] {
    justify-items: stretch;
  }
}
</style>
