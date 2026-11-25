<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Stack, Text, Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

import { SearchIcon } from '../../../../../templates/shared/templateIcons';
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
  name: "TokenizerIcon",
  setup() {
    const value = ref<SearchableItem[]>([users[0]!, users[2]!]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Leading icon reinforces the search affordance"] }),
                h(Tokenizer, {
                    label: "Team Members",
                    placeholder: "Search people...",
                    searchSource: userSource,
                    value: value.value,
                    onChange: (items: SearchableItem[]) => { value.value = items; },
                    startIcon: SearchIcon
                })
            ] })]));
  },
});
</script>
