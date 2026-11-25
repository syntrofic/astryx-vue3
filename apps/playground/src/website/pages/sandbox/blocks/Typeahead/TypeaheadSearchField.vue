<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Typeahead, type SearchSource, type SearchableItem} from '@syntrofic/core';

import { SearchIcon } from './blockIcons';
const items: SearchableItem[] = [
    { id: '1', label: 'Olivia Martin' },
    { id: '2', label: 'Jackson Lee' },
    { id: '3', label: 'Isabella Nguyen' },
    { id: '4', label: 'William Kim' },
    { id: '5', label: 'Sofia Davis' },
    { id: '6', label: 'Lucas Brown' },
    { id: '7', label: 'Mia Wilson' },
    { id: '8', label: 'Ethan Jones' },
];
const searchSource: SearchSource = {
    search: (query: string) => items.filter(i => i.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => items.slice(0, 5),
};
export default defineComponent({
  name: "TypeaheadSearchField",
  setup() {
    const value = ref<SearchableItem | null>(null);
    const setValue = (next: SearchableItem | null) => { value.value = next; };
    return () => (h(Center, { width: 320 }, { default: () => [h(Typeahead, {
                label: "Team member",
                placeholder: "Search people...",
                searchSource: searchSource,
                value: value.value,
                onChange: setValue,
                startIcon: SearchIcon,
                hasEntriesOnFocus: true
            })] }));
  },
});
</script>
