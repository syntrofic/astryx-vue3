<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessageList, ChatSystemMessage} from '@syntrofic/core';

export default defineComponent({
  name: "ChatSystemMessageShowcase",
  setup() {
    return () => (h(ChatMessageList, null, { default: () => [
            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["March 15, 2026"] }),
            h(ChatSystemMessage, null, { default: () => ["Alex joined the conversation"] }),
            h(ChatSystemMessage, null, { default: () => ["Agent is thinking\u2026"] }),
            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["Today"] }),
            h(ChatSystemMessage, null, { default: () => ["Conversation marked as resolved"] })
        ] }));
  },
});
</script>
