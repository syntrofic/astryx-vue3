<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, HStack, Heading, ScrollableArea, Text, VStack} from '@syntrofic/core';

const COLUMNS = [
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
        label: 'Templates',
        files: [
            { id: 'weekly', title: 'Weekly report', meta: 'Used 24 times' },
            { id: 'checklist', title: 'Launch checklist', meta: 'Used 18 times' },
            { id: 'review', title: 'Design review', meta: 'Used 11 times' },
            { id: 'retro', title: 'Retro board', meta: 'Used 9 times' },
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
  name: "ScrollableAreaTwoAxisBoard",
  setup() {
    return () => (h(Card, { width: 420, maxWidth: "100%", padding: 0 }, { default: () => [h(ScrollableArea, {
                axis: "both",
                role: "region",
                label: "Workspace board",
                height: 300,
                padding: 4
            }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                            h(VStack, { gap: 0.5 }, { default: () => [
                                    h(Heading, { level: 3 }, { default: () => ["Workspace board"] }),
                                    h(Text, { type: "supporting" }, { default: () => ["16 files across 4 sections"] })
                                ] }),
                            h(HStack, { gap: 3, vAlign: "start" }, { default: () => [COLUMNS.map(column => (h(VStack, { key: column.label, gap: 2, width: 180 }, { default: () => [
                                            h(Text, { type: "label", color: "secondary" }, { default: () => [column.label] }),
                                            column.files.map(file => (h(Card, { key: file.id, variant: "muted", padding: 3 }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                                            h(Text, { weight: "medium", maxLines: 1 }, { default: () => [file.title] }),
                                                            h(Text, { type: "supporting", maxLines: 1 }, { default: () => [file.meta] })
                                                        ] })] })))
                                        ] })))] })
                        ] })] })] }));
  },
});
</script>
