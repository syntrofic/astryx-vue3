<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT).
import {computed, ref, useAttrs, useId, useSlots, type StyleValue} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '@syntrofic/core/utils';
import type {ChatReasoningProps} from './ChatReasoning.types';

const part = (name: string) => `astryx-chat-reasoning__${name}`;

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChatReasoningProps>(), {label: 'Thinking'});
const emit = defineEmits<{
  expandedChange: [isExpanded: boolean];
  'update:isExpanded': [isExpanded: boolean];
}>();
const attrs = useAttrs();
const slots = useSlots();
const el = ref<HTMLDivElement | null>(null);
const internalExpanded = ref(props.defaultIsExpanded ?? false);
const contentId = useId();
defineExpose({el});

const expanded = computed(() => props.isExpanded ?? internalExpanded.value);

function toggle() {
  const next = !expanded.value;
  if (props.isExpanded === undefined) internalExpanded.value = next;
  emit('update:isExpanded', next);
  emit('expandedChange', next);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggle();
  }
}

// The official preview reads `typeof children === 'string'`; Vue slots are
// functions, so the adaptation unwraps a single plain-text slot vnode.
const preview = computed(() => {
  const slot = slots.default?.();
  if (slot == null) return typeof props.children === 'string' ? props.children : null;
  const node = slot.length === 1 ? slot[0] : undefined;
  return node && typeof node.children === 'string' ? node.children : null;
});
const showPreview = computed(() => !expanded.value && preview.value != null && preview.value !== '' && !props.isStreaming);
const showDuration = computed(() => props.duration != null && !props.isStreaming);

function rootAttrs() {
  const {class: callerClass, ...rest} = attrs;
  const theme = themeProps('chat-reasoning', {
    expanded: expanded.value ? 'expanded' : null,
    streaming: props.isStreaming ? 'streaming' : null,
  });
  return {
    ...rest,
    ...theme,
    class: cx(theme.class, callerClass as ClassInput, props.className),
    style: [toStyle(props.xstyle), props.style] as StyleValue,
  };
}
</script>

<template>
  <div ref="el" v-bind="rootAttrs()">
    <div :class="part('header')" role="button" tabindex="0" :aria-expanded="expanded" :aria-controls="contentId"
      @click="toggle" @keydown="onKeydown">
      <span :class="part('icon')">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2" />
          <circle cx="5.5" cy="7" r="0.75" fill="currentColor" />
          <circle cx="8.5" cy="7" r="0.75" fill="currentColor" />
        </svg>
      </span>
      <div :class="part('label-row')">
        <span :class="part('label')">{{ label }}</span>
        <template v-if="showDuration">
          <span :class="part('separator')">·</span>
          <span :class="part('duration')">{{ duration }}</span>
        </template>
        <template v-if="showPreview">
          <span :class="part('separator')">—</span>
          <span :class="part('preview')">{{ preview }}</span>
        </template>
      </div>
      <span :class="part('chevron')">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
    </div>
    <div :id="contentId" :class="part('content')" :inert="!expanded">
      <div :class="part('content-inner')">
        <div :class="part('content-padding')"><slot>{{ children }}</slot></div>
      </div>
    </div>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-chat-reasoning {
    display: flex;
    flex-direction: column;
    margin-block-start: var(--spacing-2);
  }
  .astryx-chat-reasoning__header {
    display: flex;
    align-items: center;
    gap: var(--spacing-1-5);
    cursor: pointer;
    user-select: none;
    min-height: 24px;
    padding-block: var(--spacing-0-5);
  }
  .astryx-chat-reasoning__header:is(:disabled, [aria-disabled="true"]) { cursor: default; }
  .astryx-chat-reasoning__icon,
  .astryx-chat-reasoning__chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .astryx-chat-reasoning__icon {
    width: 16px;
    height: 16px;
    color: var(--color-text-secondary);
  }
  .astryx-chat-reasoning__label-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
    overflow: hidden;
  }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__preview,
  .astryx-chat-reasoning__content-padding {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
  }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__preview { white-space: nowrap; }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__separator { flex-shrink: 0; }
  .astryx-chat-reasoning__label {
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__separator,
  .astryx-chat-reasoning__preview,
  .astryx-chat-reasoning__chevron { color: var(--color-text-disabled); }
  .astryx-chat-reasoning__separator { font-size: var(--text-supporting-size); }
  .astryx-chat-reasoning__preview {
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .astryx-chat-reasoning__chevron {
    width: 14px;
    height: 14px;
    transition: transform var(--duration-fast) var(--ease-standard);
  }
  .astryx-chat-reasoning[data-expanded="expanded"] .astryx-chat-reasoning__chevron { transform: rotate(180deg); }
  .astryx-chat-reasoning[data-streaming="streaming"] .astryx-chat-reasoning__label {
    background-image: linear-gradient(90deg, var(--color-text-secondary) 0%, var(--color-text-disabled) 50%, var(--color-text-secondary) 100%);
    background-size: 200% 100%;
    background-clip: text;
    color: transparent;
    animation: astryx-chat-reasoning-shimmer 4s linear infinite;
  }
  @keyframes astryx-chat-reasoning-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
  }
  .astryx-chat-reasoning__content {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--duration-medium) var(--ease-standard);
  }
  .astryx-chat-reasoning[data-expanded="expanded"] .astryx-chat-reasoning__content { grid-template-rows: 1fr; }
  .astryx-chat-reasoning__content-inner {
    overflow: hidden;
    min-height: 0;
  }
  .astryx-chat-reasoning__content-padding {
    padding-block-start: var(--spacing-2);
    padding-inline-start: calc(16px + var(--spacing-1-5));
    color: var(--color-text-secondary);
  }
}
</style>
