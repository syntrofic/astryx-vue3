<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Text, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageBubbleGrouping",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [
                    h(ChatMessageBubble, { group: "first", name: h(Text, { type: "supporting", weight: "semibold", color: "secondary" }, { default: () => ["Agent"] }) }, { default: () => ["I reviewed the three files you shared."] }),
                    h(ChatMessageBubble, { group: "middle" }, { default: () => ["The data model looks solid, but the API handler has a race condition on concurrent writes."] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T10:45:00", format: "time" }) }) }, { default: () => ["I can draft a fix if you want."] })
                ] }),
            h(ChatMessage, { sender: "user" }, { default: () => [
                    h(ChatMessageBubble, { group: "first" }, { default: () => ["Yes please!"] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T10:46:00", format: "time" }), status: "delivered" }) }, { default: () => ["Also add a test for the concurrent case."] })
                ] })
        ] }));
  },
});
</script>
