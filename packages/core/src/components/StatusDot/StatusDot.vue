<template>
  <Tooltip v-if="tooltip" :content="tooltip">
    <span ref="rootEl" v-bind="dotProps()"><StatusIcon /></span>
  </Tooltip>
  <span v-else ref="rootEl" v-bind="dotProps()"><StatusIcon /></span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/StatusDot/StatusDot.tsx（289 行）+ index.ts

/**
 * @file StatusDot.vue
 * @input props：variant / label / isPulsing / tooltip / icon / xstyle，以及其余 attrs
 * @output 固定 8px 状态点：`<span role="img" aria-label>`，稳定类 `.astryx-status-dot`
 *   + `data-variant` 反射；脉冲动画（尊重 reduced-motion）；可选内部图标
 * @position 核心实现；被业务与其它组件消费
 *
 * `tooltip` prop 复用已移植的 Tooltip 组件（元素 children 路径）：
 * 官方 SSR 的 display:contents 锚点 div + 空 `<template>` 占位由 Tooltip 产出，
 * 浮层的 hover/focus 延迟与 role="tooltip" 语义一并生效。
 */

import {defineComponent, h, normalizeStyle, useAttrs, useSlots, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import {resolveRenderableSlot} from '../../utils/renderableSlot';
import type {ClassInput} from '../../utils';
import {Tooltip} from '../Tooltip';
import type {StatusDotProps} from './StatusDot.types';

defineOptions({name: 'StatusDot', inheritAttrs: false});

const props = defineProps<StatusDotProps>();

const attrs = useAttrs();
const slots = useSlots();
const rootEl = useTemplateRef<HTMLSpanElement>('rootEl');

const StatusIcon = defineComponent({
  setup: () => () => {
    const icon = resolveRenderableSlot(slots.icon) ?? props.icon;
    if (!isRenderable(icon)) return null;
    return h('span', {class: 'astryx-status-dot__icon', 'aria-hidden': 'true'}, [icon]);
  },
});

/**
 * 点元素属性：稳定类 + `data-variant`（`themeProps('status-dot', {variant})`）+
 * 脉冲内部修饰类 + 调用方 attrs（官方 `...props` 最后展开，可覆盖反射属性）。
 */
function dotProps(): Record<string, unknown> {
  const {class: themeClass, ...themeData} = themeProps('status-dot', {
    variant: props.variant,
  });
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const style = toStyle(
    props.xstyle,
    normalizeStyle([consumerStyle]) as CSSProperties,
  );
  return {
    role: 'img',
    'aria-label': props.label,
    ...themeData,
    ...rest,
    class: cx(
      themeClass,
      props.isPulsing && 'astryx-status-dot--pulsing',
      props.className,
      consumerClass as ClassInput,
    ),
    ...(style !== undefined ? {style} : {}),
  };
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({base, pulsing, reducedMotion, icon}) —— 逐条照抄。 */
  .astryx-status-dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    flex-shrink: 0;
    width: 8px;
    height: 8px;
  }

  /* 官方 pulsing：2s ease-in-out 无限脉冲。 */
  .astryx-status-dot--pulsing {
    animation-name: status-dot-pulse;
    animation-duration: 2s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }

  /* 官方 reducedMotion：用户要求减少动效时关掉脉冲（静态点仍可读）。 */
  @media (prefers-reduced-motion: reduce) {
    .astryx-status-dot--pulsing {
      animation-name: none;
    }
  }

  /* 官方 icon：调用方图标占满 8px 场，并以 currentColor（变体 ink）绘制。 */
  .astryx-status-dot__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
    width: 8px;
    height: 8px;
  }

  /* 官方 variants：每项同时设置底盘色与 ink 色（currentColor 永不漂移）。 */
  .astryx-status-dot[data-variant='success'] {
    background-color: var(--color-icon-success);
    color: var(--color-background-surface);
  }

  .astryx-status-dot[data-variant='warning'] {
    background-color: var(--color-icon-warning);
    color: var(--color-background-surface);
  }

  .astryx-status-dot[data-variant='error'] {
    background-color: var(--color-icon-error);
    color: var(--color-background-surface);
  }

  .astryx-status-dot[data-variant='accent'] {
    background-color: var(--color-accent);
    color: var(--color-on-accent);
  }

  .astryx-status-dot[data-variant='neutral'] {
    background-color: var(--color-icon-secondary);
    color: var(--color-background-surface);
  }

  /* 语义色在 forced-colors 下用 CanvasText 轮廓保住形状（官方逐条照抄）。 */
  @media (forced-colors: active) {
    .astryx-status-dot[data-variant='success'],
    .astryx-status-dot[data-variant='warning'],
    .astryx-status-dot[data-variant='error'] {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }


  /* 官方 pulseKeyframes —— 逐帧照抄（去 hash 同名）。 */
  @keyframes status-dot-pulse {
    0% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
    100% {
      opacity: 1;
    }
  }
}
</style>
