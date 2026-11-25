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
const SHARED = [
    { id: 'brand', title: 'Brand refresh', meta: 'Priya Raman' },
    { id: 'checkout', title: 'Checkout audit', meta: 'Tomas Lindqvist' },
    { id: 'partner', title: 'Partner deck', meta: 'Ines Okafor' },
    { id: 'research', title: 'Research synthesis', meta: 'Mei Watanabe' },
    { id: 'tax', title: 'Tax region notes', meta: 'Hugo Bernard' },
    { id: 'sso', title: 'SSO rollout plan', meta: 'Sofia Marchetti' },
];
const TEMPLATES = [
    { id: 'weekly', title: 'Weekly report', meta: 'Used 24 times' },
    { id: 'checklist', title: 'Launch checklist', meta: 'Used 18 times' },
    { id: 'review', title: 'Design review', meta: 'Used 11 times' },
    { id: 'retro', title: 'Retro board', meta: 'Used 9 times' },
    { id: 'brief', title: 'Project brief', meta: 'Used 7 times' },
    { id: 'postmortem', title: 'Postmortem', meta: 'Used 4 times' },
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
  name: "ScrollableAreaStickyPassthrough",
  setup() {
    return () => (h(Card, { width: 400, maxWidth: "100%", padding: 0 }, { default: () => [h(ScrollableArea, {
                axis: "block",
                role: "region",
                label: "Workspace files",
                height: 300,
                padding: 4
            }, { default: () => [
                    h(VStack, { gap: 0.5, paddingBlockEnd: 2 }, { default: () => [
                            h(Heading, { level: 3 }, { default: () => ["Workspace files"] }),
                            h(Text, { type: "supporting" }, { default: () => ["18 files across 3 sections"] })
                        ] }),
                    h(ScrollableArea, { axis: "block", label: "Shared with you" }, { default: () => [
                            h("div", { style: styles.sectionLabel }, [h(Text, { type: "label", color: "secondary" }, { default: () => ["Shared with you"] })]),
                            h(FileGrid, { files: SHARED })
                        ] }),
                    h(ScrollableArea, { axis: "block", label: "Templates", stickyContainment: "always" }, { default: () => [
                            h("div", { style: styles.sectionLabel }, [h(Text, { type: "label", color: "secondary" }, { default: () => ["Templates"] })]),
                            h(FileGrid, { files: TEMPLATES })
                        ] }),
                    h("div", { style: styles.sectionLabel }, [h(Text, { type: "label", color: "secondary" }, { default: () => ["Archived"] })]),
                    h(FileGrid, { files: ARCHIVED })
                ] })] }));
  },
});
</script>
