<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Card, OverflowList, type OverflowItem} from '@syntrofic/core';

export default defineComponent({
  name: "OverflowListOverflowBadges",
  setup() {
    return () => (h(Card, { padding: 2, style: {
            resize: 'horizontal',
            overflow: 'hidden',
            minWidth: "80px",
            width: "300px",
        } }, { default: () => [h(OverflowList, { gap: 1, overflowRenderer: (overflowItems: OverflowItem[]) => (h(Badge, { variant: "neutral", label: `+${overflowItems.length}` })) }, { default: () => [
                    h(Badge, { variant: "info", label: "React" }),
                    h(Badge, { variant: "success", label: "TypeScript" }),
                    h(Badge, { variant: "warning", label: "StyleX" }),
                    h(Badge, { variant: "neutral", label: "Storybook" }),
                    h(Badge, { variant: "error", label: "Vitest" })
                ] })] }));
  },
});
</script>
