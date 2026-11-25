<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Lightbox} from '@syntrofic/core';

export default defineComponent({
  name: "LightboxShowcase",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h("button", { onClick: () => setIsOpen(true) }, ["View image"]),
        h(Lightbox, { isOpen: isOpen.value, onOpenChange: setIsOpen, media: {
                src: '/template-assets/light-scene-horizontal-1.png',
                alt: 'Coastal shoreline with ocean waves',
                caption: 'A scenic coastline with waves rolling onto a sandy beach beneath a clear sky.',
            } })
    ]));
  },
});
</script>
