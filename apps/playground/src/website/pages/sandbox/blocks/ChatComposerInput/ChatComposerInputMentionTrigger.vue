<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, Stack, Text, TypeaheadItem, createStaticSource, type ChatComposerTrigger, type SearchableItem} from '@syntrofic/core';

const USERS: SearchableItem<{
    role: string;
}>[] = [
    { id: 'cindy', label: 'Cindy Zhang', auxiliaryData: { role: 'Design Systems' } },
    { id: 'alex', label: 'Alex Johnson', auxiliaryData: { role: 'Frontend' } },
    { id: 'sam', label: 'Sam Rivera', auxiliaryData: { role: 'Backend' } },
    { id: 'jordan', label: 'Jordan Lee', auxiliaryData: { role: 'Product' } },
];
const userSource = createStaticSource(USERS);
export default defineComponent({
  name: "ChatComposerInputMentionTrigger",
  setup() {
    const value = ref('');
    const setValue = (next: string) => { value.value = next; };
    const mentionTrigger: ChatComposerTrigger = {
        character: '@',
        searchSource: userSource,
        renderItem: item => (h(TypeaheadItem, { item: item, description: (item.auxiliaryData as {
                role: string;
            })?.role })),
        onSelect: item => ({
            value: `@${item.id}`,
            label: item.label,
            variant: 'blue' as const,
        }),
    };
    return () => (h(Stack, {
        direction: "vertical",
        gap: 3,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(ChatComposer, { onSubmit: () => setValue(''), input: h(ChatComposerInput, {
                    value: value.value,
                    onChange: setValue,
                    triggers: [mentionTrigger],
                    placeholder: "Type @ to mention someone..."
                }) }),
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                    "Value: ",
                    JSON.stringify(value.value)
                ] })
        ] }));
  },
});
</script>
