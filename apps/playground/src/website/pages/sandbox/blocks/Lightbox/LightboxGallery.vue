<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Grid, Thumbnail, useLightbox} from '@syntrofic/core';

const PHOTOS = [
    {
        src: '/template-assets/Neutral-Backpack.png',
        alt: 'Backpack',
        caption: 'A backpack displayed on a neutral background.',
    },
    {
        src: '/template-assets/building.png',
        alt: 'Modern building',
        caption: 'A modern building with a contemporary architectural design.',
    },
    {
        src: '/template-assets/light-scene-horizontal-1.png',
        alt: 'Coastal shoreline with ocean waves',
        caption: 'A scenic coastline with waves rolling onto a sandy beach beneath a clear sky.',
    },
    {
        src: '/template-assets/illustrative-vertical-1.png',
        alt: 'Illustrated lakeside landscape at sunset',
        caption: 'A stylized landscape illustration featuring pink clouds reflected over a calm lake at sunset.',
    },
];
export default defineComponent({
  name: "LightboxGallery",
  setup() {
    const lightbox = useLightbox({ media: PHOTOS });
    return () => (h(Fragment, null, [
        h(Grid, { columns: 2, gap: 2, style: { width: "136px" } }, { default: () => [PHOTOS.map((photo, i) => (h(Thumbnail, {
                    key: photo.alt,
                    src: photo.src,
                    alt: photo.alt,
                    label: photo.alt,
                    onClick: () => lightbox.open(i)
                })))] }),
        lightbox.element.value
    ]));
  },
});
</script>
