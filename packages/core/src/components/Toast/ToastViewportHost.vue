<template>
  <slot />
  <div v-if="isTopLayer" ref="rootOutletRef" class="astryx-toast__outlet">
    <Teleport v-if="hostEl" :to="hostEl">
      <ToastStack
        :store="store"
        :position="position"
        :is-top-layer="isTopLayer"
        :label="resolvedLabel"
        :inset-style="insetStyle" />
    </Teleport>
  </div>
  <ToastStack
    v-else
    :store="store"
    :position="position"
    :is-top-layer="isTopLayer"
    :label="resolvedLabel"
    :inset-style="insetStyle" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastViewport.tsx（host / rootOutlet / context provider）

/**
 * @file ToastViewportHost.vue
 * @input store / position / isTopLayer / inset / layerInset / children
 * @output 提供 toast 上下文 + `display:contents` 的 rootOutlet + Teleport 到
 *   app 内宿主元素的顶层视口
 * @position `ToastViewport`（给应用树用）与 `useToast()` 兜底视口 / 插件共用的宿主。
 *
 * 与官方一致的关键点：
 * - **不丢主题继承**：官方用「就地在树内创建 host div + createPortal」，而不是
 *   portal 到 document.body，这样祖先 Theme 的 CSS 变量仍会继承；Vue 版用
 *   `<Teleport :to="hostEl">` 到同一个就地创建、`display:contents` 的宿主元素。
 * - SSR 不渲染视口（官方 host 是 layout effect 里才创建的客户端元素）；SSR
 *   只输出 children 与空 outlet，保证水合前后结构一致。
 * - 视口宿主移进模态出口时保留宿主内的焦点。
 */

import {computed, ref, shallowRef, watch} from 'vue';
import type {CSSProperties} from 'vue';
import {isHTMLElement} from '../../composables/nodeType';
import {provideToastContext} from './toastContext';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Toast/ToastViewport.generated';
import {layerInsetProperties} from '../Layer';
import {getActiveModalOutlet, subscribeModalOutlets, type ModalOutletChange} from '../Layer/modalOutlet';
import type {LayerInset} from '../Layer';
import type {ToastPosition} from './Toast.types';
import type {ToastStore} from './toastStore';
import ToastStack from './ToastStack.vue';

registerEnglishFallback(english);

defineOptions({name: 'AstryxToastViewportHost'});

const props = defineProps<{
  store: ToastStore;
  position: ToastPosition;
  isTopLayer: boolean;
  /** 视口的 aria-label；缺省用官方 i18n key `@astryx.toast.viewport`。 */
  label?: string;
  inset?: {top?: number; bottom?: number; start?: number; end?: number};
  layerInset?: LayerInset;
}>();

const t = useComponentTranslator();

/** 官方 `aria-label={hasToasts ? t('@astryx.toast.viewport') : undefined}`。 */
const resolvedLabel = computed(() => props.label ?? t('@astryx.toast.viewport'));

const rootOutletRef = ref<HTMLDivElement | null>(null);
const hostEl = shallowRef<HTMLElement | null>(null);

provideToastContext(props.store.context);

const toLength = (value: number | string): string =>
  typeof value === 'number' ? `${value}px` : value;

const insetStyle = computed<CSSProperties | undefined>(() => {
  const style: Record<string, string> = {
    ...layerInsetProperties(props.layerInset),
  };
  const inset = props.inset;
  if (inset?.top != null) {
    style.top = toLength(inset.top);
  }
  if (inset?.bottom != null) {
    style.bottom = toLength(inset.bottom);
  }
  if (inset?.start != null) {
    style['inset-inline-start'] = toLength(inset.start);
  }
  if (inset?.end != null) {
    style['inset-inline-end'] = toLength(inset.end);
  }
  return Object.keys(style).length > 0
    ? (style as CSSProperties)
    : undefined;
});

function placeHost(change: ModalOutletChange = 'outlet'): void {
  const host = hostEl.value;
  if (!host) return;

  const parent = getActiveModalOutlet(host.ownerDocument) ?? rootOutletRef.value;
  if (!parent) return;

  const active = host.ownerDocument.activeElement;
  const focused = isHTMLElement(active) && host.contains(active) ? active : null;
  if (host.parentNode !== parent) parent.appendChild(host);

  const viewport = props.store.viewportEl.value;
  if (viewport?.showPopover && viewport.hasAttribute('popover')) {
    try {
      if (change === 'entry' && viewport.matches(':popover-open')) viewport.hidePopover();
      if (!viewport.matches(':popover-open')) viewport.showPopover();
    } catch {
      // The viewport may be mounting or the browser may not support :popover-open.
    }
  }
  if (focused && host.ownerDocument.activeElement !== focused) {
    focused.focus({preventScroll: true});
  }
}

watch(rootOutletRef, (outlet, _previous, onCleanup) => {
  if (!outlet) return;
  const host = outlet.ownerDocument.createElement('div');
  host.className = 'astryx-toast__outlet';
  hostEl.value = host;
  props.store.topLayerHost.value = host;
  placeHost();
  const stop = subscribeModalOutlets(placeHost);
  onCleanup(() => {
    stop();
    host.remove();
    if (hostEl.value === host) hostEl.value = null;
    if (props.store.topLayerHost.value === host) props.store.topLayerHost.value = null;
  });
}, {flush: 'post'});
</script>
