<template>
  <component :is="as" :ref="setRootEl" v-bind="rootProps">
    <slot />
  </component>
  <TruncationTooltip
    v-if="showTooltip"
    :anchor="rootEl"
    :content="truncation.fullText.value"
    :placement="tooltipPlacement"
    :interest="tooltipInterest" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/Text.tsx（363 行）+ text.stylex.ts（364 行）

/**
 * @file Text.vue
 * @input props：type / size / color / weight / display / maxLines / hasTruncateTooltip /
 *   wordBreak / textWrap / justify / hasCapsize / hasStrikethrough / hasTabularNumbers / as
 * @output 语义文本组件：稳定类名 .astryx-text + data-type / data-size / data-color 反射，
 *   type-scale 令牌字号/行高/字重、颜色、截断（-webkit-line-clamp）、装饰与对齐
 * @position 核心实现；Heading 复用其 resolver / truncation / tooltip 内部模块。
 *
 * 样式契约（docs/02 §3 / ADR-1/3/4）：
 * - 枚举 props → data-* 属性选择器；官方 themeProps('text', {type,size,color}) 只反射这三个，
 *   其余视觉 props 用内部修饰类（官方 stylex 类同样是内部实现，主题不依赖）。
 * - 动态值（maxLines）→ 内联 CSS 变量 --astryx-text-line-clamp + 静态类规则（ADR-4）。
 * - 所有声明逐条来自官方 text.stylex.ts；令牌映射 colorVars['--color-text-primary']
 *   → var(--color-text-primary) 等。
 */

