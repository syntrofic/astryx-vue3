<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock} from '@syntrofic/core';
import {SyntaxTheme, githubDark} from '@syntrofic/core/theme/syntax';

const commands = `$ astryx init --features agents
[ok] AI agent docs: AGENTS.md created (Astryx 0.7.17)
$ pnpm astryx component CodeBlock --dense`;
export default defineComponent({
  name: "CodeBlockTerminal",
  setup() {
    return () => (h(SyntaxTheme, { theme: githubDark }, { default: () => [h(CodeBlock, {
                code: commands,
                language: "bash",
                hasCopyButton: true,
                style: { width: '100%', maxWidth: "480px" }
            })] }));
  },
});
</script>
