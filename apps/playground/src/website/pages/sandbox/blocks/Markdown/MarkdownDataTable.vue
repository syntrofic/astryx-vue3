<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Center, Markdown} from '@syntrofic/core';

const content = [
    '## Comparison Table',
    '',
    '| Feature | React | Vue | Svelte |',
    '|:--------|:-----:|:---:|-------:|',
    '| Virtual DOM | Yes | Yes | No |',
    '| Bundle Size | ~40KB | ~30KB | ~2KB |',
    '| TypeScript | Native | Plugin | Native |',
    '| Learning Curve | Medium | Easy | Easy |',
].join('\n');
export default defineComponent({
  name: "MarkdownDataTable",
  setup() {
    return () => (h(Center, { width: "100%", style: { maxWidth: "450px" } }, { default: () => [h(Markdown, null, { default: () => [content] })] }));
  },
});
</script>
