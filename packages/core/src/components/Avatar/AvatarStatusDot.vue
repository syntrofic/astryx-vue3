<template>
  <div :ref="setRootEl" v-bind="rootAttrs()">
    <RenderStatus v-slot="{icon, glyphShape}">
      <span
        v-if="icon !== undefined"
        aria-hidden="true"
        class="astryx-avatar-status-dot__icon"
        :style="iconStyle">
        <StatusIcon :value="icon" />
      </span>
      <svg
        v-else-if="glyphShape"
        aria-hidden="true"
        :viewBox="viewBox"
        :width="field"
        :height="field"
        fill="none"
        v-bind="themeProps('avatar-status-dot-glyph', {shape: glyphShape})">
        <circle
          v-if="glyphShape === 'ring'"
          :cx="center"
          :cy="center"
          :r="ringRadius"
          fill="none"
          stroke="currentColor"
          :stroke-width="stroke" />
        <line
          v-else
          :x1="minusX1"
          :y1="center"
          :x2="minusX2"
          :y2="center"
          stroke="currentColor"
          :stroke-width="stroke"
          stroke-linecap="round" />
      </svg>
    </RenderStatus>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/AvatarStatusDot.tsx（381 行）

/**
 * @file AvatarStatusDot.vue
 * @input variant / label / 默认插槽（icon）
 * @output 随 Avatar 尺寸自动缩放的状态指示点
 * @position Avatar 的子组件；从上下文读取头像尺寸。
 *
 * 官方来源：`src/Avatar/AvatarStatusDot.tsx`。关键点：
 * - 尺寸分档（不是连续比例）：头像 ≤36px → 点 10 / 边 1 / 无图标；40–72px →
 *   20 / 2 / 12；≥96px → 32 / 4 / 18。
 * - variant 同时表达颜色与内置形状 glyph（实心点 / 圆环 / 横杠），状态不只靠颜色
 *   区分（WCAG 1.4.1）；用户 icon 会替换内置 glyph，最小档位不渲染 icon。
 * - label 通过 `AvatarStatusLabelContext` 上报给 Avatar，由 Avatar 合成可访问名
 *   （根元素 `role="img"` 会裁剪后代语义）；独立使用时自身 `role="img"`。
 * - 动态尺寸照官方形态：类规则 `width/height/border-width: var(...)` + 内联变量（ADR-4）。
 *
 * Vue 映射：官方 `icon`（ReactNode）→ **默认插槽**；其余 BaseProps 走 attrs 透传。
 */

import {computed, defineComponent, onBeforeUnmount, ref, useAttrs, useSlots, watch, normalizeStyle} from 'vue';
import type {CSSProperties, VNodeChild} from 'vue';
import {isHTMLElement} from '../../composables/nodeType';
import {useElementRef} from '../../composables/useMergedRefs';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import {resolveRenderableSlot} from '../../utils/renderableSlot';
import {useAvatarSize, useAvatarStatusLabelTarget} from './Avatar.context';
import type {
  AvatarStatusDotProps,
  AvatarStatusDotVariant,
} from './AvatarStatusDot.types';

defineOptions({name: 'AstryxAvatarStatusDot', inheritAttrs: false});

const props = withDefaults(defineProps<AvatarStatusDotProps>(), {
  variant: 'success',
});

const attrs = useAttrs();
const slots = useSlots();
const rootEl = ref<HTMLDivElement | null>(null);
const avatarSize = useAvatarSize();
const statusLabelTarget = useAvatarStatusLabelTarget();

/** 官方 `resolveStatusDotSize`：按头像尺寸返回点尺寸、边框、图标尺寸与档位。 */
type StatusDotSizeTier = 'small' | 'medium' | 'large';

function resolveStatusDotSize(avatarSizePx: number): {
  dotSize: number;
  borderWidth: number;
  iconSize: number;
  tier: StatusDotSizeTier;
} {
  if (avatarSizePx <= 36) {
    return {dotSize: 10, borderWidth: 1, iconSize: 0, tier: 'small'};
  }
  if (avatarSizePx <= 72) {
    return {dotSize: 20, borderWidth: 2, iconSize: 12, tier: 'medium'};
  }
  return {dotSize: 32, borderWidth: 4, iconSize: 18, tier: 'large'};
}

const statusDotSize = computed(() => resolveStatusDotSize(avatarSize.value));

/** 内置形状 glyph：ring（中性）/ minus（错误）；success 保持实心点。 */
type AvatarStatusDotGlyphShape = 'ring' | 'minus';

const glyphShapeMap: Partial<
  Record<AvatarStatusDotVariant, AvatarStatusDotGlyphShape>
> = {
  neutral: 'ring',
  error: 'minus',
};

/** 各档位的 glyph 描边宽度（px）。 */
const GLYPH_STROKE_WIDTH: Record<StatusDotSizeTier, number> = {
  small: 1,
  medium: 1.5,
  large: 2,
};

