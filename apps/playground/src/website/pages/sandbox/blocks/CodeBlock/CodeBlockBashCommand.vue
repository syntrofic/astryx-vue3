<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "CodeBlockBashCommand",
  setup() {
    return () => (h(VStack, { gap: 4, style: { width: '100%', maxWidth: "400px" } }, { default: () => [
            h(CodeBlock, {
                code: "npm install @astryxdesign/core",
                language: "bash",
                hasLanguageLabel: false,
                style: { width: '100%' }
            }),
            h(CodeBlock, {
                code: "yarn add @astryxdesign/theme-neutral",
                language: "bash",
                hasLanguageLabel: false,
                style: { width: '100%' }
            }),
            h(CodeBlock, {
                code: 'astryx upgrade --from 0.6.0 --apply --path apps/web/src --install-deps\nnpm run build',
                language: "bash",
                hasLanguageLabel: false,
                style: { width: '100%' }
            })
        ] }));
  },
});
</script>
