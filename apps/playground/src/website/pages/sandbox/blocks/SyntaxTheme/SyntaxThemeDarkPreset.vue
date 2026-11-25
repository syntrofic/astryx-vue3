<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock, SyntaxTheme} from '@syntrofic/core';
import {dracula} from '@syntrofic/core/theme/syntax';

const code = `function greet(name: string) {
  return \`Hello, \${name}!\`;
}`;
export default defineComponent({
  name: "SyntaxThemeDarkPreset",
  setup() {
    return () => (h(SyntaxTheme, { theme: dracula }, { default: () => [h(CodeBlock, { code: code, language: "tsx", title: "Dracula preset" })] }));
  },
});
</script>
