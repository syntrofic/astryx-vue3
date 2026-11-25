<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "MultiSelectorForm",
  setup() {
    const columns = ref<string[]>(['name', 'email']);
    const filters = ref<string[]>([]);
    return () => (h("div", { style: { width: "300px" } }, [h(VStack, { gap: 4 }, { default: () => [
                h(MultiSelector, {
                    label: "Visible columns",
                    description: "Choose which columns to display in the table",
                    options: [
                        { value: 'name', label: 'Name' },
                        { value: 'email', label: 'Email' },
                        { value: 'role', label: 'Role' },
                        { value: 'status', label: 'Status' },
                        { value: 'created', label: 'Created at' },
                    ],
                    value: columns.value,
                    onChange: (next: string[]) => { columns.value = next; },
                    hasSelectAll: true,
                    isRequired: true,
                    triggerDisplay: "labels"
                }),
                h(MultiSelector, {
                    label: "Status filter",
                    description: "Filter by status",
                    options: ['Active', 'Inactive', 'Pending', 'Archived'],
                    value: filters.value,
                    onChange: (next: string[]) => { filters.value = next; },
                    isOptional: true,
                    triggerDisplay: "badges",
                    placeholder: "All statuses"
                })
            ] })]));
  },
});
</script>