import {useParentScopeAttrs} from '../../composables/parentScopeAttrs';
import {computed, inject, provide, ref, useAttrs, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {composeEventHandlers, useMergedRefs} from '../../composables';
import {TextClampContext} from './textClampContext';
import {defaultColorByType, resolveStyleColor} from './resolvers';
import {useTruncationInternal} from './useTruncation';
import {
  useTruncationTooltipInterest,
  type TruncationTooltipInterest,
} from './useTruncationTooltipInterest';
import TruncationTooltip from './TruncationTooltip.vue';
import type {LayerPlacement, TextColor, TextProps} from './Text.types';

defineOptions({name: 'AstryxText', inheritAttrs: false});

const props = withDefaults(defineProps<TextProps>(), {
  type: 'body',
  display: 'inline',
  maxLines: 0,
  hasTruncateTooltip: true,
  justify: 'start',
  hasCapsize: false,
  hasStrikethrough: false,
  hasTabularNumbers: false,
  as: 'span',
});

// ---------------------------------------------------------------------------
// attrs / 类名 / 内联样式（等价官方 mergeProps 的优先级）
// ---------------------------------------------------------------------------
const attrs = useAttrs();
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

// ---------------------------------------------------------------------------
// resolver（官方 Text.tsx L168-208）
// ---------------------------------------------------------------------------
const resolvedColor = computed<TextColor>(
  () => props.color ?? defaultColorByType[props.type] ?? 'primary',
);
const resolvedWordBreak = computed(
  () => props.wordBreak ?? (props.maxLines === 1 ? 'break-all' : 'break-word'),
);
const resolvedDisplay = computed(() =>
  props.maxLines > 0 || props.hasCapsize ? 'block' : props.display,
);

// ---------------------------------------------------------------------------
// 截断检测 + tooltip（官方 useTruncation / useTruncationTooltipInterest）
// 关闭 tooltip 时 maxLines 传 0：文本仍被 CSS 裁剪，但不测量、不观察。
// ---------------------------------------------------------------------------
const truncation = useTruncationInternal(
  () => (props.hasTruncateTooltip === false ? 0 : props.maxLines),
);

const tooltipPlacement = computed<LayerPlacement>(() =>
  typeof props.hasTruncateTooltip === 'string' ? props.hasTruncateTooltip : 'above',
);
const tooltipEnabled = computed(
  () =>
    props.maxLines > 0 &&
    props.hasTruncateTooltip !== false &&
    truncation.isTruncated.value,
);
const tooltipInterest: TruncationTooltipInterest = useTruncationTooltipInterest(
  () => tooltipEnabled.value,
);
const showTooltip = computed(
  () => tooltipEnabled.value && tooltipInterest.isWanted.value,
);

// ---------------------------------------------------------------------------
// ref 合并（官方 useMergedRefs(ref, truncation.ref, textRef)）
// 模板 ref 回调同时喂给 useTruncation 与 tooltip 锚点。
// ---------------------------------------------------------------------------
// 官方 useMergedRefs(ref, truncation.ref, textRef)：模板 ref 同时喂给
// useTruncation 测量与 tooltip 锚点。
const rootEl = ref<HTMLElement | null>(null);
const setRootEl = useMergedRefs<HTMLElement>(rootEl, truncation.ref);

// 官方 TextClampContext：isClamped || 已在外层 clamp 内。
const injectedClamp = inject(TextClampContext, false);
const isInClampedText = computed(() =>
  typeof injectedClamp === 'object' && injectedClamp !== null && 'value' in injectedClamp
    ? injectedClamp.value
    : injectedClamp,
);
const isClamped = computed(
  () => props.maxLines === 1 || (props.maxLines > 1 && !props.hasCapsize),
);
provide(TextClampContext, computed(() => isClamped.value || isInClampedText.value));

// ---------------------------------------------------------------------------
// 主题契约：stable class + data-* 反射（官方 themeProps('text', {...})）
// ---------------------------------------------------------------------------
const theme = computed(() =>
  themeProps('text', {
    type: props.type,
    size: props.size,
    color: resolvedColor.value,
  }),
);
const themeAttrs = computed(() => {
  const {class: _class, ...data} = theme.value;
  return data;
});
const rootClass = computed(() =>
  cx(
    theme.value.class,
    props.maxLines === 1 && 'astryx-text--truncate-single',
    props.maxLines > 1 && 'astryx-text--truncate-multi',
    props.maxLines === 0 && `astryx-text--display-${resolvedDisplay.value}`,
    props.maxLines > 0 && `astryx-text--${resolvedWordBreak.value}`,
    props.textWrap && `astryx-text--text-wrap-${props.textWrap}`,
    props.justify !== 'start' && `astryx-text--justify-${props.justify}`,
    props.weight && `astryx-text--weight-${props.weight}`,
    props.hasCapsize && 'astryx-text--capsize',
    props.hasStrikethrough && 'astryx-text--strikethrough',
    props.hasTabularNumbers && 'astryx-text--tabular',
    props.className,
    callerClass.value,
  ),
);

const rootStyle = computed<CSSProperties | undefined>(() => {
  // 官方 Text.tsx L289-290 直接内联 `WebkitLineClamp: maxLines`
  // （React 输出 style="-webkit-line-clamp:N"）。ADR-4（2026-11 修订）：
  // 动态值形态必须镜像官方编译产物 —— 官方内联就内联，官方类+var 才用变量。
  const inlineStyle =
    props.maxLines > 1
      ? ({'-webkit-line-clamp': String(props.maxLines)} as CSSProperties)
      : undefined;
  // 官方 `{...style, ...inlineStyle}`：行数内联压过调用方 style。
  return toStyle(props.xstyle, callerStyle.value, props.style, inlineStyle);
});

// 官方根元素属性顺序：themeProps/stylex/className/style → {...props}；
// tooltip handler 与调用方 handler 用 composeEventHandlers 组合（官方顺序：内部在前）。
// The template has a sibling tooltip root, so restore the caller's scoped-style attribute by hand.
const parentScopeAttrs = useParentScopeAttrs();
const rootProps = computed<Record<string, unknown>>(() => {
  const composed: Record<string, unknown> = {...parentScopeAttrs, ...restAttrs.value};
  // Vue 模板 @pointerenter 编译为 onPointerenter（hyphenate 后为 pointerenter），
  // 因此原生监听器 key 必须使用「首字母大写 + 事件名小写」形式。
  composed.onPointerenter = composeEventHandlers(
    tooltipInterest.onPointerEnter,
    restAttrs.value.onPointerenter as ((event: PointerEvent) => void) | undefined,
  );
  composed.onPointerleave = composeEventHandlers(
    tooltipInterest.onPointerLeave,
    restAttrs.value.onPointerleave as ((event: PointerEvent) => void) | undefined,
  );
  composed.onPointerdown = composeEventHandlers(
    tooltipInterest.onPointerDown,
    restAttrs.value.onPointerdown as ((event: PointerEvent) => void) | undefined,
  );
  composed.onFocus = composeEventHandlers(
    tooltipInterest.onFocus,
    restAttrs.value.onFocus as ((event: FocusEvent) => void) | undefined,
  );
  composed.onBlur = composeEventHandlers(
    tooltipInterest.onBlur,
    restAttrs.value.onBlur as ((event: FocusEvent) => void) | undefined,
  );

  const root: Record<string, unknown> = {class: rootClass.value};
  if (rootStyle.value !== undefined) {
    root.style = rootStyle.value;
  }
  Object.assign(root, themeAttrs.value);
  Object.assign(root, composed);
  return root;
});

// 官方 ref 转发语义：Vue 里通过组件 ref 的 `el` 暴露根元素。
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 text.stylex.ts 逐条翻译
   * ========================================================================== */

  /* ---- displayStyles：未截断文本（inline / block） -------------------------
   * inline/block 都带 overflowWrap：超长 token（URL、ID）换行而不是横向溢出。
   * 容器可通过私有 --_astryx-text-overflow-wrap 传递 anywhere。
   */
  .astryx-text {
    display: inline;
  }
  .astryx-text.astryx-text--display-inline,
  .astryx-text.astryx-text--display-block {
    overflow-wrap: var(--_astryx-text-overflow-wrap, break-word);
  }
  .astryx-text.astryx-text--display-block {
    display: block;
  }

  /* ---- colorStyles（内建颜色；data-color 由 themeProps 反射） -------------- */
  .astryx-text[data-color='primary'] {
    color: var(--color-text-primary);
  }
  .astryx-text[data-color='secondary'] {
    color: var(--color-text-secondary);
  }
  .astryx-text[data-color='disabled'] {
    color: var(--color-text-disabled);
  }
  .astryx-text[data-color='placeholder'] {
    color: var(--color-text-secondary);
  }
  .astryx-text[data-color='accent'] {
    color: var(--color-text-accent);
  }
  .astryx-text[data-color='inherit'] {
    color: inherit;
  }

  /* 自定义颜色（主题模块增强）基线回退到 primary——官方 resolveStyleColor。
   * 实际颜色由主题 CSS `.astryx-text[data-color='<custom>']`（astryx-theme 层）提供。 */
  .astryx-text:not(
      :where(
        [data-color='primary'],
        [data-color='secondary'],
        [data-color='disabled'],
        [data-color='placeholder'],
        [data-color='accent'],
        [data-color='inherit']
      )
    ) {
    color: var(--color-text-primary);
  }

  /* ---- sizeByTypeStyles + defaultWeightByTypeStyles（data-type 由主题契约反射） ---- */
  .astryx-text[data-type='body'] {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--text-body-weight);
  }
  .astryx-text[data-type='large'] {
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--text-large-weight);
  }
  .astryx-text[data-type='label'] {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--text-label-weight);
  }
  .astryx-text[data-type='code'] {
    font-size: var(--text-code-size);
    line-height: var(--text-code-leading);
    font-family: var(--font-family-code);
    font-weight: var(--text-code-weight);
  }
  .astryx-text[data-type='supporting'] {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--text-supporting-weight);
  }
  .astryx-text[data-type='display-1'] {
    font-size: var(--text-display-1-size);
    line-height: var(--text-display-1-leading);
    font-weight: var(--text-display-1-weight);
  }
  .astryx-text[data-type='display-2'] {
    font-size: var(--text-display-2-size);
    line-height: var(--text-display-2-leading);
    font-weight: var(--text-display-2-weight);
  }
  .astryx-text[data-type='display-3'] {
    font-size: var(--text-display-3-size);
    line-height: var(--text-display-3-leading);
    font-weight: var(--text-display-3-weight);
  }
  .astryx-text[data-type='inherit'] {
    font-size: inherit;
    line-height: inherit;
    font-weight: inherit;
  }

  /* 自定义 type 回退到 body 基线——官方 sizeByTypeStyles[resolveStyleType(type)]。
   * 主题 CSS（astryx-theme 层）覆盖为实际视觉。 */
  .astryx-text:not(
      :where(
        [data-type='body'],
        [data-type='large'],
        [data-type='label'],
        [data-type='code'],
        [data-type='supporting'],
        [data-type='display-1'],
        [data-type='display-2'],
        [data-type='display-3'],
        [data-type='inherit']
      )
    ) {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--text-body-weight);
  }

  /* ---- sizeStyles（显式 size 覆盖，data-size 由 themeProps 反射） ---------- */
  .astryx-text[data-size='4xs'] {
    font-size: var(--font-size-4xs);
  }
  .astryx-text[data-size='3xs'] {
    font-size: var(--font-size-3xs);
  }
  .astryx-text[data-size='2xs'] {
    font-size: var(--font-size-2xs);
  }
  .astryx-text[data-size='xsm'] {
    font-size: var(--font-size-xs);
  }
  .astryx-text[data-size='sm'] {
    font-size: var(--font-size-sm);
  }
  .astryx-text[data-size='base'] {
    font-size: var(--font-size-base);
  }
  .astryx-text[data-size='lg'] {
    font-size: var(--font-size-lg);
  }
  .astryx-text[data-size='xl'] {
    font-size: var(--font-size-xl);
  }
  .astryx-text[data-size='2xl'] {
    font-size: var(--font-size-2xl);
  }
  .astryx-text[data-size='3xl'] {
    font-size: var(--font-size-3xl);
  }
  .astryx-text[data-size='4xl'] {
    font-size: var(--font-size-4xl);
  }

  /* ---- weightStyles（覆盖 defaultWeightByType；Text 不反射 data-weight，
   *      用内部修饰类，双类保证压过 [data-type] 规则） ---------------------- */
  .astryx-text.astryx-text--weight-normal {
    font-weight: var(--font-weight-normal);
  }
  .astryx-text.astryx-text--weight-medium {
    font-weight: var(--font-weight-medium);
  }
  .astryx-text.astryx-text--weight-semibold {
    font-weight: var(--font-weight-semibold);
  }
  .astryx-text.astryx-text--weight-bold {
    font-weight: var(--font-weight-bold);
  }

  /* ---- truncationStyles ---------------------------------------------------- */
  /* singleLine（maxLines=1） */
  .astryx-text.astryx-text--truncate-single {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }
  /* multiLine（maxLines>1）：-webkit-line-clamp 值由内联 CSS 变量提供（ADR-4） */
  .astryx-text.astryx-text--truncate-multi {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
  }

  /* ---- wordBreakStyles（仅截断时应用） ------------------------------------ */
  .astryx-text.astryx-text--break-word {
    word-break: normal;
    overflow-wrap: break-word;
  }
  .astryx-text.astryx-text--break-all {
    word-break: break-all;
  }

  /* ---- textWrapStyles ------------------------------------------------------ */
  .astryx-text.astryx-text--text-wrap-wrap {
    text-wrap: wrap;
  }
  .astryx-text.astryx-text--text-wrap-nowrap {
    text-wrap: nowrap;
  }
  .astryx-text.astryx-text--text-wrap-balance {
    text-wrap: balance;
  }
  .astryx-text.astryx-text--text-wrap-pretty {
    text-wrap: pretty;
  }

  /* ---- justifyStyles（仅非 start；start 为浏览器默认） --------------------- */
  .astryx-text.astryx-text--justify-center {
    text-align: center;
  }
  .astryx-text.astryx-text--justify-end {
    text-align: end;
  }

  /* ---- capsizeStyles（text-box-trim 光学对齐） ----------------------------- */
  .astryx-text.astryx-text--capsize {
    text-box-edge: cap alphabetic;
    text-box-trim: trim-both;
    display: block;
  }

  /* ---- decorationStyles ---------------------------------------------------- */
  .astryx-text.astryx-text--strikethrough {
    text-decoration: line-through;
  }

  /* ---- tabularNumbersStyle ------------------------------------------------- */
  .astryx-text.astryx-text--tabular {
    font-variant-numeric: tabular-nums;
  }

  /* 官方 justifyStyles.start：声明保留以满足 L3「每个 style key 一一对应」；
   * 官方 `justify !== 'start' && justifyStyles[justify]`，start 不加类（text-align
   * 继承父级），因此 Text 只在非 start 时输出 justify 修饰类，本规则不命中。 */
  .astryx-text.astryx-text--justify-start {
    text-align: start;
  }

  /* ---- sizeByLevelStyles（text.stylex.ts 共享给 Heading） ------------------
   * 官方 text.stylex.ts 同时定义 Heading 使用的按 level 字号；L3 的 Text spec
   * 以该共享模块为样式源，故完整抄录以保持 style key 集合一致。
   * Text 自身永远不输出 data-level（选择器不会命中；Heading.vue 才是使用点）。 */
  .astryx-text[data-level='1'] {
    font-size: var(--text-heading-1-size);
    line-height: var(--text-heading-1-leading);
    font-weight: var(--text-heading-1-weight);
  }
  .astryx-text[data-level='2'] {
    font-size: var(--text-heading-2-size);
    line-height: var(--text-heading-2-leading);
    font-weight: var(--text-heading-2-weight);
  }
  .astryx-text[data-level='3'] {
    font-size: var(--text-heading-3-size);
    line-height: var(--text-heading-3-leading);
    font-weight: var(--text-heading-3-weight);
  }
  .astryx-text[data-level='4'] {
    font-size: var(--text-heading-4-size);
    line-height: var(--text-heading-4-leading);
    font-weight: var(--text-heading-4-weight);
  }
  .astryx-text[data-level='5'] {
    font-size: var(--text-heading-5-size);
    line-height: var(--text-heading-5-leading);
    font-weight: var(--text-heading-5-weight);
  }
  .astryx-text[data-level='6'] {
    font-size: var(--text-heading-6-size);
    line-height: var(--text-heading-6-leading);
    font-weight: var(--text-heading-6-weight);
  }

  /* ---- truncationTooltipStyles.content（官方 text.stylex.ts 共享给 Heading） -- */
  .astryx-text__truncation-tooltip-content {
    max-width: 300px;
    word-break: break-word;
  }
}
</style>
