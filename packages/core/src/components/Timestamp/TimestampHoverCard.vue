<template>
  <component :is="cardVNode" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timestamp/TimestampHoverCard.tsx（卡片外壳 /
// 触发器锚定部分）

/**
 * @file TimestampHoverCard.vue
 * @input lines / label / triggerEl（Timestamp 已经渲染好的 `<time>`）
 * @output 把可复制的悬停卡片挂到既有 `<time>` 上（不改变 Timestamp 的 DOM）：
 *   hover / 键盘焦点打开、Escape / 外部按下关闭
 * @position Timestamp 的悬停卡片外壳；使用 HoverCard 的低层 API
 *   `useHoverCard()`（positionRef / interactionRef / renderHoverCard），是官方
 *   「已存在触发器 + 懒加载卡片」模型的 Vue 等价物。
 *
 * 官方语义（保留）：
 * - placement 'above'、focusTrigger 'always'（键盘聚焦 `<time>` 即打开）；
 * - 聚焦发生在卡片挂载之前时（官方 layout effect 的 activeElement 判定），挂载后
 *   若 `<time>` 仍有焦点则补一次 show；
 * - 卡片 id 在显示时通过 `cardOpenChange` 上报，隐藏时上报 null，供 `<time>` 的
 *   aria-controls 指向打开中的卡片；
 * - 具名时卡片 role="dialog"（`@astryx.timestamp.detailsLabel`）。
 *
 * 已登记差异（docs/parity/Timestamp.md）：
 * - 官方用 React.lazy + Suspense 做代码分割（卡片模块按需加载），Vue 版静态导入、
 *   由 Timestamp 在客户端挂载后才渲染（SSR 关闭态 DOM 与官方完全一致）；
 * - Escape 后把焦点还给 `<time>` 的 restore 逻辑沿用 HoverCard 的已登记裁剪。
 */

import {computed, h, onBeforeUnmount, watch, type VNode} from 'vue';
import {useHoverCard} from '../HoverCard';
import {registerEnglishFallback} from '../../i18n';
import english from '../../i18n/generated-english/Timestamp/TimestampHoverCard.generated';
import type {TimestampTooltipLine} from './Timestamp.types';
import TimestampHoverCardContent from './TimestampHoverCardContent.vue';

defineOptions({name: 'AstryxTimestampHoverCard'});
registerEnglishFallback(english);

const props = defineProps<{
  /** 卡片逐行内容（官方 `lines`）。 */
  lines: ReadonlyArray<TimestampTooltipLine>;
  /** 卡片的可访问名称（官方 `label`）。 */
  label: string;
  /** 已渲染的 `<time>` 触发器；卡片只挂在它上面，不改它的 DOM。 */
  triggerEl: HTMLElement | null;
}>();

const emit = defineEmits<{
  /** 卡片显示时上报其 id，隐藏时上报 null（官方 `onCardOpenChange`）。 */
  (e: 'cardOpenChange', cardId: string | null): void;
}>();

const hoverCard = useHoverCard({
  placement: 'above',
  focusTrigger: 'always',
  label: () => props.label,
  onShow: () => emit('cardOpenChange', hoverCard.id),
  onHide: () => emit('cardOpenChange', null),
});

// 卡片内容（官方 renderHoverCard(cardContent)）；行数据在 Layer 渲染时读取，
// lines 变化会随卡片重渲染。
const cardVNode = computed<VNode>(() =>
  hoverCard.renderHoverCard(() =>
    h(TimestampHoverCardContent, {lines: props.lines}),
  ),
);

// 同步卡片的锚点与监听与 Timestamp 渲染的 <time>（官方 useIsomorphicLayoutEffect）。
let didAttach = false;
watch(
  () => props.triggerEl,
  el => {
    hoverCard.positionRef(el);
    hoverCard.interactionRef(el);
    // 焦点可能在卡片挂载前就落到 <time> 上；此时补一次打开。
    if (!didAttach && el != null) {
      didAttach = true;
      if (el.ownerDocument.activeElement === el) {
        hoverCard.show();
      }
    }
  },
  {flush: 'post', immediate: true},
);

onBeforeUnmount(() => {
  hoverCard.positionRef(null);
  hoverCard.interactionRef(null);
});
</script>
