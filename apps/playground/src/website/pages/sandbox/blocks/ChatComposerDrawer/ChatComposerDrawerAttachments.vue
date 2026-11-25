<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Carousel, ChatComposer, ChatComposerDrawer, Stack, Thumbnail, Token} from '@syntrofic/core';

const IMAGE_ATTACHMENTS = [
    {
        id: '1',
        src: '/template-assets/illustrative-vertical-1.png',
        alt: 'River through a valley',
        label: 'valley.jpg',
    },
    {
        id: '2',
        src: '/template-assets/illustrative-vertical-2.png',
        alt: 'Foggy mountain peak',
        label: 'mountain.jpg',
    },
    {
        id: '3',
        src: '/template-assets/illustrative-vertical-3.png',
        alt: 'Golden retriever puppy',
        label: 'puppy.jpg',
    },
    {
        id: '4',
        src: '/template-assets/illustrative-vertical-4.png',
        alt: 'Bridge at sunset',
        label: 'bridge.jpg',
    },
    {
        id: '5',
        src: '/template-assets/illustrative-vertical-5.png',
        alt: 'Lakeside at dusk',
        label: 'lakeside.jpg',
    },
];
export default defineComponent({
  name: "ChatComposerDrawerAttachments",
  setup() {
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [h(ChatComposer, { onSubmit: () => { }, drawer: h(ChatComposerDrawer, null, { default: () => [h(Stack, { direction: "vertical", gap: 2, width: "100%" }, { default: () => [
                                h(Carousel, { gap: 1 }, { default: () => [IMAGE_ATTACHMENTS.map(img => (h(Thumbnail, {
                                            key: img.id,
                                            src: img.src,
                                            alt: img.alt,
                                            label: img.label,
                                            onRemove: () => { }
                                        })))] }),
                                h(Stack, { direction: "horizontal", gap: 1, wrap: "wrap" }, { default: () => [
                                        h(Token, { label: "quarterly-report.pdf", onRemove: () => { } }),
                                        h(Token, { label: "budget-forecast.xlsx", onRemove: () => { } })
                                    ] })
                            ] })] }) })] }));
  },
});
</script>
