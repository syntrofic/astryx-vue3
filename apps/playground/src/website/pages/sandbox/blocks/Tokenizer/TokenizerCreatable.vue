<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Stack, Text, Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

const emptySource: SearchSource = {
    search: () => [],
    bootstrap: () => [],
};
const users: SearchableItem[] = [
    { id: '1', label: 'Alice Johnson' },
    { id: '2', label: 'Bob Smith' },
    { id: '3', label: 'Charlie Brown' },
    { id: '4', label: 'Diana Prince' },
    { id: '5', label: 'Eve Williams' },
];
const userSource: SearchSource = {
    search: (query: string) => users.filter(u => u.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => users,
};
export default defineComponent({
  name: "TokenizerCreatable",
  setup() {
    const tags = ref<SearchableItem[]>([]);
    const members = ref<SearchableItem[]>([]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Free-text only"] }),
                        h(Tokenizer, {
                            label: "Tags",
                            searchSource: emptySource,
                            value: tags.value,
                            onChange: (items: SearchableItem[]) => { tags.value = items; },
                            hasCreate: true,
                            placeholder: "Type a tag and press Enter..."
                        })
                    ] }),
                h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Create or search"] }),
                        h(Tokenizer, {
                            label: "Team Members",
                            searchSource: userSource,
                            value: members.value,
                            onChange: (items: SearchableItem[]) => { members.value = items; },
                            hasCreate: true,
                            hasEntriesOnFocus: true,
                            placeholder: "Search or type a new name..."
                        })
                    ] })
            ] })]));
  },
});
</script>
