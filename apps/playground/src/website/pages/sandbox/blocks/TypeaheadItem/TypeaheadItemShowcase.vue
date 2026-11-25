<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Avatar, Center, Typeahead, TypeaheadItem, type SearchSource, type SearchableItem} from '@syntrofic/core';

interface PersonItem extends SearchableItem {
    auxiliaryData: {
        role: string;
    };
}
const people: PersonItem[] = [
    { id: '1', label: 'Alice Johnson', auxiliaryData: { role: 'Engineer' } },
    { id: '2', label: 'Bob Smith', auxiliaryData: { role: 'Designer' } },
    { id: '3', label: 'Charlie Brown', auxiliaryData: { role: 'Product Manager' } },
    { id: '4', label: 'Diana Prince', auxiliaryData: { role: 'Data Scientist' } },
    { id: '5', label: 'Eve Davis', auxiliaryData: { role: 'QA Engineer' } },
];
const peopleSource: SearchSource<PersonItem> = {
    search: (query: string) => people.filter(p => p.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => people.slice(0, 4),
};
export default defineComponent({
  name: "TypeaheadItemShowcase",
  setup() {
    const value = ref<PersonItem | null>(null);
    const setValue = (next: PersonItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Assignee",
                placeholder: "Search people...",
                searchSource: peopleSource,
                value: value.value,
                onChange: setValue,
                renderItem: (item: PersonItem) => (h(TypeaheadItem, { item: item, icon: h(Avatar, { name: item.label, size: "md" }), description: item.auxiliaryData.role }))
            })] }));
  },
});
</script>
