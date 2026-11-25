<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatDictationButton, Stack, Text, type UseSpeechRecognitionReturn} from '@syntrofic/core';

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
const listeningDictation: UseSpeechRecognitionReturn = {
    volume: 0.05,
    rawBands: [0.08, 0.06, 0.04, 0.02, 0.01],
    bands: [0.08, 0.06, 0.04, 0.02, 0.01],
    isSupported: true,
    isListening: true,
    isSpeaking: false,
    interimTranscript: '',
    start: noop,
    stop: noop,
    abort: noop,
    toggle: noop,
};
export default defineComponent({
  name: "ChatDictationSizes",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Small"] }),
                    h(Stack, { direction: "horizontal", gap: 4, vAlign: "center" }, { default: () => [
                            h(ChatDictationButton, { dictation: idleDictation, size: "sm" }),
                            h(ChatDictationButton, { dictation: listeningDictation, size: "sm" })
                        ] })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Medium"] }),
                    h(Stack, { direction: "horizontal", gap: 4, vAlign: "center" }, { default: () => [
                            h(ChatDictationButton, { dictation: idleDictation, size: "md" }),
                            h(ChatDictationButton, { dictation: listeningDictation, size: "md" })
                        ] })
                ] })
        ] }));
  },
});
</script>
