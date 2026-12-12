<template>
  <div ref="rootEl" v-bind="outerProps()">
    <div v-bind="innerProps">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {ClassInput, SpacingStep} from '../../utils';
import type {SectionProps} from './Section.types';

/**
 * Section — 带背景变体、可选分隔线与主题可覆写内边距的区域容器。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Section/Section.tsx`（365 行）。
 *
 * DOM 契约（与官方逐字符一致，两层结构，官方**外层没有稳定类**）：
 * ```html
 * <div class="consumer-class" style="--astryx-section-width:300px">      <!-- 外层：仅调用方 class/style + sizing 变量 -->
 *   <div class="astryx-section" data-variant="section">…</div>            <!-- 内层：稳定类 + data-variant（总是输出） -->
 * </div>
 * ```
 * - 外层承载：调用方 `id` / `role` / `aria-*` / `data-*` / 事件、`xstyle`、
 *   sizing 动态变量、`nestedStyles.outer`（逃逸父容器 padding 的负边距）。
 * - 内层承载：`themeProps('section', {variant})` + 容器 padding 机制 + 变体背景 + 分隔线。
 * - sizing（width/height/maxWidth/minHeight）是官方 **StyleX 动态样式**：内联
 *   `--astryx-section-*` 变量 + 类规则（ADR-4）；调用方 `style` 覆盖变量之外的声明，
 *   但内联 `width` 等仍会压过类规则（与官方一致：官方 `{...outerStylex.style, ...style}`）。
 * - 内边距机制（官方从 `Layout/container.stylex.ts` 引入）见 `container.css`。
 */
defineOptions({name: 'Section', inheritAttrs: false});

const props = withDefaults(defineProps<SectionProps>(), {
  variant: 'section',
});

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/** spacing step → 类名后缀（0.5 → 0-5），与 Layout 模块的命名一致。 */
function stepSuffix(step: SpacingStep): string {
  return String(step).replace('.', '-');
}

/** 官方 `useThemeDefault = padding == null`；缺省内边距按主题 section 默认处理。 */
const useThemeDefault = computed(() => props.padding == null);
/** 官方 `effectivePadding = padding ?? 4`。 */
const effectivePadding = computed<SpacingStep>(() => props.padding ?? 4);

/**
 * 官方 `dynamicStyles.sizing(...)`：逐属性条件化的内联 CSS 变量
 * （风格与 Center 一致；数字 → px，字符串原样）。
 */
const sizingVars = computed<CSSProperties | undefined>(() => {
  const style: Record<string, string> = {};
  const toCss = (value: number | string) =>
    typeof value === 'number' ? `${value}px` : value;
  if (props.width != null) style[cssVar('section-width')] = toCss(props.width);
  if (props.height != null) style[cssVar('section-height')] = toCss(props.height);
  if (props.maxWidth != null) style[cssVar('section-max-width')] = toCss(props.maxWidth);
  if (props.minHeight != null) style[cssVar('section-min-height')] = toCss(props.minHeight);
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
});

/** 官方动态 sizing 类（逐属性条件化；变量缺失时该声明失效，不影响其他属性）。 */
const sizingClasses = computed<string[]>(() => {
  const classes: string[] = [];
  if (props.width != null) classes.push('astryx-section__width');
  if (props.height != null) classes.push('astryx-section__height');
  if (props.maxWidth != null) classes.push('astryx-section__max-width');
  if (props.minHeight != null) classes.push('astryx-section__min-height');
  return classes;
});

/**
 * 内层 class 列表（官方 `stylex.props(nestedStyles.inner, ...container(...),
 * ...padding 覆盖, variantStyles[variant], dividerStyles.*)`）。
 * 容器变量由 `container.css` 提供；这里只负责选择正确的变量集。
 */
