<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, HStack, Heading, Text, VStack, useScrollableArea} from '@syntrofic/core';

import {assignElement} from './hookRefs';
const TOP_SHADOW = `inset 0 12px 8px -8px ${"var(--color-shadow)"}`;
const BOTTOM_SHADOW = `inset 0 -12px 8px -8px ${"var(--color-shadow)"}`;
const styles = {
    viewport: {
        height: "160px",
    },
    shadowTop: {
        boxShadow: TOP_SHADOW,
    },
    shadowBottom: {
        boxShadow: BOTTOM_SHADOW,
    },
    shadowBoth: {
        boxShadow: `${TOP_SHADOW}, ${BOTTOM_SHADOW}`,
    },
} as const;
const ACTIVITY = [
    'Maya created the Checkout project',
    'Sam invited Lee',
    'Build 318 passed',
    'Lee opened "Card total rounds down"',
    'Maya deployed 1.4.2 to staging',
    'Build 319 failed',
    'Sam fixed the rounding test',
    'Build 320 passed',
    'Maya deployed 1.4.3 to production',
    'Lee closed "Card total rounds down"',
];
export default defineComponent({
  name: "useScrollableAreaHookUsage",
  setup() {
    const count = ref(3);
    const setCount = (next: typeof count.value) => { count.value = next; };
    const { getViewportProps, getContentProps, state, contentRef, viewportRef } = useScrollableArea({
        axis: 'block',
        keyboardAccess: { owner: 'viewport', label: 'Activity log' },
        overscroll: 'contain',
    });
    return () => {
    const { isScrollable, atStart, atEnd } = state.value.block;
    const hiddenAbove = isScrollable && !atStart;
    const hiddenBelow = isScrollable && !atEnd;
    return (h(Card, { width: 320, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(HStack, { justify: "between", vAlign: "center" }, { default: () => [
                            h(Heading, { level: 4 }, { default: () => ["Activity log"] }),
                            h(Button, {
                                label: "Add entry",
                                variant: "secondary",
                                isDisabled: count.value === ACTIVITY.length,
                                onClick: () => setCount(count.value + 1)
                            })
                        ] }),
                    h("div", { ref: viewportRef, ...getViewportProps({ style: { ...styles.viewport, ...hiddenAbove && hiddenBelow
                                    ? styles.shadowBoth
                                    : hiddenAbove
                                        ? styles.shadowTop
                                        : hiddenBelow && styles.shadowBottom } }) }, [h(VStack, { ...getContentProps(), ref: assignElement(contentRef), gap: 2 }, { default: () => [ACTIVITY.slice(0, count.value).map(entry => (h(Text, { key: entry, type: "body" }, { default: () => [entry] })))] })])
                ] })] }));
    };
  },
});
</script>
