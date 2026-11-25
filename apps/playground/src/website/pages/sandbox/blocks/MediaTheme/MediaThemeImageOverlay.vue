<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {AspectRatio, Button, MediaTheme, Section, Stack, Text, useToast} from '@syntrofic/core';

const LANDSCAPE_IMAGE_URL = '/template-assets/light-scene-horizontal-1.png';
export default defineComponent({
  name: "MediaThemeImageOverlay",
  setup() {
    const showToast = useToast();
    return () => (h(AspectRatio, { ratio: 16 / 9, style: {
            width: "360px",
            maxWidth: '100%',
            borderRadius: 'var(--radius-container)',
        } }, { default: () => [
            h("img", { src: LANDSCAPE_IMAGE_URL, alt: "Landscape", style: { width: '100%', height: '100%', objectFit: 'cover' } }),
            h(Section, { variant: "transparent", padding: 4, style: {
                    position: 'absolute',
                    insetInline: 0,
                    insetBlockEnd: "0px",
                    background: 'linear-gradient(180deg, transparent, rgba(10,19,23,0.78))',
                } }, { default: () => [h(MediaTheme, { mode: "dark" }, { default: () => [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Product launch livestream"] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["MediaTheme keeps overlay text and controls readable without hard-coded color overrides."] }),
                                    h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                                            h(Button, { label: "Watch", size: "sm", onClick: () => showToast({ body: 'Demo: the video would play here' }) }),
                                            h(Button, {
                                                label: "Details",
                                                variant: "secondary",
                                                size: "sm",
                                                onClick: () => showToast({ body: 'Demo: the details would open here' })
                                            })
                                        ] })
                                ] })] })] })
        ] }));
  },
});
</script>
