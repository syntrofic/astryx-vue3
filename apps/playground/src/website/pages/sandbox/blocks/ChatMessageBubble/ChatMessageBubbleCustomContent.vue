<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, ClickableCard, Text, Timestamp, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageBubbleCustomContent",
  setup() {
    const showToast = useToast();
    return () => (h(ChatMessageList, { style: { maxWidth: "520px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Can you pull up the Q3 report?"] })] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [
                    h(ChatMessageBubble, { name: "Navi" }, { default: () => ["Sure, here is the artifact from last quarter."] }),
                    h(ChatMessageBubble, { variant: "ghost", width: "100%", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T09:45:00", format: "time" }), footer: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] }) }) }, { default: () => [h(ClickableCard, { label: "Open Q3 performance report", onClick: () => showToast({
                                    body: 'Demo: the Q3 performance report would open here',
                                }) }, { default: () => [
                                    h(Text, { type: "body", weight: "semibold", display: "block" }, { default: () => ["Q3 Performance Report"] }),
                                    h(Text, { type: "supporting", color: "secondary", display: "block" }, { default: () => ["12 pages \u00B7 updated 2 days ago"] })
                                ] })] })
                ] })
        ] }));
  },
});
</script>
