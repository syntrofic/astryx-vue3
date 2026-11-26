<template>
  <component :is="isButton ? 'button' : 'span'" ref="rootEl" v-bind="rootAttrs()">
    <slot><OverflowContent /></slot>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AvatarGroup/AvatarGroupOverflow.tsx（245 行）

/**
 * @file AvatarGroupOverflow.vue
 * @input count / onClick / xstyle；默认插槽（自定义计数字符串）
 * @output AvatarGroup 末尾的溢出指示器：默认 `+N`，可点击时渲染为按钮
 * @position AvatarGroup 的槽组件；未在组内时用默认 md/circle。
 *
 * 官方来源：`src/AvatarGroup/AvatarGroupOverflow.tsx`。关键点：
 * - 尺寸随组尺寸缩放：`min-width` / `height` = 头像尺寸 + 2×2px 边框，
 *   短计数（+5）为圆形，长计数（+4912）靠 padding 长成胶囊。
 * - 字号 `max(--text-supporting-size, s × 0.35)`，永远不低于 12px 可读下限。
 * - 有 `onClick` → `<button type="button">` + `[data-avatar-item]` + pressable 标记；
 *   否则 `<span role="img">`。
 * - 形状跟随组的 shape（共享 `--_avatar-radius` 变量）。
 *
 * 动态值照官方形态：类规则读 `var(...)`，值由内联变量提供（ADR-4）。
 */

import {computed, defineComponent, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {usePressFeedback} from '../../composables';
import {useElementRef} from '../../composables/useMergedRefs';
import {resolveSize} from '../Avatar';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/AvatarGroup/AvatarGroupOverflow.generated';
import {useAvatarGroup} from './AvatarGroupContext';
import type {AvatarGroupOverflowProps} from './AvatarGroupOverflow.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxAvatarGroupOverflow', inheritAttrs: false});

const props = withDefaults(defineProps<AvatarGroupOverflowProps>(), {children: undefined});

/** 官方 BORDER_WIDTH = 2；OVERFLOW_FONT_RATIO = 0.35。 */
const BORDER_WIDTH = 2;
const OVERFLOW_FONT_RATIO = 0.35;

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLElement>('rootEl');

const t = useComponentTranslator();
const group = useAvatarGroup();
const size = computed(() => group.value?.size ?? 'md');
const shape = computed(() => group.value?.shape ?? 'circle');
const numericSize = computed(() => group.value?.numericSize ?? resolveSize('md'));
const overlap = computed(() => group.value?.overlap ?? 0);

const isButton = computed(() => props.onClick != null);
const pressable = usePressFeedback();

// 官方 count 是普通数字，文档形状是 `total - visibleCount`（列表短于切片时会为负）；
// clamp 避免渲染 "+-3"。
const safeCount = computed(() => Math.max(0, props.count));

const OverflowContent = defineComponent({
  setup: () => () => props.children ?? `+${safeCount.value}`,
});

/** 官方 `ariaLabel || t('@astryx.avatarGroup.overflow', {count})`（`{count, number} more`）。 */
const label = computed(
  () =>
    (attrs['aria-label'] as string | undefined) ||
    t('@astryx.avatarGroup.overflow', {count: safeCount.value}),
);

const theme = computed(() =>
  themeProps('avatar-group-overflow', {
    size: size.value,
    shape: shape.value,
  }),
);

const inlineVars = computed(() => {
  const style: Record<string, string> = {
    '--astryx-avatar-group-overflow-min-width': `${
      numericSize.value + BORDER_WIDTH * 2
    }px`,
    '--astryx-avatar-group-overflow-height': `${
      numericSize.value + BORDER_WIDTH * 2
    }px`,
    '--astryx-avatar-group-overflow-font-size': `max(var(--text-supporting-size), ${
      numericSize.value * OVERFLOW_FONT_RATIO
    }px)`,
    '--astryx-avatar-group-overlap': `${-overlap.value}px`,
  };
  return style as CSSProperties;
});

function rootAttrs() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  const out: Record<string, unknown> = isButton.value
    ? {
        type: 'button',
        onClick: props.onClick,
        ...rest,
        ...themeData,
        'aria-label': label.value,
        'data-avatar-item': '',
        ...pressable,
      }
    : {
        role: 'img',
        ...rest,
        ...themeData,
        'aria-label': label.value,
      };
  out.class = cx(
    themeClass,
    isButton.value && 'astryx-avatar-group-overflow--button',
    props.className,
    consumerClass,
  );
  const mergedStyle = toStyle(
    inlineVars.value,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  if (mergedStyle) out.style = mergedStyle;
  return out;
}

useElementRef(() => rootEl.value, () => props.elementRef);

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 AvatarGroupOverflow.tsx styles.base + dynamicStyles.size/fontSize。
     `--_avatar-radius` 与 Avatar 共享（shapeStyles），由 data-shape 规则提供。 */
  .astryx-avatar-group-overflow {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--_avatar-radius);
    background-color: var(--color-background-surface);
    color: var(--color-text-secondary);
    font-family: var(--font-family-body);
    font-weight: var(--font-weight-medium);
    user-select: none;
    border-width: 2px;
    border-style: solid;
    border-color: var(--color-background-surface);
    box-sizing: border-box;
    padding-inline: var(--spacing-2);
    background-image: linear-gradient(var(--color-neutral), var(--color-neutral));
    margin-inline-start: var(--_avatar-group-overlap);
    --_avatar-group-overlap: var(--astryx-avatar-group-overlap);
    min-width: var(--astryx-avatar-group-overflow-min-width);
    height: var(--astryx-avatar-group-overflow-height);
    font-size: var(--astryx-avatar-group-overflow-font-size);
    line-height: var(--text-supporting-leading);
  }

  /* 官方 shapeStyles[shape]（Avatar 与 Overflow 共用同一组变量映射）。 */
  .astryx-avatar-group-overflow[data-shape='circle'] {
    --_avatar-radius: var(--radius-full);
  }

  .astryx-avatar-group-overflow[data-shape='rounded'] {
    --_avatar-radius: var(--radius-element);
  }

  .astryx-avatar-group-overflow[data-shape='square'] {
    --_avatar-radius: var(--radius-none);
  }

  /* 官方 styles.button + focusOutlineProps.focusVisible + interactionOverlayStyles
     .backgroundImageOnNeutral（-N 按钮的 hover/press 覆盖层与键盘焦点环）。
     仅渲染 button 分支时才带本 modifier。 */
  .astryx-avatar-group-overflow--button {
    cursor: pointer;
    padding-block: 0;
  }

  .astryx-avatar-group-overflow--button:is(
    :disabled,
    [aria-disabled='true']
  ) {
    cursor: default;
  }

  .astryx-avatar-group-overflow--button:where(
    :not(:disabled, [aria-disabled='true'])
  ):active {
    background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed)), linear-gradient(var(--color-neutral), var(--color-neutral));
  }

  @media (hover: hover) {
    .astryx-avatar-group-overflow--button:where(
      :not(:disabled, [aria-disabled='true'])
    ):hover {
      background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover)), linear-gradient(var(--color-neutral), var(--color-neutral));
    }

    .astryx-avatar-group-overflow--button:where(
      :not(:disabled, [aria-disabled='true'])
    ):active {
      background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed)), linear-gradient(var(--color-neutral), var(--color-neutral));
    }
  }

  .astryx-avatar-group-overflow--button:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
}
</style>
