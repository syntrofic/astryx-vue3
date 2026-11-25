<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Center, Markdown} from '@syntrofic/core';

const content = [
    '# Markdown Demo',
    '',
    'Renders **markdown** with *design-system-consistent* styling.',
    '',
    '## Features',
    '',
    '- Headings mapped to the Astryx type scale',
    '- **Bold**, *italic*, and ~~strikethrough~~ text',
    '- [Links](https://example.com) with external detection',
    '',
    '> Block quote indented text',
].join('\n');
export default defineComponent({
  name: "MarkdownShowcase",
  setup() {
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Markdown, null, { default: () => [content] })] }));
  },
});
</script>
