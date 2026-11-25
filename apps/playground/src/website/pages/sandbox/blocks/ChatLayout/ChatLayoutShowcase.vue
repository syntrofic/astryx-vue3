<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList, ChatTokenizedText, VStack} from '@syntrofic/core';

const TOKENS = [{ value: '/review', label: '/review', variant: 'blue' as const }];
export default defineComponent({
  name: "ChatLayoutShowcase",
  setup() {
    return () => (h(VStack, { width: 450, maxWidth: "100%" }, { default: () => [h(ChatLayout, { composer: h(ChatComposer, { onSubmit: () => { }, placeholder: "Ask something..." }) }, { default: () => [h(ChatMessageList, null, { default: () => [
                            h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => [h(ChatTokenizedText, { tokens: TOKENS }, { default: () => ["/review the changes in this file"] })] })] }),
                            h(ChatMessage, { sender: "assistant" }, { default: () => [h(ChatMessageBubble, { variant: "ghost" }, { default: () => ["Reading the file now..."] })] })
                        ] })] })] }));
  },
});
</script>
