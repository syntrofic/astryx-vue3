<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {AspectRatio, Button, Overlay, Text, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "OverlayShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(Overlay, { align: "center", content: h(VStack, { gap: 2, style: { textAlign: 'center' } }, { default: () => [
                h(Text, { type: "supporting", weight: "bold", color: "inherit" }, { default: () => ["Design system foundations"] }),
                h(Button, {
                    label: "Open gallery",
                    variant: "secondary",
                    size: "sm",
                    onClick: () => showToast({ body: 'Demo: the gallery would open here' })
                })
            ] }) }, { default: () => [h(AspectRatio, { ratio: 16 / 9, style: {
                    width: "520px",
                    maxWidth: '100%',
                    borderRadius: "16px",
                    overflow: 'clip',
                } }, { default: () => [h("img", { src: "/template-assets/light-scene-horizontal-1.png", alt: "Abstract landscape", style: { width: '100%', height: '100%', objectFit: 'cover' } })] })] }));
  },
});
</script>
