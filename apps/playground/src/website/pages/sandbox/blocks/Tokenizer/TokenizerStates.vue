<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Stack, Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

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
  name: "TokenizerStates",
  setup() {
    const errorValue = ref<SearchableItem[]>([]);
    const warningValue = ref<SearchableItem[]>([
        users[0]!,
    ]);
    const successValue = ref<SearchableItem[]>([
        users[1]!,
        users[3]!,
    ]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                h(Tokenizer, {
                    label: "Disabled field",
                    searchSource: userSource,
                    value: [users[0], users[2]],
                    onChange: () => { },
                    isDisabled: true
                }),
                h(Tokenizer, {
                    label: "Error message",
                    placeholder: "Search people...",
                    searchSource: userSource,
                    value: errorValue.value,
                    onChange: (items: SearchableItem[]) => { errorValue.value = items; },
                    isRequired: true,
                    status: { type: 'error', message: 'At least one reviewer is required' }
                }),
                h(Tokenizer, {
                    label: "Warning message",
                    placeholder: "Search people...",
                    searchSource: userSource,
                    value: warningValue.value,
                    onChange: (items: SearchableItem[]) => { warningValue.value = items; },
                    status: {
                        type: 'warning',
                        message: 'Consider adding at least 2 approvers',
                    }
                }),
                h(Tokenizer, {
                    label: "Success message",
                    placeholder: "Search people...",
                    searchSource: userSource,
                    value: successValue.value,
                    onChange: (items: SearchableItem[]) => { successValue.value = items; },
                    status: { type: 'success', message: 'All required reviewers added' }
                })
            ] })]));
  },
});
</script>
