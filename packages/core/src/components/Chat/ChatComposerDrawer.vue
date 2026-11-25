<template>
  <div
    ref="el"
    v-bind="rootProps"
    :data-testid="getDataTestId(props)"
    :class="props.className"
    :style="[toStyle(props.xstyle), props.style]">
    <div
      v-if="canCollapse"
      role="button"
      :tabindex="0"
      :aria-expanded="!isCollapsed"
      :aria-controls="contentId"
      :aria-label="toggleLabel"
      :class="[
        'astryx-chat-composer-drawer__toggle',
        'x-default-marker',
        {'astryx-chat-composer-drawer__toggle--collapsed': isCollapsed},
      ]"
      @click="toggle"
      @keydown="handleToggleKeyDown">
      <div
        aria-hidden="true"
        :inert="true"
        :class="[
          'astryx-chat-composer-drawer__toggle-content',
          {'astryx-chat-composer-drawer__toggle-content--hidden': !isCollapsed},
        ]">
        <slot v-if="collapsedSummary !== undefined" name="collapsed-summary">
          <ChatContentNode :content="collapsedSummary" />
        </slot>
        <template v-else>
          <Badge variant="neutral" :label="count!" />
          <span class="astryx-chat-composer-drawer__collapse-label">{{ resolvedLabel }}</span>
        </template>
      </div>
      <div
        :class="[
          'astryx-chat-composer-drawer__bar-handle',
          {'astryx-chat-composer-drawer__bar-handle--hidden': isCollapsed},
        ]" />
    </div>

    <div
      :id="contentId"
      :inert="canCollapse && isCollapsed ? true : undefined"
      :class="[
        'astryx-chat-composer-drawer__content-grid',
        {'astryx-chat-composer-drawer__content-grid--collapsed': canCollapse && isCollapsed},
      ]">
      <div
        :class="[
          'astryx-chat-composer-drawer__content',
          {'astryx-chat-composer-drawer__content--collapsed': canCollapse && isCollapsed},
        ]">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerDrawer.tsx（372 行）

