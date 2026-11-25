<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Center, Markdown} from '@syntrofic/core';

const content = [
    '## Design Tokens',
    '',
    'Tokens are the **shared language** between design and code.',
    '',
    '```typescript',
    'const tokens = {',
    "  primary: '#0066FF',",
    "  spacing: '8px',",
    '};',
    '```',
    '',
    '- **Composable** — small pieces',
    '- **Accessible** — built-in a11y',
    '',
    '> Opinionated enough for consistency, *flexible* enough for edge cases.',
].join('\n');
export default defineComponent({
  name: "MarkdownCompactAIResponse",
  setup() {
    return () => (h(Center, { style: { maxWidth: "450px" } }, { default: () => [h(Markdown, { density: "compact", headingLevelStart: 3 }, { default: () => [content] })] }));
  },
});
</script>
