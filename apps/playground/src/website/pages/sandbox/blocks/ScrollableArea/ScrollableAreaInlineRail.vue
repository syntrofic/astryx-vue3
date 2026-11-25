<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, HStack, Heading, Link, ScrollableArea, Text, VStack} from '@syntrofic/core';

const FILES = [
    { id: 'brief', title: 'Q3 launch brief', meta: 'Edited 2 days ago' },
    { id: 'pricing', title: 'Pricing rework', meta: 'Edited 3 days ago' },
    { id: 'onboarding', title: 'Onboarding flow v4', meta: 'Edited 4 days ago' },
    { id: 'macros', title: 'Support macros', meta: 'Edited last week' },
    { id: 'brand', title: 'Brand refresh', meta: 'Priya Raman' },
    { id: 'checkout', title: 'Checkout audit', meta: 'Tomas Lindqvist' },
    { id: 'partner', title: 'Partner deck', meta: 'Ines Okafor' },
];
export default defineComponent({
  name: "ScrollableAreaInlineRail",
  setup() {
    return () => (h(Card, { width: 460, maxWidth: "100%", padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(HStack, { hAlign: "between", vAlign: "center" }, { default: () => [
                            h(VStack, { gap: 0.5 }, { default: () => [
                                    h(Heading, { level: 3 }, { default: () => ["Workspace files"] }),
                                    h(Text, { type: "supporting" }, { default: () => ["Recently opened"] })
                                ] }),
                            h(Link, { href: "#files" }, { default: () => ["View all"] })
                        ] }),
                    h(ScrollableArea, {
                        axis: "inline",
                        role: "region",
                        label: "Recently opened files",
                        isFullBleed: true,
                        paddingInline: 4,
                        paddingBlockStart: 0.5,
                        paddingBlockEnd: 4
                    }, { default: () => [h(HStack, { gap: 2 }, { default: () => [FILES.map(file => (h(Card, {
                                        key: file.id,
                                        variant: "muted",
                                        padding: 3,
                                        width: 170
                                    }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                                    h(Text, { weight: "medium", maxLines: 1 }, { default: () => [file.title] }),
                                                    h(Text, { type: "supporting", maxLines: 1 }, { default: () => [file.meta] })
                                                ] })] })))] })] })
                ] })] }));
  },
});
</script>
