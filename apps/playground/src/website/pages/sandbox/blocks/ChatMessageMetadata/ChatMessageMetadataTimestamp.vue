<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageMetadataTimestamp",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-29T14:30:00", format: "time" }) }) }, { default: () => ["Thanks \u2014 any blockers I should know about?"] })] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T16:45:00", format: "relative" }) }) }, { default: () => ["Relative timestamps work too \u2014 helpful for older messages where the exact time matters less than recency."] })] })
        ] }));
  },
});
</script>
