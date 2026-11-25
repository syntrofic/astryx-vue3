<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, onBeforeUnmount, ref} from 'vue';
import {ChatComposer, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerStreaming",
  setup() {
    const isStreaming = ref(false);
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    function stopStreaming(): void {
      clearTimeout(finishTimer);
      finishTimer = undefined;
      isStreaming.value = false;
    }
    function startStreaming(): void {
      clearTimeout(finishTimer);
      isStreaming.value = true;
      finishTimer = setTimeout(stopStreaming, 5000);
    }
    onBeforeUnmount(stopStreaming);
    const value = ref('Click the send button to start streaming.');
    const setValue = (next: string) => { value.value = next; };
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [isStreaming.value
                                ? 'Streaming — click stop to cancel'
                                : 'Send a message to start streaming'] }),
                    h(ChatComposer, {
                        value: value.value,
                        onChange: setValue,
                        onSubmit: (submitted: string) => {
                            console.log('Sent:', submitted);
                            setValue('');
                            startStreaming();
                        },
                        isStopShown: isStreaming.value,
                        onStop: () => {
                            console.log('Stopped');
                            stopStreaming();
                        },
                        placeholder: "Send a message to start streaming..."
                    })
                ] })] }));
  },
});
</script>
