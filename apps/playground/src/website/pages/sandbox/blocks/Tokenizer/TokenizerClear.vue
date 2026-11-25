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
];
const userSource: SearchSource = {
    search: (query: string) => users.filter(u => u.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => users,
};
export default defineComponent({
  name: "TokenizerClear",
  setup() {
    const value = ref<SearchableItem[]>([users[0]!, users[1]!]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Clear-all button appears when tokens are selected; on touch screens, clear through the sheet's Clear all"] }),
                h(Tokenizer, {
                    label: "Team Members",
                    placeholder: "Search people...",
                    searchSource: userSource,
                    value: value.value,
                    onChange: (items: SearchableItem[]) => { value.value = items; },
                    hasClear: true
                })
            ] })]));
  },
});
</script>
