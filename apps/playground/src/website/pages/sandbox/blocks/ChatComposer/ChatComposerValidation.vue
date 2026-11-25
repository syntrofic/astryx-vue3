<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerValidation",
  setup() {
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Error message (with top position)"] }),
                    h(ChatComposer, { onSubmit: (submitted: string) => {
                            console.log('Sent:', submitted);
                        }, statusPosition: "top", status: {
                            type: 'error',
                            message: 'Failed to send message. Please try again.',
                        } })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Warning message (with bottom position)"] }),
                    h(ChatComposer, { onSubmit: (submitted: string) => {
                            console.log('Sent:', submitted);
                        }, status: {
                            type: 'warning',
                            message: 'Context window is 90% full.',
                        } })
                ] })
        ] }));
  },
});
</script>
