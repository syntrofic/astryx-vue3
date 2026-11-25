<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {AspectRatio, MediaTheme, Switch, Text, VStack, useImageMode} from '@syntrofic/core';

const NIGHT_PHOTO = '/template-assets/moody-scene-horizontal-1.png';
const BEACH_PHOTO = '/template-assets/light-scene-horizontal-1.png';
const CAPTION_REGION = { x: 0, y: 0, width: 1, height: 0.3 };
export default defineComponent({
  name: "useImageModeHookUsage",
  setup() {
    const isBeach = ref(false);
    const setIsBeach = (next: typeof isBeach.value) => { isBeach.value = next; };
    const src = () => isBeach.value ? BEACH_PHOTO : NIGHT_PHOTO;
    const mode = useImageMode(src, {
        region: CAPTION_REGION,
        threshold: 0.4,
        fallback: 'dark',
    });
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(AspectRatio, { ratio: 3 / 2, style: {
                    width: "360px",
                    maxWidth: '100%',
                    borderRadius: 'var(--radius-container)',
                } }, { default: () => [
                    h("img", { src: src(), alt: isBeach.value ? 'A beach under a pale sky' : 'Snowy peaks at night', style: { width: '100%', height: '100%', objectFit: 'cover' } }),
                    h("div", { style: { position: 'absolute', inset: '0 0 auto', padding: "16px" } }, [h(MediaTheme, { mode: mode.value ?? 'off' }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                        h(Text, { type: "body", weight: "bold" }, { default: () => [isBeach.value ? 'Afternoon at the beach' : 'Night in the mountains'] }),
                                        h(Text, { type: "supporting" }, { default: () => [
                                                "Sky behind the caption:  ",
                                                mode.value
                                            ] })
                                    ] })] })])
                ] }),
            h(Switch, { label: "Beach photo", value: isBeach.value, onChange: setIsBeach })
        ] }));
  },
});
</script>
