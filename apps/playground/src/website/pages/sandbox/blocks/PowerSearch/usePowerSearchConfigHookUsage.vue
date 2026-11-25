<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref} from 'vue';
import {PowerSearch, Table, VStack, usePowerSearchConfig, type PowerSearchFilter, type TableColumn} from '@syntrofic/core';

const statusValues = [
    { value: 'active', label: 'Active' },
    { value: 'on-leave', label: 'On Leave' },
    { value: 'contractor', label: 'Contractor' },
];
const fieldDefs = [
    { key: 'name', type: 'string', label: 'Name' },
    { key: 'status', type: 'enum', label: 'Status', enumValues: statusValues },
    { key: 'startDate', type: 'date', label: 'Start date' },
] as const;
interface Person extends Record<string, unknown> {
    id: string;
    name: string;
    status: string;
    startDate: number;
}
const people: Person[] = [
    { id: '1', name: 'Alice Chen', status: 'active', startDate: 1672531200 },
    { id: '2', name: 'Bob Dylan', status: 'on-leave', startDate: 1680307200 },
    { id: '3', name: 'Charlie Kim', status: 'active', startDate: 1688169600 },
    { id: '4', name: 'Dana Scully', status: 'contractor', startDate: 1696118400 },
    { id: '5', name: 'Evan Wright', status: 'active', startDate: 1704067200 },
];
const columns: TableColumn<Person>[] = [
    { key: 'name', header: 'Name' },
    {
        key: 'status',
        header: 'Status',
        renderCell: (person: Person) => statusValues.find(s => s.value === person.status)?.label ?? person.status,
    },
    {
        key: 'startDate',
        header: 'Start Date',
        renderCell: (person: Person) => new Date(person.startDate * 1000).toLocaleDateString('en-US', {
            timeZone: 'UTC',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        }),
    },
];
export default defineComponent({
  name: "usePowerSearchConfigHookUsage",
  setup() {
    const filters = ref<PowerSearchFilter[]>([]);
    const search = usePowerSearchConfig(fieldDefs, 'PeopleDirectory');
    const filteredPeople = computed(() => search.value.applyFilters(filters.value, people));
    return () => (h(VStack, { gap: 4 }, { default: () => [
            h(PowerSearch, {
                config: search.value.config,
                filters: filters.value,
                onChange: (next: ReadonlyArray<PowerSearchFilter>) => { filters.value = [...next]; },
                placeholder: "Filter directory by name, status, start date...",
                resultCount: filteredPeople.value.length
            }),
            h(Table, {
                data: filteredPeople.value,
                columns: columns,
                idKey: "id",
                hasHover: true
            })
        ] }));
  },
});
</script>
