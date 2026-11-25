<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Lightbox, Thumbnail} from '@syntrofic/core';

export default defineComponent({
  name: "LightboxZoom",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Thumbnail, {
            src: "/template-assets/light-scene-horizontal-1.png",
            alt: "Coastal shoreline with ocean waves",
            label: "Coastal shoreline with ocean waves",
            onClick: () => setIsOpen(true)
        }),
        h(Lightbox, {
            isOpen: isOpen.value,
            onOpenChange: setIsOpen,
            media: {
                src: '/template-assets/light-scene-horizontal-1.png',
                alt: 'Coastal shoreline with ocean waves',
                caption: 'A scenic coastline. Double-click to zoom in and drag to pan.',
            },
            hasZoom: true
        })
    ]));
  },
});
</script>
