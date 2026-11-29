<template>
  <component :is="as" ref="rootEl" v-bind="rootProps()">
    <slot />
  </component>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {useScrollRegionProps} from '../../composables/useScrollRegionProps';
import type {StackItemProps} from './StackItem.types';

/**
 * StackItem — 控制 Stack 中单个项目的尺寸/对齐/滚动行为。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Stack/StackItem.tsx` + `stackItem.stylex.ts`
 * + `hooks/StackItemScrollRegion.tsx` + `hooks/useScrollRegionProps.ts`。
 * DOM 契约（SSR 与官方逐字符一致）：
 * - 单一元素（`as`，默认 `div`），稳定类 `astryx-stack-item`
 * - `data-size`（仅传入 `size` 时；默认行为 `static` 不反射）
 * - `crossAlignSelf` / `isScrollable` 官方不反射 `data-*` → 内部类
 *
 * 样式：`min-height/min-width` flex 重置总是应用；`size` 默认 `static`
 * （官方 `sizeStyles[size ?? 'static']`）；`isScrollable` → `overflow: auto`。
 *
 * 滚动区域命名（官方 `StackItemScrollRegion`）：`isScrollable` 且元素为
 * `div`/`span` 时，`useScrollRegionProps` 在客户端测量溢出，溢出期间补
 * `role="group"` 与 `aria-label`（caller 的 `aria-label` 优先，否则译文
 * "Content"）。caller 传了 `role` 时区域不被观察、不配默认名。SSR 首帧
 * `overflows=false`（官方 `useState(false)`），不输出这两个属性，与官方一致。
 * 非 `div`/`span` 元素或不可滚动时 hook 语义是恒等透传，DOM 与官方逐字符相同。
 */
defineOptions({name: 'StackItem', inheritAttrs: false});

const props = withDefaults(defineProps<StackItemProps>(), {
  as: 'div',
  isScrollable: false,
});

const attrs = useAttrs();

/**
 * 官方 `StackItemScrollRegion`：只有可滚动的 `div`/`span` 走测量命名；
 * 其它元素类型 `isScrollable` 输入恒为 false，`useScrollRegionProps` 退化为
 * caller role/label 的恒等透传（与官方不走 hook 的分支 DOM 相同）。
 * caller 的 `role` / `aria-label` 在 Vue 里走 attrs（官方在 `...props` 里）。
 */
const {elementRef: rootEl, role: regionRole, ariaLabel: regionAriaLabel} =
  useScrollRegionProps({
    isScrollable: () =>
      props.isScrollable && (props.as === 'div' || props.as === 'span'),
    role: () => attrs.role as string | undefined,
    label: () => attrs['aria-label'] as string | undefined,
  });

/** `themeProps('stack-item', {size})`：稳定类 + `data-size`（size 未传时不输出）。 */
const theme = computed(() => themeProps('stack-item', {size: props.size}));

function rootClass(consumerClass: ClassInput) {
  return cx(
    theme.value.class,
    // 官方 stackItem() 总是先应用 min-size 重置。
    'astryx-stack-item__reset',
    props.size === 'fill' ? 'astryx-stack-item__size-fill' : 'astryx-stack-item__size-static',
    props.crossAlignSelf && `astryx-stack-item__cross-align-self-${props.crossAlignSelf}`,
    props.isScrollable && 'astryx-stack-item__scrollable',
    props.className,
    consumerClass,
  );
}

/**
 * 根元素 props：themeProps 的 data-* 先展开，调用方 attrs 后展开（官方
 * `...props` 最后）；style 按官方 `mergeProps(stylexProps(xstyle), className, style)`
 * 顺序——xstyle 先、调用方 style 后。`role` / `aria-label` 在 attrs 之后再写
 * （官方 `{...elementProps, role: region.role, 'aria-label': region['aria-label']}`）：
 * 无 caller 值时是溢出命名的结果，有 caller 值时是同一个值的恒等透传。
 */
function rootProps() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: _themeClass, ...themeData} = theme.value;
  const mergedStyle = toStyle(
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  return {
    ...themeData,
    ...rest,
    class: rootClass(consumerClass as ClassInput),
    role: regionRole.value,
    'aria-label': regionAriaLabel.value,
    ...(mergedStyle ? {style: mergedStyle} : {}),
  };
}

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 stackItem.stylex.ts: minSizeResetStyles.reset / sizeStyles / crossAlignSelfStyles；
     StackItem.tsx: overflowStyles.scrollable。 */

  /* flex 项目的隐式 min-size 是 auto，会被内容撑开；重置后才能被父级约束并滚动。 */
  .astryx-stack-item__reset {
    min-height: 0;
    min-width: 0;
  }

  /* sizeStyles.fill */
  .astryx-stack-item__size-fill {
    flex-grow: 1;
  }

  /* sizeStyles.static（官方默认值：不增不缩） */
  .astryx-stack-item__size-static {
    flex-grow: 0;
    flex-shrink: 0;
  }

  /* crossAlignSelfStyles */
  .astryx-stack-item__cross-align-self-start {
    align-self: flex-start;
  }
  .astryx-stack-item__cross-align-self-center {
    align-self: center;
  }
  .astryx-stack-item__cross-align-self-end {
    align-self: flex-end;
  }
  .astryx-stack-item__cross-align-self-stretch {
    align-self: stretch;
  }

  /* StackItem.tsx overflowStyles.scrollable */
  .astryx-stack-item__scrollable {
    overflow: auto;
  }
}
</style>
