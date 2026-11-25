<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Typeahead, type SearchSource, type SearchableItem} from '@syntrofic/core';

const items: SearchableItem[] = [
    { id: '1', label: 'New York' },
    { id: '2', label: 'San Francisco' },
    { id: '3', label: 'London' },
    { id: '4', label: 'Berlin' },
    { id: '5', label: 'Tokyo' },
    { id: '6', label: 'Singapore' },
    { id: '7', label: 'Sydney' },
    { id: '8', label: 'Toronto' },
];
const searchSource: SearchSource = {
    search: (query: string) => items.filter(i => i.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => items.slice(0, 5),
};
export default defineComponent({
  name: "TypeaheadWithValidation",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Office",
                placeholder: "Search offices...",
                searchSource: searchSource,
                value: value.value,
                onChange: setValue,
                status: { type: 'error', message: 'Please select an office location' }
            })] }));
  },
});
</script>
