<template>
  <component :is="tag" :ref="setRootEl" v-bind="rootProps">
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
// 移植自 @astryxdesign/core@0.7.17 src/Heading/Heading.tsx（380 行）+ text.stylex.ts（共享）

/**
 * @file Heading.vue
 * @input props：level 必填 / type / weight / accessibilityLevel / color / display /
 *   maxLines / hasTruncateTooltip / wordBreak / textWrap / justify / hasCapsize /
 *   hasStrikethrough
 * @output 语义标题组件：level → h1–h6，稳定类名 .astryx-heading + data-level /
 *   data-color / data-type / data-weight 反射；type-scale 令牌、截断与 tooltip
 * @position 核心实现；官方位于独立 Heading/ 目录，并由 Text/ 再导出。
 *
 * 共享模块：useTruncation / TruncationTooltip / tooltip interest / resolveStyleColor
 * 按官方 import 图从 Text/ 目录相对引用（官方 Heading.tsx import '../Text/*'）。
 */

import {useParentScopeAttrs} from '../../composables/parentScopeAttrs';
import {computed, ref, useAttrs, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {composeEventHandlers, useDevWarning, useMergedRefs} from '../../composables';
import {useTruncationInternal} from '../Text/useTruncation';
import {
  useTruncationTooltipInterest,
  type TruncationTooltipInterest,
} from '../Text/useTruncationTooltipInterest';
import TruncationTooltip from '../Text/TruncationTooltip.vue';
import type {HeadingLevel, HeadingProps, HeadingType} from './Heading.types';
import type {LayerPlacement} from '../Text/Text.types';

defineOptions({name: 'AstryxHeading', inheritAttrs: false});

const props = withDefaults(defineProps<HeadingProps>(), {
  color: 'primary',
  display: 'block',
  maxLines: 0,
  hasTruncateTooltip: true,
  justify: 'start',
  hasCapsize: false,
  hasStrikethrough: false,
});

const attrs = useAttrs();
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

// ---------------------------------------------------------------------------
// level → 标签（官方 levelToTag / resolveLevel / useDevWarning）
// ---------------------------------------------------------------------------
const levelToTag = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const;

/** The level a heading renders at when its `level` is missing or not 1–6. */
const FALLBACK_LEVEL: HeadingLevel = 2;

function resolveLevel(level: unknown): HeadingLevel {
  const value =
    typeof level === 'number' || typeof level === 'string'
      ? Number(level)
      : Number.NaN;
  return Number.isInteger(value) && value >= 1 && value <= 6
    ? (value as HeadingLevel)
    : FALLBACK_LEVEL;
}

const requestedLevel = props.level as unknown;
const level = resolveLevel(requestedLevel);
// 官方 useDevWarning：开发期对非法 level 警告一次（每个实例一次）。
const invalidLevelMessage = `level must be 1, 2, 3, 4, 5 or 6, but it is ${
  typeof requestedLevel === 'string'
    ? JSON.stringify(requestedLevel)
    : String(requestedLevel)
}. The heading renders as level ${level}. Pass the outline level, for example <Heading :level="2">.`;
useDevWarning('Heading', invalidLevelMessage, () => level !== requestedLevel);
const tag = computed(() => levelToTag[level]);

// 仅当 accessibilityLevel 与视觉 level 不同时输出 aria-level（官方 ariaProps）。
const ariaLevel = computed<HeadingLevel | undefined>(() =>
  props.accessibilityLevel && props.accessibilityLevel !== level
    ? props.accessibilityLevel
    : undefined,
);

// ---------------------------------------------------------------------------
// 共享 resolve（官方 Heading.tsx L270-304）
// ---------------------------------------------------------------------------
const resolvedWordBreak = computed(
  () => props.wordBreak ?? (props.maxLines === 1 ? 'break-all' : 'break-word'),
);
const resolvedDisplay = computed(() =>
  props.maxLines > 0 || props.hasCapsize ? 'block' : props.display,
);

const BUILTIN_HEADING_TYPES: ReadonlySet<HeadingType> = new Set<HeadingType>([
  'display-1',
  'display-2',
  'display-3',
]);
function isBuiltinHeadingType(type: HeadingType): boolean {
  return BUILTIN_HEADING_TYPES.has(type);
}
const builtinType = computed<HeadingType | undefined>(() =>
  props.type && isBuiltinHeadingType(props.type) ? props.type : undefined,
);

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

const rootEl = ref<HTMLElement | null>(null);
const setRootEl = useMergedRefs<HTMLElement>(rootEl, truncation.ref);

// ---------------------------------------------------------------------------
// 主题契约（官方 themeProps('heading', {level, color, type, weight})）
// ---------------------------------------------------------------------------
const theme = computed(() =>
  themeProps('heading', {
    level,
    color: props.color,
    type: props.type,
    weight: props.weight,
  }),
);
const themeAttrs = computed(() => {
  const {class: _class, ...data} = theme.value;
  return data;
});
const rootClass = computed(() =>
  cx(
    theme.value.class,
    props.maxLines === 1 && 'astryx-heading--truncate-single',
    props.maxLines > 1 && 'astryx-heading--truncate-multi',
    props.maxLines === 0 && `astryx-heading--display-${resolvedDisplay.value}`,
    props.maxLines > 0 && `astryx-heading--${resolvedWordBreak.value}`,
    props.textWrap && `astryx-heading--text-wrap-${props.textWrap}`,
    props.justify !== 'start' && `astryx-heading--justify-${props.justify}`,
    props.hasCapsize && 'astryx-heading--capsize',
    props.hasStrikethrough && 'astryx-heading--strikethrough',
    props.className,
    callerClass.value,
  ),
);

const rootStyle = computed<CSSProperties | undefined>(() => {
  // 镜像官方内联 `WebkitLineClamp`（ADR-4 2026-11 修订：动态值形态与官方编译产物一致）。
  const inlineStyle =
    props.maxLines > 1
      ? ({'-webkit-line-clamp': String(props.maxLines)} as CSSProperties)
      : undefined;
  return toStyle(props.xstyle, callerStyle.value, props.style, inlineStyle);
});

// 官方根元素属性顺序：mergeProps(...) → ariaProps → {...props}；
// tooltip handler 与调用方 handler 用 composeEventHandlers 组合（内部在前）。
// The template has a sibling tooltip root, so restore the caller's scoped-style attribute by hand.
const parentScopeAttrs = useParentScopeAttrs();
const rootProps = computed<Record<string, unknown>>(() => {
  const composed: Record<string, unknown> = {...parentScopeAttrs, ...restAttrs.value};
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
  if (ariaLevel.value !== undefined) {
    root['aria-level'] = ariaLevel.value;
  }
  Object.assign(root, themeAttrs.value);
  Object.assign(root, composed);
  return root;
});

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 text.stylex.ts 逐条翻译（Heading 实际使用到的 style keys）
   * ========================================================================== */

  /* ---- displayStyles.block 基线（Heading 默认 block） ---------------------- */
  .astryx-heading {
    display: block;
  }
  .astryx-heading.astryx-heading--display-inline,
  .astryx-heading.astryx-heading--display-block {
    overflow-wrap: var(--_astryx-text-overflow-wrap, break-word);
  }
  .astryx-heading.astryx-heading--display-inline {
    display: inline;
  }

  /* ---- colorStyles（data-color 由 themeProps 反射） ----------------------- */
  .astryx-heading[data-color='primary'] {
    color: var(--color-text-primary);
  }
  .astryx-heading[data-color='secondary'] {
    color: var(--color-text-secondary);
  }
  .astryx-heading[data-color='disabled'] {
    color: var(--color-text-disabled);
  }
  .astryx-heading[data-color='placeholder'] {
    color: var(--color-text-secondary);
  }
  .astryx-heading[data-color='accent'] {
    color: var(--color-text-accent);
  }
  .astryx-heading[data-color='inherit'] {
    color: inherit;
  }
  /* 自定义颜色基线回退 primary——官方 resolveStyleColor；实际颜色来自主题层。 */
  .astryx-heading:not(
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

  /* ---- sizeByLevelStyles（data-level 由 themeProps 反射） ------------------ */
  .astryx-heading[data-level='1'] {
    font-size: var(--text-heading-1-size);
    line-height: var(--text-heading-1-leading);
    font-weight: var(--text-heading-1-weight);
  }
  .astryx-heading[data-level='2'] {
    font-size: var(--text-heading-2-size);
    line-height: var(--text-heading-2-leading);
    font-weight: var(--text-heading-2-weight);
  }
  .astryx-heading[data-level='3'] {
    font-size: var(--text-heading-3-size);
    line-height: var(--text-heading-3-leading);
    font-weight: var(--text-heading-3-weight);
  }
  .astryx-heading[data-level='4'] {
    font-size: var(--text-heading-4-size);
    line-height: var(--text-heading-4-leading);
    font-weight: var(--text-heading-4-weight);
  }
  .astryx-heading[data-level='5'] {
    font-size: var(--text-heading-5-size);
    line-height: var(--text-heading-5-leading);
    font-weight: var(--text-heading-5-weight);
  }
  .astryx-heading[data-level='6'] {
    font-size: var(--text-heading-6-size);
    line-height: var(--text-heading-6-leading);
    font-weight: var(--text-heading-6-weight);
  }

  /* ---- sizeByTypeStyles + defaultWeightByTypeStyles（type=display-1/2/3） ----
   * 官方：builtin type 覆盖 level 的字号/行高，并采用该 type 的默认字重。
   * 自定义 type 不匹配这些选择器 → 保留 level 基线，视觉由主题层提供。 */
  .astryx-heading[data-type='display-1'] {
    font-size: var(--text-display-1-size);
    line-height: var(--text-display-1-leading);
    font-weight: var(--text-display-1-weight);
  }
  .astryx-heading[data-type='display-2'] {
    font-size: var(--text-display-2-size);
    line-height: var(--text-display-2-leading);
    font-weight: var(--text-display-2-weight);
  }
  .astryx-heading[data-type='display-3'] {
    font-size: var(--text-display-3-size);
    line-height: var(--text-display-3-leading);
    font-weight: var(--text-display-3-weight);
  }

  /* ---- weightStyles（data-weight 由 themeProps 反射，override 默认字重） ---- */
  .astryx-heading[data-weight='normal'] {
    font-weight: var(--font-weight-normal);
  }
  .astryx-heading[data-weight='medium'] {
    font-weight: var(--font-weight-medium);
  }
  .astryx-heading[data-weight='semibold'] {
    font-weight: var(--font-weight-semibold);
  }
  .astryx-heading[data-weight='bold'] {
    font-weight: var(--font-weight-bold);
  }

  /* ---- truncationStyles ---------------------------------------------------- */
  .astryx-heading.astryx-heading--truncate-single {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }
  .astryx-heading.astryx-heading--truncate-multi {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
  }

  /* ---- wordBreakStyles（仅截断时应用） ------------------------------------ */
  .astryx-heading.astryx-heading--break-word {
    word-break: normal;
    overflow-wrap: break-word;
  }
  .astryx-heading.astryx-heading--break-all {
    word-break: break-all;
  }

  /* ---- textWrapStyles ------------------------------------------------------ */
  .astryx-heading.astryx-heading--text-wrap-wrap {
    text-wrap: wrap;
  }
  .astryx-heading.astryx-heading--text-wrap-nowrap {
    text-wrap: nowrap;
  }
  .astryx-heading.astryx-heading--text-wrap-balance {
    text-wrap: balance;
  }
  .astryx-heading.astryx-heading--text-wrap-pretty {
    text-wrap: pretty;
  }

  /* ---- justifyStyles ------------------------------------------------------- */
  .astryx-heading.astryx-heading--justify-center {
    text-align: center;
  }
  .astryx-heading.astryx-heading--justify-end {
    text-align: end;
  }
  /* 官方 justifyStyles.start：声明保留满足 L3；官方 start 不加类（text-align 继承），
   * Heading 只在非 start 时输出 justify 修饰类，本规则不命中。 */
  .astryx-heading.astryx-heading--justify-start {
    text-align: start;
  }

  /* ---- capsizeStyles ------------------------------------------------------- */
  .astryx-heading.astryx-heading--capsize {
    text-box-edge: cap alphabetic;
    text-box-trim: trim-both;
    display: block;
  }

  /* ---- decorationStyles ---------------------------------------------------- */
  .astryx-heading.astryx-heading--strikethrough {
    text-decoration: line-through;
  }

  /* ---- truncationTooltipStyles.content（官方 text.stylex.ts 共享给 Text） --- */
  .astryx-text__truncation-tooltip-content {
    max-width: 300px;
    word-break: break-word;
  }
}
</style>
