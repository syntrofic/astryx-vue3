<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Button, Icon, MediaTheme, Section, Stack, Text, useToast} from '@syntrofic/core';

const SHOWCASE_IMAGE_URL = '/template-assets/light-scene-horizontal-1.png';
export default defineComponent({
  name: "MediaThemeShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(Section, { variant: "transparent", padding: 4, style: {
            width: "360px",
            maxWidth: '100%',
            minHeight: "230px",
            display: 'flex',
            alignItems: 'flex-end',
            backgroundImage: `linear-gradient(180deg, rgba(10,19,23,0.05) 0%, rgba(10,19,23,0.82) 100%), url(${SHOWCASE_IMAGE_URL})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderRadius: 'var(--radius-container)',
            boxShadow: 'var(--shadow-med)',
        } }, { default: () => [h(MediaTheme, { mode: "dark" }, { default: () => [h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                            h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [
                                    h(Icon, { icon: "info", size: "md" }),
                                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Media overlay"] }),
                                    h(Badge, { label: "Live" })
                                ] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Text, icons, badges, and button variants inherit legible colors on top of the dark image treatment."] }),
                            h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                                    h(Button, {
                                        label: "Primary",
                                        variant: "primary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: the primary action would run here' })
                                    }),
                                    h(Button, {
                                        label: "Secondary",
                                        variant: "secondary",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: the secondary action would run here' })
                                    }),
                                    h(Button, {
                                        label: "Ghost",
                                        variant: "ghost",
                                        size: "sm",
                                        onClick: () => showToast({ body: 'Demo: the ghost action would run here' })
                                    })
                                ] })
                        ] })] })] }));
  },
});
</script>
