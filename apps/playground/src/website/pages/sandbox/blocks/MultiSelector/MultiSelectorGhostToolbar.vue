<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, MultiSelector, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "MultiSelectorGhostToolbar",
  setup() {
    const showToast = useToast();
    const columns = ref<string[]>(['Name', 'Email']);
    const filters = ref<string[]>(['Active']);
    return () => (h(HStack, { align: "center", gap: 2 }, { default: () => [
            h(Button, { onClick: () => showToast({ body: 'Demo: the data would be refreshed here' }), label: "Refresh", variant: "ghost" }),
            h(MultiSelector, {
                label: "Columns",
                isLabelHidden: true,
                variant: "ghost",
                options: ['Name', 'Email', 'Role', 'Status', 'Created'],
                value: columns.value,
                onChange: (next: string[]) => { columns.value = next; },
                triggerDisplay: "labels",
                placeholder: "Columns"
            }),
            h(MultiSelector, {
                label: "Status",
                isLabelHidden: true,
                variant: "ghost",
                options: ['Active', 'Inactive', 'Pending', 'Archived'],
                value: filters.value,
                onChange: (next: string[]) => { filters.value = next; },
                triggerDisplay: "labels",
                placeholder: "Status",
                status: { type: 'warning', message: 'Some filters hide archived rows' },
                statusVariant: "tooltip"
            }),
            h(Button, { onClick: () => showToast({ body: 'Demo: an export would start here' }), label: "Export", variant: "ghost" })
        ] }));
  },
});
</script>
