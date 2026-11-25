<template>
  <component :is="as" ref="rootEl" v-bind="rootProps()">
    <slot />
  </component>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {paddingClasses} from '../Layout/padding';
import type {StackAlignment, StackCrossAlignment, StackMainAlignment, StackProps} from './Stack.types';

/**
 * Stack — 单轴 flex 容器（`direction` 决定水平/垂直）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Stack/Stack.tsx` + `stack.stylex.ts`。
 * DOM 契约（与官方逐字符一致）：
 * - 单一根元素（`as`，默认 `div`），稳定类 `astryx-stack`
 * - `data-direction`（默认 `'vertical'`，总是输出）
 * - `data-gap`（传入 `gap` 时）、`data-wrap`（传入 `wrap` 时）
 * - 对齐（`hAlign`/`vAlign`/`justify`/`align`）、padding、`isScrollable` 官方均**不**反射
 *   `data-*`，因此用内部类（`astryx-stack__*`）与共享 Layout padding 类表达，不污染 DOM 契约。
 *
 * `align`/`justify` 别名按 `direction` 解析（与官方一致）：
 * - horizontal：hAlign → 主轴（justify-content），vAlign → 交叉轴（align-items）
 * - vertical：vAlign → 主轴（justify-content），hAlign → 交叉轴（align-items）
 *
 * 行为细节照抄官方：
 * - `hAlign` 优先于 `justify`/`align`（官方 `hAlign ?? (...)`)；
 * - padding 逐边解析「边 prop → 轴 prop → padding」；
 * - width/height/maxWidth/minHeight 为**内联样式**（数字 → px），且官方把它放在
 *   调用方 `style` 之后（`{...style, ...sizingStyle}`），即 sizing 覆盖调用方同值；
 * - `xstyle` 内联样式先于调用方 `style`、`sizingStyle` 最后（`mergeProps(xstyle) → style → sizing`）。
 */
defineOptions({name: 'Stack', inheritAttrs: false});

const props = withDefaults(defineProps<StackProps>(), {
  direction: 'vertical',
  isScrollable: false,
  as: 'div',
});

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/** `themeProps('stack', {direction, gap, wrap})`：稳定类 + 主题 data 属性。 */
const theme = computed(() =>
  themeProps('stack', {
    direction: props.direction,
    gap: props.gap,
    wrap: props.wrap,
  }),
);

/** 对齐解析（官方 `resolvedHAlign`/`resolvedVAlign` → mainAlign/crossAlign）。 */
const alignments = computed(() => {
  const resolvedHAlign =
    props.hAlign ?? (props.direction === 'horizontal' ? props.justify : props.align);
  const resolvedVAlign =
    props.vAlign ?? (props.direction === 'horizontal' ? props.align : props.justify);
  return {
    mainAlign:
      props.direction === 'horizontal'
        ? (resolvedHAlign as StackMainAlignment | undefined)
        : (resolvedVAlign as StackMainAlignment | undefined),
    crossAlign:
      props.direction === 'horizontal'
        ? (resolvedVAlign as StackCrossAlignment | undefined)
        : (resolvedHAlign as StackCrossAlignment | undefined),
  };
});

/** 官方 `justifyContentStyles` 的键 → 内部类（无合法值时官方也不输出样式）。 */
const mainAlignClass = computed(() => {
  switch (alignments.value.mainAlign) {
    case 'start':
      return 'astryx-stack__justify-start';
    case 'center':
      return 'astryx-stack__justify-center';
    case 'end':
      return 'astryx-stack__justify-end';
    case 'between':
      return 'astryx-stack__justify-between';
    case 'around':
      return 'astryx-stack__justify-around';
    case 'evenly':
      return 'astryx-stack__justify-evenly';
    default:
      return undefined;
  }
});

/** 官方 `alignItemsStyles` 的键 → 内部类。 */
const crossAlignClass = computed(() => {
  switch (alignments.value.crossAlign) {
    case 'start':
      return 'astryx-stack__align-items-start';
    case 'center':
      return 'astryx-stack__align-items-center';
    case 'end':
      return 'astryx-stack__align-items-end';
    case 'stretch':
      return 'astryx-stack__align-items-stretch';
    default:
      return undefined;
  }
});

/** padding 逐边解析：最具体优先（边 prop → 轴 prop → padding）。 */
const paddingClass = computed(() => {
  const resolvedInlineStart = props.paddingInlineStart ?? props.paddingInline ?? props.padding;
  const resolvedInlineEnd = props.paddingInlineEnd ?? props.paddingInline ?? props.padding;
  const resolvedBlockStart = props.paddingBlockStart ?? props.paddingBlock ?? props.padding;
  const resolvedBlockEnd = props.paddingBlockEnd ?? props.paddingBlock ?? props.padding;
  return paddingClasses({
    'inline-start': resolvedInlineStart,
    'inline-end': resolvedInlineEnd,
    'block-start': resolvedBlockStart,
    'block-end': resolvedBlockEnd,
  });
});

