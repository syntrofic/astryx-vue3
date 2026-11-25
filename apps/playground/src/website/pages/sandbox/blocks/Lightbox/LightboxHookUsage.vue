<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Grid, useLightbox} from '@syntrofic/core';

const PHOTOS = [
    {
        src: '/template-assets/Neutral-Backpack.png',
        alt: 'Backpack',
        caption: 'Backpack on a neutral background',
    },
    {
        src: '/template-assets/Neutral-Blanket.png',
        alt: 'Blanket',
        caption: 'Cozy blanket on a neutral background',
    },
    {
        src: '/template-assets/Neutral-Headphones.png',
        alt: 'Headphones',
        caption: 'Wireless headphones on a neutral background',
    },
    {
        src: '/template-assets/Neutral-Tumbler.png',
        alt: 'Tumbler',
        caption: 'Stainless tumbler on a neutral background',
    },
    {
        src: '/template-assets/Neutral-Wallet.png',
        alt: 'Wallet',
        caption: 'Leather wallet on a neutral background',
    },
    {
        src: '/template-assets/Neutral-Watch.png',
        alt: 'Watch',
        caption: 'Wristwatch on a neutral background',
    },
];
export default defineComponent({
  name: "LightboxHookUsage",
  setup() {
    const lightbox = useLightbox({ media: PHOTOS });
    function triggerProps(index: number) {
        const {onKeyDown, ...props} = lightbox.getTriggerProps(index);
        return {...props, onKeydown: onKeyDown};
    }
    return () => (h(Fragment, null, [
        h(Grid, { columns: 3, gap: 2, width: 304 }, { default: () => [PHOTOS.map((photo, i) => (h("img", {
                    key: photo.alt,
                    src: photo.src,
                    alt: photo.alt,
                    width: 96,
                    height: 96,
                    style: { objectFit: 'cover' },
                    ...triggerProps(i)
                })))] }),
        lightbox.element.value
    ]));
  },
});
</script>
