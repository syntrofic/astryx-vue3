<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatTokenizedText} from '@syntrofic/core';

const mixedTokens = [
    { value: '@cindy', label: '@Cindy', variant: 'blue' as const },
    { value: '#bug', label: '#bug', variant: 'red' as const },
    { value: '#feat', label: '#feature', variant: 'green' as const },
];
export default defineComponent({
  name: "ChatTokenizedTextShowcase",
  setup() {
    return () => (h(ChatMessageList, null, { default: () => [h(ChatMessage, { sender: "system" }, { default: () => [h(ChatMessageBubble, null, { default: () => [h(ChatTokenizedText, { tokens: mixedTokens }, { default: () => ["@cindy filed #bug and #feat for the sprint"] })] })] })] }));
  },
});
</script>
