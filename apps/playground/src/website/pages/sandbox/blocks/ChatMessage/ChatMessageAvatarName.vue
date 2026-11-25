<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Text, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageAvatarName",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [h(ChatMessageBubble, { name: h(Text, { type: "supporting", weight: "semibold", color: "secondary" }, { default: () => ["Agent"] }), metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T10:15:00", format: "time" }) }) }, { default: () => ["I reviewed the pull request. The changes look solid \u2014 clean code and good test coverage."] })] }),
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T10:16:00", format: "time" }), status: "read" }) }, { default: () => ["Thanks! Merging it now."] })] }),
            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [h(ChatMessageBubble, { name: h(Text, { type: "supporting", weight: "semibold", color: "secondary" }, { default: () => ["Agent"] }), metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T10:17:00", format: "time" }) }) }, { default: () => ["I can run the deployment pipeline once it lands. Just let me know."] })] })
        ] }));
  },
});
</script>
