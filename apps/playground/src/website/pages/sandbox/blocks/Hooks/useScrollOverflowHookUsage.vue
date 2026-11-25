<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, Switch, Token, VStack, useScrollOverflow} from '@syntrofic/core';

const FADE = "var(--spacing-8)";
const FADE_FROM_LEFT = `linear-gradient(to right, transparent, black ${FADE})`;
const FADE_FROM_RIGHT = `linear-gradient(to left, transparent, black ${FADE})`;
const styles = {
    strip: {
        display: 'flex',
        gap: "var(--spacing-2)",
        overflowX: 'auto',
    },
    filter: {
        flexShrink: 0,
    },
    fadeLeft: {
        maskImage: FADE_FROM_LEFT,
    },
    fadeRight: {
        maskImage: FADE_FROM_RIGHT,
    },
    fadeBoth: {
        maskImage: `linear-gradient(to right, transparent, black ${FADE}, black calc(100% - ${FADE}), transparent)`,
    },
} as const;
const FILTERS = [
    'Open now',
    'Free delivery',
    'Vegetarian',
    'Under $15',
    'Top rated',
    'Outdoor seating',
    'Pet friendly',
];
export default defineComponent({
  name: "useScrollOverflowHookUsage",
  setup() {
    const filters = ref(FILTERS.slice(0, 2));
    const setFilters = (next: typeof filters.value) => { filters.value = next; };
    const isRtl = ref(false);
    const setIsRtl = (next: typeof isRtl.value) => { isRtl.value = next; };
    const { scrollRef, overflowStart, overflowEnd } = useScrollOverflow();
    return () => {
    const nextFilter = FILTERS.find(filter => !filters.value.includes(filter));
    const fadeStart = isRtl.value ? styles.fadeRight : styles.fadeLeft;
    const fadeEnd = isRtl.value ? styles.fadeLeft : styles.fadeRight;
    return (h(VStack, { gap: 3, width: 320 }, { default: () => [
            h("div", { dir: isRtl.value ? 'rtl' : 'ltr' }, [h("div", {
                    ref: scrollRef,
                    role: "group",
                    "aria-label": "Active filters",
                    style: [styles.strip, overflowStart.value && overflowEnd.value ? styles.fadeBoth : overflowStart.value ? fadeStart : overflowEnd.value ? fadeEnd : undefined]
                }, [filters.value.map(filter => (h(Token, {
                        key: filter,
                        label: filter,
                        style: styles.filter,
                        onRemove: () => setFilters(filters.value.filter(item => item !== filter))
                    })))])]),
            h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                    h(Button, {
                        label: "Add filter",
                        variant: "secondary",
                        isDisabled: nextFilter == null,
                        onClick: () => nextFilter && setFilters([...filters.value, nextFilter])
                    }),
                    h(Switch, { label: "Right to left", value: isRtl.value, onChange: setIsRtl })
                ] })
        ] }));
    };
  },
});
</script>
