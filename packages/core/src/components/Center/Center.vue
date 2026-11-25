<template>
  <div ref="rootEl" v-bind="rootProps()">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {paddingClasses} from '../Layout';
import type {CenterProps} from './Center.types';

/**
 * Center — 在一个或两个 flex 轴上居中子内容。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Center/Center.tsx`。
 * DOM 契约（与官方逐字符一致）：
 * - 单一根 `div`，稳定类 `astryx-center`，`data-axis`（默认 `'both'`，总是输出）
 * - `isInline` → 官方切换 `display: flex` / `inline-flex`（不反射 data-*）
 * - `width`/`height`/`maxWidth`/`minHeight` → 官方 StyleX **动态样式**（类级
 *   `width: var(…)` + 内联变量），Vue 版按 ADR-4 用可读变量名
 *   `--astryx-center-*` + 逐属性类规则实现，可被无层消费者 CSS 覆写。
 *   官方只在给定值时输出对应动态类（见 dist SSR），这里同样**逐属性条件化**。
 * - padding → 共享 Layout padding 类（逐边解析：边 prop → 轴 prop → padding）。
 *
 * 内联样式顺序照抄官方 `mergeProps(themeProps, stylex.props(…dynamic…, xstyle), className, style)`：
 * 动态变量 → xstyle → 调用方 style（调用方最后，可覆写）。
 */
defineOptions({name: 'Center', inheritAttrs: false});

const props = withDefaults(defineProps<CenterProps>(), {
  axis: 'both',
  isInline: false,
});

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/** `themeProps('center', {axis})`：稳定类 + `data-axis`。 */
const theme = computed(() => themeProps('center', {axis: props.axis}));

/** padding 逐边解析：最具体优先（边 prop → 轴 prop → padding）。 */
const paddingClass = computed(() =>
  paddingClasses({
    'inline-start': props.paddingInlineStart ?? props.paddingInline ?? props.padding,
    'inline-end': props.paddingInlineEnd ?? props.paddingInline ?? props.padding,
    'block-start': props.paddingBlockStart ?? props.paddingBlock ?? props.padding,
    'block-end': props.paddingBlockEnd ?? props.paddingBlock ?? props.padding,
  }),
);

/**
 * 动态尺寸：官方 `dynamicStyles.sizing(...)` 编译为逐属性类 + 内联变量；
 * StyleX 会为每个非 null 属性输出一个类（`width: var(--x-width)` 等），
 * 因此这里也逐属性条件化，避免未设置的属性被祖先同名变量影响。
 */
const sizingClass = computed(() => {
  const classes: string[] = [];
  if (props.width != null) classes.push('astryx-center__width');
  if (props.height != null) classes.push('astryx-center__height');
  if (props.maxWidth != null) classes.push('astryx-center__max-width');
  if (props.minHeight != null) classes.push('astryx-center__min-height');
  return classes;
});

/** 动态尺寸的内联 CSS 变量（数字 → px，字符串原样；无尺寸 prop 时为 undefined）。 */
const sizingVars = computed<CSSProperties | undefined>(() => {
  const style: Record<string, string> = {};
  const toCss = (value: number | string) =>
    typeof value === 'number' ? `${value}px` : value;
  if (props.width != null) style[cssVar('center-width')] = toCss(props.width);
  if (props.height != null) style[cssVar('center-height')] = toCss(props.height);
  if (props.maxWidth != null) style[cssVar('center-max-width')] = toCss(props.maxWidth);
  if (props.minHeight != null) style[cssVar('center-min-height')] = toCss(props.minHeight);
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
});

/**
 * 根元素 props。调用方 attrs（id/role/aria-*、data-*、事件）最后展开
 * （官方 `...props` 在 `mergeProps(...)` 之后展开）；class 合并，style 按
 * 「动态变量 → xstyle → 调用方 style」覆盖。
 */
function rootProps() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    sizingVars.value,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...themeData,
    ...rest,
    class: cx(
      themeClass,
      props.isInline && 'astryx-center__inline',
      sizingClass.value,
      paddingClass.value,
      props.className,
      consumerClass as ClassInput,
    ),
    // 官方无内联样式时不输出 style 属性；undefined 键会让 Vue SSR 渲染 `style=""`。
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
}

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 Center.tsx styles.base / styles.inline / alignItemsCenter / justifyContentCenter */
  .astryx-center {
    display: flex;
  }

  /* 官方 isInline ? styles.inline : styles.base */
  .astryx-center__inline {
    display: inline-flex;
  }

  /* axis: 官方 `(axis === 'both' || axis === 'vertical') && styles.alignItemsCenter`
     与 `(axis === 'both' || axis === 'horizontal') && styles.justifyContentCenter`。
     axis 是官方 themeProps 反射的 data 属性（主题面），直接用属性选择器。 */
  .astryx-center[data-axis='both'] {
    align-items: center;
    justify-content: center;
  }
  .astryx-center[data-axis='vertical'] {
    align-items: center;
  }
  .astryx-center[data-axis='horizontal'] {
    justify-content: center;
  }

  /* 官方 dynamicStyles.sizing：StyleX 逐属性类 + 内联变量；ADR-4 用可读变量名。
     类只在对应 prop 非 null 时挂上（与官方 SSR 输出一致，避免祖先变量串扰）。 */
  .astryx-center__width {
    width: var(--astryx-center-width);
  }
  .astryx-center__height {
    height: var(--astryx-center-height);
  }
  .astryx-center__max-width {
    max-width: var(--astryx-center-max-width);
  }
  .astryx-center__min-height {
    min-height: var(--astryx-center-min-height);
  }
}
</style>
