<template>
  <div
    ref="el"
    v-bind="rootProps"
    role="log"
    aria-live="polite"
    :aria-busy="isStreaming || undefined"
    :tabindex="0"
    :class="[focusOutlineStyles.focusVisible, props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <div ref="innerEl" :class="['astryx-chat-message-list__inner', densityClass, gapClass]">
      <!-- Sentinel for infinite scroll -->
      <div v-if="scrollToTopAction" ref="sentinelEl" aria-hidden="true" />

      <!-- Loading spinner at top -->
      <div v-if="isLoadingTop" class="astryx-chat-message-list__loading-top">
        <Spinner size="md" aria-hidden="true" />
      </div>

      <!-- Spacer pushes messages to bottom when the list isn't full. -->
      <div v-if="align === 'bottom'" class="astryx-chat-message-list__spacer" aria-hidden="true" />

      <!-- Messages or empty state -->
      <slot v-if="hasChildren" />
      <div v-else-if="hasEmptyState" class="astryx-chat-message-list__empty">
        <slot name="empty-state"><ChatContentNode :content="emptyState" /></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatMessageList.tsx（364 行）

/**
 * @file ChatMessageList.vue
 * @input props: emptyState / scrollToTopAction / density / gap / align /
 *   isStreaming / xstyle / className / style；slots: default / empty-state
 * @output 消息列表容器：`role="log"` + `aria-live="polite"`（消息播报），
 *   `aria-busy` 在流式输出期间为 true；稳定类 `.astryx-chat-message-list` +
 *   data-density。
 * @position Chat 家族展示容器；向子消息 provide ChatListContext。
 *
 * 关键行为（逐条照抄官方）：
 * - 默认 `align='bottom'` 时插入 flex spacer，把短列表推到 composer 上方；
 * - 空状态只在没有 children 时渲染；children 为空数组/false/null 视为空；
 * - `scrollToTopAction`：顶部哨兵 IntersectionObserver 触发加载，加载中顶部
 *   渲染装饰性 Spinner，并通过共享 polite live region 播报 "Loading"
 *   （官方 useBusyAnnouncement）；Spinner 本身 aria-hidden；
 * - `isStreaming` → `aria-busy="true"`，让屏幕阅读器等整段完成再播报，
 *   避免逐 token 重复播报；
 * - `gap` 覆盖 density 的默认行距（官方 gapStyles，0–10 刻度）。
 *
 * 未移植（docs/parity/Chat.md 登记）：官方 `useTransition` 的 pending 语义用
 * 等价的 ref + Promise 收敛实现；IntersectionObserver 的 root 取 layout 上下文
 * 的滚动容器（与官方一致）。
 */

import {computed, onBeforeUnmount, onMounted, provide, ref, useSlots, watch} from 'vue';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Spinner} from '../Spinner';
import {useAnnounce} from '../../composables';
import {ChatContentNode} from './ChatContentNode';
import {
  ChatListContext,
  useChatLayoutContext,
  type ChatDensity,
} from './ChatContext';
import {isRenderable} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {ChatMessageListProps} from './ChatMessageList.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatMessageList', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-message-list', {density: props.density}));

const props = withDefaults(defineProps<ChatMessageListProps>(), {
  density: 'balanced',
  align: 'bottom',
  isStreaming: false,
});

const slots = useSlots();
const layoutContext = useChatLayoutContext();
const innerEl = ref<HTMLElement | null>(null);
const sentinelEl = ref<HTMLElement | null>(null);

// 官方 useMemo({density})：提供稳定上下文对象（density 用 getter 读最新值）。
provide(ChatListContext, {
  get density() {
    return props.density;
  },
});

const hasChildren = computed(() => slots.default != null);
const hasEmptyState = computed(
  () => slots['empty-state'] != null || isRenderable(props.emptyState),
);

const densityClass = computed(() => `astryx-chat-message-list__gap--${props.density}`);

/** 官方 gapStyles keys：0 / 0.5 / 1 / 1.5 / 2 / 3 / 4 / 5 / 6 / 8 / 10。 */
const gapClass = computed(() => {
  if (props.gap == null) {
    return undefined;
  }
  return `astryx-chat-message-list__override--${String(props.gap).replace('.', '-')}`;
});

// ---------------------------------------------------------------------------
// scrollToTopAction：哨兵进入视口 → 加载；加载中顶部 Spinner + polite 播报
// ---------------------------------------------------------------------------
const isLoadingTop = ref(false);
const announce = useAnnounce();
let observer: IntersectionObserver | null = null;


async function runScrollToTopAction(): Promise<void> {
  if (isLoadingTop.value) {
    return;
  }
  isLoadingTop.value = true;
  try {
    await props.scrollToTopAction?.();
  } finally {
    isLoadingTop.value = false;
  }
}

watch(isLoadingTop, busy => {
  if (busy) {
    announce(translate('@astryx.spinner.loading'), 'polite');
  }
});

onMounted(() => {
  layoutContext?.contentRef?.(innerEl.value);
});

watch(
  () => [sentinelEl.value, props.scrollToTopAction, layoutContext?.scrollContainerRef?.value] as const,
  ([sentinel, action, root], _previous, onCleanup) => {
    if (action == null || sentinel == null || typeof IntersectionObserver === 'undefined') return;
    observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) void runScrollToTopAction();
    }, {root: root ?? null, threshold: 0});
    onCleanup(() => {
      observer?.disconnect();
      observer = null;
    });
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  layoutContext?.contentRef?.(null);
});
</script>

<style>
@layer astryx-base {
  .astryx-chat-message-list {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  /* 官方 focusRingInset（与共享 focusOutlineStyles.focusVisible 组合） */
  .astryx-chat-message-list:focus-visible {
    outline-offset: calc(-1 * var(--focus-outline-width));
  }
  .astryx-chat-message-list__inner {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .astryx-chat-message-list__gap--compact {
    gap: var(--spacing-2);
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
  }
  .astryx-chat-message-list__gap--balanced {
    gap: var(--spacing-4);
    padding-block: var(--spacing-4);
    padding-inline: var(--spacing-4);
  }
  .astryx-chat-message-list__gap--spacious {
    gap: var(--spacing-6);
    padding-block: var(--spacing-6);
    padding-inline: var(--spacing-6);
  }
  .astryx-chat-message-list__override--0 {
    gap: var(--spacing-0);
  }
  .astryx-chat-message-list__override--0-5 {
    gap: var(--spacing-0-5);
  }
  .astryx-chat-message-list__override--1 {
    gap: var(--spacing-1);
  }
  .astryx-chat-message-list__override--1-5 {
    gap: var(--spacing-1-5);
  }
  .astryx-chat-message-list__override--2 {
    gap: var(--spacing-2);
  }
  .astryx-chat-message-list__override--3 {
    gap: var(--spacing-3);
  }
  .astryx-chat-message-list__override--4 {
    gap: var(--spacing-4);
  }
  .astryx-chat-message-list__override--5 {
    gap: var(--spacing-5);
  }
  .astryx-chat-message-list__override--6 {
    gap: var(--spacing-6);
  }
  .astryx-chat-message-list__override--8 {
    gap: var(--spacing-8);
  }
  .astryx-chat-message-list__override--10 {
    gap: var(--spacing-10);
  }
  .astryx-chat-message-list__spacer {
    flex: 1;
    min-height: 0;
  }
  .astryx-chat-message-list__loading-top {
    display: flex;
    justify-content: center;
    padding-block: var(--spacing-3);
  }
  .astryx-chat-message-list__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 0;
  }
}
</style>
