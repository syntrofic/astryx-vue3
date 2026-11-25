<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, ChatSystemMessage, CodeBlock, HStack, Markdown, Timestamp, Token, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "ChatMessageListFullFeatured",
  setup() {
    return () => (h(VStack, { style: { maxWidth: "500px", justifyContent: 'center' } }, { default: () => [h(ChatMessageList, null, { default: () => [
                    h(ChatSystemMessage, { variant: "divider" }, { default: () => ["Today"] }),
                    h(ChatMessage, { sender: "user" }, { default: () => [
                            h(HStack, { gap: 2, wrap: "wrap" }, { default: () => [
                                    h(Token, { label: "useReducer.ts" }),
                                    h(Token, { label: "formState.ts" })
                                ] }),
                            h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:30:00", format: "time" }), status: "read" }) }, { default: () => ["Can you review these files?"] })
                        ] }),
                    h(ChatMessage, { sender: "assistant", avatar: h(Avatar, { name: "Agent", size: "md" }) }, { default: () => [
                            h(ChatMessageBubble, { group: "first" }, { default: () => [h(Markdown, { density: "compact" }, { default: () => [`Sure! Here's the key pattern from **useReducer.ts**:`] })] }),
                            h(ChatMessageBubble, { group: "last" }, { default: () => [h(Markdown, { density: "compact" }, { default: () => [`The reducer is **pure and easy to test** — pass in state and action, assert on the output.`] })] }),
                            h(ChatMessageBubble, { variant: "ghost", group: "middle", metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:30:30", format: "time" }) }) }, { default: () => [h(CodeBlock, { code: `const [state, dispatch] = useReducer(
  (state, action) => ({
    ...state,
    [action.field]: action.value,
  }),
  { name: '', email: '' }
);`, language: "tsx" })] })
                        ] }),
                    h(ChatSystemMessage, null, { default: () => ["Agent shared a code snippet"] }),
                    h(ChatMessage, { sender: "user" }, { default: () => [h(ChatMessageBubble, { metadata: h(ChatMessageMetadata, { timestamp: h(Timestamp, { value: "2026-03-15T14:31:00", format: "time" }), status: "delivered" }) }, { default: () => ["That's clean, thanks!"] })] })
                ] })] }));
  },
});
</script>
