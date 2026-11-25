<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {computed, ref} from 'vue';
import {Popover} from '@syntrofic/core/Popover';
import EmojiPickerPanel from '../EmojiPicker/EmojiPickerPanel.vue';
import {DEFAULT_CHAT_EMOJIS} from './chatEmojiOptions';
import type {ChatEmojiPickerProps} from './ChatEmojiPicker.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChatEmojiPickerProps>(), {label: 'Pick an emoji', searchLabel: 'Search emoji'});
const open = ref(false);
const panel = ref<InstanceType<typeof EmojiPickerPanel> | null>(null);
const TriggerContent = () => props.children;
function updateOpen(next: boolean) {
  open.value = next;
  if (!next) panel.value?.reset();
}
function select(emoji: string) {
  props.onSelect(emoji);
  updateOpen(false);
}
defineExpose({el: computed(() => panel.value?.el ?? null)});
</script>

<template>
  <Popover :is-open="open" :label="label" placement="below" alignment="start"
    :data-testid="getTestId($props)" @open-change="updateOpen">
    <slot><TriggerContent /></slot>
    <template #content>
      <EmojiPickerPanel ref="panel" v-bind="$attrs" :label="label" :search-label="searchLabel"
        :chat-options="emojis ?? DEFAULT_CHAT_EMOJIS" :on-select="select" :xstyle="xstyle"
        :class="[className, $attrs.class]" :style="style" />
    </template>
  </Popover>
</template>