/** 官方 `sizingStyle`：内联样式，数字按 px（无尺寸 prop 时为 undefined，不输出 style 属性）。 */
const sizingStyle = computed<CSSProperties | undefined>(() => {
  const style: CSSProperties = {};
  if (props.width != null) {
    style.width = typeof props.width === 'number' ? `${props.width}px` : props.width;
  }
  if (props.height != null) {
    style.height = typeof props.height === 'number' ? `${props.height}px` : props.height;
  }
  if (props.maxWidth != null) {
    style.maxWidth = typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth;
  }
  if (props.minHeight != null) {
    style.minHeight = typeof props.minHeight === 'number' ? `${props.minHeight}px` : props.minHeight;
  }
  return Object.keys(style).length > 0 ? style : undefined;
});

/**
 * 根元素 props。调用方 attrs（id、role、aria-*、data-*、事件）最后展开，
 * 与官方 `...props` 在 `mergeProps(...)` 之后展开的顺序一致；`class`/`style`
 * 走官方 `mergeProps` 的合并语义（class 拼接、style 后者覆盖前者）。
 */
function rootProps() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
    sizingStyle.value,
  );
  return {
    ...themeData,
    ...rest,
    class: cx(
      themeClass,
      mainAlignClass.value,
      crossAlignClass.value,
      paddingClass.value,
      props.isScrollable && 'astryx-stack__scrollable',
      props.className,
      consumerClass as ClassInput,
    ),
    // 官方无内联样式时不输出 style 属性；undefined 键会让 Vue SSR 渲染 `style=""`。
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
}

/**
 * 官方 `ref` 转发到根元素；Vue 版通过模板 ref 暴露为 `el`，与官方
 * 「组件 ref = 根 DOM 元素」的用法对齐。
 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 stack.stylex.ts:
     baseStyles.stack / directionStyles / gapStyles / alignItemsStyles /
     justifyContentStyles / wrapStyles；以及 Stack.tsx 的 overflowStyles.scrollable。 */
  .astryx-stack {
    display: flex;
  }

  /* directionStyles.horizontal / .vertical */
  .astryx-stack[data-direction='horizontal'] {
    flex-direction: row;
  }
  .astryx-stack[data-direction='vertical'] {
    flex-direction: column;
  }

  /* gapStyles：column-gap + row-gap 都指向同一个 spacing 令牌。
     gap 通过官方反射的 data-gap 选择器命中（主题层可直接覆写 data-gap）。 */
  .astryx-stack[data-gap='0'] {
    column-gap: var(--spacing-0);
    row-gap: var(--spacing-0);
  }
  .astryx-stack[data-gap='0.5'] {
    column-gap: var(--spacing-0-5);
    row-gap: var(--spacing-0-5);
  }
  .astryx-stack[data-gap='1'] {
    column-gap: var(--spacing-1);
    row-gap: var(--spacing-1);
  }
  .astryx-stack[data-gap='1.5'] {
    column-gap: var(--spacing-1-5);
    row-gap: var(--spacing-1-5);
  }
  .astryx-stack[data-gap='2'] {
    column-gap: var(--spacing-2);
    row-gap: var(--spacing-2);
  }
  .astryx-stack[data-gap='3'] {
    column-gap: var(--spacing-3);
    row-gap: var(--spacing-3);
  }
  .astryx-stack[data-gap='4'] {
    column-gap: var(--spacing-4);
    row-gap: var(--spacing-4);
  }
  .astryx-stack[data-gap='5'] {
    column-gap: var(--spacing-5);
    row-gap: var(--spacing-5);
  }
  .astryx-stack[data-gap='6'] {
    column-gap: var(--spacing-6);
    row-gap: var(--spacing-6);
  }
  .astryx-stack[data-gap='8'] {
    column-gap: var(--spacing-8);
    row-gap: var(--spacing-8);
  }
  .astryx-stack[data-gap='10'] {
    column-gap: var(--spacing-10);
    row-gap: var(--spacing-10);
  }

  /* wrapStyles（nowrap 是 flex 初始值；官方只在传入时输出该类，等效） */
  .astryx-stack[data-wrap='nowrap'] {
    flex-wrap: nowrap;
  }
  .astryx-stack[data-wrap='wrap'] {
    flex-wrap: wrap;
  }
  .astryx-stack[data-wrap='wrap-reverse'] {
    flex-wrap: wrap-reverse;
  }

  /* alignItemsStyles（交叉轴；官方不反射 data-*，用内部类） */
  .astryx-stack__align-items-start {
    align-items: flex-start;
  }
  .astryx-stack__align-items-center {
    align-items: center;
  }
  .astryx-stack__align-items-end {
    align-items: flex-end;
  }
  .astryx-stack__align-items-stretch {
    align-items: stretch;
  }

  /* justifyContentStyles（主轴；官方不反射 data-*，用内部类） */
  .astryx-stack__justify-start {
    justify-content: flex-start;
  }
  .astryx-stack__justify-center {
    justify-content: center;
  }
  .astryx-stack__justify-end {
    justify-content: flex-end;
  }
  .astryx-stack__justify-between {
    justify-content: space-between;
  }
  .astryx-stack__justify-around {
    justify-content: space-around;
  }
  .astryx-stack__justify-evenly {
    justify-content: space-evenly;
  }

  /* Stack.tsx overflowStyles.scrollable */
  .astryx-stack__scrollable {
    overflow: auto;
  }
}
</style>
