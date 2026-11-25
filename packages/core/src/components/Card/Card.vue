<template>
  <div ref="rootEl" v-bind="rootProps">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {computed, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {CardProps} from './Card.types';

/**
 * Card — 带边框与主题样式的基础容器。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Card/Card.tsx`（366 行）。
 * 官方 0.7.17 的 `src/Card/` 只导出 `Card`（`CardVariantMap` / `CardProps` /
 * `CardVariant` / `SizeValue`）；**没有** `CardHeader` / `CardBody` / `CardFooter`
 * 复合子组件（0.7.x 起由 `Layout` 家族承担 header/content/footer）。
 *
 * DOM 契约（与官方逐字符一致，单根元素）：
 * ```html
 * <div class="astryx-card" data-variant="default" data-elevation="none"
 *      style="--astryx-card-width:300px">
 *   <slot />
 * </div>
 * ```
 * - 根元素：`themeProps('card', {variant, elevation})` —— 两个 data 属性**始终输出**
 *   （主题 CSS 依赖）。
 * - sizing（width/height/maxWidth/minHeight）是官方 StyleX 动态样式：内联 CSS 变量 +
 *   类规则（ADR-4）。变量缺失时对应声明失效（等价于不设置）。
 * - 内边距不直接写 `padding`：由 `container.css` 的 `--container-padding-*` 机制 +
 *   `container()` 的变量集提供（官方从 `Layout/container.stylex.ts` 等共享模块引入，
 *   不在 Card.tsx 自身的 stylex.create 里，因此放在独立 CSS 文件，避免 parity:css
 *   判为多余属性——与 Section 同一做法）。
 */
defineOptions({name: 'Card', inheritAttrs: true});

const props = withDefaults(defineProps<CardProps>(), {
  variant: 'default',
  elevation: 'none',
});

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');

/** spacing step → 类名后缀（0.5 → 0-5），与 Layout 模块命名一致。 */
function stepSuffix(step: number): string {
  return String(step).replace('.', '-');
}

/** 官方 `hasFixedHeight = height != null && height !== 'auto'`：固定高度才滚动。 */
const hasFixedHeight = computed(
  () => props.height != null && props.height !== 'auto',
);

/**
 * 官方 `container()` 的两种变量集：
 * - `padding == null` → 读主题的 `--astryx-card-padding*` 公共令牌（useThemeDefault: 'card'）
 * - 否则 → 四边都写入 `--spacing-<step>` 令牌
 */
const paddingClass = computed(() =>
  props.padding == null
    ? 'astryx-card--padding-theme'
    : `astryx-card--padding-${stepSuffix(props.padding)}`,
);

/** 官方 `dynamicStyles.sizing(...)`：仅对传入的属性输出类（变量缺失则声明失效）。 */
const sizingClasses = computed<string[]>(() => {
  const classes: string[] = [];
  if (props.width != null) classes.push('astryx-card__width');
  if (props.height != null) classes.push('astryx-card__height');
  if (props.maxWidth != null) classes.push('astryx-card__max-width');
  if (props.minHeight != null) classes.push('astryx-card__min-height');
  return classes;
});

const modifierClasses = computed<(string | false)[]>(() => [
  paddingClass.value,
  ...sizingClasses.value,
  hasFixedHeight.value && 'astryx-card--scrollable',
]);

/**
 * 根元素属性：稳定类 `astryx-card` + `data-variant` / `data-elevation`
 * （`themeProps('card', {variant, elevation})`）+ 动态 sizing 内联变量。
 * 无 sizing / xstyle 时不输出 `style` 属性（与官方 SSR 一致）。
 */
const rootProps = computed(() => {
  const theme = themeProps('card', {
    variant: props.variant,
    elevation: props.elevation,
  });
  const style = rootStyle.value;
  const base = {...theme, class: cx(theme.class, modifierClasses.value, props.className)};
  return style ? {...base, style} : base;
});

/** sizing 值：数字 → px，字符串原样（官方 StyleX 动态值的序列化形态）。 */
function sizingCss(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

/**
 * 内联 sizing 变量 + `xstyle`（官方 `stylex.props(..., dynamicStyles.sizing(...), xstyle)`
 * 的后者覆盖前者；调用方 `style` 由 attrs 透传并进一步覆盖，ADR-5）。
 */
const rootStyle = computed<CSSProperties | undefined>(() => {
  const vars: Record<string, string> = {};
  if (props.width != null) vars[cssVar('card-width')] = sizingCss(props.width);
  if (props.height != null) vars[cssVar('card-height')] = sizingCss(props.height);
  if (props.maxWidth != null) {
    vars[cssVar('card-max-width')] = sizingCss(props.maxWidth);
  }
  if (props.minHeight != null) {
    vars[cssVar('card-min-height')] = sizingCss(props.minHeight);
  }
  if (Object.keys(vars).length === 0) return toStyle(props.xstyle);
  return toStyle(vars as CSSProperties, props.xstyle);
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 stylex.create({card, withBorder, corners, scrollable}) +
   * variantStyles + elevationStyles + dynamicStyles.sizing。
   * 内边距/容器变量机制来自 Layout 共享模块（自定义属性），放在 container.css。
   */
  .astryx-card {
    --_card-radius: var(--radius-container);
    /* 主题圆角变量会继承；重置它们，让主题未样式化的嵌套表面拿到自己的圆角。 */
    --_card-radius-top-left: initial;
    --_card-radius-top-right: initial;
    --_card-radius-bottom-right: initial;
    --_card-radius-bottom-left: initial;
    --_card-radius-start-start: initial;
    --_card-radius-start-end: initial;
    --_card-radius-end-start: initial;
    --_card-radius-end-end: initial;
    border-radius: var(--_card-radius);
    /* flex 行 / grid 轨道里的卡片让位给轨道，而不是把轨道撑到 min-content 宽度。 */
    min-width: 0;
    /* clip 而不是 scroll：避免卡片变成滚动容器（sticky 子孙会粘到卡片上，
       内容溢出还会产生一个无名的键盘 tab 停点）。 */
    overflow: clip;
    /* 静止阴影走 --_card-elevation；阴影列表同时读 --_card-ring，让
       SelectableCard 的内嵌选中环与海拔叠加而不是互相覆盖。未设置的变量
       回退为透明的空阴影。 */
    box-shadow: var(--_card-ring, 0 0 transparent), var(--_card-elevation, 0 0 transparent);
    /* 官方 corners（containerCornerStyles 的宿主圆角拷贝）。 */
    --_container-host-radius: var(--_card-radius);
    --_container-host-radius-top-left: var(--_card-radius-top-left);
    --_container-host-radius-top-right: var(--_card-radius-top-right);
    --_container-host-radius-bottom-right: var(--_card-radius-bottom-right);
    --_container-host-radius-bottom-left: var(--_card-radius-bottom-left);
    --_container-host-radius-start-start: var(--_card-radius-start-start);
    --_container-host-radius-start-end: var(--_card-radius-start-end);
    --_container-host-radius-end-start: var(--_card-radius-end-start);
    --_container-host-radius-end-end: var(--_card-radius-end-end);
  }

  /* 官方 dynamicStyles.sizing：类规则 + 元素内联变量（ADR-4）。
     变量缺失时该声明在计算值阶段失效（等价于未设置该尺寸）。 */
  .astryx-card__width {
    width: var(--astryx-card-width);
  }

  .astryx-card__height {
    height: var(--astryx-card-height);
  }

  .astryx-card__max-width {
    max-width: var(--astryx-card-max-width);
  }

  .astryx-card__min-height {
    min-height: var(--astryx-card-min-height);
  }

  /* 官方 withBorder：只有 default 变体画可见边框；边框画在 padding 内部
     （每边减去边框宽度），总内缩等于 padding 令牌。 */
  .astryx-card[data-variant='default'] {
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
    /* prettier-ignore */
    padding-inline-start: calc(var(--container-padding-inline-start) - var(--border-width));
    /* prettier-ignore */
    padding-inline-end: calc(var(--container-padding-inline-end) - var(--border-width));
    /* prettier-ignore */
    padding-block-start: calc(var(--container-padding-block-start) - var(--border-width));
    /* prettier-ignore */
    padding-block-end: calc(var(--container-padding-block-end) - var(--border-width));
  }

  /* 官方 scrollable：固定高度时内容滚动（overflow: auto 同时裁到圆角）。 */
  .astryx-card.astryx-card--scrollable {
    overflow: auto;
  }

  /* 官方 variantStyles：每个变体映射到一个设计令牌。主题可追加变体（查不到
     即不画背景，交给主题规则）。 */
  .astryx-card[data-variant='default'] {
    background-color: var(--color-background-card);
  }

  .astryx-card[data-variant='transparent'] {
    background-color: transparent;
  }

  .astryx-card[data-variant='muted'] {
    background-color: var(--color-background-muted);
  }

  .astryx-card[data-variant='blue'] {
    background-color: var(--color-background-blue);
  }

  .astryx-card[data-variant='cyan'] {
    background-color: var(--color-background-cyan);
  }

  .astryx-card[data-variant='gray'] {
    background-color: var(--color-background-gray);
  }

  .astryx-card[data-variant='green'] {
    background-color: var(--color-background-green);
  }

  .astryx-card[data-variant='orange'] {
    background-color: var(--color-background-orange);
  }

  .astryx-card[data-variant='pink'] {
    background-color: var(--color-background-pink);
  }

  .astryx-card[data-variant='purple'] {
    background-color: var(--color-background-purple);
  }

  .astryx-card[data-variant='red'] {
    background-color: var(--color-background-red);
  }

  .astryx-card[data-variant='teal'] {
    background-color: var(--color-background-teal);
  }

  .astryx-card[data-variant='yellow'] {
    background-color: var(--color-background-yellow);
  }

  /* 官方 elevationStyles：写 --_card-elevation（不直接写 box-shadow），
     以便与 --_card-ring 在阴影列表里叠加。'none' 是透明的空阴影。 */
  .astryx-card[data-elevation='none'] {
    --_card-elevation: 0 0 transparent;
  }

  .astryx-card[data-elevation='low'] {
    --_card-elevation: var(--shadow-low);
  }

  .astryx-card[data-elevation='med'] {
    --_card-elevation: var(--shadow-med);
  }

  .astryx-card[data-elevation='high'] {
    --_card-elevation: var(--shadow-high);
  }
}
</style>
