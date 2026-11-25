<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, ChatDictationButton, Stack, Text, type UseSpeechRecognitionReturn} from '@syntrofic/core';

const noop = () => { };
const idleDictation: UseSpeechRecognitionReturn = {
    volume: 0,
    rawBands: [0, 0, 0, 0, 0],
    bands: [0, 0, 0, 0, 0],
    isSupported: true,
    isListening: false,
    isSpeaking: false,
    interimTranscript: '',
    start: noop,
    stop: noop,
    abort: noop,
    toggle: noop,
};
export default defineComponent({
  name: "ChatDictationDictationInComposer",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3, style: { width: '100%', maxWidth: "450px" } }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Dictation button in the sendActions slot"] }),
            h(ChatComposer, { onSubmit: () => { }, placeholder: "Type or tap the mic to dictate...", sendActions: h(ChatDictationButton, { dictation: idleDictation }) })
        ] }));
  },
});
</script>
