<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, ChatSystemMessage, Timestamp, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageListShowcase",
  setup() {
    return () => (h(VStack, { style: { maxWidth: "600px", height: '100%' } }, { default: () => [h(ChatMessageList, { density: "balanced" }, { default: () => [
                    h(ChatSystemMessage, { variant: "divider" }, { default: () => ["March 15, 2026"] }),
                    h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:30:00", format: "time" }), status: "read" }) }, { default: () => ["How should I structure a monorepo?"] })] }),
                    h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:30:15", format: "time" }) }) }, { default: () => ["Use workspaces with a shared packages directory. Keep each package focused on a single concern."] })] }),
                    h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:31:00", format: "time" }), status: "delivered" }) }, { default: () => ["Should I use Yarn or pnpm for that?"] })] })
                ] })] }));
  },
});
</script>
