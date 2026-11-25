<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Timestamp} from '@syntrofic/core';

const STATUSES = [
    { status: 'sending' as const, text: 'Deploying the update now…' },
    { status: 'sent' as const, text: 'Config pushed to staging.' },
    { status: 'delivered' as const, text: 'Verified on the staging cluster.' },
    { status: 'read' as const, text: 'Looks good — promoting to prod.' },
    { status: 'error' as const, text: 'Rollback triggered, checking logs.' },
];
export default defineComponent({
  name: "ChatMessageMetadataStatus",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "400px" } }, { default: () => [STATUSES.map(({ status, text }) => (h(ChatMessage, { key: status, sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-29T10:15:00", format: "time" }), status: status }) }, { default: () => [text] })] })))] }));
  },
});
</script>
