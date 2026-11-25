<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock} from '@syntrofic/core';

const code = Array.from({ length: 50 }, (_, i) => `const line${i + 1} = ${i + 1};`).join('\n');
export default defineComponent({
  name: "CodeBlockScrollableBlock",
  setup() {
    return () => (h(CodeBlock, {
        code: code,
        language: "typescript",
        title: "many-lines.ts",
        hasLineNumbers: true,
        maxHeight: 280
    }));
  },
});
</script>
