<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, HStack, Icon, Text, Timestamp, VStack, useClipboard, useToast} from '@syntrofic/core';

import { ClipboardIcon, RefreshIcon, ThumbsUpIcon, ThumbsDownIcon, } from './blockIcons';
const MESSAGE = 'The canary at 11:42 AM caused a memory spike. Rolled back at 11:58 AM.';
export default defineComponent({
  name: "ChatMessageMetadataShowcase",
  setup() {
    const showToast = useToast();
    const { copy } = useClipboard();
    return () => (h(VStack, { style: { maxWidth: "600px" } }, { default: () => [h(ChatMessageList, null, { default: () => [
                    h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:30:00", format: "time" }), status: "error", footer: h(HStack, { gap: 1 }, { default: () => [h(Button, {
                                                label: "Retry",
                                                variant: "ghost",
                                                size: "sm",
                                                icon: h(Icon, { icon: RefreshIcon, size: "sm" }),
                                                isIconOnly: true,
                                                onClick: () => showToast({
                                                    body: 'Demo: the answer would be generated again here',
                                                })
                                            })] }) }) }, { default: () => ["Sorry, something went wrong on my end."] })] }),
                    h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:31:00", format: "time" }), status: "read" }) }, { default: () => ["No worries \u2014 try again with just the last 24 hours of logs."] })] }),
                    h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:32:00", format: "time" }), footer: h(HStack, { gap: 1 }, { default: () => [
                                            h(Button, {
                                                label: "Copy",
                                                variant: "ghost",
                                                size: "sm",
                                                icon: h(Icon, { icon: ClipboardIcon, size: "sm" }),
                                                isIconOnly: true,
                                                onClick: () => void copy(MESSAGE).then(copied => showToast({
                                                    body: copied ? 'Copied' : 'Could not copy',
                                                }))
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
                                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] })
                                        ] }) }) }, { default: () => [MESSAGE] })] })
                ] })] }));
  },
});
</script>
