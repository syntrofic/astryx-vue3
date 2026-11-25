<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Card, Carousel, Stack, Switch, Text, useSnapPaging} from '@syntrofic/core';

const SCREENS = [
    { title: 'Welcome', body: 'Swipe to see what is new.' },
    { title: 'Shared albums', body: 'Invite friends to add their photos.' },
    { title: 'Memories', body: 'See a day from years ago.' },
    { title: 'Search', body: 'Find a photo by what is in it.' },
    { title: 'All set', body: 'Your library is ready.' },
];
export default defineComponent({
  name: "CarouselSnapPaging",
  setup() {
    const isOneCard = ref(false);
    const setIsOneCard = (next: typeof isOneCard.value) => { isOneCard.value = next; };
    // A flick moves one view, or one card with {pages: 'item'}.
    const paging = useSnapPaging(() => ({ pages: isOneCard.value ? 'item' : 'view' }));
    return () => (h(Stack, { direction: "vertical", gap: 3, style: { maxWidth: "520px", padding: "8px" } }, { default: () => [
            h(Switch, { label: "One card per flick", value: isOneCard.value, onChange: setIsOneCard }),
            h(Carousel, { gap: 2, hasSnap: paging, "aria-label": "Onboarding" }, { default: () => [SCREENS.map(screen => (h(Card, { key: screen.title, width: 220, minHeight: 160 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => [screen.title] }),
                                    h(Text, { type: "body", color: "secondary" }, { default: () => [screen.body] })
                                ] })] })))] })
        ] }));
  },
});
</script>
