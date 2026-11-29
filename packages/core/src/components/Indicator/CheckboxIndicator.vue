<template>
  <span ref="el" v-bind="rootAttrs()">
    <template v-if="hasChildren()">
      <slot />
    </template>
    <template v-else>
      <svg v-bind="checkmarkAttrs" viewBox="0 0 10 10">
        <path
          d="M8.5 2.5L4 7.5L1.5 5"
          stroke="currentColor"
          stroke-width="1.5"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round" />
      </svg>
      <span v-bind="dashAttrs" />
    </template>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/CheckboxIndicator.tsx（264 行）

/**
 * @file CheckboxIndicator.vue
 * @input props（见 Indicator.types.ts `CheckboxIndicatorProps`）：state / size /
 *   isDisabled / xstyle；默认插槽等价官方 `children`
 * @output 默认的复选框视觉：方盒 chrome + 勾 / 不确定横杠；
 *   根元素稳定类 `.astryx-checkbox-indicator` + `data-size` / `data-checked`(checked |
 *   indeterminate) / `data-disabled`(disabled)；内部稳定类
 *   `.astryx-checkbox-indicator-check` / `.astryx-checkbox-indicator-dash`（各带 data-size）
 * @position Indicator 目录内部组件（**内部件，不承诺公开 API**）；被 CheckboxInput /
 *   CheckboxList / 菜单装饰性标记复用，也经统一入口 `Indicator.vue` 暴露。
 *
 * 行为逐条对齐官方：
 * - 装饰性：渲染 `aria-hidden="true"`，无 input / role / 焦点 / 键盘；宿主保留全部语义。
 * - **每个状态都画**：未选中是空盒，不是「不画」。
 * - `children`（默认插槽）有可渲染内容时替换状态标记（CheckboxInput 用它在盒内放
 *   pending Spinner）；判定走 `hasRenderableSlot`（官方 `isRenderable` 等价物），
 *   不是「插槽是否存在」。
 * - 交互态（hover）不接 prop：宿主在祖先上打 `data-astryx-indicator-scope`，
 *   见 indicatorScope.ts 与 README 接入指引。
 * - 焦点环由宿主画在 indicator 元素上（官方 useIndicatorFocusRing）：根元素的
 *   border-radius 决定环形状。
 */

import {computed, ref, useAttrs, useSlots, type StyleValue} from 'vue';
import {cx, themeProps, type ClassInput, type XStyle} from '../../utils';
import {useElementRef} from '../../composables/useMergedRefs';
import {hasRenderableSlot, mergeIndicatorStyle} from './indicatorInternals';
import type {CheckboxIndicatorProps} from './Indicator.types';

defineOptions({name: 'AstryxCheckboxIndicator', inheritAttrs: false});

const props = withDefaults(defineProps<CheckboxIndicatorProps>(), {
  size: 'md',
  isDisabled: false,
});

const attrs = useAttrs();
const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});
useElementRef(() => el.value, () => props.elementRef);
const slots = useSlots();

const isChecked = computed(() => props.state === 'checked');
const isIndeterminate = computed(() => props.state === 'indeterminate');

