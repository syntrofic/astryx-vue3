<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Carousel, Heading, Stack, Text} from '@syntrofic/core';

const ITEMS = [
    { title: 'Design', body: 'Create wireframes and prototypes.' },
    { title: 'Develop', body: 'Build components and pages.' },
    { title: 'Test', body: 'Write tests and fix bugs.' },
    { title: 'Deploy', body: 'Ship to production.' },
    { title: 'Monitor', body: 'Track performance and errors.' },
];
export default defineComponent({
  name: "CarouselShowcase",
  setup() {
    return () => (h(Carousel, {
        gap: 2,
        hasSnap: true,
        hasButtons: false,
        "aria-label": "Workflow steps",
        style: { maxWidth: "500px" }
    }, { default: () => [ITEMS.map(item => (h(Card, { key: item.title, padding: 3, style: { minWidth: "200px" } }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Heading, { level: 5 }, { default: () => [item.title] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => [item.body] })
                        ] })] })))] }));
  },
});
</script>
