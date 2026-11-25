<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock} from '@syntrofic/core';

const code = `{
  "name": "@astryxdesign/core",
  "version": "0.0.5",
  "dependencies": {
    "@astryxdesign/theme-neutral": "^0.1.0",
    "react": "^19.0.0"
  },
  "scripts": {
    "build": "tsup",
    "test": "vitest"
  }
}`;
export default defineComponent({
  name: "CodeBlockJSONConfig",
  setup() {
    return () => (h(CodeBlock, {
        code: code,
        language: "json",
        title: "package.json",
        hasLineNumbers: true
    }));
  },
});
</script>
