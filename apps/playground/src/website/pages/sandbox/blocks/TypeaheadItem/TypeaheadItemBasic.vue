<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Typeahead, TypeaheadItem, type SearchSource, type SearchableItem} from '@syntrofic/core';

interface PersonItem extends SearchableItem {
    auxiliaryData: {
        role: string;
    };
}
const people: PersonItem[] = [
    { id: '1', label: 'Alice Johnson', auxiliaryData: { role: 'Engineer' } },
    { id: '2', label: 'Bob Smith', auxiliaryData: { role: 'Designer' } },
    { id: '3', label: 'Charlie Brown', auxiliaryData: { role: 'Product Manager' } },
];
const peopleSource: SearchSource<PersonItem> = {
    search: (query: string) => people.filter(p => p.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => people,
};
export default defineComponent({
  name: "TypeaheadItemBasic",
  setup() {
    const value = ref<PersonItem | null>(null);
    const setValue = (next: PersonItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Assignee",
                placeholder: "Search people...",
                searchSource: peopleSource,
                value: value.value,
                onChange: setValue,
                renderItem: (item: PersonItem) => (h(TypeaheadItem, { item: item, description: item.auxiliaryData.role }))
            })] }));
  },
});
</script>
