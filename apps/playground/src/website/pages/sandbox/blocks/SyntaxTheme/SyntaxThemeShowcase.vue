<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CodeBlock, Stack, SyntaxTheme, Text} from '@syntrofic/core';
import {oneDarkPro} from '@syntrofic/core/theme/syntax';

const sampleCode = `async function save() {
  await api.update(values);
  toast.show('Saved');
}`;
export default defineComponent({
  name: "SyntaxThemeShowcase",
  setup() {
    return () => (h(SyntaxTheme, { theme: oneDarkPro }, { default: () => [h(Stack, { direction: "vertical", gap: 2, style: { width: "360px", maxWidth: '100%' } }, { default: () => [
                    h(Text, { type: "supporting", weight: "bold", color: "secondary" }, { default: () => ["One Dark Pro preset"] }),
                    h(CodeBlock, { code: sampleCode, language: "tsx" })
                ] })] }));
  },
});
</script>
