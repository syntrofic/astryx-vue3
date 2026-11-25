<template>
  <div ref="rootEl" v-bind="rootThemeProps" :class="className" :style="rootStyle">
    <div
      class="astryx-aspect-ratio__child"
      :data-astryx-aspect-ratio-override="fit">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, useTemplateRef} from 'vue';
import type {CSSProperties, VNodeChild} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {cssVar, themeProps, toStyle} from '../../utils';
import type {AspectRatioProps} from './AspectRatio.types';

/**
 * AspectRatio — 为子元素维持固定宽高比。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/AspectRatio/AspectRatio.tsx`。
 * DOM 契约（与官方逐字符一致）：
 * - 根元素：`class="astryx-aspect-ratio"` + `data-shape="rectangle|ellipse"`
 * - 内层：`data-astryx-aspect-ratio-override="cover|contain|center"`（仅在传入时）
 * - 比值：内联 CSS 变量 `--astryx-aspect-ratio` + 类规则 `aspect-ratio: var(...)`（ADR-4）
 *
 * `inheritAttrs` 保持默认 `true`：`class` / `style` / `id` / `aria-*` / `data-*` /
 * 原生事件都透传到根元素（ADR-5）。
 */
defineOptions({name: 'AspectRatio', inheritAttrs: true});

const props = withDefaults(defineProps<AspectRatioProps>(), {
  shape: 'rectangle',
});
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineSlots<{default(): VNodeChild}>();
useElementRef(() => rootEl.value, () => props.elementRef);
defineExpose({el: rootEl});

/** 稳定类名 + 主题 data 属性（`themeProps('aspect-ratio', {shape})`）。 */
const rootThemeProps = computed(() => themeProps('aspect-ratio', {shape: props.shape}));

/**
 * 动态比值：内联 CSS 变量，`aspect-ratio` 声明留在 `@layer astryx-base` 的类规则里，
 * 这样消费者的无层 CSS / 后来的层可以覆写（ADR-4）。`xstyle` 合并在其后，
 * 与官方 `mergeProps(..., xstyle, ..., style)` 的“后者覆盖前者”一致。
 */
const rootStyle = computed<CSSProperties | undefined>(() => {
  const ratioVar = cssVar('aspect-ratio');
  return toStyle({[ratioVar]: String(props.ratio)} as CSSProperties, props.xstyle);
});
</script>

<style>
@layer astryx-base {
  /* 官方 stylex.create({container, ellipse, child, childCenter, childFill,
     childCover, childContain}) + dynamicStyles.ratio。 */
  .astryx-aspect-ratio {
    /* dynamicStyles.ratio(ratio)：官方编译为 `aspect-ratio: var(--x-aspectRatio)`
       并把变量内联在元素上；这里用可读变量名，行为等价（ADR-4）。 */
    aspect-ratio: var(--astryx-aspect-ratio);
    position: relative;
    width: 100%;
    overflow: clip;
    min-height: 0;
    flex-shrink: 0;
  }

  .astryx-aspect-ratio[data-shape='ellipse'] {
    /* 50% 在两条轴上都跟随盒子尺寸，所以裁剪尊重 ratio：
       1:1 为正圆，非正方形比例为椭圆。 */
    border-radius: 50%;
  }

  .astryx-aspect-ratio__child {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    width: 100%;
    height: 100%;
  }

  /* fit="center"：由包装层在子元素自然尺寸下居中，子元素本身不加样式。 */
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='center'] {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* cover/contain 必须给子元素本身加样式（object-fit 只对替换元素生效），
     StyleX 没有子选择器；官方用 `:not([stylex-hack])` 逃生舱表达直接子元素，
     这里翻译成 `> *`（契约 §3.5）。 */
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='cover'] > *,
  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='contain'] > * {
    width: 100%;
    height: 100%;
  }

  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='cover'] > :is(img, video) {
    object-fit: cover;
  }

  .astryx-aspect-ratio__child[data-astryx-aspect-ratio-override='contain'] > :is(img, video) {
    object-fit: contain;
  }
}
</style>
