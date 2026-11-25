<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Typeahead, type SearchSource, type SearchableItem} from '@syntrofic/core';

const items: SearchableItem[] = [
    { id: '1', label: 'Engineering' },
    { id: '2', label: 'Design' },
    { id: '3', label: 'Marketing' },
    { id: '4', label: 'Sales' },
    { id: '5', label: 'Product' },
    { id: '6', label: 'Finance' },
    { id: '7', label: 'Legal' },
    { id: '8', label: 'Operations' },
];
const searchSource: SearchSource = {
    search: (query: string) => items.filter(i => i.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => items.slice(0, 5),
};
export default defineComponent({
  name: "TypeaheadWithHelperText",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Department",
                placeholder: "Search departments...",
                searchSource: searchSource,
                value: value.value,
                onChange: setValue,
                description: "Select the department this request should be routed to"
            })] }));
  },
});
</script>
