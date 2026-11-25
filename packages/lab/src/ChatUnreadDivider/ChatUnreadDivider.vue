<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {ref} from 'vue';
import {themeProps, toStyle} from '@syntrofic/core/utils';

import type {ChatUnreadDividerProps} from './ChatUnreadDivider.types';

defineOptions({inheritAttrs: false});
withDefaults(defineProps<ChatUnreadDividerProps>(), {label: 'New'});
const root = ref<HTMLDivElement | null>(null);
const binding = themeProps('chat-unread-divider');
defineExpose({el: root});
</script>

<template>
  <div ref="root" v-bind="binding" :class="[className, $attrs.class]" :style="[toStyle(xstyle), style]"
    role="separator" :aria-label="label + ' messages below'" :data-testid="getTestId($props)">
    <span class="astryx-chat-unread-divider__line" />
    <span class="astryx-chat-unread-divider__label">{{ label }}</span>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-chat-unread-divider {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    padding-block: var(--spacing-1);
  }
  .astryx-chat-unread-divider__line {
    flex-grow: 1;
    height: 1px;
    background-color: var(--color-error);
  }
  .astryx-chat-unread-divider__label {
    flex-shrink: 0;
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-error);
    line-height: var(--text-supporting-leading);
  }
}
</style>
