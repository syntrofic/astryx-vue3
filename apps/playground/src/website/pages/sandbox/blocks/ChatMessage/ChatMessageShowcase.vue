<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, Text, Timestamp} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageShowcase",
  setup() {
    return () => (h(ChatMessageList, { style: { maxWidth: "600px" } }, { default: () => [
            h(ChatMessage, { sender: "user" }, { default: () => [
                    h(ChatMessageBubble, { group: "first" }, { default: () => ["I just pushed the refactored auth module."] }),
                    h(ChatMessageBubble, { group: "last", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T14:30:00", format: "time" }), status: "read" }) }, { default: () => ["Can you review the token validation changes?"] })
                ] }),
            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-04-28T14:31:00", format: "time" }), footer: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Claude Opus 4.6"] }) }) }, { default: () => ["Looks good \u2014 the refresh token rotation is solid and the error handling covers all the edge cases. Ship it."] })] })
        ] }));
  },
});
</script>
