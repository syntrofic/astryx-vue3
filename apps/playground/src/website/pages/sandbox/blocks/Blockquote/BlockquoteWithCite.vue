<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Blockquote, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "BlockquoteWithCite",
  setup() {
    return () => (h(VStack, { gap: 4, style: { maxWidth: "500px" } }, { default: () => [
            h(Blockquote, null, { default: () => ["Design is not just what it looks like and feels like. Design is how it works."] }),
            h(Blockquote, { cite: "Steve Jobs" }, { default: () => ["The people who are crazy enough to think they can change the world are the ones who do."] })
        ] }));
  },
});
</script>
