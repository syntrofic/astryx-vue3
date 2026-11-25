<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, ChatComposerInput, HStack, Text, VStack, useChatDictation, type ChatComposerInputHandle} from '@syntrofic/core';

export default defineComponent({
  name: "useChatDictationHookUsage",
  setup() {
    const inputRef = ref<ChatComposerInputHandle | null>(null);
    const dictation = useChatDictation({ inputRef });
    return () => {
      const status = !dictation.isSupported
          ? 'This browser has no speech recognition'
          : dictation.isListening
              ? 'Listening'
              : 'Ready';
      return (h(VStack, { gap: 3, width: "100%" }, { default: () => [
              h(Text, { type: "body" }, { default: () => [status] }),
              h(ChatComposerInput, { ref: inputRef, label: "Message" }),
              h(HStack, null, { default: () => [h(Button, {
                          label: dictation.isListening ? 'Stop' : 'Start',
                          variant: "secondary",
                          isDisabled: !dictation.isSupported,
                          onClick: dictation.toggle
                      })] })
          ] }));
    };
  },
});
</script>
