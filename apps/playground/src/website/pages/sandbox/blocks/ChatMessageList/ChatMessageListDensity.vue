<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, Divider, Text, VStack} from '@syntrofic/core';

const DENSITIES = ['compact', 'balanced', 'spacious'] as const;
const AVATAR_SIZE = {
    compact: 'sm' as const,
    balanced: 'md' as const,
    spacious: 'md' as const,
};
export default defineComponent({
  name: "ChatMessageListDensity",
  setup() {
    return () => (h(VStack, { gap: 4, style: { maxWidth: "500px" } }, { default: () => [DENSITIES.map((density, index) => (h(Fragment, { key: density }, { default: () => [
                    index > 0 && h(Divider, null),
                    h(VStack, { gap: 2 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => [density.charAt(0).toUpperCase() + density.slice(1)] }),
                            h(VStack, { style: { flex: 1, minHeight: "0px" } }, { default: () => [h(ChatMessageList, { density: density }, { default: () => [
                                            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["How does density work?"] })] }),
                                            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: AVATAR_SIZE[density] }) }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Density provides default spacing at every level \u2014 message gap, bubble padding, and gap between child elements. Use gap to tune row spacing independently."] })] })
                                        ] })] })
                        ] })
                ] })))] }));
  },
});
</script>
