<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, Selector, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "SelectorGhostToolbar",
  setup() {
    const showToast = useToast();
    const view = ref<string | null | undefined>('week');
    const density = ref<string | null | undefined>('comfortable');
    return () => (h(HStack, { align: "center", gap: 2 }, { default: () => [
            h(Button, { onClick: () => showToast({ body: 'Demo: the calendar would jump to today here' }), label: "Today", variant: "ghost" }),
            h(Selector, {
                label: "Calendar view",
                isLabelHidden: true,
                variant: "ghost",
                options: [
                    { value: 'day', label: 'Day' },
                    { value: 'week', label: 'Week' },
                    { value: 'month', label: 'Month' },
                ],
                value: view.value,
                onChange: (next: string | null) => { view.value = next; }
            }),
            h(Selector, {
                label: "Density",
                isLabelHidden: true,
                variant: "ghost",
                options: [
                    { value: 'compact', label: 'Compact' },
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'spacious', label: 'Spacious' },
                ],
                value: density.value,
                onChange: (next: string | null) => { density.value = next; },
                status: { type: 'warning', message: 'This setting affects all users' },
                statusVariant: "tooltip"
            }),
            h(Button, { onClick: () => showToast({ body: 'Demo: an export would start here' }), label: "Export", variant: "ghost" })
        ] }));
  },
});
</script>
