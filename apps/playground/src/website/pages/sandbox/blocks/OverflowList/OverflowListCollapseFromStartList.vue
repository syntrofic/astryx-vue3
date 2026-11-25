<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, OverflowList, useToast, type OverflowItem} from '@syntrofic/core';

const steps = ['Step 1', 'Step 2', 'Step 3', 'Step 4', 'Step 5'];
export default defineComponent({
  name: "OverflowListCollapseFromStartList",
  setup() {
    const showToast = useToast();
    return () => (h(Center, { width: 300 }, { default: () => [h(Card, { padding: 2 }, { default: () => [h(OverflowList, { gap: 2, collapseFrom: "start", overflowRenderer: (overflowItems: OverflowItem[]) => (h(Button, {
                            label: `+${overflowItems.length} more`,
                            variant: "ghost",
                            size: "sm",
                            onClick: () => showToast({
                                body: `Demo: the ${overflowItems.length} hidden ${overflowItems.length === 1 ? 'step' : 'steps'} would show here`,
                            })
                        })) }, { default: () => [steps.map(step => (h(Button, {
                                key: step,
                                label: step,
                                size: "sm",
                                onClick: () => showToast({ body: `Demo: ${step} would open here` })
                            })))] })] })] }));
  },
});
</script>