/** 横杠跨度占内域的比例（cap 到 cap）。 */
const MINUS_BAR_SPAN = 0.75;

const StatusIcon = defineComponent({
  props: ['value'],
  setup: props => () => props.value as VNodeChild,
});
const RenderStatus = defineComponent({
  setup: (_, {slots: renderSlots}) => () => {
    const icon = statusDotSize.value.iconSize > 0
      ? resolveRenderableSlot(slots.default) ?? (isRenderable(props.icon) ? props.icon : undefined)
      : undefined;
    return renderSlots.default?.({
      icon,
      glyphShape: icon === undefined ? glyphShapeMap[props.variant] : undefined,
    });
  },
});

const field = computed(
  () => statusDotSize.value.dotSize - statusDotSize.value.borderWidth * 2,
);
const stroke = computed(() => GLYPH_STROKE_WIDTH[statusDotSize.value.tier]);
const center = computed(() => field.value / 2);
const viewBox = computed(() => `0 0 ${field.value} ${field.value}`);
const ringRadius = computed(() => (field.value - stroke.value) / 2);
const minusX1 = computed(
  () => (field.value * (1 - MINUS_BAR_SPAN)) / 2 + stroke.value / 2,
);
const minusX2 = computed(
  () => (field.value * (1 + MINUS_BAR_SPAN)) / 2 - stroke.value / 2,
);

/** 根元素动态尺寸内联变量（类规则读取；ADR-4「类 + 变量」形态）。 */
const sizeStyle = computed<CSSProperties>(() => {
  const {dotSize, borderWidth} = statusDotSize.value;
  const style: Record<string, string> = {
    '--astryx-avatar-status-dot-width': `${dotSize}px`,
    '--astryx-avatar-status-dot-height': `${dotSize}px`,
    '--astryx-avatar-status-dot-border-width': `${borderWidth}px`,
  };
  return style as CSSProperties;
});

const iconStyle = computed<CSSProperties>(() => {
  const {iconSize} = statusDotSize.value;
  const style: Record<string, string> = {
    '--astryx-avatar-status-dot-icon-width': `${iconSize}px`,
    '--astryx-avatar-status-dot-icon-height': `${iconSize}px`,
  };
  return style as CSSProperties;
});

function rootAttrs() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const theme = themeProps('avatar-status-dot', {variant: props.variant});
  const {class: themeClass, ...themeData} = theme;
  // 官方顺序：`{...props}` 先展开，label 派生的 role/aria-label 在其后（覆盖调用方），
  // 最后是 mergeProps(themeProps, stylex(...), className, style)。
  const out: Record<string, unknown> = {...rest, ...themeData};
  if (props.label) {
    out.role = 'img';
    out['aria-label'] = props.label;
  }
  out.class = cx(themeClass, props.className, consumerClass);
  const mergedStyle = toStyle(
    sizeStyle.value,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  if (mergedStyle) out.style = mergedStyle;
  return out;
}

// 官方通过 callback ref 在 commit 阶段把 label 写进 Avatar 的盒子；Vue 用
// shallowReactive 盒子 + 同步写入 + watch 覆盖后续变化。
if (statusLabelTarget) {
  statusLabelTarget.label = props.label;
  watch(
    () => props.label,
    label => {
      statusLabelTarget.label = label;
    },
  );
  onBeforeUnmount(() => {
    statusLabelTarget.label = undefined;
  });
}

function setRootEl(value: unknown): void {
  rootEl.value = isHTMLElement(value) ? value as HTMLDivElement : null;
}

useElementRef(() => rootEl.value, () => props.elementRef);

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 AvatarStatusDot.tsx styles.dot + dynamicStyles.size：动态尺寸是
     「类 + 内联变量」形态（ADR-4），因此 width/height/border-width 读变量。 */
  .astryx-avatar-status-dot {
    border-radius: var(--radius-full);
    border-style: solid;
    border-color: var(--color-background-surface);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--astryx-avatar-status-dot-width);
    height: var(--astryx-avatar-status-dot-height);
    border-width: var(--astryx-avatar-status-dot-border-width);
  }

  /* 官方 variantStyleMap：每个 variant 同时设置底色与墨色，glyph/icon 一律 currentColor。 */
  .astryx-avatar-status-dot[data-variant='success'] {
    background-color: var(--color-success);
    color: var(--color-on-success);
  }

  .astryx-avatar-status-dot[data-variant='neutral'] {
    background-color: var(--color-background-surface);
    color: var(--color-text-secondary);
  }

  .astryx-avatar-status-dot[data-variant='error'] {
    background-color: var(--color-error);
    color: var(--color-on-error);
  }

  /* 官方 styles.icon + dynamicStyles.iconSize（图标外壳）。 */
  .astryx-avatar-status-dot__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
    width: var(--astryx-avatar-status-dot-icon-width);
    height: var(--astryx-avatar-status-dot-icon-height);
  }
}
</style>
