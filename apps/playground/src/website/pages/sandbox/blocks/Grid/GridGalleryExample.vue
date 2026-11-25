<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, Text, VStack} from '@syntrofic/core';

const cards = [
    { title: 'Getting Started', description: 'Learn the basics of the platform.' },
    { title: 'Components', description: 'Browse the full component library.' },
    { title: 'Design Tokens', description: 'Colors, spacing, and typography.' },
    { title: 'Theming', description: 'Customize the look and feel.' },
    { title: 'Accessibility', description: 'Build inclusive experiences.' },
    { title: 'Patterns', description: 'Common UI composition patterns.' },
];
export default defineComponent({
  name: "GridGalleryExample",
  setup() {
    return () => (h(Grid, {
        columns: { minWidth: 180 },
        gap: 5,
        width: "100%",
        style: { maxWidth: "400px" }
    }, { default: () => [cards.map(card => (h(Card, { key: card.title }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                            h(Text, { type: "label", display: "block" }, { default: () => [card.title] }),
                            h(Text, { type: "supporting", display: "block" }, { default: () => [card.description] })
                        ] })] })))] }));
  },
});
</script>