// ---------------------------------------------------------------------------
// 主题契约：官方 themeProps('checkbox-indicator', {size, checked, disabled})
// ---------------------------------------------------------------------------
const themed = computed(() =>
  themeProps('checkbox-indicator', {
    size: props.size,
    checked: isChecked.value
      ? 'checked'
      : isIndeterminate.value
        ? 'indeterminate'
        : null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);
const themedData = computed(() => {
  const {class: _class, ...data} = themed.value;
  return data as Record<string, unknown>;
});

/**
 * 根属性：**官方顺序** —— `{...rest}` → 自己的 `aria-hidden` → themeProps（稳定类 +
 * data-*）→ className/style。TypeScript 拦不住连字符 JSX 属性（官方注释），
 * 因此顺序本身才是「调用方无法把装饰性元素解除隐藏」的保证；Vue 版同样把
 * `aria-hidden` 放在 rest 之后、themeProps 之前。
 */
function rootAttrs(): Record<string, unknown> {
  const {class: _class, style: _style, ...out} = attrs;
  out['aria-hidden'] = 'true';
  Object.assign(out, themedData.value);
  const classText = cx(
    themed.value.class,
    props.className,
    attrs.class as ClassInput,
  );
  if (classText) out['class'] = classText;
  const style = mergeIndicatorStyle(
    props.xstyle as XStyle,
    attrs.style as StyleValue | undefined,
  );
  if (style !== undefined) out['style'] = style;
  return out;
}

const checkmarkAttrs = computed(() =>
  themeProps('checkbox-indicator-check', {size: props.size}),
);
const dashAttrs = computed(() =>
  themeProps('checkbox-indicator-dash', {size: props.size}),
);

/** 官方 `isRenderable(children)`：插槽产出可渲染内容时替换状态标记。 */
function hasChildren(): boolean {
  return hasRenderableSlot(slots);
}
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 CheckboxIndicator.tsx :: styles.box / boxSizeStyles / state styles
   * ======================================================================== */
  .astryx-checkbox-indicator {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-width: var(--border-width);
    border-style: solid;
    border-radius: var(--radius-inner);
    transition-property: background-color, border-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-checkbox-indicator {
      transition-duration: 0s;
    }
  }

  /* boxSizeStyles（20px / 24px） */
  .astryx-checkbox-indicator[data-size='sm'] {
    width: 20px;
    height: 20px;
  }
  .astryx-checkbox-indicator[data-size='md'] {
    width: 24px;
    height: 24px;
  }

  /* styles.unchecked：未选中（data-checked 不输出）——空盒，不是「不画」。 */
  .astryx-checkbox-indicator:not([data-checked]) {
    color: var(--color-accent);
    border-color: var(--color-border-emphasized);
    background-color: var(--color-background-surface);
  }

  /* styles.checked：checked 与 indeterminate 共用 */
  .astryx-checkbox-indicator[data-checked='checked'],
  .astryx-checkbox-indicator[data-checked='indeterminate'] {
    color: var(--color-on-accent);
    border-color: var(--color-accent);
    background-color: var(--color-accent);
  }

  /* styles.disabled */
  .astryx-checkbox-indicator[data-disabled='disabled'] {
    opacity: 0.5;
    border-color: var(--color-border);
  }

  /* styles.disabledUnchecked（disabled && !checkedOrIndeterminate） */
  .astryx-checkbox-indicator[data-disabled='disabled']:not([data-checked]) {
    background-color: var(--color-background-muted);
  }

  /* 官方 stylex.when.ancestor(':hover', indicatorScope)：宿主打
     data-astryx-indicator-scope 时才生效，且只在启用时打标记。
     选择器形状与 StyleX 编译输出一致：祖先条件收进元素自身复合选择器的
     `:where()`（`.xA:where(.xMarker:hover *)`），而不是后代组合器——两者选中
     同一批元素，但 `:where()` 零特异性，条件规则与静止规则同特异性、靠
     源码序决胜负。 */
  @media (hover: hover) {
    .astryx-checkbox-indicator:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: color-mix(in srgb, var(--color-border-emphasized), var(--color-tint-hover) 20%);
      background-color: color-mix(in srgb, var(--color-background-surface), var(--color-tint-hover) 5%);
    }
    .astryx-checkbox-indicator[data-checked='checked']:where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *),
    .astryx-checkbox-indicator[data-checked='indeterminate']:where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
      background-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
    }
    /* disabled 的 hover 是「不变化」：用同一令牌覆盖上面两类规则。
       选择器刻意各多一个 data 属性/:not()，保证特异性高于普通 hover 规则。 */
    .astryx-checkbox-indicator[data-disabled='disabled'][data-checked]:where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *),
    .astryx-checkbox-indicator[data-disabled='disabled']:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      border-color: var(--color-border);
    }
    .astryx-checkbox-indicator[data-disabled='disabled']:not([data-checked]):where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *) {
      background-color: var(--color-background-muted);
    }
  }

  /* ==========================================================================
   * 官方 styles.checkmark / checkmarkSizeStyles / checkmarkVisible
   * ======================================================================== */
  .astryx-checkbox-indicator-check {
    display: none;
    color: var(--color-on-accent);
  }
  /* Forced colors 不会可靠地强制 currentColor 描边；用 CanvasText 保证在
     Canvas 盒上也可见（WCAG 1.4.11）。 */
  @media (forced-colors: active) {
    .astryx-checkbox-indicator-check {
      color: CanvasText;
    }
  }
  /* 勾保持占盒的比例：百分比读盒的内容盒，因此先把边框加回来；20/24px 盒下
     恰好是 12/14px，与 --border-width 取值无关。 */
  .astryx-checkbox-indicator-check[data-size='sm'] {
    width: calc((100% + 2 * var(--border-width)) * 12 / 20);
    height: calc((100% + 2 * var(--border-width)) * 12 / 20);
  }
  .astryx-checkbox-indicator-check[data-size='md'] {
    width: calc((100% + 2 * var(--border-width)) * 14 / 24);
    height: calc((100% + 2 * var(--border-width)) * 14 / 24);
  }
  .astryx-checkbox-indicator[data-checked='checked']
    .astryx-checkbox-indicator-check {
    display: block;
  }

  /* ==========================================================================
   * 官方 styles.indeterminateMark / indeterminateSizeStyles / …Visible
   * ======================================================================== */
  .astryx-checkbox-indicator-dash {
    display: none;
    background-color: var(--color-on-accent);
    border-radius: var(--radius-full);
  }
  /* Forced colors 会剥掉 painted background；CanvasText 让横杠在 Canvas 盒上
     仍可感知（WCAG 1.4.11），与勾的处理一致。 */
  @media (forced-colors: active) {
    .astryx-checkbox-indicator-dash {
      background-color: CanvasText;
    }
  }
  .astryx-checkbox-indicator-dash[data-size='sm'] {
    width: calc((100% + 2 * var(--border-width)) / 2);
    height: 2px;
  }
  .astryx-checkbox-indicator-dash[data-size='md'] {
    width: calc((100% + 2 * var(--border-width)) / 2);
    height: 2px;
  }
  .astryx-checkbox-indicator[data-checked='indeterminate']
    .astryx-checkbox-indicator-dash {
    display: block;
  }
}
</style>
