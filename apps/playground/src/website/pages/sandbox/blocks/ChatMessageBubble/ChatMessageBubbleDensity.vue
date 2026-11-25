<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, Text, VStack} from '@syntrofic/core';

const DENSITIES = [
    { density: 'compact' as const, label: 'Compact' },
    { density: 'balanced' as const, label: 'Balanced' },
    { density: 'spacious' as const, label: 'Spacious' },
];
export default defineComponent({
  name: "ChatMessageBubbleDensity",
  setup() {
    return () => (h(VStack, { gap: 5, style: { width: '100%', maxWidth: "400px" } }, { default: () => [DENSITIES.map(({ density, label }) => (h(VStack, { key: density, gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [label] }),
                    h(ChatMessageList, { density: density }, { default: () => [
                            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["The build completed in 4.2 seconds."] })] }),
                            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Ship it to staging."] })] })
                        ] })
                ] })))] }));
  },
});
</script>
