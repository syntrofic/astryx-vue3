<template>
  <div
    ref="rootEl"
    v-bind="rootProps()"
    :data-testid="getDataTestId(props)" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Skeleton/Skeleton.tsx（265 行）+ index.ts

/**
 * @file Skeleton.vue
 * @input props：width / height / radius / index / xstyle，以及其余 attrs
 * @output 加载占位块：稳定类 `.astryx-skeleton`、`aria-hidden="true"`、
 *   内联 CSS 变量（宽度/高度/动画延迟）+ 类规则、圆角内部修饰类
 * @position 核心实现；被 Thumbnail 等组件复用
 *
 * 动态值形态（ADR-4）：官方 `dynamicStyles.dimensions/animationDelay` 经 StyleX
 * 编译为「内联 CSS 变量 + 类规则」，所以 Vue 版同样内联三个自定义属性：
 * `--astryx-skeleton-width` / `-height` / `-animation-delay`。
 *
 * 官方不把 `radius` 反射为 `data-*`（`themeProps('skeleton')` 无参数），
 * 因此圆角用内部修饰类 `astryx-skeleton--radius-*` 表达。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import type {SkeletonProps, SkeletonRadius} from './Skeleton.types';

defineOptions({name: 'Skeleton', inheritAttrs: false});

/** 官方常量：动画初始延迟 1000ms；多个骨架屏交错步长 100ms。 */
const DELAY_TIME = 1000;
const STAGGER_TIME = 100;

const props = withDefaults(defineProps<SkeletonProps>(), {
  width: '100%',
  height: '100%',
  radius: 3,
  index: 0,
});

/** 官方 `radiusStyles` 的键 → 内部修饰类（官方不反射 data-*）。 */
const RADIUS_CLASS: Record<string, string> = {
  none: 'astryx-skeleton--radius-none',
  '0': 'astryx-skeleton--radius-0',
  '1': 'astryx-skeleton--radius-1',
  '2': 'astryx-skeleton--radius-2',
  '3': 'astryx-skeleton--radius-3',
  '4': 'astryx-skeleton--radius-4',
  rounded: 'astryx-skeleton--radius-rounded',
};

/** 官方 `dynamicStyles.dimensions`：数字 → px，字符串原样。 */
function dimensionValue(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

function rootProps() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const theme = themeProps('skeleton');
  return {
    'aria-hidden': 'true' as const,
    ...theme,
    ...rest,
    class: cx(theme.class, radiusClass.value, props.className, callerClass as ClassInput),
    style: toStyle(rootStyle.value,
      callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties),
  };
}

/** 内联动态值：宽度 / 高度 / 动画延迟（官方 StyleX 动态样式的「类 + 变量」形态）。 */
const rootStyle = computed<CSSProperties>(() => {
  const style = {
    '--astryx-skeleton-width': dimensionValue(props.width),
    '--astryx-skeleton-height': dimensionValue(props.height),
    '--astryx-skeleton-animation-delay': `${DELAY_TIME + STAGGER_TIME * props.index}ms`,
  } as CSSProperties;
  return toStyle(style, props.xstyle) as CSSProperties;
});

/** 圆角内部修饰类（`radiusStyles[radiusProp]`）。 */
const radiusClass = computed(() => RADIUS_CLASS[String(props.radius as SkeletonRadius)]);
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({root, animate}) + radiusStyles + dynamicStyles —— 逐条照抄。 */
  .astryx-skeleton {
    /* dynamicStyles.dimensions：官方编译为「类规则 + 内联变量」（ADR-4）。 */
    width: var(--astryx-skeleton-width);
    height: var(--astryx-skeleton-height);
    background-color: var(--color-skeleton);
    opacity: 0.25;
  }

  /* 官方 prefers-contrast: more：提高占位块对比度。 */
  @media (prefers-contrast: more) {
    .astryx-skeleton {
      background-color: color-mix(in srgb, var(--color-skeleton), var(--color-text-primary) 30%);
    }
  }

  /* 官方 forced-colors：系统色保留占位块可见性（WCAG 1.4.11）。 */
  @media (forced-colors: active) {
    .astryx-skeleton {
      background-color: GrayText;
      opacity: 1;
    }
  }

  /* 官方 styles.animate：0.25 → 0.925 十级阶梯脉冲（alternate 往返）。 */
  .astryx-skeleton {
    animation-direction: alternate;
    /* 循环读取主题 tempo 之前的时长（官方注释 spec:AST-108 FR4）。 */
    animation-duration: var(--_astryx-pre-tempo-duration-medium-max, var(--duration-medium-max));
    animation-iteration-count: infinite;
    animation-name: skeleton-fade;
    animation-timing-function: linear;
    /* dynamicStyles.animationDelay：官方编译为「类规则 + 内联变量」。 */
    animation-delay: var(--astryx-skeleton-animation-delay);
  }

  /* 官方 reduced-motion：停掉脉冲，静态占位块仍然读作加载中。 */
  @media (prefers-reduced-motion: reduce) {
    .astryx-skeleton {
      animation-name: none;
    }
  }

  /* 官方 radiusStyles —— 每个键一条声明（none 为 0；0-4 走 token；rounded 全圆）。 */
  .astryx-skeleton--radius-none {
    border-radius: 0;
  }

  .astryx-skeleton--radius-0 {
    border-radius: var(--radius-none);
  }

  .astryx-skeleton--radius-1 {
    border-radius: var(--radius-inner);
  }

  .astryx-skeleton--radius-2 {
    border-radius: var(--radius-element);
  }

  .astryx-skeleton--radius-3,
  .astryx-skeleton--radius-4 {
    border-radius: var(--radius-container);
  }

  .astryx-skeleton--radius-rounded {
    border-radius: var(--radius-full);
  }

  /* 官方 skeletonFade keyframes —— 十级阶梯逐帧照抄（去 hash 同名）。 */
  @keyframes skeleton-fade {
    0% {
      opacity: 0.25;
    }
    9.99% {
      opacity: 0.25;
    }
    10% {
      opacity: 0.325;
    }
    19.99% {
      opacity: 0.325;
    }
    20% {
      opacity: 0.4;
    }
    29.99% {
      opacity: 0.4;
    }
    30% {
      opacity: 0.475;
    }
    39.99% {
      opacity: 0.475;
    }
    40% {
      opacity: 0.55;
    }
    49.99% {
      opacity: 0.55;
    }
    50% {
      opacity: 0.625;
    }
    59.99% {
      opacity: 0.625;
    }
    60% {
      opacity: 0.7;
    }
    69.99% {
      opacity: 0.7;
    }
    70% {
      opacity: 0.775;
    }
    79.99% {
      opacity: 0.775;
    }
    80% {
      opacity: 0.85;
    }
    89.99% {
      opacity: 0.85;
    }
    90% {
      opacity: 0.925;
    }
    100% {
      opacity: 0.925;
    }
  }
}
</style>
