<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector} from '@syntrofic/core';

const allColumns = [
    { value: 'name', label: 'Name' },
    { value: 'email', label: 'Email' },
    { value: 'role', label: 'Role' },
    { value: 'status', label: 'Status' },
    { value: 'created', label: 'Created' },
    { value: 'updated', label: 'Updated' },
    { value: 'actions', label: 'Actions' },
];
export default defineComponent({
  name: "MultiSelectorColumnVisibilitySelector",
  setup() {
    const visible = ref<string[]>([
        'name',
        'email',
        'role',
        'status',
    ]);
    return () => (h("div", { style: { width: "300px" } }, [h(MultiSelector, {
            label: "Columns",
            isLabelHidden: true,
            options: allColumns,
            value: visible.value,
            onChange: (next: string[]) => { visible.value = next; },
            hasSelectAll: true,
            hasSearch: true,
            triggerDisplay: "count",
            placeholder: "Columns"
        })]));
  },
});
</script>
