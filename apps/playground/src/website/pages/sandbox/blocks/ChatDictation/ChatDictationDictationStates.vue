<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatDictationButton, Stack, Text, type UseSpeechRecognitionReturn} from '@syntrofic/core';

const noop = () => { };
const idle: UseSpeechRecognitionReturn = {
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
const listening: UseSpeechRecognitionReturn = {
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
const speaking: UseSpeechRecognitionReturn = {
    volume: 0.12,
    rawBands: [0.15, 0.12, 0.08, 0.05, 0.02],
    bands: [0.15, 0.12, 0.08, 0.05, 0.02],
    isSupported: true,
    isListening: true,
    isSpeaking: true,
    interimTranscript: 'hello world',
    start: noop,
    stop: noop,
    abort: noop,
    toggle: noop,
};
export default defineComponent({
  name: "ChatDictationDictationStates",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Three states of a dictation interaction"] }),
            h(Stack, { direction: "horizontal", gap: 6, hAlign: "center" }, { default: () => [
                    h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                            h(ChatDictationButton, { dictation: idle }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Idle"] })
                        ] }),
                    h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                            h(ChatDictationButton, { dictation: listening }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Listening"] })
                        ] }),
                    h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                            h(ChatDictationButton, { dictation: speaking }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Speaking"] })
                        ] })
                ] })
        ] }));
  },
});
</script>
