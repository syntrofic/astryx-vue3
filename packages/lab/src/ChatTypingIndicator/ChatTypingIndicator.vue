<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {computed, ref, useAttrs, watch, type StyleValue} from 'vue';
import {useAnnounce} from '@syntrofic/core/hooks';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {cx, themeProps, toStyle, type ClassInput} from '@syntrofic/core/utils';
import type {ChatTypingIndicatorProps} from './ChatTypingIndicator.types';

defineOptions({inheritAttrs: false});
const props = defineProps<ChatTypingIndicatorProps>();
const root = ref<HTMLDivElement | null>(null);
const attrs = useAttrs();
function rootAttrs() {
  const {class: callerClass, ...rest} = attrs;
  const theme = themeProps('chat-typing-indicator');
  return {
    ...rest,
    ...theme,
    class: cx(theme.class, callerClass as ClassInput, props.className),
    style: [toStyle(props.xstyle), props.style] as StyleValue,
    'data-testid': getTestId(props),
  };
}
const t = useTranslator();
const locale = useLocale();
const list = computed(() => new Intl.ListFormat(locale.value, {style: 'long', type: 'conjunction'}));
const announce = useAnnounce();
const label = computed(() => {
  const names = props.names ?? [];
  const first = names[0];
  if (first === undefined) return null;
  if (names.length === 1) return t('@astryx.chatTypingIndicator.one', {name: first});
  const second = names.length === 2
    ? names[1]!
    : t('@astryx.chatTypingIndicator.others', {count: names.length - 1});
  return t('@astryx.chatTypingIndicator.many', {names: list.value.format([first, second])});
});

const liveAncestor = '[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]';
let lastLabel: string | null = null;
watch([root, label], ([element, next]) => {
  if (!element || next === lastLabel) return;
  lastLabel = next;
  if (next !== null && !element.parentElement?.closest(liveAncestor)) announce(next, 'polite');
}, {flush: 'post'});

defineExpose({el: root});
</script>

<template>
  <div ref="root" v-bind="rootAttrs()">
    <span class="astryx-chat-typing-indicator__dots" aria-hidden="true">
      <span v-for="index in 3" :key="index" class="astryx-chat-typing-indicator__dot" />
    </span>
    <span v-if="label !== null" class="astryx-chat-typing-indicator__label">{{ label }}</span>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-chat-typing-indicator {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    min-height: 20px;
  }
  .astryx-chat-typing-indicator__dots {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--astryx-chat-typing-indicator-dots-column-width, auto);
    gap: var(--spacing-0-5);
  }
  .astryx-chat-typing-indicator__dot {
    width: 5px;
    height: 5px;
    border-radius: var(--radius-full);
    background-color: var(--color-icon-secondary);
    animation: astryx-typing-bounce var(--duration-slow) ease-in-out infinite;
  }
  .astryx-chat-typing-indicator__dot:nth-child(2) { animation-delay: 160ms; }
  .astryx-chat-typing-indicator__dot:nth-child(3) { animation-delay: 320ms; }
  .astryx-chat-typing-indicator__label {
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    color: var(--color-text-secondary);
  }
  @keyframes astryx-typing-bounce {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
    30% { transform: translateY(-3px); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-typing-indicator__dot { animation-name: none; }
  }
}
</style>
