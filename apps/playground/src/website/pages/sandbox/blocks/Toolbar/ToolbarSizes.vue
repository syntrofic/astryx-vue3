<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Card, Heading, Icon, Stack, Toolbar, useToast} from '@syntrofic/core';

import { FunnelIcon, AddIcon } from './blockIcons';
const SIZES = [
    { size: 'sm' as const, label: 'Small' },
    { size: 'md' as const, label: 'Medium' },
    { size: 'lg' as const, label: 'Large' },
];
export default defineComponent({
  name: "ToolbarSizes",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, { direction: "vertical", gap: 4, style: { width: "500px", maxWidth: '100%' } }, { default: () => [SIZES.map(({ size, label }) => (h(Card, { key: size }, { default: () => [h(Toolbar, {
                        label: `${label} toolbar`,
                        size: size,
                        startContent: h(Heading, { level: 4 }, { default: () => [label] }),
                        endContent: h(Fragment, null, [
                            h(Button, {
                                onClick: () => showToast({ body: 'Demo: filters would open here' }),
                                label: "Filter",
                                variant: "ghost",
                                icon: h(Icon, { icon: FunnelIcon }),
                                isIconOnly: true
                            }),
                            h(Button, { onClick: () => showToast({ body: 'Demo: a new item form would open here' }), label: "Add", icon: h(Icon, { icon: AddIcon }) })
                        ])
                    })] })))] }));
  },
});
</script>
