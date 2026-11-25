<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Blockquote, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "BlockquoteShowcase",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4, style: { width: "500px", maxWidth: '100%' } }, { default: () => [
            h(Blockquote, null, { default: () => ["Design is not just what it looks like and feels like. Design is how it works."] }),
            h(Blockquote, { cite: "Steve Jobs" }, { default: () => ["The people who are crazy enough to think they can change the world are the ones who do."] })
        ] }));
  },
});
</script>
