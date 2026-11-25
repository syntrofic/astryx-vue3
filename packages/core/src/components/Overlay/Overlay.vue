<template>
  <div
    :ref="setContainerEl"
    v-bind="rootAttrs"
    :class="rootClass"
    :style="rootStyle">
    <slot />
    <OverlayScrim
      v-if="hasContent"
      :scrim="scrim"
      :position="position"
      :align="align"
      :show-on="showOn"
      :is-open="effectiveIsOpen">
      <slot name="content"><OverlayContentView /></slot>
    </OverlayScrim>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Overlay/Overlay.tsx（147 行）+ useOverlay.tsx

/**
 * @file Overlay.vue
 * @input children（默认插槽）/ content（prop 或插槽）/ showOn / isOpen / scrim /
 *   position / align
 * @output 在媒体内容上叠一层遮罩的容器：稳定类 .astryx-overlay + 遮罩
 *   .astryx-overlay-scrim（themeProps('overlay-scrim', {position})）
 * @position Core 组件；组合 useOverlay + OverlayScrim。
 *
 * DOM 契约（对齐官方）：
 * ```
 * <div class="astryx-overlay" style="...">
 *   {children}
 *   <div class="astryx-overlay-scrim" data-position="fill|bottom|top">…</div>
 * </div>
 * ```
 * `content` 接受 Vue VNode、文本或具名插槽。
 */

import {
  computed,
  nextTick,
  onMounted,
  ref,
  useAttrs,
  useSlots,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
  type FunctionalComponent,
} from 'vue';
import {composeEventHandlers} from '../../composables/composeEventHandlers';
import {isHTMLElement} from '../../composables/nodeType';
import {cx, themeProps, toStyle} from '../../utils';
import type {OverlayProps} from './Overlay.types';
import OverlayScrim from './OverlayScrim.vue';
import {useOverlay} from './useOverlay';

defineOptions({name: 'AstryxOverlay', inheritAttrs: false});

const props = withDefaults(defineProps<OverlayProps>(), {
  // Boolean prop 缺省会被 Vue 转成 false；这里显式默认 undefined，保留官方
  // 「undefined = CSS 驱动」的受控语义。
  isOpen: undefined,
  content: undefined,
  showOn: 'always',
  scrim: 'dark',
  position: 'fill',
  align: 'end',
});

const attrs = useAttrs();
const slots = useSlots();
const OverlayContentView: FunctionalComponent = () => props.content;

const overlay = useOverlay({
  showOn: () => props.showOn,
  isOpen: () => props.isOpen,
  scrim: () => props.scrim,
  position: () => props.position,
  align: () => props.align,
});

const effectiveIsOpen = computed(() => overlay.effectiveIsOpen.value);

const hasContent = computed(
  () => props.content != null || slots.content !== undefined,
);

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

const theme = computed(() => themeProps('overlay'));

const rootClass = computed(() =>
  cx(
    theme.value.class,
    'astryx-overlay__scope',
    props.className,
    callerClass.value,
  ),
);

const rootStyle = computed(() =>
  toStyle(props.xstyle, props.style, callerStyle.value),
);

// ---- 触摸切换 / 原生事件组合 ----------------------------------------------
function readHandler(name: string): ((event: Event) => void) | undefined {
  const value =
    (attrs[name] as unknown) ??
    (attrs[name.charAt(0).toUpperCase() + name.slice(1)] as unknown);
  return typeof value === 'function' ? (value as (event: Event) => void) : undefined;
}

const rootAttrs = computed<Record<string, unknown>>(() => {
  const {
    class: _class,
    style: _style,
    onClick: _onClick,
    onMouseup: _onMouseup,
    onMouseUp: _onMouseUp,
    ...rest
  } = attrs as Record<string, unknown>;
  const composed: Record<string, unknown> = {...rest};
  // 官方：内部触摸切换先于调用方 handler（调用方 preventDefault 不能取消它）。
  composed.onClick = composeEventHandlers<MouseEvent>(
    overlay.containerProps.onClick,
    readHandler('onClick') as ((event: MouseEvent) => void) | undefined,
  );
  composed.onMouseup = composeEventHandlers<MouseEvent>(
    overlay.containerProps.onMouseUp,
    (readHandler('onMouseup') ?? readHandler('onMouseUp')) as
      | ((event: MouseEvent) => void)
      | undefined,
  );
  return composed;
});

// ---- 子元素圆角复制 ---------------------------------------------------------
const containerEl = ref<HTMLElement | null>(null);

function setContainerEl(instance: Element | ComponentPublicInstance | null): void {
  const el = isHTMLElement(instance) ? instance : null;
  containerEl.value = el;
  overlay.containerRef(el);
}

function copyFirstChildRadius(): void {
  const el = containerEl.value;
  if (!el) return;
  const firstChild = el.firstElementChild as HTMLElement | null;
  if (!firstChild) return;
  const radius = el.ownerDocument.defaultView?.getComputedStyle(firstChild).borderRadius;
  if (radius && radius !== '0px') {
    el.style.borderRadius = radius;
  }
}

onMounted(() => {
  copyFirstChildRadius();
});

watch(
  () => [effectiveIsOpen.value, containerEl.value] as const,
  () => {
    void nextTick(copyFirstChildRadius);
  },
  {flush: 'post'},
);

defineExpose({el: containerEl});
</script>

<style>
@layer astryx-base {
  /* 官方 overlay.markers.stylex.ts（overlayContainerStyles.root）：
   * 容器定位 + 裁剪，让 absolute inset:0 的遮罩正确落在媒体框内。
   * useOverlay 自定义容器由 overlayContainer.css 支持。 */
  .astryx-overlay {
    position: relative;
    overflow: clip;
  }
}
</style>
