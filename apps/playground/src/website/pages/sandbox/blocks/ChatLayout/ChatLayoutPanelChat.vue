<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type CSSProperties} from 'vue';
import {ChatComposer, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList, ChatSystemMessage, Markdown} from '@syntrofic/core';

const panel: CSSProperties = {
    width: '450px',
    maxWidth: '100%',
    height: '600px',
    borderRadius: '8px',
    overflow: 'hidden',
    border: '1px solid var(--color-border)',
};
export default defineComponent({
  name: "ChatLayoutPanelChat",
  setup() {
    return () => (h("div", { style: panel }, [h(ChatLayout, { composer: h(ChatComposer, { onSubmit: () => { }, placeholder: "Ask something..." }) }, { default: () => [h(ChatMessageList, null, { default: () => [
                        h(ChatSystemMessage, { variant: "divider" }, { default: () => ["Today"] }),
                        h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Can you review the Button component and fix the focus ring?"] })] }),
                        h(ChatMessage, { sender: "assistant" }, { default: () => [h(Markdown, { density: "compact" }, { default: () => [`I'll check the Button component now.

Found the issue — the border radius was hardcoded. Replaced with the theme token.`] })] }),
                        h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, null, { default: () => ["Nice, can you also check the Card component?"] })] }),
                        h(ChatMessage, { sender: "assistant" }, { default: () => [h(Markdown, { density: "compact" }, { default: () => [`Checking the component now.

Found the issue — the border radius was hardcoded. Replaced with the theme token.`] })] })
                    ] })] })]));
  },
});
</script>
