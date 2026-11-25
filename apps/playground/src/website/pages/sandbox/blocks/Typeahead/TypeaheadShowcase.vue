<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Typeahead, type SearchSource, type SearchableItem} from '@syntrofic/core';

const fruits: SearchableItem[] = [
    { id: '1', label: 'Apple' },
    { id: '2', label: 'Banana' },
    { id: '3', label: 'Cherry' },
    { id: '4', label: 'Date' },
    { id: '5', label: 'Elderberry' },
    { id: '6', label: 'Fig' },
    { id: '7', label: 'Grape' },
    { id: '8', label: 'Honeydew' },
];
const fruitSource: SearchSource = {
    search: (query: string) => fruits.filter(f => f.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => fruits.slice(0, 5),
};
export default defineComponent({
  name: "TypeaheadShowcase",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    return () => (h("div", { style: { width: "320px" } }, [h(Typeahead, {
            label: "Fruit",
            placeholder: "Search fruits...",
            searchSource: fruitSource,
            value: value.value,
            onChange: setValue
        })]));
  },
});
</script>
