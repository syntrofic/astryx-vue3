<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageBubbleShowcase",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "600px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [
                    h(ChatMessageBubble, { group: "first" }, { default: () => ["I just pushed the latest changes to the feature branch."] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T09:15:00", format: "time" }), status: "read" }) }, { default: () => ["Can you review when you get a chance?"] })
                ] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T09:16:00", format: "time" }) }) }, { default: () => ["The changes look great. Ship it!"] })] })
        ] }));
  },
});
</script>
