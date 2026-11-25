<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Text, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageGhost",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T09:45:00", format: "time" }), footer: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] }) }) }, { default: () => ["Here is an analysis of your production metrics from last week. Traffic peaked at 12,400 requests per second on Wednesday, with a p99 latency of 45ms. Error rate stayed below 0.1% across all endpoints."] })] }),
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["That looks great. Can you compare it to the week before?"] })] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T09:46:00", format: "time" }), footer: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] }) }) }, { default: () => ["Compared to the previous week, traffic is up 8% and latency improved by 3ms. The deployment on Tuesday seems to have helped."] })] })
        ] }));
  },
});
</script>
