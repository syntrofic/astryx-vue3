<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatSendButton, Icon, Stack, Text} from '@syntrofic/core';

import {CheckIcon, ErrorIcon, SendIcon, SparklesIcon} from './blockIcons';
export default defineComponent({
  name: "ChatSendButtonCustomIcon",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Custom icons for send and stop states"] }),
            h(Stack, { direction: "horizontal", gap: 4, vAlign: "center" }, { default: () => [
                    h(ChatSendButton, { isDisabled: false, onSend: () => { }, sendIcon: h(Icon, { icon: SendIcon, size: "sm", class: "chat-block-icon-direction" }) }),
                    h(ChatSendButton, { isDisabled: false, onSend: () => { }, sendIcon: h(Icon, { icon: CheckIcon, size: "sm" }) }),
                    h(ChatSendButton, { isDisabled: false, onSend: () => { }, sendIcon: h(Icon, { icon: SparklesIcon, size: "sm" }) }),
                    h(ChatSendButton, { isStopShown: true, onStop: () => { }, stopIcon: h(Icon, { icon: ErrorIcon, size: "sm" }) })
                ] })
        ] }));
  },
});
</script>
<style>
.chat-block-icon-direction:dir(rtl) { transform: scaleX(-1); }
</style>
