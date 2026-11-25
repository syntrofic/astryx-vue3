<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatComposer, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "ChatComposerSimple",
  setup() {
    return () => (h(Stack, { direction: "vertical", width: 450, maxWidth: "100%" }, { default: () => [h(ChatComposer, { onSubmit: (submitted: string) => {
                    console.log('Sent:', submitted);
                } })] }));
  },
});
</script>
