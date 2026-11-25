<template>
  <span v-if="hasChildren()" ref="el" v-bind="slotAttrs()">
    <slot />
  </span>
  <Icon
    v-else-if="isChecked"
    v-bind="iconAttrs()"
    aria-hidden="true"
    icon="check"
    size="sm"
    :color="isDisabled ? 'disabled' : 'accent'"
    :xstyle="iconXstyle()" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/CheckIndicator.tsx（176 行）

/**
 * @file CheckIndicator.vue
 * @input props（见 Indicator.types.ts `CheckIndicatorProps`）：state / size /
 *   isDisabled / xstyle；默认插槽等价官方 `children`
 * @output 单选的「勾」：选中时渲染 `<Icon icon="check">`（根即 `.astryx-icon`），
 *   未选中**什么都不画**；有插槽内容时改渲染一个承接全部调用方属性的 `<span>`。
 * @position Indicator 目录内部组件（**内部件，不承诺公开 API**）；是「替换
 *   check 就改变全应用单选标记」的那个默认实现（官方 issue #4834/#4838）。
 *
 * 官方刻意让它**不画 chrome、也不加自己的主题 target**：
 * - 直接渲染 `<Icon>` 而不是包一层，于是宿主传的 className 与 `astryx-icon`
 *   落在同一个元素上（#4838/#4846 的 wrapper reduction）；
 * - `astryx-checkbox-indicator` / `astryx-radio-indicator` 存在是因为那两者画
 *   chrome 需要样式；勾就是一个图标，`astryx-icon` + 宿主的 target 已经够用。
 *
 * 行为逐条对齐官方：
 * - `children`（默认插槽）优先于 state：宿主把 pending Spinner 传进来时，不管行
 *   当前是否选中都显示它（未选中的 listbox 行是常见情况）。
 * - 插槽判定用 `hasRenderableSlot`（官方 `isRenderable`），不是 nullish 判断：
 *   `children={isBusy && <Spinner/>}` 在非忙时是 `false`，nullish 判断会进入
 *   children 分支、把选中行上的勾删掉（#4893）。
 * - 装饰性：`aria-hidden` 在调用方属性之后（官方注释：类型拦不住连字符属性，
 *   顺序才是保证）。
 */

import {computed, ref, useAttrs, useSlots, type StyleValue} from 'vue';
import {cx, type ClassInput, type XStyle} from '../../utils';
import {useElementRef} from '../../composables/useMergedRefs';
import {Icon} from '../Icon';
import {hasRenderableSlot, mergeIndicatorStyle} from './indicatorInternals';
import type {CheckIndicatorProps} from './Indicator.types';

defineOptions({name: 'AstryxCheckIndicator', inheritAttrs: false});

const props = withDefaults(defineProps<CheckIndicatorProps>(), {
  size: 'md',
  isDisabled: false,
});

const attrs = useAttrs();
const slots = useSlots();
const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});
useElementRef(() => el.value, () => props.elementRef);

const isChecked = computed(() => props.state === 'checked');

/**
 * 官方 `iconSizeForIndicator`：indicator 的两个尺寸都落到 Icon 的 `sm`（模板里
 * `size="sm"`）。`size` prop 仍参与指标尺寸/无障碍语义，勾的图稿盒不随它变。
 */

/**
 * 插槽分支的根 span 属性：官方顺序 —— `{...rest}` → `aria-hidden` →
 * `stylex.props(styles.slot, enabled|disabled, xstyle)` → className/style。
 * 内部类只用于样式（`astryx-indicator__check-slot` / `astryx-indicator--check-*`），
 * 不承诺稳定；主题给宿主传的 className 才是可覆写面。
 */
function slotAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    out[key] = value;
  }
  out['aria-hidden'] = 'true';
  const classText = cx(
    'astryx-indicator__check-slot',
    props.isDisabled
      ? 'astryx-indicator--check-disabled'
      : 'astryx-indicator--check-enabled',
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

/**
 * 图标分支合并调用方的类。`style` 单独并进 `xstyle` 传给 Icon ——
 * 官方由 Icon 合并 `style`（在 xstyle 之后）；Vue 的 Icon 属性类型把 `style`
 * 收窄为 CSSProperties，直接把模板上的字符串 style 透传会与 Vue 的 StyleValue
 * 冲突，并进 xstyle 的数组顺序等价（后者覆盖前者）。
 */
function iconAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style') continue;
    out[key] = value;
  }
  const classText = cx(props.className, attrs.class as ClassInput);
  if (classText) out.class = classText;
  return out;
}
function iconXstyle(): XStyle | undefined {
  return mergeIndicatorStyle(props.xstyle, attrs.style) as XStyle | undefined;
}

/** 官方 `isRenderable(children)`（在 state 之前判断）。 */
function hasChildren(): boolean {
  return hasRenderableSlot(slots);
}
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 CheckIndicator.tsx :: styles.slot / enabled / disabled
   *
   * 这三条只服务「children 替换标记」分支：勾本身由 Icon 的样式绘制。
   * 内部类名（`astryx-indicator__*` / `--*`）是目录私有实现，不是主题契约。
   * ======================================================================== */
  .astryx-indicator__check-slot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
  }
  /* styles.enabled：给 inherit-shade Spinner 的 foreground（与 chrome 的 color 同源）。 */
  .astryx-indicator--check-enabled {
    color: var(--color-accent);
  }
  /* styles.disabled：取 Icon 的 `disabled` 颜色解析到的同一令牌，使 busy 与 glyph
     路径在禁用时读起来一致。 */
  .astryx-indicator--check-disabled {
    color: var(--color-icon-disabled);
  }
}
</style>
