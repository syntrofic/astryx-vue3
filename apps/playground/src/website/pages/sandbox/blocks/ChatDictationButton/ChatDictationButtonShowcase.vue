<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, ChatDictationButton, HStack, Text, VStack, useChatDictation, type ChatComposerInputHandle} from '@syntrofic/core';

export default defineComponent({
  name: "ChatDictationButtonShowcase",
  setup() {
    const inputRef = ref<ChatComposerInputHandle | null>(null);
    const dictation = useChatDictation({
        inputRef,
        hasSounds: true,
        onResult: text => {
            console.log('Dictation result:', text);
        },
    });
    return () => (h(VStack, { gap: 4, width: 450, maxWidth: "100%" }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Click the microphone to start dictating. Speech is transcribed into the input."] }),
            h(ChatComposer, { onSubmit: (submitted: string) => console.log('Submit:', submitted), input: h(ChatComposerInput, { ref: inputRef }), sendActions: h(ChatDictationButton, { dictation: dictation }) }),
            dictation.isListening && (h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [dictation.isSpeaking ? 'Speaking detected' : 'Listening...'] }),
                    h("div", { style: {
                            width: "80px",
                            height: "6px",
                            backgroundColor: 'var(--color-surface-secondary)',
                            borderRadius: "3px",
                            overflow: 'hidden',
                        } }, [h("div", { style: {
                                height: '100%',
                                backgroundColor: dictation.isSpeaking
                                    ? 'var(--color-accent)'
                                    : 'var(--color-text-secondary)',
                                borderRadius: "3px",
                                transition: 'width 0.08s ease-out',
                                width: `${Math.min(dictation.volume * 200, 100)}%`,
                            } })])
                ] })),
            !dictation.isSupported && (h(Text, { type: "supporting", color: "accent" }, { default: () => ["SpeechRecognition is not supported in this browser."] }))
        ] }));
  },
});
</script>
