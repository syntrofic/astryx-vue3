<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {DrawerHeader, Layout, LayoutContent, Text, overlayPaddingReset} from '@syntrofic/core';

const styles = {
    // A card-like panel with square corners, matching the drawer's own corners.
    panel: {
        width: "360px",
        maxWidth: '100%',
        boxSizing: 'border-box',
        backgroundColor: "var(--color-background-card)",
        borderWidth: "var(--border-width)",
        borderStyle: 'solid',
        borderColor: "var(--color-border)",
        borderRadius: "0px",
    },
    body: {
        padding: "var(--spacing-4)",
        backgroundColor: "var(--color-background-muted)",
        borderRadius: "0px",
    },
} as const;
export default defineComponent({
  name: "DrawerHeaderShowcase",
  setup() {
    return () => (h("div", { style: {...styles.panel, ...overlayPaddingReset.reset} }, [h(Layout, { height: "auto" }, {
            header: () => h(DrawerHeader, {
                title: "Host details",
                subtitle: "web-prod-04",
                onOpenChange: () => { },
                hasDivider: true
            }),
            content: () => h(LayoutContent, null, { default: () => [h("div", { style: styles.body }, [h(Text, { type: "body", color: "secondary" }, { default: () => ["Drawer body content goes here."] })])] })
        })]));
  },
});
</script>
