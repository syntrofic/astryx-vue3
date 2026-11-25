<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageBubbleVariants",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4, style: { maxWidth: "500px" } }, { default: () => [
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Filled \u2014 sender-colored background (default)"] }),
                    h(ChatMessageList, null, { default: () => [h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Can you summarize the latest deployment logs?"] })] })] })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Ghost \u2014 transparent background, keeps alignment padding"] }),
                    h(ChatMessageList, null, { default: () => [h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost" }, { default: () => ["The last deploy completed at 2:41 PM with zero errors across all three regions."] })] })] })
                ] })
        ] }));
  },
});
</script>
