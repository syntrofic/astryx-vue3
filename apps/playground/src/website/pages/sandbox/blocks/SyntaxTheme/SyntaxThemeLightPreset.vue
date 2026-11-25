<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock, SyntaxTheme} from '@syntrofic/core';
import {githubLight} from '@syntrofic/core/theme/syntax';

const code = `const status = response.ok ? 'success' : 'error';
console.log({status});`;
export default defineComponent({
  name: "SyntaxThemeLightPreset",
  setup() {
    return () => (h(SyntaxTheme, { theme: githubLight }, { default: () => [h(CodeBlock, { code: code, language: "tsx", title: "GitHub Light preset" })] }));
  },
});
</script>
