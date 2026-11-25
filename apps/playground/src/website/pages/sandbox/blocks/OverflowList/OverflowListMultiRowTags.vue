<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Card, OverflowList, type OverflowItem} from '@syntrofic/core';

const tags = [
    'React',
    'TypeScript',
    'StyleX',
    'Storybook',
    'Vitest',
    'Playwright',
    'ESLint',
    'Prettier',
    'Vite',
    'pnpm',
];
export default defineComponent({
  name: "OverflowListMultiRowTags",
  setup() {
    return () => (h(Card, { padding: 2, style: {
            resize: 'horizontal',
            overflow: 'hidden',
            minWidth: "120px",
            width: "260px",
        } }, { default: () => [h(OverflowList, { gap: 1, maxRows: 2, overflowRenderer: (overflowItems: OverflowItem[]) => (h(Badge, { variant: "neutral", label: `+${overflowItems.length}` })) }, { default: () => [tags.map(tag => (h(Badge, { key: tag, variant: "info", label: tag })))] })] }));
  },
});
</script>
