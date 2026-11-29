<template>
  <span ref="el" v-bind="rootAttrs()">
    <template v-if="hasChildren()">
      <slot />
    </template>
    <span v-else-if="isChecked" v-bind="dotAttrs" />
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/RadioIndicator.tsx（223 行）

/**
 * @file RadioIndicator.vue
 * @input props（见 Indicator.types.ts `RadioIndicatorProps`）：state / size /
 *   isDisabled / xstyle；默认插槽等价官方 `children`
 * @output 默认的 radio 视觉：圆圈 chrome + 选中时的实心点；
 *   根元素稳定类 `.astryx-radio-indicator` + `data-size` / `data-checked`(checked) /
 *   `data-disabled`(disabled)；内部稳定类 `.astryx-radio-indicator-dot`（带 data-size）
 * @position Indicator 目录内部组件（**内部件，不承诺公开 API**）；被 RadioList /
 *   DropdownMenuRadioItem 复用，也经统一入口 `Indicator.vue` 暴露。
 *
 * 行为逐条对齐官方：
 * - **两个状态都画**：未选中是空圈 —— 这正是它能顶替 checkmark 出现在
 *   「选中才画」的位置的原因。
 * - radio 没有 partial 状态；除 `unchecked` 外都读作选中。
 * - 装饰性（`aria-hidden`），宿主保留 input / role / 焦点 / 键盘。
 * - 交互态通过祖先 `data-astryx-indicator-scope` + `:hover` 驱动（见 indicatorScope.ts）。
 */

import {computed, ref, useAttrs, useSlots, type StyleValue} from 'vue';
import {cx, themeProps, type ClassInput, type XStyle} from '../../utils';
import {useElementRef} from '../../composables/useMergedRefs';
import {hasRenderableSlot, mergeIndicatorStyle} from './indicatorInternals';
import type {RadioIndicatorProps} from './Indicator.types';

defineOptions({name: 'AstryxRadioIndicator', inheritAttrs: false});

const props = withDefaults(defineProps<RadioIndicatorProps>(), {
  size: 'md',
  isDisabled: false,
});

const attrs = useAttrs();
const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});
useElementRef(() => el.value, () => props.elementRef);
const slots = useSlots();

/** radio 没有 partial：除 `unchecked` 外都读作选中（官方同款）。 */
const isChecked = computed(() => props.state !== 'unchecked');

