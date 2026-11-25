<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Code, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "CodeShowcase",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Text, { type: "body" }, { default: () => [
                    "Run ",
                    h(Code, null, { default: () => ["npm install @astryxdesign/core"] }),
                    "to add the package."
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "Use the ",
                    h(Code, null, { default: () => ["variant"] }),
                    "prop to switch between ",
                    h(Code, null, { default: () => ["primary"] }),
                    ", ",
                    h(Code, null, { default: () => ["secondary"] }),
                    ", and ",
                    h(Code, null, { default: () => ["ghost"] }),
                    "styles."
                ] })
        ] }));
  },
});
</script>
