<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, TreeList, type TreeListItemData} from '@syntrofic/core';

const noop = () => { };
const items: TreeListItemData[] = [
    {
        id: 'src',
        label: 'src',
        isExpanded: true,
        children: [
            {
                id: 'components',
                label: 'components',
                isExpanded: true,
                children: [
                    { id: 'button', label: 'Button.tsx', onClick: noop },
                    { id: 'card', label: 'Card.tsx', onClick: noop },
                ],
            },
            { id: 'app', label: 'App.tsx', onClick: noop },
        ],
    },
    { id: 'readme', label: 'README.md', onClick: noop },
];
export default defineComponent({
  name: "TreeListVariants",
  setup() {
    return () => (h(Stack, {
        direction: "horizontal",
        gap: 6,
        hAlign: "start",
        vAlign: "start",
        wrap: "wrap"
    }, { default: () => [
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary", weight: "bold" }, { default: () => ["lineGuides (default)"] }),
                    h(TreeList, { items: items, variant: "lineGuides" })
                ] }),
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary", weight: "bold" }, { default: () => ["noGuides"] }),
                    h(TreeList, { items: items, variant: "noGuides" })
                ] })
        ] }));
  },
});
</script>
