<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, Heading, ScrollableArea, Text, VStack} from '@syntrofic/core';

const styles = {
    // A hairline frame so the nested viewport's edge — the edge the gesture
    // meets — is visible.
    sectionFrame: {
        borderWidth: "var(--border-width)",
        borderStyle: 'solid',
        borderColor: "var(--color-border)",
        borderRadius: "var(--radius-element)",
    },
} as const;
const SHARED = [
    { id: 'brand', title: 'Brand refresh', meta: 'Priya Raman' },
    { id: 'checkout', title: 'Checkout audit', meta: 'Tomas Lindqvist' },
    { id: 'partner', title: 'Partner deck', meta: 'Ines Okafor' },
    { id: 'research', title: 'Research synthesis', meta: 'Mei Watanabe' },
    { id: 'tax', title: 'Tax region notes', meta: 'Hugo Bernard' },
    { id: 'sso', title: 'SSO rollout plan', meta: 'Sofia Marchetti' },
];
const ARCHIVED = [
    { id: 'roadmap', title: '2025 roadmap', meta: 'Archived in March' },
    { id: 'legacy', title: 'Legacy pricing', meta: 'Archived in March' },
    { id: 'kit', title: 'Old brand kit', meta: 'Archived in January' },
    { id: 'beta', title: 'Beta feedback', meta: 'Archived in January' },
    { id: 'survey', title: 'Q4 survey results', meta: 'Archived in January' },
    { id: 'offsite', title: 'Offsite agenda', meta: 'Archived last year' },
];
function FileGrid({ files, }: {
    files: Array<{
        id: string;
        title: string;
        meta: string;
    }>;
}) {
    return (h(Grid, { columns: 2, gap: 2 }, { default: () => [files.map(file => (h(Card, { key: file.id, variant: "muted", padding: 3 }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                            h(Text, { weight: "medium", maxLines: 1 }, { default: () => [file.title] }),
                            h(Text, { type: "supporting", maxLines: 1 }, { default: () => [file.meta] })
                        ] })] })))] }));
}
export default defineComponent({
  name: "ScrollableAreaOverscrollChaining",
  setup() {
    return () => (h(Card, { width: 400, maxWidth: "100%", padding: 0 }, { default: () => [h(ScrollableArea, {
                axis: "block",
                role: "region",
                label: "Workspace files",
                height: 300,
                padding: 4
            }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                            h(VStack, { gap: 0.5 }, { default: () => [
                                    h(Heading, { level: 3 }, { default: () => ["Workspace files"] }),
                                    h(Text, { type: "supporting" }, { default: () => ["Two sections, two edge policies"] })
                                ] }),
                            h(VStack, { gap: 2 }, { default: () => [
                                    h(Text, { type: "label", color: "secondary" }, { default: () => ["Shared with you"] }),
                                    h(ScrollableArea, {
                                        axis: "block",
                                        label: "Shared with you",
                                        height: 150,
                                        padding: 2,
                                        style: styles.sectionFrame
                                    }, { default: () => [h(FileGrid, { files: SHARED })] }),
                                    h(Text, { type: "supporting" }, { default: () => ["Scroll past the end and the panel keeps going."] })
                                ] }),
                            h(VStack, { gap: 2 }, { default: () => [
                                    h(Text, { type: "label", color: "secondary" }, { default: () => ["Archived"] }),
                                    h(ScrollableArea, {
                                        axis: "block",
                                        label: "Archived",
                                        overscroll: "contain",
                                        height: 150,
                                        padding: 2,
                                        style: styles.sectionFrame
                                    }, { default: () => [h(FileGrid, { files: ARCHIVED })] }),
                                    h(Text, { type: "supporting" }, { default: () => ["Scroll past the end and the panel stays where it is."] })
                                ] })
                        ] })] })] }));
  },
});
</script>
