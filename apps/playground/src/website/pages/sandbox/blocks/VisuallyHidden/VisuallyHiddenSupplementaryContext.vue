<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, HStack, Icon, Text, VStack, VisuallyHidden} from '@syntrofic/core';

import { ArrowUpIcon, ArrowDownIcon, } from './blockIcons';
const stats = [
    { label: 'Revenue', value: '$48.2k', delta: '+12%', direction: 'up' },
    { label: 'Churn', value: '2.1%', delta: '-4%', direction: 'down' },
] as const;
export default defineComponent({
  name: "VisuallyHiddenSupplementaryContext",
  setup() {
    return () => (h(HStack, { gap: 4, wrap: "wrap" }, { default: () => [stats.map(({ label, value, delta, direction }) => (h(Card, { key: label, variant: "muted" }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => [label] }),
                            h(Text, { type: "display-3" }, { default: () => [value] }),
                            h(HStack, { gap: 1, vAlign: "center" }, { default: () => [
                                    h(Icon, { icon: direction === 'up' ? ArrowUpIcon : ArrowDownIcon, size: "sm", color: direction === 'up' ? 'accent' : 'secondary' }),
                                    h(Text, { type: "body" }, { default: () => [
                                            delta,
                                            h(VisuallyHidden, null, { default: () => [
                                                    direction === 'up' ? ' increase' : ' decrease',
                                                    "from last month"
                                                ] })
                                        ] })
                                ] })
                        ] })] })))] }));
  },
});
</script>
