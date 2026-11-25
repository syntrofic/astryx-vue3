<template>
  <component :is="as" ref="rootEl" v-bind="rootProps()">
    <slot />
  </component>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import type {StackItemProps} from './StackItem.types';

/**
 * StackItem — 控制 Stack 中单个项目的尺寸/对齐/滚动行为。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Stack/StackItem.tsx` + `stackItem.stylex.ts`。
 * DOM 契约（SSR 与官方逐字符一致）：
 * - 单一元素（`as`，默认 `div`），稳定类 `astryx-stack-item`
 * - `data-size`（仅传入 `size` 时；默认行为 `static` 不反射）
 * - `crossAlignSelf` / `isScrollable` 官方不反射 `data-*` → 内部类
 *
 * 样式：`min-height/min-width` flex 重置总是应用；`size` 默认 `static`
 * （官方 `sizeStyles[size ?? 'static']`）；`isScrollable` → `overflow: auto`。
 *
 * **已登记偏差**：官方在 `isScrollable` 且元素为 `div`/`span` 时通过客户端
 * `StackItemScrollRegion`（`useScrollRegionProps` + `observeMainOverflow` +
 * i18n 译文）在内容溢出时补 `role="group"` / `aria-label`。该客户端测量依赖
 * AppShell 的共享观察器与 i18n，属后续 composables/AppShell 批次，本批次只
 * 保留结构 + 样式（SSR DOM 与官方一致，客户端「溢出时命名」行为待补）。
 */
defineOptions({name: 'StackItem', inheritAttrs: false});

const props = withDefaults(defineProps<StackItemProps>(), {
  as: 'div',
  isScrollable: false,
});

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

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
 * 顺序——xstyle 先、调用方 style 后。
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
