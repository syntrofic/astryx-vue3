<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Text, VStack, useSpeechRecognition} from '@syntrofic/core';

export default defineComponent({
  name: "useSpeechRecognitionHookUsage",
  setup() {
    const said = ref('');
    const setSaid = (value: typeof said.value) => { said.value = value; };
    const speech = useSpeechRecognition({
        onResult: transcript => {
            setSaid(said.value === '' ? transcript : `${said.value} ${transcript}`);
        },
    });
    return () => {
      const status = !speech.isSupported
          ? 'This browser has no speech recognition'
          : speech.isListening
              ? 'Listening'
              : 'Ready';
      const transcript = [said.value, speech.interimTranscript].filter(Boolean).join(' ') ||
          'No transcript yet';
      return (h(VStack, { gap: 3, align: "start" }, { default: () => [
              h(Text, { type: "body" }, { default: () => [status] }),
              h(Text, { type: "body", color: "secondary" }, { default: () => [transcript] }),
              h(Button, {
                  label: speech.isListening ? 'Stop' : 'Start',
                  variant: "secondary",
                  isDisabled: !speech.isSupported,
                  onClick: speech.toggle
              })
          ] }));
    };
  },
});
</script>
