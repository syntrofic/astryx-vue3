<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Carousel, Stack, Text} from '@syntrofic/core';

const FEATURES = [
    {
        title: 'Design System',
        desc: 'Tokens, components, and patterns',
    },
    {
        title: 'Documentation',
        desc: 'API reference and usage guides',
    },
    {
        title: 'Sandbox',
        desc: 'Visual testing and previews',
    },
    {
        title: 'Library',
        desc: 'Component and hook information',
    },
    {
        title: 'Contributing',
        desc: 'Open source development',
    },
];
export default defineComponent({
  name: "CarouselCards",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3, style: { maxWidth: "520px", padding: "8px" } }, { default: () => [
            h(Text, { type: "body", weight: "bold" }, { default: () => ["Browse features"] }),
            h(Carousel, { gap: 2, hasSnap: true, "aria-label": "Feature cards" }, { default: () => [FEATURES.map(item => (h(Card, { key: item.title, width: 200, minHeight: 100 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => [item.title] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [item.desc] })
                                ] })] })))] })
        ] }));
  },
});
</script>
