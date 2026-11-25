<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessageList, ChatSystemMessage, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatSystemMessageVariants",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Default"] }),
                    h(ChatMessageList, null, { default: () => [
                            h(ChatSystemMessage, null, { default: () => ["Alex joined the conversation"] }),
                            h(ChatSystemMessage, null, { default: () => ["Conversation marked as resolved"] })
                        ] })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Divider"] }),
                    h(ChatMessageList, null, { default: () => [
                            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["March 15, 2026"] }),
                            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["Today"] })
                        ] })
                ] })
        ] }));
  },
});
</script>
