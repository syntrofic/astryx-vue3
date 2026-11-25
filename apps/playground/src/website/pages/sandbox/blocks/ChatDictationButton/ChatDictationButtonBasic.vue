<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, ChatDictationButton, Stack, useChatDictation, type ChatComposerInputHandle} from '@syntrofic/core';

export default defineComponent({
  name: "ChatDictationButtonBasic",
  setup() {
    const inputRef = ref<ChatComposerInputHandle | null>(null);
    const dictation = useChatDictation({
        inputRef,
        onResult: text => {
            console.log('Dictation result:', text);
        },
    });
    return () => (h(Stack, { direction: "vertical", width: 450, maxWidth: "100%" }, { default: () => [h(ChatComposer, { onSubmit: (submitted: string) => console.log('Submit:', submitted), input: h(ChatComposerInput, { ref: inputRef }), sendActions: h(ChatDictationButton, { dictation: dictation }) })] }));
  },
});
</script>
