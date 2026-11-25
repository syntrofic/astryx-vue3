<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, ChatComposerInput, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerInputDisabled",
  setup() {
    return () => (h(Stack, { direction: "vertical", width: 450, maxWidth: "100%" }, { default: () => [h(ChatComposer, { onSubmit: () => { }, isDisabled: true, input: h(ChatComposerInput, { isDisabled: true, placeholder: "Input is disabled" }) })] }));
  },
});
</script>
