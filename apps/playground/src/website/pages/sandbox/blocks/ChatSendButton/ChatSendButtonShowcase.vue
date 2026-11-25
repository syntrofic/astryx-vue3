<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatSendButton, Icon, Stack} from '@syntrofic/core';

import { SparklesIcon } from './blockIcons';
export default defineComponent({
  name: "ChatSendButtonShowcase",
  setup() {
    return () => (h(Stack, { direction: "horizontal", gap: 3, vAlign: "center" }, { default: () => [
            h(ChatSendButton, { isDisabled: false, onSend: () => { } }),
            h(ChatSendButton, { isDisabled: false, onSend: () => { }, sendIcon: h(Icon, { icon: SparklesIcon, size: "sm" }) }),
            h(ChatSendButton, { isStopShown: true, onStop: () => { } })
        ] }));
  },
});
</script>
