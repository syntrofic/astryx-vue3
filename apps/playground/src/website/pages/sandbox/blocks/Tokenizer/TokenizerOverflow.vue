<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Stack, Text, Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

const users: SearchableItem[] = [
    { id: '1', label: 'Alice Johnson' },
    { id: '2', label: 'Bob Smith' },
    { id: '3', label: 'Charlie Brown' },
    { id: '4', label: 'Diana Prince' },
    { id: '5', label: 'Eve Williams' },
    { id: '6', label: 'Frank Miller' },
];
const userSource: SearchSource = {
    search: (query: string) => users.filter(u => u.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => users,
};
export default defineComponent({
  name: "TokenizerOverflow",
  setup() {
    const inlineValue = ref<SearchableItem[]>(users);
    const layerValue = ref<SearchableItem[]>(users);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Inline overflow \u2014 content shifts down on expand"] }),
                        h(Tokenizer, {
                            label: "Inline Overflow",
                            placeholder: "Add more...",
                            searchSource: userSource,
                            value: inlineValue.value,
                            onChange: (items: SearchableItem[]) => { inlineValue.value = items; },
                            tokenOverflowBehavior: "unfocusedInline"
                        })
                    ] }),
                h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Layer overflow \u2014 expands as overlay, no layout shift"] }),
                        h(Tokenizer, {
                            label: "Layer Overflow",
                            placeholder: "Add more...",
                            searchSource: userSource,
                            value: layerValue.value,
                            onChange: (items: SearchableItem[]) => { layerValue.value = items; },
                            tokenOverflowBehavior: "unfocusedLayer"
                        })
                    ] })
            ] })]));
  },
});
</script>
