<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Card, Heading, Layout, LayoutContent, LayoutPanel, ResizeHandle, Text, VStack, useResizable} from '@syntrofic/core';

export default defineComponent({
  name: "ResizableShowcase",
  setup() {
    // The sidebar's limit is a share of the card, so in a narrow column the
    // resize handle never leaves the card.
    const cardRef = ref<HTMLElement | null>(null);
    const sidebar = useResizable({
        defaultSize: 200,
        minSize: 120,
        maxSize: '66%',
        containerRef: cardRef,
    });
    return () => (h(Card, {
        ref: (instance: unknown) => { cardRef.value = (instance as {
            el?: HTMLElement;
        } | null)?.el ?? null; },
        variant: "muted",
        height: 280,
        width: 600,
        maxWidth: "100%"
    }, { default: () => [h(Layout, { height: "fill" }, {
                start: () => h(Fragment, null, [
                    h(LayoutPanel, { width: sidebar.size, hasDivider: false }, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                    h(Heading, { level: 4 }, { default: () => ["Sidebar"] }),
                                    h(Text, { color: "secondary" }, { default: () => [
                                            Math.round(sidebar.size),
                                            "px wide"
                                        ] })
                                ] })] }),
                    h(ResizeHandle, {
                        direction: "horizontal",
                        hasDivider: true,
                        resizable: sidebar.props,
                        label: "Resize sidebar"
                    })
                ]),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                h(Heading, { level: 4 }, { default: () => ["Content"] }),
                                h(Text, { color: "secondary" }, { default: () => ["Drag the handle to resize the sidebar."] })
                            ] })] })
            })] }));
  },
});
</script>
