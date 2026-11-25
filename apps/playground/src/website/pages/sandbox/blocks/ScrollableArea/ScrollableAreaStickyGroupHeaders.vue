<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, Heading, ScrollableArea, Text, VStack} from '@syntrofic/core';

const styles = {
    sectionLabel: {
        position: 'sticky',
        insetBlockStart: "0px",
        zIndex: 1,
        backgroundColor: "var(--color-background-card)",
        paddingBlock: "var(--spacing-2)",
    },
} as const;
const SECTIONS = [
    {
        label: 'Recently opened',
        files: [
            { id: 'brief', title: 'Q3 launch brief', meta: 'Edited 2 days ago' },
            { id: 'pricing', title: 'Pricing rework', meta: 'Edited 3 days ago' },
            {
                id: 'onboarding',
                title: 'Onboarding flow v4',
                meta: 'Edited 4 days ago',
            },
            { id: 'macros', title: 'Support macros', meta: 'Edited last week' },
        ],
    },
    {
        label: 'Shared with you',
        files: [
            { id: 'brand', title: 'Brand refresh', meta: 'Priya Raman' },
            { id: 'checkout', title: 'Checkout audit', meta: 'Tomas Lindqvist' },
            { id: 'partner', title: 'Partner deck', meta: 'Ines Okafor' },
            { id: 'research', title: 'Research synthesis', meta: 'Mei Watanabe' },
        ],
    },
    {
        label: 'Archived',
        files: [
            { id: 'roadmap', title: '2025 roadmap', meta: 'Archived in March' },
            { id: 'legacy', title: 'Legacy pricing', meta: 'Archived in March' },
            { id: 'kit', title: 'Old brand kit', meta: 'Archived in January' },
            { id: 'beta', title: 'Beta feedback', meta: 'Archived in January' },
        ],
    },
];
export default defineComponent({
  name: "ScrollableAreaStickyGroupHeaders",
  setup() {
    return () => (h(Card, { width: 380, maxWidth: "100%", padding: 0 }, { default: () => [h(ScrollableArea, {
                axis: "block",
                role: "region",
                label: "Workspace files",
                height: 300,
                padding: 4
            }, { default: () => [
                    h(VStack, { gap: 0.5, paddingBlockEnd: 2 }, { default: () => [
                            h(Heading, { level: 3 }, { default: () => ["Workspace files"] }),
                            h(Text, { type: "supporting" }, { default: () => ["12 files across 3 sections"] })
                        ] }),
                    SECTIONS.map(section => (h("section", { key: section.label }, [
                        h("div", { style: styles.sectionLabel }, [h(Text, { type: "label", color: "secondary" }, { default: () => [section.label] })]),
                        h(Grid, { columns: 2, gap: 2 }, { default: () => [section.files.map(file => (h(Card, { key: file.id, variant: "muted", padding: 3 }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                                h(Text, { weight: "medium", maxLines: 1 }, { default: () => [file.title] }),
                                                h(Text, { type: "supporting", maxLines: 1 }, { default: () => [file.meta] })
                                            ] })] })))] })
                    ])))
                ] })] }));
  },
});
</script>
