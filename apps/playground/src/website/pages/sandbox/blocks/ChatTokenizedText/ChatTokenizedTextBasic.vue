<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatTokenizedText} from '@syntrofic/core';

const tokens = [
    { value: '@cindy', label: '@Cindy', variant: 'blue' as const },
    { value: '@alex', label: '@Alex', variant: 'blue' as const },
];
export default defineComponent({
  name: "ChatTokenizedTextBasic",
  setup() {
    return () => (h(ChatMessageList, null, { default: () => [h(ChatMessage, { sender: "system" }, { default: () => [h(ChatMessageBubble, null, { default: () => [h(ChatTokenizedText, { tokens: tokens }, { default: () => ["Assign @cindy and @alex as reviewers."] })] })] })] }));
  },
});
</script>
