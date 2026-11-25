<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatSendButton, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatSendButtonStates",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Disabled \u2192 Ready \u2192 Streaming"] }),
            h(Stack, { direction: "horizontal", gap: 3, vAlign: "center" }, { default: () => [
                    h(ChatSendButton, { isDisabled: true, onSend: () => { } }),
                    h(ChatSendButton, { isDisabled: false, onSend: () => { } }),
                    h(ChatSendButton, { isStopShown: true, onStop: () => { } })
                ] })
        ] }));
  },
});
</script>
