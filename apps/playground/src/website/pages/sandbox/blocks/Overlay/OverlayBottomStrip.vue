<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {AspectRatio, Badge, Overlay, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "OverlayBottomStrip",
  setup() {
    return () => (h(Overlay, { position: "bottom", align: "start", content: h(VStack, { gap: 1 }, { default: () => [
                h(Badge, { label: "New", variant: "green" }),
                h(Text, { type: "body", weight: "bold", color: "inherit" }, { default: () => ["Weekly product highlights"] }),
                h(Text, { type: "supporting", color: "inherit" }, { default: () => ["12 updates across templates and tokens"] })
            ] }) }, { default: () => [h(AspectRatio, { ratio: 16 / 9, style: {
                    width: "420px",
                    maxWidth: '100%',
                    borderRadius: "12px",
                    overflow: 'clip',
                } }, { default: () => [h("img", { src: "/template-assets/illustrative-horizontal-1.png", alt: "Product highlight preview", style: { width: '100%', height: '100%', objectFit: 'cover' } })] })] }));
  },
});
</script>