// ---------------------------------------------------------------------------
// 主题契约：官方 themeProps('radio-indicator', {size, checked, disabled})
// ---------------------------------------------------------------------------
const themed = computed(() =>
  themeProps('radio-indicator', {
    size: props.size,
    checked: isChecked.value ? 'checked' : null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);
const themedData = computed(() => {
  const {class: _class, ...data} = themed.value;
  return data as Record<string, unknown>;
});

/** 根属性顺序与官方一致：rest → aria-hidden → themeProps → className/style。 */
function rootAttrs(): Record<string, unknown> {
  const {class: _class, style: _style, ...out} = attrs;
  out['aria-hidden'] = 'true';
  Object.assign(out, themedData.value);
  const classText = cx(themed.value.class, props.className, attrs.class as ClassInput);
  if (classText) out['class'] = classText;
  const style = mergeIndicatorStyle(
    props.xstyle as XStyle,
    attrs.style as StyleValue | undefined,
  );
  if (style !== undefined) out['style'] = style;
  return out;
}

const dotAttrs = computed(() =>
  themeProps('radio-indicator-dot', {size: props.size}),
);

function hasChildren(): boolean {
  return hasRenderableSlot(slots);
}
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 RadioIndicator.tsx :: styles.circle / circleSizeStyles / 状态样式
   * ======================================================================== */
  .astryx-radio-indicator {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-width: var(--border-width);
    border-style: solid;
    /* 圆标的是 radio，因此忽略 --radius-full：50% 在尺寸规则给出的方块上就是圆。 */
    border-radius: 50%;
    transition-property: background-color, border-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-radio-indicator {
      transition-duration: 0s;
    }
  }

  .astryx-radio-indicator[data-size='sm'] {
    width: 20px;
    height: 20px;
  }
  .astryx-radio-indicator[data-size='md'] {
    width: 24px;
    height: 24px;
  }

  /* styles.unchecked：空圈 */
  .astryx-radio-indicator:not([data-checked]) {
    border-color: var(--color-border-emphasized);
    background-color: var(--color-background-surface);
  }

  /* styles.checked */
  .astryx-radio-indicator[data-checked='checked'] {
    border-color: var(--color-accent);
    background-color: var(--color-accent);
  }

  /* styles.disabled */
  .astryx-radio-indicator[data-disabled='disabled'] {
    opacity: 0.5;
    border-color: var(--color-border);
  }

  /* styles.disabledUnchecked */
  .astryx-radio-indicator[data-disabled='disabled']:not([data-checked]) {
    background-color: var(--color-background-muted);
  }

  /* 官方 stylex.when.ancestor(':hover', indicatorScope) 的 Vue 等价物。
     选择器形状与 StyleX 编译输出一致：祖先条件收进元素自身复合选择器的
     `:where()`（`.xA:where(.xMarker:hover *)`），而不是后代组合器——两者选中
     同一批元素，但 `:where()` 零特异性，条件规则与静止规则同特异性、靠
     源码序决胜负（官方 triple-class 的 `:not(#\\#)` hack 在扁平语义 CSS 里
     不需要）。禁用覆盖规则各多一个 data 属性/:not()，特异性因此仍高一级。 */
  @media (hover: hover) {
    .astryx-radio-indicator:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: color-mix(in srgb, var(--color-border-emphasized), var(--color-tint-hover) 20%);
      background-color: color-mix(in srgb, var(--color-background-surface), var(--color-tint-hover) 5%);
    }
    .astryx-radio-indicator[data-checked='checked']:where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
      background-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
    }
    .astryx-radio-indicator[data-disabled='disabled'][data-checked]:where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *),
    .astryx-radio-indicator[data-disabled='disabled']:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: var(--color-border);
    }
    .astryx-radio-indicator[data-disabled='disabled']:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      background-color: var(--color-background-muted);
    }
  }

  /* ==========================================================================
   * 官方 styles.dot / dotSizeStyles
   * ======================================================================== */
  .astryx-radio-indicator-dot {
    border-radius: 50%;
    background-color: var(--color-on-accent);
  }
  /* Forced colors 会剥掉 painted background，选中点会消失；CanvasText 让它在
     Canvas 圆圈填充上仍可感知（WCAG 1.4.11）。 */
  @media (forced-colors: active) {
    .astryx-radio-indicator-dot {
      background-color: CanvasText;
    }
  }
  /* 点保持占圈的比例：百分比读内容盒，因此先把边框加回来。 */
  .astryx-radio-indicator-dot[data-size='sm'] {
    width: calc((100% + 2 * var(--border-width)) * 8 / 20);
    height: calc((100% + 2 * var(--border-width)) * 8 / 20);
  }
  .astryx-radio-indicator-dot[data-size='md'] {
    width: calc((100% + 2 * var(--border-width)) * 10 / 24);
    height: calc((100% + 2 * var(--border-width)) * 10 / 24);
  }
  /* 支持 round() 的浏览器把比例取整到整像素（Chromium 会把分数尺寸的点画成
     圆角方块）；放在 @supports 里，不支持时保留精确比例而不是丢弃声明。 */
  @supports (width: round(1px, 1px)) {
    .astryx-radio-indicator-dot[data-size='sm'] {
      width: round(calc((100% + 2 * var(--border-width)) * 8 / 20), 1px);
      height: round(calc((100% + 2 * var(--border-width)) * 8 / 20), 1px);
    }
    .astryx-radio-indicator-dot[data-size='md'] {
      width: round(calc((100% + 2 * var(--border-width)) * 10 / 24), 1px);
      height: round(calc((100% + 2 * var(--border-width)) * 10 / 24), 1px);
    }
  }
}
</style>
