<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {AspectRatio, Button, MediaTheme, Section, Stack, Text, useToast} from '@syntrofic/core';

const BRIGHT_ROOM_IMAGE_URL = '/template-assets/light-home-square-1.png';
export default defineComponent({
  name: "MediaThemeLightScrim",
  setup() {
    const showToast = useToast();
    return () => (h(AspectRatio, { ratio: 16 / 9, style: {
            width: "360px",
            maxWidth: '100%',
            borderRadius: 'var(--radius-container)',
        } }, { default: () => [
            h("img", { src: BRIGHT_ROOM_IMAGE_URL, alt: "Bright room", style: { width: '100%', height: '100%', objectFit: 'cover' } }),
            h(Section, { variant: "transparent", padding: 4, style: {
                    position: 'absolute',
                    insetBlockStart: "16px",
                    insetInlineStart: 16,
                    maxWidth: "250px",
                    background: 'rgba(255,255,255,0.82)',
                    borderRadius: 'var(--radius-container)',
                    boxShadow: 'var(--shadow-med)',
                } }, { default: () => [h(MediaTheme, { mode: "light" }, { default: () => [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Bright media surface"] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Use mode=\"light\" when content sits on a light card or scrim."] }),
                                    h(Button, {
                                        label: "Open",
                                        variant: "ghost",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: the item would open here' })
                                    })
                                ] })] })] })
        ] }));
  },
});
</script>
