<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposerInput, useChatPasteAsToken, type ChatComposerInputHandle, type ChatComposerToken} from '@syntrofic/core';

function pastedNote(text: string): ChatComposerToken {
    return { value: text, label: 'Pasted note', variant: 'neutral' };
}
export default defineComponent({
  name: "useChatPasteAsTokenHookUsage",
  setup() {
    const inputRef = ref<ChatComposerInputHandle | null>(null);
    const pasteAsToken = useChatPasteAsToken({
        inputRef,
        threshold: 40,
        toToken: pastedNote,
    });
    return () => (h(ChatComposerInput, { ref: inputRef, label: "Message", pasteAsToken: pasteAsToken }));
  },
});
</script>