const innerClasses = computed<string[]>(() => {
  const classes = ['astryx-section__inner', 'astryx-section__container'];
  if (props.minHeight != null) classes.push('astryx-section__min-height-fill');
  if (useThemeDefault.value) {
    classes.push('astryx-section__container-theme-default');
  } else {
    const suffix = stepSuffix(effectivePadding.value);
    classes.push(`astryx-section__var-padding-${suffix}`);
    // 官方只在 step !== 4 时加 paddingStyles + containerPadding*VarStyles +
    // sectionPaddingPropagationStyles。
    if (effectivePadding.value !== 4) {
      classes.push(`astryx-section__var-propagated-${suffix}`);
    }
  }
  if (props.paddingInline != null) {
    classes.push(`astryx-section__override-inline-${stepSuffix(props.paddingInline)}`);
  }
  if (props.paddingBlock != null) {
    classes.push(`astryx-section__override-block-${stepSuffix(props.paddingBlock)}`);
  }
  if (props.paddingBlockStart != null) {
    classes.push(
      `astryx-section__override-block-start-${stepSuffix(props.paddingBlockStart)}`,
    );
  }
  if (props.paddingBlockEnd != null) {
    classes.push(
      `astryx-section__override-block-end-${stepSuffix(props.paddingBlockEnd)}`,
    );
  }
  if (props.paddingInlineStart != null) {
    classes.push(
      `astryx-section__override-inline-start-${stepSuffix(props.paddingInlineStart)}`,
    );
  }
  if (props.paddingInlineEnd != null) {
    classes.push(
      `astryx-section__override-inline-end-${stepSuffix(props.paddingInlineEnd)}`,
    );
  }
  for (const side of props.dividers ?? []) {
    classes.push(`astryx-section__divider-${side}`);
  }
  return classes;
});

/** 内层 props：官方 `themeProps('section', {variant})` + 容器/内边距/分隔线类。 */
const innerProps = computed(() => {
  const {class: themeClass, ...themeData} = themeProps('section', {variant: props.variant});
  return {
    ...themeData,
    class: cx(themeClass, innerClasses.value),
  };
});

/**
 * 外层 props。官方顺序：`{...props}`（调用方 attrs）→ `className` 合并 →
 * `style = {...outerStylex.style, ...style}`。即：sizing 变量 → xstyle → 调用方 style。
 */
function outerProps() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const mergedStyle = toStyle(
    sizingVars.value,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...rest,
    class: cx('astryx-section__outer', sizingClasses.value, props.className, consumerClass as ClassInput),
    ...(mergedStyle && Object.keys(mergedStyle).length > 0 ? {style: mergedStyle} : {}),
  };
}

/** 官方 `ref` 转发到外层元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 variantStyles（data-variant 由主题层依赖，逐字符一致）。 */
  .astryx-section[data-variant='section'] {
    background-color: var(--color-background-surface);
  }
  .astryx-section[data-variant='transparent'] {
    background-color: transparent;
  }
  .astryx-section[data-variant='muted'] {
    background-color: var(--color-background-muted);
  }

  /* 官方 nestedStyles.outer：逃逸父容器的 padding。 */
  .astryx-section__outer {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
  }
  /* 关闭态的层（Popover tooltip 等）常驻在兄弟位置，不算「最后一个子元素」。 */
  .astryx-section__outer:nth-child(1 of :not([data-astryx-layer-root], template)) {
    margin-top: calc(-1 * var(--container-padding-block-start, 0px));
  }
  .astryx-section__outer:nth-last-child(1 of :not([data-astryx-layer-root], template)) {
    margin-bottom: calc(-1 * var(--container-padding-block-end, 0px));
  }

  /* 官方 nestedStyles.inner：为后代重置容器 padding 并撑满高度。
     容器类（container.css，双类选择器 0,2,0）会覆盖这些 0px 重置。 */
  .astryx-section__inner {
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
    height: 100%;
  }

  /* 官方 dynamicStyles.sizing：变量间接（ADR-4）。 */
  .astryx-section__width {
    width: var(--astryx-section-width);
  }
  .astryx-section__height {
    height: var(--astryx-section-height);
  }
  .astryx-section__max-width {
    max-width: var(--astryx-section-max-width);
  }
  .astryx-section__min-height {
    min-height: var(--astryx-section-min-height);
    display: flex;
    flex-direction: column;
  }
  /* A percentage height cannot fill a minimum on its own. Keep the inner
     box shrinkable if a caller also caps the wrapper with max-height. */
  .astryx-section__min-height-fill {
    flex-grow: 1;
    min-height: 0;
  }

  /* 官方 dividerStyles：1px solid border 令牌。 */
  .astryx-section__divider-top {
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: var(--color-border);
  }
  .astryx-section__divider-bottom {
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }
  .astryx-section__divider-start {
    border-inline-start-width: 1px;
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
  }
  .astryx-section__divider-end {
    border-inline-end-width: 1px;
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
  }
}
</style>
