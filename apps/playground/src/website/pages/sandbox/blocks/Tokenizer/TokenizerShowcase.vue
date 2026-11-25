<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

const tags: SearchableItem[] = [
    { id: '1', label: 'Design' },
    { id: '2', label: 'Engineering' },
    { id: '3', label: 'Marketing' },
    { id: '4', label: 'Product' },
    { id: '5', label: 'Research' },
    { id: '6', label: 'Sales' },
];
const source: SearchSource = {
    search: (query: string) => tags.filter(tag => tag.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => tags,
};
export default defineComponent({
  name: "TokenizerShowcase",
  setup() {
    const value = ref<SearchableItem[]>([tags[0]!, tags[1]!]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Tokenizer, {
            label: "Tags",
            placeholder: "Search...",
            searchSource: source,
            value: value.value,
            onChange: (next: SearchableItem[]) => { value.value = next; }
        })]));
  },
});
</script>
