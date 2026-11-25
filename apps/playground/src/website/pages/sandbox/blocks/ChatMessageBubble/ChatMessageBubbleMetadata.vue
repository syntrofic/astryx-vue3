<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Button, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, HStack, Icon, Text, Timestamp, useClipboard, useToast} from '@syntrofic/core';

const MESSAGE = 'Your deployment finished successfully. All 14 checks passed.';
export default defineComponent({
  name: "ChatMessageBubbleMetadata",
  setup() {
    const showToast = useToast();
    const { copy } = useClipboard();
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [h(ChatMessageBubble, { name: h(Text, { type: "supporting", weight: "semibold", color: "secondary" }, { default: () => ["Agent"] }), metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T09:15:00", format: "time" }), footer: h(HStack, { gap: 1 }, { default: () => [
                                    h(Button, {
                                        label: "Copy",
                                        variant: "ghost",
                                        size: "sm",
                                        icon: h(Icon, { icon: "copy", size: "sm" }),
                                        isIconOnly: true,
                                        onClick: () => void copy(MESSAGE).then(copied => showToast({ body: copied ? 'Copied' : 'Could not copy' }))
                                    }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] })
                                ] }) }) }, { default: () => [MESSAGE] })] }),
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-10T09:16:00", format: "time" }), status: "read" }) }, { default: () => ["Great, can you send me the production URL?"] })] })
        ] }));
  },
});
</script>
