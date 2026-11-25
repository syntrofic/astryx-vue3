<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, HStack, Icon, Text, Timestamp, useClipboard, useToast} from '@syntrofic/core';

import { ClipboardIcon, RefreshIcon, ThumbsUpIcon, ThumbsDownIcon, } from './blockIcons';
const MESSAGE = 'Q1 revenue reached $2.4B, up 18% year-over-year. Enterprise subscriptions drove 62% of the growth, while ad revenue held steady at $890M.';
export default defineComponent({
  name: "ChatMessageMetadataFooter",
  setup() {
    const showToast = useToast();
    const { copy } = useClipboard();
    return () => (h(ChatMessageList, { style: { maxWidth: "500px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-29T09:41:00", format: "time" }), status: "read" }) }, { default: () => ["Summarize the Q1 revenue report."] })] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-29T09:42:00", format: "time" }), footer: h(HStack, { gap: 1 }, { default: () => [
                                    h(Button, {
                                        label: "Copy",
                                        variant: "ghost",
                                        size: "sm",
                                        icon: h(Icon, { icon: ClipboardIcon, size: "sm" }),
                                        isIconOnly: true,
                                        onClick: () => void copy(MESSAGE).then(copied => showToast({ body: copied ? 'Copied' : 'Could not copy' }))
                                    }),
                                    h(Button, {
                                        label: "Retry",
                                        variant: "ghost",
                                        size: "sm",
                                        icon: h(Icon, { icon: RefreshIcon, size: "sm" }),
                                        isIconOnly: true,
                                        onClick: () => showToast({
                                            body: 'Demo: the answer would be generated again here',
                                        })
                                    }),
                                    h(Button, {
                                        label: "Good response",
                                        variant: "ghost",
                                        size: "sm",
                                        icon: h(Icon, { icon: ThumbsUpIcon, size: "sm" }),
                                        isIconOnly: true,
                                        onClick: () => showToast({
                                            body: 'Demo: your thumbs-up would be sent here',
                                        })
                                    }),
                                    h(Button, {
                                        label: "Bad response",
                                        variant: "ghost",
                                        size: "sm",
                                        icon: h(Icon, { icon: ThumbsDownIcon, size: "sm" }),
                                        isIconOnly: true,
                                        onClick: () => showToast({
                                            body: 'Demo: your thumbs-down would be sent here',
                                        })
                                    }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["GPT-4o"] })
                                ] }) }) }, { default: () => [MESSAGE] })] })
        ] }));
  },
});
</script>
