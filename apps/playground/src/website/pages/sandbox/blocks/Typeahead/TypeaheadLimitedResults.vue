<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Typeahead, type SearchSource, type SearchableItem} from '@syntrofic/core';

const items: SearchableItem[] = [
    { id: '1', label: 'United States' },
    { id: '2', label: 'United Kingdom' },
    { id: '3', label: 'Canada' },
    { id: '4', label: 'Australia' },
    { id: '5', label: 'Germany' },
    { id: '6', label: 'France' },
    { id: '7', label: 'Japan' },
    { id: '8', label: 'Brazil' },
];
const searchSource: SearchSource = {
    search: (query: string) => items.filter(i => i.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => items.slice(0, 5),
};
export default defineComponent({
  name: "TypeaheadLimitedResults",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Country",
                placeholder: "Search countries...",
                searchSource: searchSource,
                value: value.value,
                onChange: setValue,
                hasEntriesOnFocus: true,
                maxMenuItems: 3
            })] }));
  },
});
</script>
