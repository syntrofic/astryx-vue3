<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Text, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageMultiBubble",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [
                    h(ChatMessageBubble, { group: "first" }, { default: () => ["I have a couple of questions about the new API."] }),
                    h(ChatMessageBubble, { group: "middle" }, { default: () => ["First, how should we handle pagination?"] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T11:00:00", format: "time" }), status: "delivered" }) }, { default: () => ["And second, what's the rate limit?"] })
                ] }),
            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [
                    h(ChatMessageBubble, { group: "first", name: h(Text, { type: "supporting", weight: "semibold", color: "secondary" }, { default: () => ["Agent"] }) }, { default: () => ["Great questions! For pagination, use cursor-based with a limit parameter. The response includes a nextCursor field."] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T11:01:00", format: "time" }) }) }, { default: () => ["Rate limit is 100 requests per minute per API key. You'll get a 429 response with a Retry-After header if you exceed it."] })
                ] })
        ] }));
  },
});
</script>
