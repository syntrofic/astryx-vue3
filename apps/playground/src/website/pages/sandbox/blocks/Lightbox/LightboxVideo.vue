<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, Lightbox} from '@syntrofic/core';

export default defineComponent({
  name: "LightboxVideo",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Button, { label: "Play video", onClick: () => setIsOpen(true) }),
        h(Lightbox, { isOpen: isOpen.value, onOpenChange: setIsOpen, media: {
                src: '/template-assets/Nature-1.mp4',
                alt: 'Flower blooming in time-lapse',
                type: 'video',
                caption: 'A flower blooming in time-lapse',
            } })
    ]));
  },
});
</script>
