<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {PowerSearch, type PowerSearchConfig, type PowerSearchFilter} from '@syntrofic/core';

const config: PowerSearchConfig = {
    name: 'BasicSearch',
    fields: [
        {
            key: 'status',
            label: 'Status',
            defaultOperator: 'is',
            operators: [
                {
                    key: 'is',
                    label: 'is',
                    value: {
                        type: 'enum',
                        values: [
                            { value: 'open', label: 'Open' },
                            { value: 'in_progress', label: 'In Progress' },
                            { value: 'closed', label: 'Closed' },
                        ],
                    },
                },
            ],
        },
        {
            key: 'title',
            label: 'Title',
            defaultOperator: 'contains',
            operators: [
                { key: 'contains', label: 'contains', value: { type: 'string' } },
            ],
        },
    ],
};
const initialFilters: PowerSearchFilter[] = [
    { field: 'status', operator: 'is', value: { type: 'enum', value: 'open' } },
    {
        field: 'title',
        operator: 'contains',
        value: { type: 'string', value: 'dashboard' },
    },
];
export default defineComponent({
  name: "PowerSearchShowcase",
  setup() {
    const filters = ref<PowerSearchFilter[]>(initialFilters);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(PowerSearch, {
            config: config,
            filters: filters.value,
            onChange: (next: ReadonlyArray<PowerSearchFilter>) => { filters.value = [...next]; },
            placeholder: "Search by status, title..."
        })]));
  },
});
</script>