/**
 * @file ChatComposerDrawer.vue
 * @input props: count / label / collapsedSummary / isCollapsed /
 *   defaultIsCollapsed / onCollapsedChange / xstyle / className / style /
 *   data-testid；slots: default / collapsed-summary
 * @output ChatComposer 上方的可折叠抽屉面板。稳定类
 *   `.astryx-chat-composer-drawer` + data-collapsed（仅折叠时输出）。
 * @position ChatComposer 的 drawer 槽内容。
 *
 * 关键行为（逐条照抄官方）：
 * - `count` 提供时才支持折叠（`canCollapse`），否则只渲染内容区；
 * - 折叠行同时承载「折叠摘要」与「展开把手」两个叠放的 grid cell，交叉淡入；
 * - `role="button"` + `aria-expanded` + `aria-controls` 指向内容区
 *   （disclosure 模式），Enter/Space 切换；折叠时内容区 `inert`
 *   （`grid-template-rows: 1fr → 0fr` 动画）；
 * - 折叠状态下抽屉 tuck 在 composer body 下方一个圆角；
 * - 受控/非受控语义：`isCollapsed` 提供即受控，并 emit `collapsedChange`。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, ref, useId, useSlots} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Badge} from '../Badge';
import {ChatContentNode} from './ChatContentNode';
import {useChatTranslate} from './i18n';
import type {ChatComposerDrawerProps} from './ChatComposerDrawer.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatComposerDrawer', inheritAttrs: false});

const el = ref<HTMLDivElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-composer-drawer', {collapsed: isCollapsed.value ? 'collapsed' : undefined}));

const props = withDefaults(defineProps<ChatComposerDrawerProps>(), {
  count: undefined,
  label: undefined,
  collapsedSummary: undefined,
  isCollapsed: undefined,
  defaultIsCollapsed: false,
  onCollapsedChange: undefined,
});

const emit = defineEmits<{
  (event: 'collapsedChange', isCollapsed: boolean): void;
  (event: 'update:isCollapsed', isCollapsed: boolean): void;
}>();

const slots = useSlots();
const resolvedLabel = computed(() => props.label ?? translate('@astryx.chat.composerDrawer.label'));

const internalCollapsed = ref(props.defaultIsCollapsed);
const isControlled = computed(() => props.isCollapsed !== undefined);
const isCollapsed = computed(() =>
  isControlled.value ? Boolean(props.isCollapsed) : internalCollapsed.value,
);
const canCollapse = computed(() => props.count != null);

const contentId = useId();

const toggleLabel = computed(() =>
  isCollapsed.value
    ? translate('@astryx.chatComposerDrawer.expand', {label: resolvedLabel.value})
    : translate('@astryx.chatComposerDrawer.collapse', {label: resolvedLabel.value}),
);

function toggle(): void {
  const next = !isCollapsed.value;
  if (!isControlled.value) {
    internalCollapsed.value = next;
  }
  emit('collapsedChange', next);
  emit('update:isCollapsed', next);
  props.onCollapsedChange?.(next);
}

function handleToggleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggle();
  }
}

// 保留 slots 引用便于模板类型推导（模板里直接用 <slot>）
void slots;
</script>

<style>
@layer astryx-base {
  .astryx-chat-composer-drawer {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-inline: var(--spacing-4);
    padding-block-start: var(--spacing-3);
    padding-block-end: calc(var(--spacing-3) + var(--_chat-composer-radius, var(--radius-chat)));
    margin-block-end: calc(-1 * var(--_chat-composer-radius, var(--radius-chat)));
    background-color: var(--color-background-surface);
    background-image: linear-gradient(var(--color-background-muted), var(--color-background-muted));
    border-start-start-radius: var(--_chat-composer-radius, var(--radius-chat));
    border-start-end-radius: var(--_chat-composer-radius, var(--radius-chat));
  }
  .astryx-chat-composer-drawer__toggle {
    display: grid;
    grid-template-columns: 1fr;
    align-items: center;
    height: var(--spacing-5);
    padding-inline: var(--spacing-4);
    margin-inline: calc(-1 * var(--spacing-4));
    cursor: pointer;
    user-select: none;
  }
  .astryx-chat-composer-drawer__toggle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-composer-drawer__toggle--collapsed {
    /* 官方 toggleCollapsed 空规则（保留占位，语义由 aria-expanded 承载） */
  }
  .astryx-chat-composer-drawer__toggle:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-chat-composer-drawer__toggle-content {
    grid-row: 1;
    grid-column: 1;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    pointer-events: none;
    height: var(--spacing-5);
    gap: var(--spacing-2);
    border-radius: var(--radius-full);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-chat-composer-drawer__toggle-content--hidden {
    opacity: 0;
    pointer-events: none;
  }
  .astryx-chat-composer-drawer__collapse-label {
    color: var(--color-text-secondary);
    font-size: var(--text-body-size);
    line-height: var(--spacing-5);
    transition-property: color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (hover: hover) {
    .astryx-chat-composer-drawer__toggle:hover .astryx-chat-composer-drawer__collapse-label {
      color: var(--color-text-primary);
    }
  }
  .astryx-chat-composer-drawer__bar-handle {
    grid-row: 1;
    grid-column: 1;
    justify-self: center;
    align-self: start;
    width: var(--spacing-5);
    height: var(--spacing-0-5);
    border-radius: var(--radius-full);
    background-color: var(--color-icon-secondary);
    opacity: 1;
    transition-property: background-color, opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (hover: hover) {
    .astryx-chat-composer-drawer__toggle:hover .astryx-chat-composer-drawer__bar-handle {
      background-color: var(--color-icon-primary);
    }
  }
  .astryx-chat-composer-drawer__bar-handle--hidden {
    opacity: 0;
    pointer-events: none;
  }
  .astryx-chat-composer-drawer__content-grid {
    display: grid;
    grid-template-rows: 1fr;
    transition-property: grid-template-rows;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-chat-composer-drawer__content-grid--collapsed {
    grid-template-rows: 0fr;
  }
  .astryx-chat-composer-drawer__content {
    min-height: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-1);
    align-items: flex-start;
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-medium);
    transition-delay: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-chat-composer-drawer__content--collapsed {
    opacity: 0;
    transition-delay: 0;
    transition-duration: var(--duration-fast);
  }
}
</style>
