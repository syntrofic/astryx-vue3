<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Code, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "CodeVariousContent",
  setup() {
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Text, { type: "body" }, { default: () => [
                    "Variable: ",
                    h(Code, null, { default: () => ["const count = 0"] })
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "Terminal: ",
                    h(Code, null, { default: () => ["yarn build --watch"] })
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "CSS property: ",
                    h(Code, null, { default: () => ["border-radius: 8px"] })
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "File path: ",
                    h(Code, null, { default: () => ["packages/core/src/CodeBlock/Code.tsx"] })
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "Keyboard shortcut: ",
                    h(Code, null, { default: () => ["Ctrl+Shift+P"] })
                ] })
        ] }));
  },
});
</script>
