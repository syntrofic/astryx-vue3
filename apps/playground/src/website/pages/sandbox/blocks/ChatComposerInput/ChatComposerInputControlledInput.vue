<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerInputControlledInput",
  setup() {
    const value = ref('');
    const setValue = (next: string) => { value.value = next; };
    return () => (h(Stack, {
        direction: "vertical",
        gap: 3,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(ChatComposer, {
                onSubmit: () => setValue(''),
                value: value.value,
                onChange: setValue,
                input: h(ChatComposerInput, { value: value.value, onChange: setValue, placeholder: "Type a message..." })
            }),
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                    "Value: ",
                    JSON.stringify(value.value)
                ] })
        ] }));
  },
});
</script>
