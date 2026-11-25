<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {AspectRatio, Button, Overlay, useToast} from '@syntrofic/core';

import type { CSSProperties } from 'vue';
const frame: CSSProperties = {
    width: '420px',
    maxWidth: '100%',
    borderRadius: '12px',
    overflow: 'clip',
};
const image: CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
};
export default defineComponent({
  name: "OverlayHoverReveal",
  setup() {
    const showToast = useToast();
    return () => (h(Overlay, { showOn: "hover", align: "center", content: h(Button, {
            label: "Quick view",
            variant: "secondary",
            size: "sm",
            onClick: () => showToast({
                body: 'Demo: a quick view of the workspace would open here',
            })
        }) }, { default: () => [h(AspectRatio, { ratio: 16 / 9, style: frame }, { default: () => [h("img", { src: "/template-assets/light-working-horizontal-1.png", alt: "Workspace preview", style: image })] })] }));
  },
});
</script>
