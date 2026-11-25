<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Center, Markdown} from '@syntrofic/core';

const content = [
    '# Markdown Demo',
    '',
    'Renders **markdown** with *Astryx* styling.',
    '',
    '## Features',
    '',
    '- **Bold**, *italic*, `code`',
    '- [Links](https://example.com)',
    '',
    '```typescript',
    'interface User {name: string;}',
    '```',
    '',
    '- [x] Parser',
    '- [ ] Stories',
].join('\n');
export default defineComponent({
  name: "MarkdownRichContent",
  setup() {
    return () => (h(Center, { width: "100%", style: { maxWidth: "450px" } }, { default: () => [h(Markdown, null, { default: () => [content] })] }));
  },
});
</script>
