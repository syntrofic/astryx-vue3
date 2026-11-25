<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Card, Layout, LayoutContent, LayoutPanel, ResizeHandle, Text, VStack, useResizable} from '@syntrofic/core';

export default defineComponent({
  name: "ResizableSidebar",
  setup() {
    const sidebar = useResizable({
        defaultSize: 240,
        minSize: 160,
        maxSize: 360,
        collapsible: true,
        snaps: [200, 280],
    });
    return () => (h(Card, {
        variant: "muted",
        height: 240,
        width: 500,
        maxWidth: "100%"
    }, { default: () => [h(Layout, { height: "fill" }, {
                start: () => h(Fragment, null, [
                    h(LayoutPanel, { width: sidebar.size, hasDivider: false }, { default: () => [h(Text, { color: "secondary" }, { default: () => [sidebar.isCollapsed
                                        ? ''
                                        : `${Math.round(sidebar.size)}px wide`] })] }),
                    h(ResizeHandle, {
                        direction: "horizontal",
                        hasDivider: true,
                        resizable: sidebar.props,
                        label: "Resize sidebar"
                    })
                ]),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                h(Text, { color: "secondary" }, { default: () => ["Drag the handle \u2014 it snaps at 200px and 280px. Drag all the way left to collapse the sidebar."] }),
                                sidebar.isCollapsed && (h(Button, {
                                    label: "Expand sidebar",
                                    variant: "secondary",
                                    size: "sm",
                                    onClick: () => sidebar.expand()
                                }))
                            ] })] })
            })] }));
  },
});
</script>
